// Hiển thị danh sách người chơi Online / Offline (tính số giờ/phút offline) + gửi heartbeat giữ trạng thái
(function () {
  var css = document.createElement("style");
  css.textContent = [
    ".pr-btn{position:fixed;right:12px;bottom:34px;z-index:20;background:var(--bg,#fff);color:var(--fg,#222);border:1px solid var(--line,#ccc);border-radius:16px;padding:4px 10px;font:12px 'Segoe UI',Calibri,Arial,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.1)}",
    ".pr-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#107c41;margin-right:5px}",
    ".pr-dot.off{background:#999}",
    ".pr-ov{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:95;display:flex;align-items:center;justify-content:center;font:13px 'Segoe UI',Calibri,Arial,sans-serif}",
    ".pr-ov.hidden{display:none}",
    ".pr-box{width:min(460px,92vw);max-height:78vh;background:var(--bg,#fff);color:var(--fg,#222);border:1px solid var(--line,#ccc);border-radius:8px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.22)}",
    ".pr-h{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line,#ddd);font-weight:700}",
    ".pr-l{overflow:auto;padding:6px 14px}",
    ".pr-row{display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--grid,#eee);font-size:12.5px}",
    ".pr-st{color:var(--hfg,#666);font-size:12px}"
  ].join("\n");
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.id = "prbtn"; btn.className = "pr-btn"; btn.type = "button";
  btn.innerHTML = '<span class="pr-dot"></span>Online: <b id="prcnt">0</b>';
  document.body.appendChild(btn);

  var ov = document.createElement("div");
  ov.id = "prov"; ov.className = "pr-ov hidden";
  ov.innerHTML = '<div class="pr-box"><div class="pr-h"><span>Danh sách người chơi</span><span id="prx" style="cursor:pointer">✕</span></div><div class="pr-l" id="prlist"></div></div>';
  document.body.appendChild(ov);

  function tok() { return window.AUTH && AUTH.token ? AUTH.token() : ""; }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function fmtOffline(lastSeen, now, online) {
    if (online) return '<span style="color:#107c41;font-weight:600">Đang online</span>';
    if (!lastSeen) return "Chưa rõ";
    var diffMs = Math.max(0, now - lastSeen);
    var mins = Math.floor(diffMs / 60000);
    if (mins < 60) return "Offline " + Math.max(1, mins) + " phút trước";
    var hrs = diffMs / 3600000;
    if (hrs < 48) return "Offline " + hrs.toFixed(1) + " tiếng trước";
    return "Offline " + Math.floor(hrs / 24) + " ngày trước";
  }

  function ping() {
    var t = tok(); if (!t) return;
    fetch("/api/heartbeat", { method: "POST", headers: { Authorization: "Bearer " + t } }).catch(function () {});
  }

  function load(renderList) {
    var t = tok(); if (!t) return;
    fetch("/api/presence", { headers: { Authorization: "Bearer " + t } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) return;
        document.getElementById("prcnt").textContent = d.onlineCount || 0;
        if (!renderList) return;
        var html = d.rows.map(function (r) {
          return '<div class="pr-row"><span><span class="pr-dot' + (r.online ? '' : ' off') + '"></span>' + ((window.AV || {})[r.u] ? '<img alt="" src="' + esc(AV[r.u]) + '" style="width:22px;height:22px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:5px">' : '') + '<b style="cursor:pointer" onclick="PROFILE.card(this.textContent)">' + esc(r.u) + '</b> <span style="color:var(--hfg,#777)">(' + r.wins + ' thắng)</span></span><span class="pr-st">' + fmtOffline(r.last_seen, d.now, r.online) + '</span></div>';
        }).join("") || '<div style="padding:14px;text-align:center;opacity:.6">Chưa có tài khoản nào.</div>';
        document.getElementById("prlist").innerHTML = html;
      }).catch(function () {});
  }

  btn.onclick = function () { ov.classList.remove("hidden"); load(true); };
  ov.querySelector("#prx").onclick = function () { ov.classList.add("hidden"); };
  ov.onclick = function (e) { if (e.target === ov) ov.classList.add("hidden"); };

  setInterval(ping, 60000);
  setInterval(function () { load(!ov.classList.contains("hidden")); }, 30000);
  setTimeout(function () { ping(); load(false); }, 1500);

  window.PRESENCE = { open: function () { ov.classList.remove("hidden"); load(true); }, refresh: function () { load(true); }, fmtOffline: fmtOffline };
})();
