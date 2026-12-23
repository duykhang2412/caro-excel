// Cờ vua (Sheet8): Durable Object ChessRoom, 2 người. Máy chủ kiểm tra mọi nước đi theo luật thật:
// nhập thành, bắt tốt qua đường, phong cấp, chiếu, chiếu hết, hết nước đi (hòa), thiếu quân (hòa).
// Chưa có: hòa do lặp thế cờ hoặc luật 50 nước.
// Bàn cờ: mảng 64 ký tự, ô 0 = a8 (góc trên trái), ô 63 = h1. Quân trắng viết HOA (PNBRQK), quân đen viết thường.
import { report } from "./stats.mjs";
const N = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const K = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK = [[-1, 0], [1, 0], [0, -1], [0, 1]], BIS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const col = (p) => (p === "." ? "" : p < "a" ? "w" : "b");
const inb = (y, x) => y >= 0 && y < 8 && x >= 0 && x < 8;
export const START = "rnbqkbnr" + "pppppppp" + "........".repeat(4) + "PPPPPPPP" + "RNBQKBNR";

function attacked(b, sq, by) { // ô sq có đang bị phe `by` tấn công không
  const r = sq >> 3, c = sq & 7, w = by === "w", pr = r + (w ? 1 : -1);
  for (const dc of [-1, 1]) if (inb(pr, c + dc) && b[pr * 8 + c + dc] === (w ? "P" : "p")) return true;
  for (const [dr, dc] of N) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (w ? "N" : "n")) return true;
  for (const [dr, dc] of K) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (w ? "K" : "k")) return true;
  for (const [dirs, a, q] of [[ROOK, w ? "R" : "r", w ? "Q" : "q"], [BIS, w ? "B" : "b", w ? "Q" : "q"]]) {
    for (const [dr, dc] of dirs) {
      let y = r + dr, x = c + dc;
      while (inb(y, x)) { const p = b[y * 8 + x]; if (p !== ".") { if (p === a || p === q) return true; break; } y += dr; x += dc; }
    }
  }
  return false;
}

function pseudo(st, f) { // nước đi chưa lọc chiếu của quân ở ô f
  const b = st.b, p = b[f], me = col(p), r = f >> 3, c = f & 7, up = p.toLowerCase(), out = [];
  const add = (t, pr) => out.push(pr ? { f, t, p: pr } : { f, t });
  if (up === "p") {
    const d = me === "w" ? -1 : 1, start = me === "w" ? 6 : 1, last = me === "w" ? 0 : 7, r1 = r + d;
    const push = (t) => { if ((t >> 3) === last) for (const q of "qrbn") add(t, q); else add(t); };
    if (r1 >= 0 && r1 < 8) {
      if (b[r1 * 8 + c] === ".") { push(r1 * 8 + c); if (r === start && b[(r + 2 * d) * 8 + c] === ".") add((r + 2 * d) * 8 + c); }
      for (const dc of [-1, 1]) {
        const x = c + dc; if (x < 0 || x > 7) continue;
        const t = r1 * 8 + x;
        if ((b[t] !== "." && col(b[t]) !== me) || t === st.ep) push(t);
      }
    }
  } else if (up === "n" || up === "k") {
    for (const [dr, dc] of up === "n" ? N : K) {
      const y = r + dr, x = c + dc; if (!inb(y, x)) continue;
      const t = y * 8 + x; if (b[t] === "." || col(b[t]) !== me) add(t);
    }
    if (up === "k") {
      const home = me === "w" ? 60 : 4, en = me === "w" ? "b" : "w", rk = me === "w" ? "R" : "r";
      if (f === home) {
        if (st.castle.includes(me === "w" ? "K" : "k") && b[home + 1] === "." && b[home + 2] === "." && b[home + 3] === rk &&
          !attacked(b, home, en) && !attacked(b, home + 1, en) && !attacked(b, home + 2, en)) add(home + 2);
        if (st.castle.includes(me === "w" ? "Q" : "q") && b[home - 1] === "." && b[home - 2] === "." && b[home - 3] === "." && b[home - 4] === rk &&
          !attacked(b, home, en) && !attacked(b, home - 1, en) && !attacked(b, home - 2, en)) add(home - 2);
      }
    }
  } else {
    for (const [dr, dc] of up === "r" ? ROOK : up === "b" ? BIS : ROOK.concat(BIS)) {
      let y = r + dr, x = c + dc;
      while (inb(y, x)) { const t = y * 8 + x; if (b[t] === ".") add(t); else { if (col(b[t]) !== me) add(t); break; } y += dr; x += dc; }
    }
  }
  return out;
}

