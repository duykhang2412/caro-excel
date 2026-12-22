// Sheet10: AutoGrid theo TFT Set 19 "Prismatic Tour" (chỉ số được rút gọn). Đấu với máy.
(function () {
  // Tên,giá,vị trí(f đầu|m giữa|b sau),tộc/hệ
  var C = ("Elise,1,f,IS FM;Gnar,1,b,PK TS;Katarina,1,m,CL SL;Kayn,1,m,HS SL;Kennen,1,f,TD BG;Kobuko,1,f,HP FM;Lillia,1,f,KD BG;Neeko,1,b,KD EN PD;Olaf,1,f,PK RK JG;Sett,1,f,HS FM;Taric,1,f,BP JG;Varus,1,b,RK EN;Yunara,1,b,IS SW;Ziggs,1,b,HP AR SW;Zoe,1,b,BP AR;" +
    "Annie,2,f,IS AR JG;Ashe,2,b,BP SW;Camille,2,m,RK SL;Ezreal,2,b,HS EN;Gragas,2,f,KD JG;Illaoi,2,f,IL FM;Jax,2,m,BG SW;Karthus,2,b,PK AR;Lucian,2,b,JZ HM EN;Lux,2,b,IS PD;Nasus,2,b,CL BG;Qiyana,2,m,TD RN;Renekton,2,f,BP FM;Samira,2,b,CL RN TS;Tristana,2,b,HP HM;" +
    "Amumu,3,f,;Bard,3,b,JZ SW;Braum,3,f,IL JG;Briar,3,m,IS SL;Draven,3,b,IL TS;Ekko,3,f,TD JG PD;Galio,3,f,JZ FM;Senna,3,b,TD HM;Swain,3,f,RK AR FM;Viego,3,m,PK SL;" +
    "Ahri,4,b,KD;Aurora,4,b,IS RN;Jinx,4,b,IS HM;Kayle,4,b,PK SW;Leona,4,f,KD BG;Thresh,4,f,CL FM;Yasuo,4,m,TD SL;Yone,4,m,HS SL;Zac,4,f,BP JG;" +
    "Akali,5,m,TD KD;Aphelios,5,b,HS;Janna,5,b,PD;Mordekaiser,5,m,PK;Pyke,5,m,RK RN;Taliyah,5,b,BP EN;Vi,5,m,JG;Zeri,5,b,SW").split(";").map(function (s) { var a = s.split(","); return { n: a[0], cost: +a[1], pos: a[2], tr: a[3] ? a[3].split(" ") : [] }; });
  var D = {}; C.forEach(function (c) { D[c.n] = c; });
  // mã: [tên, mốc, chỉ số, giá trị theo mốc, phần đồng đội được hưởng]
  var T = { HS: ["Heartsteel", [1, 3, 5], "ad", [.08, .25, .45], .4], PK: ["Pentakill", [3, 5, 7], "ad", [.2, .4, .7], 0], KD: ["K/DA", [3, 5, 7], "sh", [.12, .25, .4], 0], BP: ["Beach Pop", [3, 5, 7], "regen", [.015, .03, .05], 0], IS: ["Ionic Spark", [3, 5, 7], "hp", [200, 400, 700], 0], RK: ["Rock", [3, 5, 7], "vamp", [.12, .2, .3], 0], TD: ["True Damage", [3, 5], "amp", [.18, .35], 0], HP: ["Hyperpop", [2, 3, 4], "as", [.2, .35, .5], 0], IL: ["Illbeats", [2, 3, 4], "ar", [25, 40, 60], .5], JZ: ["Jazz", [2, 3, 4], "amp", [.08, .14, .2], 1],
    AR: ["Arcanist", [2, 4, 6], "ap", [.3, .65, 1], .4], BG: ["Bodyguard", [2, 4, 6], "ar", [30, 60, 100], .4], FM: ["Frontman", [2, 4, 6], "hp", [250, 500, 850], .4], JG: ["Juggernaut", [2, 4, 6], "dr", [.15, .25, .35], 0], SL: ["Slayer", [2, 4, 6], "vamp", [.12, .2, .3], 0], SW: ["Swiftstriker", [2, 3, 4, 5], "as", [.15, .25, .35, .5], .5], RN: ["Renegade", [2, 3, 4, 5], "crit", [.2, .3, .4, .55], 0], PD: ["Prodigy", [2, 3, 4, 5], "mana", [3, 5, 7, 10], .5], HM: ["Hitmaker", [2, 4], "ad", [.25, .55], 0], EN: ["Encore", [2, 4], "enc", [.4, .8], 0], CL: ["Classical", [2, 4, 6], "amp", [.12, .22, .35], 0], TS: ["Trickshot", [2, 3, 4], "enc", [.3, .45, .6], 0] };
  var AUG = [["Lợi tức: +12 vàng", function () { S.gold += 12; }], ["Tri thức: +12 XP", function () { xp(12); }], ["Bền bỉ: đội +200 máu", function () { S.aug.hp += 200; }], ["Cuồng nộ: đội +15% tốc đánh", function () { S.aug.as += .15; }], ["Sức mạnh: đội +15% công", function () { S.aug.ad += .15; }], ["Hút máu: đội +10%", function () { S.aug.vamp += .1; }]];
  var NEED = [0, 0, 2, 6, 10, 20, 36, 60, 68, 68], ODDS = [[100], [100], [100], [75, 25], [55, 30, 15], [45, 33, 20, 2], [30, 40, 25, 5], [19, 30, 40, 10, 1], [15, 20, 32, 30, 3], [10, 17, 25, 33, 15], [5, 10, 20, 40, 25]];
  var S, timer, box = document.createElement("div"); box.className = "wrap hidden"; box.id = "tftov"; document.getElementById("main").appendChild(box);
  var css = document.createElement("style");
  css.textContent = "#tftov{padding:10px;font-size:12px}.tf{max-width:640px;margin:auto}.tf button{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:4px;padding:5px 8px;cursor:pointer}.tfr{display:grid;grid-template-columns:repeat(7,1fr) .5fr;gap:2px;margin-bottom:2px}.tfr.o{grid-template-columns:.5fr repeat(7,1fr)}.tfc{height:48px;background:var(--band);border:1px solid var(--line);border-radius:12px;overflow:hidden;text-align:center;position:relative;cursor:pointer;font-size:10px}.tfc.me{background:var(--sel)}.tfc.on{outline:2px solid var(--g)}.tfc.e{border-color:#c33}.tfc.cast{animation:tfc .35s}.tfc i{display:block;height:4px;background:#2a9d4a}.tfc.e i{background:#c33}.tfc u{display:block;height:2px;background:#3b82f6}.tfc em{position:absolute;right:3px;top:0;font-weight:700;animation:tfu .5s forwards}@keyframes tfc{50%{box-shadow:0 0 12px 4px gold;transform:scale(1.12)}}@keyframes tfu{to{transform:translateY(14px);opacity:.2}}@media(prefers-reduced-motion:reduce){.tfc,.tfc em{animation:none!important}}";
  document.head.appendChild(css);
  function rnd(a) { return a[Math.random() * a.length | 0]; }
  function mk(n, star) { return { n: n, star: star || 1 }; }
  function pickCost(lv) { var o = ODDS[lv], x = Math.random() * 100, i = 0; while (i < o.length - 1 && (x -= o[i]) >= 0) i++; return i + 1; }
  function roll() { S.shop = [0, 1, 2, 3, 4].map(function () { var k = pickCost(S.lv); return rnd(C.filter(function (c) { return c.cost === k; })).n; }); }
  function xp(n) { S.xp += n; while (S.lv < 10 && S.xp >= NEED[S.lv]) { S.xp -= NEED[S.lv]; S.lv++; } }
  function foes() { var e = {}, lv = Math.min(8, 1 + Math.ceil(S.round / 2.5)), n = Math.min(lv, S.round); while (Object.keys(e).length < n) { var k = pickCost(lv), c = rnd(C.filter(function (x) { return x.cost === k; })); var row = c.pos === "f" ? 3 : c.pos === "m" ? 2 : rnd([0, 1]); e[row + "," + (Math.random() * 7 | 0)] = mk(c.n, S.round > 8 && Math.random() < (S.round - 8) / 15 ? 2 : 1); } return e; }
  function traits(map) { var seen = {}, c = {}; Object.keys(map).forEach(function (k) { var n = map[k].n; if (seen[n]) return; seen[n] = 1; D[n].tr.forEach(function (t) { c[t] = (c[t] || 0) + 1; }); }); return c; }
  function tier(t, n) { return T[t][1].filter(function (b) { return n >= b; }).length - 1; }
  function units(map, en) {
    var tc = traits(map);
    return Object.keys(map).map(function (k) {
      var p = map[k], d = D[p.n], rc = k.split(",").map(Number), f = d.pos === "f", c = 1 + .22 * (d.cost - 1);
      var u = { n: p.n, star: p.star, en: en, r: rc[0], c: rc[1], hp: (f ? 700 : 500) * c, ad: (f ? 45 : 55) * c * Math.pow(1.5, p.star - 1), rng: f || d.pos === "m" ? 1 : 4, as: .7, ar: f ? 45 : 20, ap: 0, vamp: 0, crit: .25, mana: 0, dr: 0, sh: 0, amp: 0, enc: 0, regen: 0, mp: 0, cd: 0, stun: 0 };
      for (var t in tc) { var i = tier(t, tc[t]); if (i < 0) continue; var x = T[t], v = x[3][i] * (d.tr.indexOf(t) >= 0 ? 1 : x[4]); u[x[2]] += x[2] === "as" ? u.as * v : x[2] === "ad" ? u.ad * v : v; }
      if (!en) { u.hp += S.aug.hp; u.as *= 1 + S.aug.as; u.ad *= 1 + S.aug.ad; u.vamp += S.aug.vamp; }
      u.hp = u.max = Math.round(u.hp * Math.pow(1.8, p.star - 1)); u.sh *= u.max; return u;
    });
  }
  function dist(a, b) { var x = a.c - (a.r - (a.r & 1)) / 2 - b.c + (b.r - (b.r & 1)) / 2, z = a.r - b.r; return Math.max(Math.abs(x), Math.abs(z), Math.abs(x + z)); }
  function hit(a, t, raw, magic) {
    var v = raw * (1 + a.amp) * 100 / (100 + (magic ? t.ar * .7 : t.ar)) * (1 - t.dr), ab = Math.min(t.sh, v);
    t.sh -= ab; t.hp -= v - ab; t.fx = -Math.round(v); t.mp += Math.min(42, raw * .01 + v * .03);
    if (a.vamp) a.hp = Math.min(a.max, a.hp + v * a.vamp);
  }
  function step(a, all, time) {
    if (a.hp <= 0) return;
    a.mp += a.mana * .2; a.hp = Math.min(a.max, a.hp + a.max * a.regen * .2);
    if (a.stun > 0) { a.stun -= .2; return; }
    if ((a.cd -= .2) > 0) return;
    var en = all.filter(function (u) { return u.en !== a.en && u.hp > 0; }).sort(function (x, y) { return dist(a, x) - dist(a, y); }), t = en[0]; if (!t) return;
    if (dist(a, t) > a.rng) {
      var best = null, bd = dist(a, t) + .5;
      for (var r = 0; r < 8; r++) for (var c = 0; c < 7; c++) { var h = { r: r, c: c }; if (dist(a, h) === 1 && !all.some(function (u) { return u.hp > 0 && u.r === r && u.c === c; }) && dist(h, t) < bd) { best = h; bd = dist(h, t); } }
      if (best) { a.r = best.r; a.c = best.c; } a.cd = .4; return;
    }
    a.cd = 1 / a.as; var rage = time > 25 ? 2 : 1;
    if (a.mp >= 60) {
      a.mp = 0; a.cast = 1; var pow = (1 + a.ap) * (1 + a.enc) * Math.pow(1.5, a.star - 1) * (1 + .3 * D[a.n].cost) * rage;
      if (D[a.n].pos === "f") { a.sh += a.max * .2 * (1 + a.ap); hit(a, t, 100 * pow, true); t.stun = 1; }
      else en.filter(function (u) { return dist(t, u) <= 1; }).forEach(function (u) { hit(a, u, (u === t ? 240 : 120) * pow, true); });
    } else { hit(a, t, a.ad * (Math.random() < a.crit ? 1.4 : 1) * rage, false); a.mp += 10; }
  }
  function fight() {
    if (S.f || !Object.keys(S.board).length || S.hp <= 0 || S.ai <= 0 || S.pick) return;
    var all = units(S.board, false).concat(units(S.foe, true)), time = 0; S.f = all; S.sel = null;
    timer = setInterval(function () {
      time += .2; all.forEach(function (u) { step(u, all, time); });
      var me = all.filter(function (u) { return !u.en && u.hp > 0; }).length, en = all.filter(function (u) { return u.en && u.hp > 0; }).length;
      if (!me || !en || time >= 40) end(me, en); else render();
    }, 200);
  }
  function end(me, en) {
    clearInterval(timer); S.f = null;
    var stage = Math.min(6, Math.floor((S.round - 1) / 5)), base = [0, 2, 6, 7, 10, 12, 17][stage], win = me && !en, lose = en && !me;
    if (!win) S.hp -= base + en; if (!lose) S.ai -= base + me;
    S.streak = win ? Math.max(1, S.streak + 1) : lose ? Math.min(-1, S.streak - 1) : 0;
    var s = Math.abs(S.streak), inc = 5 + Math.min(5, Math.floor(S.gold / 10)) + (s >= 5 ? 3 : s === 4 ? 2 : s >= 2 ? 1 : 0) + (win ? 1 : 0);
    S.gold += inc; S.msg = (win ? "Thắng" : lose ? "Thua" : "Hòa") + " vòng " + S.round + ", nhận " + inc + " vàng.";
    S.round++; xp(2); if (!S.lock) roll(); S.lock = false; S.foe = foes();
    if (S.round === 3 || S.round === 8 || S.round === 13) S.pick = AUG.slice().sort(function () { return Math.random() - .5; }).slice(0, 3);
    if (S.hp <= 0 || S.ai <= 0) S.msg = S.hp > S.ai ? "Bạn chiến thắng!" : "Bạn đã bị loại.";
    render();
  }
  function reset() {
    clearInterval(timer);
    S = { hp: 100, ai: 100, gold: 4, lv: 1, xp: 0, round: 1, streak: 0, board: {}, bench: [], shop: [], aug: { hp: 0, as: 0, ad: 0, vamp: 0 }, msg: "Mua tướng, đặt lên 4 hàng dưới rồi bấm Giao tranh." };
    for (var i = 0; i < 9; i++) S.bench.push(null); roll(); S.foe = foes();
  }
  function merge() {
    for (var again = true; again;) {
      again = false; var g = {};
      [S.board, S.bench].forEach(function (m) { Object.keys(m).forEach(function (k) { var u = m[k]; if (u && u.star < 3) (g[u.n + u.star] = g[u.n + u.star] || []).push([m, k]); }); });
      for (var x in g) if (g[x].length >= 3) { var a = g[x], u = a[0][0][a[0][1]]; u.star++; a.slice(1, 3).forEach(function (q) { if (q[0] === S.bench) S.bench[q[1]] = null; else delete S.board[q[1]]; }); again = true; break; }
    }
  }
  function btn(a, label, extra) { return '<button data-a2="' + a + '" ' + (extra || "") + ">" + label + "</button> "; }
  function cell(u, attr, cls) {
    if (!u) return '<div class="tfc ' + cls + '" ' + attr + "></div>";
    var h = '<div class="tfc ' + cls + (u.en ? " e" : "") + (u.cast ? " cast" : "") + '" ' + attr + ' title="' + D[u.n].tr.map(function (t) { return T[t][0]; }).join(", ") + '"><b>' + u.n + "</b><br>" + "★".repeat(u.star) + (u.max ? '<i style="width:' + Math.max(0, u.hp / u.max * 100) + '%"></i><u style="width:' + Math.min(100, u.mp / .6) + '%"></u>' : "") + (u.fx ? "<em>" + u.fx + "</em>" : "") + "</div>";
    u.fx = 0; u.cast = 0; return h;
  }
  function render() {
    var at = {}; if (S.f) S.f.forEach(function (u) { if (u.hp > 0) at[u.r + "," + u.c] = u; });
    else { Object.keys(S.foe).forEach(function (k) { var u = S.foe[k]; at[k] = { n: u.n, star: u.star, en: true }; }); for (var k in S.board) at[k] = S.board[k]; }
    var h = '<div class="tf"><p><b>Vòng ' + S.round + "</b>, máu bạn " + Math.max(0, S.hp) + ", máu máy " + Math.max(0, S.ai) + ", vàng " + S.gold + ", cấp " + S.lv + " (" + S.xp + "/" + (NEED[S.lv] || "tối đa") + " XP), quân " + Object.keys(S.board).length + "/" + S.lv + "</p><p>" + S.msg + "</p>";
    if (S.pick) h += "<p><b>Chọn lõi:</b> " + S.pick.map(function (a, i) { return btn("aug" + i, a[0]); }).join("") + "</p>";
    for (var r = 0; r < 8; r++) { h += '<div class="tfr' + (r % 2 ? " o" : "") + '">' + (r % 2 ? "<span></span>" : ""); for (var c = 0; c < 7; c++) { var key = r + "," + c; h += cell(at[key], 'data-h="' + key + '"', (r > 3 ? "me" : "") + (S.sel && S.sel[0] === "h" && S.sel[1] === key ? " on" : "")); } h += "</div>"; }
    h += "<p>Hàng chờ</p><div style='display:grid;grid-template-columns:repeat(9,1fr);gap:2px'>" + S.bench.map(function (u, i) { return cell(u, 'data-b="' + i + '"', S.sel && S.sel[0] === "b" && +S.sel[1] === i ? "on" : ""); }).join("") + "</div><p>Cửa hàng</p><p>" + S.shop.map(function (n, i) { return n ? btn("buy" + i, "<b>" + n + "</b> " + D[n].cost + " vàng<br>" + D[n].tr.map(function (t) { return T[t][0]; }).join(", ")) : ""; }).join("") + "</p><p>" + btn("fight", "⚔ Giao tranh") + btn("roll", "Đổi (2)") + btn("xp", "Mua XP (4)") + btn("sell", "Bán quân chọn") + btn("lock", S.lock ? "Bỏ khóa" : "Khóa cửa hàng") + btn("new", "Chơi lại") + "</p><p>";
    var tc = traits(S.board); h += Object.keys(tc).map(function (t) { var i = tier(t, tc[t]); return '<span style="' + (i < 0 ? "opacity:.5" : "font-weight:700") + '">' + T[t][0] + " " + tc[t] + "/" + (T[t][1][i + 1] || T[t][1][i]) + "</span>"; }).join(", ");
    box.innerHTML = h + "</p></div>";
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a2],[data-h],[data-b]"); if (!b) return;
    var a = b.getAttribute("data-a2"), h = b.getAttribute("data-h"), bi = b.getAttribute("data-b");
    if (a === "new") { reset(); return render(); }
    if (S.f) return;
    if (a === "fight") return fight();
    if (a === "roll" && S.gold >= 2) { S.gold -= 2; roll(); }
    else if (a === "xp" && S.gold >= 4 && S.lv < 10) { S.gold -= 4; xp(4); }
    else if (a === "lock") S.lock = !S.lock;
    else if (a && a.indexOf("aug") === 0) { S.pick[+a[3]][1](); S.pick = null; }
    else if (a && a.indexOf("buy") === 0) { var i = +a[3], n = S.shop[i], slot = S.bench.indexOf(null); if (slot >= 0 && S.gold >= D[n].cost) { S.gold -= D[n].cost; S.bench[slot] = mk(n); S.shop[i] = null; merge(); } }
    else if (a === "sell" && S.sel) { var m = S.sel[0] === "h" ? S.board : S.bench, u = m[S.sel[1]], c = D[u.n].cost; S.gold += c * Math.pow(3, u.star - 1) - (c > 1 && u.star > 1 ? 1 : 0); if (m === S.board) delete m[S.sel[1]]; else m[S.sel[1]] = null; S.sel = null; }
    else if (h || bi !== null) {
      var to = h ? ["h", h] : ["b", bi], M = function (s) { return s[0] === "h" ? S.board : S.bench; };
      if (h && +h[0] < 4) return;
      if (!S.sel) { if (M(to)[to[1]]) S.sel = to; }
      else {
        var x = M(S.sel)[S.sel[1]], y = M(to)[to[1]] || null;
        if (!(to[0] === "h" && S.sel[0] === "b" && !y && Object.keys(S.board).length >= S.lv)) { [[to, x], [S.sel, y]].forEach(function (q) { var mm = M(q[0]); if (!q[1] && mm === S.board) delete mm[q[0][1]]; else mm[q[0][1]] = q[1]; }); merge(); }
        else S.msg = "Đã đủ số quân theo cấp.";
        S.sel = null;
      }
    }
    render();
  });
  window.TFT = { show: function (v) { box.classList.toggle("hidden", !v); if (v) { if (!S) reset(); render(); } } };
})();
