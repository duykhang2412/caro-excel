// Đua gõ chữ (Sheet6): Durable Object TypeRoom, 1 mã phòng = 1 object, tối đa 6 người.
// Chủ phòng bấm bắt đầu -> đếm ngược -> mọi người gõ cùng 1 đoạn. Máy chủ tự tính thời gian về đích (client chỉ gửi bản gõ).
import { report } from "./stats.mjs";
const TTL = 6 * 3600 * 1000, MAX = 6, LEAD = 3500, LIMIT = 120000, FAST_CPS = 15; // 15 ký tự/giây (~900 ký tự/phút) trở lên bị coi là gian lận
const TEXTS = [
  "Buổi sáng trên cánh đồng, những giọt sương còn đọng lại trên lá lúa, ánh nắng đầu tiên chiếu qua làn khói mỏng của mấy mái nhà xa.",
  "Học một ngôn ngữ mới cũng giống như học đi xe đạp: lúc đầu ta loạng choạng và hay ngã, nhưng chỉ cần kiên trì tập mỗi ngày thì sẽ đi được thật xa.",
  "Chiếc thuyền nhỏ lặng lẽ trôi theo dòng sông, hai bên bờ là những hàng dừa nghiêng mình soi bóng xuống mặt nước xanh trong.",
  "Muốn gõ nhanh thì phải gõ đúng trước, vì mỗi lần sửa lỗi đều tốn nhiều thời gian hơn việc gõ chậm lại một chút ngay từ đầu.",
  "Quán cà phê đầu ngõ mở cửa từ rất sớm, mùi hạt rang thơm lan ra tận đầu phố, đánh thức những người dậy sớm đi làm.",
  "Cơn mưa chiều ập đến bất ngờ, trẻ con ùa ra sân nghịch nước trong khi người lớn vội vàng thu quần áo đang phơi ngoài hiên.",
  "Một bảng tính gọn gàng không chỉ giúp công việc chạy nhanh hơn mà còn giúp người khác hiểu được ý của chúng ta chỉ sau một cái nhìn.",
  "Đêm xuống, thành phố lên đèn, dòng xe vẫn chảy không ngừng trên những con đường rộng, còn trong ngõ nhỏ chỉ nghe tiếng dế kêu.",
  "Bí quyết của một bữa cơm ngon không nằm ở món ăn cầu kỳ mà ở chỗ cả nhà cùng ngồi lại bên nhau và kể cho nhau nghe chuyện trong ngày.",
  "Ngọn gió mùa thu mang theo hương hoa sữa len lỏi qua từng con phố cũ, khiến ai đi ngang cũng muốn chậm bước thêm một chút."
];
const fresh = () => ({ tok: [], P: [], phase: "lobby", text: "", startAt: 0, deadline: 0 });

export class TypeRoom {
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
  async save() {
    const s = this.s, at = Date.now() + TTL;
    await this.ctx.storage.put("s", s);
    await this.ctx.storage.setAlarm(s && s.phase === "play" ? Math.min(at, s.deadline + 100) : at);
  }
  pub(except) {
    const s = this.s, on = s.P.map(() => false);
    for (const w of this.ctx.getWebSockets()) { if (w === except) continue; const a = w.deserializeAttachment(); if (a && a.i !== undefined) on[a.i] = true; }
    return { phase: s.phase, cd: Math.max(0, s.startAt - Date.now()), text: s.phase === "lobby" ? "" : s.text, len: s.text.length, P: s.P.map((p, i) => ({ n: p.n, p: p.p, t: p.t, w: p.w, on: on[i] })) };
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
    if ((ws.deserializeAttachment() || {}).i < 0) return;
    const a = ws.deserializeAttachment(), s = this.s;
    if (!a || a.i === undefined || !s) return;
    const me = s.P[a.i], now = Date.now();
    if (m.t === "start") {
      if (a.i !== 0 || s.phase === "play") return; // chỉ chủ phòng (người tạo) được bắt đầu
      s.text = TEXTS[crypto.getRandomValues(new Uint32Array(1))[0] % TEXTS.length];
      s.phase = "play"; s.startAt = now + LEAD; s.deadline = s.startAt + LIMIT;
      for (const p of s.P) { p.p = 0; p.t = 0; }
      s.winIdx = -1;
    } else if (s.phase === "play" && now >= s.startAt - 100 && now <= s.deadline && !me.t) {
      if (m.t === "progress") {
        if (!Number.isInteger(m.p) || m.p < 0 || m.p > s.text.length) return;
        me.p = m.p;
      } else if (m.t === "done") {
        const el = now - s.startAt;
        if (m.v !== s.text || el < (s.text.length / FAST_CPS) * 1000) return; // sai chữ hoặc nhanh bất thường
        me.p = s.text.length; me.t = Math.max(1, el);
        if (s.P.filter((p) => p.t).length === 1) { me.w++; s.winIdx = a.i; } // người về đích đầu tiên được +1 thắng
        if (s.P.every((p) => p.t)) await this.finish();
      } else return;
    } else return;
    await this.save(); this.broadcast();
  }
  async finish() { // kết thúc đua: người về đích đầu tiên thắng, những người còn lại thua
    const s = this.s; s.phase = "over";
    if (s.winIdx >= 0) await report(this.env, "typing", s.P.map((p, i) => ({ u: p.u, r: i === s.winIdx ? "w" : "l" })));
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
    let s = this.s, i = s ? s.tok.indexOf(token) : -1;
    if (i < 0) {
      if (m.create) { if (s) return this.err(ws, "taken"); s = this.s = fresh(); }
      else if (!s) return this.err(ws, "notfound");
      if (s.P.length >= MAX) return this.watch(ws, { i: -1 });
      if (s.phase === "play") return this.watch(ws, { i: -1 }); // đang đua, vào sau ván này
      s.tok.push(token); s.P.push({ n: name, p: 0, t: 0, w: 0, u: u0 }); i = s.P.length - 1;
    }
    s.P[i].n = name;
    for (const w of this.ctx.getWebSockets()) { if (w === ws) continue; const a = w.deserializeAttachment(); if (a && a.i === i) { try { w.close(1000, "replaced"); } catch {} } }
    ws.serializeAttachment({ i, user: u0 });
    ws.send(JSON.stringify({ t: "you", i }));
    await this.save(); this.broadcast();
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || !code ? 1000 : code, "bye"); } catch {} this.broadcast(ws); }
  async webSocketError(ws) { this.broadcast(ws); }
  async alarm() {
    const s = this.s;
    if (s && s.phase === "play" && Date.now() >= s.deadline - 50) { await this.finish(); await this.save(); this.broadcast(); return; }
    if (this.ctx.getWebSockets().length === 0) { await this.ctx.storage.deleteAll(); this.s = null; }
    else await this.ctx.storage.setAlarm(Date.now() + TTL);
  }
}
