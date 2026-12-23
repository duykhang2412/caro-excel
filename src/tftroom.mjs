// Phòng TFT: tối đa 8 (người + máy). Mỗi máy tự mô phỏng trận, phòng chỉ đồng bộ máu và đội hình.
export class TftRoom {
  constructor(ctx) { this.ctx = ctx; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get("s"); }); }
  async fetch(req) {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "" });
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  async sync(type = "state") {
    await this.ctx.storage.put("s", this.s);
    await this.ctx.storage.setAlarm(Date.now() + 3 * 3600000);
    for (const w of this.ctx.getWebSockets()) {
      const me = this.s.p.findIndex((p) => p.tok === w.deserializeAttachment().tok);
      if (me >= 0 || w.deserializeAttachment().spec) this.send(w, { t: type, me, on: this.s.on, bots: this.s.bots, p: this.s.p.map((p, id) => ({ id: id + 1, n: p.name, hp: p.hp, board: p.board })) });
    }
  }
  async webSocketMessage(ws, raw) {
    if (raw.length > 8000) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const a = ws.deserializeAttachment();
    if (m.t === "join") {
      const tok = String(m.token || "").slice(0, 64); if (!tok) return;
      if (!this.s) { if (!m.create) return this.send(ws, { t: "err", m: "Không tìm thấy phòng." }); this.s = { p: [], on: false, bots: 0 }; }
      if (!this.s.p.some((p) => p.tok === tok)) {
        if (this.s.on || this.s.p.length >= 8) { ws.serializeAttachment({ ...a, tok, spec: true }); return this.sync(); }
        this.s.p.push({ tok, name: String(a.user || "Người chơi").slice(0, 16), hp: 100, board: null });
      }
      ws.serializeAttachment({ ...a, tok });
      return this.sync();
    }
    const s = this.s, me = s ? s.p.findIndex((p) => p.tok === a.tok) : -1; if (me < 0) return;
    if (m.t === "start" && me === 0 && !s.on) {
      s.bots = Math.max(0, Math.min(8 - s.p.length, m.bots | 0));
      if (s.p.length + s.bots < 2) return this.send(ws, { t: "err", m: "Cần ít nhất 2 người hoặc máy." });
      s.on = true; return this.sync("start");
    }
    if (m.t === "me" && s.on) { s.p[me].hp = Number(m.hp) || 0; s.p[me].board = m.board || null; return this.sync(); }
  }
  async webSocketClose(ws) {
    const tok = ws.deserializeAttachment().tok, s = this.s;
    try { ws.close(1000, "bye"); } catch {}
    const i = s ? s.p.findIndex((p) => p.tok === tok) : -1; if (i < 0) return;
    if (s.on) s.p[i].hp = 0; else s.p.splice(i, 1);
    await this.sync();
  }
  async alarm() { await this.ctx.storage.deleteAll(); this.s = null; }
}
