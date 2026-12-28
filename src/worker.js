import { ChatRoom } from "./chat.mjs";
export { ChatRoom };
import { TftRoom as TftRoomBase } from "./tftroom.mjs";
import { kickable } from "./kick.mjs";
export const TftRoom = kickable(TftRoomBase);
import { report } from "./stats.mjs";
import { login, register, me, heartbeat, presence, passwd, admin, top, score, verify, profile } from "./auth.mjs";
import { newsResponse } from "./news.mjs";
import { DrawRoom as DrawRoomBase } from "./draw.mjs";
export const DrawRoom = kickable(DrawRoomBase);
export { Accounts } from "./accounts.mjs";
import { MineRoom as MineRoomBase } from "./mine.mjs";
export const MineRoom = kickable(MineRoomBase);
import { BullRoom as BullRoomBase } from "./bulls.mjs";
export const BullRoom = kickable(BullRoomBase);
import { TypeRoom as TypeRoomBase } from "./typing.mjs";
export const TypeRoom = kickable(TypeRoomBase);
import { C4Room as C4RoomBase } from "./connect4.mjs";
export const C4Room = kickable(C4RoomBase);
import { ChessRoom as ChessRoomBase } from "./chess.mjs";
export const ChessRoom = kickable(ChessRoomBase);
import { NoiTuRoom as NoiTuRoomBase } from "./noitu.mjs";
export const NoiTuRoom = kickable(NoiTuRoomBase);

import { SpyRoom as SpyRoomBase } from "./spy.mjs";
export const SpyRoom = kickable(SpyRoomBase);

