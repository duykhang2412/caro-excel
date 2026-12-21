// Sheet7: Connect 4 (2 người). Giao tiếp với máy chủ qua WebSocket /wsc/<MÃ> (src/connect4.mjs).
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var main = $("main"), vis = false, entered = false, ws = null, pingT = null, retry = 0, tries = 0, code = "", pend = null, S = null, me = "X";
  var COLS = 7, ROWS = 6, L = "ABCDEFG";
  var css = document.createElement("style");
  css.textContent = "#ct th,#ct td{width:48px;min-width:48px;max-width:48px;height:48px;padding:0;text-align:center}#ct th{height:26px;cursor:pointer}#ct th.r{width:40px;min-width:40px;cursor:default}#ct td{cursor:pointer}#ct td.X{background:#4472c4}#ct td.O{background:#ed7d31}#ct td.last{box-shadow:inset 0 0 0 3px #fff}#ct td.w{background-image:repeating-linear-gradient(45deg,#fff8 0 6px,transparent 6px 12px)}#ct td.on:hover{background:var(--sel)}.cp{display:grid;gap:8px;font-size:13px}";
  document.head.appendChild(css);
  var wr = document.createElement("div"); wr.className = "wrap hidden"; wr.id = "cwrap"; wr.innerHTML = "<table id=\"ct\"></table>";
  var dk = document.createElement("div"); dk.className = "ov hidden"; dk.id = "cov";
  dk.innerHTML = "<div class=\"card\"><h2>Xếp 4 (Connect 4)</h2><div class=\"b\" id=\"cpan\"></div></div>";
  main.appendChild(wr); main.appendChild(dk);
  var T = $("ct");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m) { var e = $("toast"); if (!e) return; e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }
  function err(m) { var e = $("cerr"); if (e) e.textContent = m || ""; }
  function build() {
    var h = "<tr><th class=\"r\">◢</th>"; for (var c = 0; c < COLS; c++) h += "<th data-c=\"" + c + "\">" + L[c] + "</th>"; h += "</tr>";
    for (var r = 0; r < ROWS; r++) { h += "<tr><th class=\"r\">" + (r + 1) + "</th>"; for (c = 0; c < COLS; c++) h += "<td data-c=\"" + c + "\"></td>"; h += "</tr>"; }
    T.innerHTML = h;
  }
  function form() {
    var p = $("cpan"); p.dataset.k = "form";
    p.innerHTML = "<label>Tên hiển thị<input id=\"cnm\" maxlength=\"16\" placeholder=\"Nhập tên\"></label>" +
      "<div style=\"color:var(--hfg)\">Lần lượt thả quân vào một cột (bấm vào ô bất kỳ hoặc tiêu đề cột). Quân rơi xuống ô trống thấp nhất. Xếp 4 quân liền nhau theo hàng, cột hoặc đường chéo trước thì thắng.</div>" +
      "<button class=\"go\" id=\"ccreate\" type=\"button\">Tạo phiên mới</button><div class=\"sep\">hoặc tham gia phiên có sẵn</div>" +
      "<label>Mã phiên<input id=\"ccode\" maxlength=\"4\" placeholder=\"VD: K7QA\" style=\"text-transform:uppercase\"></label>" +
      "<button class=\"go\" id=\"cjoin\" type=\"button\">Tham gia</button><div class=\"err\" id=\"cerr\"></div>";
    try { $("cnm").value = (window.AUTH && AUTH.user()) || ""; } catch (e) {}
    $("ccreate").onclick = function () { start(true); };
    $("cjoin").onclick = function () { var c = $("ccode").value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return err("Mã phiên gồm 4 ký tự."); code = c; start(false); };
  }
  function panel() {
    var p = $("cpan");
    if (!entered) { if (p.dataset.k !== "form") form(); return; }
    var sw = { X: "🟦", O: "🟧" }, h = "<div class=\"cp\"><div>Mã phiên: <b>" + esc(code) + "</b></div>";
    ["X", "O"].forEach(function (k) { h += "<div" + (k === me ? " style=\"font-weight:700\"" : "") + ">" + sw[k] + " " + (S.on[k] ? "● " : "○ ") + esc(S.names[k] || "…") + (k === me ? " (bạn)" : "") + ": " + S.w[k] + " thắng</div>"; });
    if (!S.ready) h += "<div style=\"color:var(--hfg)\">Đang chờ đối thủ… hãy gửi mã phiên hoặc link mời.</div>";
    else if (S.winner === "D") h += "<div><b>Hòa!</b> Bàn cờ đã đầy.</div>";
    else if (S.winner) h += "<div><b>" + (S.winner === me ? "Bạn thắng!" : esc(S.names[S.winner]) + " thắng.") + "</b></div>";
    else h += "<div>" + (S.turn === me ? "Đến lượt bạn" : "Đến lượt " + esc(S.names[S.turn])) + " (" + sw[S.turn] + ")</div>";
    if (S.winner) h += "<button class=\"go\" id=\"cagain\" type=\"button\">Chơi ván mới</button>";
    h += "<button class=\"go\" id=\"ccopy\" type=\"button\">🔗 Sao chép link mời</button></div>";
    p.dataset.k = "game"; p.innerHTML = h;
    if ($("cagain")) $("cagain").onclick = function () { send({ t: "again" }); };
    $("ccopy").onclick = function () { var l = location.href.split("#")[0] + "#c" + code; try { navigator.clipboard.writeText(l).then(function () { toast("Đã sao chép link mời"); }, function () {}); } catch (e) {} };
  }
  function render() {
    if (!S) return;
    var b = S.b.split(","), win = {}; S.line.forEach(function (i) { win[i] = 1; });
    var can = S.ready && !S.winner && S.turn === me;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var i = r * COLS + c, td = T.rows[r + 1].cells[c + 1], k = b[i] || "";
      if (win[i]) k += " w"; if (i === S.last) k += " last"; if (can && !b[i]) k += " on";
      if (td.className !== k) td.className = k;
    }
    panel();
    if (vis) $("st").textContent = !S.ready ? "Calculating (1 thread)…" : S.winner === "D" ? "Hòa" : S.winner ? "Kết thúc: " + S.names[S.winner] + " thắng" : S.turn === me ? "Đến lượt bạn" : "Calculating (4 threads)…";
  }
  T.addEventListener("click", function (e) {
    var el = e.target.closest("[data-c]"); if (!el || !entered || !S) return;
    if (!S.ready || S.winner) return;
    if (S.turn !== me) return toast("Chưa đến lượt bạn");
    send({ t: "drop", c: +el.dataset.c });
  });
  function fail(m) { if (entered) toast(m); else err(m); try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; var a = $("ccreate"), b = $("cjoin"); if (a) a.disabled = false; if (b) b.disabled = false; }
  function connect(create) {
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsc/" + code + (window.AUTH ? AUTH.q() : ""));
    w.onopen = function () { retry = 0; send({ t: "join", name: pend, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(function () { if (w.readyState === 1) w.send("ping"); }, 25000); };
    w.onmessage = function (ev) {
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "you") me = m.side;
      else if (m.t === "state") { S = m.s; if (!entered) { entered = true; try { location.hash = "c" + code; } catch (e) {} } render(); }
      else if (m.t === "err") {
        if (m.code === "taken" && create && tries++ < 5) { w.onclose = null; w.close(); newCode(); connect(true); return; }
        fail(m.code === "notfound" ? "Không tìm thấy phiên " + code + "." : m.code === "full" ? "Phiên đã đủ 2 người." : "Lỗi: " + m.code);
      }
    };
    w.onclose = function () {
      clearInterval(pingT); if (w !== ws) return;
      if (!entered) { fail("Không kết nối được máy chủ."); return; }
      if (vis) $("st").textContent = "Reconnecting…";
      setTimeout(function () { if (ws === w) connect(false); }, Math.min(5000, 1000 * (++retry)));
    };
  }
  function start(create) {
    err(""); tries = 0; pend = ($("cnm").value || "").trim() || "Người chơi";
    if (create) newCode();
    $("ccreate").disabled = $("cjoin").disabled = true; connect(create);
  }
  $("zm").addEventListener("input", function () { T.style.zoom = this.value / 100; });
  build(); panel();
  window.CONNECT4 = { show: function (v) { vis = v; wr.classList.toggle("hidden", !v); dk.classList.toggle("hidden", !v); if (v) { if (S) render(); else $("st").textContent = "Ready"; } } };
  var hm = (location.hash || "").match(/^#c([A-Za-z0-9]{4})$/);
  if (hm) { var cd = $("ccode"); if (cd) cd.value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(7); }
})();
