// Phòng Nối chữ (Sheet11): tối đa 10 người/máy. Từ điển: src/dict.txt (mỗi dòng một từ 2 tiếng)
import RAW from "./dict.txt";
import { report } from "./stats.mjs";
const norm = (w) => String(w || "").normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ")
  .replace(/(ò|ó|ỏ|õ|ọ)(a|e)(?![\p{L}])/gu, (m, a, b) => "o" + (b === "a" ? { ò: "à", ó: "á", ỏ: "ả", õ: "ã", ọ: "ạ" } : { ò: "è", ó: "é", ỏ: "ẻ", õ: "ẽ", ọ: "ẹ" })[a])
  .replace(/(ù|ú|ủ|ũ|ụ)y(?![\p{L}])/gu, (m, a) => "u" + { ù: "ỳ", ú: "ý", ủ: "ỷ", ũ: "ỹ", ụ: "ỵ" }[a]);
const DICT = new Set(RAW.split("\n")), BY = new Map();
for (const w of DICT) { const k = w.split(" ")[0]; (BY.get(k) || BY.set(k, []).get(k)).push(w); }
const TURN = 20000;
const next = (last, used) => (BY.get(last.split(" ")[1]) || []).filter((w) => !used.includes(w));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class NoiTuRoom {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get("s"); });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(req) {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "" });
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  async sync() {
    const s = this.s;
    await this.ctx.storage.put("s", s);
    await this.ctx.storage.setAlarm(s.on ? (s.p[s.turn].bot ? Date.now() + 1200 : s.dl) : Date.now() + 3600000);
    for (const w of this.ctx.getWebSockets()) {
      const me = s.p.findIndex((p) => p.tok === w.deserializeAttachment().tok);
      if (me < 0 && !w.deserializeAttachment().spec) continue;
      this.send(w, { t: "state", me, s: { on: s.on, turn: s.turn, word: s.word, log: s.log, hist: s.hist || [], sec: (s.ms || TURN) / 1000, win: s.win, rem: s.on ? Math.max(0, s.dl - Date.now()) : 0, p: s.p.map((p) => ({ name: p.name, score: p.score, out: p.out, bot: p.bot })) } });
    }
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const a = ws.deserializeAttachment();
    if (m.t === "join") {
      const tok = String(m.token || "").slice(0, 64); if (!tok) return;
      if (!this.s) { if (!m.create) return this.send(ws, { t: "err", m: "Không tìm thấy phòng." }); this.s = { p: [], on: false, turn: 0, word: "", used: [], log: [], win: "" }; }
      if (!this.s.p.some((p) => p.tok === tok)) {
        if (this.s.on || this.s.p.length >= 10) { ws.serializeAttachment({ ...a, tok, spec: true }); return this.sync(); }
        this.s.p.push({ tok, user: a.user, name: String(m.name || a.user || "Người chơi").slice(0, 16), score: 0, out: false, bot: 0 });
      }
      ws.serializeAttachment({ ...a, tok });
      return this.sync();
    }
    const s = this.s; if (!s) return;
    const me = s.p.findIndex((p) => p.tok === a.tok); if (me < 0) return;
    if (m.t === "bot" && me === 0 && !s.on && s.p.length < 10) s.p.push({ tok: "bot" + s.p.length, name: "Máy " + s.p.length, score: 0, out: false, bot: [1, 2, 3].includes(m.lv) ? m.lv : 2 });
    else if (m.t === "start" && me === 0 && !s.on && s.p.length > 1) {
      s.p.forEach((p) => { p.score = 0; p.out = false; });
      let w; do w = pick([...DICT]); while (next(w, []).length < 8);
      Object.assign(s, { on: true, turn: 0, word: w, used: [w], hist: [], ms: [10, 20, 30, 60].includes(m.sec) ? m.sec * 1000 : TURN, log: ["Từ mở đầu: " + w], win: "", });
      s.dl = Date.now() + s.ms;
    } else if (m.t === "word" && s.on && s.turn === me) {
      const w = norm(m.w), need = s.word.split(" ")[1];
      const bad = w.split(" ")[0] !== need ? "Từ phải bắt đầu bằng “" + need + "”." : !DICT.has(w) ? "Từ không có trong từ điển." : s.used.includes(w) ? "Từ này đã dùng rồi." : "";
      if (bad) {
        s.hist = [...(s.hist || []), { n: s.p[me].name, w: String(m.w || "").slice(0, 60), bad }].slice(-500);
        await this.sync();
        return this.send(ws, { t: "err", m: bad });
      }
      this.play(w);
    } else return;
    await this.sync();
  }
  step() { const s = this.s; do s.turn = (s.turn + 1) % s.p.length; while (s.p[s.turn].out); s.dl = Date.now() + (s.ms || TURN); }
  play(w) {
    const s = this.s, p = s.p[s.turn], pts = s.dl - Date.now() > (s.ms || TURN) / 2 ? 2 : 1;
    p.score += pts; s.word = w; s.used.push(w);
    s.hist = [...(s.hist || []), { n: p.name, w, pts }].slice(-500);
    s.log = [p.name + ": " + w + " (+" + pts + ")", ...s.log].slice(0, 12);
    this.step();
  }
  async drop() {
    const s = this.s, p = s.p[s.turn];
    p.out = true; s.hist = [...(s.hist || []), { n: p.name, w: "—", bad: "Hết giờ / bí từ" }].slice(-500); s.log = [p.name + " bị loại", ...s.log].slice(0, 12);
    const left = s.p.filter((x) => !x.out);
    if (left.length > 1) {
      let w = s.word; if (!next(w, s.used).length) { do w = pick([...DICT]); while (next(w, s.used).length < 8); s.word = w; s.used.push(w); s.log.unshift("Bí từ, đổi từ mới: " + w); }
      return this.step();
    }
    left[0].score += 5; s.on = false; s.win = left[0].name;
    if (!s.p.some((x) => x.bot)) await report(this.env, "noitu", s.p.map((x) => ({ u: x.user, r: x === left[0] ? "w" : "l" })));
  }
  async alarm() {
    const s = this.s;
    if (!this.ctx.getWebSockets().length) { await this.ctx.storage.deleteAll(); this.s = null; return; }
    if (!s) return;
    if (s.on) {
      const p = s.p[s.turn], c = next(s.word, s.used);
      if (p.bot) {
        if (!c.length || (p.bot === 1 && Math.random() < 0.15)) await this.drop();
        else this.play(p.bot === 3 ? c.sort((x, y) => next(x, s.used).length - next(y, s.used).length)[0] : pick(c));
      } else if (Date.now() >= s.dl - 50) await this.drop();
    }
    await this.sync();
  }
  webSocketClose(ws) { try { ws.close(1000, "bye"); } catch {} }
}
