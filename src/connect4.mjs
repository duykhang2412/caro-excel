// Connect 4 (Sheet7): Durable Object C4Room, 2 người, bàn 7 cột x 6 hàng. Ai xếp được 4 quân liền nhau (ngang, dọc, chéo) trước thì thắng.
import { report } from "./stats.mjs";
const TTL = 6 * 3600 * 1000, COLS = 7, ROWS = 6;
const other = (x) => (x === "X" ? "O" : "X");
const fresh = () => ({ b: new Array(COLS * ROWS).fill(""), tok: { X: "", O: "" }, names: { X: "", O: "" }, users: { X: "", O: "" }, turn: "X", first: "X", winner: "", line: [], w: { X: 0, O: 0 }, last: -1 });

function four(b, i) { // trả về 4 ô thắng đi qua ô i, hoặc []
  const r = (i / COLS) | 0, c = i % COLS, p = b[i];
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [i];
    for (const sg of [1, -1]) {
      let y = r + dr * sg, x = c + dc * sg;
      while (y >= 0 && y < ROWS && x >= 0 && x < COLS && b[y * COLS + x] === p) { cells.push(y * COLS + x); y += dr * sg; x += dc * sg; }
    }
    if (cells.length >= 4) return cells; // giữ toàn bộ dãy để tô sáng
  }
  return [];
}

export class C4Room {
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
  pub(except) {
    const s = this.s, on = { X: false, O: false };
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.side && a.side !== "S") on[a.side] = true; }
    return { b: s.b.join(","), turn: s.turn, winner: s.winner, line: s.line, names: s.names, w: s.w, last: s.last, on, ready: !!(s.tok.X && s.tok.O) };
  }
  broadcast(except) {
    if (!this.s) return;
    const msg = JSON.stringify({ t: "state", s: this.pub(except) });
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.side) { try { w.send(msg); } catch {} } }
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    if ((ws.deserializeAttachment() || {}).side === "S") return;
    const a = ws.deserializeAttachment(), s = this.s;
    if (!a || !a.side || !s) return;
    if (m.t === "drop") {
      const c = m.c;
      if (!Number.isInteger(c) || c < 0 || c >= COLS || s.winner || s.turn !== a.side || !s.tok.X || !s.tok.O) return;
      let r = ROWS - 1; while (r >= 0 && s.b[r * COLS + c]) r--;
      if (r < 0) return; // cột đã đầy
      const i = r * COLS + c; s.b[i] = a.side; s.last = i;
      const l = four(s.b, i);
      if (l.length) { s.line = l; s.winner = a.side; s.w[a.side]++; }
      else if (s.b.every((x) => x)) s.winner = "D"; // đầy bàn: hòa
      else s.turn = other(a.side);
      const u = s.users || {};
      if (s.winner === "D") await report(this.env, "c4", [{ u: u.X, r: "d" }, { u: u.O, r: "d" }]);
      else if (s.winner) await report(this.env, "c4", [{ u: u[a.side], r: "w" }, { u: u[other(a.side)], r: "l" }]);
    } else if (m.t === "again") {
      if (!s.winner) return;
      s.first = other(s.first); s.b = new Array(COLS * ROWS).fill(""); s.turn = s.first; s.winner = ""; s.line = []; s.last = -1;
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
