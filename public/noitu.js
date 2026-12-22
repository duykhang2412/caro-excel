// Sheet11: Nối chữ
(function () {
  var $ = function (i) { return document.getElementById(i); }, E = SS.esc, c = null, code = "", inRoom = false, S = null, me = 0, end = 0;
  var w = document.createElement("div"); w.className = "wrap hidden"; w.id = "nwrap"; $("main").appendChild(w);
  w.innerHTML = '<div style="max-width:860px;margin:auto;padding:16px;font-size:14px;display:grid;gap:10px"><h2 style="margin:0">Nối chữ</h2>' +
    '<div id="nlobby" style="display:flex;gap:8px;flex-wrap:wrap"><button class="go" id="nnew">Tạo phòng</button><input id="ncode" maxlength="4" placeholder="Mã phòng"><button class="go" id="njoin">Vào phòng</button></div>' +
    '<div id="ngame" class="hidden" style="display:flex;flex-wrap:wrap-reverse;gap:12px;align-items:flex-start"><div style="flex:2 1 300px;max-height:60vh;overflow:auto" id="nhbox"><table id="ntb" style="width:100%;border-collapse:collapse"><thead><tr><th>#</th><th>Người chơi</th><th>Từ đã nhập</th><th>+</th></tr></thead><tbody id="nhist"></tbody></table></div><div style="flex:3 1 320px"><p>Mã phòng: <b id="nrc"></b></p><div id="nctl" style="display:flex;gap:8px;flex-wrap:wrap"><select id="nlv"><option value="1">Máy dễ</option><option value="2" selected>Máy vừa</option><option value="3">Máy khó</option></select><select id="nsec" aria-label="Thời gian mỗi lượt"><option value="10">10 giây</option><option value="20" selected>20 giây</option><option value="30">30 giây</option><option value="60">60 giây</option></select><button class="go" id="nbot">Thêm máy</button><button class="go" id="nstart">Bắt đầu</button></div>' +
    '<p id="nst" aria-live="polite"></p><div style="font-size:30px;font-weight:700" id="nword"></div><div style="display:flex;gap:8px"><input id="nin" style="flex:1;min-width:0;padding:8px" autocomplete="off"><button class="go" id="nsend">Gửi</button></div><ol id="nrank"></ol><div id="nlog" style="color:var(--hfg)"></div></div></div><div id="nerr" style="color:var(--hfg)"></div></div>';
  var st = document.createElement("style");
  st.textContent = "#ntb th,#ntb td{white-space:normal;overflow:visible;overflow-wrap:anywhere;height:auto;width:auto;min-width:0;max-width:none;padding:3px 6px;vertical-align:top;cursor:default;user-select:text}#ntb th:nth-child(3){width:60%}";
  document.head.appendChild(st);
  function send(o) { if (c) c.send(o); }
  function connect(create) {
    c = SS.wsConnect({ path: "/wsn/" + code,
      onOpen: function () { send({ t: "join", create: create, token: SS.tok(), name: AUTH.user() }); },
      onMsg: function (m) {
        if (m.t === "err") { $("nerr").textContent = m.m; return; }
        S = m.s; me = m.me; end = Date.now() + S.rem; inRoom = true; $("nerr").textContent = ""; render();
      },
      isEntered: function () { return inRoom; }, onRetry: function () { setTimeout(function () { connect(false); }, 1500); },
      onFail: function (t) { $("nerr").textContent = t; } });
  }
  function status() {
    if (!S) return;
    $("nst").textContent = S.on ? (S.turn === me ? "Lượt của bạn" : "Lượt của " + S.p[S.turn].name) + " · còn " + Math.max(0, Math.ceil((end - Date.now()) / 1000)) + " giây" : S.win ? S.win + " chiến thắng!" : "Chờ người chơi (" + S.p.length + "/10)";
  }
  function render() {
    $("nlobby").classList.add("hidden"); $("ngame").classList.remove("hidden"); $("nrc").textContent = code;
    $("nctl").style.display = !S.on && me === 0 ? "flex" : "none";
    $("nword").textContent = S.word; $("nin").disabled = $("nsend").disabled = !(S.on && S.turn === me);
    $("nin").placeholder = S.word ? "Từ bắt đầu bằng “" + S.word.split(" ")[1] + "”" : "";
    $("nrank").innerHTML = S.p.slice().sort(function (a, b) { return b.score - a.score; }).map(function (p) { return "<li>" + E(p.name) + ": <b>" + p.score + "</b> điểm" + (p.out ? " (bị loại)" : "") + "</li>"; }).join("");
    var td = '<td style="border:1px solid var(--grid);padding:3px 6px">';
    $("nhist").innerHTML = (S.hist || []).map(function (h, i) { return "<tr>" + td + (i + 1) + "</td>" + td + E(h.n) + "</td>" + td + (h.bad ? '<i style="color:var(--hfg);text-decoration:line-through">' + E(h.w) + '</i><br><small style="color:var(--hfg)">' + E(h.bad) + "</small>" : "<b>" + E(h.w) + "</b>") + "</td>" + td + (h.pts || 0) + "</td></tr>"; }).join("");
    $("nhbox").scrollTop = $("nhbox").scrollHeight;
    $("nlog").innerHTML = S.log.map(E).join("<br>"); status(); if (!$("nin").disabled) $("nin").focus();
  }
  function word() { if ($("nin").value.trim()) { send({ t: "word", w: $("nin").value }); $("nin").value = ""; } }
  $("nnew").onclick = function () { code = SS.newCode(); connect(true); };
  $("njoin").onclick = function () { code = $("ncode").value.trim().toUpperCase(); if (/^[A-Z0-9]{4}$/.test(code)) connect(false); else $("nerr").textContent = "Mã phòng gồm 4 ký tự."; };
  $("nbot").onclick = function () { send({ t: "bot", lv: +$("nlv").value }); };
  $("nstart").onclick = function () { send({ t: "start", sec: +$("nsec").value }); };
  $("nsend").onclick = word; $("nin").onkeydown = function (e) { if (e.key === "Enter" && !e.isComposing) word(); };
  setInterval(status, 500);
  window.NOITU = { show: function (v) { w.classList.toggle("hidden", !v); } };
})();
