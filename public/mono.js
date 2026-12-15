// Sheet2: bảng tính "tổng hợp số dư" (cờ tỉ phú 4 người, luật chạy trên máy chủ)
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var CIR = ["①", "②", "③", "④"], COL = { 1: "#d7b8a4", 2: "#bfe3f2", 3: "#f2c1dc", 4: "#f9d3a6", 5: "#f4b6b6", 6: "#fbf0a0", 7: "#b9e3bd", 8: "#b8c6ee" };
  var ws = null, S = null, SQ = null, me = -1, code = "", entered = false, retry = 0, pingT = null, pend = null, tries = 0, sel = -1, vis = false;
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function colName(n) { var r = ""; n++; while (n > 0) { var m = (n - 1) % 26; r = String.fromCharCode(65 + m) + r; n = Math.floor((n - 1) / 26); } return r; }
  function toast(m) { var e = $("toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function merr(m) { $("merr").textContent = m || ""; }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }
  function nm() { return $("mnm").value.trim() || "Người dùng"; }
  function fail(m) { if (entered) toast(m); else merr(m); $("mcreate").disabled = false; $("mjoin").disabled = false; try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; }

  function connect(create) {
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsm/" + code);
    w.onopen = function () { retry = 0; send({ t: "join", name: pend.name, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(function () { if (w.readyState === 1) w.send("ping"); }, 25000); };
    w.onmessage = function (ev) {
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "you") { me = m.i; SQ = m.sq; }
      else if (m.t === "state") {
        S = m.s;
        if (!entered) { entered = true; $("mov").classList.add("hidden"); try { location.hash = "m" + code; } catch (e) {} }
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

  // ô -> (hàng, cột) trên vòng 11x11
  function pos(i) { return i <= 10 ? [10, 10 - i] : i <= 20 ? [20 - i, 0] : i <= 30 ? [0, i - 20] : [i - 30, 10]; }
  function bg(i) { var s = SQ[i]; return s.t === "p" ? COL[s.gr] : s.t === "chance" || s.t === "chest" ? "#fff4cc" : "#ebebeb"; }
  function sqHtml(i) {
    var s = SQ[i], o = S.own[i], h = S.hs[i] || 0, l2 = "", tk = "";
    if (s.t === "p" || s.t === "rr" || s.t === "util") l2 = o === undefined ? String(s.pr) : "Chủ " + CIR[o] + (h ? " · " + (h === 5 ? "KS" : h + " nhà") : "");
    else if (s.t === "tax") l2 = "−" + s.pr;
    S.pl.forEach(function (p, k) { if (!p.out && p.p === i) tk += CIR[k] + (p.jail ? "⛓" : ""); });
    return "<b>" + esc(s.n) + "</b><br>" + l2 + "<br>" + (tk ? "▸ " + tk : "");
  }
  function acts() {
    if (!S.started) { var a = []; if (me === 0 && S.pl.length > 1) a.push(["Bắt đầu", "start"]); a.push(["Sao chép liên kết", "copy"]); return a; }
    if (S.winner >= 0) return [];
    if (S.cur !== me) return [["Chờ lượt…", ""]];
    var p = S.pl[me], ph = S.phase;
    if (ph === "roll") { var r = [["Cập nhật số liệu", "roll"]]; if (p.jail) { r.push(["Nộp phí 50", "jailpay"]); if (p.g) r.push(["Dùng phiếu", "jailcard"]); } else r.push(["Đầu tư ô đã chọn", "build"]); return r; }
    if (ph === "buy") return [["Ghi nhận mua " + SQ[p.p].pr, "buy"], ["Bỏ qua", "skip"]];
    return [["Chốt sổ", "end"], ["Đầu tư ô đã chọn", "build"]];
  }
  function render() {
    if (!S || !SQ) return;
    var G = {}, i, k;
    function put(r, c, h, cls, span, x) { G[r + "," + c] = { h: h, c: cls || "", s: span || 1, x: x || "" }; for (var q = 1; q < (span || 1); q++) G[r + "," + (c + q)] = { skip: 1 }; }
    for (i = 0; i < 40; i++) { var q = pos(i); put(q[0], q[1], sqHtml(i), "sq" + (sel === i ? " sel" : ""), 1, 'data-p="' + i + '" style="background:' + bg(i) + '"'); }
    put(1, 1, "BẢNG TỔNG HỢP SỐ DƯ", "h", 9);
    put(2, 1, "Mã", "h c"); put(2, 2, "Nhân viên", "h", 2); put(2, 4, "Số dư", "h", 2); put(2, 6, "Vị trí", "h", 2); put(2, 8, "Ghi chú", "h", 2);
    S.pl.forEach(function (p, k) {
      var cnt = 0; for (var j in S.own) if (S.own[j] === k) cnt++;
      var note = [p.out ? "Thanh lý" : p.jail ? "Tạm giữ" : "", p.g ? "phiếu " + p.g : "", p.on ? "" : "ngoại tuyến", "TS: " + cnt].filter(Boolean).join(" · ");
      var cl = k === me ? "me" : "";
      put(3 + k, 1, (S.started && S.winner < 0 && S.cur === k ? "▶" : "") + CIR[k], "c " + cl);
      put(3 + k, 2, esc(p.n), cl, 2); put(3 + k, 4, String(p.m), cl, 2); put(3 + k, 6, esc(SQ[p.p].n), cl, 2); put(3 + k, 8, esc(note), cl, 2);
    });
    var st = !S.started ? "Mã phiên: " + code + "  ·  đang chờ (" + S.pl.length + "/4)" :
      S.winner >= 0 ? "Hoàn tất – " + S.pl[S.winner].n : "Số liệu: " + S.dice[0] + " + " + S.dice[1] + " = " + (S.dice[0] + S.dice[1]) + "   ·   Lượt: " + S.pl[S.cur].n;
    put(7, 1, esc(st), "h", 9);
    var A = acts(), span = A.length ? Math.floor(9 / A.length) : 9;
    A.forEach(function (a, k2) { put(8, 1 + k2 * span, esc(a[0]), "btn" + (a[1] ? "" : " off"), span, a[1] ? 'data-a="' + a[1] + '"' : ""); });
    put(9, 1, esc(S.log.length ? S.log[S.log.length - 1] : ""), "", 9);
    put(11, 0, "NHẬT KÝ GIAO DỊCH", "h", 11);
    S.log.slice().reverse().slice(0, 8).forEach(function (l, k3) { put(12 + k3, 0, esc(l), "", 11); });
    var h = '<tr><th class="r cn">◢</th>';
    for (var c = 0; c < 14; c++) h += "<th>" + colName(c) + "</th>";
    h += "</tr>";
    for (var r = 0; r < 30; r++) {
      h += '<tr><th class="r">' + (r + 1) + "</th>";
      for (c = 0; c < 14; c++) { var g = G[r + "," + c]; if (g && g.skip) continue; h += g ? '<td class="' + g.c + '"' + (g.s > 1 ? ' colspan="' + g.s + '"' : "") + " " + g.x + ">" + g.h + "</td>" : "<td></td>"; }
      h += "</tr>";
    }
    $("mt").innerHTML = h;
    if (vis) { $("st").textContent = S.started && !(S.winner >= 0) && S.cur !== me ? "Calculating (" + (2 + S.pl.length) + " threads)…" : "Ready"; showSel(); }
  }
  function showSel() {
    if (sel < 0 || !SQ) return; var q = pos(sel), s = SQ[sel], o = S.own[sel], t = s.n;
    $("nb").textContent = colName(q[1]) + (q[0] + 1);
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
  window.MONO = { on: function () { return entered; }, show: function (v) { vis = v; if (v) render(); } };
  var hm = (location.hash || "").match(/^#m([A-Za-z0-9]{4})$/);
  if (hm) { $("mcode").value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(2); }
})();
