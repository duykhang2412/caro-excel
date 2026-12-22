// Các hàm tiện ích dùng chung cho toàn bộ các sheet/game (window.SS)
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var memTok = "";

  function esc(x) {
    return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function toast(m) {
    var e = $("toast");
    if (!e) return;
    e.textContent = m;
    e.classList.add("on");
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800);
  }

  function tok() {
    try {
      var k = sessionStorage.getItem("ss:tok");
      if (!k) {
        k = Math.random().toString(36).slice(2) + Date.now().toString(36);
        sessionStorage.setItem("ss:tok", k);
      }
      return k;
    } catch (e) {
      return memTok || (memTok = Math.random().toString(36).slice(2) + Date.now().toString(36));
    }
  }

  function newCode() {
    var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", c = "";
    for (var i = 0; i < 4; i++) c += a[Math.floor(Math.random() * a.length)];
    return c;
  }

  function copyLink(prefix, code) {
    var l = location.href.split("#")[0] + "#" + (prefix || "") + code;
    var fx = $("fx");
    if (fx) fx.textContent = l;
    try {
      navigator.clipboard.writeText(l).then(
        function () { toast("Đã sao chép link mời"); },
        function () { toast("Không sao chép được link"); }
      );
    } catch (e) {
      toast("Không sao chép được link");
    }
  }

  /**
   * Kết nối WebSocket có sẵn ping giữ kết nối & tự động reconnect.
   * opts: { path, onOpen, onMsg, onRetry, onFail, isEntered }
   */
  function wsConnect(opts) {
    var proto = location.protocol === "https:" ? "wss://" : "ws://";
    var url = proto + location.host + opts.path + (window.AUTH ? AUTH.q() : "");
    var ws = new WebSocket(url);
    var retry = 0, pingT = null, closed = false;

    ws.onopen = function () {
      retry = 0;
      if (opts.onOpen) opts.onOpen(ws);
      clearInterval(pingT);
      pingT = setInterval(function () {
        if (ws.readyState === 1) ws.send("ping");
      }, 25000);
    };

    ws.onmessage = function (ev) {
      if (ev.data === "pong") return;
      var m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (opts.onMsg) opts.onMsg(m, ws);
    };

    ws.onclose = function () {
      clearInterval(pingT);
      if (closed) return;
      if (opts.isEntered && opts.isEntered()) {
        if (opts.onRetry) opts.onRetry(++retry);
      } else if (opts.onFail) {
        opts.onFail("Không kết nối được máy chủ.");
      }
    };

    return {
      ws: ws,
      send: function (o) {
        if (ws && ws.readyState === 1) ws.send(JSON.stringify(o));
      },
      close: function () {
        closed = true;
        clearInterval(pingT);
        try { ws.onclose = null; ws.close(); } catch (e) {}
      }
    };
  }

  window.SS = {
    esc: esc,
    toast: toast,
    tok: tok,
    newCode: newCode,
    copyLink: copyLink,
    wsConnect: wsConnect
  };
})();
