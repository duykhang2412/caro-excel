// Kho tài khoản: 1 Durable Object (SQLite) duy nhất tên "main". Dữ liệu nằm trên Cloudflare, còn mãi sau mỗi lần deploy.
// Mật khẩu KHÔNG lưu nguyên văn: chỉ lưu PBKDF2-SHA256 (100.000 vòng) + salt ngẫu nhiên riêng cho từng tài khoản.
// Đã nâng cấp (A1): Cột `token_ver` để thu hồi ngay lập tức các token cũ khi đổi mật khẩu / admin reset.
const ITER = 100000;
export const GAMES = ["caro", "mine", "bulls", "typing", "c4", "chess"];
const MAX_2048 = 3932156;
const LIMIT = 5, LOCK_MS = 5 * 60 * 1000;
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
    this.sql.exec("CREATE TABLE IF NOT EXISTS stats (u TEXT NOT NULL, g TEXT NOT NULL, wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0, draws INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (u, g))");
    for (const c of ["wins", "losses", "token_ver"]) {
      try { this.sql.exec("ALTER TABLE users ADD COLUMN " + c + " INTEGER NOT NULL DEFAULT 0"); } catch {}
    }
    this.sql.exec("INSERT OR IGNORE INTO stats (u,g,wins,losses) SELECT u,'caro',wins,losses FROM users WHERE wins+losses>0");
  }
  getTokenVer(u) {
    const r = this.sql.exec("SELECT token_ver FROM users WHERE u=?", String(u)).toArray()[0];
    return r ? (r.token_ver | 0) : -1;
  }
  async check(u, p) {
    const now = Date.now();
    const f = this.sql.exec("SELECT n,until FROM fails WHERE k=?", u).toArray()[0];
    if (f && f.until > now) return { ok: false, locked: Math.ceil((f.until - now) / 1000) };
    const row = this.sql.exec("SELECT salt,hash,token_ver FROM users WHERE u=?", u).toArray()[0];
    const h = await hashPw(p, row ? unhex(row.salt) : new Uint8Array(16));
    if (row && h === row.hash) {
      if (f) this.sql.exec("DELETE FROM fails WHERE k=?", u);
      return { ok: true, v: row.token_ver | 0 };
    }
    const n = (f ? f.n : 0) + 1, lock = n >= LIMIT;
    this.sql.exec("INSERT INTO fails (k,n,until) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until", u, lock ? 0 : n, lock ? now + LOCK_MS : 0);
    this.sql.exec("DELETE FROM fails WHERE until>0 AND until<?", now - 3600000);
    return { ok: false, locked: lock ? LOCK_MS / 1000 : 0 };
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/tokenver") {
      const { u } = await req.json();
      const v = this.getTokenVer(u);
      return Response.json({ ok: v >= 0, v });
    }
    if (path === "/list") {
      return Response.json({ ok: true, rows: this.sql.exec("SELECT u.u AS u, u.created AS created, COALESCE(SUM(s.wins),0) AS wins, COALESCE(SUM(s.losses),0) AS losses FROM users u LEFT JOIN stats s ON s.u=u.u AND s.g!='2048' GROUP BY u.u ORDER BY u.created DESC LIMIT 200").toArray() });
    }
    if (path === "/delete") {
      const { u } = await req.json();
      for (const t of ["users", "stats"]) this.sql.exec("DELETE FROM " + t + " WHERE u=?", String(u));
      this.sql.exec("DELETE FROM fails WHERE k=?", String(u));
      return Response.json({ ok: true });
    }
    if (path === "/reset") {
      const { u, np } = await req.json();
      if (!this.sql.exec("SELECT 1 FROM users WHERE u=?", String(u)).toArray().length) return Response.json({ ok: false });
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("UPDATE users SET salt=?, hash=?, token_ver=token_ver+1 WHERE u=?", hex(salt), await hashPw(String(np), salt), String(u));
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
      this.sql.exec("UPDATE users SET salt=?, hash=?, token_ver=token_ver+1 WHERE u=?", hex(salt), await hashPw(String(np), salt), String(u));
      return Response.json({ ok: true, v: this.getTokenVer(u) });
    }
    if (path === "/top") {
      const { g } = await req.json();
      let rows;
      if (g === "2048") rows = this.sql.exec("SELECT u, best FROM stats WHERE g='2048' AND best>0 ORDER BY best DESC, u ASC LIMIT 20").toArray();
      else if (GAMES.includes(g)) rows = this.sql.exec("SELECT u, wins, losses, draws FROM stats WHERE g=? AND wins+losses+draws>0 ORDER BY wins*3+draws DESC, wins DESC, u ASC LIMIT 20", g).toArray();
      else rows = this.sql.exec("SELECT u, SUM(wins) AS wins, SUM(losses) AS losses, SUM(draws) AS draws FROM stats WHERE g!='2048' GROUP BY u HAVING SUM(wins)+SUM(losses)+SUM(draws)>0 ORDER BY SUM(wins)*3+SUM(draws) DESC, SUM(wins) DESC, u ASC LIMIT 20").toArray();
      return Response.json({ ok: true, rows });
    }
    if (path === "/result") {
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
    if (path === "/best") {
      const { u, score } = await req.json();
      const sc = Number.isInteger(score) && score >= 0 && score <= MAX_2048 ? score : -1;
      if (sc < 0 || !this.sql.exec("SELECT 1 FROM users WHERE u=?", String(u)).toArray().length) return Response.json({ ok: false });
      this.sql.exec("INSERT OR IGNORE INTO stats (u,g) VALUES (?,'2048')", String(u));
      this.sql.exec("UPDATE stats SET best=MAX(best,?) WHERE u=? AND g='2048'", sc, String(u));
      return Response.json({ ok: true, best: this.sql.exec("SELECT best FROM stats WHERE u=? AND g='2048'", String(u)).toArray()[0].best });
    }
    const b = await req.json();
    const u = String(b.u || ""), p = String(b.p || "");
    if (path === "/register") {
      if (this.sql.exec("SELECT 1 FROM users WHERE u=?", u).toArray().length) return Response.json({ ok: false, error: "exists" });
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("INSERT INTO users (u,salt,hash,created,token_ver) VALUES (?,?,?,?,0)", u, hex(salt), await hashPw(p, salt), Date.now());
      return Response.json({ ok: true, v: 0 });
    }
    return Response.json(await this.check(u, p));
  }
}
