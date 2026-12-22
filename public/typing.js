// Sheet6: Đua gõ chữ. Giao tiếp với máy chủ qua WebSocket /wst/<MÃ> (src/typing.mjs).
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var main = $("main"), vis = false, entered = false, ws = null, pingT = null, retry = 0, tries = 0, code = "", pend = null, S = null, me = 0, startL = 0, lastPhase = "", lastSend = 0, finished = false, tmr = null, local = false, lv = 2, L = null, pname = "", lt = null;
  var LT = ["Buổi sáng trên cánh đồng, những giọt sương còn đọng lại trên lá lúa, ánh nắng đầu tiên chiếu qua làn khói mỏng của mấy mái nhà xa.", "Học một ngôn ngữ mới cũng giống như học đi xe đạp: lúc đầu ta loạng choạng và hay ngã, nhưng chỉ cần kiên trì tập mỗi ngày thì sẽ đi được thật xa.", "Chiếc thuyền nhỏ lặng lẽ trôi theo dòng sông, hai bên bờ là những hàng dừa nghiêng mình soi bóng xuống mặt nước xanh trong.", "Muốn gõ nhanh thì phải gõ đúng trước, vì mỗi lần sửa lỗi đều tốn nhiều thời gian hơn việc gõ chậm lại một chút ngay từ đầu.", "Quán cà phê đầu ngõ mở cửa từ rất sớm, mùi hạt rang thơm lan ra tận đầu phố, đánh thức những người dậy sớm đi làm.", "Cơn mưa chiều ập đến bất ngờ, trẻ con ùa ra sân nghịch nước trong khi người lớn vội vàng thu quần áo đang phơi ngoài hiên.", "Một bảng tính gọn gàng không chỉ giúp công việc chạy nhanh hơn mà còn giúp người khác hiểu được ý của chúng ta chỉ sau một cái nhìn.", "Đêm xuống, thành phố lên đèn, dòng xe vẫn chảy không ngừng trên những con đường rộng, còn trong ngõ nhỏ chỉ nghe tiếng dế kêu.", "Bí quyết của một bữa cơm ngon không nằm ở món ăn cầu kỳ mà ở chỗ cả nhà cùng ngồi lại bên nhau và kể cho nhau nghe chuyện trong ngày.", "Ngọn gió mùa thu mang theo hương hoa sữa len lỏi qua từng con phố cũ, khiến ai đi ngang cũng muốn chậm bước thêm một chút."];
  var css = document.createElement("style");
  css.textContent = "#tbox{padding:10px 12px;border-bottom:1px solid var(--line);background:var(--bg)}#ttxt{font:17px/1.7 Calibri,'Segoe UI',Arial,sans-serif;margin-bottom:8px;word-break:break-word}#ttxt .ok{color:#217346}#ttxt .bad{background:#f4b6b6;color:#000}#ttxt .cur{border-left:2px solid var(--fg)}#tin{width:100%;font:17px Calibri,'Segoe UI',Arial,sans-serif;padding:6px;border:1px solid var(--line);background:var(--bg);color:var(--fg);box-sizing:border-box}#tt td,#tt th{height:26px;text-align:center}#tt td.l{text-align:left;padding-left:6px}#tt th.r{width:40px}.tp{display:grid;gap:8px;font-size:13px}";
  document.head.appendChild(css);
  var wr = document.createElement("div"); wr.className = "wrap hidden"; wr.id = "twrap";
  wr.innerHTML = "<div id=\"tbox\"><div id=\"ttxt\"></div><input id=\"tin\" autocomplete=\"off\" autocorrect=\"off\" autocapitalize=\"off\" spellcheck=\"false\" placeholder=\"\" disabled></div><table id=\"tt\"></table>";
  var dk = document.createElement("div"); dk.className = "ov hidden"; dk.id = "tov";
  dk.innerHTML = "<div class=\"card\"><h2>Đua gõ chữ</h2><div class=\"b\" id=\"tpan\"></div></div>";
  main.appendChild(wr); main.appendChild(dk);
  var T = $("tt"), IN = $("tin");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m) { var e = $("toast"); if (!e) return; e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (local) return lmsg(o); if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }
  function err(m) { var e = $("terr"); if (e) e.textContent = m || ""; }

  function form() {
    var p = $("tpan"); p.dataset.k = "form";
    p.innerHTML = "<label>Tên hiển thị<input id=\"tnm\" maxlength=\"16\" placeholder=\"Nhập tên\"></label>" +
      "<div style=\"color:var(--hfg)\">Tối đa 6 người cùng gõ một đoạn văn. Phải gõ đúng từng ký tự (kể cả dấu). Người về đích đầu tiên được +1 thắng. Không dán được.</div>" +
      "<button class=\"go\" id=\"tcreate\" type=\"button\">Tạo phiên mới</button><div class=\"sep\">hoặc tham gia phiên có sẵn</div>" +
      "<label>Mã phiên<input id=\"tcode\" maxlength=\"4\" placeholder=\"VD: K7QA\" style=\"text-transform:uppercase\"></label>" +
      "<button class=\"go\" id=\"tjoin\" type=\"button\">Tham gia</button><div class=\"sep\">hoặc chơi với máy</div><label>Độ khó<select id=\"tlv\"><option value=\"1\">Dễ</option><option value=\"2\" selected>Vừa</option><option value=\"3\">Khó</option></select></label><button class=\"go\" id=\"tbot\" type=\"button\">🤖 Chơi với máy</button><div class=\"err\" id=\"terr\"></div>";
    try { $("tnm").value = (window.AUTH && AUTH.user()) || ""; } catch (e) {}
    $("tcreate").onclick = function () { start(true); };
    $("tjoin").onclick = function () { var c = $("tcode").value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return err("Mã phiên gồm 4 ký tự."); code = c; start(false); };
    $("tbot").onclick = function () { startLocal(+$("tlv").value); };
  }
  function panel() {
    var p = $("tpan");
    if (!entered) { if (p.dataset.k !== "form") form(); return; }
    var h = "<div class=\"tp\"><div>" + (local ? "🤖 Đua với máy" : "Mã phiên: <b>" + esc(code) + "</b>") + "</div>";
    S.P.forEach(function (q, i) { h += "<div" + (i === me ? " style=\"font-weight:700\"" : "") + ">" + (q.on ? "● " : "○ ") + esc(q.n) + (i === 0 ? " (chủ phòng)" : "") + ": " + q.w + " thắng</div>"; });
    if (S.phase !== "play") {
      if (me === 0) h += "<button class=\"go\" id=\"tstart\" type=\"button\">" + (S.phase === "over" ? "Đua ván mới" : "Bắt đầu") + "</button>";
      else h += "<div style=\"color:var(--hfg)\">Chờ chủ phòng bấm Bắt đầu…</div>";
    }
    h += (local ? "<button class=\"go\" id=\"texit\" type=\"button\">⬅ Thoát chế độ máy</button>" : "<button class=\"go\" id=\"tcopy\" type=\"button\">🔗 Sao chép link mời</button>") + "</div>";
    p.dataset.k = "game"; p.innerHTML = h;
    if ($("tstart")) $("tstart").onclick = function () { send({ t: "start" }); };
    if ($("texit")) $("texit").onclick = exitLocal;
    if ($("tcopy")) $("tcopy").onclick = function () { var l = location.href.split("#")[0] + "#t" + code; try { navigator.clipboard.writeText(l).then(function () { toast("Đã sao chép link mời"); }, function () {}); } catch (e) {} };
  }
  function prefix(v) { var t = S.text, k = 0; while (k < v.length && k < t.length && v[k] === t[k]) k++; return k; }
  function paint() {
    var el = $("ttxt");
    if (!S || !S.text) { el.textContent = S && S.phase === "lobby" ? "Chờ chủ phòng bắt đầu…" : "Nhập tên và tạo hoặc tham gia một phiên ở khung bên phải."; return; }
    var v = IN.value, k = prefix(v), t = S.text, h = "";
    h += "<span class=\"ok\">" + esc(t.slice(0, k)) + "</span>";
    if (v.length > k) h += "<span class=\"bad\">" + esc(t.slice(k, v.length)) + "</span>";
    h += "<span class=\"cur\"></span>" + esc(t.slice(Math.max(v.length, k)));
    el.innerHTML = h;
  }
  function wpm(q) { return q.t ? Math.round((S.len / 5) / (q.t / 60000)) : 0; }
  function table() {
    var h = "<tr><th class=\"r\">◢</th><th>A · Người chơi</th><th>B · Tiến độ</th><th>C · Tốc độ (từ/phút)</th><th>D · Thời gian</th><th>E · Hạng</th></tr>";
    var idx = S.P.map(function (q, i) { return i; }), fin = idx.filter(function (i) { return S.P[i].t; }).sort(function (a, b) { return S.P[a].t - S.P[b].t; });
    idx.sort(function (a, b) { var A = S.P[a], B = S.P[b]; if (A.t && B.t) return A.t - B.t; if (A.t) return -1; if (B.t) return 1; return B.p - A.p; });
    idx.forEach(function (i, r) {
      var q = S.P[i], pc = S.len ? Math.round(100 * q.p / S.len) : 0, bar = "█".repeat(Math.round(pc / 10)) + "░".repeat(10 - Math.round(pc / 10));
      h += "<tr><th class=\"r\">" + (r + 1) + "</th><td class=\"l\"" + (i === me ? " style=\"font-weight:700\"" : "") + ">" + esc(q.n) + "</td><td>" + bar + " " + pc + "%</td><td>" + (q.t ? wpm(q) : "") + "</td><td>" + (q.t ? (q.t / 1000).toFixed(1) + "s" : "") + "</td><td>" + (q.t ? fin.indexOf(i) + 1 : "") + "</td></tr>";
    });
    for (var k = S.P.length; k < 8; k++) h += "<tr><th class=\"r\">" + (k + 1) + "</th><td></td><td></td><td></td><td></td><td></td></tr>";
    T.innerHTML = h;
  }
  function render() {
    if (!S) return;
    if (S.phase === "play" && lastPhase !== "play") { startL = Date.now() + S.cd; IN.value = ""; finished = false; }
    if (S.phase === "play" && S.P[me] && S.P[me].t) finished = true;
    lastPhase = S.phase;
    panel(); table(); paint(); tick();
  }
  function tick() {
    if (!vis || !S) return;
    var now = Date.now(), st = "Ready";
    if (S.phase === "play") {
      if (now < startL) { st = "Bắt đầu sau " + Math.ceil((startL - now) / 1000) + "…"; IN.disabled = true; }
      else { st = finished ? "Đã về đích" : "Thời gian: " + ((now - startL) / 1000).toFixed(1) + "s"; if (!finished && IN.disabled) { IN.disabled = false; IN.focus(); } IN.disabled = finished; }
    } else { IN.disabled = true; if (S.phase === "over") st = "Kết thúc ván"; }
    $("st").textContent = st;
  }
  IN.addEventListener("input", function () {
    if (!S || S.phase !== "play" || finished || Date.now() < startL) return;
    var v = IN.value, k = prefix(v); paint();
    var now = Date.now();
    if (now - lastSend > 150 || v === S.text) { lastSend = now; send({ t: "progress", p: k }); }
    if (v === S.text) { finished = true; IN.disabled = true; send({ t: "done", v: v }); }
  });
  IN.addEventListener("paste", function (e) { e.preventDefault(); toast("Không dán được 😉"); });
  IN.addEventListener("drop", function (e) { e.preventDefault(); });
  function fail(m) { if (entered) toast(m); else err(m); try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; var a = $("tcreate"), b = $("tjoin"); if (a) a.disabled = false; if (b) b.disabled = false; }
  function connect(create) {
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wst/" + code + (window.AUTH ? AUTH.q() : ""));
    w.onopen = function () { retry = 0; send({ t: "join", name: pend, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(function () { if (w.readyState === 1) w.send("ping"); }, 25000); };
    w.onmessage = function (ev) {
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "you") me = m.i;
      else if (m.t === "state") { S = m.s; if (!entered) { entered = true; try { location.hash = "t" + code; } catch (e) {} } render(); }
      else if (m.t === "err") {
        if (m.code === "taken" && create && tries++ < 5) { w.onclose = null; w.close(); newCode(); connect(true); return; }
        fail(m.code === "notfound" ? "Không tìm thấy phiên " + code + "." : m.code === "full" ? "Phiên đã đủ 6 người." : m.code === "started" ? "Phiên đang đua, thử lại sau khi hết ván." : "Lỗi: " + m.code);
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
    err(""); tries = 0; pend = ($("tnm").value || "").trim() || "Người chơi";
    if (create) newCode();
    $("tcreate").disabled = $("tjoin").disabled = true; connect(create);
  }
  /* ----- Đua với máy: máy gõ với tốc độ cố định theo độ khó (chạy hoàn toàn trong trình duyệt) ----- */
  var CPS = [2.5, 4.5, 7]; // ký tự/giây: dễ ~30, vừa ~54, khó ~84 từ/phút
  function lstate() { return { phase: L.phase, cd: Math.max(0, L.startAt - Date.now()), text: L.text, len: L.text.length, P: L.P.map(function (q) { return { n: q.n, p: q.p, t: q.t, w: q.w, on: true }; }) }; }
  function lpush() { S = lstate(); render(); }
  function lend() { clearInterval(lt); lt = null; L.phase = "over"; lpush(); }
  function lfin(i) { var el = Date.now() - L.startAt; L.P[i].p = L.text.length; L.P[i].t = Math.max(1, el); if (L.P.filter(function (q) { return q.t; }).length === 1) L.P[i].w++; }
  function lmsg(o) {
    if (o.t === "start") {
      if (L.phase === "play") return;
      L.text = LT[Math.floor(Math.random() * LT.length)]; L.phase = "play"; L.startAt = Date.now() + 3500; L.P.forEach(function (q) { q.p = 0; q.t = 0; });
      clearInterval(lt); var last = Date.now(), acc = 0;
      lt = setInterval(function () {
        var now = Date.now(), dt = (now - last) / 1000; last = now;
        if (L.phase !== "play") return;
        if (now >= L.startAt && !L.P[1].t) { acc += CPS[lv - 1] * dt * (0.7 + Math.random() * 0.6); L.P[1].p = Math.min(L.text.length, Math.floor(acc)); if (L.P[1].p >= L.text.length) lfin(1); }
        if (L.P.every(function (q) { return q.t; }) || now > L.startAt + 120000) return lend();
        lpush();
      }, 200);
      lpush();
    } else if (L.phase === "play" && Date.now() >= L.startAt - 100 && !L.P[0].t) {
      if (o.t === "progress") L.P[0].p = Math.max(0, Math.min(L.text.length, o.p | 0));
      else if (o.t === "done") { if (o.v !== L.text) return; lfin(0); if (L.P.every(function (q) { return q.t; })) return lend(); }
    }
  }
  function startLocal(l) {
    pname = (($("tnm") && $("tnm").value) || "").trim() || "Bạn"; lv = l; local = true; entered = true; me = 0;
    L = { phase: "lobby", text: "", startAt: 0, P: [{ n: pname, p: 0, t: 0, w: 0 }, { n: "Máy", p: 0, t: 0, w: 0 }] }; lpush();
  }
  function exitLocal() { clearInterval(lt); lt = null; local = false; entered = false; S = null; lastPhase = ""; IN.value = ""; IN.disabled = true; $("tpan").dataset.k = ""; T.innerHTML = "<tr><th class=\"r\">◢</th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr>"; panel(); paint(); if (vis) $("st").textContent = "Ready"; }
  $("zm").addEventListener("input", function () { T.style.zoom = this.value / 100; });
  T.innerHTML = "<tr><th class=\"r\">◢</th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th></tr>";
  panel(); paint();
  window.TYPING = { show: function (v) { vis = v; wr.classList.toggle("hidden", !v); dk.classList.toggle("hidden", !v); clearInterval(tmr); if (v) { tmr = setInterval(tick, 200); if (S) render(); else $("st").textContent = "Ready"; } } };
  var hm = (location.hash || "").match(/^#t([A-Za-z0-9]{4})$/);
  if (hm) { var cd = $("tcode"); if (cd) cd.value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(6); }
})();
