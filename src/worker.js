import { login, register, me, passwd, admin, verify } from "./auth.mjs";
import { newsResponse } from "./news.mjs";
export { DrawRoom } from "./draw.mjs";
export { Accounts } from "./accounts.mjs";
export { MineRoom } from "./mine.mjs";
export { BullRoom } from "./bulls.mjs";
export { TypeRoom } from "./typing.mjs";
export { C4Room } from "./connect4.mjs";
export { ChessRoom } from "./chess.mjs";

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
  return { m: [], turn: "X", X: "", O: "", winner: "", line: [], wX: 0, wO: 0, tok: { X: "", O: "" }, users: { X: "", O: "" }, tl: 0, dl: 0, draw: "", result: "" };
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
    this.env = env;
    this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get("s")) || null; this.chat = (await ctx.storage.get("chat")) || []; });
    // "ping" -> "pong" tự động, không đánh thức Durable Object
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "" }); // tên tài khoản do máy chủ gắn, client không giả được
    return new Response(null, { status: 101, webSocket: client });
  }

  err(ws, code) { try { ws.send(JSON.stringify({ t: "err", code })); } catch {} }

  async save() {
    await this.ctx.storage.put("s", this.s);
    const s = this.s, at = Date.now() + ROOM_TTL_MS;
    await this.ctx.storage.setAlarm(s && s.dl && !s.winner ? Math.min(at, s.dl + 100) : at); // báo thức sớm hơn để xử thua khi hết giờ
  }

  pub(except) {
    const s = this.s, on = { X: false, O: false };
    let spec = 0;
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      const a = w.deserializeAttachment();
      if (a && a.side === "S") spec++;
      else if (a && a.side) on[a.side] = true;
    }
    return { m: s.m, turn: s.turn, X: s.X, O: s.O, winner: s.winner, line: s.line, wX: s.wX, wO: s.wO, on, spec, tl: s.tl || 0, rem: s.dl && !s.winner ? Math.max(0, s.dl - Date.now()) : 0, draw: s.draw || "", result: s.result || "" };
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
    if (m.t === "chat") { const a = ws.deserializeAttachment(); if (a && a.side && this.s) return doChat(this, ws, a.side === "S" ? "👁 " + (a.name || "Khán giả") : this.s[a.side] || "?", m); return; }
    const a = ws.deserializeAttachment();
    if (!a || !a.side || a.side === "S" || !this.s) return; // khán giả (S) chỉ xem và chat
    if (m.t === "move") return this.move(a.side, m);
    const s = this.s, other = a.side === "X" ? "O" : "X";
    if (m.t === "again") {
      s.m = []; s.turn = "X"; s.winner = ""; s.line = []; s.result = ""; s.draw = ""; s.dl = 0;
      await this.save(); this.broadcast();
    } else if (s.tok.X && s.tok.O && !s.winner) {
      if (m.t === "resign") await this.end(other, "resign");
      else if (m.t === "draw") { if (s.draw === other) await this.end("D", "draw"); else if (!s.draw) s.draw = a.side; }
      else if (m.t === "nodraw") { if (s.draw === other) s.draw = ""; }
      else return;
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
        s.tl = [15, 30, 60].includes(m.tl) ? m.tl : 0; // giới hạn thời gian mỗi nước (giây), 0 = không giới hạn
        side = m.side === "O" ? "O" : "X";
      } else {
        if (!s) return this.err(ws, "notfound");
        side = !s.tok.X ? "X" : !s.tok.O ? "O" : null;
        if (!side) { // đủ 2 người: vào với tư cách khán giả
          const a1 = ws.deserializeAttachment() || {};
          ws.serializeAttachment({ side: "S", user: a1.user || "", name });
          ws.send(JSON.stringify({ t: "you", side: "S" }));
          ws.send(JSON.stringify({ t: "chat-history", m: this.chat }));
          this.broadcast();
          return;
        }
      }
      s.tok[side] = token;
    }
    s[side] = name;
    for (const w of this.ctx.getWebSockets()) { // đá kết nối cũ của cùng người chơi
      if (w === ws) continue;
      const a = w.deserializeAttachment();
      if (a && a.side === side) { try { w.close(1000, "replaced"); } catch {} }
    }
    const a0 = ws.deserializeAttachment() || {};
    s.users = s.users || { X: "", O: "" };
    s.users[side] = a0.user || "";
    ws.serializeAttachment({ side, user: a0.user || "" });
    ws.send(JSON.stringify({ t: "you", side }));
    ws.send(JSON.stringify({ t: "chat-history", m: this.chat }));
    await this.save();
    this.broadcast();
  }

  async move(side, m) {
    const s = this.s, r = m.r, c = m.c;
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || c < 0 || r > MAX_COORD || c > MAX_COORD) return;
    if (!s.tok.X || !s.tok.O || s.winner || s.turn !== side) return;
    if (s.dl && Date.now() > s.dl + 1000) { await this.end(side === "X" ? "O" : "X", "time"); await this.save(); this.broadcast(); return; }
    const B = {};
    for (const v of s.m) B[v[0] + "," + v[1]] = v[2];
    if (B[r + "," + c]) return;
    s.m.push([r, c, side]); B[r + "," + c] = side;
    const w = check(B, r, c, side);
    s.draw = "";
    if (w) { s.line = w; await this.end(side, "line"); }
    else { s.line = []; s.turn = side === "X" ? "O" : "X"; s.dl = s.tl ? Date.now() + s.tl * 1000 : 0; }
    await this.save();
    this.broadcast();
  }

  // Kết thúc ván: win = "X" | "O" | "D" (hòa); how = line | resign | time | draw. Chỉ ván có người thắng mới tính thắng/thua.
  async end(win, how) {
    const s = this.s;
    s.winner = win; s.result = how; s.draw = ""; s.dl = 0;
    if (win !== "X" && win !== "O") return;
    s["w" + win]++;
    const u = s.users || {}, lose = win === "X" ? "O" : "X";
    try { await this.env.ACCOUNTS.get(this.env.ACCOUNTS.idFromName("main")).fetch("https://accounts/result", { method: "POST", body: JSON.stringify({ w: u[win], l: u[lose] }) }); } catch {}
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {}
    this.broadcast(ws);
  }
  async webSocketError(ws) { this.broadcast(ws); }

  async alarm() {
    const s = this.s;
    if (s && s.dl && !s.winner && Date.now() >= s.dl - 50) { // hết giờ: người đang đến lượt bị xử thua
      await this.end(s.turn === "X" ? "O" : "X", "time"); await this.save(); this.broadcast(); return;
    }
    if (this.ctx.getWebSockets().length === 0) { await this.ctx.storage.deleteAll(); this.s = null; this.chat = []; }
    else await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
  }
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (u.pathname === "/api/login") {
      if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return login(req, env);
    }
    if (u.pathname === "/api/register") {
      if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return register(req, env);
    }
    if (u.pathname.startsWith("/api/admin/")) return admin(req, env, u.pathname);
    if (u.pathname === "/api/me") return me(req, env);
    if (u.pathname === "/api/passwd") {
      if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
      return passwd(req, env);
    }
    if (u.pathname === "/api/top") {
      const tk = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
      if (!(await verify(tk, env))) return new Response("Unauthorized", { status: 401 });
      const r = await env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main")).fetch("https://accounts/top");
      return new Response(await r.text(), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }
    if (u.pathname === "/api/news") {
      const tk = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
      if (!(await verify(tk, env))) return new Response("Unauthorized", { status: 401 });
      return newsResponse(ctx);
    }
    const m = u.pathname.match(/^\/(ws|wsd|wsm|wsb|wst|wsc|wsk)\/([A-Z0-9]{4})$/);
    if (m) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
      const user = await verify(u.searchParams.get("t"), env);
      if (!user) return new Response("Unauthorized", { status: 401 }); // phải đăng nhập mới vào được phòng
      const ns = m[1] === "ws" ? env.ROOMS : m[1] === "wsd" ? env.DRAW : m[1] === "wsb" ? env.BULLS : m[1] === "wst" ? env.TYPING : m[1] === "wsc" ? env.C4 : m[1] === "wsk" ? env.CHESS : env.MINE;
      const r2 = new Request(req); r2.headers.set("x-user", user); // ghi đè, client không giả được
      return ns.get(ns.idFromName(m[2])).fetch(r2);
    }
    return env.ASSETS.fetch(req);
  },
};
