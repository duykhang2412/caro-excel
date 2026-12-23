// Vẽ & đoán chữ (kiểu Skribbl / Pictionary): 1 phòng = 1 Durable Object, tối đa 10 người.
// Máy chủ giữ từ khóa bí mật, tự chấm đáp án, tính điểm, đếm giờ và gợi ý dần các chữ cái.
// Người đoán KHÔNG bao giờ nhận được từ khóa cho tới khi hết lượt.
import { pickChoices } from "./words.mjs";

const MAXP = 10;
const TTL = 6 * 3600 * 1000;      // phòng bỏ trống 6 giờ thì xoá
const PICK_MS = 15000;            // thời gian người vẽ chọn từ
const END_MS = 6500;              // thời gian hiện đáp án giữa các lượt
const GRACE = 15000;              // người vẽ mất kết nối quá lâu thì bỏ lượt
const KEEP = 30000;               // giữ ghế cho người mất mạng ít nhất chừng này (khi phòng đã đầy)
const MAXPTS = 60000;             // giới hạn tổng số toạ độ của 1 bức vẽ
const MULT = [1, 0.8, 0.65, 0.5, 0.4, 0.35, 0.3]; // hệ số theo thứ tự đoán đúng
const CLS = ["con", "cai", "chiec", "qua", "trai", "cay", "bong", "nguoi", "ngoi", "toa"];
const TIMES = [30, 45, 60, 80, 100, 120, 150];

export function norm(s) {
  return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
}
function forms(s) { // bỏ qua loại từ ở đầu: "con mèo" = "mèo"
  const n = norm(s), a = n.split(" "), r = [n];
  if (a.length > 1 && CLS.includes(a[0])) r.push(a.slice(1).join(" "));
  return r;
}
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const c = [i];
    for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[n];
}
const isL = c => /[\p{L}\p{N}]/u.test(c);
function mkHint(w, rev) { return Array.from(w).map((c, i) => isL(c) ? (rev.includes(i) ? c : "_") : c).join(""); }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function ci(v) { const n = Math.round(+v); return Number.isFinite(n) ? Math.max(0, Math.min(1000, n)) : null; }

function fresh() {
  return { ph: "lobby", pl: [], R: 3, T: 80, rd: 0, q: [], dr: -1, word: "", ch: [], hint: "", rev: [], end: 0, hAt: [], nOk: 0, log: [], used: [], dOff: 0, tn: 0, reason: "", act: Date.now() };
}

export class DrawRoom {
  constructor(ctx, env) {
    this.ctx = ctx; this.s = null; this.d = []; this.np = 0; this.chat = []; this.rej = false;
    ctx.blockConcurrencyWhile(async () => {
      const m = await ctx.storage.get(["g", "d", "chat"]);
      this.s = m.get("g") || null; this.d = m.get("d") || []; this.chat = m.get("chat") || [];
      this.np = this.d.reduce((a, x) => a + x.p.length, 0);
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "" });
    return new Response(null, { status: 101, webSocket: client });
  }

  err(ws, code) { try { ws.send(JSON.stringify({ t: "err", code })); } catch {} }

