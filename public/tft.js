// Sheet10: Đấu Trường Ô Tính (auto battler 8 người: bạn + 7 máy). Sửa tên/chỉ số ở phần dữ liệu.
(function () {
  var ORI = [["Rồng", "ad", "công"], ["Biển", "mana", "hồi năng lượng"], ["Rừng", "regen", "hồi máu"], ["Sấm", "as", "tốc đánh"], ["Đêm", "crit", "chí mạng"], ["Thép", "ar", "giáp và kháng phép"]];
  // hệ: tên, tầm, chỉ số hệ, chiêu, mô tả
  var CLS = [["Đỡ Đòn", 1, "hp", "Thành Lũy", "Nhận khiên 25% máu tối đa, choáng địch kề bên 1,5 giây"], ["Đấu Sĩ", 1, "vamp", "Phá Trận", "Gây 250% công lên mục tiêu, tự hồi 20% máu"], ["Sát Thủ", 1, "crit", "Ám Kích", "Gây 350% công lên địch ít máu nhất"], ["Xạ Thủ", 4, "as", "Liên Xạ", "Tăng 30% tốc đánh và bắn 180% công"], ["Pháp Sư", 4, "ap", "Bão Phép", "Gây sát thương phép lan quanh mục tiêu"], ["Hộ Vệ", 3, "sh", "Ân Phúc", "Hồi máu cho 2 đồng đội yếu nhất"]];
  // mỗi hàng là 1 tộc, mỗi cột là 1 hệ
  var NAMES = ["Long Giáp,Hỏa Kiếm,Xích Ảnh,Long Cung,Viêm Sư,Ngọc Long", "Quy Tướng,Sa Ngư,Hải Ảnh,Triều Tiễn,Thủy Cơ,San Hô", "Mộc Thần,Gấu Trầm,Báo Gấm,Diệp Tiễn,Thảo Bà,Hoa Linh", "Lôi Khiên,Sét Quyền,Chớp Nhoáng,Điện Xạ,Lôi Công,Vân Nhi", "Hắc Vệ,Dạ Lang,Vô Diện,Nguyệt Cung,U Minh,Đom Đóm", "Thiết Trụ,Búa Tạ,Lưỡi Cưa,Pháo Thủ,Cơ Sư,Thợ Vá"];
  var D = {}, LIST = [];
  NAMES.forEach(function (row, o) { row.split(",").forEach(function (n, k) { var d = { n: n, o: o, k: k, cost: 1 + (o * 2 + k) % 5 }; D[n] = d; LIST.push(d); }); });
  // mảnh: tên, chỉ số, giá trị
  var P = [["Kiếm", "ad", 10], ["Gậy", "ap", .15], ["Cung", "as", .12], ["Lệ", "mp", 15], ["Giáp", "ar", 20], ["Choàng", "ar", 20], ["Đai", "hp", 150], ["Găng", "crit", .15]];
  // 36 đồ ghép, theo thứ tự cặp (0,0),(0,1)...(7,7)
  var FULL = "Đại Đao,Kiếm Phép,Thần Kích,Thương Ngọc,Áo Hồi Sinh,Huyết Kiếm,Búa Khổng Lồ,Đao Chí Tử,Mũ Đại Pháp,Đao Cuồng Nộ,Trượng Thiên Sứ,Vương Miện Lửa,Ấn Ion,Trượng Quỷ,Găng Ngọc,Liên Nỏ,Cung Tĩnh Điện,Cung Xuyên Giáp,Cung Gió,Nỏ Quái Thú,Cung May Mắn,Ngọc Xanh,Khiên Hộ Mệnh,Đá Tụ Năng,Bùa Cứu Rỗi,Bàn Tay Công Lý,Giáp Gai,Tượng Đá,Áo Lửa,Khiên Băng,Vuốt Rồng,Áo Ám Khí,Thủy Ngân,Giáp Khổng Lồ,Gậy Bảo Hộ,Găng Đạo Tặc".split(",");
  var VAMP = { "Huyết Kiếm": .2, "Bàn Tay Công Lý": .15, "Kiếm Phép": .15 };
  var NEED = [0, 0, 2, 6, 10, 20, 36, 60, 68, 68], ODDS = [[100], [100], [100], [75, 25], [55, 30, 15], [45, 33, 20, 2], [30, 40, 25, 5], [19, 30, 40, 10, 1], [15, 20, 32, 30, 3], [10, 17, 25, 33, 15], [5, 10, 20, 40, 25]];
  var AUG = [["Kho bạc: +20 vàng", function () { S.gold += 20; }], ["Học giả: +12 XP", function () { xp(12); }], ["Lò rèn: +2 mảnh đồ", function () { drop(); drop(); }], ["Đại quân: +1 ô quân", function () { S.extra++; }], ["Sinh lực: hồi 15 máu", function () { S.pl[0].hp = Math.min(100, S.pl[0].hp + 15); }]];
  var S, box = document.createElement("div"); box.className = "wrap hidden"; box.id = "tftov"; document.getElementById("main").appendChild(box);
  var css = document.createElement("style");
  css.textContent = "#tftov{padding:6px;background:#14202b;color:#e8eef2;font-size:12px}#tftov button{background:#223546;color:#fff;border:1px solid #4a6276;border-radius:4px;padding:4px 7px;cursor:pointer;font:inherit}.ta{display:grid;grid-template-columns:150px minmax(340px,1fr) 190px;grid-template-areas:'t t t' 'l b r' 's s s';gap:6px;max-width:1100px;margin:auto}@media(max-width:760px){.ta{grid-template-columns:1fr;grid-template-areas:'t' 'b' 's' 'l' 'r'}}.ta>div{min-width:0}#tT{grid-area:t;text-align:center}#tL{grid-area:l}#tB{grid-area:b}#tR{grid-area:r}#tS{grid-area:s;display:flex;gap:4px;flex-wrap:wrap;justify-content:center}.tbar{height:6px;background:#223546}.tbar i{display:block;height:100%;background:#e8b339}.tr{display:grid;grid-template-columns:repeat(7,1fr) .5fr;gap:2px;margin-bottom:2px}.tr.o{grid-template-columns:.5fr repeat(7,1fr)}.tc{height:50px;background:#1d2e3d;border:1px solid #38516a;border-radius:14px;text-align:center;overflow:hidden;cursor:pointer;font-size:10px;position:relative}.tc.me{background:#1f3b39}.tc.on{outline:2px solid #e8b339}.tc.e{border-color:#d05050}.tc.cast{animation:tfc .4s}.tc i{display:block;height:4px;background:#48c774}.tc.e i{background:#e05252}.tc u{display:block;height:2px;background:#4aa3ff}@keyframes tfc{50%{box-shadow:0 0 12px 4px #e8b339;transform:scale(1.15)}}.k1{color:#cfd6dc}.k2{color:#6fdc8c}.k3{color:#6db8ff}.k4{color:#d79bff}.k5{color:#ffcf5c}.card{width:118px;min-height:64px}.ring{position:relative;width:320px;height:320px;margin:auto}.ring button{position:absolute;width:84px}@media(prefers-reduced-motion:reduce){.tc{animation:none!important}}";
  document.head.appendChild(css);
  box.innerHTML = '<div class="ta"><div id="tT"></div><div id="tL"></div><div id="tB"></div><div id="tR"></div><div id="tS"></div></div>';
  function $(i) { return box.querySelector("#" + i); }
  function put(id, h) { var e = $(id); if (e._h !== h) { e._h = h; e.innerHTML = h; } }
  function rnd(a) { return a[Math.random() * a.length | 0]; }
  function pick(lv) { var o = ODDS[lv], x = Math.random() * 100, i = 0; while (i < o.length - 1 && (x -= o[i]) >= 0) i++; return rnd(LIST.filter(function (d) { return d.cost === i + 1; })).n; }
  function roll() { S.shop = [0, 1, 2, 3, 4].map(function () { return pick(S.lv); }); }
  function xp(n) { S.xp += n; while (S.lv < 10 && S.xp >= NEED[S.lv]) { S.xp -= NEED[S.lv]; S.lv++; } }
  function drop() { S.items.push(Math.random() * 8 | 0); }
  function iname(i) { if (i < 8) return P[i][0]; i -= 8; return FULL[i]; }
  function join(a, b) { var x = Math.min(a, b), y = Math.max(a, b); return 8 + x * 8 - x * (x - 1) / 2 + y - x; }
  function parts(i) { if (i < 8) return [i]; for (var x = 0; x < 8; x++) for (var y = x; y < 8; y++) if (join(x, y) === i) return [x, y]; }
  function kind() { if (S.st === 1) return S.rd === 1 ? "chợ" : "quái"; return S.rd === 4 ? "chợ" : S.rd === 7 ? "quái" : "đấu"; }
  // Quái cho vòng 👾: không nằm trong cửa hàng, không có tộc hệ, chỉ đánh thường
  var MON = [["🐛 Bọ Lỗi", 1, 1], ["🐺 Sói Giấy", 2, 1], ["🐦 Quạ Ghim", 3, 3], ["🐸 Cóc Đá", 4, 1], ["🐲 Rồng Máy In", 5, 3]];
  MON.forEach(function (x) { D[x[0]] = { n: x[0], cost: x[1], k: x[2], o: 0, mon: true }; });
  function monsters() {
    var b = {}, i = Math.min(4, S.st - 1), n = [S.rd - 1, 4, 5, 3, 5][i];
    for (var j = 0; j < n; j++) { var x = i === 4 && j ? MON[3] : MON[i]; b[(x[2] === 3 ? 1 : 3) + "," + [3, 2, 4, 1, 5][j]] = { n: x[0], star: S.st > 5 ? 3 : S.st > 3 ? 2 : 1, items: [] }; }
    return b;
  }
  function count(map) { var seen = {}, o = [0, 0, 0, 0, 0, 0], k = o.slice(); Object.keys(map).forEach(function (p) { var n = map[p].n; if (!seen[n] && !D[n].mon) { seen[n] = 1; o[D[n].o]++; k[D[n].k]++; } }); return { o: o, k: k }; }
  function lvl(n) { return n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0; }
  function add(u, key, v) { if (key === "ad") u.ad *= v < 2 ? 1 + v : 1; else if (key === "as") u.as *= 1 + v; else if (key === "hp") u.hp += v; else u[key] += v; }
  function stats(p, en) {
    var d = D[p.n], c = 1 + .25 * (d.cost - 1), m = CLS[d.k][1] === 1, s = Math.pow(1.8, p.star - 1);
    var u = { n: p.n, star: p.star, en: en, rng: CLS[d.k][1], hp: (d.k === 0 ? 800 : m ? 650 : 500) * c * s, ad: (m ? 50 : 55) * c * Math.pow(1.5, p.star - 1), as: .7, ar: d.k === 0 ? 50 : 25, ap: 0, vamp: 0, crit: .25, mana: 0, regen: 0, sh: 0, mp: 0, cd: 0, stun: 0, dmg: 0, tank: 0, items: p.items || [] };
    u.items.forEach(function (i) { parts(i).forEach(function (q) { var x = P[q]; if (x[1] === "ad") u.ad += x[2] * (i < 8 ? 1 : 1.5); else add(u, x[1], x[2] * (i < 8 ? 1 : 1.5)); }); if (i >= 8) u.vamp += VAMP[iname(i)] || 0; });
    return u;
  }
  function team(map, en) {
    var n = count(map);
    return Object.keys(map).map(function (key) {
      var u = stats(map[key], en), d = D[u.n], rc = key.split(",").map(Number); u.r = rc[0]; u.c = rc[1];
      n.o.forEach(function (x, i) { var t = lvl(x); if (t) add(u, ORI[i][1], { ad: .15, mana: 3, regen: .012, as: .12, crit: .12, ar: 18 }[ORI[i][1]] * t * (d.o === i ? 2 : 1)); });
      var t = lvl(n.k[d.k]); if (t) add(u, CLS[d.k][2], { hp: 220, vamp: .1, crit: .15, as: .18, ap: .3, sh: .1 }[CLS[d.k][2]] * t);
      u.max = u.hp = Math.round(u.hp); u.sh *= u.max; return u;
    });
  }
  function foeBoard() { if (kind() === "quái") return monsters(); var b = {}, lv = Math.min(9, S.st * 2 - 1 + (S.rd > 3)), n = S.st === 1 ? S.rd - 1 : lv; while (Object.keys(b).length < n) { var name = pick(lv), k = D[name].k, row = k < 2 ? 3 : k === 2 ? 2 : rnd([0, 1]); b[row + "," + (Math.random() * 7 | 0)] = { n: name, star: S.st > 2 && Math.random() < (S.st - 2) * .18 ? 2 : 1, items: S.st > 2 && Math.random() < .25 ? [8 + (Math.random() * 36 | 0)] : [] }; } return b; }
  function dist(a, b) { var x = a.c - (a.r - (a.r & 1)) / 2 - b.c + (b.r - (b.r & 1)) / 2, z = a.r - b.r; return Math.max(Math.abs(x), Math.abs(z), Math.abs(x + z)); }
  function hit(a, t, raw, magic) { var v = raw * 100 / (100 + t.ar), ab = Math.min(t.sh, v); t.sh -= ab; t.hp -= v - ab; a.dmg += v; t.tank += v; t.mp += Math.min(10, v * .03); a.hp = Math.min(a.max, a.hp + v * a.vamp); }
  function act(a, time) {
    if (a.hp <= 0) return;
    a.cast = 0; a.mp += a.mana * .2; a.hp = Math.min(a.max, a.hp + a.max * a.regen * .2);
    if (a.stun > 0) { a.stun -= .2; return; } if ((a.cd -= .2) > 0) return;
    var live = S.f.filter(function (u) { return u.hp > 0; }), en = live.filter(function (u) { return u.en !== a.en; }).sort(function (x, y) { return dist(a, x) - dist(a, y); }), t = en[0]; if (!t) return;
    if (dist(a, t) > a.rng) {
      var best, bd = 99;
      for (var r = 0; r < 8; r++) for (var c = 0; c < 7; c++) { var h = { r: r, c: c }; if (dist(a, h) === 1 && !live.some(function (u) { return u.r === r && u.c === c; }) && dist(h, t) < bd) { best = h; bd = dist(h, t); } }
      if (best) { a.r = best.r; a.c = best.c; } a.cd = .4; return;
    }
    a.cd = 1 / a.as; var rage = time > 25 ? 2 : 1, k = D[a.n].k, c = D[a.n].cost, pw = (1 + a.ap) * rage * (1 + .4 * (a.star - 1));
    if (a.mp < 60 || D[a.n].mon) { hit(a, t, a.ad * rage * (Math.random() < a.crit ? 1.4 : 1)); a.mp += 10; return; }
    a.mp = 0; a.cast = 1;
    if (k === 0) { a.sh += a.max * .25 * (1 + a.ap); en.forEach(function (u) { if (dist(a, u) <= 1) u.stun = 1.5; }); }
    else if (k === 1) { hit(a, t, a.ad * 2.5 * pw); a.hp = Math.min(a.max, a.hp + a.max * .2); }
    else if (k === 2) hit(a, en.slice().sort(function (x, y) { return x.hp - y.hp; })[0], a.ad * 3.5 * pw);
    else if (k === 3) { a.as *= 1.3; hit(a, t, a.ad * 1.8 * pw); }
    else if (k === 4) en.forEach(function (u) { if (dist(t, u) <= 1) hit(a, u, (170 + 60 * c) * pw); });
    else live.filter(function (u) { return u.en === a.en; }).sort(function (x, y) { return x.hp / x.max - y.hp / y.max; }).slice(0, 2).forEach(function (u) { u.hp = Math.min(u.max, u.hp + (150 + 70 * c) * pw); });
  }
  function plan() {
    S.phase = "plan"; S.t = S.T = 30; S.f = null; S.sel = null;
    if (kind() === "chợ") {
      S.phase = "cho"; S.t = S.T = 15; S.ring = []; for (var i = 0; i < 9; i++) S.ring.push({ n: pick(Math.min(9, S.st * 2)), item: Math.random() * 8 | 0 });
      // người ít máu chọn trước
      S.pl.slice(1).forEach(function (q) { if (q.hp > 0 && q.hp < S.pl[0].hp) S.ring.splice(Math.random() * S.ring.length | 0, 1); });
    } else {
      var alive = S.pl.slice(1).filter(function (q) { return q.hp > 0; }); if (!alive.length) { S.phase = "over"; S.msg = "Kết thúc. Bạn đứng hạng 1!"; return render(); } S.opp = rnd(alive); S.foe = kind() === "đấu" && S.opp.id && S.opp.board ? mirror(S.opp.board) : foeBoard();
      if ((S.st === 2 && S.rd === 1) || (S.rd === 2 && (S.st === 3 || S.st === 4))) S.pick = AUG.slice().sort(function () { return Math.random() - .5; }).slice(0, 3);
    }
    render();
  }
  function next() { if (++S.rd > (S.st === 1 ? 4 : 7)) { S.st++; S.rd = 1; } plan(); }
  function take(i) { var x = S.ring[i], slot = S.bench.indexOf(null); if (slot >= 0) { S.bench[slot] = { n: x.n, star: 1, items: [x.item] }; merge(); } else S.items.push(x.item); S.msg = "Nhận " + x.n + " kèm " + iname(x.item) + "."; next(); }
  function fight() {
    share();
    if (S.pick) { S.pick[0][1](); S.pick = null; }
    S.phase = "fight"; S.t = S.T = 40; S.sel = null; S.f = team(S.board, false).concat(team(S.foe, true)); render();
  }
  function end() {
    var me = S.f.filter(function (u) { return !u.en && u.hp > 0; }).length, en = S.f.filter(function (u) { return u.en && u.hp > 0; }).length;
    var pvp = kind() === "đấu", win = me && !en, base = [0, 0, 2, 6, 7, 10, 12, 17][Math.min(7, S.st)], you = S.pl[0];
    if (!win) you.hp -= base + en;
    if (pvp) {
      if (win && !S.opp.id) S.opp.hp -= base + me;
      S.streak = win ? Math.max(1, S.streak + 1) : Math.min(-1, S.streak - 1);
      S.pl.slice(1).forEach(function (q) { if (!q.id && q !== S.opp && q.hp > 0 && Math.random() < .5) q.hp -= base + 1 + (Math.random() * 5 | 0); });
    } else { drop(); if (win) { drop(); if (S.st > 1) S.mag++; } }
    var s = Math.abs(S.streak), inc = (S.st === 1 ? 2 + S.rd / 2 | 0 : 5) + Math.min(5, S.gold / 10 | 0) + (s >= 5 ? 3 : s === 4 ? 2 : s >= 3 ? 1 : 0) + (win && pvp ? 1 : 0);
    share(); S.gold += inc; xp(2); if (!S.lock) roll(); S.lock = false;
    var rank = 1 + S.pl.filter(function (q) { return q.hp > you.hp; }).length, alive = S.pl.filter(function (q) { return q.hp > 0; }).length;
    S.msg = (win ? "Thắng" : "Thua") + ", nhận " + inc + " vàng.";
    if (you.hp <= 0 || alive < 2) { S.phase = "over"; S.msg = "Kết thúc. Bạn xếp hạng " + rank + "/" + S.pl.length + "."; render(); }
    else { S.phase = "kq"; S.t = S.T = 3; render(); }
  }
  var NET = null, lob = document.createElement("div"), room = null, code = "";
  function reset() {
    if (NET) { NET.close(); NET = null; }
    S = null; room = null; lobby();
  }
  function lobby(err) {
    box.querySelector(".ta").style.display = "none"; lob.hidden = false; if (!lob.parentNode) box.appendChild(lob);
    lob.className = "lob";
    var old = lob.querySelector("#tbots"), keep = room && old ? old.value : "";
    var opts = function (min, max) { var h = ""; for (var i = min; i <= max; i++) h += "<option" + (i === max ? " selected" : "") + ">" + i + "</option>"; return h; };
    lob.innerHTML = "<h2>Đấu Trường Ô Tính</h2>" + (room
      ? "<p>Mã phòng: <b>" + code + "</b></p><p>" + room.p.map(function (p) { return box.ownerDocument.createTextNode(p.n).textContent.replace(/</g, "&lt;"); }).join(", ") + " (" + room.p.length + "/8)</p>" + (room.me === 0 ? "<p>Số máy: <select id=tbots>" + opts(0, 8 - room.p.length) + "</select> <button id=tgo>Bắt đầu</button></p>" : "<p>Chờ chủ phòng bắt đầu…</p>") + "<button id=tleave>Rời phòng</button>"
      : "<p><b>Chơi với máy:</b> số máy <select id=tbots>" + opts(1, 7) + "</select> <button id=tsolo>Bắt đầu</button></p><p><b>Chơi với người:</b> <button id=tnew>Tạo phòng</button> <input id=tcode maxlength=4 placeholder='Mã phòng'> <button id=tjoin>Vào phòng</button></p>") + "<p class=err>" + (err || "") + "</p>";
    var sel = lob.querySelector("#tbots"); if (sel && keep && +keep <= 8 - (room ? room.p.length : 1)) sel.value = keep;
    var on = function (id, fn) { var e = lob.querySelector("#" + id); if (e) e.onclick = fn; };
    on("tsolo", function () { start(+lob.querySelector("#tbots").value, []); });
    on("tnew", function () { code = SS.newCode(); connect(true); });
    on("tjoin", function () { code = lob.querySelector("#tcode").value.trim().toUpperCase(); if (/^[A-Z0-9]{4}$/.test(code)) connect(false); else lobby("Mã phòng gồm 4 ký tự."); });
    on("tgo", function () { NET.send({ t: "start", bots: +lob.querySelector("#tbots").value }); });
    on("tleave", reset);
  }
  function connect(create) {
    NET = SS.wsConnect({ path: "/wsf/" + code,
      onOpen: function () { NET.send({ t: "join", create: create, token: SS.tok() }); create = false; },
      onMsg: function (m) {
        if (m.t === "err") { if (S) { S.msg = m.m; return; } return lobby(m.m); }
        if (m.me < 0) return watch(m);
        room = m;
        if (m.t === "start") return start(m.bots, m.p.filter(function (p, i) { return i !== m.me; }));
        if (!S) return lobby();
        S.pl.forEach(function (q) { var x = q.id && m.p[q.id - 1]; if (x) { q.hp = x.hp; q.board = x.board; } });
      },
      isEntered: function () { return !!room; }, onRetry: function () { setTimeout(function () { if (NET) connect(false); }, 1500); },
      onFail: function (t) { lobby(t); } });
  }
  function watch(m) {
    var d = document.getElementById("tspec");
    if (!d) { d = document.createElement("div"); d.id = "tspec"; d.style.cssText = "position:fixed;left:50%;top:80px;transform:translateX(-50%);width:min(520px,92vw);max-height:65vh;overflow:auto;z-index:18;background:var(--bg);color:var(--fg);border:1px solid var(--line);padding:10px;font:13px 'Segoe UI',sans-serif"; document.body.appendChild(d); }
    d.textContent = "";
    var x = document.createElement("button"); x.textContent = "Thoát xem"; x.onclick = function () { location.hash = ""; location.reload(); }; d.appendChild(x);
    m.p.forEach(function (p) {
      var row = document.createElement("p"), units = Object.keys(p.board || {}).map(function (k) { var u = p.board[k]; return "[" + u.n + " " + "★".repeat(u.star || 1) + "]"; });
      row.textContent = p.n + " · máu " + p.hp + " · " + (units.join(" ") || "chưa có quân"); d.appendChild(row);
    });
  }
  function share() { if (NET && S) NET.send({ t: "me", hp: S.pl[0].hp, board: S.board }); }
  function mirror(b) { var o = {}; for (var k in b) { var x = k.split(","); o[(7 - x[0]) + "," + (6 - x[1])] = { n: b[k].n, star: b[k].star, items: (b[k].items || []).slice(), en: true }; } return o; }
  function start(bots, humans) {
    lob.hidden = true; box.querySelector(".ta").style.display = "";
    S = { st: 1, rd: 1, gold: 0, lv: 1, xp: 0, streak: 0, extra: 0, board: {}, bench: [null, null, null, null, null, null, null, null, null], items: [], mag: 1, shop: [], foe: {}, tab: "dmg", msg: "Đi chợ: chọn một quân kèm mảnh đồ.", pl: ["Bạn"].concat(["Kế Toán", "Thủ Kho", "Trưởng Phòng", "Thực Tập", "Giám Đốc", "Lễ Tân", "Bảo Vệ"].slice(0, bots)).map(function (n) { return { n: n, hp: 100 }; }).concat(humans.map(function (p) { return { n: String(p.n).replace(/</g, "&lt;"), id: p.id, hp: 100 }; })) };
    roll(); plan();
  }
  function merge() {
    for (var again = true; again;) {
      again = false; var g = {};
      [S.board, S.bench].forEach(function (m) { Object.keys(m).forEach(function (k) { var u = m[k]; if (u && u.star < 3) (g[u.n + u.star] = g[u.n + u.star] || []).push([m, k, u]); }); });
      for (var x in g) if (g[x].length >= 3) { var a = g[x], u = a[0][2]; u.star++; a.slice(1, 3).forEach(function (q) { u.items = u.items.concat(q[2].items); if (q[0] === S.bench) S.bench[q[1]] = null; else delete S.board[q[1]]; }); S.items = S.items.concat(u.items.splice(3)); again = true; break; }
    }
  }
  function equip(u, idx) {
    var it = S.items[idx], j = u.items.findIndex(function (q) { return q < 8; }); if (it === undefined) return;
    if (it < 8 && j >= 0) u.items[j] = join(u.items[j], it); else if (u.items.length < 3) u.items.push(it); else return;
    S.items.splice(idx, 1);
  }
  function cell(u, attr, cls) {
    if (!u) return '<div class="tc ' + cls + '" ' + attr + "></div>";
    var hurt = u.max && u.prev > u.hp; if (u.max) u.prev = u.hp;
    return '<div class="tc ' + cls + (u.en ? " e" : "") + (u.cast ? " cast" : "") + (hurt ? " hurt" : "") + '" ' + attr + '><b class="k' + D[u.n].cost + '">' + u.n + "</b><br>" + "★".repeat(u.star) + " " + "▪".repeat((u.items || []).length) + '<i style="width:' + (u.max ? Math.max(0, u.hp / u.max * 100) : 100) + '%"></i><u style="width:' + (u.max ? Math.min(100, u.mp / .6) : 0) + '%"></u>' + (u.cast ? "<em>" + CLS[D[u.n].k][3] + "</em>" : "") + "</div>";
  }
  function top() {
    var n = S.st === 1 ? 4 : 7, h = "<b>Vòng " + S.st + "-" + S.rd + "</b> ";
    for (var r = 1; r <= n; r++) { var k = S.st === 1 ? (r === 1 ? "🛒" : "👾") : r === 4 ? "🛒" : r === 7 ? "👾" : "⚔"; h += '<span style="padding:0 4px;' + (r === S.rd ? "background:#e8b339;border-radius:4px" : "opacity:.6") + '">' + k + "</span>"; }
    var label = { plan: "Chuẩn bị", fight: "Giao tranh với " + (kind() === "đấu" ? S.opp.n : "quái"), cho: "Đi chợ", kq: "Kết quả", over: "Kết thúc" }[S.phase];
    put("tT", h + " &nbsp; " + label + " <b>" + Math.ceil(S.t) + 's</b><div class="tbar"><i style="width:' + S.t / S.T * 100 + '%"></i></div><div>' + S.msg + "</div>");
  }
  function info() {
    var s = S.sel, p = s && (s[0] === "h" ? S.board[s[1]] : s[0] === "b" ? S.bench[s[1]] : s[0] === "s" && S.shop[s[1]] ? { n: S.shop[s[1]], star: 1 } : s[0] === "e" ? S.foe[s[1]] : null);
    if (s && s[0] === "i") { var i = S.items[s[1]]; return i === undefined ? "" : "<p><b>" + iname(i) + "</b><br>" + parts(i).map(function (q) { return P[q][0] + ": +" + P[q][2] + " " + P[q][1]; }).join("<br>") + "<br>Bấm vào quân để gắn.</p>"; }
    if (!p) return "<p>Bấm một quân để xem kỹ năng.</p>";
    var d = D[p.n], u = stats(p), c = CLS[d.k];
    var live = S.f && s[0] !== "b" && s[0] !== "s" && S.f.filter(function (x) { return x.n === p.n && x.en === (s[0] === "e"); })[0];
    if (live) u = live;
    if (d.mon) return '<table class="uc"><caption>' + p.n + " " + "★".repeat(p.star) + "</caption><tr><th>Loại</th><td>Quái (chỉ đánh thường)</td></tr><tr><th>Máu</th><td>" + Math.round(u.max || u.hp) + "</td></tr><tr><th>Công</th><td>" + Math.round(u.ad) + "</td></tr><tr><th>Tầm</th><td>" + u.rng + "</td></tr></table>";
    function tr(k, v) { return "<tr><th>" + k + "</th><td>" + v + "</td></tr>"; }
    function bar(v, m, col) { return '<div class="mb"><i style="width:' + Math.max(0, Math.min(100, v / m * 100)) + "%;background:" + col + '"></i><span>' + Math.round(Math.max(0, v)) + " / " + Math.round(m) + "</span></div>"; }
    return '<table class="uc"><caption class="k' + d.cost + '">' + p.n + " " + "★".repeat(p.star) + "</caption>" + tr("Giá", d.cost + " vàng") + tr("Tộc", ORI[d.o][0] + " (" + ORI[d.o][2] + ")") + tr("Hệ", c[0]) + tr("Máu", bar(u.hp, u.max || u.hp, "#2e9e5b")) + tr("Năng lượng", bar(u.mp || 0, 60, "#2f7fd8")) + tr("Công", Math.round(u.ad)) + tr("Tốc đánh", u.as.toFixed(2)) + tr("Giáp", Math.round(u.ar)) + tr("Tầm", u.rng) + tr("Đồ", (p.items || []).map(iname).join(", ") || "không") + tr("Kỹ năng", "<b>" + c[3] + "</b><br>" + c[4]) + "</table>" + (live ? "" : "<small>Chỉ số gốc, chưa cộng tộc/hệ và đồ.</small>");
  }
  function right() {
    var h = S.pl.slice().sort(function (a, b) { return b.hp - a.hp; }).map(function (q, i) { return '<div style="display:flex;justify-content:space-between;' + (q === S.pl[0] ? "color:#e8b339;font-weight:700" : q.hp <= 0 ? "opacity:.4" : "") + '"><span>' + (i + 1) + ". " + q.n + "</span><span>♥ " + Math.max(0, q.hp | 0) + "</span></div>"; }).join("");
    h += '<p><button data-a2="dmg">Sát thương</button> <button data-a2="tank">Chịu đòn</button></p>';
    if (S.f) { var k = S.tab, l = S.f.filter(function (u) { return !u.en; }).sort(function (a, b) { return b[k] - a[k]; }), m = l[0] && l[0][k] || 1; h += l.map(function (u) { return "<div>" + u.n + " " + Math.round(u[k]) + '<div class="tbar"><i style="width:' + u[k] / m * 100 + '%;background:' + (k === "dmg" ? "#e8743b" : "#4aa3ff") + '"></i></div></div>'; }).join(""); }
    put("tR", h + info());
  }
  function board() {
    var h = "";
    if (S.phase === "cho") {
      h = '<p style="text-align:center">Chọn một quân trên vòng quay</p><div class="ring">' + S.ring.map(function (x, i) { var a = i / S.ring.length * 6.283; return '<button data-a2="c' + i + '" style="left:' + (118 + 118 * Math.cos(a)) + "px;top:" + (135 + 130 * Math.sin(a)) + 'px"><b class="k' + D[x.n].cost + '">' + x.n + "</b><br>" + iname(x.item) + "</button>"; }).join("") + "</div>";
    } else {
      var at = {}; if (S.f) S.f.forEach(function (u) { if (u.hp > 0) at[u.r + "," + u.c] = u; }); else { for (var k in S.foe) at[k] = { n: S.foe[k].n, star: S.foe[k].star, items: S.foe[k].items, en: true }; for (var m in S.board) at[m] = S.board[m]; }
      for (var r = 0; r < 8; r++) { h += '<div class="tr' + (r % 2 ? " o" : "") + '">' + (r % 2 ? "<span></span>" : ""); for (var c = 0; c < 7; c++) { var key = r + "," + c; h += cell(at[key], (r > 3 ? 'data-h="' : 'data-e="') + key + '"', (r > 3 ? "me" : "") + (S.sel && S.sel[0] === "h" && S.sel[1] === key ? " on" : "")); } h += "</div>"; }
    }
    h += "<div style='display:grid;grid-template-columns:repeat(9,1fr);gap:2px;margin-top:6px'>" + S.bench.map(function (u, i) { return cell(u, 'data-b="' + i + '"', S.sel && S.sel[0] === "b" && +S.sel[1] === i ? "on" : ""); }).join("") + "</div>";
    if (S.pick) h = "<p style='text-align:center'>Chọn lõi: " + S.pick.map(function (a, i) { return '<button data-a2="a' + i + '">' + a[0] + "</button> "; }).join("") + "</p>" + h;
    put("tB", h);
  }
  function render() {
    top(); board(); right();
    var n = count(S.board), line = function (name, x, note) { return x ? '<div style="' + (x < 2 ? "opacity:.5" : "font-weight:700") + '" title="' + note + '">' + name + " " + x + "/" + (x < 2 ? 2 : x < 4 ? 4 : 6) + "</div>" : ""; };
    put("tL", "<b>Tộc và hệ</b>" + ORI.map(function (o, i) { return line(o[0], n.o[i], "Tăng " + o[2]); }).join("") + CLS.map(function (c, i) { return line(c[0], n.k[i], "Cường hóa " + c[0]); }).join("") + "<p><b>Kho đồ</b></p><p><button data-a2='mag' title='Chọn quân rồi bấm để tháo hết đồ. Dùng 1 lần là mất.'" + (S.mag ? "" : " style='filter:grayscale(1)'") + ">🧲 Nam châm hoàn kim ×" + S.mag + "</button></p>" + S.items.map(function (it, i) { return '<button data-a2="i' + i + '">' + iname(it) + "</button> "; }).join(""));
    put("tS", '<div><div>Cấp ' + S.lv + ", XP " + S.xp + "/" + (NEED[S.lv] || "max") + "<br>Quân " + Object.keys(S.board).length + "/" + (S.lv + S.extra) + "<br>Vàng <b class='k5'>" + S.gold + "</b>, tỉ lệ " + ODDS[S.lv].join("/") + '%</div><button data-a2="xp">Mua XP 4 (F)</button> <button data-a2="roll">Đổi 2 (D)</button></div>' + S.shop.map(function (x, i) { return x ? '<button class="card" data-a2="s' + i + '"><b class="k' + D[x].cost + '">' + x + "</b><br>" + ORI[D[x].o][0] + ", " + CLS[D[x].k][0] + "<br>" + D[x].cost + " vàng</button>" : '<span class="card"></span>'; }).join("") + '<div><button data-a2="lock">' + (S.lock ? "🔒 Đã khóa" : "🔓 Khóa") + '</button><br><button data-a2="sell">Bán (E)</button><br><button data-a2="new">Chơi lại</button></div>');
  }
  function cmd(a) {
    var fighting = S.phase === "fight", n = +a.slice(1);
    if (a === "new") return reset();
    if (a === "dmg" || a === "tank") { S.tab = a; return right(); }
    if (S.phase === "over") return;
    if (a === "mag") {
      var z = S.sel && "hb".indexOf(S.sel[0]) >= 0 ? (S.sel[0] === "h" ? S.board : S.bench)[S.sel[1]] : null;
      if (!S.mag) S.msg = "Bạn đã hết Nam châm hoàn kim.";
      else if (!z || !(z.items || []).length) S.msg = "Hãy bấm chọn một quân đang có đồ rồi mới dùng nam châm.";
      else if (fighting && S.sel[0] === "h") S.msg = "Không tháo được đồ của quân đang giao tranh.";
      else { S.mag--; S.items = S.items.concat(z.items); z.items = []; S.msg = "Đã tháo đồ của " + z.n + " về kho. Mất 1 nam châm."; }
      return render();
    }
    if (a[0] === "c" && S.phase === "cho") return take(n);
    if (a === "roll" && S.gold >= 2) { S.gold -= 2; roll(); }
    else if (a === "xp" && S.gold >= 4 && S.lv < 10) { S.gold -= 4; xp(4); }
    else if (a === "lock") S.lock = !S.lock;
    else if (/^a\d/.test(a) && S.pick) { S.pick[n][1](); S.pick = null; }
    else if (/^s\d/.test(a)) { var x = S.shop[n], slot = S.bench.indexOf(null); if (x && slot >= 0 && S.gold >= D[x].cost) { S.gold -= D[x].cost; S.bench[slot] = { n: x, star: 1, items: [] }; S.shop[n] = null; merge(); } }
    else if (/^i\d/.test(a)) S.sel = ["i", n];
    else if (a === "sell" && S.sel && "hb".indexOf(S.sel[0]) >= 0 && !(fighting && S.sel[0] === "h")) { var m = S.sel[0] === "h" ? S.board : S.bench, u = m[S.sel[1]]; if (u) { var c = D[u.n].cost; S.gold += c * Math.pow(3, u.star - 1) - (c > 1 && u.star > 1 ? 1 : 0); S.items = S.items.concat(u.items); if (m === S.board) delete m[S.sel[1]]; else m[S.sel[1]] = null; S.sel = null; } }
    render();
  }
  function tap(z, k) {
    if (z === "e" || (S.phase === "fight" && z === "h")) { S.sel = [z, k]; return render(); }
    var M = function (q) { return q === "h" ? S.board : S.bench; }, y = M(z)[k] || null, s = S.sel;
    if (s && s[0] === "i") { if (y) equip(y, s[1]); S.sel = y ? [z, k] : null; }
    else if (s && (s[0] === "b" || (s[0] === "h" && S.phase !== "fight")) && M(s[0])[s[1]] && !(s[0] === z && s[1] === k)) {
      var x = M(s[0])[s[1]];
      if (z === "h" && s[0] === "b" && !y && Object.keys(S.board).length >= S.lv + S.extra) S.msg = "Đã đủ số quân theo cấp.";
      else { [[z, k, x], [s[0], s[1], y]].forEach(function (q) { if (q[2]) M(q[0])[q[1]] = q[2]; else if (q[0] === "h") delete S.board[q[1]]; else S.bench[q[1]] = null; }); merge(); }
      S.sel = null;
    } else S.sel = y ? [z, k] : null;
    render();
  }
  box.addEventListener("pointerdown", function (e) {
    var b = e.target.closest("[data-a2],[data-h],[data-b],[data-e]"); if (!b) return;
    var a = b.getAttribute("data-a2"); if (a) return cmd(a);
    ["h", "b", "e"].some(function (z) { var k = b.getAttribute("data-" + z); if (k !== null) { tap(z, k); return true; } });
  });
  box.addEventListener("pointerover", function (e) { var b = e.target.closest("button.card"); if (b && S.phase === "plan") { S.sel = S.sel && S.sel[0] !== "s" ? S.sel : ["s", +b.getAttribute("data-a2").slice(1)]; right(); } });
  document.addEventListener("keydown", function (e) { if (!S || box.classList.contains("hidden") || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest("input,textarea"))) return; var a = { d: "roll", f: "xp", e: "sell" }[e.key.toLowerCase()]; if (a) cmd(a); });
  // Đồng hồ chung; tạm dừng khi rời sheet
  setInterval(function () {
    if (!S || S.phase === "over" || (box.classList.contains("hidden") && !NET)) return;
    S.t = Math.max(0, S.t - .2);
    if (S.phase === "fight") {
      var time = S.T - S.t; S.f.forEach(function (u) { act(u, time); });
      var me = S.f.some(function (u) { return !u.en && u.hp > 0; }), en = S.f.some(function (u) { return u.en && u.hp > 0; });
      if (!me || !en || !S.t) return end(); top(); board(); right();
    } else if (!S.t) { if (S.phase === "plan") fight(); else if (S.phase === "cho") take(Math.random() * S.ring.length | 0); else next(); }
    else top();
  }, 200);
  // Sổ tay: tra cứu tướng theo tộc + luật + tỉ lệ (lấy thẳng từ dữ liệu game)
  var bk = document.createElement("div"), bb = document.createElement("button");
  bb.textContent = "📒 Sổ tay tướng & luật"; bb.style.cssText = "display:block;margin:0 auto 6px";
  box.insertBefore(bb, box.firstChild); box.insertBefore(bk, bb.nextSibling); bk.id = "tbk"; bk.hidden = true;
  css.textContent += "#tbk{background:#fff;color:#222;padding:8px;max-width:1100px;margin:0 auto 6px;overflow:auto;max-height:70vh;animation:tin .25s}#tbk table{border-collapse:collapse;width:100%;margin-bottom:10px}#tbk td,#tbk th{border:1px solid #d0d7de;padding:3px 6px;text-align:left}#tbk th{background:#e2efda}#tbk tbody tr:hover{background:#fff2cc}@keyframes tin{from{opacity:0;transform:translateY(-6px)}}#tftov button{transition:transform .15s,box-shadow .15s}#tftov button:hover{transform:translateY(-2px);box-shadow:0 3px 8px #0008}@media(prefers-reduced-motion:reduce){#tftov *{animation:none!important;transition:none!important}}";
  function row(a, tag) { tag = tag || "td"; return "<tr><" + tag + ">" + a.join("</" + tag + "><" + tag + ">") + "</" + tag + "></tr>"; }
  css.textContent += ".uc{width:100%;border-collapse:collapse;background:#fff;color:#222}.uc caption{background:#217346;font-weight:700;padding:4px}.uc th,.uc td{border:1px solid #d0d7de;padding:2px 4px;text-align:left;vertical-align:top}.uc th{background:#e2efda;font-weight:600}.mb{position:relative;background:#e5e7eb;min-width:80px;text-align:center}.mb i{position:absolute;left:0;top:0;bottom:0;opacity:.45}.mb span{position:relative}#tftov .tc i,#tftov .tc u{transition:width .15s}.tc em{position:absolute;left:0;right:0;top:0;background:#e8b339;color:#222;font:bold 9px sans-serif}.tc.hurt{animation:tsh .2s}.tc.cast{animation:tfc .4s}@keyframes tsh{25%{transform:translateX(-2px);filter:brightness(1.8)}75%{transform:translateX(2px)}}";
  css.textContent += "#tftov{background:#0b1220;color:#fff;font-size:13px}#tftov button{background:#1d4ed8;border-color:#93c5fd;font-weight:600}#tftov .tc{background:#24415f;border:2px solid #8fb8e0;color:#fff;font-size:11px;font-weight:700}#tftov .tc.me{background:#1d5c4f;border-color:#6ee7b7}#tftov .tc.e{background:#5b2333;border-color:#ff8080}#tftov .tc.on{outline:3px solid #ffe14d}#tftov .tc b{text-shadow:0 1px 2px #000}#tftov .k1{color:#fff}#tftov .k2{color:#7dffa0}#tftov .k3{color:#8fd0ff}#tftov .k4{color:#f0b8ff}#tftov .k5{color:#ffe14d}#tftov [style*=opacity]{opacity:.9!important}#tftov .uc,#tftov #tbk{color:#111}#tftov .uc caption{background:#14532d}#tftov .lob{max-width:560px;margin:20px auto;padding:16px;background:#1e293b;border:2px solid #60a5fa;border-radius:10px;text-align:center}#tftov select,#tftov input{padding:4px;font:inherit}";
  css.textContent += "#tftov .uc th,#tftov .uc td,#tftov #tbk th,#tftov #tbk td{color:#000!important;font:600 13px/1.35 'Segoe UI',Arial,sans-serif;white-space:normal;overflow:visible;height:auto;position:static;width:auto;min-width:0;max-width:none;border:1px solid #8a9199;text-align:left;cursor:default}#tftov .uc th,#tftov #tbk th{background:#c6e0b4!important}#tftov .uc td,#tftov #tbk td{background:#fff!important}#tftov .uc th{width:78px}#tftov .uc caption{color:#fff!important;font-size:14px}#tftov #tbk tbody tr:hover td{background:#fff2cc!important}";
  function book() {
    var h = "<h3>Luật chơi</h3><ul><li>8 người (bạn và 7 máy). Hết máu là bị loại, người trụ lại cuối cùng thắng.</li><li>Thua trận: mất máu theo giai đoạn cộng số quân địch còn sống.</li><li>Giai đoạn 1: vòng 1 đi chợ, còn lại đánh quái. Từ giai đoạn 2: vòng 4 đi chợ, vòng 7 đánh quái, còn lại đấu người.</li><li>3 tướng giống nhau ghép lên 1 sao. Tộc và hệ kích hoạt ở mốc 2 / 4 / 6.</li><li>Tướng tích đủ 60 năng lượng thì dùng chiêu (+10 mỗi đòn đánh).</li><li>Vàng: thu nhập cơ bản, lãi 1 mỗi 10 vàng (tối đa 5), thưởng chuỗi thắng/thua, +1 khi thắng đấu người.</li><li>Mảnh trang bị rớt ngẫu nhiên đều, mỗi loại 1/8; vòng quái rớt 1 mảnh, thắng được 2. Nam châm hoàn kim: có sẵn 1, thắng quái từ giai đoạn 2 được thêm 1; chọn quân rồi bấm để tháo hết đồ, dùng xong là mất. Hai mảnh ghép thành một đồ.</li></ul>";
    h += "<h3>Tỉ lệ ra tướng trong cửa hàng</h3><table><thead>" + row(["Cấp", "1 vàng", "2 vàng", "3 vàng", "4 vàng", "5 vàng"], "th") + "</thead><tbody>";
    ODDS.forEach(function (o, l) { if (l) h += row([l, 0, 1, 2, 3, 4].map(function (x, i) { return i ? (o[x] || 0) + "%" : x; })); });
    h += "</tbody></table>";
    ORI.forEach(function (o, oi) {
      h += "<h3>Tộc " + o[0] + " (tăng " + o[2] + ")</h3><table><thead>" + row(["Tướng", "Hệ", "Giá", "Máu 1★/2★/3★", "Công", "Tầm", "Giáp", "Năng lượng", "Kỹ năng"], "th") + "</thead><tbody>";
      LIST.filter(function (d) { return d.o === oi; }).sort(function (a, b) { return a.cost - b.cost; }).forEach(function (d) {
        var s = [1, 2, 3].map(function (n) { return stats({ n: d.n, star: n }, false); }), k = CLS[d.k];
        h += row([d.n, k[0], d.cost, s.map(function (x) { return Math.round(x.hp); }).join(" / "), Math.round(s[0].ad), s[0].rng, s[0].ar, 60, "<b>" + k[3] + "</b>: " + k[4]]);
      });
      h += "</tbody></table>";
    });
    return h;
  }
  bb.onclick = function () { if (!bk.innerHTML) bk.innerHTML = book(); bk.hidden = !bk.hidden; };
  window.TFT = { show: function (v) { box.classList.toggle("hidden", !v); if (v && !S && !NET) reset(); } };
})();
