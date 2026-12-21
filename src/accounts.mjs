// Kho tài khoản: 1 Durable Object (SQLite) duy nhất tên "main". Dữ liệu nằm trên Cloudflare, còn mãi sau mỗi lần deploy.
// Mật khẩu KHÔNG lưu nguyên văn: chỉ lưu PBKDF2-SHA256 (100.000 vòng) + salt ngẫu nhiên riêng cho từng tài khoản.
const ITER = 100000;
const LIMIT = 5, LOCK_MS = 5 * 60 * 1000; // sai LIMIT lần liên tiếp thì khóa LOCK_MS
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
    this.sql.exec("CREATE TABLE IF NOT EXISTS fails (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)");
    // thêm cột thống kê (bỏ qua lỗi nếu cột đã có từ trước)
    for (const c of ["wins", "losses"]) { try { this.sql.exec("ALTER TABLE users ADD COLUMN " + c + " INTEGER NOT NULL DEFAULT 0"); } catch {} }
  }
  // Kiểm tra mật khẩu có chống đoán: sai 5 lần liên tiếp thì khóa tài khoản đó 5 phút.
  async check(u, p) {
    const now = Date.now();
    const f = this.sql.exec("SELECT n,until FROM fails WHERE k=?", u).toArray()[0];
    if (f && f.until > now) return { ok: false, locked: Math.ceil((f.until - now) / 1000) };
    const row = this.sql.exec("SELECT salt,hash FROM users WHERE u=?", u).toArray()[0];
    // vẫn tính hash khi không có tài khoản, để thời gian phản hồi không lộ tài khoản nào tồn tại
    const h = await hashPw(p, row ? unhex(row.salt) : new Uint8Array(16));
    if (row && h === row.hash) { if (f) this.sql.exec("DELETE FROM fails WHERE k=?", u); return { ok: true }; }
    const n = (f ? f.n : 0) + 1, lock = n >= LIMIT;
    this.sql.exec("INSERT INTO fails (k,n,until) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until", u, lock ? 0 : n, lock ? now + LOCK_MS : 0);
    this.sql.exec("DELETE FROM fails WHERE until>0 AND until<?", now - 3600000); // dọn các bản ghi khóa đã cũ
    return { ok: false, locked: lock ? LOCK_MS / 1000 : 0 };
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/list") { // dành cho trang quản trị
      return Response.json({ ok: true, rows: this.sql.exec("SELECT u,created,wins,losses FROM users ORDER BY created DESC LIMIT 200").toArray() });
    }
    if (path === "/delete") {
      const { u } = await req.json();
      this.sql.exec("DELETE FROM users WHERE u=?", String(u)); this.sql.exec("DELETE FROM fails WHERE k=?", String(u));
      return Response.json({ ok: true });
    }
    if (path === "/reset") { // admin đặt lại mật khẩu cho người khác (không cần mật khẩu cũ), đồng thời mở khóa
      const { u, np } = await req.json();
      if (!this.sql.exec("SELECT 1 FROM users WHERE u=?", String(u)).toArray().length) return Response.json({ ok: false });
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("UPDATE users SET salt=?, hash=? WHERE u=?", hex(salt), await hashPw(String(np), salt), String(u));
      this.sql.exec("DELETE FROM fails WHERE k=?", String(u));
      return Response.json({ ok: true });
    }
    if (path === "/me") {
      const { u } = await req.json();
      const r = this.sql.exec("SELECT created,wins,losses FROM users WHERE u=?", String(u)).toArray()[0];
      if (!r) return Response.json({ ok: false });
      const rank = r.wins + r.losses > 0 ? this.sql.exec("SELECT COUNT(*) AS c FROM users WHERE wins>?", r.wins).toArray()[0].c + 1 : 0;
      return Response.json({ ok: true, created: r.created, wins: r.wins, losses: r.losses, rank });
    }
    if (path === "/passwd") {
      const { u, p, np } = await req.json();
      const c = await this.check(String(u), String(p));
      if (!c.ok) return Response.json(c);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("UPDATE users SET salt=?, hash=? WHERE u=?", hex(salt), await hashPw(String(np), salt), String(u));
      return Response.json({ ok: true });
    }
    if (path === "/top") {
      const rows = this.sql.exec("SELECT u,wins,losses FROM users WHERE wins+losses>0 ORDER BY wins DESC, losses ASC, u ASC LIMIT 20").toArray();
      return Response.json({ ok: true, rows });
    }
    if (path === "/result") { // ghi kết quả 1 ván: w = người thắng, l = người thua (tài khoản không tồn tại thì bỏ qua)
      const { w, l } = await req.json();
      if (w && l && w !== l) {
        this.sql.exec("UPDATE users SET wins=wins+1 WHERE u=?", String(w));
        this.sql.exec("UPDATE users SET losses=losses+1 WHERE u=?", String(l));
      }
      return Response.json({ ok: true });
    }
    const b = await req.json();
    const u = String(b.u || ""), p = String(b.p || "");
    if (new URL(req.url).pathname === "/register") {
      if (this.sql.exec("SELECT 1 FROM users WHERE u=?", u).toArray().length) return Response.json({ ok: false, error: "exists" });
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("INSERT INTO users (u,salt,hash,created) VALUES (?,?,?,?)", u, hex(salt), await hashPw(p, salt), Date.now());
      return Response.json({ ok: true });
    }
    return Response.json(await this.check(u, p));
  }
}
