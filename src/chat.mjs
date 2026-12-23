// Phòng chat riêng cho từng phòng chơi (/wsr/<trò>/<MÃ>)
export class ChatRoom {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); }
  async fetch(req) {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ user: req.headers.get("x-user") || "?", last: 0 });
    server.send(JSON.stringify({ t: "chat-history", m: (await this.ctx.storage.get("chat")) || [] }));
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const a = ws.deserializeAttachment();
    if (m.clear || m.del) {
      if (a.user !== "admin") return;
      const all = (await this.ctx.storage.get("chat")) || [];
      const gone = m.clear ? all : all.filter((x) => x.at === m.del && x.n === m.n);
      const keep = all.filter((x) => !gone.includes(x));
      await this.ctx.storage.put("chat", keep);
      for (const x of gone) {
        const img = /^\[img:\/img\/([0-9a-f-]{36})\]$/.exec(x.t);
        if (img) await this.env.ACCOUNTS.get(this.env.ACCOUNTS.idFromName("main")).fetch("https://accounts/idel?id=" + img[1], { method: "POST" });
      }
      for (const w of this.ctx.getWebSockets()) try { w.send(JSON.stringify({ t: "chat-history", m: keep })); } catch {}
      return;
    }
    const text = String(m.text || "").trim().slice(0, 300), now = Date.now();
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
