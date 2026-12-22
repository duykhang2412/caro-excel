// Sheet4: Dò mìn nhiều người. Giao tiếp với máy chủ qua WebSocket /wsm/<MÃ> (src/mine.mjs).
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var main = $("main"), vis = false, entered = false, ws = null, pingT = null, retry = 0, tries = 0, code = "", pend = null, S = null, me = -1, flagMode = false, local = false, lv = 2, L = null, pname = "", lt = null;
  var NC = ["", "#1f4e9c", "#217346", "#c00000", "#5b2c83", "#8a4b00", "#008b8b", "#000", "#666"];
  var css = document.createElement("style");
  css.textContent = [
    "#mt th,#mt td{width:30px;min-width:30px;max-width:30px;height:28px;padding:0;text-align:center}",
    "#mt th.r{width:40px;min-width:40px;max-width:40px}",
    "#mt td{cursor:pointer;font:700 15px Calibri,'Segoe UI',Arial,sans-serif}",
    "#mt td.h{background:#d9d9d9}",
    "#mt td.h:hover{background:#bfbfbf}",
    "#mt td.f{background:#ffc000;color:#c00000}",
    "#mt td.o{background:var(--bg);cursor:default}",
    "#mt td.x{background:#c00000;color:#fff}",
    "#mt td.m{background:#f8cbad;color:#833c0b}",
    ".mp{display:grid;gap:8px;font-size:13px}",
    ".mp table{width:100%;table-layout:auto}.mp td{height:22px;border:0;border-bottom:1px solid var(--grid)}",
    ".mp .go.on{outline:2px solid var(--g)}"
  ].join("\n");
  document.head.appendChild(css);
  var wr = document.createElement("div"); wr.className = "wrap hidden"; wr.id = "mwrap"; wr.innerHTML = "<table id=\"mt\"></table>";
  var dk = document.createElement("div"); dk.className = "ov hidden"; dk.id = "mov";
  dk.innerHTML = "<div class=\"card\"><h2>Dò mìn nhiều người</h2><div class=\"b\" id=\"mpan\"></div></div>";
  main.appendChild(wr); main.appendChild(dk);
  var T = $("mt");

  function colName(n) { var r = ""; n++; while (n > 0) { var m = (n - 1) % 26; r = String.fromCharCode(65 + m) + r; n = Math.floor((n - 1) / 26); } return r; }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m) { var e = $("toast"); if (!e) return; e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (local) return lmsg(o); if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }

  function build(R, C) {
    var h = "<tr><th class=\"r cn\">◢</th>";
    for (var c = 0; c < C; c++) h += "<th>" + colName(c) + "</th>";
    h += "</tr>";
    for (var r = 0; r < R; r++) { h += "<tr><th class=\"r\">" + (r + 1) + "</th>"; for (c = 0; c < C; c++) h += "<td class=\"h\" data-i=\"" + (r * C + c) + "\"></td>"; h += "</tr>"; }
    T.innerHTML = h;
  }
  function panel() {
    var p = $("mpan");
    if (!entered) {
      if (p.dataset.k === "form") return;
      p.dataset.k = "form";
      p.innerHTML = "<label>Tên hiển thị<input id=\"mnm\" maxlength=\"16\" placeholder=\"Nhập tên\"></label>" +
        "<div style=\"color:var(--hfg)\">Luật: mở ô an toàn +1 điểm, trúng mìn −5 điểm. Hết ô an toàn thì ai điểm cao nhất thắng. Tối đa 8 người.</div>" +
        "<button class=\"go\" id=\"mcreate\" type=\"button\">Tạo phiên mới</button><div class=\"sep\">hoặc tham gia phiên có sẵn</div>" +
        "<label>Mã phiên<input id=\"mcode\" maxlength=\"4\" placeholder=\"VD: K7QA\" style=\"text-transform:uppercase\"></label>" +
        "<button class=\"go\" id=\"mjoin\" type=\"button\">Tham gia</button><div class=\"sep\">hoặc chơi với máy</div><label>Độ khó<select id=\"mlv\"><option value=\"1\">Dễ</option><option value=\"2\" selected>Vừa</option><option value=\"3\">Khó</option></select></label><button class=\"go\" id=\"mbot\" type=\"button\">🤖 Chơi với máy</button><div class=\"err\" id=\"merr\"></div>";
      try { $("mnm").value = (window.AUTH && AUTH.user()) || ""; } catch (e) {}
      $("mcreate").onclick = function () { start(true); };
      $("mjoin").onclick = function () { var c = $("mcode").value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return err("Mã phiên gồm 4 ký tự."); code = c; start(false); };
      $("mbot").onclick = function () { startLocal(+$("mlv").value); };
      return;
    }
    p.dataset.k = "game";
    var h = "<div class=\"mp\"><div>" + (local ? "🤖 Chơi với máy (lần lượt mở ô)" : "Mã phiên: <b>" + esc(code) + "</b>") + "</div><table><tr><td></td><td>Người chơi</td><td style=\"text-align:right\">Điểm</td><td style=\"text-align:right\">Thắng</td></tr>";
    S.P.forEach(function (q, i) { h += "<tr" + (i === me ? " style=\"font-weight:700\"" : "") + "><td>" + (q.on ? "●" : "○") + "</td><td>" + esc(q.n) + "</td><td style=\"text-align:right\">" + q.s + "</td><td style=\"text-align:right\">" + q.w + "</td></tr>"; });
    h += "</table><button class=\"go" + (flagMode ? " on" : "") + "\" id=\"mflag\" type=\"button\">Chế độ cắm cờ (F): " + (flagMode ? "BẬT" : "tắt") + "</button>" +
      "<div style=\"color:var(--hfg)\">Chuột phải cũng cắm/gỡ cờ. Còn " + S.left + " ô an toàn.</div>";
    if (S.over) h += "<div><b>Hết ván!</b></div><button class=\"go\" id=\"magain\" type=\"button\">Chơi ván mới</button>";
    h += (local ? "<button class=\"go\" id=\"mexit\" type=\"button\">⬅ Thoát chế độ máy</button>" : "<button class=\"go\" id=\"mcopy\" type=\"button\">🔗 Sao chép link mời</button>") + "</div>";
    p.innerHTML = h;
    $("mflag").onclick = function () { flagMode = !flagMode; panel(); };
    if ($("magain")) $("magain").onclick = function () { send({ t: "again" }); };
    if ($("mexit")) $("mexit").onclick = exitLocal;
    if ($("mcopy")) $("mcopy").onclick = function () { var l = location.href.split("#")[0] + "#m" + code; try { navigator.clipboard.writeText(l).then(function () { toast("Đã sao chép link mời"); }, function () {}); } catch (e) {} };
  }
  function err(m) { var e = $("merr"); if (e) e.textContent = m || ""; }
  function render() {
    if (!S) return;
    if (T.rows.length !== S.R + 1) build(S.R, S.C);
    for (var r = 0; r < S.R; r++) for (var c = 0; c < S.C; c++) {
      var td = T.rows[r + 1].cells[c + 1], ch = S.b.charAt(r * S.C + c), tx = "", k = "h";
      if (ch === "F") { tx = "F"; k = "f"; }
      else if (ch === "*") { tx = "M"; k = "x"; }
      else if (ch === "m") { tx = "M"; k = "m"; }
      else if (ch !== ".") { k = "o"; tx = ch === "0" ? "" : ch; td.style.color = NC[+ch] || ""; }
      if (td.textContent !== tx) td.textContent = tx;
      if (td.className !== k) td.className = k;
    }
    panel();
    if (vis) $("st").textContent = S.over ? "Hết ván – điểm cao nhất thắng" : "Dò mìn: còn " + S.left + " ô an toàn" + (S.turnTxt || "");
  }
  function fail(m) { if (entered) toast(m); else err(m); try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; var a = $("mcreate"), b = $("mjoin"); if (a) a.disabled = false; if (b) b.disabled = false; }
  function connect(create) {
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsm/" + code + (window.AUTH ? AUTH.q() : ""));
    w.onopen = function () { retry = 0; send({ t: "join", name: pend, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(function () { if (w.readyState === 1) w.send("ping"); }, 25000); };
    w.onmessage = function (ev) {
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "you") me = m.i;
      else if (m.t === "state") { S = m.s; if (!entered) { entered = true; try { location.hash = "m" + code; } catch (e) {} } render(); }
      else if (m.t === "err") {
        if (m.code === "taken" && create && tries++ < 5) { w.onclose = null; w.close(); newCode(); connect(true); return; }
        fail(m.code === "notfound" ? "Không tìm thấy phiên " + code + "." : m.code === "full" ? "Phiên đã đủ 8 người." : "Lỗi: " + m.code);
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
    err(""); tries = 0; pend = ($("mnm").value || "").trim() || "Người chơi";
    if (create) newCode();
    $("mcreate").disabled = $("mjoin").disabled = true; connect(create);
  }
  function act(e, flag) {
    var td = e.target.closest && e.target.closest("td[data-i]"); if (!td || !entered || !S || S.over) return;
    e.preventDefault(); send({ t: flag ? "flag" : "reveal", c: +td.dataset.i });
  }
  T.addEventListener("click", function (e) { act(e, flagMode); });
  T.addEventListener("contextmenu", function (e) { act(e, true); });
  /* ----- Chơi với máy: lần lượt mỗi bên mở 1 ô (chạy hoàn toàn trong trình duyệt) ----- */
  var NB = function (i) { return BOTS.mineNb(i); };
  function lstate() { return { R: 16, C: 16, M: 40, b: L.b.join(""), over: L.over, left: L.left, turnTxt: L.over ? "" : L.busy ? " – lượt máy" : " – lượt bạn", P: L.P.map(function (q) { return { n: q.n, s: q.s, w: q.w, on: true }; }) }; }
  function lpush() { S = lstate(); render(); }
  function lreveal(pi, c) {
    var p = L.P[pi]; if (L.b[c] !== ".") return false;
    if (!L.mines) {
      var bad = {}; bad[c] = 1; NB(c).forEach(function (x) { bad[x] = 1; }); var pool = [];
      for (var i = 0; i < 256; i++) if (!bad[i]) pool.push(i);
      for (var k = 0; k < 40; k++) { var j = k + Math.floor(Math.random() * (pool.length - k)); var t = pool[k]; pool[k] = pool[j]; pool[j] = t; }
      L.mines = pool.slice(0, 40);
    }
    var ms = {}; L.mines.forEach(function (x) { ms[x] = 1; });
    if (ms[c]) { L.b[c] = "*"; p.s -= 5; return true; }
    var st = [c];
    while (st.length) {
      var q = st.pop(); if (L.b[q] !== ".") continue;
      var n = NB(q), cnt = n.filter(function (x) { return ms[x]; }).length;
      L.b[q] = String(cnt); p.s++; L.left--;
      if (!cnt) n.forEach(function (x) { if (L.b[x] === ".") st.push(x); });
    }
    if (L.left <= 0) {
      L.over = true; L.mines.forEach(function (x) { if (L.b[x] === "." || L.b[x] === "F") L.b[x] = "m"; });
      var top = Math.max(L.P[0].s, L.P[1].s); L.P.forEach(function (q2) { if (q2.s === top) q2.w++; });
    }
    return true;
  }
  function lbot() {
    if (!local || L.over) return;
    L.busy = true; lpush();
    lt = setTimeout(function () {
      if (!local) return; L.busy = false;
      var c = BOTS.mineMove(L.b, 40, lv); if (c >= 0) lreveal(1, c);
      lpush();
    }, 650);
  }
  function lmsg(o) {
    if (!Number.isInteger(o.c) && o.t !== "again") return;
    if (o.t === "flag") { if (L.over) return; if (L.b[o.c] === ".") L.b[o.c] = "F"; else if (L.b[o.c] === "F") L.b[o.c] = "."; lpush(); }
    else if (o.t === "reveal") { if (L.over || L.busy) return; if (lreveal(0, o.c)) { lpush(); lbot(); } }
    else if (o.t === "again") { if (!L.over) return; L.b = new Array(256).fill("."); L.mines = null; L.left = 216; L.over = false; L.busy = false; L.P.forEach(function (q) { q.s = 0; }); lpush(); }
  }
  function startLocal(l) {
    pname = (($("mnm") && $("mnm").value) || "").trim() || "Bạn"; lv = l; local = true; entered = true; me = 0;
    L = { b: new Array(256).fill("."), mines: null, left: 216, over: false, busy: false, P: [{ n: pname, s: 0, w: 0 }, { n: "Máy", s: 0, w: 0 }] }; lpush();
  }
  function exitLocal() { clearTimeout(lt); local = false; entered = false; S = null; $("mpan").dataset.k = ""; build(16, 16); panel(); if (vis) $("st").textContent = "Ready"; }
  $("zm").addEventListener("input", function () { T.style.zoom = this.value / 100; });
  panel();
  window.MINE = { on: function () { return entered; }, show: function (v) { vis = v; wr.classList.toggle("hidden", !v); dk.classList.toggle("hidden", !v); if (v) { if (S) render(); else $("st").textContent = "Ready"; } } };
  var hm = (location.hash || "").match(/^#m([A-Za-z0-9]{4})$/);
  if (hm) { var cd = $("mcode"); if (cd) cd.value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(4); }
})();
