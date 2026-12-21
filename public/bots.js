// "Bộ não" của máy cho các game chơi với máy. Hàm thuần, không đụng giao diện. Độ khó lvl: 1 dễ, 2 vừa, 3 khó.
(function () {
  var B = (window.BOTS = {});
  var rnd = function (n) { return Math.floor(Math.random() * n); };
  var pick = function (a) { return a[rnd(a.length)]; };

  /* ---------- Connect 4: negamax + cắt tỉa alpha-beta. Bàn 42 ô, "" | "X" | "O"; máy là "O" ---------- */
  var W = [];
  (function () {
    for (var r = 0; r < 6; r++) for (var c = 0; c < 7; c++) [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(function (d) {
      var er = r + 3 * d[0], ec = c + 3 * d[1]; if (er > 5 || ec < 0 || ec > 6) return;
      W.push([0, 1, 2, 3].map(function (k) { return (r + k * d[0]) * 7 + c + k * d[1]; }));
    });
  })();
  var ORD = [3, 2, 4, 1, 5, 0, 6];
  function wins(b, p) { for (var i = 0; i < W.length; i++) { var w = W[i]; if (b[w[0]] === p && b[w[1]] === p && b[w[2]] === p && b[w[3]] === p) return true; } return false; }
  function heur(b, p) {
    var o = p === "X" ? "O" : "X", s = 0;
    for (var i = 0; i < W.length; i++) {
      var m = 0, e = 0; for (var k = 0; k < 4; k++) { var v = b[W[i][k]]; if (v === p) m++; else if (v === o) e++; }
      if (!e) { if (m === 3) s += 5; else if (m === 2) s += 2; } else if (!m) { if (e === 3) s -= 4; else if (e === 2) s -= 1; }
    }
    for (var r = 0; r < 6; r++) { if (b[r * 7 + 3] === p) s += 3; else if (b[r * 7 + 3] === o) s -= 3; }
    return s;
  }
  function rowOf(b, c) { var r = 5; while (r >= 0 && b[r * 7 + c]) r--; return r; }
  function nm(b, d, a, bt, p) {
    var o = p === "X" ? "O" : "X";
    if (wins(b, o)) return -100000 - d;
    var valid = ORD.filter(function (c) { return !b[c]; });
    if (!valid.length) return 0;
    if (d === 0) return heur(b, p);
    var best = -1e9;
    for (var i = 0; i < valid.length; i++) {
      var c = valid[i], r = rowOf(b, c); b[r * 7 + c] = p;
      var v = -nm(b, d - 1, -bt, -a, o); b[r * 7 + c] = "";
      if (v > best) best = v; if (best > a) a = best; if (a >= bt) break;
    }
    return best;
  }
  B.c4Wins = wins;
  B.c4Move = function (b, lvl) {
    var valid = ORD.filter(function (c) { return !b[c]; });
    if (lvl === 1 && Math.random() < 0.4) return pick(valid);
    var d = lvl === 1 ? 2 : lvl === 2 ? 4 : 6, best = -1e9, bc = valid[0];
    valid.forEach(function (c) {
      var r = rowOf(b, c); b[r * 7 + c] = "O";
      var v = -nm(b, d - 1, -1e9, 1e9, "X"); b[r * 7 + c] = "";
      if (v > best || (v === best && Math.random() < 0.3)) { best = v; bc = c; }
    });
    return bc;
  };

  /* ---------- Bulls and Cows: loại trừ dần các số còn khả dĩ ---------- */
  var ALL = [];
  for (var a = 0; a < 10; a++) for (var b2 = 0; b2 < 10; b2++) for (var c2 = 0; c2 < 10; c2++) for (var d2 = 0; d2 < 10; d2++) {
    if (a !== b2 && a !== c2 && a !== d2 && b2 !== c2 && b2 !== d2 && c2 !== d2) ALL.push("" + a + b2 + c2 + d2);
  }
  B.bullsRand = function () { return pick(ALL); };
  B.bullsFb = function (sec, g) { var b = 0, c = 0; for (var i = 0; i < 4; i++) { if (g[i] === sec[i]) b++; else if (sec.indexOf(g[i]) >= 0) c++; } return { b: b, c: c }; };
  B.bullsGuess = function (hist, lvl) { // hist: các lần máy đã đoán [{n,b,c}]
    var cons = ALL.filter(function (x) { return hist.every(function (h) { var f = B.bullsFb(x, h.n); return f.b === h.b && f.c === h.c; }); });
    var p = lvl === 1 ? 0.4 : lvl === 2 ? 0.75 : 1;
    if (!cons.length || Math.random() > p) return pick(ALL);
    return pick(cons);
  };

  /* ---------- Dò mìn: suy luận từ các con số, hết cách thì đoán ô ít rủi ro nhất ---------- */
  var R = 16, C = 16;
  function nb(i) {
    var r = (i / C) | 0, c = i % C, o = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; var y = r + dr, x = c + dc; if (y >= 0 && y < R && x >= 0 && x < C) o.push(y * C + x); }
    return o;
  }
  B.mineNb = nb;
  var isNum = function (v) { return v >= "0" && v <= "8"; };
  B.mineMove = function (b, M, lvl) { // b: mảng ký tự ("." ẩn, "F" cờ, "0".."8" đã mở, "*" mìn đã nổ). Trả về ô cần mở, -1 nếu hết ô
    var open = []; for (var i = 0; i < b.length; i++) if (b[i] === ".") open.push(i);
    if (!open.length) return -1;
    var started = b.some(function (v) { return isNum(v) || v === "*"; });
    if (!started || Math.random() < (lvl === 1 ? 0.4 : lvl === 2 ? 0.15 : 0)) return pick(open);
    var mine = {}, safe = {}, ch = true, it = 0;
    function scan(fn) {
      for (var i = 0; i < b.length; i++) {
        if (!isNum(b[i]) || b[i] === "0") continue;
        var H = [], k = 0;
        nb(i).forEach(function (x) { if (b[x] === "*" || mine[x]) k++; else if ((b[x] === "." || b[x] === "F") && !safe[x]) H.push(x); });
        if (H.length) fn(+b[i] - k, H);
      }
    }
    while (ch && it++ < 30) {
      ch = false;
      scan(function (rem, H) {
        if (rem === 0) H.forEach(function (x) { if (!safe[x]) { safe[x] = 1; ch = true; } });
        else if (rem === H.length) H.forEach(function (x) { if (!mine[x]) { mine[x] = 1; ch = true; } });
      });
    }
    var sf = open.filter(function (x) { return safe[x]; });
    if (sf.length) return pick(sf);
    var known = Object.keys(mine).length; b.forEach(function (v) { if (v === "*") known++; });
    var cand = open.filter(function (x) { return !mine[x]; });
    if (!cand.length) return pick(open);
    var glob = Math.max(0, Math.min(1, (M - known) / cand.length)), fp = {};
    scan(function (rem, H) { var p = Math.max(0, rem) / H.length; H.forEach(function (x) { if (fp[x] === undefined || p > fp[x]) fp[x] = p; }); });
    var bestP = 2, bests = [];
    cand.forEach(function (x) { var p = fp[x] !== undefined ? fp[x] : glob; if (p < bestP - 1e-9) { bestP = p; bests = [x]; } else if (Math.abs(p - bestP) <= 1e-9) bests.push(x); });
    return pick(bests);
  };

  /* ---------- Cờ vua: negamax + alpha-beta, dùng bộ luật CHESSENG (cùng bộ luật với máy chủ) ---------- */
  var V = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  function ev(st) { // điểm theo góc nhìn của Trắng
    var s = 0;
    for (var i = 0; i < 64; i++) {
      var p = st.b[i]; if (p === ".") continue;
      var lo = p.toLowerCase(), w = p < "a", r = i >> 3, c = i & 7, v = V[lo], cen = 3.5 - Math.max(Math.abs(c - 3.5), Math.abs(r - 3.5));
      if (lo === "p") v += (w ? 6 - r : r - 1) * 6 + (c >= 2 && c <= 5 ? 4 : 0);
      else if (lo === "n" || lo === "b") v += cen * 8;
      else if (lo === "q") v += cen * 2;
      s += w ? v : -v;
    }
    return s;
  }
  function order(st, L) {
    var sc = function (m) { return (st.b[m.t] !== "." ? 1000 + V[st.b[m.t].toLowerCase()] : 0) + (m.p === "q" ? 800 : 0); };
    return L.map(function (m) { return [sc(m), m]; }).sort(function (x, y) { return y[0] - x[0]; }).map(function (x) { return x[1]; });
  }
  function search(st, d, a, b) {
    var E = window.CHESSENG, L = E.legal(st);
    if (!L.length) return E.inCheck(st) ? -100000 - d : 0;
    if (d === 0) { var s = ev(st); return st.turn === "w" ? s : -s; }
    L = order(st, L); var best = -1e9;
    for (var i = 0; i < L.length; i++) {
      var v = -search(E.apply(st, L[i]), d - 1, -b, -a);
      if (v > best) best = v; if (best > a) a = best; if (a >= b) break;
    }
    return best;
  }
  B.chessMove = function (st, lvl) {
    var E = window.CHESSENG, L = E.legal(st); if (!L.length) return null;
    if (lvl === 1) { var caps = L.filter(function (m) { return st.b[m.t] !== "."; }); return caps.length && Math.random() < 0.5 ? pick(caps) : pick(L); }
    var d = lvl === 2 ? 2 : 3, best = -1e9, bm = L[0];
    order(st, L).forEach(function (m) {
      var v = -search(E.apply(st, m), d - 1, -1e9, 1e9) + Math.random() * 3;
      if (v > best) { best = v; bm = m; }
    });
    return bm;
  };
})();
