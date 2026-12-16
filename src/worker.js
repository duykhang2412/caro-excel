import * as M from "./mono.mjs";
export { DrawRoom } from "./draw.mjs";

// ---- Chat realtime: dùng chung cho cả phòng caro và phòng cờ tỉ phú ----
async function doChat(room, ws, name, m) {
  const text = String(m.text || "").trim().slice(0, 300);
  if (!text) return;
  const now = Date.now();
  if (ws._lc && now - ws._lc < 400) return; // chống spam
  ws._lc = now;
  const msg = { n: name, t: text, at: now };
  room.chat.push(msg);
  if (room.chat.length > 80) room.chat.shift();
  await room.ctx.storage.put("chat", room.chat);
  const out = JSON.stringify({ t: "chat", m: msg });
  for (const w of room.ctx.getWebSockets()) {
    const a = w.deserializeAttachment();
    if (a && (a.side || a.i !== undefined)) { try { w.send(out); } catch {} }
  }
}
// Caro online: Cloudflare Worker + Durable Object (1 phòng = 1 Durable Object).
// Máy chủ giữ trạng thái ván cờ, kiểm tra luật, rồi đẩy trạng thái cho cả 2 người qua WebSocket.

const D4 = [[0, 1], [1, 0], [1, 1], [1, -1]];
const MAX_COORD = 999;
const ROOM_TTL_MS = 6 * 3600 * 1000; // phòng trống 6 giờ thì bị xoá

function fresh() {
  return { m: [], turn: "X", X: "", O: "", winner: "", line: [], wX: 0, wO: 0, tok: { X: "", O: "" } };
}

function check(B, r, c, p) {
  for (const d of D4) {
    const line = [[r, c]];
    for (const q of [-1, 1]) {
      let y = r + d[0] * q, x = c + d[1] * q;
      while (B[y + "," + x] === p) { line.push([y, x]); y += d[0] * q; x += d[1] * q; }
    }
    if (line.length >= 5) return line;
  }
  return null;
}

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get("s")) || null; this.chat = (await ctx.storage.get("chat")) || []; });
    // "ping" -> "pong" tự động, không đánh thức Durable Object
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  err(ws, code) { try { ws.send(JSON.stringify({ t: "err", code })); } catch {} }

  async save() {
    await this.ctx.storage.put("s", this.s);
    await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
  }

  pub(except) {
    const s = this.s, on = { X: false, O: false };
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      const a = w.deserializeAttachment();
      if (a && a.side) on[a.side] = true;
    }
    return { m: s.m, turn: s.turn, X: s.X, O: s.O, winner: s.winner, line: s.line, wX: s.wX, wO: s.wO, on };
  }

  broadcast(except) {
    if (!this.s) return;
    const msg = JSON.stringify({ t: "state", s: this.pub(except) });
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      const a = w.deserializeAttachment();
      if (a && a.side) { try { w.send(msg); } catch {} }
    }
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    if (m.t === "chat") { const a = ws.deserializeAttachment(); if (a && a.side && this.s) return doChat(this, ws, this.s[a.side] || "?", m); return; }
    const a = ws.deserializeAttachment();
    if (!a || !a.side || !this.s) return;
    if (m.t === "move") return this.move(a.side, m);
    if (m.t === "again") {
      const s = this.s;
      s.m = []; s.turn = "X"; s.winner = ""; s.line = [];
      await this.save(); this.broadcast();
    }
  }

  async join(ws, m) {
    const token = String(m.token || "").slice(0, 64);
    if (!token) return this.err(ws, "badtoken");
    const name = String(m.name || "").trim().slice(0, 16) || "Người chơi";
    let s = this.s;
    let side = s ? (s.tok.X === token ? "X" : s.tok.O === token ? "O" : null) : null; // kết nối lại
    if (!side) {
      if (m.create) {
        if (s) return this.err(ws, "taken");
        s = this.s = fresh();
        side = m.side === "O" ? "O" : "X";
      } else {
        if (!s) return this.err(ws, "notfound");
        side = !s.tok.X ? "X" : !s.tok.O ? "O" : null;
        if (!side) return this.err(ws, "full");
      }
      s.tok[side] = token;
    }
    s[side] = name;
    for (const w of this.ctx.getWebSockets()) { // đá kết nối cũ của cùng người chơi
      if (w === ws) continue;
      const a = w.deserializeAttachment();
      if (a && a.side === side) { try { w.close(1000, "replaced"); } catch {} }
    }
    ws.serializeAttachment({ side });
    ws.send(JSON.stringify({ t: "you", side }));
    ws.send(JSON.stringify({ t: "chat-history", m: this.chat }));
    await this.save();
    this.broadcast();
  }

  async move(side, m) {
    const s = this.s, r = m.r, c = m.c;
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || c < 0 || r > MAX_COORD || c > MAX_COORD) return;
    if (!s.tok.X || !s.tok.O || s.winner || s.turn !== side) return;
    const B = {};
    for (const v of s.m) B[v[0] + "," + v[1]] = v[2];
    if (B[r + "," + c]) return;
    s.m.push([r, c, side]); B[r + "," + c] = side;
    const w = check(B, r, c, side);
    if (w) { s.line = w; s.winner = side; s["w" + side]++; }
    else { s.line = []; s.turn = side === "X" ? "O" : "X"; }
    await this.save();
    this.broadcast();
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {}
    this.broadcast(ws);
  }
  async webSocketError(ws) { this.broadcast(ws); }

  async alarm() {
    if (this.ctx.getWebSockets().length === 0) { await this.ctx.storage.deleteAll(); this.s = null; this.chat = []; }
    else await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
  }
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const m = u.pathname.match(/^\/(ws|wsm|wsd)\/([A-Z0-9]{4})$/);
    if (m) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
      const ns = m[1] === "ws" ? env.ROOMS : m[1] === "wsm" ? env.MONO : env.DRAW;
      return ns.get(ns.idFromName(m[2])).fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
};

