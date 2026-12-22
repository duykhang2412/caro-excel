// Mục Hán ngữ: bài học, trắc nghiệm, từ vựng, trò chơi, tiến độ. Dữ liệu ở hanyu-data.js
(function () {
  var D = window.HANYU_DATA, E = SS.esc, HAN = /[\u4e00-\u9fff]/;
  var w = document.createElement("div"); w.className = "wrap hidden"; w.id = "hzwrap"; document.getElementById("main").appendChild(w);
  var css = document.createElement("style");
  css.textContent = "#hzwrap{padding:12px;font-size:14px}.hz{max-width:900px;margin:auto}.hz button,.hz select,.hz input{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:6px 10px;margin:2px;cursor:pointer}.hz button.on{background:var(--g);color:#fff}.hz table{width:100%;table-layout:auto}.hz td{height:auto;white-space:normal;padding:6px;font-size:14px;vertical-align:top;cursor:default;user-select:text}.hz .say{cursor:pointer;font-size:18px}.hz .sec td{background:var(--sel);font-weight:700}.hz .big{font-size:42px;text-align:center;margin:12px}.hz .cards{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.hz .cards button{height:64px;font-size:18px}.ox{overflow-x:auto}";
  document.head.appendChild(css);
  var tab = "bai", li = 0, qi = 0, ans = {}, topic = "", find = "", G = null;
  var TABS = { bai: "Bài học", quiz: "Trắc nghiệm", tu: "Từ vựng", choi: "Trò chơi", log: "Tiến độ" };
  if (window.HZX) Object.assign(TABS, HZX.tabs);
  function log() { try { return JSON.parse(localStorage.getItem("ss:hanyu")) || []; } catch (e) { return []; } }
  function save(name, ok, n) { try { localStorage.setItem("ss:hanyu", JSON.stringify([[new Date().toLocaleString("vi-VN"), name, ok, n]].concat(log()).slice(0, 100))); } catch (e) {} }
  function say(t) { try { var u = new SpeechSynthesisUtterance(t); u.lang = "zh-CN"; u.rate = .8; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { SS.toast("Trình duyệt không hỗ trợ đọc"); } }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function btn(k, v, label, on) { return "<button data-k='" + k + "' data-v='" + E(String(v)).replace(/'/g, "&#39;") + "'" + (on ? " class='on'" : "") + ">" + E(label) + "</button>"; }
  function td(c) { return "<td" + (HAN.test(c) && c.length < 40 ? " class='say' title='Bấm để nghe'" : "") + ">" + E(c) + "</td>"; }
  function lesson() {
    var L = D.lessons[li];
    return "<select id='hzl'>" + D.lessons.map(function (x, i) { return "<option value='" + i + "'" + (i === li ? " selected" : "") + ">" + E(x.name) + "</option>"; }).join("") + "</select><div class='ox'><table>" + L.rows.map(function (r) { return r.length === 1 ? "<tr class='sec'><td colspan='9'>" + E(r[0]) + "</td></tr>" : "<tr>" + r.map(td).join("") + "</tr>"; }).join("") + "</table></div>";
  }
  function quiz() {
    var Q = D.quiz[qi], done = 0, ok = 0;
    var h = D.quiz.map(function (x, i) { return btn("qs", i, x.name, i === qi); }).join("") + Q.q.map(function (q, i) {
      var a = ans[i]; if (a !== undefined) { done++; if (a === q[1]) ok++; }
      return "<p><b>" + (i + 1) + ". " + E(q[0]) + "</b><br>" + q[2].map(function (c) { return btn("a" + i, c, c + (a !== undefined && c === q[1] ? " ✔" : a === c ? " ✖" : ""), a === c); }).join("") + (a !== undefined ? "<br><small>" + E(q[3]) + "</small>" : "") + "</p>";
    }).join("");
    return h + "<p><b>Điểm: " + ok + "/" + Q.q.length + "</b> (đã làm " + done + ") " + btn("redo", 0, "Làm lại") + "</p>";
  }
  function rows() { var f = find.toLowerCase(); return D.vocab.filter(function (v) { return (!topic || v[4] === topic) && (!f || (v[0] + " " + v[1] + " " + v[2] + " " + plain(v[1])).toLowerCase().indexOf(f) >= 0); }); }
  function plain(p) { return p.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s'’]/g, "").toLowerCase(); }
  function table() { var r = rows(); return "<p>" + r.length + " từ" + (r.length > 200 ? ", đang hiện 200 từ đầu" : "") + "</p><table>" + r.slice(0, 200).map(function (v) { return "<tr>" + v.slice(0, 3).map(td).join("") + "</tr>"; }).join("") + "</table>"; }
  function vocab() {
    var T = D.vocab.map(function (v) { return v[4]; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    return "<select id='hzt'><option value=''>Mọi chủ đề</option>" + T.map(function (x) { return "<option" + (x === topic ? " selected" : "") + ">" + E(x) + "</option>"; }).join("") + "</select><input id='hzf' placeholder='Tìm chữ, pinyin, nghĩa' value='" + E(find) + "'><div id='hzr'>" + table() + "</div>";
  }
  var GAMES = { tone: "Nghe và đoán thanh", mean: "Chọn nghĩa đúng", pin: "Gõ pinyin", mem: "Lật thẻ ghép cặp" };
  function start(k) {
    var pool = mix(D.vocab.filter(function (v) { return (!topic || v[4] === topic) && (k !== "tone" || /^[1-4]$/.test(v[3].charAt(0))); }));
    if (pool.length < 8) pool = mix(D.vocab);
    G = { k: k, q: pool.slice(0, 8), i: 0, ok: 0, msg: "" };
    if (k === "mem") { G.c = mix(G.q.reduce(function (a, v, i) { return a.concat({ i: i, t: v[0] }, { i: i, t: v[2] }); }, [])); G.open = []; G.turn = 0; }
    ask(); render();
  }
  function ask() { var v = G.q[G.i]; if (!v) return; if (G.k === "mean") G.opt = mix([v[2]].concat(mix(D.vocab.filter(function (x) { return x[2] !== v[2]; })).slice(0, 2).map(function (x) { return x[2]; }))); if (G.k === "tone") say(v[0]); }
  function answer(x) {
    var v = G.q[G.i]; if (!v) return;
    var good = G.k === "tone" ? x === v[3].charAt(0) : G.k === "mean" ? x === v[2] : plain(x) === plain(v[1]);
    if (good) G.ok++; G.msg = (good ? "Đúng: " : "Sai. Đáp án: ") + v[0] + " " + v[1] + " = " + v[2];
    if (++G.i === G.q.length) save(GAMES[G.k], G.ok, G.q.length); else ask(); render();
  }
  function flip(n) {
    if (G.open.length > 1 || G.c[n].done || G.open.indexOf(n) >= 0) return;
    G.open.push(n); render();
    if (G.open.length < 2) return;
    var g = G, a = g.c[g.open[0]], b = g.c[g.open[1]]; g.turn++;
    setTimeout(function () { if (a.i === b.i) { a.done = b.done = true; g.ok++; if (g.ok === 8) { save(GAMES.mem, 8, g.turn); g.msg = "Hoàn thành sau " + g.turn + " lượt."; } } g.open = []; if (G === g) render(); }, 700);
  }
  function play() {
    var h = Object.keys(GAMES).map(function (k) { return btn("g", k, GAMES[k], G && G.k === k); }).join("");
    if (!G) return h + "<p>Chọn trò chơi. Từ lấy theo chủ đề đang lọc ở mục Từ vựng.</p>";
    if (G.k === "mem") return h + "<p>" + E(G.msg || "Ghép chữ Hán với nghĩa") + "</p><div class='cards'>" + G.c.map(function (c, n) { return btn("m", n, c.done || G.open.indexOf(n) >= 0 ? c.t : "?", c.done); }).join("") + "</div>";
    var v = G.q[G.i];
    h += "<p>" + E(G.msg) + "</p>";
    if (!v) return h + "<p class='big'>" + G.ok + "/" + G.q.length + "</p>";
    h += "<p>Câu " + (G.i + 1) + "/" + G.q.length + "</p><div class='big'>" + (G.k === "tone" ? "🔊" : E(v[0])) + "</div>";
    if (G.k === "tone") return h + btn("hear", v[0], "Nghe lại") + " " + [1, 2, 3, 4].map(function (n) { return btn("x", n, "Thanh " + n); }).join("");
    if (G.k === "mean") return h + G.opt.map(function (o) { return btn("x", o, o); }).join("");
    return h + "<p>" + E(v[2]) + "</p><input id='hzp' placeholder='Pinyin không dấu' autocomplete='off'>" + btn("send", 0, "Trả lời");
  }
  function progress() { var l = log(); return l.length ? "<table>" + l.map(function (r) { return "<tr><td>" + E(r[0]) + "</td><td>" + E(r[1]) + "</td><td>" + (r[1] === GAMES.mem ? r[3] + " lượt" : r[2] + "/" + r[3]) + "</td></tr>"; }).join("") + "</table>" : "<p>Chưa có kết quả. Làm một bài trắc nghiệm hoặc chơi một trò.</p>"; }
  function render() {
    w.innerHTML = "<div class='hz'>" + Object.keys(TABS).map(function (k) { return btn("tab", k, TABS[k], k === tab); }).join("") + "<div id='hzbody'>" + (window.HZX && HZX.tabs[tab] ? "" : { bai: lesson, quiz: quiz, tu: vocab, choi: play, log: progress }[tab]()) + "</div></div>";
    if (window.HZX && HZX.tabs[tab]) HZX.mount(w.querySelector("#hzbody"), tab);
    var p = w.querySelector("#hzp"); if (p) p.focus();
  }
  w.addEventListener("click", function (e) {
    var s = e.target.closest("td.say"); if (s) return say(s.textContent);
    var b = e.target.closest("button[data-k]"); if (!b) return;
    var k = b.getAttribute("data-k"), v = b.getAttribute("data-v");
    if (k === "tab") tab = v; else if (k === "qs") { qi = +v; ans = {}; } else if (k === "redo") ans = {};
    else if (k === "g") return start(v); else if (k === "m") return flip(+v); else if (k === "x") return answer(v); else if (k === "hear") return say(v);
    else if (k === "send") return answer(w.querySelector("#hzp").value);
    else if (k.charAt(0) === "a") { var i = +k.slice(1), Q = D.quiz[qi].q; if (ans[i] !== undefined) return; ans[i] = v; if (Object.keys(ans).length === Q.length) save(D.quiz[qi].name, Q.filter(function (q, n) { return ans[n] === q[1]; }).length, Q.length); }
    var y = w.scrollTop; render(); if (k.charAt(0) === "a") w.scrollTop = y;
  });
  w.addEventListener("change", function (e) { if (e.target.id === "hzl") { li = +e.target.value; render(); } if (e.target.id === "hzt") { topic = e.target.value; render(); } });
  w.addEventListener("input", function (e) { if (e.target.id === "hzf") { find = e.target.value; w.querySelector("#hzr").innerHTML = table(); } });
  w.addEventListener("keydown", function (e) { if (e.target.id === "hzp" && e.key === "Enter" && !e.isComposing) answer(e.target.value); });
  window.HANYUUI = { show: function (v) { w.classList.toggle("hidden", !v); if (v && !w.firstChild) render(); } };
})();
