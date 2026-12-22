// Sheet8: Cờ vua (2 người). Giao tiếp với máy chủ qua WebSocket /wsk/<MÃ> (src/chess.mjs).
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var main = $("main"), vis = false, entered = false, ws = null, pingT = null, retry = 0, tries = 0, code = "", pend = null, S = null, me = "X", sel = -1, local = false, lv = 2, L = null, pname = "", lt = null;
  var G = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
  var css = document.createElement("style");
  css.textContent = "#kt th,#kt td{width:48px;min-width:48px;max-width:48px;height:48px;padding:0;text-align:center}#kt th{height:26px}#kt th.r{width:40px;min-width:40px}#kt td{font:bold 22px Calibri,'Segoe UI',Arial,sans-serif;cursor:pointer;background:#fff;color:#000}#kt td.d{background:#d9d9d9}#kt td.w{background:#b4c6e7;color:#1f3864}#kt td.b{background:#f8cbad;color:#833c0b}#kt td.last{box-shadow:inset 0 0 0 3px #ffff00}#kt td.sel{box-shadow:inset 0 0 0 3px #217346}#kt td.tg{box-shadow:inset 0 0 0 3px #70ad47}#kt td.chk{background:#ff9999}.kp{display:grid;gap:8px;font-size:13px}";
  document.head.appendChild(css);
  var wr = document.createElement("div"); wr.className = "wrap hidden"; wr.id = "kwrap"; wr.innerHTML = "<table id=\"kt\"></table>";
  var dk = document.createElement("div"); dk.className = "ov hidden"; dk.id = "kov";
  dk.innerHTML = "<div class=\"card\"><h2>Cờ vua</h2><div class=\"b\" id=\"kpan\"></div></div>";
  main.appendChild(wr); main.appendChild(dk);
  var T = $("kt");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m) { var e = $("toast"); if (!e) return; e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (local) return lmsg(o); if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }
  function err(m) { var e = $("kerr"); if (e) e.textContent = m || ""; }
  function myColor() { return S ? (S.white === me ? "w" : "b") : "w"; }
  function build() {
    var h = "<tr><th class=\"r\">◢</th>"; for (var c = 0; c < 8; c++) h += "<th></th>"; h += "</tr>";
    for (var r = 0; r < 8; r++) { h += "<tr><th class=\"r\"></th>"; for (c = 0; c < 8; c++) h += "<td></td>"; h += "</tr>"; }
    T.innerHTML = h;
  }
  function form() {
    var p = $("kpan"); p.dataset.k = "form";
    p.innerHTML = "<label>Tên hiển thị<input id=\"knm\" maxlength=\"16\" placeholder=\"Nhập tên\"></label>" +
      "<div style=\"color:var(--hfg)\">Cờ vua đầy đủ luật: nhập thành, bắt tốt qua đường, phong cấp (tự lên Hậu), chiếu hết. Ký hiệu: K vua, Q hậu, R xe, B tượng, N mã, P tốt; ô xanh là quân Trắng, ô cam là quân Đen. Bấm quân của bạn để thấy ô đi được, rồi bấm ô đích. Chưa có hòa do lặp thế cờ.</div>" +
      "<button class=\"go\" id=\"kcreate\" type=\"button\">Tạo phiên mới</button><div class=\"sep\">hoặc tham gia phiên có sẵn</div>" +
      "<label>Mã phiên<input id=\"kcode\" maxlength=\"4\" placeholder=\"VD: K7QA\" style=\"text-transform:uppercase\"></label>" +
      "<button class=\"go\" id=\"kjoin\" type=\"button\">Tham gia</button><div class=\"sep\">hoặc chơi với máy</div><label>Độ khó<select id=\"klv\"><option value=\"1\">Dễ</option><option value=\"2\" selected>Vừa</option><option value=\"3\">Khó</option></select></label><button class=\"go\" id=\"kbot\" type=\"button\">🤖 Chơi với máy</button><div class=\"err\" id=\"kerr\"></div>";
    try { $("knm").value = (window.AUTH && AUTH.user()) || ""; } catch (e) {}
    $("kcreate").onclick = function () { start(true); };
    $("kjoin").onclick = function () { var c = $("kcode").value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return err("Mã phiên gồm 4 ký tự."); code = c; start(false); };
    $("kbot").onclick = function () { startLocal(+$("klv").value); };
  }
  function status() {
    if (!S.ready) return "Đang chờ đối thủ… hãy gửi mã phiên hoặc link mời.";
    var R = { mate: "chiếu hết", resign: "đối thủ đầu hàng", stalemate: "hết nước đi (hòa)", material: "không đủ quân để chiếu hết (hòa)" };
    if (S.winner === "D") return "Hòa: " + (R[S.reason] || "");
    if (S.winner) return (S.winner === me ? "Bạn thắng" : S.names[S.winner] + " thắng") + " – " + (R[S.reason] || "");
    var mine = (S.turn === myColor());
    return (mine ? "Đến lượt bạn" : "Đến lượt " + S.names[me === "X" ? "O" : "X"]) + (S.check ? " – đang bị chiếu!" : "");
  }
  function panel() {
    var p = $("kpan");
    if (!entered) { if (p.dataset.k !== "form") form(); return; }
    var op = me === "X" ? "O" : "X", mc = myColor();
    var h = "<div class=\"kp\"><div>" + (local ? "🤖 Chơi với máy" : "Mã phiên: <b>" + esc(code) + "</b>") + "</div>";
    [me, op].forEach(function (k) { h += "<div" + (k === me ? " style=\"font-weight:700\"" : "") + ">" + (S.white === k ? "Trắng (ô xanh)" : "Đen (ô cam)") + ": " + (S.on[k] ? "● " : "○ ") + esc(S.names[k] || "…") + (k === me ? " (bạn)" : "") + " · " + S.w[k] + " thắng</div>"; });
    h += "<div><b>" + esc(status()) + "</b></div>";
    if (S.ready && !S.winner) h += "<button class=\"go\" id=\"kres\" type=\"button\">🏳 Đầu hàng</button>";
    if (S.winner) h += "<button class=\"go\" id=\"kagain\" type=\"button\">Chơi ván mới (đổi màu)</button>";
    h += (local ? "<button class=\"go\" id=\"kexit\" type=\"button\">⬅ Thoát chế độ máy</button>" : "<button class=\"go\" id=\"kcopy\" type=\"button\">🔗 Sao chép link mời</button>") + "</div>";
    p.dataset.k = "game"; p.innerHTML = h;
    if ($("kres")) $("kres").onclick = function () { if (confirm("Bạn chắc chắn muốn đầu hàng?")) send({ t: "resign" }); };
    if ($("kagain")) $("kagain").onclick = function () { send({ t: "again" }); };
    if ($("kexit")) $("kexit").onclick = exitLocal;
    if ($("kcopy")) $("kcopy").onclick = function () { var l = location.href.split("#")[0] + "#k" + code; try { navigator.clipboard.writeText(l).then(function () { toast("Đã sao chép link mời"); }, function () {}); } catch (e) {} };
  }
  function render() {
    if (!S) return;
    var flip = myColor() === "b", tg = (sel >= 0 && S.moves[sel]) || [], kingSq = -1;
    if (S.check) kingSq = S.b.indexOf(S.turn === "w" ? "K" : "k");
    for (var c = 0; c < 8; c++) T.rows[0].cells[c + 1].textContent = "ABCDEFGH"[flip ? 7 - c : c];
    for (var r = 0; r < 8; r++) {
      T.rows[r + 1].cells[0].textContent = flip ? r + 1 : 8 - r;
      for (c = 0; c < 8; c++) {
        var sq = flip ? (7 - r) * 8 + (7 - c) : r * 8 + c, p = S.b.charAt(sq), td = T.rows[r + 1].cells[c + 1], k = ((r + c) % 2 ? "d" : "");
        td.dataset.i = sq;
        if (p !== ".") k += (p === p.toUpperCase() ? " w" : " b");
        td.textContent = p === "." ? "" : p.toUpperCase();
        if (sq === S.last[0] || sq === S.last[1]) k += " last";
        if (sq === kingSq) k += " chk";
        if (sq === sel) k += " sel";
        if (tg.indexOf(sq) >= 0) k += " tg";
        td.className = k.trim();
      }
    }
    panel();
    if (vis) $("st").textContent = !S.ready ? "Calculating (1 thread)…" : S.winner ? "Kết thúc" : S.turn === myColor() ? "Đến lượt bạn" : "Calculating (4 threads)…";
  }
  T.addEventListener("click", function (e) {
    var td = e.target.closest("td"); if (!td || !entered || !S || !S.ready || S.winner) return;
    var i = +td.dataset.i;
    if (S.turn !== myColor()) return toast("Chưa đến lượt bạn");
    if (sel >= 0 && S.moves[sel] && S.moves[sel].indexOf(i) >= 0) { send({ t: "move", from: sel, to: i, p: "q" }); sel = -1; return; }
    sel = S.moves[i] ? (i === sel ? -1 : i) : -1;
    render();
  });
  function fail(m) { if (entered) toast(m); else err(m); try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; var a = $("kcreate"), b = $("kjoin"); if (a) a.disabled = false; if (b) b.disabled = false; }
  function connect(create) {
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsk/" + code + (window.AUTH ? AUTH.q() : ""));
    w.onopen = function () { retry = 0; send({ t: "join", name: pend, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(function () { if (w.readyState === 1) w.send("ping"); }, 25000); };
    w.onmessage = function (ev) {
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "you") me = m.side;
      else if (m.t === "state") { S = m.s; sel = -1; if (!entered) { entered = true; try { location.hash = "k" + code; } catch (e) {} } render(); }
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
    err(""); tries = 0; pend = ($("knm").value || "").trim() || "Người chơi";
    if (create) newCode();
    $("kcreate").disabled = $("kjoin").disabled = true; connect(create);
  }
  /* ----- Chơi với máy: dùng cùng bộ luật CHESSENG với máy chủ (chạy hoàn toàn trong trình duyệt) ----- */
  var E = window.CHESSENG, other = function (x) { return x === "X" ? "O" : "X"; };
  function fresh() { return { b: E.START.split(""), turn: "w", castle: "KQkq", ep: -1 }; }
  function sideToMove() { return L.st.turn === "w" ? L.white : other(L.white); }
  function lstate() {
    var moves = {};
    if (!L.winner) E.legal(L.st).forEach(function (m) { var a = moves[m.f] = moves[m.f] || []; if (a.indexOf(m.t) < 0) a.push(m.t); });
    return { b: L.st.b.join(""), turn: L.st.turn, white: L.white, winner: L.winner, reason: L.reason, names: { X: pname, O: "Máy" }, w: L.w, last: L.last, on: { X: true, O: true }, ready: true, check: !L.winner && E.inCheck(L.st), moves: moves };
  }
  function lpush() { S = lstate(); sel = -1; render(); }
  function lend(win, reason) { L.winner = win; L.reason = reason; if (win === "X" || win === "O") L.w[win]++; }
  function lplay(mv, side) {
    L.st = E.apply(L.st, mv); L.last = [mv.f, mv.t];
    if (!E.legal(L.st).length) { if (E.inCheck(L.st)) lend(side, "mate"); else lend("D", "stalemate"); }
    else if (E.thin(L.st.b)) lend("D", "material");
  }
  function lbot() {
    if (!local || L.winner || sideToMove() !== "O") return;
    L.busy = true;
    lt = setTimeout(function () { if (!local) return; L.busy = false; var mv = BOTS.chessMove(L.st, lv); if (mv) lplay(mv, "O"); lpush(); }, 350);
  }
  function lmsg(o) {
    if (o.t === "move") {
      if (L.winner || L.busy || sideToMove() !== "X") return;
      var mv = E.legal(L.st).find(function (x) { return x.f === o.from && x.t === o.to && (!x.p || x.p === "q"); });
      if (!mv) return; lplay(mv, "X"); lpush(); lbot();
    } else if (o.t === "resign") { if (L.winner) return; lend("O", "resign"); lpush(); }
    else if (o.t === "again") { if (!L.winner) return; L.white = other(L.white); L.st = fresh(); L.winner = ""; L.reason = ""; L.last = [-1, -1]; lpush(); lbot(); }
  }
  function startLocal(l) {
    pname = (($("knm") && $("knm").value) || "").trim() || "Bạn"; lv = l; local = true; entered = true; me = "X";
    L = { st: fresh(), white: "X", winner: "", reason: "", w: { X: 0, O: 0 }, last: [-1, -1], busy: false }; lpush();
  }
  function exitLocal() { clearTimeout(lt); local = false; entered = false; S = null; sel = -1; $("kpan").dataset.k = ""; build(); panel(); if (vis) $("st").textContent = "Ready"; }
  $("zm").addEventListener("input", function () { T.style.zoom = this.value / 100; });
  build(); panel();
  window.CHESSUI = { show: function (v) { vis = v; wr.classList.toggle("hidden", !v); dk.classList.toggle("hidden", !v); if (v) { if (S) render(); else $("st").textContent = "Ready"; } } };
  var hm = (location.hash || "").match(/^#k([A-Za-z0-9]{4})$/);
  if (hm) { var cd = $("kcode"); if (cd) cd.value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(8); }
})();
