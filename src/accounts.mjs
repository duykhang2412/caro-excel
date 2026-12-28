// Kho tài khoản: 1 Durable Object (SQLite) duy nhất tên "main". Dữ liệu nằm trên Cloudflare, còn mãi sau mỗi lần deploy.
// Mật khẩu KHÔNG lưu nguyên văn: chỉ lưu PBKDF2-SHA256 (100.000 vòng) + salt ngẫu nhiên riêng cho từng tài khoản.
// Đã nâng cấp:
// - Cột `token_ver`: thu hồi token cũ khi đổi mật khẩu / admin reset / khóa tài khoản.
// - Cột `last_seen`: lưu timestamp hoạt động gần nhất để tính Online / Offline bao nhiêu tiếng.
// - Cột `banned`: khóa tạm / cấm tài khoản từ Admin Dashboard.
const ITER = 100000;
export const GAMES = ["caro", "mine", "bulls", "typing", "c4", "chess", "noitu", "spy"];
const MAX_2048 = 3932156;
const LIMIT = 5, LOCK_MS = 5 * 60 * 1000;
const ONLINE_WINDOW_MS = 2 * 60 * 1000; // coi là online nếu có hoạt động trong 2 phút gần nhất

const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, k, 256));
}

const mime = (h) => h[0] === 0x47 ? "image/gif" : h[0] === 0x52 ? "image/webp" : h[0] === 0x89 ? "image/png" : "image/jpeg";
export class Accounts {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS users (u TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS fails (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS stats (u TEXT NOT NULL, g TEXT NOT NULL, wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0, draws INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (u, g))");
    for (const c of ["wins", "losses", "token_ver", "last_seen", "banned"]) {
      try { this.sql.exec("ALTER TABLE users ADD COLUMN " + c + " INTEGER NOT NULL DEFAULT 0"); } catch {}
    }
    this.sql.exec("INSERT OR IGNORE INTO stats (u,g,wins,losses) SELECT u,'caro',wins,losses FROM users WHERE wins+losses>0");
  }
  getUserMeta(u) {
    const r = this.sql.exec("SELECT token_ver, banned, last_seen FROM users WHERE u=?", String(u)).toArray()[0];
    return r ? { v: r.token_ver | 0, banned: !!(r.banned | 0), last_seen: r.last_seen || 0 } : null;
  }
  touch(u) {
    this.sql.exec("UPDATE users SET last_seen=? WHERE u=?", Date.now(), String(u));
  }
  async check(u, p) {
    const now = Date.now();
    const f = this.sql.exec("SELECT n,until FROM fails WHERE k=?", u).toArray()[0];
    if (f && f.until > now) return { ok: false, locked: Math.ceil((f.until - now) / 1000) };
    const row = this.sql.exec("SELECT salt,hash,token_ver,banned FROM users WHERE u=?", u).toArray()[0];
    const h = await hashPw(p, row ? unhex(row.salt) : new Uint8Array(16));
    if (row && h === row.hash) {
      if (row.banned) return { ok: false, banned: true };
      if (f) this.sql.exec("DELETE FROM fails WHERE k=?", u);
      this.touch(u);
      return { ok: true, v: row.token_ver | 0 };
    }
    const n = (f ? f.n : 0) + 1, lock = n >= LIMIT;
    this.sql.exec("INSERT INTO fails (k,n,until) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until", u, lock ? 0 : n, lock ? now + LOCK_MS : 0);
    this.sql.exec("DELETE FROM fails WHERE until>0 AND until<?", now - 3600000);
    return { ok: false, locked: lock ? LOCK_MS / 1000 : 0 };
  }
  async fetch(req) {
    const url = new URL(req.url), path = url.pathname;
    this.sql.exec("CREATE TABLE IF NOT EXISTS profiles (u TEXT PRIMARY KEY, data TEXT NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS imgs (id TEXT PRIMARY KEY, u TEXT NOT NULL, kind TEXT NOT NULL, data BLOB NOT NULL, created INTEGER NOT NULL)");
    const prof = (u) => JSON.parse(this.sql.exec("SELECT data FROM profiles WHERE u=?", u).toArray()[0]?.data || "{}");
    const save = (u, d) => this.sql.exec("INSERT OR REPLACE INTO profiles (u,data) VALUES (?,?)", u, JSON.stringify(d));
    this.sql.exec("CREATE TABLE IF NOT EXISTS lib (id TEXT PRIMARY KEY, u TEXT NOT NULL, t TEXT NOT NULL, name TEXT NOT NULL, created INTEGER NOT NULL)");
    if (path === "/lib") {
      const b = await req.json(), admin = b.me === "admin";
      if (b.del) {
        if (this.sql.exec("SELECT 1 FROM lib WHERE id=? AND (u=? OR ?=1)", b.del, b.me, admin ? 1 : 0).toArray().length) {
          this.sql.exec("DELETE FROM lib WHERE id=?", b.del);
          this.sql.exec("DELETE FROM imgs WHERE id=?", b.del);
        }
        return Response.json({ ok: true });
      }
      return Response.json({ ok: true, items: this.sql.exec("SELECT id, u, t, name FROM lib ORDER BY created LIMIT 300").toArray() });
    }
    if (path === "/ladd") {
      const u = url.searchParams.get("u"), t = url.searchParams.get("t"), name = url.searchParams.get("n"), id = crypto.randomUUID();
      const n = this.sql.exec("SELECT COUNT(*) AS n FROM lib WHERE u=? AND t=?", u, t).one().n;
      if (t === "e" && this.sql.exec("SELECT 1 FROM lib WHERE t='e' AND name=?", name).toArray().length) return Response.json({ ok: false, error: "Tên emoji đã có" });
      if (n >= (u === "admin" ? 100 : 20)) return Response.json({ ok: false, error: "Đã đạt giới hạn, hãy xóa bớt" });
      this.sql.exec("INSERT INTO imgs (id,u,kind,data,created) VALUES (?,?,?,?,?)", id, u, t, await req.arrayBuffer(), Date.now());
      this.sql.exec("INSERT INTO lib (id,u,t,name,created) VALUES (?,?,?,?,?)", id, u, t, name, Date.now());
      return Response.json({ ok: true });
    }
    if (path === "/pget") {
      const { u } = await req.json();
      const user = this.sql.exec("SELECT created, last_seen, banned FROM users WHERE u=?", u).toArray()[0] || null;
      const stats = this.sql.exec("SELECT g, wins, losses, draws, best FROM stats WHERE u=?", u).toArray();
      return Response.json({ ok: true, u, user, stats, profile: prof(u) });
    }
    if (path === "/pset") {
      const { u, profile } = await req.json();
      save(u, { ...prof(u), ...profile });
      return Response.json({ ok: true });
    }
    if (path === "/iput") {
      const u = url.searchParams.get("u"), kind = url.searchParams.get("k"), id = crypto.randomUUID();
      if (kind === "a") this.sql.exec("DELETE FROM imgs WHERE u=? AND kind='a'", u);
      this.sql.exec("INSERT INTO imgs (id,u,kind,data,created) VALUES (?,?,?,?,?)", id, u, kind, await req.arrayBuffer(), Date.now());
      this.sql.exec("DELETE FROM imgs WHERE u=? AND kind='c' AND id NOT IN (SELECT id FROM imgs WHERE u=? AND kind='c' ORDER BY created DESC LIMIT 100)", u, u);
      if (kind === "a") save(u, { ...prof(u), avatar: "/img/" + id });
      return Response.json({ ok: true, url: "/img/" + id });
    }
    if (path === "/idel") {
      this.sql.exec("DELETE FROM imgs WHERE id=? AND kind='c'", url.searchParams.get("id"));
      return Response.json({ ok: true });
    }
    if (path.startsWith("/x-")) {
      this.sql.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
      this.sql.exec("CREATE TABLE IF NOT EXISTS audit (at INTEGER NOT NULL, act TEXT NOT NULL, target TEXT NOT NULL)");
      const b = await req.json().catch(() => ({})), all = (q, ...a) => this.sql.exec(q, ...a).toArray();
      const log = (act, t) => this.sql.exec("INSERT INTO audit VALUES (?,?,?)", Date.now(), act, String(t || ""));
      let out = {};
      if (path === "/x-social") {
        out.avatars = {};
        for (const r of all("SELECT u, data FROM profiles")) { const a = JSON.parse(r.data).avatar; if (a) out.avatars[r.u] = a; }
        out.notice = all("SELECT v FROM kv WHERE k='notice'")[0]?.v || "";
      }
      if (path === "/x-card") { const p = prof(b.u); out.card = { u: b.u, name: p.name, bio: p.bio, avatar: p.avatar }; }
      if (path === "/x-over") {
        out.fresh = all("SELECT u, created FROM users WHERE created>? ORDER BY created DESC", Date.now() - 7 * 864e5);
        out.usage = all("SELECT kind, COUNT(*) AS n, SUM(LENGTH(data)) AS size FROM imgs GROUP BY kind");
      }
      if (path === "/x-imgs") out.items = all("SELECT id, u, kind, LENGTH(data) AS size, created FROM imgs ORDER BY created DESC LIMIT 200");
      if (path === "/x-imgdel") {
        const r = all("SELECT u, kind FROM imgs WHERE id=?", b.id)[0];
        if (r) {
          this.sql.exec("DELETE FROM imgs WHERE id=?", b.id);
          this.sql.exec("DELETE FROM lib WHERE id=?", b.id);
          if (r.kind === "a") save(r.u, { ...prof(r.u), avatar: "" });
          log("Xóa ảnh", r.u);
        }
      }
      if (path === "/x-notice") { this.sql.exec("INSERT OR REPLACE INTO kv VALUES ('notice',?)", String(b.text || "").slice(0, 300)); log("Thông báo chung", b.text); }
      if (path === "/x-audit") log(b.act, b.u);
      if (path === "/x-log") out.items = all("SELECT at, act, target FROM audit ORDER BY at DESC LIMIT 200");
      return Response.json({ ok: true, ...out });
    }
    if (path === "/iget") {
      const r = this.sql.exec("SELECT data FROM imgs WHERE id=?", url.searchParams.get("id")).toArray()[0];
      return r ? new Response(r.data, { headers: { "content-type": mime(new Uint8Array(r.data)), "x-content-type-options": "nosniff", "cache-control": "public, max-age=86400" } }) : new Response("Not found", { status: 404 });
    }
    const now = Date.now();

    if (path === "/tokenver") {
      const { u } = await req.json();
      const meta = this.getUserMeta(u);
      if (!meta || meta.banned) return Response.json({ ok: false, v: -1 });
      this.touch(u);
      return Response.json({ ok: true, v: meta.v });
    }

    if (path === "/heartbeat") {
      const { u } = await req.json();
      if (u && this.sql.exec("SELECT 1 FROM users WHERE u=?", String(u)).toArray().length) this.touch(u);
      return Response.json({ ok: true, now });
    }

    // Danh sách online / offline công khai (chỉ trả tên, trạng thái online, last_seen, không lộ thông tin nhạy cảm)
    if (path === "/presence") {
      const rows = this.sql.exec("SELECT u, last_seen, COALESCE((SELECT SUM(wins) FROM stats s WHERE s.u=users.u AND s.g!='2048'),0) AS wins FROM users WHERE banned=0 ORDER BY last_seen DESC, u ASC LIMIT 200").toArray();
      const list = rows.map((r) => ({
        u: r.u,
        last_seen: r.last_seen || 0,
        online: !!r.last_seen && (now - r.last_seen) <= ONLINE_WINDOW_MS,
        wins: r.wins | 0
      }));
      return Response.json({ ok: true, now, onlineCount: list.filter((x) => x.online).length, total: list.length, rows: list });
    }

    // Admin Dashboard: danh sách đầy đủ tài khoản + thống kê
    if (path === "/list") {
      const rows = this.sql.exec(`
        SELECT u.u AS u, u.created AS created, u.last_seen AS last_seen, u.banned AS banned,
               COALESCE(SUM(CASE WHEN s.g!='2048' THEN s.wins ELSE 0 END),0) AS wins,
               COALESCE(SUM(CASE WHEN s.g!='2048' THEN s.losses ELSE 0 END),0) AS losses,
               COALESCE(SUM(CASE WHEN s.g!='2048' THEN s.draws ELSE 0 END),0) AS draws,
               COALESCE(MAX(CASE WHEN s.g='2048' THEN s.best ELSE 0 END),0) AS best2048
        FROM users u LEFT JOIN stats s ON s.u=u.u
        GROUP BY u.u ORDER BY u.last_seen DESC, u.created DESC LIMIT 300
      `).toArray().map((r) => ({
        u: r.u,
        created: r.created,
        last_seen: r.last_seen || 0,
        online: !!r.last_seen && (now - r.last_seen) <= ONLINE_WINDOW_MS,
        banned: !!(r.banned | 0),
        wins: r.wins | 0,
        losses: r.losses | 0,
        draws: r.draws | 0,
        best2048: r.best2048 | 0
      }));
      const totalUsers = rows.length;
      const onlineUsers = rows.filter((x) => x.online).length;
      const bannedUsers = rows.filter((x) => x.banned).length;
      const gamesPlayed = rows.reduce((a, x) => a + x.wins + x.losses + x.draws, 0);
      return Response.json({ ok: true, now, summary: { totalUsers, onlineUsers, bannedUsers, gamesPlayed }, rows });
    }

    if (path === "/ban") {
      const { u, banned } = await req.json();
      if (!this.sql.exec("SELECT 1 FROM users WHERE u=?", String(u)).toArray().length) return Response.json({ ok: false });
      this.sql.exec("UPDATE users SET banned=?, token_ver=token_ver+1 WHERE u=?", banned ? 1 : 0, String(u));
      return Response.json({ ok: true });
    }

    if (path === "/delete") {
      const { u } = await req.json();
      for (const t of ["users", "stats", "profiles", "imgs", "lib"]) this.sql.exec("DELETE FROM " + t + " WHERE u=?", String(u));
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
      const r = this.sql.exec("SELECT created, last_seen FROM users WHERE u=?", String(u)).toArray()[0];
      if (!r) return Response.json({ ok: false });
      const a = this.sql.exec("SELECT COALESCE(SUM(wins),0) AS w, COALESCE(SUM(losses),0) AS l, COALESCE(SUM(draws),0) AS d FROM stats WHERE u=? AND g!='2048'", String(u)).toArray()[0];
      const pts = a.w * 3 + a.d;
      const rank = a.w + a.l + a.d > 0 ? this.sql.exec("SELECT COUNT(*) AS c FROM (SELECT SUM(wins)*3+SUM(draws) AS p FROM stats WHERE g!='2048' GROUP BY u) WHERE p>?", pts).toArray()[0].c + 1 : 0;
      const b = this.sql.exec("SELECT best FROM stats WHERE u=? AND g='2048'", String(u)).toArray()[0];
      return Response.json({ ok: true, created: r.created, last_seen: r.last_seen || 0, wins: a.w, losses: a.l, draws: a.d, rank, best2048: b ? b.best : 0 });
    }

    if (path === "/passwd") {
      const { u, p, np } = await req.json();
      const c = await this.check(String(u), String(p));
      if (!c.ok) return Response.json(c);
      const salt = crypto.getRandomValues(new Uint8Array(16));
      this.sql.exec("UPDATE users SET salt=?, hash=?, token_ver=token_ver+1 WHERE u=?", hex(salt), await hashPw(String(np), salt), String(u));
      return Response.json({ ok: true, v: this.getUserMeta(u).v });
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
        for (const x of rows.slice(0, 20)) {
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
      this.sql.exec("INSERT INTO users (u,salt,hash,created,token_ver,last_seen,banned) VALUES (?,?,?,?,0,?,0)", u, hex(salt), await hashPw(p, salt), now, now);
      return Response.json({ ok: true, v: 0 });
    }
    return Response.json(await this.check(u, p));
  }
}
