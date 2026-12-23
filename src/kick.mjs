// Chủ phòng kick người chơi: bọc ngoài mọi loại phòng
const clone = (o) => JSON.parse(JSON.stringify(o));
export function kickable(Base) {
  return class extends Base {
    att(w) { return w.deserializeAttachment() || {}; }
    async meta() { return this._k || (this._k = (await this.ctx.storage.get("k")) || { own: "", ban: [], init: null }); }
    // Danh sách người (không gồm máy) theo đúng thứ tự trong phòng
    people() {
      const s = this.s; if (!s) return [];
      if (s.tok && !Array.isArray(s.tok)) return ["X", "O"].map((i) => ({ i, tok: s.tok[i], n: (s.names || {})[i] || "Đối thủ" })).filter((p) => p.tok);
      if (s.tok) return s.tok.map((tok, i) => ({ i, tok, n: s.P[i].n }));
      return (s.pl || s.p || []).map((p, i) => ({ i, tok: p.tok, n: p.n || p.name, bot: p.bot })).filter((p) => !p.bot);
    }
    // Game nhiều người chỉ cho kick giữa các ván, tránh hỏng lượt đang chơi
    canKick() { const s = this.s; return !!s && !s.on && s.phase !== "play" && (!s.pl || s.ph === "lobby" || s.ph === "over"); }
    owner(k, ppl) { return ppl.some((p) => p.tok === k.own) ? k.own : (ppl[0] || {}).tok; }
    async roster() {
      const k = await this.meta(), ppl = this.people(), own = this.owner(k, ppl);
      for (const w of this.ctx.getWebSockets()) {
        const kt = this.att(w).kt; if (!kt) continue;
        const out = JSON.stringify({ t: "roster", host: kt === own, can: this.canKick(), p: ppl.filter((p) => p.tok !== kt).map((p) => ({ i: p.i, n: p.n })) });
        if (w._r === out) continue; // không đổi thì không gửi lại
        try { w.send(out); w._r = out; } catch {}
      }
    }
    async webSocketMessage(ws, raw) {
      let m; try { m = JSON.parse(raw); } catch { return super.webSocketMessage(ws, raw); }
      // gói nét vẽ đến vài chục lần mỗi giây: chuyển thẳng, không đụng danh sách phòng
      if (!m || ["ds", "dp", "de", "du", "dc"].includes(m.t)) return super.webSocketMessage(ws, raw);
      if (m.t === "kick") return this.kick(ws, m.i);
      const join = m.t === "join", tok = join ? String(m.token || "").slice(0, 64) : "", fresh = join && m.create && !this.s;
      if (join && !fresh && (await this.meta()).ban.includes(tok)) return ws.send(JSON.stringify({ t: "kicked" }));
      const kt = this.att(ws).kt;
      await super.webSocketMessage(ws, raw);
      if (join && this.people().some((p) => p.tok === tok)) {
        ws.serializeAttachment({ ...this.att(ws), kt: tok });
        if (fresh) await this.ctx.storage.put("k", (this._k = { own: tok, ban: [], init: clone(this.s) }));
      } else if (kt && !this.att(ws).kt) ws.serializeAttachment({ ...this.att(ws), kt });
      await this.roster();
    }
    async kick(ws, i) {
      const k = await this.meta(), ppl = this.people(), me = this.att(ws).kt, t = ppl.find((p) => p.i === i);
      if (!t || !me || me !== this.owner(k, ppl) || t.tok === me || !this.canKick()) return;
      const s = this.s;
      if (s.tok && !Array.isArray(s.tok)) { if (!k.init) return; this.s = clone(k.init); } // game 2 người: mở ván mới
      else if (s.tok) { s.tok.splice(i, 1); s.P.splice(i, 1); if (s.b && k.init) this.s = { ...clone(k.init), tok: s.tok, P: s.P }; }
      else (s.pl || s.p).splice(i, 1);
      k.ban.push(t.tok);
      await this.ctx.storage.put("k", k);
      await this.ctx.storage.put(this.s.pl ? "g" : "s", this.s); // phòng vẽ lưu khoá "g"
      const now = this.people();
      for (const w of this.ctx.getWebSockets()) {
        const a = this.att(w);
        if (a.kt === t.tok) { try { w.send(JSON.stringify({ t: "kicked" })); } catch {} w.serializeAttachment({ user: a.user }); try { w.close(4001, "kicked"); } catch {} }
        else if (typeof a.i === "number") w.serializeAttachment({ ...a, i: now.findIndex((p) => p.tok === a.kt) });
      }
      await (this.sync ? this.sync() : this.broadcast());
      await this.roster();
    }
    async alarm() { if (!super.alarm) return; await super.alarm(); this._k = null; await this.roster(); }
    async webSocketClose(ws, code) { await super.webSocketClose(ws, code); await this.roster(); }
  };
}
