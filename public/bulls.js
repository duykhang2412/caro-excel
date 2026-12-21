// Sheet5: Bulls and Cows 2 người. Giao tiếp với máy chủ qua WebSocket /wsb/<MÃ> (src/bulls.mjs).
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var main = $("main"), vis = false, entered = false, ws = null, pingT = null, retry = 0, tries = 0, code = "", pend = null, S = null, me = "X", ctlKey = "", local = false, lv = 2, L = null, pname = "", lt = null;
  var css = document.createElement("style");
  css.textContent = "#bt td,#bt th{height:26px;text-align:center}#bt td.me{background:var(--sel)}#bt td.win{background:var(--win);font-weight:700}#bt th.r{width:40px}.bp{display:grid;gap:8px;font-size:13px}.bp input.n{letter-spacing:6px;font-size:18px;text-align:center}";
  document.head.appendChild(css);
  var wr = document.createElement("div"); wr.className = "wrap hidden"; wr.id = "bwrap"; wr.innerHTML = "<table id=\"bt\"></table>";
  var dk = document.createElement("div"); dk.className = "ov hidden"; dk.id = "bov";
  dk.innerHTML = "<div class=\"card\"><h2>Đoán số (Bulls and Cows)</h2><div class=\"b\" id=\"bpan\"></div></div>";
  main.appendChild(wr); main.appendChild(dk);
  var T = $("bt");
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function toast(m) { var e = $("toast"); if (!e) return; e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 1800); }
  function tok() { try { var k = sessionStorage.getItem("ss:tok"); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("ss:tok", k); } return k; } catch (e) { return tok.m || (tok.m = Math.random().toString(36).slice(2) + Date.now().toString(36)); } }
  function send(o) { if (local) return lmsg(o); if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
  function newCode() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; code = ""; for (var i = 0; i < 4; i++) code += a[Math.floor(Math.random() * a.length)]; }
  function okNum(n) { return /^\d{4}$/.test(n) && new Set(n.split("")).size === 4; }
  function err(m) { var e = $("berr"); if (e) e.textContent = m || ""; }

  function form() {
    var p = $("bpan"); p.dataset.k = "form";
    p.innerHTML = "<label>Tên hiển thị<input id=\"bnm\" maxlength=\"16\" placeholder=\"Nhập tên\"></label>" +
      "<div style=\"color:var(--hfg)\">Mỗi người giấu 1 số gồm 4 chữ số khác nhau. Lần lượt đoán số của đối thủ: <b>đúng chỗ</b> = đúng chữ số đúng vị trí, <b>sai chỗ</b> = có chữ số nhưng sai vị trí. Ai đoán trúng cả 4 trước thì thắng.</div>" +
      "<button class=\"go\" id=\"bcreate\" type=\"button\">Tạo phiên mới</button><div class=\"sep\">hoặc tham gia phiên có sẵn</div>" +
      "<label>Mã phiên<input id=\"bcode\" maxlength=\"4\" placeholder=\"VD: K7QA\" style=\"text-transform:uppercase\"></label>" +
      "<button class=\"go\" id=\"bjoin\" type=\"button\">Tham gia</button><div class=\"sep\">hoặc chơi với máy</div><label>Độ khó<select id=\"blv\"><option value=\"1\">Dễ</option><option value=\"2\" selected>Vừa</option><option value=\"3\">Khó</option></select></label><button class=\"go\" id=\"bbot\" type=\"button\">🤖 Chơi với máy</button><div class=\"err\" id=\"berr\"></div>";
    try { $("bnm").value = (window.AUTH && AUTH.user()) || ""; } catch (e) {}
    $("bcreate").onclick = function () { start(true); };
    $("bjoin").onclick = function () { var c = $("bcode").value.trim().toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) return err("Mã phiên gồm 4 ký tự."); code = c; start(false); };
    $("bbot").onclick = function () { startLocal(+$("blv").value); };
  }
  function panel() {
    var p = $("bpan");
    if (!entered) { if (p.dataset.k !== "form") form(); return; }
    if (p.dataset.k !== "game") {
      p.dataset.k = "game"; ctlKey = "";
      p.innerHTML = "<div class=\"bp\"><div id=\"binfo\"></div><div id=\"bctl\"></div>" + (local ? "<button class=\"go\" id=\"bexit\" type=\"button\">⬅ Thoát chế độ máy</button>" : "<button class=\"go\" id=\"bcopy\" type=\"button\">🔗 Sao chép link mời</button>") + "</div>";
      if ($("bexit")) $("bexit").onclick = exitLocal;
      if ($("bcopy")) $("bcopy").onclick = function () { var l = location.href.split("#")[0] + "#b" + code; try { navigator.clipboard.writeText(l).then(function () { toast("Đã sao chép link mời"); }, function () {}); } catch (e) {} };
    }
    var op = me === "X" ? "O" : "X", h = (local ? "🤖 Chơi với máy" : "Mã phiên: <b>" + esc(code) + "</b>") + "<br>";
    ["X", "O"].forEach(function (k) { h += (S.on[k] ? "● " : "○ ") + esc(S.names[k] || "…") + (k === me ? " (bạn)" : "") + ": " + S.w[k] + " thắng<br>"; });
    $("binfo").innerHTML = h;
    var key = S.phase + "|" + S.turn + "|" + S.set[me] + "|" + S.winner, c = $("bctl");
    if (key === ctlKey) return;
    ctlKey = key;
    if (S.phase === "wait") c.innerHTML = "<div>Đang chờ đối thủ… hãy gửi mã phiên hoặc link mời.</div>";
    else if (S.phase === "setup") {
      c.innerHTML = S.set[me] ? "<div>Đã đặt số bí mật <b>" + esc(S.mine) + "</b>. Đang chờ đối thủ…</div>"
        : "<label>Số bí mật của bạn (4 chữ số khác nhau)<input class=\"n\" id=\"bin\" maxlength=\"4\" inputmode=\"numeric\" autocomplete=\"off\"></label><button class=\"go\" id=\"bok\" type=\"button\">Xác nhận số bí mật</button>";
      if (!S.set[me]) bindIn("bin", "bok", function (v) { send({ t: "secret", n: v }); });
    } else if (S.phase === "play") {
      c.innerHTML = "<div>Số bí mật của bạn: <b>" + esc(S.mine) + "</b></div>" + (S.turn === me
        ? "<label>Đến lượt bạn – đoán số của đối thủ<input class=\"n\" id=\"bin\" maxlength=\"4\" inputmode=\"numeric\" autocomplete=\"off\"></label><button class=\"go\" id=\"bok\" type=\"button\">Đoán</button>"
        : "<div>Đến lượt đối thủ…</div>");
      if (S.turn === me) { bindIn("bin", "bok", function (v) { send({ t: "guess", n: v }); }); try { $("bin").focus(); } catch (e) {} }
    } else {
      c.innerHTML = "<div><b>" + (S.winner === me ? "Bạn thắng!" : esc(S.names[S.winner] || "Đối thủ") + " thắng.") + "</b></div><div>Số của đối thủ: <b>" + esc(S.opp) + "</b></div><button class=\"go\" id=\"bagain\" type=\"button\">Chơi ván mới</button>";
      $("bagain").onclick = function () { send({ t: "again" }); };
    }
  }
  function bindIn(iid, bid, fn) {
    var i = $(iid), b = $(bid);
    i.oninput = function () { i.value = i.value.replace(/\D/g, "").slice(0, 4); };
    function go() { if (!okNum(i.value)) return toast("Cần đúng 4 chữ số khác nhau"); fn(i.value); i.value = ""; }
    b.onclick = go; i.onkeydown = function (e) { if (e.key === "Enter") go(); };
  }
  function render() {
    if (!S) return;
    var h = "<tr><th class=\"r\">◢</th><th>A · Người chơi</th><th>B · Số đoán</th><th>C · Đúng chỗ</th><th>D · Sai chỗ</th></tr>";
    S.g.forEach(function (x, i) {
      h += "<tr><th class=\"r\">" + (i + 1) + "</th><td class=\"" + (x.p === me ? "me" : "") + "\">" + esc(S.names[x.p]) + "</td><td class=\"" + (x.b === 4 ? "win" : "") + "\">" + x.n + "</td><td>" + x.b + "</td><td>" + x.c + "</td></tr>";
    });
    for (var k = S.g.length; k < 20; k++) h += "<tr><th class=\"r\">" + (k + 1) + "</th><td></td><td></td><td></td><td></td></tr>";
    T.innerHTML = h;
    panel();
    if (vis) $("st").textContent = S.phase === "play" ? (S.turn === me ? "Đến lượt bạn" : "Đang chờ đối thủ") : S.phase === "over" ? "Hết ván" : "Ready";
  }
  function fail(m) { if (entered) toast(m); else err(m); try { ws.onclose = null; ws.close(); } catch (e) {} ws = null; var a = $("bcreate"), b = $("bjoin"); if (a) a.disabled = false; if (b) b.disabled = false; }
  function connect(create) {
    var w = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wsb/" + code + (window.AUTH ? AUTH.q() : ""));
    w.onopen = function () { retry = 0; send({ t: "join", name: pend, create: create, token: tok() }); clearInterval(pingT); pingT = setInterval(function () { if (w.readyState === 1) w.send("ping"); }, 25000); };
    w.onmessage = function (ev) {
      if (ev.data === "pong") return; var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "you") me = m.side;
      else if (m.t === "state") { S = m.s; if (!entered) { entered = true; try { location.hash = "b" + code; } catch (e) {} } render(); }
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
    err(""); tries = 0; pend = ($("bnm").value || "").trim() || "Người chơi";
    if (create) newCode();
    $("bcreate").disabled = $("bjoin").disabled = true; connect(create);
  }
  /* ----- Chơi với máy (chạy hoàn toàn trong trình duyệt) ----- */
  var other = function (x) { return x === "X" ? "O" : "X"; };
  function lstate() { return { names: { X: pname, O: "Máy" }, phase: !L.sec.X ? "setup" : L.winner ? "over" : "play", turn: L.turn, g: L.g, winner: L.winner, w: L.w, me: "X", mine: L.sec.X, set: { X: !!L.sec.X, O: true }, opp: L.winner ? L.sec.O : "", on: { X: true, O: true } }; }
  function lpush() { S = lstate(); render(); }
  function lbot() {
    if (!local || L.winner || L.turn !== "O") return;
    lt = setTimeout(function () {
      if (!local) return;
      var hist = L.g.filter(function (x) { return x.p === "O"; }), n = BOTS.bullsGuess(hist, lv), f = BOTS.bullsFb(L.sec.X, n);
      L.g.push({ p: "O", n: n, b: f.b, c: f.c });
      if (f.b === 4) { L.winner = "O"; L.w.O++; } else L.turn = "X";
      lpush();
    }, 700);
  }
  function lmsg(o) {
    if (o.t === "secret") { if (L.sec.X || !okNum(o.n)) return; L.sec.X = o.n; L.turn = L.first; lpush(); lbot(); }
    else if (o.t === "guess") {
      if (L.winner || L.turn !== "X" || !L.sec.X || !okNum(o.n)) return;
      var f = BOTS.bullsFb(L.sec.O, o.n); L.g.push({ p: "X", n: o.n, b: f.b, c: f.c });
      if (f.b === 4) { L.winner = "X"; L.w.X++; } else L.turn = "O";
      lpush(); lbot();
    } else if (o.t === "again") { if (!L.winner) return; L.first = other(L.first); L.sec = { X: "", O: BOTS.bullsRand() }; L.g = []; L.winner = ""; L.turn = ""; lpush(); }
  }
  function startLocal(l) {
    pname = (($("bnm") && $("bnm").value) || "").trim() || "Bạn"; lv = l; local = true; entered = true; me = "X";
    L = { sec: { X: "", O: BOTS.bullsRand() }, g: [], turn: "", winner: "", w: { X: 0, O: 0 }, first: "X" }; ctlKey = ""; lpush();
  }
  function exitLocal() { clearTimeout(lt); local = false; entered = false; S = null; ctlKey = ""; $("bpan").dataset.k = ""; render0(); }
  function render0() { T.innerHTML = "<tr><th class=\"r\">◢</th><th>A</th><th>B</th><th>C</th><th>D</th></tr>"; panel(); if (vis) $("st").textContent = "Ready"; }
  $("zm").addEventListener("input", function () { T.style.zoom = this.value / 100; });
  T.innerHTML = "<tr><th class=\"r\">◢</th><th>A</th><th>B</th><th>C</th><th>D</th></tr>";
  panel();
  window.BULLS = { show: function (v) { vis = v; wr.classList.toggle("hidden", !v); dk.classList.toggle("hidden", !v); if (v) { if (S) render(); else $("st").textContent = "Ready"; } } };
  var hm = (location.hash || "").match(/^#b([A-Za-z0-9]{4})$/);
  if (hm) { var cd = $("bcode"); if (cd) cd.value = hm[1].toUpperCase(); if (window.__sheet) window.__sheet(5); }
})();
