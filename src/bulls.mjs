// Bulls and Cows 2 người (Sheet5): Durable Object BullRoom, 1 mã phòng = 1 object.
// Mỗi người giấu 1 số 4 chữ số khác nhau; lần lượt đoán số của đối thủ.
// Bulls = đúng chữ số đúng vị trí, Cows = đúng chữ số sai vị trí. Ai đoán trúng 4 bulls trước thì thắng.
// Số bí mật chỉ nằm ở máy chủ: mỗi người chỉ nhận được số của chính mình, số đối thủ chỉ lộ khi hết ván.
import { report } from "./stats.mjs";
const TTL = 6 * 3600 * 1000;
const okNum = (n) => typeof n === "string" && /^\d{4}$/.test(n) && new Set(n).size === 4;
const other = (x) => (x === "X" ? "O" : "X");
const fresh = () => ({ sec: { X: "", O: "" }, tok: { X: "", O: "" }, names: { X: "", O: "" }, users: { X: "", O: "" }, turn: "", g: [], winner: "", w: { X: 0, O: 0 }, first: "X" });

export class BullRoom {
  constructor(ctx, env) {
    this.env = env; this.ctx = ctx; this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get("s")) || null; });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "" }); // tên tài khoản do máy chủ gắn vào, client không giả được
    return new Response(null, { status: 101, webSocket: client });
  }
  err(ws, code) { try { ws.send(JSON.stringify({ t: "err", code })); } catch {} }
  async save() { await this.ctx.storage.put("s", this.s); await this.ctx.storage.setAlarm(Date.now() + TTL); }
  phase() {
    const s = this.s;
    if (!s.tok.X || !s.tok.O) return "wait";
    if (!s.sec.X || !s.sec.O) return "setup";
    return s.winner ? "over" : "play";
  }
  pubFor(side, on) {
    const s = this.s, ph = this.phase();
    return { names: s.names, phase: ph, turn: s.turn, g: s.g, winner: s.winner, w: s.w, me: side, mine: s.sec[side], set: { X: !!s.sec.X, O: !!s.sec.O }, opp: ph === "over" ? s.sec[other(side)] : "", on };
  }
  broadcast(except) {
    if (!this.s) return;
    const on = { X: false, O: false };
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.side && a.side !== "S") on[a.side] = true; }
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue; const a = w.deserializeAttachment();
      if (a && a.side) { try { w.send(JSON.stringify({ t: "state", s: this.pubFor(a.side, on) })); } catch {} }
    }
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    if ((ws.deserializeAttachment() || {}).side === "S") return;
    const a = ws.deserializeAttachment(), s = this.s;
    if (!a || !a.side || !s) return;
    const me = a.side, ph = this.phase();
    if (m.t === "secret") {
      if (ph !== "setup" || s.sec[me] || !okNum(m.n)) return;
      s.sec[me] = m.n;
      if (s.sec.X && s.sec.O) s.turn = s.first;
    } else if (m.t === "guess") {
      if (ph !== "play" || s.turn !== me || !okNum(m.n)) return;
      const sec = s.sec[other(me)]; let b = 0, c = 0;
      for (let i = 0; i < 4; i++) { if (m.n[i] === sec[i]) b++; else if (sec.includes(m.n[i])) c++; }
      s.g.push({ p: me, n: m.n, b, c });
      if (b === 4) { s.winner = me; s.w[me]++; await report(this.env, "bulls", [{ u: (s.users || {})[me], r: "w" }, { u: (s.users || {})[other(me)], r: "l" }]); } else s.turn = other(me);
    } else if (m.t === "again") {
      if (ph !== "over") return;
      s.first = other(s.first); s.sec = { X: "", O: "" }; s.g = []; s.winner = ""; s.turn = "";
    } else return;
    await this.save(); this.broadcast();
  }
  watch(ws, seat) {
    ws.serializeAttachment({ ...(ws.deserializeAttachment() || {}), ...seat });
    ws.send(JSON.stringify({ t: "you", ...seat }));
    
    this.broadcast();
  }
  async join(ws, m) {
    const token = String(m.token || "").slice(0, 64);
    if (!token) return this.err(ws, "badtoken");
    const name = String(m.name || "").trim().slice(0, 16) || "Người chơi", u0 = (ws.deserializeAttachment() || {}).user || "";
    let s = this.s;
    let side = s ? (s.tok.X === token ? "X" : s.tok.O === token ? "O" : null) : null;
    if (!side) {
      if (m.create) { if (s) return this.err(ws, "taken"); s = this.s = fresh(); side = "X"; }
      else {
        if (!s) return this.err(ws, "notfound");
        side = !s.tok.X ? "X" : !s.tok.O ? "O" : null;
        if (!side) return this.watch(ws, { side: "S" });
      }
      s.tok[side] = token;
    }
    s.names[side] = name; s.users = s.users || { X: "", O: "" }; s.users[side] = u0;
    for (const w of this.ctx.getWebSockets()) { if (w === ws) continue; const a = w.deserializeAttachment(); if (a && a.side === side) { try { w.close(1000, "replaced"); } catch {} } }
    ws.serializeAttachment({ side, user: u0 });
    ws.send(JSON.stringify({ t: "you", side }));
    await this.save(); this.broadcast();
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {} this.broadcast(ws); }
  async webSocketError(ws) { this.broadcast(ws); }
  async alarm() {
    if (this.ctx.getWebSockets().length === 0) { await this.ctx.storage.deleteAll(); this.s = null; }
    else await this.ctx.storage.setAlarm(Date.now() + TTL);
  }
}