export function apply(st, m) {
  const b = st.b.slice(), p = b[m.f], me = col(p), up = p.toLowerCase(), cap = b[m.t];
  let castle = st.castle, ep = -1;
  b[m.t] = p; b[m.f] = ".";
  if (up === "p") {
    if (m.t === st.ep && cap === ".") b[(m.f >> 3) * 8 + (m.t & 7)] = "."; // bắt tốt qua đường
    if (Math.abs(m.t - m.f) === 16) ep = (m.f + m.t) / 2;
    if (m.p) b[m.t] = me === "w" ? m.p.toUpperCase() : m.p;
  }
  if (up === "k") {
    if (m.t - m.f === 2) { b[m.f + 1] = b[m.f + 3]; b[m.f + 3] = "."; }
    else if (m.f - m.t === 2) { b[m.f - 1] = b[m.f - 4]; b[m.f - 4] = "."; }
    castle = castle.replace(me === "w" ? /[KQ]/g : /[kq]/g, "");
  }
  for (const [sq, ch] of [[63, "K"], [56, "Q"], [7, "k"], [0, "q"]]) if (m.f === sq || m.t === sq) castle = castle.replace(ch, "");
  return { b, turn: me === "w" ? "b" : "w", castle, ep };
}

export function legal(st) { // mọi nước đi hợp lệ của bên đang đến lượt
  const me = st.turn, en = me === "w" ? "b" : "w", out = [];
  for (let f = 0; f < 64; f++) {
    const p = st.b[f]; if (p === "." || col(p) !== me) continue;
    for (const m of pseudo(st, f)) {
      const n = apply(st, m);
      if (!attacked(n.b, n.b.indexOf(me === "w" ? "K" : "k"), en)) out.push(m);
    }
  }
  return out;
}
export const inCheck = (st) => attacked(st.b, st.b.indexOf(st.turn === "w" ? "K" : "k"), st.turn === "w" ? "b" : "w");
function thin(b) { // thiếu quân để chiếu hết: chỉ còn vua, hoặc vua + 1 tượng/mã
  const rest = b.filter((p) => p !== "." && p.toLowerCase() !== "k");
  return rest.length === 0 || (rest.length === 1 && "bn".includes(rest[0].toLowerCase()));
}

const TTL = 6 * 3600 * 1000;
const other = (x) => (x === "X" ? "O" : "X");
const fresh = () => ({ b: START, turn: "w", castle: "KQkq", ep: -1, white: "X", tok: { X: "", O: "" }, names: { X: "", O: "" }, users: { X: "", O: "" }, winner: "", reason: "", w: { X: 0, O: 0 }, last: [-1, -1] });
const toSt = (s) => ({ b: s.b.split(""), turn: s.turn, castle: s.castle, ep: s.ep });

export class ChessRoom {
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
    const s = this.s, on = { X: false, O: false }, st = toSt(s), moves = {};
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.side && a.side !== "S") on[a.side] = true; }
    if (!s.winner && s.tok.X && s.tok.O) for (const m of legal(st)) (moves[m.f] = moves[m.f] || []).includes(m.t) || moves[m.f].push(m.t);
    return { b: s.b, turn: s.turn, white: s.white, winner: s.winner, reason: s.reason, names: s.names, w: s.w, last: s.last, on, ready: !!(s.tok.X && s.tok.O), check: !s.winner && inCheck(st), moves };
  }
  broadcast(except) {
    if (!this.s) return;
    const msg = JSON.stringify({ t: "state", s: this.pub(except) });
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.side) { try { w.send(msg); } catch {} } }
  }
  async end(win, reason) {
    const s = this.s, u = s.users || {}; s.winner = win; s.reason = reason;
    if (win === "D") await report(this.env, "chess", [{ u: u.X, r: "d" }, { u: u.O, r: "d" }]);
    else if (win === "X" || win === "O") { s.w[win]++; await report(this.env, "chess", [{ u: u[win], r: "w" }, { u: u[other(win)], r: "l" }]); }
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    if (m.t === "join") return this.join(ws, m);
    if ((ws.deserializeAttachment() || {}).side === "S") return;
    const a = ws.deserializeAttachment(), s = this.s;
    if (!a || !a.side || !s || !s.tok.X || !s.tok.O) return;
    if (m.t === "move") {
      if (s.winner || (s.turn === "w" ? s.white : other(s.white)) !== a.side) return;
      const pr = "qrbn".includes(m.p) && m.p ? m.p : "q";
      const st = toSt(s);
      const mv = legal(st).find((x) => x.f === m.from && x.t === m.to && (!x.p || x.p === pr));
      if (!mv) return;
      const n = apply(st, mv);
      s.b = n.b.join(""); s.turn = n.turn; s.castle = n.castle; s.ep = n.ep; s.last = [mv.f, mv.t];
      if (!legal(n).length) { if (inCheck(n)) await this.end(a.side, "mate"); else await this.end("D", "stalemate"); }
      else if (thin(n.b)) await this.end("D", "material");
    } else if (m.t === "resign") {
      if (s.winner) return; await this.end(other(a.side), "resign");
    } else if (m.t === "again") {
      if (!s.winner) return;
      Object.assign(s, { b: START, turn: "w", castle: "KQkq", ep: -1, white: other(s.white), winner: "", reason: "", last: [-1, -1] });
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