  // ---- kết nối ----
  on(except) {
    const on = new Set();
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      const a = w.deserializeAttachment();
      if (a && a.i >= 0 && this.s && a.i < this.s.pl.length) on.add(a.i);
    }
    return on;
  }
  host(on) { let h = -1; for (const i of on) if (h < 0 || i < h) h = i; return h < 0 ? 0 : h; }
  sendAll(obj, except) {
    const m = JSON.stringify(obj);
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      const a = w.deserializeAttachment();
      if (a && a.i !== undefined) { try { w.send(m); } catch {} }
    }
  }

  // ---- trạng thái gửi cho từng người (người đoán không nhận từ khóa) ----
  pub(v, on) {
    const s = this.s, ph = s.ph;
    return {
      me: v, ph, rd: s.rd, R: s.R, T: s.T, dr: s.dr, tn: s.tn, end: s.end, now: Date.now(), rs: s.reason, nOk: s.nOk,
      host: this.host(on),
      pl: s.pl.map((p, i) => ({ n: p.n, sc: p.sc, on: on.has(i), g: p.g, gain: p.gain })),
      hint: ph === "draw" ? s.hint : "",
      word: (ph === "turnend" || (ph === "draw" && (v === s.dr || (s.pl[v] && s.pl[v].g)))) ? s.word : "",
      ch: ph === "pick" && v === s.dr ? s.ch : null,
      log: s.log.slice(-15),
    };
  }
  broadcast(except) {
    if (!this.s) return;
    const on = this.on(except);
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      const a = w.deserializeAttachment();
      if (a && a.i !== undefined) { try { w.send(JSON.stringify({ t: "state", s: this.pub(a.i, on) })); } catch {} }
    }
  }
  async save() {
    this.s.act = Date.now();
    await this.ctx.storage.put("g", this.s);
  }
  async saveD() { await this.ctx.storage.put("d", this.d); }
  async sched() {
    const s = this.s, c = [Date.now() + TTL];
    if (s.ph === "pick" || s.ph === "turnend") c.push(s.end);
    if (s.ph === "draw") { c.push(s.end); for (const x of s.hAt) c.push(x); }
    if (s.dOff) c.push(s.dOff);
    await this.ctx.storage.setAlarm(Math.max(Math.min(...c), Date.now() + 20));
  }
  async commit(except) { await this.save(); await this.sched(); this.broadcast(except); }
  logPush(e) { const l = this.s.log; l.push(e); while (l.length > 40) l.shift(); }

  // ---- vòng chơi ----
  startGame() {
    const s = this.s;
    s.pl.forEach(p => { p.sc = 0; p.g = false; p.gain = 0; });
    s.rd = 1; s.q = shuffle(s.pl.map((_, i) => i)); s.used = []; s.log = []; s.tn = 0; s.dr = -1;
    this.logPush({ k: "sys", t: "Trò chơi bắt đầu! " + s.R + " vòng, mỗi lượt " + s.T + " giây." });
    this.nextTurn();
  }
  nextTurn() {
    const s = this.s, on = this.on();
    for (let guard = 0; guard < 2; guard++) {
      while (s.q.length) { const i = s.q.shift(); if (on.has(i)) return this.beginPick(i); }
      if (s.rd >= s.R) break;
      s.rd++; s.q = shuffle(s.pl.map((_, i) => i));
    }
    this.gameOver();
  }
  gameOver() {
    const s = this.s; s.ph = "over"; s.dr = -1; s.word = ""; s.hint = ""; s.end = 0; s.hAt = []; s.dOff = 0;
    s.pl.forEach(p => { p.g = false; p.gain = 0; });
    this.logPush({ k: "sys", t: "Hết trò chơi!" });
  }
  beginPick(i) {
    const s = this.s;
    s.ph = "pick"; s.dr = i; s.word = ""; s.hint = ""; s.hAt = []; s.nOk = 0; s.tn++; s.reason = ""; s.dOff = 0;
    s.pl.forEach(p => { p.g = false; p.gain = 0; });
    s.ch = pickChoices(s.used); s.end = Date.now() + PICK_MS;
    this.d = []; this.np = 0; this.rej = false; this.saveD();
    this.sendAll({ t: "dsync", d: [] });
  }
  beginDraw(w) {
    const s = this.s, now = Date.now();
    s.word = w; s.ph = "draw"; s.end = now + s.T * 1000; s.rev = []; s.hint = mkHint(w, s.rev);
    s.used.push(w); if (s.used.length > 400) s.used.shift();
    const L = Array.from(w).filter(isL).length, k = L <= 3 ? 0 : L <= 6 ? 1 : L <= 10 ? 2 : 3;
    s.hAt = [0.4, 0.65, 0.85].slice(0, k).map(f => now + Math.round(s.T * 1000 * f));
    s.ch = [];
    this.logPush({ k: "sys", t: s.pl[s.dr].n + " đang vẽ…" });
  }
  reveal() {
    const s = this.s, ch = Array.from(s.word);
    const hid = ch.map((c, i) => i).filter(i => isL(ch[i]) && !s.rev.includes(i));
    if (hid.length <= 1) return;
    s.rev.push(hid[Math.floor(Math.random() * hid.length)]);
    s.hint = mkHint(s.word, s.rev);
  }
  allDone(on) {
    const s = this.s; let n = 0;
    for (const i of on) { if (i === s.dr) continue; n++; if (!s.pl[i].g) return false; }
    return n > 0;
  }
  endTurn(reason) {
    const s = this.s;
    if (s.ph === "pick") { this.nextTurn(); return; }
    if (s.ph !== "draw") return;
    const on = this.on(), gs = s.pl.filter((p, i) => i !== s.dr && p.g);
    if (gs.length) {
      const elig = s.pl.filter((p, i) => i !== s.dr && (p.g || on.has(i))).length || 1;
      const avg = gs.reduce((a, p) => a + p.gain, 0) / gs.length;
      const dg = Math.round(avg * gs.length / elig);
      s.pl[s.dr].gain = dg; s.pl[s.dr].sc += dg;
    }
    s.ph = "turnend"; s.end = Date.now() + END_MS; s.reason = reason; s.dOff = 0; s.hAt = [];
    this.logPush({ k: "sys", t: "Từ khóa là: " + s.word });
  }

  // ---- tin nhắn ----
  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string") return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    const a = ws.deserializeAttachment(), s = this.s;
    if (!a || !s || !s.pl[a.i]) return;   // chưa vào phòng hoặc là khán giả
    const i = a.i;
    switch (m.t) {
      case "chat": return this.doChat(ws, i, m);
      case "guess": return this.guess(ws, i, m);
      case "ds": case "dp": case "de": case "du": case "dc": return this.draw(ws, i, m);
      case "cfg": {
        if (i !== this.host(this.on()) || (s.ph !== "lobby" && s.ph !== "over")) return;
        const R = Math.round(+m.R), T = Math.round(+m.T);
        if (R >= 1 && R <= 6) s.R = R;
        if (TIMES.includes(T)) s.T = T;
        return this.commit();
      }
      case "start": {
        if (i !== this.host(this.on()) || (s.ph !== "lobby" && s.ph !== "over")) return;
        if (this.on().size < 2) return this.err(ws, "need2");
        this.startGame(); return this.commit();
      }
      case "lobby": {
        if (i !== this.host(this.on()) || s.ph !== "over") return;
        s.ph = "lobby"; return this.commit();
      }
      case "pick": {
        const k = m.i;
        if (s.ph !== "pick" || i !== s.dr || !Number.isInteger(k) || k < 0 || k > 2 || !s.ch[k]) return;
        this.beginDraw(s.ch[k].w); return this.commit();
      }
    }
  }

  watch(ws, seat) {
    ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), ...seat });
    ws.send(JSON.stringify({ t: "you", ...seat }));
    ws.send(JSON.stringify({ t: "chat-history", m: this.chat })); ws.send(JSON.stringify({ t: "dsync", d: this.d }));
    if (this.s) ws.send(JSON.stringify({ t: "state", s: this.pub(seat.i, this.on()) })); // khán giả cũng thấy ván đấu
  }
  async join(ws, m) {
    const token = String(m.token || "").slice(0, 64);
    if (!token) return this.err(ws, "badtoken");
    let name = String(m.name || "").trim().slice(0, 16) || "Người chơi";
    const user = (ws.deserializeAttachment() || {}).user || "";
    let s = this.s, i = s ? s.pl.findIndex(p => p.tok === token) : -1;
    if (i < 0) {
      if (m.create) { if (s) return this.err(ws, "taken"); s = this.s = fresh(); }
      else if (!s) return this.err(ws, "notfound");
      const on = this.on(ws);
      // đóng tab rồi vào lại bằng cùng tài khoản: lấy lại đúng ghế và điểm cũ
      if (user) i = s.pl.findIndex((p, j) => p.u === user && !on.has(j));
      if (i >= 0) s.pl[i].tok = token;
    }
    if (i < 0) {
      let k = -1;
      if (s.pl.length >= MAXP) { // phòng đầy: nhường ghế của người đã thoát (ưu tiên người ít điểm)
        const on = this.on(ws), now = Date.now(), idle = s.ph === "lobby" || s.ph === "over";
        s.pl.forEach((p, j) => {
          if (on.has(j) || j === s.dr || (!idle && now - (p.off || 0) < KEEP)) return;
          if (k < 0 || p.sc < s.pl[k].sc) k = j;
        });
        if (k < 0) return this.watch(ws, { i: -1 });
      }
      const base = name; let n = 2;
      while (s.pl.some((p, j) => j !== k && p.n === name)) name = base.slice(0, 13) + " " + n++;
      const np = { n: name, tok: token, u: user, sc: 0, g: false, gain: 0 };
      if (k >= 0) { s.pl[k] = np; i = k; }
      else {
        i = s.pl.push(np) - 1;
        if (s.ph === "pick" || s.ph === "draw" || s.ph === "turnend") s.q.push(i); // vào giữa ván vẫn được vẽ trong vòng này
      }
    } else {
      const base = name; let n = 2;
      while (s.pl.some((p, j) => j !== i && p.n === name)) name = base.slice(0, 13) + " " + n++;
      s.pl[i].n = name;
      if (s.dOff && i === s.dr) s.dOff = 0;
    }
    delete s.pl[i].off;
    for (const w of this.ctx.getWebSockets()) { // đá kết nối cũ của cùng người chơi
      if (w === ws) continue;
      const a = w.deserializeAttachment();
      if (a && a.i === i) { w.serializeAttachment({ user: a.user }); try { w.close(4000, "replaced"); } catch {} }
    }
    ws.serializeAttachment({ i, user });
    ws.send(JSON.stringify({ t: "you", i, max: MAXP }));
    ws.send(JSON.stringify({ t: "chat-history", m: this.chat }));
    ws.send(JSON.stringify({ t: "dsync", d: this.d }));
    await this.commit();
  }

  // text có chứa đúng từ khóa không (bỏ dấu, bỏ loại từ, từ khóa đứng riêng trong câu cũng tính)
  hits(text) {
    const gf = forms(text), wf = forms(this.s.word);
    return gf.some(g => wf.includes(g)) || wf.some(w => w && (" " + gf[0] + " ").includes(" " + w + " "));
  }

  async guess(ws, i, m) {
    const s = this.s;
    if (s.ph !== "draw" || i === s.dr) return;
    const p = s.pl[i]; if (p.g) return;
    const raw = String(m.text || "").trim().slice(0, 60); if (!raw) return;
    const now = Date.now(); if (ws._lg && now - ws._lg < 250) return; ws._lg = now;
    const gf = forms(raw), wf = forms(s.word);
    if (this.hits(raw)) {
      const order = s.nOk++, frac = Math.max(0, (s.end - now) / (s.T * 1000));
      const pts = Math.round((100 + 400 * frac) * MULT[Math.min(order, MULT.length - 1)]);
      p.g = true; p.gain = pts; p.sc += pts;
      this.logPush({ k: "ok", n: p.n, p: pts, o: order + 1 });
      if (this.allDone(this.on())) this.endTurn("Mọi người đã đoán đúng!");
      return this.commit();
    }
    this.logPush({ k: "g", n: p.n, t: raw });
    let near = false;
    for (const g of gf) for (const w of wf) if (g.length >= 3 && Math.abs(g.length - w.length) <= 2 && lev(g, w) <= (w.length >= 7 ? 2 : 1)) near = true;
    if (near) { try { ws.send(JSON.stringify({ t: "near" })); } catch {} }
    await this.save(); this.broadcast();   // không đổi mốc thời gian nên khỏi đặt lại đồng hồ
  }

  draw(ws, i, m) {
    const s = this.s;
    if (s.ph !== "draw" || i !== s.dr) return;
    const k = m.t;
    if (k === "ds") {
      const x = ci(m.x), y = ci(m.y); if (x === null || y === null) return;
      if (this.np + 2 > MAXPTS) { this.rej = true; return this.full(ws); }
      this.rej = false;
      const c = /^#[0-9a-fA-F]{6}$/.test(m.c) ? m.c : "#000000", w = Math.max(1, Math.min(60, Math.round(+m.w) || 4));
      this.d.push({ c, w, p: [x, y] }); this.np += 2;
      this.sendAll({ t: "d", k: "s", c, w, x, y }, ws);
    } else if (k === "dp") {
      if (this.rej || !Array.isArray(m.p) || !this.d.length) return;
      const out = [];
      for (let j = 0; j + 1 < m.p.length && out.length < 80; j += 2) {
        const x = ci(m.p[j]), y = ci(m.p[j + 1]); if (x === null || y === null) break; out.push(x, y);
      }
      if (!out.length) return;
      if (this.np + out.length > MAXPTS) { this.rej = true; return this.full(ws); }
      const st = this.d[this.d.length - 1]; for (const v of out) st.p.push(v); this.np += out.length;
      this.sendAll({ t: "d", k: "p", p: out }, ws);
    } else if (k === "de") {
      return this.saveD();
    } else if (k === "du") {
      const st = this.d.pop(); if (st) this.np -= st.p.length;
      this.sendAll({ t: "d", k: "u" }, ws); return this.saveD();
    } else if (k === "dc") {
      this.d = []; this.np = 0; this.rej = false;
      this.sendAll({ t: "d", k: "c" }, ws); return this.saveD();
    }
  }

  full(ws) { this.err(ws, "full_canvas"); try { ws.send(JSON.stringify({ t: "dsync", d: this.d })); } catch {} }

  // Chat: ai cũng chat được ở mọi giai đoạn (kể cả đang vẽ). Để không lộ đáp án:
  //  - người chưa đoán mà gõ đúng từ khóa vào chat -> tính là đoán đúng (không hiện ra chat)
  //  - người vẽ / người đã đoán đúng mà gõ từ khóa -> bị chặn
  async doChat(ws, i, m) {
    const s = this.s, p = s.pl[i];
    const text = String(m.text || "").trim().slice(0, 200); if (!text) return;
    const now = Date.now(); if (ws._lc && now - ws._lc < 400) return; ws._lc = now;
    if (s.ph === "draw" && this.hits(text)) {
      if (i !== s.dr && !p.g) { ws._lg = 0; return this.guess(ws, i, { text }); }
      return this.err(ws, "leak");
    }
    const msg = { n: p.n, t: text, at: now };
    this.chat.push(msg); if (this.chat.length > 80) this.chat.shift();
    await this.ctx.storage.put("chat", this.chat);
    this.sendAll({ t: "chat", m: msg });
  }

  // ---- mất kết nối / đồng hồ ----
  async left(ws) {
    const s = this.s; if (!s) return;
    const a = ws.deserializeAttachment(), on = this.on(ws);
    let ch = false;
    if (a && s.pl[a.i] && !on.has(a.i)) {
      s.pl[a.i].off = Date.now(); ch = true;
      if ((s.ph === "pick" || s.ph === "draw") && a.i === s.dr && !s.dOff) { s.dOff = Date.now() + GRACE; ch = true; }
      else if (s.ph === "draw" && a.i !== s.dr && this.allDone(on)) { this.endTurn("Mọi người đã đoán đúng!"); ch = true; }
    }
    if (ch) { await this.save(); await this.sched(); }
    this.broadcast(ws);
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {} await this.left(ws); }
  async webSocketError(ws) { await this.left(ws); }

  async alarm() {
    const s = this.s;
    if (!s) { await this.ctx.storage.deleteAll(); return; }
    const now = Date.now(); let ch = false;
    if (s.dOff && now >= s.dOff) {
      s.dOff = 0;
      if ((s.ph === "pick" || s.ph === "draw") && !this.on().has(s.dr)) {
        ch = true;
        if (s.ph === "draw") this.endTurn("Người vẽ đã rời đi"); else this.nextTurn();
      }
    }
    if (s.ph === "pick" && now >= s.end) { this.beginDraw(s.ch[Math.floor(Math.random() * 3)].w); ch = true; }
    if (s.ph === "draw") {
      while (s.hAt.length && s.hAt[0] <= now) { s.hAt.shift(); this.reveal(); ch = true; }
      if (now >= s.end) { this.endTurn("Hết giờ!"); ch = true; }
    } else if (s.ph === "turnend" && now >= s.end) { this.nextTurn(); ch = true; }
    if (!ch && (s.ph === "lobby" || s.ph === "over") && now - (s.act || 0) >= TTL && this.ctx.getWebSockets().length === 0) {
      await this.ctx.storage.deleteAll(); this.s = null; this.d = []; this.chat = []; this.np = 0; return;
    }
    if (ch) { await this.save(); this.broadcast(); }
    await this.sched();
  }
}
