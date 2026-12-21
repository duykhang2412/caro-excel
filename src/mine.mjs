// Dò mìn nhiều người (Sheet4): Durable Object MineRoom, 1 mã phòng = 1 object.
// Máy chủ giữ vị trí mìn bí mật, chỉ gửi cho client chuỗi trạng thái từng ô.
// Luật: ai cũng mở được ô. Mở ô an toàn +1 điểm/ô; mở trúng mìn -5 điểm (ván vẫn tiếp tục). Hết ô an toàn thì ván kết thúc, điểm cao nhất thắng.
const R = 16, C = 16, M = 40, MAX = 8, TTL = 6 * 3600 * 1000;
const N = R * C;
function nb(i) {
  const r = (i / C) | 0, c = i % C, o = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const y = r + dr, x = c + dc;
    if (y >= 0 && y < R && x >= 0 && x < C) o.push(y * C + x);
  }
  return o;
}
const board = () => new Array(N).fill(".");
// b[i]: "." chưa mở | "F" cắm cờ | "0".."8" đã mở | "*" mìn đã nổ | "m" mìn lộ ra khi hết ván
const fresh = () => ({ b: board(), mines: null, P: [], tok: [], over: false, left: N - M });

export class MineRoom {
  constructor(ctx) {
    this.ctx = ctx; this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get("s")) || null; });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  err(ws, code) { try { ws.send(JSON.stringify({ t: "err", code })); } catch {} }
  async save() { await this.ctx.storage.put("s", this.s); await this.ctx.storage.setAlarm(Date.now() + TTL); }
  pub(except) {
    const s = this.s, on = s.P.map(() => false);
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.i !== undefined) on[a.i] = true; }
    return { R, C, M, b: s.b.join(""), over: s.over, left: s.left, P: s.P.map((p, i) => ({ n: p.n, s: p.s, w: p.w, on: on[i] })) };
  }
  broadcast(except) {
    if (!this.s) return;
    const msg = JSON.stringify({ t: "state", s: this.pub(except) });
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.i !== undefined) { try { w.send(msg); } catch {} } }
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    const a = ws.deserializeAttachment();
    if (!a || a.i === undefined || !this.s) return;
    const s = this.s;
    if (m.t === "reveal" || m.t === "flag") {
      const c = m.c;
      if (!Number.isInteger(c) || c < 0 || c >= N || s.over) return;
      if (m.t === "flag") { if (s.b[c] === ".") s.b[c] = "F"; else if (s.b[c] === "F") s.b[c] = "."; }
      else this.reveal(a.i, c);
      await this.save(); this.broadcast();
    } else if (m.t === "again" && s.over) {
      const keep = s.P.map((p) => ({ n: p.n, s: 0, w: p.w }));
      Object.assign(s, { b: board(), mines: null, over: false, left: N - M, P: keep });
      await this.save(); this.broadcast();
    }
  }
  reveal(pi, c) {
    const s = this.s, p = s.P[pi];
    if (s.b[c] !== ".") return;
    if (!s.mines) { // mìn chỉ được đặt ở lần mở đầu tiên, tránh ô đó và các ô quanh nó
      const bad = new Set([c, ...nb(c)]), pool = [];
      for (let i = 0; i < N; i++) if (!bad.has(i)) pool.push(i);
      const rnd = crypto.getRandomValues(new Uint32Array(M));
      for (let k = 0; k < M; k++) { const j = k + (rnd[k] % (pool.length - k)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
      s.mines = pool.slice(0, M);
    }
    const ms = new Set(s.mines);
    if (ms.has(c)) { s.b[c] = "*"; p.s -= 5; return; }
    const st = [c];
    while (st.length) {
      const i = st.pop();
      if (s.b[i] !== ".") continue;
      const n = nb(i), k = n.filter((x) => ms.has(x)).length;
      s.b[i] = String(k); p.s++; s.left--;
      if (k === 0) for (const x of n) if (s.b[x] === ".") st.push(x);
    }
    if (s.left <= 0) {
      s.over = true;
      for (const i of s.mines) if (s.b[i] === "." || s.b[i] === "F") s.b[i] = "m";
      const top = Math.max(...s.P.map((q) => q.s));
      for (const q of s.P) if (q.s === top) q.w++;
    }
  }
  async join(ws, m) {
    const token = String(m.token || "").slice(0, 64);
    if (!token) return this.err(ws, "badtoken");
    const name = String(m.name || "").trim().slice(0, 16) || "Người chơi";
    let s = this.s, i = s ? s.tok.indexOf(token) : -1;
    if (i < 0) {
      if (m.create) { if (s) return this.err(ws, "taken"); s = this.s = fresh(); }
      else if (!s) return this.err(ws, "notfound");
      if (s.P.length >= MAX) return this.err(ws, "full");
      s.tok.push(token); s.P.push({ n: name, s: 0, w: 0 }); i = s.P.length - 1;
    }
    s.P[i].n = name;
    for (const w of this.ctx.getWebSockets()) { // đá kết nối cũ của cùng người chơi
      if (w === ws) continue; const a = w.deserializeAttachment();
      if (a && a.i === i) { try { w.close(1000, "replaced"); } catch {} }
    }
    ws.serializeAttachment({ i });
    ws.send(JSON.stringify({ t: "you", i }));
    await this.save(); this.broadcast();
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {} this.broadcast(ws); }
  async webSocketError(ws) { this.broadcast(ws); }
  async alarm() {
    if (this.ctx.getWebSockets().length === 0) { await this.ctx.storage.deleteAll(); this.s = null; }
    else await this.ctx.storage.setAlarm(Date.now() + TTL);
  }
}