// ---- Chat realtime cho phòng caro ----
async function doChat(room, ws, name, m) {
  const text = String(m.text || "").trim().slice(0, 300);
  if (!text) return;
  const now = Date.now();
  if (ws._lc && now - ws._lc < 400) return;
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

const D4 = [[0, 1], [1, 0], [1, 1], [1, -1]];
const MAX_COORD = 999;
const ROOM_TTL_MS = 6 * 3600 * 1000;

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

class RoomBase {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env; this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get("s")) || null; this.chat = (await ctx.storage.get("chat")) || []; });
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
  async save() {
    await this.ctx.storage.put("s", this.s);
    const s = this.s, at = Date.now() + ROOM_TTL_MS;
    await this.ctx.storage.setAlarm(s && s.dl && !s.winner ? Math.min(at, s.dl + 100) : at);
  }
  pub(except) {
    const s = this.s, on = { X: false, O: false }; let spec = 0;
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
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    if (m.t === "chat") { const a = ws.deserializeAttachment(); if (a && a.side && this.s) return doChat(this, ws, a.side === "S" ? "👁 " + (a.name || "Khán giả") : this.s[a.side] || "?", m); return; }
    const a = ws.deserializeAttachment();
    if (!a || !a.side || a.side === "S" || !this.s) return;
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
    let side = s ? (s.tok.X === token ? "X" : s.tok.O === token ? "O" : null) : null;
    if (!side) {
      if (m.create) {
        if (s) return this.err(ws, "taken");
        s = this.s = fresh();
        s.tl = [15, 30, 60].includes(m.tl) ? m.tl : 0;
        side = m.side === "O" ? "O" : "X";
      } else {
        if (!s) return this.err(ws, "notfound");
        side = !s.tok.X ? "X" : !s.tok.O ? "O" : null;
        if (!side) {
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
    for (const w of this.ctx.getWebSockets()) {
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
    await this.save(); this.broadcast();
  }
  async move(side, m) {
    const s = this.s, r = m.r, c = m.c;
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || c < 0 || r > MAX_COORD || c > MAX_COORD) return;
    if (!s.tok.X || !s.tok.O || s.winner || s.turn !== side) return;
    if (s.dl && Date.now() > s.dl + 1000) { await this.end(side === "X" ? "O" : "X", "time"); await this.save(); this.broadcast(); return; }
    const B = {}; for (const v of s.m) B[v[0] + "," + v[1]] = v[2];
    if (B[r + "," + c]) return;
    s.m.push([r, c, side]); B[r + "," + c] = side;
    const w = check(B, r, c, side); s.draw = "";
    if (w) { s.line = w; await this.end(side, "line"); }
    else { s.line = []; s.turn = side === "X" ? "O" : "X"; s.dl = s.tl ? Date.now() + s.tl * 1000 : 0; }
    await this.save(); this.broadcast();
  }
  async end(win, how) {
    const s = this.s; s.winner = win; s.result = how; s.draw = ""; s.dl = 0;
    const u = s.users || {};
    if (win === "D") { await report(this.env, "caro", [{ u: u.X, r: "d" }, { u: u.O, r: "d" }]); return; }
    if (win !== "X" && win !== "O") return;
    s["w" + win]++;
    await report(this.env, "caro", [{ u: u[win], r: "w" }, { u: u[win === "X" ? "O" : "X"], r: "l" }]);
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {} this.broadcast(ws); }
  async webSocketError(ws) { this.broadcast(ws); }
  async alarm() {
    const s = this.s;
    if (s && s.dl && !s.winner && Date.now() >= s.dl - 50) {
      await this.end(s.turn === "X" ? "O" : "X", "time"); await this.save(); this.broadcast(); return;
    }
    if (this.ctx.getWebSockets().length === 0) { await this.ctx.storage.deleteAll(); this.s = null; this.chat = []; }
    else await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
  }
}

export const Room = kickable(RoomBase);
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (u.pathname === "/api/login") return req.method === "POST" ? login(req, env) : new Response("Method not allowed", { status: 405 });
    if (u.pathname === "/api/register") return req.method === "POST" ? register(req, env) : new Response("Method not allowed", { status: 405 });
    if (u.pathname === "/api/heartbeat") return req.method === "POST" ? heartbeat(req, env) : new Response("Method not allowed", { status: 405 });
    if (u.pathname === "/api/presence") return presence(req, env);
    if (u.pathname.startsWith("/api/admin/")) return admin(req, env, u.pathname);
    if (u.pathname === "/api/profile" || u.pathname === "/api/upload" || u.pathname === "/api/lib" || u.pathname === "/api/social" || u.pathname === "/api/card" || u.pathname.startsWith("/img/")) return profile(req, env, u);
    if (u.pathname === "/api/me") return me(req, env);
    if (u.pathname === "/api/passwd") return req.method === "POST" ? passwd(req, env) : new Response("Method not allowed", { status: 405 });
    if (u.pathname === "/api/top") return top(req, env, u);
    if (u.pathname === "/api/score") return score(req, env);
    if (u.pathname === "/api/news") {
      const tk = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
      if (!(await verify(tk, env))) return new Response("Unauthorized", { status: 401 });
      return newsResponse(ctx);
    }
    const r = u.pathname.match(/^\/wsr\/([mbtcknfgp])\/([A-Z0-9]{4})$/);
    if (r) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
      const user = await verify(u.searchParams.get("t"), env);
      if (!user) return new Response("Unauthorized", { status: 401 });
      const r3 = new Request(req); r3.headers.set("x-user", user);
      return env.CHATROOM.get(env.CHATROOM.idFromName(r[1] + r[2])).fetch(r3);
    }
    const m = u.pathname.match(/^\/(ws|wsd|wsm|wsb|wst|wsc|wsk|wsn|wsf|wsp)\/([A-Z0-9]{4})$/);
    if (m) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected websocket", { status: 426 });
      const user = await verify(u.searchParams.get("t"), env);
      if (!user) return new Response("Unauthorized", { status: 401 });
      const ns = m[1] === "wsp" ? env.SPY : m[1] === "wsf" ? env.TFTROOM : m[1] === "wsn" ? env.NOITU : m[1] === "ws" ? env.ROOMS : m[1] === "wsd" ? env.DRAW : m[1] === "wsb" ? env.BULLS : m[1] === "wst" ? env.TYPING : m[1] === "wsc" ? env.C4 : m[1] === "wsk" ? env.CHESS : env.MINE;
      const r2 = new Request(req); r2.headers.set("x-user", user);
      return ns.get(ns.idFromName(m[2])).fetch(r2);
    }
    return env.ASSETS.fetch(req);
  },
};
