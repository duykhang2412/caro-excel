// Đăng ký/đăng nhập: tài khoản người dùng lưu trong Durable Object `Accounts` (src/accounts.mjs). USERS chỉ còn là tài khoản dự phòng.
// Token là chuỗi ký HMAC (không cần lưu trên máy chủ), hết hạn sau 24 giờ.
const USERS = { admin: "123456" };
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
  if (Object.prototype.hasOwnProperty.call(USERS, b.u)) return json({ ok: false, error: "exists" }, 409);
  const r = await ask(env, "/register", b.u, b.p);
  if (!r.ok) return json({ ok: false, error: r.error || "bad" }, 409);
  return issue(env, b.u); // đăng ký xong tự đăng nhập luôn
}

export async function login(req, env) {
  const b = await read(req); if (!b) return json({ ok: false, error: "bad" }, 400);
  let ok = false;
  if (Object.prototype.hasOwnProperty.call(USERS, b.u)) ok = (await sign(env, "pw:" + b.p)) === (await sign(env, "pw:" + USERS[b.u]));
  else if (NAME_RE.test(b.u)) ok = (await ask(env, "/login", b.u, b.p)).ok;
  if (!ok) { await new Promise(r => setTimeout(r, 400)); return json({ ok: false, error: "invalid" }, 401); }
  return issue(env, b.u);
}

// Trả về tên tài khoản nếu token hợp lệ, ngược lại null.
export async function verify(token, env) {
  if (!token || typeof token !== "string" || token.length > 400) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !same(sig, await sign(env, body))) return null;
  try { const o = JSON.parse(unb64u(body)); return o && o.exp > Date.now() && typeof o.u === "string" ? o.u : null; } catch { return null; }
}
