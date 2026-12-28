// Sheet14: Ai là gián điệp, giao diện kiểu bảng tính
(function () {
  var $ = function (i) { return document.getElementById(i); }, E = SS.esc, c = null, code = "", inRoom = false, M = null, end = 0;
  var w = document.createElement("div"); w.className = "wrap hidden"; w.id = "gwrap"; $("main").appendChild(w);
  w.innerHTML = '<div class="gbar"><b id="gname">A1</b><i>fx</i><input id="gin" maxlength="60" autocomplete="off" aria-label="Thanh công thức"><button id="gsend">Enter ✓</button></div>' +
    '<div class="gbar" id="globby"><button id="gnew">Tạo phòng</button><input id="gcode" maxlength="4" placeholder="Mã phòng"><button id="gjoin">Vào phòng</button></div>' +
    '<div class="gbar hidden" id="gctl"><span>Phòng <b id="grc"></b></span><label><input type="checkbox" id="gwhite" checked> Có Mr. White</label><button id="gstart">Bắt đầu</button></div>' +
    '<div id="gst" aria-live="polite"></div><div id="gtb"></div>';
  var st = document.createElement("style");
  st.textContent = "#gwrap{font-size:13px}.gbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:4px 6px;border-bottom:1px solid var(--line)}.gbar b{min-width:44px}.gbar i{color:var(--hfg)}#gin{flex:1;min-width:0}#gwrap input,#gwrap button{font:inherit;padding:4px 8px;background:var(--bg);color:var(--fg);border:1px solid var(--line)}#gst{padding:6px;background:var(--band)}" +
    "#gwrap table{border-collapse:collapse;min-width:100%}#gwrap th,#gwrap td{border:1px solid var(--grid);padding:3px 8px;height:22px;width:auto;min-width:36px;max-width:220px;white-space:normal;overflow-wrap:anywhere;text-align:left;cursor:default}#gwrap th{background:var(--head);color:var(--hfg);font-weight:400}#gwrap tr.turn td{background:var(--sel)}#gwrap tr.out td{color:var(--hfg);text-decoration:line-through}#gwrap h4{margin:10px 6px 4px}";
  document.head.appendChild(st);
  var ROLE = { C: "Dân thường", U: "Gián điệp", W: "Mr. White" };
  function send(o) { if (c) c.send(o); }
  function note(t) { $("gst").textContent = t; }
  function connect(create) {
    c = SS.wsConnect({ path: "/wsp/" + code,
      onOpen: function () { send({ t: "join", create: create, token: SS.tok(), name: AUTH.user() }); },
      onMsg: function (m) {
        if (m.t === "err") return note(m.m);
        if (m.t === "kicked") { inRoom = false; M = null; c.close(); c = null; $("globby").classList.remove("hidden"); $("gctl").classList.add("hidden"); $("gtb").innerHTML = ""; return note("Bạn đã bị mời ra khỏi phòng."); }
        if (m.t !== "state") return;
        M = m; end = Date.now() + m.s.rem; inRoom = true; render();
      },
      isEntered: function () { return inRoom; }, onRetry: function () { setTimeout(function () { connect(false); }, 1500); }
    });
  }
  function myTurn() {
    var S = M && M.s; if (!S || S.phase !== "play") return "";
    if (S.step === "desc" && S.turn === M.me) return "clue";
    return S.step === "guess" && M.me >= 0 && !S.P[M.me].alive && S.P[M.me].role === "W" ? "guess" : "";
  }
  function status() {
    if (!M) return;
    var S = M.s, t = "";
    if (S.phase === "play") {
      var sec = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      t = S.step === "desc" ? (myTurn() ? "Đến lượt bạn mô tả" : "Đang chờ " + S.P[S.turn].n + " mô tả")
        : S.step === "vote" ? "Thảo luận ở Comments 💬, rồi bấm nút trong cột Bỏ phiếu" : (myTurn() ? "Đoán từ của dân thường" : "Mr. White đang đoán");
      t = "Vòng " + S.round + " · " + t + " (" + sec + "s)";
    } else if (S.phase === "lobby") t = S.P.length + "/20 người. " + (M.me === 0 ? "Bạn là chủ phòng, cần ít nhất 3 người." : "Chờ chủ phòng bắt đầu.");
    note((S.msg ? S.msg + " " : "") + t);
  }
  function table(head, rows) {
    return '<table><tr><th></th>' + head.map(function (h, i) { return "<th>" + "ABCDEF"[i] + "</th>"; }).join("") + "</tr>" +
      [{ c: head.map(function (h) { return "<b>" + h + "</b>"; }) }].concat(rows).map(function (r, i) {
        return '<tr class="' + (r.k || "") + '"><th>' + (i + 1) + "</th>" + r.c.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>";
      }).join("") + "</table>";
  }
  function render() {
    var S = M.s, me = M.me, self = S.P[me], votes = S.phase === "play" && S.step === "vote" && self && self.alive;
    $("globby").classList.add("hidden"); $("gctl").classList.remove("hidden"); $("grc").textContent = code;
    $("gstart").hidden = $("gwhite").parentNode.hidden = !(me === 0 && S.phase !== "play");
    var mine = myTurn(), inp = $("gin"), was = inp.disabled;
    inp.disabled = !mine; if (!mine) inp.value = "";
    inp.placeholder = mine === "clue" ? "Gõ một từ hoặc cụm từ gợi ý rồi Enter" : mine === "guess" ? "Gõ từ bạn đoán rồi Enter" : "Chưa đến lượt bạn";
    if (mine && was) inp.focus();
    $("gname").textContent = me >= 0 ? "A" + (me + 2) : "Xem";
    var h = "<h4>" + (me < 0 ? "Bạn đang xem" : S.phase === "lobby" ? "Đang ở phòng chờ" : "Từ của bạn: " + (M.word ? E(M.word) : "không có, bạn là Mr. White")) +
      (S.words ? ". Dân thường: " + E(S.words[0]) + ", Gián điệp: " + E(S.words[1]) : "") + "</h4>";
    h += table(["Người chơi", "Trạng thái", "Vai trò", "Bỏ phiếu"], S.P.map(function (p, i) {
      var can = votes && p.alive && i !== me && (!S.tie || S.tie.indexOf(i) >= 0);
      return { k: !p.alive ? "out" : S.turn === i ? "turn" : "", c: [E(p.n) + (i === me ? " (bạn)" : ""), !p.on ? "Mất kết nối" : !p.alive ? "Bị loại" : p.voted ? "Đã bỏ phiếu" : "Đang chơi", ROLE[p.role] || "",
        can ? '<button data-v="' + i + '">' + (M.vote === i ? "✔ Đã chọn" : "Chọn") + "</button>" : ""] };
    }));
    h += "<h4>Gợi ý</h4>" + table(["Vòng", "Người chơi", "Mô tả"], S.log.slice().reverse().map(function (l) { return { c: [l.r, E((S.P[l.i] || {}).n || "?"), E(l.v)] }; }));
    h += "<h4>Bảng xếp hạng phòng</h4>" + table(["Người chơi", "Điểm"], S.P.slice().sort(function (a, b) { return b.pts - a.pts; }).map(function (p) { return { c: [E(p.n), p.pts] }; }));
    $("gtb").innerHTML = h; status();
  }
  function submit() {
    var v = $("gin").value.trim(), k = myTurn();
    if (v && k) { send({ t: k, v: v }); $("gin").select(); }
  }
  function enter(create) {
    var v = create ? SS.newCode() : $("gcode").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(v)) return note("Mã phòng gồm 4 ký tự.");
    if (c) c.close();
    code = v; inRoom = false; connect(create);
  }
  $("gnew").onclick = function () { enter(true); };
  $("gjoin").onclick = function () { enter(false); };
  $("gstart").onclick = function () { send({ t: "start", white: $("gwhite").checked }); };
  $("gsend").onclick = submit;
  $("gin").disabled = true;
  $("gin").onkeydown = function (e) { if (e.key === "Enter" && !e.isComposing) submit(); };
  $("gtb").onclick = function (e) { var v = e.target.getAttribute("data-v"); if (v !== null) send({ t: "vote", i: +v }); };
  setInterval(function () { if (M && M.s.phase === "play" && !w.classList.contains("hidden")) status(); }, 1000);
  window.SPY = { show: function (on) { w.classList.toggle("hidden", !on); } };
})();
