// Đăng ký/đăng nhập: tài khoản người dùng lưu trong Durable Object `Accounts` (src/accounts.mjs).
// Tài khoản admin mặc định: admin / Minhkhangz12@ (ưu tiên secret env.ADMIN_PASSWORD nếu bạn đã cấu hình trên Cloudflare).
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
function same(a, b) {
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
async function issue(env, u, v = 0) {
  const body = b64u(enc.encode(JSON.stringify({ u, v, exp: Date.now() + TTL_MS })));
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
  return issue(env, b.u, r.v || 0);
}

export async function login(req, env) {
  const b = await read(req); if (!b) return json({ ok: false, error: "bad" }, 400);
  let ok = false, v = 0;
  if (b.u === ADMIN) {
    ok = (await sign(env, "pw:" + b.p)) === (await sign(env, "pw:" + adminPw(env)));
  } else if (NAME_RE.test(b.u)) {
    const r = await ask(env, "/login", b.u, b.p);
    if (r.locked) return json({ ok: false, error: "locked", wait: r.locked }, 429);
    if (r.banned) return json({ ok: false, error: "banned" }, 403);
    ok = r.ok; v = r.v || 0;
  }
  if (!ok) { await new Promise(r => setTimeout(r, 400)); return json({ ok: false, error: "invalid" }, 401); }
  return issue(env, b.u, v);
}

async function who(req, env) {
  const tk = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
  return verify(tk, env);
}

export async function me(req, env) {
  const u = await who(req, env); if (!u) return json({ ok: false }, 401);
  if (u === ADMIN) return json({ ok: true, u, admin: true });
  const r = await store(env).fetch("https://accounts/me", { method: "POST", body: JSON.stringify({ u }) });
  const d = await r.json();
  return json({ ...d, u });
}

export async function heartbeat(req, env) {
  const u = await who(req, env); if (!u) return json({ ok: false }, 401);
  if (u !== ADMIN) await store(env).fetch("https://accounts/heartbeat", { method: "POST", body: JSON.stringify({ u }) });
  return json({ ok: true, now: Date.now() });
}

export async function presence(req, env) {
  if (!(await who(req, env))) return json({ ok: false }, 401);
  const r = await store(env).fetch("https://accounts/presence", { method: "POST", body: "{}" });
  return json(await r.json());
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
  return issue(env, u, d.v || 0);
}

// Trang quản trị: chỉ tài khoản "admin" được gọi
export async function admin(req, env, path) {
  if ((await who(req, env)) !== ADMIN) return json({ ok: false, error: "forbidden" }, 403);
  const post = (p, o) => store(env).fetch("https://accounts" + p, { method: "POST", body: JSON.stringify(o || {}) }).then((r) => r.json());
  if (path === "/api/admin/list") return json(await post("/list"));
  const x = path.slice("/api/admin/".length);
  if (["overview", "images", "log"].includes(x)) return json(await post({ overview: "/x-over", images: "/x-imgs", log: "/x-log" }[x]));
  let b; try { b = await req.json(); } catch { return json({ ok: false, error: "bad" }, 400); }
  if (req.method === "POST" && (x === "imgdel" || x === "notice")) return json(await post("/x-" + x, { id: String(b.id || ""), text: String(b.text || "") }));
  const u = String((b && b.u) || "").trim().toLowerCase();
  if (!NAME_RE.test(u)) return json({ ok: false, error: "name" }, 400);
  if (path === "/api/admin/delete") { const r = await post("/delete", { u }); if (r.ok) await post("/x-audit", { act: "Xóa tài khoản", u }); return json(r); }
  if (path === "/api/admin/ban") { const r = await post("/ban", { u, banned: !!(b && b.banned) }); if (r.ok) await post("/x-audit", { act: b.banned ? "Khóa" : "Mở khóa", u }); return json(r); }
  if (path === "/api/admin/reset") {
    const np = String((b && b.np) || "").slice(0, 128);
    if (np.length < 6) return json({ ok: false, error: "pw" }, 400);
    const r = await post("/reset", { u, np }); if (r.ok) await post("/x-audit", { act: "Đặt lại mật khẩu", u }); return json(r);
  }
  return json({ ok: false }, 404);
}

export async function top(req, env, url) {
  if (!(await who(req, env))) return json({ ok: false }, 401);
  const r = await store(env).fetch("https://accounts/top", { method: "POST", body: JSON.stringify({ g: url.searchParams.get("g") || "all" }) });
  return json(await r.json());
}

export async function score(req, env) {
  const u = await who(req, env); if (!u) return json({ ok: false }, 401);
  if (u === ADMIN) return json({ ok: true, best: 0, guest: true });
  if (req.method === "POST") {
    let b; try { b = await req.json(); } catch { return json({ ok: false }, 400); }
    const r = await store(env).fetch("https://accounts/best", { method: "POST", body: JSON.stringify({ u, score: b && b.score }) });
    return json(await r.json());
  }
  const r = await store(env).fetch("https://accounts/me", { method: "POST", body: JSON.stringify({ u }) });
  const d = await r.json();
  return json({ ok: !!d.ok, best: d.best2048 || 0 });
}

export async function verify(token, env) {
  if (!token || typeof token !== "string" || token.length > 400) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !same(sig, await sign(env, body))) return null;
  try {
    const o = JSON.parse(unb64u(body));
    if (!o || o.exp <= Date.now() || typeof o.u !== "string") return null;
    if (o.u === ADMIN) return ADMIN;
    const r = await store(env).fetch("https://accounts/tokenver", { method: "POST", body: JSON.stringify({ u: o.u }) });
    const d = await r.json();
    if (!d.ok || (d.v | 0) !== (o.v | 0)) return null;
    return o.u;
  } catch { return null; }
}