// ---------------- Cờ tỉ phú: 1 phòng = 1 Durable Object, tối đa 4 người ----------------
export class MonoRoom {
  constructor(ctx, env) {
    this.ctx = ctx; this.g = null;
    ctx.blockConcurrencyWhile(async () => { this.g = (await ctx.storage.get("g")) || null; this.chat = (await ctx.storage.get("chat")) || []; });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  err(ws, code) { try { ws.send(JSON.stringify({ t: "err", code })); } catch {} }
  async save() { await this.ctx.storage.put("g", this.g); await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS); }
  seated(except) {
    const on = [];
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.i !== undefined) on[a.i] = true; }
    return on;
  }
  broadcast(except) {
    if (!this.g) return;
    const msg = JSON.stringify({ t: "state", s: M.pub(this.g, this.seated(except)) });
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      const a = w.deserializeAttachment();
      if (a && a.i !== undefined) { try { w.send(msg); } catch {} }
    }
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    if (m.t === "chat") { const a = ws.deserializeAttachment(); if (a && a.i !== undefined && this.g) return doChat(this, ws, this.g.pl[a.i].n, m); return; }
    const a = ws.deserializeAttachment();
    if (!a || a.i === undefined || !this.g) return;
    if (M.act(this.g, a.i, m) === "") { await this.save(); this.broadcast(); }
  }
  async join(ws, m) {
    const token = String(m.token || "").slice(0, 64);
    if (!token) return this.err(ws, "badtoken");
    const name = String(m.name || "").trim().slice(0, 16) || "Người dùng";
    let g = this.g, i = g ? g.pl.findIndex(p => p.tok === token) : -1;
    if (i < 0) {
      if (m.create) { if (g) return this.err(ws, "taken"); g = this.g = M.newGame(); }
      else { if (!g) return this.err(ws, "notfound"); if (g.started) return this.err(ws, "started"); }
      i = M.addPlayer(g, token, name);
      if (i < 0) return this.err(ws, "full");
    } else g.pl[i].n = name;
    for (const w of this.ctx.getWebSockets()) {
      if (w === ws) continue;
      const a = w.deserializeAttachment();
      if (a && a.i === i) { try { w.close(1000, "replaced"); } catch {} }
    }
    ws.serializeAttachment({ i });
    ws.send(JSON.stringify({ t: "you", i, sq: M.SQ }));
    ws.send(JSON.stringify({ t: "chat-history", m: this.chat }));
    await this.save(); this.broadcast();
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {} this.broadcast(ws); }
  async webSocketError(ws) { this.broadcast(ws); }
  async alarm() {
    if (this.ctx.getWebSockets().length === 0) { await this.ctx.storage.deleteAll(); this.g = null; this.chat = []; }
    else await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
  }
}
