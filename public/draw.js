// Sheet3: Vẽ & đoán chữ (tối đa 10 người, luật + từ khóa nằm trên máy chủ)
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var PC = ["#ffd9d9", "#d6e8ff", "#d9f2d9", "#fff1bd", "#e6dcf5", "#d6efe9", "#fbe0c2", "#f8d7ea", "#e1ecc8", "#d9dff7"];
  var PAL = ["#000000", "#7f7f7f", "#e03131", "#f76707", "#fcc419", "#37b24d", "#1098ad", "#1c7ed6", "#7048e8", "#e64980", "#8d5524"];
  var SIZES = [3, 7, 14, 26], LV = ["Dễ", "Vừa", "Khó"];
  var CW = 800, CH = 500, VW = 768, VH = 480;                         // khung vẽ: toạ độ logic / kích thước hiển thị
  var WID = [24, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 16, 36, 150, 60, 60, 64, 64, 64, 64]; // A..V
  var ROWS = 46, STAGE_W = 40 + WID.reduce(function (a, b) { return a + b; }, 0);
  var ws = null, S = null, me = -1, code = "", entered = false, retry = 0, pingT = null, pend = null, tries = 0, vis = false, off = 0, sig = "", T = null;
  var STR = [], cur = null, drawing = false, buf = [], flushT = 0, tool = { c: PAL[0], w: SIZES[1], er: false };

  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function colName(n) { var r = ""; n++; while (n > 0) { var m = (n - 1) % 26; r = String.fromCharCode(65 + m) + r; n = Math.floor((n - 1) / 26); } return r; }
  function toast(m) { var e = $("toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function derr(m) { $("derr").textContent = m || ""; }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  var live = false, waiting = false, lastGuess = 0;   // live: đã đồng bộ với máy chủ; waiting: đã ping, chờ trả lời
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }
  function nm() { return $("dnm").value.trim() || "Người dùng"; }
  function fail(m) { if (entered) toast(m); else derr(m); $("dcreate").disabled = false; $("djoin").disabled = false; try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; }
  if (window.CHAT) CHAT.bind("draw", function (x) { send({ t: "chat", text: x }); }, function () { return entered; });

  // ---------- CSS ----------
  var css = document.createElement("style");
  css.textContent = [
    "#dsizer{position:relative}",
    "#dstage{position:absolute;left:0;top:0;transform-origin:0 0}",
    "#dt{table-layout:fixed}",
    "#dt th,#dt td{width:auto;min-width:0;max-width:none}",
    "#dt td{height:20px;padding:0 4px;font:12px Calibri,'Segoe UI',Arial,sans-serif;white-space:nowrap;overflow:hidden;cursor:default;color:var(--fg)}",
    "#dt td.sp{overflow:visible}",
    "#dt td.h{font-weight:700;background:var(--head)}",
    "#dt td.pc{color:#201f1e}",
    "#dt td.nr{text-align:right}",
    "#dt td.ok{color:#1e7e34;font-weight:600}",
    "#dt td.sy{color:var(--hfg);font-style:italic}",
    "#dt td.of{color:#888}",
    "#dt td.me{font-weight:700}",
    ".dpn{position:absolute;z-index:1;box-sizing:border-box}",
    "#dbn{display:flex;align-items:center;gap:10px;background:var(--rib);border:1px solid var(--line);border-radius:6px;padding:0 12px;box-shadow:0 1px 4px #0003}",
    "#dbl{flex:none;font-weight:600;min-width:84px;color:var(--fg)}",
    "#dbm{flex:1;text-align:center;font-size:15px;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#dbr{flex:none;min-width:70px;text-align:right;font:700 18px Calibri,'Segoe UI',Arial,sans-serif;color:var(--fg)}",
    "#dbr.low{color:#d13438}",
    ".hc{display:inline-block;min-width:16px;height:24px;line-height:22px;margin:0 2px;border-bottom:2px solid var(--fg);font:700 20px Calibri,'Segoe UI',Arial,sans-serif;text-align:center;vertical-align:bottom}",
    ".hs{display:inline-block;width:16px}",
    ".hn{display:inline-block;margin-left:6px;font-size:11px;color:var(--hfg);vertical-align:bottom}",
    "#dcvw{background:#fff;border:1px solid var(--line);box-shadow:0 2px 8px #0003;overflow:hidden}",
    "#dcv{display:block;width:100%;height:100%;touch-action:none;background:#fff}",
    "#dcv.pen{cursor:crosshair}",
    ".dlay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px}",
    ".dlay.dim{background:color-mix(in srgb,var(--bg) 93%,transparent)}",
    ".dlay.hidden{display:none}",
    ".ocard{text-align:center;color:#201f1e;background:#fff;border:1px solid #bbb;border-radius:10px;padding:14px 22px;max-height:100%;overflow:auto;box-shadow:0 6px 24px #0004;min-width:300px;max-width:96%}",
    ".dim .ocard{background:var(--bg);color:var(--fg);border-color:var(--line)}",
    ".ot{font-size:17px;font-weight:700;margin-bottom:8px}",
    ".os{color:#555;margin:6px 0}.dim .os{color:var(--hfg)}",
    ".ow{font-size:34px;font-weight:700;margin:4px 0 10px}",
    ".opl{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:10px 0}",
    ".opc{padding:3px 10px;border-radius:12px;color:#201f1e;font-size:13px}",
    ".opc.off{opacity:.45}",
    ".ocf{display:flex;gap:14px;justify-content:center;align-items:center;margin:10px 0;flex-wrap:wrap}",
    ".ocf select{background:var(--bg);border:1px solid var(--line);padding:3px 4px;border-radius:3px}",
    ".dch{display:block;width:100%;margin:6px 0;padding:10px 14px;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:6px;cursor:pointer;font-size:16px;text-align:left}",
    ".dch:hover{background:var(--sel);border-color:var(--g)}",
    ".dch small{float:right;font-size:11px;color:var(--hfg);padding-top:4px}",
    ".dim .go,.ocard .go{margin-top:6px}",
    ".orow{display:flex;justify-content:space-between;gap:18px;padding:3px 10px;border-radius:5px;margin:2px 0;color:#201f1e;text-align:left}",
    "#dtb{display:flex;align-items:center;background:var(--rib);border:1px solid var(--line);border-radius:6px;padding:0 8px;box-shadow:0 1px 4px #0003}",
    "#dtools,#dgw{display:flex;align-items:center;gap:6px;flex:1;min-width:0}",
    "#dsws,#dszs{display:flex;align-items:center;gap:4px;flex:none}",
    ".dsw{width:24px;height:24px;border-radius:4px;border:1px solid #0005;cursor:pointer;flex:none}",
    ".dsw.on{outline:2px solid var(--g);outline-offset:1px}",
    ".dsp{width:1px;height:24px;background:var(--line);margin:0 4px;flex:none}",
    ".dsz{width:28px;height:28px;display:flex;align-items:center;justify-content:center;border:1px solid transparent;border-radius:4px;cursor:pointer;flex:none}",
    ".dsz i{display:block;border-radius:50%;background:var(--fg)}",
    ".dsz.on{border-color:var(--g);background:var(--sel)}",
    "#dtb button.tb{background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:4px 8px;cursor:pointer;white-space:nowrap;flex:none}",
    "#dtb button.tb.on{border-color:var(--g);background:var(--sel)}",
    "#dgi{flex:1;min-width:0;border:1px solid var(--grid);background:var(--bg);padding:6px 8px;font-size:14px}",
    "#dgi:disabled{opacity:.6}",
    "#dgm{color:#d13438;font-weight:600;white-space:nowrap}",
    "#dnote{color:var(--hfg);padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".hidden{display:none!important}"
  ].join("\n");
  document.head.appendChild(css);

  // ---------- Dựng bảng tính + các đối tượng nổi ----------
  function build() {
    var wr = $("dwrap");
    wr.innerHTML = '<div id="dsizer"><div id="dstage"><table id="dt"></table>' +
      '<div class="dpn" id="dbn"><span id="dbl"></span><span id="dbm"></span><span id="dbr"></span></div>' +
      '<div class="dpn" id="dcvw"><canvas id="dcv" width="' + CW + '" height="' + CH + '"></canvas><div class="dlay dim hidden" id="dlay"></div></div>' +
      '<div class="dpn" id="dtb"><div id="dtools" class="hidden"><span id="dsws"></span><span class="dsp"></span><span id="dszs"></span><span class="dsp"></span>' +
      '<button class="tb" id="der" type="button">🧽 Tẩy</button><button class="tb" id="dun" type="button">↩ Hoàn tác</button><button class="tb" id="dcl" type="button">🗑 Xóa hết</button></div>' +
      '<div id="dgw" class="hidden"><input id="dgi" maxlength="60" autocomplete="off" placeholder="Nhập đáp án rồi nhấn Enter…"><button class="go" id="dgb" type="button">Gửi</button><span id="dgm"></span></div>' +
      '<div id="dnote"></div></div>' +
      '</div></div>';
    T = $("dt");
    var h = "<colgroup><col style=\"width:40px\">" + WID.map(function (w) { return '<col style="width:' + w + 'px">'; }).join("") + "</colgroup><tr><th class=\"r cn\">◢</th>";
    for (var c = 0; c < WID.length; c++) h += "<th>" + colName(c) + "</th>";
    h += "</tr>";
    var row = new Array(WID.length + 1).join("<td></td>");
    for (var r = 0; r < ROWS; r++) h += '<tr><th class="r">' + (r + 1) + "</th>" + row + "</tr>";
    T.innerHTML = h; T.style.width = STAGE_W + "px";
    $("dsws").innerHTML = PAL.map(function (c) { return '<span class="dsw" data-c="' + c + '" style="background:' + c + '"></span>'; }).join("");
    $("dszs").innerHTML = SIZES.map(function (w) { var d = Math.min(w, 20); return '<span class="dsz" data-w="' + w + '"><i style="width:' + d + 'px;height:' + d + 'px"></i></span>'; }).join("");
    $("dnote").textContent = "";
    // hướng dẫn (nằm trong ô)
    var G = ["HƯỚNG DẪN", "• Mỗi lượt 1 người được chọn ngẫu nhiên để vẽ từ khóa bí mật.", "• Những người còn lại gõ đáp án vào ô dưới khung vẽ (có dấu hay không dấu đều được).", "• Đoán đúng càng sớm điểm càng cao; người đoán đúng đầu tiên được nhiều điểm nhất.", "• Từ khóa chỉ hiện khi bạn đoán đúng hoặc khi hết lượt.", "• Ai cũng chat được qua nút Comments (💬) – nhưng không được tiết lộ từ khóa."];
    G.forEach(function (t, k) { setc(31 + k, 14, t, k ? "sp" : "h sp"); });
    setc(1, 14, "", "h"); setc(1, 15, "BẢNG ĐIỂM", "h"); [16, 17].forEach(function (c) { setc(1, c, "", "h"); });
    setc(2, 14, "#", "h"); setc(2, 15, "Người chơi", "h"); setc(2, 16, "Điểm", "h nr"); setc(2, 17, "Lượt này", "h nr");
    setc(14, 14, "", "h"); setc(14, 15, "NHẬT KÝ ĐOÁN", "h"); [16, 17].forEach(function (c) { setc(14, c, "", "h"); });
  }
  function cell(r, c) { return T.rows[r + 1].cells[c + 1]; }
  function setc(r, c, txt, cls, bg) {
    var td = cell(r, c); if (td.textContent !== txt) td.textContent = txt;
    var k = cls || ""; if (td.className !== k) td.className = k;
    td.style.background = bg || "";
  }
  function place(e, x, y, w, h) { e.style.left = x + "px"; e.style.top = y + "px"; e.style.width = w + "px"; e.style.height = h + "px"; }
  function layout() {
    if (!T || !T.offsetWidth) return;
    var a = cell(1, 1), b = cell(4, 1);
    place($("dbn"), a.offsetLeft, a.offsetTop, VW, cell(3, 1).offsetTop - a.offsetTop - 2);
    place($("dcvw"), b.offsetLeft, b.offsetTop, VW, VH);
    place($("dtb"), b.offsetLeft, b.offsetTop + VH + 6, VW, 44);
  }
  function fit() {
    if (!vis || !T) return;
    var wr = $("dwrap"); if (wr.clientWidth < 50) return; layout();
    var tb = $("dtb"), needH = tb.offsetTop + tb.offsetHeight + 8;     // đủ để thấy toàn bộ khung vẽ + ô nhập
    var f = Math.min(1, (wr.clientWidth - 4) / STAGE_W, (wr.clientHeight - 2) / needH); if (!(f > 0.3)) f = 0.3;
    var z = ($("zm").value / 100) * f;
    $("dstage").style.transform = "scale(" + z + ")";
    $("dsizer").style.width = Math.ceil(STAGE_W * z) + "px"; $("dsizer").style.height = Math.ceil(T.offsetHeight * z) + "px";
  }

  // ---------- Khung vẽ ----------
  var cv, cx;
  function clearCv() { cx.fillStyle = "#fff"; cx.fillRect(0, 0, CW, CH); }
  function setSt(st) { cx.strokeStyle = st.c; cx.fillStyle = st.c; cx.lineWidth = st.w; cx.lineCap = "round"; cx.lineJoin = "round"; }
  function drawStroke(st) {
    var p = st.p; if (!p.length) return; setSt(st);
    if (p.length < 4) { cx.beginPath(); cx.arc(p[0], p[1], st.w / 2, 0, 6.2832); cx.fill(); return; }
    cx.beginPath(); cx.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) cx.lineTo(p[i], p[i + 1]); cx.stroke();
  }
  function ext(st, n0) { // vẽ tiếp phần điểm mới thêm vào cuối nét
    var p = st.p; setSt(st); cx.beginPath(); cx.moveTo(p[n0 - 2], p[n0 - 1]);
    for (var i = n0; i < p.length; i += 2) cx.lineTo(p[i], p[i + 1]); cx.stroke();
  }
  function redraw() { clearCv(); STR.forEach(drawStroke); }
  function canDraw() { return !!(live && ws && ws.readyState === 1 && S && S.ph === "draw" && me === S.dr); }
  function stopDraw() { drawing = false; cur = null; buf = []; clearTimeout(flushT); flushT = 0; }
  function pt(e) {
    var r = cv.getBoundingClientRect();
    return [Math.max(0, Math.min(CW, Math.round((e.clientX - r.left) / r.width * CW))), Math.max(0, Math.min(CH, Math.round((e.clientY - r.top) / r.height * CH)))];
  }
  function flush() {
    clearTimeout(flushT); flushT = 0;
    while (buf.length) send({ t: "dp", p: buf.splice(0, 80) });   // mỗi gói tối đa 40 điểm
  }
  function bindCanvas() {
    cv = $("dcv"); cx = cv.getContext("2d"); clearCv();
    cv.addEventListener("pointerdown", function (e) {
      if (drawing || !canDraw() || (e.button && e.button !== 0)) return;
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      var q = pt(e);
      cur = { c: tool.er ? "#ffffff" : tool.c, w: tool.er ? tool.w * 2 : tool.w, p: [q[0], q[1]] };
      STR.push(cur); drawStroke(cur); buf = []; drawing = true; pid = e.pointerId;
      send({ t: "ds", c: cur.c, w: cur.w, x: q[0], y: q[1] });
    });
    cv.addEventListener("pointermove", function (e) {
      if (!drawing || !cur || e.pointerId !== pid) return;
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e];
      for (var k = 0; k < evs.length; k++) {
        var q = pt(evs[k]), L = cur.p.length;
        if (Math.abs(q[0] - cur.p[L - 2]) + Math.abs(q[1] - cur.p[L - 1]) < 3) continue;
        cur.p.push(q[0], q[1]); ext(cur, L); buf.push(q[0], q[1]);
      }
      if (buf.length >= 80) flush(); else if (!flushT) flushT = setTimeout(flush, 50);
    });
    var pid = null;
    function up(e) { if (!drawing || e.pointerId !== pid) return; drawing = false; flush(); send({ t: "de" }); cur = null; }
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("lostpointercapture", up);
  }
  function undo() { if (!canDraw() || drawing || !STR.length) return; STR.pop(); redraw(); send({ t: "du" }); }
  function clearAll() { if (!canDraw() || drawing) return; STR = []; clearCv(); send({ t: "dc" }); }
  function toolUI() {
    [].forEach.call(document.querySelectorAll("#dsws .dsw"), function (e) { e.classList.toggle("on", !tool.er && e.dataset.c === tool.c); });
    [].forEach.call(document.querySelectorAll("#dszs .dsz"), function (e) { e.classList.toggle("on", +e.dataset.w === tool.w); });
    $("der").classList.toggle("on", tool.er);
  }

  // ---------- Kết nối ----------
  function connect(create) {
    live = false; waiting = false; clearInterval(pingT);
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsd/" + code + (window.AUTH ? AUTH.q() : ""));
    w.onopen = function () { retry = 0; send({ t: "join", name: pend.name, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(beat, 10000); };
    w.onmessage = function (ev) {
      if (w !== ws) return; waiting = false;
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      switch (m.t) {
        case "chat": if (window.CHAT) CHAT.recv("draw", m.m); return;
        case "chat-history": if (window.CHAT) CHAT.hist("draw", m.m); return;
        case "you": me = m.i; return;
        case "dsync": stopDraw(); STR = m.d || []; redraw(); return;
        case "d": return onDraw(m);
        case "near": $("dgm").textContent = "Gần đúng rồi!"; clearTimeout(near.t); near.t = setTimeout(function () { $("dgm").textContent = ""; }, 2200); return;
        case "state":
          S = m.s; off = S.now - Date.now(); live = true; if (S.me !== undefined) me = S.me;   // chỉ số ghế đổi sau khi kick
          if (!entered) { entered = true; $("dov").classList.add("hidden"); window.dispatchEvent(new Event("resize")); try { location.hash = "d" + code; } catch (e) {} if (window.CHAT) { CHAT.refresh(); if (innerWidth >= 1000) CHAT.open(); } }
          render(); return;
        case "err":
          if (m.code === "leak") return toast("Không được tiết lộ từ khóa trong chat!");
          if (m.code === "full_canvas") return toast("Bức vẽ đã quá nhiều nét — hãy Hoàn tác hoặc Xóa hết");
          if (m.code === "need2") return toast("Cần ít nhất 2 người để bắt đầu");
          if (m.code === "taken" && create && tries++ < 5) { w.onclose = null; w.close(); newCode(); connect(true); return; }
          fail(m.code === "notfound" ? "Không tìm thấy phiên " + code + "." : m.code === "full" ? "Phiên đã đủ 10 người." : "Lỗi: " + m.code);
      }
    };
    w.onclose = function (ev) {
      if (w !== ws) return; clearInterval(pingT); live = false; stopDraw();
      if (ev && ev.reason === "replaced") { toast("Phiên này đã được mở ở nơi khác"); return; }   // tránh 2 tab đá nhau liên tục
      if (!entered) { fail("Không kết nối được máy chủ."); return; }
      if (vis) $("st").textContent = "Reconnecting…";
      setTimeout(function () { if (ws === w) connect(false); }, Math.min(5000, 1000 * (++retry)));
    };
  }
  function near() {}
  // Mạng chập chờn: kết nối "chết ngầm" vẫn báo đang mở. Ping không được trả lời thì nối lại ngay.
  function reconnect() {
    var w = ws; if (!w || !entered) return;
    w.onopen = w.onmessage = w.onclose = null; try { w.close(); } catch (e) {}
    live = false; stopDraw(); toast("Mất kết nối, đang nối lại…"); connect(false);
  }
  function beat() {
    if (!ws || ws.readyState !== 1) return;
    if (waiting) return reconnect();
    waiting = true; ws.send("ping");
  }
  document.addEventListener("visibilitychange", function () {   // mở lại máy / quay lại tab: kiểm tra ngay
    if (document.hidden || !entered || !ws || ws.readyState !== 1) return;
    var w = ws; waiting = true; w.send("ping");
    setTimeout(function () { if (ws === w && waiting) reconnect(); }, 4000);
  });
  function onDraw(m) {
    if (m.k === "s") { var st = { c: m.c, w: m.w, p: [m.x, m.y] }; STR.push(st); drawStroke(st); }
    else if (m.k === "p") { var l = STR[STR.length - 1]; if (!l) return; var n0 = l.p.length; for (var i = 0; i < m.p.length; i++) l.p.push(m.p[i]); if (n0 >= 2) ext(l, n0); }
    else if (m.k === "u") { STR.pop(); redraw(); }
    else if (m.k === "c") { STR = []; clearCv(); }
  }
  $("dcreate").onclick = function () { derr(""); tries = 0; newCode(); pend = { name: nm() }; $("dcreate").disabled = true; connect(true); };
  $("djoin").onclick = function () {
    derr(""); code = $("dcode").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) { derr("Mã phiên gồm 4 ký tự."); return; }
    pend = { name: nm() }; $("djoin").disabled = true; connect(false);
  };

  // ---------- Hiển thị ----------
  function hintHtml(h) {
    var o = "", n = 0;
    Array.from(h).forEach(function (c) {
      if (c === " ") o += '<span class="hs"></span>';
      else { o += '<span class="hc">' + (c === "_" ? "" : esc(c)) + "</span>"; n++; }
    });
    return o + '<span class="hn">' + n + "</span>";
  }
  function remain() { return S ? Math.max(0, Math.ceil((S.end - (Date.now() + off)) / 1000)) : 0; }
  function copyLink() {
    var l = location.href.split("#")[0] + "#d" + code; $("fx").textContent = l;
    try { navigator.clipboard.writeText(l).then(function () { toast("Đã sao chép liên kết mời"); }, function () {}); } catch (e) {}
  }
  function ovHtml() {
    var P = S.pl, ph = S.ph, isHost = me === S.host, i, h = "";
    var chips = P.map(function (p, k) { return '<span class="opc' + (p.on ? "" : " off") + '" style="background:' + PC[k % 10] + '">' + (k === S.host ? "👑 " : "") + esc(p.n) + (k === me ? " (bạn)" : "") + "</span>"; }).join("");
    if (ph === "lobby") {
      var onN = P.filter(function (p) { return p.on; }).length;
      h = '<div class="ot">Phòng chờ</div><div class="os">Mã phòng <b>' + code + '</b> · <button class="tb" data-a="copy" type="button" style="border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:4px;padding:2px 8px;cursor:pointer">Sao chép liên kết mời</button></div>' +
        '<div class="opl">' + chips + '</div><div class="os">' + P.length + "/10 người</div>";
      if (isHost) {
        h += '<div class="ocf"><label>Số vòng: <select id="dR">' + [1, 2, 3, 4, 5, 6].map(function (v) { return '<option' + (v === S.R ? " selected" : "") + ">" + v + "</option>"; }).join("") + '</select></label>' +
          '<label>Thời gian vẽ: <select id="dT">' + [30, 45, 60, 80, 100, 120, 150].map(function (v) { return '<option value="' + v + '"' + (v === S.T ? " selected" : "") + ">" + v + " giây</option>"; }).join("") + "</select></label></div>" +
          '<button class="go" data-a="start" type="button"' + (onN < 2 ? " disabled" : "") + ">Bắt đầu</button>" + (onN < 2 ? '<div class="os">Cần ít nhất 2 người đang trực tuyến.</div>' : "");
      } else h += '<div class="os">' + S.R + " vòng · " + S.T + " giây mỗi lượt</div><div class=\"os\">Đang chờ chủ phòng bấm Bắt đầu…</div>";
    } else if (ph === "pick") {
      if (me === S.dr) {
        h = '<div class="ot">Chọn từ khóa để vẽ <span id="dpt"></span></div>' + (S.ch || []).map(function (c, k) { return '<button class="dch" data-a="pick" data-i="' + k + '" type="button">' + esc(c.w) + "<small>" + LV[c.d] + "</small></button>"; }).join("");
      } else h = '<div class="ot">' + esc(P[S.dr].n) + ' đang chọn từ khóa…</div><div class="os">Chuẩn bị đoán nhé!</div>';
    } else if (ph === "turnend") {
      var rows = P.map(function (p, k) { return [p, k]; }).filter(function (x) { return x[0].gain > 0 || x[1] === S.dr; });
      rows.sort(function (a, b) { return b[0].gain - a[0].gain; });
      h = '<div class="os">' + esc(S.rs || "") + '</div><div class="os">Từ khóa là</div><div class="ow">' + esc(S.word) + "</div>" +
        (rows.length ? rows.map(function (x) { return '<div class="orow" style="background:' + PC[x[1] % 10] + '"><span>' + (x[1] === S.dr ? "✏️ " : "") + esc(x[0].n) + "</span><b>+" + x[0].gain + "</b></div>"; }).join("") : '<div class="os">Không ai đoán đúng 😅</div>') +
        '<div class="os" id="dnx"></div>';
    } else if (ph === "over") {
      var rk = P.map(function (p, k) { return [p, k]; }).sort(function (a, b) { return b[0].sc - a[0].sc; });
      h = '<div class="ot">🏆 Kết thúc trò chơi</div>' + rk.map(function (x, k) { return '<div class="orow" style="background:' + PC[x[1] % 10] + '"><span>' + (["🥇", "🥈", "🥉"][k] || (k + 1) + ".") + " " + esc(x[0].n) + (x[1] === me ? " (bạn)" : "") + "</span><b>" + x[0].sc + "</b></div>"; }).join("") +
        (isHost ? '<button class="go" data-a="lobby" type="button" style="margin-top:12px">Chơi lại</button>' : '<div class="os">Chờ chủ phòng chơi lại…</div>');
    }
    return '<div class="ocard">' + h + "</div>";
  }
  function render() {
    if (!S || !T) return;
    var P = S.pl, ph = S.ph, isDr = me === S.dr, mp = P[me] || {}, g = !!mp.g, i;
    // banner
    $("dbl").textContent = ph === "lobby" ? "Phòng chờ" : ph === "over" ? "Kết thúc" : "Vòng " + S.rd + "/" + S.R;
    var mid = "";
    if (ph === "lobby") mid = "Mã phòng: <b>" + code + "</b> · " + P.length + "/10 người";
    else if (ph === "pick") mid = esc(P[S.dr].n) + " đang chọn từ khóa…";
    else if (ph === "draw") mid = (isDr || g) ? "Từ khóa: <b>" + esc(S.word) + "</b>" + (isDr ? " — hãy vẽ!" : " ✔") : hintHtml(S.hint);
    else if (ph === "turnend") mid = "Từ khóa là: <b>" + esc(S.word) + "</b>";
    else mid = "Trò chơi đã kết thúc";
    if ($("dbm").innerHTML !== mid) $("dbm").innerHTML = mid;
    // bảng điểm (nằm trong ô)
    var rk = P.map(function (p, k) { return k; }).sort(function (a, b) { return P[b].sc - P[a].sc || a - b; });
    for (i = 0; i < 10; i++) {
      var r = 3 + i, k = rk[i];
      if (k === undefined) { setc(r, 14, ""); setc(r, 15, ""); setc(r, 16, ""); setc(r, 17, ""); continue; }
      var p = P[k], bg = PC[k % 10], mk = (k === S.dr && (ph === "draw" || ph === "pick") ? "✏️ " : "") + (p.g && ph === "draw" ? "✔ " : "");
      setc(r, 14, String(i + 1), "pc", bg);
      setc(r, 15, mk + p.n + (k === me ? " (bạn)" : "") + (p.on ? "" : " (offline)"), "pc" + (k === me ? " me" : "") + (p.on ? "" : " of"), bg);
      setc(r, 16, String(p.sc), "pc nr", bg);
      setc(r, 17, (ph === "draw" || ph === "turnend") && p.gain > 0 ? "+" + p.gain : "", "pc nr ok", bg);
    }
    // nhật ký đoán (mới nhất ở trên)
    var lg = S.log.slice(-15).reverse();
    for (i = 0; i < 15; i++) {
      var e = lg[i], t = "", c = "sp";
      if (e) {
        if (e.k === "g") t = e.n + ": " + e.t; else if (e.k === "ok") { t = "✔ " + e.n + " đã đoán đúng! +" + e.p; c = "sp ok"; } else { t = e.t; c = "sp sy"; }
        if (t.length > 70) t = t.slice(0, 69) + "…";
      }
      setc(15 + i, 14, t, c);
    }
    // thanh công cụ / ô nhập đáp án
    var tools = ph === "draw" && isDr, guess = ph === "draw" && !isDr && me >= 0;
    $("dtools").classList.toggle("hidden", !tools);
    $("dgw").classList.toggle("hidden", !guess);
    $("dnote").classList.toggle("hidden", tools || guess);
    $("dgi").disabled = $("dgb").disabled = g;
    $("dgi").placeholder = g ? "Bạn đã đoán đúng rồi 🎉 — chờ mọi người" : "Nhập đáp án rồi nhấn Enter…";
    $("dnote").textContent = ph === "lobby" ? "Chờ bắt đầu…" : ph === "pick" ? "Người vẽ đang chọn từ khóa" : ph === "turnend" ? "Hết lượt" : ph === "over" ? "Trò chơi đã kết thúc" : "";
    $("dcv").className = tools ? "pen" : "";
    if (!tools && drawing) stopDraw();
    // lớp phủ trên khung vẽ
    var sg = [ph, S.tn, me === S.host, S.R, S.T, S.rs, P.map(function (p) { return p.n + (p.on ? 1 : 0) + p.gain + ":" + p.sc; }).join("|"), ph === "pick" && me === S.dr ? S.ch.map(function (c) { return c.w; }).join() : ""].join("~");
    var lay = $("dlay");
    if (ph === "draw") { lay.classList.add("hidden"); sig = ""; }
    else if (sg !== sig) {
      sig = sg; lay.innerHTML = ovHtml(); lay.classList.remove("hidden");
      lay.classList.toggle("dim", ph !== "turnend" && !(ph === "pick" && me !== S.dr));
    }
    $("nb").textContent = "B5";
    $("fx").textContent = ph === "draw" && isDr ? "Từ khóa: " + S.word : "Phiên " + code;
    if (vis) { $("st").textContent = ph === "draw" && !isDr ? "Calculating (" + (2 + P.length) + " threads)…" : "Ready"; tick(); fit(); }
  }
  function tick() {
    if (!S || !vis) return;
    var rem = remain(), b = $("dbr");
    if (S.ph === "draw") { b.textContent = "⏱ " + rem; b.classList.toggle("low", rem <= 10); }
    else { b.textContent = ""; b.classList.remove("low"); }
    var e = $("dpt"); if (e) e.textContent = "(" + rem + "s)";
    e = $("dnx"); if (e) e.textContent = "Lượt tiếp theo sau " + rem + " giây…";
  }
  setInterval(tick, 250);

  // ---------- Sự kiện ----------
  function guessSend() {
    var v = $("dgi").value.trim(); if (!v || !S || S.ph !== "draw" || me === S.dr) return;
    if (!live || !ws || ws.readyState !== 1) return toast("Đang nối lại, hãy gửi lại sau giây lát");
    if (Date.now() - lastGuess < 300) return;   // máy chủ bỏ qua đáp án gửi quá nhanh: giữ lại chữ trong ô
    lastGuess = Date.now(); send({ t: "guess", text: v }); $("dgi").value = "";
  }
  function init() {
    build(); bindCanvas(); toolUI();
    $("dsws").addEventListener("click", function (e) { var s = e.target.closest(".dsw"); if (!s) return; tool.c = s.dataset.c; tool.er = false; toolUI(); });
    $("dszs").addEventListener("click", function (e) { var s = e.target.closest(".dsz"); if (!s) return; tool.w = +s.dataset.w; toolUI(); });
    $("der").onclick = function () { tool.er = !tool.er; toolUI(); };
    $("dun").onclick = undo; $("dcl").onclick = clearAll;
    $("dgb").onclick = guessSend;
    $("dgi").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); guessSend(); }
      else if (e.key === "Escape") { e.preventDefault(); if (window.__boss) window.__boss(); }
    });
    $("dlay").addEventListener("click", function (e) {
      var b = e.target.closest("[data-a]"); if (!b || b.disabled) return; var a = b.dataset.a;
      if (a === "start") send({ t: "start" }); else if (a === "lobby") send({ t: "lobby" }); else if (a === "copy") copyLink();
      else if (a === "pick") send({ t: "pick", i: +b.dataset.i });
    });
    $("dlay").addEventListener("change", function (e) { if (e.target.id === "dR" || e.target.id === "dT") send({ t: "cfg", R: +$("dR").value, T: +$("dT").value }); });
    document.addEventListener("keydown", function (e) {
      if (!vis || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || (e.target.closest && e.target.closest("input,textarea,select"))) return;
      e.preventDefault(); undo();
    });
    $("zm").addEventListener("input", fit); window.addEventListener("resize", fit);
  }
  init();
  window.DRAW = { on: function () { return entered; }, show: function (v) { vis = v; if (v) { fit(); if (S) render(); else $("st").textContent = "Ready"; } } };
  var hm = (location.hash || "").match(/^#d([A-Za-z0-9]{4})$/);
  if (hm) { $("dcode").value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(2); }
})();
