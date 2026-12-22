// Đăng ký/đăng nhập: tài khoản người dùng lưu trong Durable Object `Accounts` (src/accounts.mjs). tài khoản `admin` là tài khoản dự phòng.
// Token là chuỗi ký HMAC (không cần lưu trên máy chủ), hết hạn sau 24 giờ.
// Tài khoản quản trị dự phòng. Mật khẩu lấy từ secret ADMIN_PASSWORD nếu đã đặt (khuyên dùng, để mật khẩu không nằm trong mã nguồn);
// nếu chưa đặt thì dùng mật khẩu mặc định bên dưới. Muốn đổi: npx wrangler secret put ADMIN_PASSWORD
const ADMIN = "admin";
const adminPw = (env) => (env && env.ADMIN_PASSWORD) || "Minhkhangz12@";
const TTL_MS = 24 * 3600 * 1000;
const DEV_SECRET = "caro-excel-dev-secret-hay-doi-bang: npx wrangler secret put SESSION_SECRET";

const enc = new TextEncoder();
function b64u(buf) { let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return atob(s); }
async function sign(env, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode((env && env.SESSION_SECRET) || DEV_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}
function same(a, b) { // so sánh không phụ thuộc thời gian
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const NAME_RE = /^[a-z0-9_.-]{3,20}$/;
function store(env) { return env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main")); }
async function ask(env, path, u, p) {
  const r = await store(env).fetch("https://accounts" + path, { method: "POST", body: JSON.stringify({ u, p }) });
  return r.json();
}
async function issue(env, u) {
  const body = b64u(enc.encode(JSON.stringify({ u, exp: Date.now() + TTL_MS })));
  return json({ ok: true, user: u, token: body + "." + await sign(env, body) });
}
async function read(req) {
  let b; try { b = await req.json(); } catch { return null; }
  return { u: String((b && b.u) || "").trim().toLowerCase().slice(0, 64), p: String((b && b.p) || "").slice(0, 128) };
}

export async function register(req, env) {
  const b = await read(req); if (!b) return json({ ok: false, error: "bad" }, 400);
  if (!NAME_RE.test(b.u)) return json({ ok: false, error: "name" }, 400);
  if (b.p.length < 6) return json({ ok: false, error: "pw" }, 400);
  if (b.u === ADMIN) return json({ ok: false, error: "exists" }, 409);
  const r = await ask(env, "/register", b.u, b.p);
  if (!r.ok) return json({ ok: false, error: r.error || "bad" }, 409);
  return issue(env, b.u); // đăng ký xong tự đăng nhập luôn
}

export async function login(req, env) {
  const b = await read(req); if (!b) return json({ ok: false, error: "bad" }, 400);
  let ok = false;
  if (b.u === ADMIN) ok = (await sign(env, "pw:" + b.p)) === (await sign(env, "pw:" + adminPw(env)));
  else if (NAME_RE.test(b.u)) {
    const r = await ask(env, "/login", b.u, b.p);
    if (r.locked) return json({ ok: false, error: "locked", wait: r.locked }, 429);
    ok = r.ok;
  }
  if (!ok) { await new Promise(r => setTimeout(r, 400)); return json({ ok: false, error: "invalid" }, 401); }
  return issue(env, b.u);
}

async function who(req, env) {
  const tk = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
  return verify(tk, env);
}

// Hồ sơ của chính người đang đăng nhập
export async function me(req, env) {
  const u = await who(req, env); if (!u) return json({ ok: false }, 401);
  if (u === ADMIN) return json({ ok: true, u, admin: true });
  const r = await store(env).fetch("https://accounts/me", { method: "POST", body: JSON.stringify({ u }) });
  const d = await r.json();
  return json({ ...d, u });
}

export async function passwd(req, env) {
  const u = await who(req, env); if (!u) return json({ ok: false }, 401);
  if (u === ADMIN) return json({ ok: false, error: "admin" }, 400);
  let b; try { b = await req.json(); } catch { return json({ ok: false, error: "bad" }, 400); }
  const p = String((b && b.p) || "").slice(0, 128), np = String((b && b.np) || "").slice(0, 128);
  if (np.length < 6) return json({ ok: false, error: "pw" }, 400);
  const r = await store(env).fetch("https://accounts/passwd", { method: "POST", body: JSON.stringify({ u, p, np }) });
  const d = await r.json();
  if (d.locked) return json({ ok: false, error: "locked", wait: d.locked }, 429);
  if (!d.ok) { await new Promise(r => setTimeout(r, 400)); return json({ ok: false, error: "invalid" }, 401); }
  return json({ ok: true });
}

// Trang quản trị: chỉ tài khoản "admin" được gọi
export async function admin(req, env, path) {
  if ((await who(req, env)) !== "admin") return json({ ok: false, error: "forbidden" }, 403);
  const post = (p, o) => store(env).fetch("https://accounts" + p, { method: "POST", body: JSON.stringify(o || {}) }).then((r) => r.json());
  if (path === "/api/admin/list") return json(await post("/list"));
  let b; try { b = await req.json(); } catch { return json({ ok: false, error: "bad" }, 400); }
  const u = String((b && b.u) || "").trim().toLowerCase();
  if (!NAME_RE.test(u)) return json({ ok: false, error: "name" }, 400);
  if (path === "/api/admin/delete") return json(await post("/delete", { u }));
  if (path === "/api/admin/reset") {
    const np = String((b && b.np) || "").slice(0, 128);
    if (np.length < 6) return json({ ok: false, error: "pw" }, 400);
    return json(await post("/reset", { u, np }));
  }
  return json({ ok: false }, 404);
}

// Bảng xếp hạng: GET /api/top?g=all|caro|mine|bulls|typing|c4|chess|2048
export async function top(req, env, url) {
  if (!(await who(req, env))) return json({ ok: false }, 401);
  const r = await store(env).fetch("https://accounts/top", { method: "POST", body: JSON.stringify({ g: url.searchParams.get("g") || "all" }) });
  return json(await r.json());
}

// Kỷ lục 2048: GET /api/score -> { best }, POST /api/score {score} -> { best }
export async function score(req, env) {
  const u = await who(req, env); if (!u) return json({ ok: false }, 401);
  if (u === ADMIN) return json({ ok: true, best: 0, guest: true }); // tài khoản dự phòng không lưu điểm
  if (req.method === "POST") {
    let b; try { b = await req.json(); } catch { return json({ ok: false }, 400); }
    const r = await store(env).fetch("https://accounts/best", { method: "POST", body: JSON.stringify({ u, score: b && b.score }) });
    return json(await r.json());
  }
  const r = await store(env).fetch("https://accounts/me", { method: "POST", body: JSON.stringify({ u }) });
  const d = await r.json();
  return json({ ok: !!d.ok, best: d.best2048 || 0 });
}

// Trả về tên tài khoản nếu token hợp lệ, ngược lại null.
export async function verify(token, env) {
  if (!token || typeof token !== "string" || token.length > 400) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !same(sig, await sign(env, body))) return null;
  try { const o = JSON.parse(unb64u(body)); return o && o.exp > Date.now() && typeof o.u === "string" ? o.u : null; } catch { return null; }
}
