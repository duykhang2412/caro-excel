// Kho tài khoản: 1 Durable Object (SQLite) duy nhất tên "main". Dữ liệu nằm trên Cloudflare, còn mãi sau mỗi lần deploy.
// Mật khẩu KHÔNG lưu nguyên văn: chỉ lưu PBKDF2-SHA256 (100.000 vòng) + salt ngẫu nhiên riêng cho từng tài khoản.
const ITER = 100000;
export const GAMES = ["caro", "mine", "bulls", "typing", "c4", "chess"]; // game có thắng/thua; 2048 tính riêng theo kỷ lục
const MAX_2048 = 3932156; // điểm lý thuyết tối đa của 2048, quá mức này là gian lận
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
    // Thống kê theo từng game: 1 dòng cho mỗi (tài khoản, game). best = kỷ lục điểm (game 2048).
    this.sql.exec("CREATE TABLE IF NOT EXISTS stats (u TEXT NOT NULL, g TEXT NOT NULL, wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0, draws INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (u, g))");
    // thêm cột thống kê (bỏ qua lỗi nếu cột đã có từ trước)
    for (const c of ["wins", "losses"]) { try { this.sql.exec("ALTER TABLE users ADD COLUMN " + c + " INTEGER NOT NULL DEFAULT 0"); } catch {} }
    // chuyển điểm Caro cũ (cột users.wins/losses) sang bảng stats; chạy lại nhiều lần vẫn an toàn
    this.sql.exec("INSERT OR IGNORE INTO stats (u,g,wins,losses) SELECT u,'caro',wins,losses FROM users WHERE wins+losses>0");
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
      return Response.json({ ok: true, rows: this.sql.exec("SELECT u.u AS u, u.created AS created, COALESCE(SUM(s.wins),0) AS wins, COALESCE(SUM(s.losses),0) AS losses FROM users u LEFT JOIN stats s ON s.u=u.u AND s.g!='2048' GROUP BY u.u ORDER BY u.created DESC LIMIT 200").toArray() });
    }
    if (path === "/delete") {
      const { u } = await req.json();
      for (const t of ["users", "stats"]) this.sql.exec("DELETE FROM " + t + " WHERE u=?", String(u));
      this.sql.exec("DELETE FROM fails WHERE k=?", String(u));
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
      const r = this.sql.exec("SELECT created FROM users WHERE u=?", String(u)).toArray()[0];
      if (!r) return Response.json({ ok: false });
      const a = this.sql.exec("SELECT COALESCE(SUM(wins),0) AS w, COALESCE(SUM(losses),0) AS l, COALESCE(SUM(draws),0) AS d FROM stats WHERE u=? AND g!='2048'", String(u)).toArray()[0];
      const pts = a.w * 3 + a.d;
      const rank = a.w + a.l + a.d > 0 ? this.sql.exec("SELECT COUNT(*) AS c FROM (SELECT SUM(wins)*3+SUM(draws) AS p FROM stats WHERE g!='2048' GROUP BY u) WHERE p>?", pts).toArray()[0].c + 1 : 0;
      const b = this.sql.exec("SELECT best FROM stats WHERE u=? AND g='2048'", String(u)).toArray()[0];
      return Response.json({ ok: true, created: r.created, wins: a.w, losses: a.l, draws: a.d, rank, best2048: b ? b.best : 0 });
    }
    if (path === "/passwd") {
      const { u, p, np } = await req.json();
      const c = await this.check(String(u), String(p));
      if (!c.ok) return Response.json(c);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("UPDATE users SET salt=?, hash=? WHERE u=?", hex(salt), await hashPw(String(np), salt), String(u));
      return Response.json({ ok: true });
    }
    if (path === "/top") { // bảng xếp hạng: g = "all" (tổng hợp, 3 điểm/thắng, 1 điểm/hòa), tên một game, hoặc "2048"
      const { g } = await req.json();
      let rows;
      if (g === "2048") rows = this.sql.exec("SELECT u, best FROM stats WHERE g='2048' AND best>0 ORDER BY best DESC, u ASC LIMIT 20").toArray();
      else if (GAMES.includes(g)) rows = this.sql.exec("SELECT u, wins, losses, draws FROM stats WHERE g=? AND wins+losses+draws>0 ORDER BY wins*3+draws DESC, wins DESC, u ASC LIMIT 20", g).toArray();
      else rows = this.sql.exec("SELECT u, SUM(wins) AS wins, SUM(losses) AS losses, SUM(draws) AS draws FROM stats WHERE g!='2048' GROUP BY u HAVING SUM(wins)+SUM(losses)+SUM(draws)>0 ORDER BY SUM(wins)*3+SUM(draws) DESC, SUM(wins) DESC, u ASC LIMIT 20").toArray();
      return Response.json({ ok: true, rows });
    }
    if (path === "/result") { // ghi kết quả 1 ván: { g, rows: [{u, r: "w"|"l"|"d"}] }. Tài khoản không tồn tại (khách, admin dự phòng) thì bỏ qua
      const { g, rows } = await req.json();
      if (GAMES.includes(g) && Array.isArray(rows)) {
        const col = { w: "wins", l: "losses", d: "draws" }, seen = new Set();
        for (const x of rows.slice(0, 16)) {
          const u = String((x && x.u) || ""), c = col[x && x.r];
          if (!u || !c || seen.has(u) || !this.sql.exec("SELECT 1 FROM users WHERE u=?", u).toArray().length) continue;
          seen.add(u);
          this.sql.exec("INSERT OR IGNORE INTO stats (u,g) VALUES (?,?)", u, g);
          this.sql.exec("UPDATE stats SET " + c + "=" + c + "+1 WHERE u=? AND g=?", u, g);
        }
      }
      return Response.json({ ok: true });
    }
    if (path === "/best") { // kỷ lục 2048: chỉ ghi nếu cao hơn
      const { u, score } = await req.json();
      const sc = Number.isInteger(score) && score >= 0 && score <= MAX_2048 ? score : -1;
      if (sc < 0 || !this.sql.exec("SELECT 1 FROM users WHERE u=?", String(u)).toArray().length) return Response.json({ ok: false });
      this.sql.exec("INSERT OR IGNORE INTO stats (u,g) VALUES (?,'2048')", String(u));
      this.sql.exec("UPDATE stats SET best=MAX(best,?) WHERE u=? AND g='2048'", sc, String(u));
      return Response.json({ ok: true, best: this.sql.exec("SELECT best FROM stats WHERE u=? AND g='2048'", String(u)).toArray()[0].best });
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