// Hồ sơ thành viên và ảnh tải lên. Chỉ chính chủ hoặc admin xem/sửa được hồ sơ.
export async function profile(req, env, url) {
  if (url.pathname.startsWith("/img/")) return store(env).fetch("https://accounts/iget?id=" + encodeURIComponent(url.pathname.slice(5)));
  const me = await who(req, env);
  if (!me) return json({ ok: false, error: "login" }, 401);
  if (url.pathname === "/api/social" || url.pathname === "/api/card") return store(env).fetch("https://accounts/x-" + url.pathname.slice(5), { method: "POST", body: JSON.stringify({ u: url.searchParams.get("u") || me }) });
  if (url.pathname === "/api/upload") {
    if (req.method !== "POST") return json({ ok: false }, 405);
    if ((+req.headers.get("content-length") || 0) > 400000) return json({ ok: false, error: "big" }, 413);
    const buf = await req.arrayBuffer(), h = new Uint8Array(buf.slice(0, 2));
    if (buf.byteLength > 400000 || h[0] !== 0xff || h[1] !== 0xd8) return json({ ok: false, error: "type" }, 400);
    const kind = url.searchParams.get("k") === "a" ? "a" : "c";
    return store(env).fetch("https://accounts/iput?k=" + kind + "&u=" + encodeURIComponent(me), { method: "POST", body: buf });
  }
  if (url.pathname === "/api/lib") {
    const call = (p, body) => store(env).fetch("https://accounts" + p, { method: "POST", body });
    if (req.method === "GET") return call("/lib", JSON.stringify({ me }));
    if (req.method === "DELETE") return call("/lib", JSON.stringify({ me, del: url.searchParams.get("id") || "-" }));
    if (req.method !== "POST") return json({ ok: false }, 405);
    const t = url.searchParams.get("t") === "e" ? "e" : "s", name = (url.searchParams.get("n") || "").toLowerCase();
    if (t === "e" && me !== ADMIN) return json({ ok: false, error: "Chỉ quản trị viên được thêm emoji" }, 403);
    if (t === "e" && !/^[a-z0-9_]{2,20}$/.test(name)) return json({ ok: false, error: "Tên gồm 2–20 chữ không dấu, số hoặc _" }, 400);
    if ((+req.headers.get("content-length") || 0) > 1990000) return json({ ok: false, error: "Ảnh tối đa 2 MB" }, 413);
    const buf = await req.arrayBuffer(), h = [...new Uint8Array(buf.slice(0, 12))].map((c) => String.fromCharCode(c)).join("");
    if (buf.byteLength > 1990000 || !(h.startsWith("GIF8") || h.startsWith("\x89PNG") || h.startsWith("\xff\xd8") || (h.startsWith("RIFF") && h.slice(8) === "WEBP"))) return json({ ok: false, error: "Chỉ nhận GIF, WEBP, PNG, JPG tối đa 2 MB" }, 400);
    return call("/ladd?t=" + t + "&u=" + encodeURIComponent(me) + "&n=" + encodeURIComponent(name), buf);
  }
  const u = url.searchParams.get("u") || me;
  if (u !== me && me !== ADMIN) return json({ ok: false, error: "forbidden" }, 403);
  const post = (p, o) => store(env).fetch("https://accounts" + p, { method: "POST", body: JSON.stringify(o) });
  if (req.method !== "POST") return post("/pget", { u });
  const b = (await req.json().catch(() => null)) || {}, out = {};
  for (const [k, n] of [["name", 60], ["phone", 20], ["email", 100], ["birthday", 10], ["bio", 300]]) out[k] = String(b[k] || "").slice(0, n);
  return post("/pset", { u, profile: out });
}
