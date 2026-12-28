// Quick Switcher (Ctrl+K): tìm nhanh Sheet / Game / Tiện ích
(function () {
  var ITEMS = [
    { name: "Sheet1 · Caro Online", keys: "caro co ca ro sheet1", act: function () { if (window.__sheet) window.__sheet(1); } },
    { name: "Sheet2 · Vẽ & Đoán Chữ", keys: "draw ve doan chu skribbl sheet2", act: function () { if (window.__sheet) window.__sheet(2); } },
    { name: "Sheet3 · Tin Tức (Ngụy trang)", keys: "news tin tuc bao sheet3 boss", act: function () { if (window.__sheet) window.__sheet(3); } },
    { name: "Sheet4 · Dò Mìn", keys: "mine do min sheet4", act: function () { if (window.__sheet) window.__sheet(4); } },
    { name: "Sheet5 · Bulls & Cows", keys: "bulls cows doan so sheet5", act: function () { if (window.__sheet) window.__sheet(5); } },
    { name: "Sheet6 · Đua Gõ Chữ", keys: "typing go chu dua sheet6", act: function () { if (window.__sheet) window.__sheet(6); } },
    { name: "Sheet7 · Connect 4", keys: "connect4 c4 bon o sheet7", act: function () { if (window.__sheet) window.__sheet(7); } },
    { name: "Sheet8 · Cờ Vua", keys: "chess co vua sheet8", act: function () { if (window.__sheet) window.__sheet(8); } },
    { name: "Sheet14 · Ai là gián điệp", keys: "spy gian diep undercover sheet14", act: function () { if (window.__sheet) window.__sheet(14); } },
    { name: "Sheet9 · 2048", keys: "2048 game ghep so sheet9", act: function () { if (window.__sheet) window.__sheet(9); } },
    { name: "Mở / Đóng Comments (Chat)", keys: "chat binh luan comments", act: function () { if (window.CHAT) CHAT.toggle(); } },
    { name: "Âm thanh: Bật / Tắt", keys: "audio sound am thanh loa mute", act: function () { if (window.SFX) { var on = SFX.toggle(); if (window.SS) SS.toast(on ? "Đã bật âm thanh" : "Đã tắt âm thanh"); } } }
  ];
  var css = document.createElement("style");
  css.textContent = "#qov{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:99;display:flex;align-items:flex-start;justify-content:center;padding-top:12vh;font:13px 'Segoe UI',Calibri,Arial,sans-serif}#qov.hidden{display:none}#qbox{width:min(480px,92vw);background:var(--bg,#fff);color:var(--fg,#222);border:1px solid var(--line,#ccc);border-radius:6px;box-shadow:0 12px 32px rgba(0,0,0,.22);overflow:hidden}#qin{width:100%;box-sizing:border-box;padding:12px 14px;border:0;border-bottom:1px solid var(--line,#ddd);font-size:14px;background:var(--bg,#fff);color:var(--fg,#222);outline:0}#qlist{max-height:300px;overflow:auto}.qi{padding:9px 14px;cursor:pointer}.qi:hover,.qi.on{background:#e6f2ec;color:#107c41;font-weight:600}";
  document.head.appendChild(css);
  var ov = document.createElement("div"); ov.id = "qov"; ov.className = "hidden";
  ov.innerHTML = '<div id="qbox"><input id="qin" placeholder="Tìm nhanh game, sheet, tiện ích… (Esc để đóng)" autocomplete="off"><div id="qlist"></div></div>';
  document.body.appendChild(ov);
  var qin = ov.querySelector("#qin"), qlist = ov.querySelector("#qlist"), cur = 0, vis = [];
  function render() {
    var q = qin.value.trim().toLowerCase();
    vis = ITEMS.filter(function (x) { return !q || x.name.toLowerCase().indexOf(q) >= 0 || x.keys.indexOf(q) >= 0; });
    if (cur >= vis.length) cur = 0;
    qlist.innerHTML = vis.map(function (x, i) { return '<div class="qi' + (i === cur ? ' on' : '') + '" data-i="' + i + '">' + x.name + '</div>'; }).join("") || '<div class="qi" style="opacity:.6">Không tìm thấy kết quả</div>';
  }
  function open() { ov.classList.remove("hidden"); qin.value = ""; cur = 0; render(); qin.focus(); }
  function close() { ov.classList.add("hidden"); }
  ov.addEventListener("click", function (e) { if (e.target === ov) close(); var it = e.target.closest && e.target.closest(".qi[data-i]"); if (it) { vis[+it.dataset.i].act(); close(); } });
  qin.addEventListener("input", render);
  qin.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (vis.length) { cur = (cur + 1) % vis.length; render(); } }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (vis.length) { cur = (cur - 1 + vis.length) % vis.length; render(); } }
    else if (e.key === "Enter") { e.preventDefault(); if (vis[cur]) { vis[cur].act(); close(); } }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (ov.classList.contains("hidden")) open(); else close(); }
  });
  window.QUICK = { open: open, close: close };
})();
