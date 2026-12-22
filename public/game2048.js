// Sheet9: 2048 (một người). Ô tô màu theo bảng màu Excel. Điều khiển: phím mũi tên, vuốt trên điện thoại, hoặc các nút trong khung bên phải.
// Kỷ lục lưu trên máy chủ theo tài khoản (GET/POST /api/score), có trong bảng xếp hạng chung.
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var main = $("main"), vis = false, b = new Array(16).fill(0), score = 0, best = 0, over = false, won = false, saved = 0, saveT = null, t0 = null;
  var FILL = { 2: "#ddebf7", 4: "#bdd7ee", 8: "#9dc3e6", 16: "#ffe699", 32: "#ffd966", 64: "#f4b084", 128: "#ed7d31", 256: "#c55a11", 512: "#a9d08e", 1024: "#70ad47", 2048: "#548235" };
  var css = document.createElement("style");
  css.textContent = "#gt{touch-action:none}#gt th,#gt td{width:72px;min-width:72px;max-width:72px;height:72px;padding:0;text-align:center}#gt th{height:26px}#gt th.r{width:40px;min-width:40px}#gt td{font:bold 26px Calibri,'Segoe UI',Arial,sans-serif;cursor:default;background:#fff;color:#201f1e}#gt td.s{font-size:20px}#gt td.xs{font-size:16px}.gp{display:grid;gap:8px;font-size:13px}.gp .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.gp .pad button{padding:8px 0;font-size:16px;cursor:pointer;background:var(--bg);color:var(--fg);border:1px solid var(--line)}";
  document.head.appendChild(css);
  var wr = document.createElement("div"); wr.className = "wrap hidden"; wr.id = "gwrap"; wr.innerHTML = "<table id=\"gt\"></table>";
  var dk = document.createElement("div"); dk.className = "ov hidden"; dk.id = "gov";
  dk.innerHTML = "<div class=\"card\"><h2>2048</h2><div class=\"b\" id=\"gpan\"></div></div>";
  main.appendChild(wr); main.appendChild(dk);
  var T = $("gt");

  function build() {
    var h = "<tr><th class=\"r\">◢</th>"; for (var c = 0; c < 4; c++) h += "<th>" + "ABCD"[c] + "</th>"; h += "</tr>";
    for (var r = 0; r < 4; r++) { h += "<tr><th class=\"r\">" + (r + 1) + "</th>"; for (c = 0; c < 4; c++) h += "<td></td>"; h += "</tr>"; }
    T.innerHTML = h;
  }
  function spawn() {
    var e = []; for (var i = 0; i < 16; i++) if (!b[i]) e.push(i);
    if (e.length) b[e[Math.floor(Math.random() * e.length)]] = Math.random() < 0.9 ? 2 : 4;
  }
  function slide(a) { // dồn và gộp một hàng về phía đầu mảng
    var v = a.filter(Boolean), out = [], gain = 0;
    for (var i = 0; i < v.length; i++) { if (v[i] === v[i + 1]) { out.push(v[i] * 2); gain += v[i] * 2; i++; } else out.push(v[i]); }
    while (out.length < 4) out.push(0);
    return { line: out, gain: gain };
  }
  function idx(dir, k, j) { // ô thứ j (0..3) của đường thứ k, theo hướng dir: 0 trái, 1 lên, 2 phải, 3 xuống
    return dir === 0 ? k * 4 + j : dir === 2 ? k * 4 + 3 - j : dir === 1 ? j * 4 + k : (3 - j) * 4 + k;
  }
  function canMove() {
    for (var i = 0; i < 16; i++) { if (!b[i]) return true; if ((i % 4 < 3 && b[i] === b[i + 1]) || (i < 12 && b[i] === b[i + 4])) return true; }
    return false;
  }
  function move(dir) {
    if (over) return false;
    var changed = false, gain = 0;
    for (var k = 0; k < 4; k++) {
      var cells = [0, 1, 2, 3].map(function (j) { return idx(dir, k, j); }), res = slide(cells.map(function (i) { return b[i]; }));
      cells.forEach(function (i, j) { if (b[i] !== res.line[j]) { changed = true; b[i] = res.line[j]; } });
      gain += res.gain;
    }
    if (!changed) return false;
    score += gain; spawn();
    if (!won && b.indexOf(2048) >= 0) won = true;
    if (!canMove()) over = true;
    if (score > best) best = score;
    persist(); render();
    if (over) save(true); else { clearTimeout(saveT); saveT = setTimeout(function () { save(false); }, 2500); }
    return true;
  }
  function persist() { try { localStorage.setItem("ss:2048", JSON.stringify({ b: b, score: score, over: over, won: won })); } catch (e) {} }
  function restore() { try { var d = JSON.parse(localStorage.getItem("ss:2048") || "null"); if (d && d.b && d.b.length === 16) { b = d.b; score = d.score | 0; over = !!d.over; won = !!d.won; return true; } } catch (e) {} return false; }
  function fresh() { b = new Array(16).fill(0); score = 0; over = false; won = false; spawn(); spawn(); persist(); }
  function tok() { return window.AUTH && AUTH.token ? AUTH.token() : ""; }
  function save(force) { // gửi điểm lên máy chủ nếu vượt kỷ lục đã lưu
    if (!tok() || score <= saved || (!force && score < 20)) return;
    var s = score;
    fetch("/api/score", { method: "POST", headers: { "content-type": "application/json", Authorization: "Bearer " + tok() }, body: JSON.stringify({ score: s }) })
      .then(function (r) { return r.json(); }).then(function (d) { if (d && d.ok) { saved = Math.max(saved, d.best || s); best = Math.max(best, d.best || 0); render(); } }).catch(function () {});
  }
  function load() {
    if (!tok()) return;
    fetch("/api/score", { headers: { Authorization: "Bearer " + tok() } }).then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) { saved = d.best || 0; best = Math.max(best, saved); render(); } }).catch(function () {});
  }
  function panel() {
    $("gpan").innerHTML = "<div class=\"gp\"><div>Điểm: <b>" + score + "</b></div><div>Kỷ lục của bạn: <b>" + best + "</b></div>" +
      "<div style=\"color:var(--hfg)\">Dùng phím mũi tên (hoặc vuốt) để dồn các ô. Hai ô cùng số gộp lại thành ô gấp đôi. Đạt ô 2048 để thắng, vẫn chơi tiếp được. Kỷ lục được lưu theo tài khoản và có trong Bảng xếp hạng (TIỆN ÍCH).</div>" +
      (over ? "<div><b>Hết nước đi!</b></div>" : won ? "<div><b>Bạn đã đạt 2048!</b> Chơi tiếp để lấy điểm cao hơn.</div>" : "") +
      "<div class=\"pad\"><span></span><button type=\"button\" data-g=\"1\">▲</button><span></span><button type=\"button\" data-g=\"0\">◀</button><button type=\"button\" data-g=\"3\">▼</button><button type=\"button\" data-g=\"2\">▶</button></div>" +
      "<button class=\"go\" id=\"gnew\" type=\"button\">Ván mới</button></div>";
    $("gnew").onclick = newGame;
    var bs = $("gpan").querySelectorAll ? $("gpan").querySelectorAll("[data-g]") : [];
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { move(+this.dataset.g); };
  }
  function render() {
    if (!T.rows.length) build();
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      var v = b[r * 4 + c], td = T.rows[r + 1].cells[c + 1], k = v >= 1000 ? "xs" : v >= 128 ? "s" : "";
      td.textContent = v ? String(v) : ""; td.className = k;
      td.style.background = v ? (FILL[v] || "#375623") : ""; td.style.color = v >= 128 ? "#fff" : "";
    }
    panel();
    if (vis) $("st").textContent = "Điểm: " + score + "  ·  Kỷ lục: " + best + (over ? "  ·  Hết nước đi" : won ? "  ·  Đã đạt 2048" : "");
  }
  function newGame() { if (score > 0) save(true); fresh(); render(); }
  document.addEventListener("keydown", function (e) {
    if (!vis || (e.target && e.target.closest && e.target.closest("input,select,textarea"))) return;
    var d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key];
    if (d === undefined) return;
    e.preventDefault(); move(d);
  });
  wr.addEventListener("touchstart", function (e) { var t = e.touches[0]; t0 = [t.clientX, t.clientY]; }, { passive: true });
  wr.addEventListener("touchend", function (e) {
    if (!t0) return; var t = e.changedTouches[0], dx = t.clientX - t0[0], dy = t.clientY - t0[1]; t0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3));
  }, { passive: true });
  $("zm").addEventListener("input", function () { T.style.zoom = this.value / 100; });
  build(); if (!restore()) fresh(); render();
  window.GAME2048 = { show: function (v) { vis = v; wr.classList.toggle("hidden", !v); dk.classList.toggle("hidden", !v); if (v) { render(); load(); } }, _t: { move: move, board: function () { return b.slice(); }, set: function (x) { b = x.slice(); over = false; won = false; render(); }, score: function () { return score; } } };
})();
