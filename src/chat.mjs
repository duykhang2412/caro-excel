// Phòng chat riêng cho từng phòng chơi (/wsr/<trò>/<MÃ>)
export class ChatRoom {
  constructor(ctx) { this.ctx = ctx; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }
  async fetch(req) {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "?", last: 0 });
    server.send(JSON.stringify({ t: "chat-history", m: (await this.ctx.storage.get("chat")) || [] }));
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const a = ws.deserializeAttachment(), text = String(m.text || "").trim().slice(0, 300), now = Date.now();
    if (!text || now - a.last < 400) return;
    ws.serializeAttachment({ ...a, last: now });
    const msg = { n: a.user, t: text, at: now };
    await this.ctx.storage.put("chat", [...((await this.ctx.storage.get("chat")) || []), msg].slice(-80));
    await this.ctx.storage.setAlarm(now + 6 * 3600000);
    for (const w of this.ctx.getWebSockets()) try { w.send(JSON.stringify({ t: "chat", m: msg })); } catch {}
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
  webSocketClose(ws) { try { ws.close(1000, "bye"); } catch {} }
}
