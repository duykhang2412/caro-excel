// Sheet2: bảng tính (cờ tỉ phú 4 người, luật chạy trên máy chủ)
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var PC = ["#ffd9d9", "#d6e8ff", "#d9f2d9", "#fff1bd"];                       // màu pastel của 4 người chơi
  var COL = { 1: "#e6d3c5", 2: "#d3ecf8", 3: "#f8d7ea", 4: "#fbe0c2", 5: "#f9cdcd", 6: "#fdf4bf", 7: "#d0ecd3", 8: "#d3dbf6" };
  var FACE = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  var ws = null, S = null, SQ = null, me = -1, code = "", entered = false, retry = 0, pingT = null, pend = null, tries = 0, sel = -1, vis = false;
  var lastRc = null, animUntil = 0, animT = 0;
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function colName(n) { var r = ""; n++; while (n > 0) { var m = (n - 1) % 26; r = String.fromCharCode(65 + m) + r; n = Math.floor((n - 1) / 26); } return r; }
  function toast(m) { var e = $("toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function merr(m) { $("merr").textContent = m || ""; }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  if (window.CHAT) CHAT.bind("mono", function (x) { send({ t: "chat", text: x }); }, function () { return entered; });
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }
  function nm() { return $("mnm").value.trim() || "Người dùng"; }
  function fail(m) { if (entered) toast(m); else merr(m); $("mcreate").disabled = false; $("mjoin").disabled = false; try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; }

  function connect(create) {
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsm/" + code);
    w.onopen = function () { retry = 0; send({ t: "join", name: pend.name, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(function () { if (w.readyState === 1) w.send("ping"); }, 25000); };
    w.onmessage = function (ev) {
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "chat") { if (window.CHAT) CHAT.recv("mono", m.m); return; }
      if (m.t === "chat-history") { if (window.CHAT) CHAT.hist("mono", m.m); return; }
      if (m.t === "you") { me = m.i; SQ = m.sq; }
      else if (m.t === "state") {
        S = m.s;
        if (!entered) { entered = true; $("mov").classList.add("hidden"); try { location.hash = "m" + code; } catch (e) {} if (window.CHAT) CHAT.refresh(); }
        render();
      } else if (m.t === "err") {
        if (m.code === "taken" && create && tries++ < 5) { w.onclose = null; w.close(); newCode(); connect(true); return; }
        fail(m.code === "notfound" ? "Không tìm thấy phiên " + code + "." : m.code === "full" ? "Phiên đã đủ 4 người." : m.code === "started" ? "Phiên đã bắt đầu." : "Lỗi: " + m.code);
      }
    };
    w.onclose = function () {
      clearInterval(pingT); if (w !== ws) return;
      if (!entered) { fail("Không kết nối được máy chủ."); return; }
      if (vis) $("st").textContent = "Reconnecting…";
      setTimeout(function () { if (ws === w) connect(false); }, Math.min(5000, 1000 * (++retry)));
    };
  }
  $("mcreate").onclick = function () { merr(""); tries = 0; newCode(); pend = { name: nm() }; $("mcreate").disabled = true; connect(true); };
  $("mjoin").onclick = function () {
    merr(""); code = $("mcode").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) { merr("Mã phiên gồm 4 ký tự."); return; }
    pend = { name: nm() }; $("mjoin").disabled = true; connect(false);
  };

  // ---------- xúc xắc ----------
  function rnd() { return FACE[Math.floor(Math.random() * 6)]; }
  function faces(a, b) { var x = $("dA"), y = $("dB"); if (x) x.textContent = a; if (y) y.textContent = b; }
  function resText() { if (!S || !S.dice[0]) return ""; var t = S.dice[0] + S.dice[1]; return "Tổng: " + t + (S.dice[0] === S.dice[1] ? "   ·   đổ đôi, được đi tiếp" : ""); }
  function startAnim() {
    animUntil = Date.now() + 900; if (animT) return;
    animT = setInterval(function () {
      if (Date.now() >= animUntil) {
        clearInterval(animT); animT = 0;
        if (S) { faces(FACE[(S.dice[0] || 1) - 1], FACE[(S.dice[1] || 1) - 1]); var r = $("rs"); if (r) r.textContent = resText(); }
      } else faces(rnd(), rnd());
    }, 80);
  }

  // ---------- bàn cờ ----------
  function pos(i) { return i <= 10 ? [10, 10 - i] : i <= 20 ? [20 - i, 0] : i <= 30 ? [0, i - 20] : [i - 30, 10]; }
  function bg(i) { var t = SQ[i].t; return t === "p" ? COL[SQ[i].gr] : t === "chance" ? "#ffe9c9" : t === "chest" ? "#e6dcf5" : t === "rr" || t === "util" ? "#d6efe9" : "#f1f1f1"; }
  function chip(k, cls) { return '<span class="chip ' + (cls || "") + '" style="background:' + PC[k] + '">' + esc(S.pl[k].n) + "</span>"; }
  function sqHtml(i) {
    var s = SQ[i], o = S.own[i], h = S.hs[i] || 0, l2 = "", tk = "";
    if (s.t === "p" || s.t === "rr" || s.t === "util") l2 = o === undefined ? String(s.pr) : chip(o) + (h ? " " + (h === 5 ? "KS" : "×" + h) : "");
    else if (s.t === "tax") l2 = "−" + s.pr;
    S.pl.forEach(function (p, k) { if (!p.out && p.p === i) tk += chip(k, "tk") + (p.jail ? "⛓" : ""); });
    return '<div class="nm">' + esc(s.n) + "</div><div>" + l2 + "</div><div>" + tk + "</div>";
  }
  function acts() {
    if (!S.started) { var a = []; if (me === 0 && S.pl.length > 1) a.push(["Bắt đầu", "start"]); a.push(["Sao chép liên kết", "copy"]); return a; }
    if (S.winner >= 0) return [];
    if (S.cur !== me) return [["Chờ lượt " + esc(S.pl[S.cur].n) + "…", ""]];
    var p = S.pl[me], ph = S.phase;
    if (ph === "roll") { var r = [["Đổ xúc xắc", "roll"]]; if (p.jail) { r.push(["Nộp phí 50", "jailpay"]); if (p.g) r.push(["Dùng phiếu", "jailcard"]); } else r.push(["Xây nhà ô đã chọn", "build"]); return r; }
    if (ph === "buy") return [["Mua (" + SQ[p.p].pr + ")", "buy"], ["Bỏ qua", "skip"]];
    return [["Kết thúc lượt", "end"], ["Xây nhà ô đã chọn", "build"]];
  }
  var COLW = [40, 92, 92, 92, 92, 92, 92, 92, 92, 92, 92, 92, 24, 124, 124, 124, 124];  // [tiêu đề hàng, A..K, L, M..P]
  function render() {
    if (!S || !SQ) return;
    if (lastRc === null) lastRc = S.rc; else if (S.rc !== lastRc) { lastRc = S.rc; startAnim(); }
    var G = {}, i, an = Date.now() < animUntil;
    function put(r, c, h, cls, cs, x, rs) {
      cs = cs || 1; rs = rs || 1; G[r + "," + c] = { h: h, c: cls || "", cs: cs, rs: rs, x: x || "" };
      for (var a = 0; a < rs; a++) for (var b = 0; b < cs; b++) if (a || b) G[(r + a) + "," + (c + b)] = { skip: 1 };
    }
    for (i = 0; i < 40; i++) { var q = pos(i); put(q[0] * 3, q[1], sqHtml(i), "sq" + (sel === i ? " sel" : ""), 1, 'data-p="' + i + '" style="background:' + bg(i) + '"', 3); }
    // trong vòng: lượt chơi, xúc xắc, nút bấm, nhật ký
    var st = !S.started ? "Mã phiên: " + code + "  ·  đang chờ (" + S.pl.length + "/4)" : S.winner >= 0 ? "Kết thúc – " + S.pl[S.winner].n + " thắng" : "Lượt của: " + S.pl[S.cur].n;
    put(4, 1, esc(st), "stat1", 9, S.started && S.winner < 0 ? 'style="background:' + PC[S.cur] + '"' : "", 2);
    put(7, 3, an ? rnd() : FACE[(S.dice[0] || 3) - 1], "die", 2, 'id="dA"', 6);
    put(7, 6, an ? rnd() : FACE[(S.dice[1] || 4) - 1], "die", 2, 'id="dB"', 6);
    put(14, 1, an ? "…" : esc(resText()), "res", 9, 'id="rs"', 2);
    var A = acts(), span = A.length ? Math.floor(9 / A.length) : 9;
    A.forEach(function (a, k) { put(17, 1 + k * span, a[0], "btn" + (a[1] ? "" : " off"), span, a[1] ? 'data-a="' + a[1] + '"' : "", 3); });
    S.log.slice().reverse().slice(0, 8).forEach(function (l, k) { put(21 + k, 1, esc(l), "lg", 9); });
    // bảng tài sản: nằm ngoài bên phải (cột M–P), mỗi người một cột
    put(0, 13, "BẢNG TÀI SẢN", "h", 4);
    S.pl.forEach(function (p, k) {
      var c = 13 + k, sty = 'style="background:' + PC[k] + '"';
      put(1, c, (S.started && S.winner < 0 && S.cur === k ? "▶ " : "") + esc(p.n) + (p.on ? "" : " (ngoại tuyến)"), "ph", 1, sty, 2);
      put(3, c, "Số dư: " + p.m, "pm", 1, sty);
      var note = [p.out ? "Đã thanh lý" : p.jail ? "Tạm giữ" : "Đang ở: " + SQ[p.p].n, p.g ? "phiếu ra tù ×" + p.g : "", p.sh ? "miễn thuê" : "", p.skip ? "mất lượt" : ""].filter(Boolean).join(" · ");
      put(4, c, esc(note), "pn", 1, 'title="' + esc(note) + '"');
      var j = 0;
      for (var s2 = 0; s2 < 40; s2++) if (S.own[s2] === k) {
        var h = S.hs[s2] || 0;
        put(5 + j++, c, esc(SQ[s2].n) + (h ? " · " + (h === 5 ? "KS" : h + " nhà") : ""), "pp", 1, 'data-p="' + s2 + '" style="background:' + bg(s2) + '"');
      }
    });
    var html = "<colgroup>" + COLW.map(function (w) { return '<col style="width:' + w + 'px">'; }).join("") + "</colgroup><tr><th class=\"r cn\">◢</th>";
    for (var c = 0; c < 16; c++) html += "<th>" + colName(c) + "</th>";
    html += "</tr>";
    for (var r = 0; r < 40; r++) {
      html += '<tr><th class="r">' + (r + 1) + "</th>";
      for (c = 0; c < 16; c++) {
        var g = G[r + "," + c]; if (g && g.skip) continue;
        html += g ? '<td class="' + g.c + '"' + (g.cs > 1 ? ' colspan="' + g.cs + '"' : "") + (g.rs > 1 ? ' rowspan="' + g.rs + '"' : "") + " " + g.x + ">" + g.h + "</td>" : "<td></td>";
      }
      html += "</tr>";
    }
    $("mt").innerHTML = html;
    if (vis) { $("st").textContent = S.started && S.winner < 0 && S.cur !== me ? "Calculating (" + (2 + S.pl.length) + " threads)…" : "Ready"; showSel(); }
  }
  function showSel() {
    if (sel < 0 || !SQ) return; var q = pos(sel), s = SQ[sel], o = S.own[sel], t = s.n;
    $("nb").textContent = colName(q[1]) + (q[0] * 3 + 1);
    if (s.t === "p") t += " | Giá " + s.pr + " | Thuê " + s.rent.join("/") + " | Giá nhà " + s.hc; else if (s.t === "rr" || s.t === "util") t += " | Giá " + s.pr; else if (s.t === "tax") t += " | Thuế " + s.pr;
    if (o !== undefined) t += " | Chủ: " + S.pl[o].n + (S.hs[sel] ? " | Số nhà: " + S.hs[sel] : "");
    $("fx").textContent = t;
  }
  function doAct(a) {
    if (a === "copy") { var l = location.href.split("#")[0] + "#m" + code; $("fx").textContent = l; try { navigator.clipboard.writeText(l).then(function () { toast("Đã sao chép liên kết"); }, function () {}); } catch (e) {} return; }
    if (a === "build") { if (sel < 0) return toast("Chọn ô tài sản trước"); send({ t: "build", p: sel }); return; }
    send({ t: a });
  }
  $("mt").addEventListener("click", function (e) {
    var td = e.target.closest("td"); if (!td || !S) return;
    if (td.dataset.a) return doAct(td.dataset.a);
    if (td.dataset.p !== undefined) { sel = +td.dataset.p; render(); }
  });
  document.addEventListener("keydown", function (e) {
    if (!vis || !S || e.key !== "Enter" || (e.target.closest && e.target.closest("input,select,textarea"))) return;
    var a = acts()[0]; if (a && a[1]) { e.preventDefault(); doAct(a[1]); }
  });
  function fit() { var z = ($("zm").value / 100) * 0.9; $("mt").style.zoom = z; }
  $("mt").style.width = COLW.reduce(function (a, b) { return a + b; }, 0) + "px";
  $("zm").addEventListener("input", fit);
  window.MONO = { on: function () { return entered; }, show: function (v) { vis = v; if (v) { fit(); render(); } } };
  var hm = (location.hash || "").match(/^#m([A-Za-z0-9]{4})$/);
  if (hm) { $("mcode").value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(2); }
})();
