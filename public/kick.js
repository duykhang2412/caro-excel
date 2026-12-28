// Nút quản lý phòng cho chủ phòng (mọi game chơi với người)
(function () {
  var Prev = window.WebSocket, box = document.createElement("details"), cur = null;
  box.style.cssText = "position:fixed;left:8px;bottom:60px;z-index:20;background:var(--bg);color:var(--fg);border:1px solid var(--line);padding:4px 8px;font:12px 'Segoe UI',sans-serif;max-height:50vh;overflow:auto";
  box.id = "kickbox"; box.hidden = true; document.body.appendChild(box);
  function show(ws, m) {
    cur = ws; box.hidden = !(m.host && m.p.length); box.textContent = "";
    var h = document.createElement("summary"); h.textContent = "👥 Quản lý phòng (" + m.p.length + ")"; box.appendChild(h);
    m.p.forEach(function (p) {
      var b = document.createElement("button"); b.textContent = "Kick " + p.n; b.disabled = !m.can; b.style.cssText = "display:block;margin:3px 0";
      b.onclick = function () { if (confirm("Kick " + p.n + " khỏi phòng?")) ws.send(JSON.stringify({ t: "kick", i: p.i })); };
      box.appendChild(b);
    });
    if (!m.can) box.appendChild(document.createTextNode("Chỉ kick được khi ván đã dừng."));
  }
  function watching(ws) {
    if (document.getElementById("specbar")) return;
    var d = document.createElement("div"); d.id = "specbar"; d.textContent = "👁 Bạn đang xem, thao tác trong ván không có tác dụng";
    d.style.cssText = "position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:19;background:#fff4ce;color:#222;padding:4px 10px;border-radius:12px;font:12px 'Segoe UI',sans-serif;pointer-events:none";
    document.body.appendChild(d); ws.addEventListener("close", function () { d.remove(); });
  }
  window.WebSocket = function (url, p) {
    var ws = p === undefined ? new Prev(url) : new Prev(url, p);
    if (/\/(ws|wsd|wsm|wsb|wst|wsc|wsk|wsn|wsf|wsp)\/[A-Z0-9]{4}(\?|$)/.test(String(url))) {
      window.ROOM = String(url).match(/\/(ws[a-z]?)\/([A-Z0-9]{4})/);
      ws.addEventListener("close", function () { window.ROOM = null; });
      // đăng ký trước onmessage của game nên chặn được tin riêng của phần kick
      ws.addEventListener("message", function (e) {
        if (e.data === "pong") return;
        var m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if ((m.t === "you" && (m.side === "S" || m.i < 0)) || (m.t === "state" && m.me < 0)) watching(ws);
        if (m.t === "roster") { e.stopImmediatePropagation(); show(ws, m); }
        else if (m.t === "kicked") { e.stopImmediatePropagation(); alert("Bạn đã bị chủ phòng mời ra khỏi phòng."); location.href = location.pathname; }
      });
      ws.addEventListener("close", function () { if (cur === ws) box.hidden = true; });
    }
    return ws;
  };
  window.WebSocket.prototype = Prev.prototype;
  ["CONNECTING", "OPEN", "CLOSING", "CLOSED"].forEach(function (n, i) { window.WebSocket[n] = i; });
})();
