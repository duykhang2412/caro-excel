// Kho tài khoản: 1 Durable Object (SQLite) duy nhất tên "main". Dữ liệu nằm trên Cloudflare, còn mãi sau mỗi lần deploy.
// Mật khẩu KHÔNG lưu nguyên văn: chỉ lưu PBKDF2-SHA256 (100.000 vòng) + salt ngẫu nhiên riêng cho từng tài khoản.
const ITER = 100000;
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, k, 256));
}

export class Accounts {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS users (u TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL)");
  }
  async fetch(req) {
    const b = await req.json();
    const u = String(b.u || ""), p = String(b.p || "");
    if (new URL(req.url).pathname === "/register") {
      if (this.sql.exec("SELECT 1 FROM users WHERE u=?", u).toArray().length) return Response.json({ ok: false, error: "exists" });
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("INSERT INTO users (u,salt,hash,created) VALUES (?,?,?,?)", u, hex(salt), await hashPw(p, salt), Date.now());
      return Response.json({ ok: true });
    }
    const row = this.sql.exec("SELECT salt,hash FROM users WHERE u=?", u).toArray()[0];
    // vẫn tính hash khi không có tài khoản, để thời gian phản hồi không lộ tài khoản nào tồn tại
    const h = await hashPw(p, row ? unhex(row.salt) : new Uint8Array(16));
    return Response.json({ ok: !!row && h === row.hash });
  }
}
