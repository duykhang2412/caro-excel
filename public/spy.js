// Sheet14: Ai là gián điệp, giao diện kiểu bảng tính
(function () {
  var $ = function (i) { return document.getElementById(i); }, E = SS.esc, c = null, code = "", inRoom = false, M = null, end = 0, lost = false, errT = 0, tbHtml = "";
  var w = document.createElement("div"); w.className = "wrap hidden"; w.id = "spy-wrap"; $("main").appendChild(w);
  w.innerHTML = '<div class="gbar"><b id="spy-name">A1</b><i>fx</i><input id="spy-in" maxlength="60" autocomplete="off" aria-label="Thanh công thức"><button id="spy-send">Enter ✓</button></div>' +
    '<div class="gbar" id="spy-lobby"><button id="spy-new">Tạo phòng</button><input id="spy-code" maxlength="4" placeholder="Mã phòng"><button id="spy-join">Vào phòng</button></div>' +
    '<div class="gbar hidden" id="spy-ctl"><span>Phòng <b id="spy-rc"></b></span><label><input type="checkbox" id="spy-white" checked> Có Mr. White</label><button id="spy-start">Bắt đầu</button><button id="spy-skip" hidden></button></div>' +
    '<div id="spy-st"><span id="spy-msg" aria-live="polite"></span> <b id="spy-sec"></b></div><div id="spy-bar"><i></i></div><div id="spy-err" role="alert"></div><div id="spy-tb"></div>';
  var st = document.createElement("style");
  st.textContent = "#spy-wrap{font-size:13px}.gbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:4px 6px;border-bottom:1px solid var(--line)}.gbar b{min-width:44px}.gbar i{color:var(--hfg)}#spy-in{flex:1;min-width:0}#spy-wrap input,#spy-wrap button{font:inherit;padding:4px 8px;background:var(--bg);color:var(--fg);border:1px solid var(--line)}#spy-word{margin:8px 6px;padding:10px 14px;font-size:24px;font-weight:700;background:var(--win);border:2px solid var(--g)}#spy-st{padding:6px;background:var(--band)}#spy-bar{height:4px}#spy-bar i{display:block;height:100%;width:0;background:var(--g);transition:width .25s linear}#spy-err{padding:0 6px;color:#c00000}#spy-err:not(:empty){padding:4px 6px}#spy-skip{font-weight:700}" +
    "#spy-wrap table{border-collapse:collapse;min-width:100%}#spy-wrap th,#spy-wrap td{border:1px solid var(--grid);padding:3px 8px;height:22px;width:auto;min-width:36px;max-width:220px;white-space:normal;overflow-wrap:anywhere;text-align:left;cursor:default}#spy-wrap th{background:var(--head);color:var(--hfg);font-weight:400}#spy-wrap tr.turn td{background:var(--sel)}#spy-wrap tr.out td{color:var(--hfg);text-decoration:line-through}#spy-wrap h4{margin:10px 6px 4px}";
  document.head.appendChild(st);
  var ROLE = { C: "Dân thường", U: "Gián điệp", W: "Mr. White" };
  function send(o) { if (c) c.send(o); }
  function set(id, t) { var e = $(id); if (e.textContent !== t) e.textContent = t; }
  function note(t) { set("spy-msg", t); }
  // Lỗi nằm ở dòng riêng, không bị đồng hồ ghi đè
  function fail(t) { set("spy-err", t); clearTimeout(errT); errT = setTimeout(function () { set("spy-err", ""); }, 4000); }
  function connect(create) {
    c = SS.wsConnect({ path: "/wsp/" + code,
      onOpen: function () { lost = false; set("spy-err", ""); send({ t: "join", create: create, token: SS.tok(), name: AUTH.user() }); },
      onMsg: function (m) {
        if (m.t === "err") return fail(m.m);
        if (m.t === "kicked") { inRoom = false; M = null; c.close(); c = null; $("spy-lobby").classList.remove("hidden"); $("spy-ctl").classList.add("hidden"); $("spy-tb").innerHTML = tbHtml = ""; $("spy-bar").firstChild.style.width = "0"; set("spy-sec", ""); return note("Bạn đã bị mời ra khỏi phòng."); }
        if (m.t !== "state") return;
        M = m; end = Date.now() + m.s.rem; inRoom = true; render();
      },
      isEntered: function () { return inRoom; }, onRetry: function () { lost = true; fail("Mất kết nối, đang kết nối lại…"); setTimeout(function () { connect(false); }, 1500); },
      onFail: fail
    });
  }
  function myTurn() {
    var S = M && M.s; if (!S || S.phase !== "play") return "";
    if (S.step === "desc" && S.writers.indexOf(M.me) >= 0) return "clue";
    return S.step === "guess" && M.me >= 0 && !S.P[M.me].alive && S.P[M.me].role === "W" ? "guess" : "";
  }
  function status() {
    if (!M) return;
    var S = M.s, t = "", clock = "", left = 0;
    if (S.phase === "play") {
      var ms = Math.max(0, end - Date.now());
      clock = "(" + Math.ceil(ms / 1000) + "s)"; left = S.dur ? Math.min(100, ms / S.dur / 10) : 0;
      t = S.step === "desc" ? (myTurn() ? (M.clue ? "Đã gửi: “" + M.clue + "” (còn giờ thì vẫn sửa được)" : "Nhập mô tả của bạn, người khác chưa thấy") : "Đang chờ mọi người nhập") + ", đã gửi " + S.writers.filter(function (i) { return S.P[i].sent; }).length + "/" + S.writers.length
        : S.step === "vote" ? "Thảo luận ở Comments 💬, rồi bấm nút trong cột Bỏ phiếu" : (myTurn() ? "Đoán từ của dân thường" : "Mr. White đang đoán");
      t = "Vòng " + S.round + " · " + t;
    } else if (S.phase === "lobby") t = S.P.length + "/20 người. " + (M.me === S.host ? "Bạn là trưởng phòng, cần ít nhất 3 người." : "Chờ trưởng phòng bắt đầu.");
    note((S.msg ? S.msg + " " : "") + t); set("spy-sec", clock);
    $("spy-bar").firstChild.style.width = left + "%";
  }
  function table(head, rows) {
    return '<table><tr><th></th>' + head.map(function (h, i) { return "<th>" + "ABCDEF"[i] + "</th>"; }).join("") + "</tr>" +
      [{ c: head.map(function (h) { return "<b>" + h + "</b>"; }) }].concat(rows).map(function (r, i) {
        return '<tr class="' + (r.k || "") + '"><th>' + (i + 1) + "</th>" + r.c.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>";
      }).join("") + "</table>";
  }
  function render() {
    var S = M.s, me = M.me, self = S.P[me], votes = S.phase === "play" && S.step === "vote" && self && self.alive;
    $("spy-lobby").classList.add("hidden"); $("spy-ctl").classList.remove("hidden"); $("spy-rc").textContent = code;
    $("spy-start").hidden = $("spy-white").parentNode.hidden = !(me === S.host && S.phase !== "play");
    var sk = $("spy-skip");
    sk.hidden = !(M.boss && S.phase === "play" && (S.step === "desc" || S.step === "vote"));
    set("spy-skip", S.step === "desc" ? "⏭ Kết thúc mô tả" : "⏭ Kết thúc bình chọn");
    if (sk.dataset.seq !== String(S.seq)) { sk.dataset.seq = S.seq; sk.disabled = false; }
    var mine = myTurn(), inp = $("spy-in"), was = inp.disabled;
    inp.disabled = !mine; if (!mine) inp.value = "";
    inp.placeholder = mine === "clue" ? "Gõ một từ hoặc cụm từ gợi ý rồi Enter" : mine === "guess" ? "Gõ từ bạn đoán rồi Enter" : "Chưa đến lượt bạn";
    if (mine && was) inp.focus();
    $("spy-name").textContent = me >= 0 ? "A" + (me + 2) : "Xem";
    var h = "<div id=\"spy-word\">" + (me < 0 ? "Bạn đang xem" : S.phase === "lobby" ? "Đang ở phòng chờ" : "Từ của bạn: " + (M.word ? E(M.word) : "không có, bạn là Mr. White")) +
      (S.words ? ". Dân thường: " + E(S.words[0]) + ", Gián điệp: " + E(S.words[1]) : "") + "</div>";
    h += table(["Người chơi", "Trạng thái", "Vai trò", "Bỏ phiếu"], S.P.map(function (p, i) {
      var can = votes && p.alive && i !== me && (!S.tie || S.tie.indexOf(i) >= 0);
      return { k: !p.alive ? "out" : S.writers.indexOf(i) >= 0 ? "turn" : "", c: [E(p.n) + (i === me ? " (bạn)" : ""), !p.on ? "Mất kết nối" : !p.alive ? "Bị loại" : p.voted ? "Đã bỏ phiếu" : S.step === "desc" && S.writers.indexOf(i) >= 0 ? (p.sent ? "Đã nhập ✔" : "Đang nhập…") : "Đang chơi", ROLE[p.role] || "",
        can ? '<button data-v="' + i + '">' + (M.vote === i ? "✔ Đã chọn" : "Chọn") + "</button>" : ""] };
    }));
    if (votes) h += '<div class="gbar"><button data-v="-2">' + (M.vote === -2 ? "✔ Đã bỏ phiếu trắng" : "Bỏ phiếu trắng") + "</button></div>";
    h += "<h4>Gợi ý</h4>" + table(["Vòng", "Người chơi", "Mô tả"], S.log.slice().reverse().map(function (l) { return { c: [l.r, E((S.P[l.i] || {}).n || "?"), E(l.v)] }; }));
    h += "<h4>Bảng xếp hạng phòng</h4>" + table(["Người chơi", "Điểm"], S.P.slice().sort(function (a, b) { return b.pts - a.pts; }).map(function (p) { return { c: [E(p.n), p.pts] }; }));
    // chỉ vẽ lại khi bảng thật sự đổi, để không giật và không mất cú bấm
    if (h !== tbHtml) $("spy-tb").innerHTML = tbHtml = h;
    status();
  }
  function submit() {
    var v = $("spy-in").value.trim(), k = myTurn();
    if (!v || !k) return;
    if (lost) return fail("Đang mất kết nối, chưa gửi được.");
    set("spy-err", ""); send({ t: k, v: v }); $("spy-in").select();
  }
  function enter(create) {
    var v = create ? SS.newCode() : $("spy-code").value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(v)) return note("Mã phòng gồm 4 ký tự.");
    if (c) c.close();
    code = v; inRoom = false; connect(create);
  }
  $("spy-new").onclick = function () { enter(true); };
  $("spy-join").onclick = function () { enter(false); };
  $("spy-start").onclick = function () { send({ t: "start", white: $("spy-white").checked }); };
  $("spy-skip").onclick = function () {
    if (!M || lost) return;
    var sk = this, seq = M.s.seq;
    if (!window.confirm(M.s.step === "desc" ? "Kết thúc phần mô tả ngay? Người chưa gửi sẽ bị tính bỏ lượt." : "Kết thúc bình chọn ngay? Chỉ tính các phiếu đã bỏ.")) return;
    sk.disabled = true; send({ t: "skip", seq: seq });
  };
  $("spy-send").onclick = submit;
  $("spy-in").disabled = true;
  $("spy-in").onkeydown = function (e) { if (e.key === "Enter" && !e.isComposing) submit(); };
  $("spy-tb").onclick = function (e) {
    var v = e.target.getAttribute("data-v"); if (v === null) return;
    if (lost) return fail("Đang mất kết nối, chưa gửi được.");
    send({ t: "vote", i: +v }); M.vote = +v; render(); // đánh dấu ngay, không đợi máy chủ
  };
  setInterval(function () { if (M && M.s.phase === "play" && !w.classList.contains("hidden")) status(); }, 250);
  window.SPY = { show: function (on) { w.classList.toggle("hidden", !on); } };
})();
