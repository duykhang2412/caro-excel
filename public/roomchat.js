// Tự mở phòng chat đi kèm mỗi khi một game kết nối vào phòng của nó
(function () {
  var Native = window.WebSocket, KIND = { m: "mine", b: "bulls", t: "typing", c: "c4", k: "chess", n: "noitu", p: "spy", f: "tft" }, live = {};
  function companion(url) {
    var hit = /\/ws([mbtcknfp])\/([A-Z0-9]{4})(\?.*)?$/.exec(url); if (!hit || !window.CHAT) return null;
    var k = KIND[hit[1]], ws = new Native(url.replace(/\/ws[mbtcknfp]\//, "/wsr/" + hit[1] + "/")), ping;
    live[k] = ws; CHAT.hist(k, []);
    CHAT.bind(k, function (x) { ws.send(JSON.stringify({ text: x })); }, function () { return live[k] === ws && ws.readyState === 1; });
    ws.onopen = function () { ping = setInterval(function () { ws.send("ping"); }, 25000); CHAT.refresh(); if (innerWidth >= 1100) CHAT.open(); };
    ws.onmessage = function (e) { if (e.data === "pong" || live[k] !== ws) return; var m = JSON.parse(e.data); if (m.t === "chat") CHAT.recv(k, m.m); else CHAT.hist(k, m.m); };
    ws.onclose = function () { clearInterval(ping); CHAT.refresh(); };
    return ws;
  }
  window.WebSocket = function (url, p) {
    var game = p === undefined ? new Native(url) : new Native(url, p), chat = companion(String(url));
    if (chat) game.addEventListener("close", function () { chat.close(); });
    return game;
  };
  window.WebSocket.prototype = Native.prototype;
  ["CONNECTING", "OPEN", "CLOSING", "CLOSED"].forEach(function (n, i) { window.WebSocket[n] = i; });
})();
