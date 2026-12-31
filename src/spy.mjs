// Ai là gián điệp (Sheet14), theo luật Undercover: 3-20 người. Từ khóa chỉ nằm ở máy chủ.
import { report } from "./stats.mjs";
import { PAIRS } from "./spy-words.mjs";
const TTL = 6 * 3600e3, MAX = 20, SEC = { desc: 70, vote: 60, guess: 30 };
const rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const norm = (x) => String(x || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
// So khớp theo nguyên tiếng, để từ ngắn (vd "Ô") không chặn nhầm "không", "tôi"
const words = (x) => " " + norm(x).replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim() + " ";
const says = (text, word) => words(text).includes(words(word));
const fresh = () => ({ tok: [], P: [], phase: "lobby", step: "", order: [], round: 0, log: [], dl: 0, words: null, tie: null, tied: false, msg: "", white: true, used: [] });

export class SpyRoom {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env; this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get("s")) || null; });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "" });
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  err(ws, m) { this.send(ws, { t: "err", m }); }
  async save() {
    await this.ctx.storage.put("s", this.s);
    await this.ctx.storage.setAlarm(this.s.phase === "play" ? this.s.dl : Date.now() + TTL);
  }
  // Mỗi người chỉ nhận từ của mình; vai trò chỉ lộ khi bị loại hoặc hết ván
  broadcast(gone) {
    const s = this.s; if (!s) return;
    const socks = this.ctx.getWebSockets().filter((w) => w !== gone);
    const on = new Set(socks.map((w) => (w.deserializeAttachment() || {}).i));
    const host = this.host(on);
    const over = s.phase === "over";
    const base = {
      phase: s.phase, step: s.step, round: s.round, white: s.white, msg: s.msg, log: s.log, writers: s.step === "desc" ? s.order : [],
      tie: s.tie, host, seq: s.seq || 0, dur: SEC[s.step] || 0, rem: Math.max(0, s.dl - Date.now()), words: over ? s.words : null,
      P: s.P.map((p, i) => ({ n: p.n, alive: p.alive, on: on.has(i), pts: p.pts, voted: p.vote !== -1, sent: !!p.clue, role: over || !p.alive ? p.role : "" })),
    };
    for (const w of socks) {
      const a = w.deserializeAttachment(); if (!a || a.i === undefined) continue;
      const p = s.P[a.i];
      this.send(w, { t: "state", me: p ? a.i : -1, word: p ? p.word : "", boss: a.i === host || a.user === "admin", vote: p ? p.vote : -1, clue: p ? p.clue || "" : "", s: base });
    }
  }
  // Trưởng phòng = người vào sớm nhất đang online, để phòng không kẹt khi người tạo thoát
  host(on) {
    if (!on) on = new Set(this.ctx.getWebSockets().map((w) => (w.deserializeAttachment() || {}).i));
    const i = this.s.P.findIndex((_, k) => on.has(k));
    return i < 0 ? 0 : i;
  }
  // Kết thúc sớm bước mô tả hoặc bỏ phiếu. seq chống bấm đúp làm nhảy luôn 2 bước.
  async skip(seq) {
    const s = this.s;
    if (s.phase !== "play" || seq !== (s.seq || 0)) return false;
    if (s.step === "desc") this.reveal();
    else if (s.step === "vote") await this.tally(true);
    else return false;
    return true;
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    const a = ws.deserializeAttachment(), s = this.s;
    if (!s || !a) return;
    // admin được kết thúc sớm cả khi chỉ đang xem
    if (m.t === "skip") {
      if (a.user !== "admin" && !(a.i >= 0 && a.i === this.host())) return;
      if (await this.skip(m.seq)) { await this.save(); this.broadcast(); }
      return;
    }
    if (!(a.i >= 0)) return;
    const me = s.P[a.i];
    if (m.t === "start" && a.i === this.host() && s.phase !== "play") {
      if (s.P.length < 3) return this.err(ws, "Cần ít nhất 3 người chơi.");
      this.start(!!m.white);
    } else if (s.phase !== "play" || !me) return;
    else if (m.t === "clue" && s.step === "desc" && s.order.includes(a.i)) {
      const v = String(m.v || "").trim().slice(0, 60);
      if (!v) return;
      if (me.word && says(v, me.word)) return this.err(ws, "Không được nói chính từ khóa của bạn.");
      me.clue = v; // giấu cho tới khi công bố
      if (s.order.every((i) => s.P[i].clue)) this.reveal();
    } else if (m.t === "vote" && s.step === "vote" && me.alive) {
      const t = s.P[m.i];
      // -2 là phiếu trắng
      if (m.i !== -2 && (!t || !t.alive || m.i === a.i || (s.tie && !s.tie.includes(m.i)))) return;
      me.vote = m.i;
      if (s.P.every((p) => !p.alive || p.vote !== -1)) await this.tally();
    } else if (m.t === "guess" && s.step === "guess" && s.order[0] === a.i) await this.guess(m.v);
    else return;
    await this.save(); this.broadcast();
  }
  start(white) {
    const s = this.s, n = s.P.length;
    let uc = n < 7 ? 1 : n < 10 ? 2 : n < 14 ? 3 : 4;
    const mw = !white || n < 5 ? 0 : n < 14 ? 1 : 2;
    const roles = s.P.map((_, i) => (i < uc ? "U" : i < uc + mw ? "W" : "C"));
    for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [roles[i], roles[j]] = [roles[j], roles[i]]; }
    // Không lặp lại từ đã ra trong phòng; hết kho thì mới quay vòng
    let pool = PAIRS.filter((p) => !p.some((x) => (s.used || []).includes(x)));
    if (!pool.length) { s.used = []; pool = PAIRS; }
    const pair = pool[rnd(pool.length)], f = rnd(2), civ = pair[f], und = pair[1 - f];
    s.P.forEach((p, i) => Object.assign(p, { alive: true, role: roles[i], word: roles[i] === "C" ? civ : roles[i] === "U" ? und : "", vote: -1 }));
    s.used = (s.used || []).concat(pair);
    Object.assign(s, { phase: "play", words: [civ, und], round: 0, log: [], white, msg: "" });
    this.describe();
  }
  timer(step) { this.s.step = step; this.s.seq = (this.s.seq || 0) + 1; this.s.dl = Date.now() + SEC[step] * 1000; }
  // only: danh sách người hòa phiếu cần mô tả thêm
  describe(only) {
    const s = this.s;
    let ids = only || s.P.map((_, i) => i).filter((i) => s.P[i].alive);
    if (!only) { s.round++; s.tied = false; }
    s.tie = only || null; s.order = ids;
    s.P.forEach((p) => { p.vote = -1; p.clue = ""; });
    this.timer("desc");
  }
  // Công bố mọi mô tả cùng một lúc: khi hết giờ, hoặc khi tất cả đã gửi
  reveal() {
    const s = this.s;
    for (const i of s.order) { s.log.push({ r: s.round, i, v: s.P[i].clue || "(bỏ lượt)" }); s.P[i].clue = ""; }
    s.log = s.log.slice(-200);
    this.timer("vote");
  }
  async tally(forced) {
    const s = this.s, c = {};
    for (const p of s.P) if (p.alive && p.vote >= 0) c[p.vote] = (c[p.vote] || 0) + 1;
    const max = Math.max(0, ...Object.values(c)), top = Object.keys(c).filter((i) => c[i] === max).map(Number);
    const blank = s.P.filter((p) => p.alive && p.vote === -2).length;
    // trưởng phòng bấm sớm khi chưa ai bỏ phiếu: sang vòng mới thay vì hủy ván
    if (!max && !blank && forced) { s.msg = "Kết thúc sớm khi chưa có phiếu, vòng này không ai bị loại."; return this.describe(); }
    if (!max && !blank) { s.phase = "lobby"; s.step = ""; s.msg = "Không ai bỏ phiếu, ván đã hủy."; return; }
    if (blank && blank >= max) { s.msg = "Phiếu trắng nhiều nhất (" + blank + "), vòng này không ai bị loại."; return this.describe(); }
    if (top.length > 1) {
      if (!s.tied) { s.tied = true; s.msg = "Hòa phiếu: " + top.map((i) => s.P[i].n).join(", ") + " mô tả thêm rồi bỏ phiếu lại."; return this.describe(top); }
      s.msg = "Tiếp tục hòa phiếu, vòng này không ai bị loại."; return this.describe();
    }
    const x = top[0], p = s.P[x];
    p.alive = false;
    s.msg = p.n + " bị loại, vai trò: " + { C: "Dân thường", U: "Gián điệp", W: "Mr. White" }[p.role] + ".";
    if (p.role === "W") { s.order = [x]; this.timer("guess"); return; }
    await this.check();
  }
  async guess(v) {
    const s = this.s, x = s.order[0];
    if (words(v) === words(s.words[0])) return this.finish([x], s.P[x].n + " (Mr. White) đoán đúng từ của dân thường và thắng!");
    s.msg = s.P[x].n + " đoán sai: “" + String(v || "").slice(0, 40) + "”.";
    await this.check();
  }
  async check() {
    const s = this.s, ids = s.P.map((_, i) => i), alive = s.P.filter((p) => p.alive);
    const civ = alive.filter((p) => p.role === "C").length;
    if (civ === alive.length) return this.finish(ids.filter((i) => s.P[i].role === "C"), "Dân thường thắng!");
    if (civ <= 1) return this.finish(ids.filter((i) => s.P[i].role !== "C"), "Phe xâm nhập (Gián điệp, Mr. White) thắng!");
    this.describe();
  }
  async finish(win, text) {
    const s = this.s;
    s.phase = "over"; s.step = ""; s.msg += " " + text;
    for (const i of win) s.P[i].pts += { C: 2, U: 10, W: 6 }[s.P[i].role]; // điểm theo luật Undercover
    await report(this.env, "spy", s.P.map((p, i) => ({ u: p.u, r: win.includes(i) ? "w" : "l" })));
  }
  async join(ws, m) {
    const token = String(m.token || "").slice(0, 64), user = (ws.deserializeAttachment() || {}).user || "";
    if (!token) return this.err(ws, "Thiếu mã định danh.");
    let s = this.s, i = s ? s.tok.indexOf(token) : -1;
    if (i < 0) {
      if (m.create) { if (s) return this.err(ws, "Mã phòng đã tồn tại, hãy tạo lại."); s = this.s = fresh(); }
      else if (!s) return this.err(ws, "Không tìm thấy phòng.");
      if (s.phase !== "play" && s.P.length < MAX) {
        s.tok.push(token); i = s.P.push({ n: "", u: user, alive: true, role: "", word: "", vote: -1, pts: 0 }) - 1;
      }
    }
    if (i >= 0) {
      s.P[i].n = String(m.name || "").trim().slice(0, 16) || "Người chơi";
      for (const w of this.ctx.getWebSockets()) if (w !== ws && (w.deserializeAttachment() || {}).i === i) { try { w.close(1000, "replaced"); } catch {} }
    }
    ws.serializeAttachment({ i, user });
    await this.save(); this.broadcast();
  }
  async webSocketClose(ws) { try { ws.close(1000, "bye"); } catch {} this.broadcast(ws); }
  async webSocketError(ws) { this.broadcast(ws); }
  async alarm() {
    const s = this.s;
    if (s && s.phase === "play") {
      if (Date.now() >= s.dl - 50) {
        if (s.step === "desc") this.reveal();
        else if (s.step === "vote") await this.tally();
        else await this.guess("");
        this.broadcast();
      }
      return this.save();
    }
    if (!this.ctx.getWebSockets().length) { await this.ctx.storage.deleteAll(); this.s = null; }
    else await this.ctx.storage.setAlarm(Date.now() + TTL);
  }
}
