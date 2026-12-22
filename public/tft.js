// AutoGrid (TFT phiên bản Excel) — Đấu với Máy (AI) ngay trên trình duyệt
// Gồm: Bàn cờ 6x8, Hàng chờ 8 ô, Cửa hàng 5 tướng, Ghép sao (1★ -> 2★ -> 3★), Tộc/Hệ, Kinh tế/Lãi suất, AI đối thủ tăng cấp theo vòng.
(function () {
  var UNITS = [
    { id: "TK", name: "Bảo Vệ",    trait: "BV", cost: 1, hp: 550, atk: 38, rng: 1, spd: 0.70, bg: "#e2efda", fg: "#1f4e2b" },
    { id: "NV", name: "Nhân Viên", trait: "KT", cost: 1, hp: 420, atk: 46, rng: 1, spd: 0.80, bg: "#fff2cc", fg: "#7f6000" },
    { id: "SL", name: "Sale Mới",  trait: "SL", cost: 1, hp: 380, atk: 54, rng: 2, spd: 0.85, bg: "#fce4d6", fg: "#833c0c" },
    { id: "IT", name: "Dev Fresher",trait: "IT",cost: 2, hp: 460, atk: 60, rng: 2, spd: 0.95, bg: "#ddebf7", fg: "#1f4e78" },
    { id: "HR", name: "Nhân Sự",   trait: "HR", cost: 2, hp: 520, atk: 48, rng: 2, spd: 0.80, bg: "#ededed", fg: "#333333" },
    { id: "KT", name: "Kế Toán",   trait: "KT", cost: 2, hp: 480, atk: 52, rng: 3, spd: 0.85, bg: "#fff2cc", fg: "#7f6000" },
    { id: "TC", name: "Bảo Vệ VIP",trait: "BV", cost: 3, hp: 820, atk: 56, rng: 1, spd: 0.75, bg: "#c6e0b4", fg: "#1f4e2b" },
    { id: "TP", name: "Trưởng Sale",trait: "SL",cost: 3, hp: 560, atk: 88, rng: 3, spd: 1.00, bg: "#f8cbad", fg: "#833c0c" },
    { id: "SR", name: "Dev Senior",trait: "IT", cost: 3, hp: 620, atk: 92, rng: 3, spd: 1.10, bg: "#bdd7ee", fg: "#1f4e78" },
    { id: "GD", name: "Giám Đốc",  trait: "HR", cost: 4, hp: 900, atk: 105,rng: 2, spd: 1.05, bg: "#d9e1f2", fg: "#203764" }
  ];
  var TRAITS = {
    BV: { name: "Bảo Vệ",  need: [2, 4], desc: "Tăng Giáp (+18 / +40)" },
    KT: { name: "Kế Toán", need: [2, 4], desc: "Thưởng Vàng (+2 / +5 mỗi vòng)" },
    SL: { name: "Sale",    need: [2, 4], desc: "Tăng ATK (+20% / +45%)" },
    IT: { name: "IT",      need: [2, 4], desc: "Tăng Tốc đánh (+25% / +55%)" },
    HR: { name: "Nhân Sự", need: [2, 4], desc: "Hồi máu khi bắt đầu (+80 / +180 HP)" }
  };
  var BY_ID = {}; UNITS.forEach(function (u) { BY_ID[u.id] = u; });
  var ROWS = 6, COLS = 8, BENCH = 8;

  var css = document.createElement("style");
  css.textContent = [
    ".tft-btn{position:fixed;right:12px;bottom:68px;z-index:20;background:#1f4e78;color:#fff;border:0;border-radius:16px;padding:5px 12px;font:600 12px 'Segoe UI',Calibri,Arial,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.18)}",
    ".tft-ov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:98;display:flex;align-items:center;justify-content:center;font:12.5px 'Segoe UI',Calibri,Arial,sans-serif}",
    ".tft-ov.hidden{display:none}",
    ".tft-box{width:min(980px,96vw);max-height:92vh;background:#fff;color:#222;border:1px solid #bbb;border-radius:8px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.28)}",
    ".tft-h{display:flex;align-items:center;justify-content:space-between;padding:8px 14px;background:#107c41;color:#fff;font-weight:700}",
    ".tft-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:6px 14px;background:#f3f2f1;border-bottom:1px solid #d4d4d4;font-weight:600}",
    ".tft-main{display:grid;grid-template-columns:1fr 220px;gap:10px;padding:10px 14px;overflow:auto}",
    "@media(max-width:760px){.tft-main{grid-template-columns:1fr}}",
    ".tft-grid{display:grid;grid-template-columns:repeat(8,1fr);border:1px solid #888;user-select:none}",
    ".tft-cell{height:58px;border:1px solid #d4d4d4;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;position:relative;cursor:pointer;background:#fff}",
    ".tft-cell.ai{background:#fafafa}",
    ".tft-cell.me{background:#f7fbf7}",
    ".tft-cell.sel{outline:2px solid #107c41;z-index:2}",
    ".tft-unit{width:92%;height:90%;border-radius:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;border:1px solid rgba(0,0,0,.15);position:relative;padding:2px;text-align:center}",
    ".tft-hp{position:absolute;bottom:2px;left:4px;right:4px;height:4px;background:#ddd;border-radius:2px;overflow:hidden}",
    ".tft-hp i{display:block;height:100%;background:#107c41}",
    ".tft-hp.e i{background:#c00000}",
    ".tft-stars{font-size:9px;color:#b8860b;line-height:1}",
    ".tft-bench{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;margin-top:8px}",
    ".tft-bcell{height:50px;border:1px dashed #999;display:flex;align-items:center;justify-content:center;background:#fcfcfc;cursor:pointer}",
    ".tft-bcell.sel{border:2px solid #107c41;background:#eef7f0}",
    ".tft-shop{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:8px}",
    ".tft-scard{border:1px solid #ccc;border-radius:5px;padding:6px;cursor:pointer;text-align:center;background:#fff}",
    ".tft-scard:hover{border-color:#107c41;background:#f4fbf6}",
    ".tft-scard.dis{opacity:.4;pointer-events:none}",
    ".tft-side{border-left:1px solid #e0e0e0;padding-left:10px;display:flex;flex-direction:column;gap:8px}",
    ".tft-act button{padding:5px 10px;border:1px solid #bbb;border-radius:4px;background:#fff;cursor:pointer;font-weight:600}",
    ".tft-act button.pri{background:#107c41;color:#fff;border-color:#107c41}",
    ".tft-log{height:130px;overflow:auto;background:#fafafa;border:1px solid #e0e0e0;padding:6px;font-size:11px;line-height:1.45}"
  ].join("\n");
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.id = "tftbtn"; btn.className = "tft-btn"; btn.type = "button";
  btn.textContent = "⊞ AutoGrid (TFT vs Máy)";
  document.body.appendChild(btn);

  var ov = document.createElement("div");
  ov.id = "tftov"; ov.className = "tft-ov hidden";
  ov.innerHTML = [
    '<div class="tft-box">',
    '  <div class="tft-h"><span>Sheet10 · AutoGrid (Đấu với Máy)</span><span id="tftx" style="cursor:pointer;padding:0 6px">✕</span></div>',
    '  <div class="tft-bar" id="tftbar"></div>',
    '  <div class="tft-main">',
    '    <div>',
    '      <div class="tft-grid" id="tftgrid"></div>',
    '      <div style="margin-top:6px;font-size:11px;color:#555"><b>Hàng chờ (Bench):</b> bấm chọn tướng rồi bấm ô trên bàn cờ (3 dòng dưới) để xếp đội hình.</div>',
    '      <div class="tft-bench" id="tftbench"></div>',
    '      <div class="tft-shop" id="tftshop"></div>',
    '    </div>',
    '    <div class="tft-side">',
    '      <div class="tft-act" style="display:flex;flex-wrap:wrap;gap:6px">',
    '        <button id="tftfight" class="pri" type="button">⚔ Đánh vòng này</button>',
    '        <button id="tftroll" type="button">↻ Roll (2v)</button>',
    '        <button id="tftxp" type="button">▲ +XP (4v)</button>',
    '        <button id="tftsell" type="button">₫ Bán tướng</button>',
    '        <button id="tftnew" type="button">Chơi lại</button>',
    '      </div>',
    '      <div id="tfttraits" style="font-size:11.5px"></div>',
    '      <div style="font-weight:700;font-size:11.5px">Nhật ký trận đấu</div>',
    '      <div class="tft-log" id="tftlog"></div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join("\n");
  document.body.appendChild(ov);

  var S = null, fightTimer = null;

  function uid() { return Math.random().toString(36).slice(2, 9); }
  function mkUnit(id, star) {
    var d = BY_ID[id], m = star === 3 ? 3.1 : star === 2 ? 1.8 : 1;
    return { k: uid(), id: id, star: star || 1, hp: Math.round(d.hp * m), maxHp: Math.round(d.hp * m), atk: Math.round(d.atk * m), rng: d.rng, spd: d.spd, armor: 0 };
  }
  function rollShop() {
    var maxCost = S.lv >= 6 ? 4 : S.lv >= 4 ? 3 : 2;
    var pool = UNITS.filter(function (u) { return u.cost <= maxCost; });
    var arr = [];
    for (var i = 0; i < 5; i++) arr.push(pool[Math.floor(Math.random() * pool.length)].id);
    return arr;
  }
  function log(t) {
    S.log.unshift(t); if (S.log.length > 40) S.log.pop();
    var el = ov.querySelector("#tftlog"); if (el) el.innerHTML = S.log.join("<br>");
  }
  function boardCount() {
    var n = 0; for (var k in S.board) if (S.board[k]) n++; return n;
  }
  function traitCounts(unitMap) {
    var c = {};
    for (var k in unitMap) {
      var u = unitMap[k]; if (!u) continue;
      var tr = BY_ID[u.id].trait; c[tr] = (c[tr] || 0) + 1;
    }
    return c;
  }
  function tryMerge() {
    var changed = true;
    while (changed) {
      changed = false;
      var groups = {};
      S.bench.forEach(function (u, i) { if (u) { var key = u.id + "_" + u.star; (groups[key] = groups[key] || []).push({ loc: "b", i: i, u: u }); } });
      for (var k in S.board) { var u = S.board[k]; if (u) { var key = u.id + "_" + u.star; (groups[key] = groups[key] || []).push({ loc: "m", k: k, u: u }); } }
      for (var gk in groups) {
        if (groups[gk].length >= 3 && groups[gk][0].u.star < 3) {
          var list = groups[gk].slice(0, 3);
          var keep = list[0];
          var up = mkUnit(keep.u.id, keep.u.star + 1);
          for (var j = 1; j < 3; j++) {
            var it = list[j];
            if (it.loc === "b") S.bench[it.i] = null; else delete S.board[it.k];
          }
          if (keep.loc === "b") S.bench[keep.i] = up; else S.board[keep.k] = up;
          log("★ Ghép thành công <b>" + BY_ID[up.id].name + " " + up.star + "★</b>!");
          changed = true; break;
        }
      }
    }
  }
  function genAI() {
    var ai = {};
    var cnt = Math.min(6, Math.max(1, Math.floor((S.round + 1) / 2) + (S.round >= 4 ? 1 : 0)));
    var maxCost = S.round >= 6 ? 4 : S.round >= 4 ? 3 : S.round >= 2 ? 2 : 1;
    var pool = UNITS.filter(function (u) { return u.cost <= maxCost; });
    var used = {};
    for (var i = 0; i < cnt; i++) {
      var r, c, key;
      do { r = Math.floor(Math.random() * 3); c = Math.floor(Math.random() * COLS); key = r + "," + c; } while (used[key]);
      used[key] = 1;
      var id = pool[Math.floor(Math.random() * pool.length)].id;
      var star = S.round >= 7 && Math.random() < 0.35 ? 2 : (S.round >= 4 && Math.random() < 0.18 ? 2 : 1);
      ai[key] = mkUnit(id, star);
    }
    return ai;
  }
  function reset() {
    if (fightTimer) { clearInterval(fightTimer); fightTimer = null; }
    S = { hp: 100, aiHp: 100, gold: 10, lv: 2, xp: 0, round: 1, phase: "prep", board: {}, bench: Array(BENCH).fill(null), shop: [], sel: null, aiBoard: {}, fightUnits: null, log: [] };
    S.board["4,3"] = mkUnit("TK", 1);
    S.shop = rollShop();
    S.aiBoard = genAI();
    log("Vòng 1 bắt đầu! Mua tướng, xếp đội hình rồi bấm <b>Đánh vòng này</b>.");
    render();
  }

  function unitHtml(u, isEnemy) {
    var d = BY_ID[u.id], pct = Math.max(0, Math.min(100, Math.round(u.hp * 100 / u.maxHp)));
    var stars = "★".repeat(u.star);
    return '<div class="tft-unit" style="background:' + d.bg + ';color:' + d.fg + '">' +
      '<div class="tft-stars">' + stars + '</div>' +
      '<div>' + u.id + '</div>' +
      '<div style="font-size:9px;font-weight:400">' + d.name + '</div>' +
      '<div class="tft-hp' + (isEnemy ? " e" : "") + '"><i style="width:' + pct + '%"></i></div></div>';
  }

  function render() {
    if (!S) return;
    var needXp = S.lv * 4;
    ov.querySelector("#tftbar").innerHTML =
      '<span>Vòng: <b>' + S.round + '</b></span>' +
      '<span>HP Bạn: <b style="color:#107c41">' + S.hp + '</b></span>' +
      '<span>HP Máy: <b style="color:#c00000">' + S.aiHp + '</b></span>' +
      '<span>Vàng: <b style="color:#b8860b">' + S.gold + '</b></span>' +
      '<span>Cấp: <b>' + S.lv + '</b> (' + S.xp + '/' + needXp + ' XP)</span>' +
      '<span>Đội hình: <b>' + boardCount() + '/' + S.lv + '</b></span>' +
      '<span>Pha: <b>' + (S.phase === "prep" ? "Chuẩn bị" : S.phase === "fight" ? "Đang giao tranh…" : "Kết thúc") + '</b></span>';

    var map = {};
    if (S.phase === "fight" && S.fightUnits) {
      S.fightUnits.forEach(function (u) { if (u.hp > 0) map[u.r + "," + u.c] = u; });
    } else {
      for (var k in S.board) map[k] = S.board[k];
      for (var ak in S.aiBoard) map[ak] = Object.assign({ enemy: true }, S.aiBoard[ak]);
    }
    var gHtml = "";
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var key = r + "," + c, u = map[key];
        var cls = "tft-cell " + (r < 3 ? "ai" : "me") + (S.sel && S.sel.loc === "m" && S.sel.k === key ? " sel" : "");
        gHtml += '<div class="' + cls + '" data-r="' + r + '" data-c="' + c + '">' + (u ? unitHtml(u, !!u.enemy) : '<span style="opacity:.18">' + String.fromCharCode(65 + c) + (r + 1) + '</span>') + '</div>';
      }
    }
    ov.querySelector("#tftgrid").innerHTML = gHtml;

    ov.querySelector("#tftbench").innerHTML = S.bench.map(function (u, i) {
      var cls = "tft-bcell" + (S.sel && S.sel.loc === "b" && S.sel.i === i ? " sel" : "");
      return '<div class="' + cls + '" data-b="' + i + '">' + (u ? unitHtml(u, false) : "") + '</div>';
    }).join("");

    ov.querySelector("#tftshop").innerHTML = S.shop.map(function (id, i) {
      if (!id) return '<div class="tft-scard dis">Đã mua</div>';
      var d = BY_ID[id];
      return '<div class="tft-scard' + (S.gold < d.cost || S.phase !== "prep" ? " dis" : "") + '" data-s="' + i + '" style="background:' + d.bg + '">' +
        '<b>' + d.name + '</b><br><span style="font-size:10.5px">' + TRAITS[d.trait].name + ' · ' + d.cost + 'v</span></div>';
    }).join("");

    var tc = traitCounts(S.board), tHtml = "<b>Tộc / Hệ đang có:</b><br>";
    var any = false;
    for (var tr in tc) {
      any = true;
      var info = TRAITS[tr], on = tc[tr] >= info.need[0];
      tHtml += '<div style="margin-top:3px;color:' + (on ? "#107c41" : "#666") + '">' + (on ? "● " : "○ ") + '<b>' + info.name + '</b> (' + tc[tr] + '/' + info.need[0] + '/' + info.need[1] + ') — ' + info.desc + '</div>';
    }
    ov.querySelector("#tfttraits").innerHTML = any ? tHtml : "<i>Chưa có tướng trên bàn.</i>";
    ov.querySelector("#tftfight").disabled = S.phase !== "prep";
    ov.querySelector("#tftroll").disabled = S.phase !== "prep" || S.gold < 2;
    ov.querySelector("#tftxp").disabled = S.phase !== "prep" || S.gold < 4;
  }

  function applyTraits(units, isEnemy) {
    var m = {}; units.forEach(function (u) { m[u.k] = u; });
    var tc = traitCounts(m);
    units.forEach(function (u) {
      var armor = tc.BV >= 4 ? 40 : tc.BV >= 2 ? 18 : 0;
      var atkMul = tc.SL >= 4 ? 1.45 : tc.SL >= 2 ? 1.20 : 1;
      var spdMul = tc.IT >= 4 ? 1.55 : tc.IT >= 2 ? 1.25 : 1;
      var hpAdd = tc.HR >= 4 ? 180 : tc.HR >= 2 ? 80 : 0;
      u.armor = armor;
      u.atk = Math.round(u.atk * atkMul);
      u.spd = u.spd * spdMul;
      u.maxHp += hpAdd; u.hp += hpAdd;
    });
    return tc;
  }

  function startFight() {
    if (S.phase !== "prep") return;
    if (boardCount() === 0) { log("Bạn chưa xếp tướng nào lên bàn cờ!"); return; }
    S.phase = "fight"; S.sel = null;
    var me = [], ai = [];
    for (var k in S.board) { var rc = k.split(",").map(Number); me.push(Object.assign({}, S.board[k], { r: rc[0], c: rc[1], enemy: false, cd: 0 })); }
    for (var ak in S.aiBoard) { var arc = ak.split(",").map(Number); ai.push(Object.assign({}, S.aiBoard[ak], { r: arc[0], c: arc[1], enemy: true, cd: 0 })); }
    var myTraits = applyTraits(me, false); applyTraits(ai, true);
    S.fightUnits = me.concat(ai);
    render();

    fightTimer = setInterval(function () {
      var aliveMe = S.fightUnits.filter(function (u) { return !u.enemy && u.hp > 0; });
      var aliveAi = S.fightUnits.filter(function (u) { return u.enemy && u.hp > 0; });
      if (!aliveMe.length || !aliveAi.length) {
        clearInterval(fightTimer); fightTimer = null;
        var interest = Math.min(5, Math.floor(S.gold / 10));
        var ktBonus = myTraits.KT >= 4 ? 5 : myTraits.KT >= 2 ? 2 : 0;
        if (aliveMe.length) {
          var dmg = 8 + aliveMe.length * 4;
          S.aiHp = Math.max(0, S.aiHp - dmg);
          log("✔ Bạn <b>THẮNG</b> vòng " + S.round + "! Máy mất <b>" + dmg + " HP</b>.");
        } else {
          var dmg2 = 8 + aliveAi.length * 4;
          S.hp = Math.max(0, S.hp - dmg2);
          log("✖ Bạn <b>THUA</b> vòng " + S.round + ". Bạn mất <b>" + dmg2 + " HP</b>.");
        }
        if (S.hp <= 0 || S.aiHp <= 0) {
          S.phase = "over";
          log(S.hp > 0 ? "🏆 <b>CHIẾN THẮNG! Bạn đã hạ gục Máy!</b>" : "💀 <b>THẤT BẠI! Bấm Chơi lại để phục thù.</b>");
          render(); return;
        }
        S.round++;
        var inc = 5 + interest + ktBonus;
        S.gold += inc;
        log("Thu nhập vòng mới: +" + inc + " vàng (cơ bản 5, lãi " + interest + (ktBonus ? ", Kế toán +" + ktBonus : "") + ").");
        S.shop = rollShop();
        S.aiBoard = genAI();
        S.phase = "prep";
        render(); return;
      }

      var occ = {};
      S.fightUnits.forEach(function (u) { if (u.hp > 0) occ[u.r + "," + u.c] = u; });
      S.fightUnits.forEach(function (u) {
        if (u.hp <= 0) return;
        var foes = u.enemy ? aliveMe : aliveAi;
        var tgt = null, bestD = 999;
        foes.forEach(function (f) { var d = Math.abs(f.r - u.r) + Math.abs(f.c - u.c); if (d < bestD) { bestD = d; tgt = f; } });
        if (!tgt) return;
        if (bestD <= u.rng) {
          var dmg = Math.max(10, Math.round(u.atk * (100 / (100 + tgt.armor))));
          tgt.hp = Math.max(0, tgt.hp - dmg);
        } else {
          var dr = tgt.r > u.r ? 1 : tgt.r < u.r ? -1 : 0;
          var dc = tgt.c > u.c ? 1 : tgt.c < u.c ? -1 : 0;
          var nr = u.r + dr, nc = u.c;
          if (!dr || occ[nr + "," + nc]) { nr = u.r; nc = u.c + dc; }
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !occ[nr + "," + nc]) {
            delete occ[u.r + "," + u.c]; u.r = nr; u.c = nc; occ[nr + "," + nc] = u;
          }
        }
      });
      render();
    }, 520);
  }

  ov.addEventListener("click", function (e) {
    if (e.target === ov) { ov.classList.add("hidden"); return; }
    var sc = e.target.closest && e.target.closest(".tft-scard[data-s]");
    if (sc && S.phase === "prep") {
      var idx = +sc.dataset.s, id = S.shop[idx]; if (!id) return;
      var slot = S.bench.indexOf(null);
      if (slot < 0) { log("Hàng chờ đã đầy!"); return; }
      var cost = BY_ID[id].cost; if (S.gold < cost) return;
      S.gold -= cost; S.shop[idx] = null; S.bench[slot] = mkUnit(id, 1);
      tryMerge(); render(); return;
    }
    var bc = e.target.closest && e.target.closest(".tft-bcell[data-b]");
    if (bc && S.phase === "prep") {
      var bi = +bc.dataset.b;
      if (S.sel && S.sel.loc === "m") {
        var tmp = S.bench[bi]; S.bench[bi] = S.board[S.sel.k];
        if (tmp) S.board[S.sel.k] = tmp; else delete S.board[S.sel.k];
        S.sel = null;
      } else if (S.sel && S.sel.loc === "b") {
        var t2 = S.bench[bi]; S.bench[bi] = S.bench[S.sel.i]; S.bench[S.sel.i] = t2; S.sel = null;
      } else if (S.bench[bi]) S.sel = { loc: "b", i: bi };
      render(); return;
    }
    var gc = e.target.closest && e.target.closest(".tft-cell[data-r]");
    if (gc && S.phase === "prep") {
      var r = +gc.dataset.r, c = +gc.dataset.c, key = r + "," + c;
      if (r < 3) return;
      if (!S.sel) { if (S.board[key]) S.sel = { loc: "m", k: key }; }
      else if (S.sel.loc === "b") {
        if (!S.board[key] && boardCount() >= S.lv) { log("Đạt giới hạn cấp " + S.lv + "! Hãy mua thêm XP."); S.sel = null; }
        else { var u = S.bench[S.sel.i]; S.bench[S.sel.i] = S.board[key] || null; S.board[key] = u; S.sel = null; }
      } else if (S.sel.loc === "m") {
        if (S.sel.k !== key) { var u2 = S.board[key]; S.board[key] = S.board[S.sel.k]; if (u2) S.board[S.sel.k] = u2; else delete S.board[S.sel.k]; }
        S.sel = null;
      }
      render(); return;
    }
  });

  ov.querySelector("#tftroll").onclick = function () { if (S.phase === "prep" && S.gold >= 2) { S.gold -= 2; S.shop = rollShop(); render(); } };
  ov.querySelector("#tftxp").onclick = function () {
    if (S.phase !== "prep" || S.gold < 4) return;
    S.gold -= 4; S.xp += 4;
    var need = S.lv * 4;
    if (S.xp >= need && S.lv < 8) { S.xp -= need; S.lv++; log("▲ Lên cấp <b>" + S.lv + "</b>!"); }
    render();
  };
  ov.querySelector("#tftsell").onclick = function () {
    if (S.phase !== "prep" || !S.sel) return;
    var u = S.sel.loc === "b" ? S.bench[S.sel.i] : S.board[S.sel.k];
    if (!u) return;
    var val = BY_ID[u.id].cost * (u.star === 3 ? 6 : u.star === 2 ? 3 : 1);
    S.gold += val;
    if (S.sel.loc === "b") S.bench[S.sel.i] = null; else delete S.board[S.sel.k];
    S.sel = null; log("Đã bán " + BY_ID[u.id].name + " được +" + val + " vàng."); render();
  };
  ov.querySelector("#tftfight").onclick = startFight;
  ov.querySelector("#tftnew").onclick = reset;
  ov.querySelector("#tftx").onclick = function () { ov.classList.add("hidden"); };
  btn.onclick = function () { if (!S) reset(); ov.classList.remove("hidden"); render(); };
})();
