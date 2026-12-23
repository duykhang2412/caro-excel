// Admin Dashboard ngay trên web (chỉ hiện và hoạt động khi đăng nhập tài khoản "admin")
(function () {
  var css = document.createElement("style");
  css.textContent = [
    ".adm-btn{position:fixed;left:12px;bottom:34px;z-index:20;background:#107c41;color:#fff;border:0;border-radius:16px;padding:5px 12px;font:600 12px 'Segoe UI',Calibri,Arial,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.18)}",
    ".adm-btn.hidden{display:none}",
    ".adm-ov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:100;display:flex;align-items:center;justify-content:center;font:13px 'Segoe UI',Calibri,Arial,sans-serif}",
    ".adm-ov.hidden{display:none}",
    ".adm-box{width:min(920px,95vw);max-height:88vh;background:var(--bg,#fff);color:var(--fg,#222);border:1px solid var(--line,#ccc);border-radius:8px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.28)}",
    ".adm-h{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#107c41;color:#fff;font-weight:700;font-size:14px}",
    ".adm-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:12px 16px;border-bottom:1px solid var(--line,#eee)}",
    ".adm-card{border:1px solid var(--line,#e0e0e0);border-radius:6px;padding:10px 12px;background:var(--hbg,#fafafa)}",
    ".adm-card .v{font-size:20px;font-weight:700;color:#107c41}",
    ".adm-bar{display:flex;gap:8px;padding:10px 16px;border-bottom:1px solid var(--line,#eee)}",
    ".adm-bar input{flex:1;padding:6px 10px;border:1px solid var(--line,#ccc);border-radius:4px}",
    ".adm-wrap{overflow:auto;padding:0 16px 14px}",
    ".adm-tb{width:100%;border-collapse:collapse;font-size:12.5px}",
    ".adm-tb th,.adm-tb td{padding:8px 6px;border-bottom:1px solid var(--grid,#e6e6e6);text-align:left}",
    ".adm-tb th{position:sticky;top:0;background:var(--bg,#fff);z-index:1}",
    ".adm-act button{margin-right:4px;padding:3px 7px;font-size:11.5px;border:1px solid var(--line,#ccc);border-radius:4px;cursor:pointer;background:var(--bg,#fff);color:var(--fg,#222)}",
    ".adm-act button.d{color:#c00000;border-color:#e6a2a2}"
  ].join("\n");
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.id = "admbtn"; btn.className = "adm-btn hidden"; btn.type = "button";
  btn.textContent = "⚙ Admin Dashboard";
  document.body.appendChild(btn);

  var ov = document.createElement("div");
  ov.id = "admov"; ov.className = "adm-ov hidden";
  ov.innerHTML = [
    '<div class="adm-box">',
    '  <div class="adm-h"><span>Admin Dashboard · Quản trị hệ thống</span><span id="admx" style="cursor:pointer;padding:0 6px">✕</span></div>',
    '  <div class="adm-cards" id="admcards"></div>',
    '  <div class="adm-bar"><input id="admq" placeholder="Tìm tên tài khoản…"><select id="admf"><option value="">Tất cả</option><option value="on">Đang online</option><option value="off">Offline</option><option value="ban">Bị khóa</option></select><button id="admrf" type="button">Làm mới</button><button type="button" data-bulk="ban">Khóa đã chọn</button><button type="button" data-bulk="unban">Mở khóa đã chọn</button><button type="button" data-bulk="delete">Xóa đã chọn</button></div>',
    '  <div class="adm-wrap"><table class="adm-tb"><thead><tr><th>Tài khoản</th><th>Trạng thái</th><th>Thắng / Thua / Hòa</th><th>2048 Best</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead><tbody id="admtb"></tbody></table></div>',
    '</div>'
  ].join("");
  document.body.appendChild(ov);

  var rows = [], nowTs = 0;
  function tok() { return window.AUTH && AUTH.token ? AUTH.token() : ""; }
  function isAdmin() { return window.AUTH && AUTH.user && AUTH.user() === "admin"; }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function dt(t) { try { return t ? new Date(t).toLocaleDateString("vi-VN") : "-"; } catch (e) { return "-"; } }
  function statusTxt(r) {
    if (r.banned) return '<span style="color:#c00000;font-weight:700">Đã khóa</span>';
    if (r.online) return '<span style="color:#107c41;font-weight:700">● Online</span>';
    if (window.PRESENCE && PRESENCE.fmtOffline) return PRESENCE.fmtOffline(r.last_seen, nowTs, false);
    if (!r.last_seen) return "Chưa rõ";
    var hrs = Math.max(0, nowTs - r.last_seen) / 3600000;
    return hrs < 1 ? "Offline " + Math.max(1, Math.floor(hrs * 60)) + "p" : "Offline " + hrs.toFixed(1) + "h";
  }

  function render() {
    var q = ov.querySelector("#admq").value.trim().toLowerCase();
    var list = rows.filter(function (r) { var f = ov.querySelector("#admf").value; return (!q || r.u.indexOf(q) >= 0) && (!f || (f === "ban" ? r.banned : f === "on" ? r.online && !r.banned : !r.online && !r.banned)); });
    ov.querySelector("#admtb").innerHTML = list.map(function (r) {
      return '<tr>' +
        '<td><input type="checkbox" class="admck" value="' + esc(r.u) + '"> <b>' + esc(r.u) + '</b></td>' +
        '<td>' + statusTxt(r) + '</td>' +
        '<td>' + r.wins + ' / ' + r.losses + ' / ' + r.draws + '</td>' +
        '<td>' + r.best2048 + '</td>' +
        '<td>' + dt(r.created) + '</td>' +
        '<td class="adm-act">' +
          '<button type="button" onclick="PROFILE.open(this.dataset.u)" data-u="' + esc(r.u) + '">Chi tiết</button>' +
          '<button type="button" data-a="reset" data-u="' + esc(r.u) + '">Đổi MK</button>' +
          '<button type="button" data-a="ban" data-u="' + esc(r.u) + '" data-b="' + (r.banned ? 0 : 1) + '">' + (r.banned ? "Mở khóa" : "Khóa") + '</button>' +
          '<button type="button" class="d" data-a="del" data-u="' + esc(r.u) + '">Xóa</button>' +
        '</td></tr>';
    }).join("") || '<tr><td colspan="6" style="text-align:center;opacity:.6">Không có tài khoản phù hợp</td></tr>';
  }

  function load() {
    if (!isAdmin()) return;
    fetch("/api/admin/list", { headers: { Authorization: "Bearer " + tok() } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) return;
        rows = d.rows || []; nowTs = d.now || Date.now();
        var s = d.summary || {};
        ov.querySelector("#admcards").innerHTML =
          '<div class="adm-card"><div>Tổng tài khoản</div><div class="v">' + (s.totalUsers || 0) + '</div></div>' +
          '<div class="adm-card"><div>Đang Online</div><div class="v">' + (s.onlineUsers || 0) + '</div></div>' +
          '<div class="adm-card"><div>Đang bị khóa</div><div class="v" style="color:#c00000">' + (s.bannedUsers || 0) + '</div></div>' +
          '<div class="adm-card"><div>Tổng lượt trận</div><div class="v">' + (s.gamesPlayed || 0) + '</div></div>';
        render();
      }).catch(function () {});
  }

  ov.querySelector("#admf").onchange = render;
  ov.addEventListener("click", function (e) {
    var k = e.target.getAttribute && e.target.getAttribute("data-bulk");
    if (k) {
      var us = [].map.call(ov.querySelectorAll(".admck:checked"), function (c) { return c.value; });
      if (!us.length || !confirm(e.target.textContent + ": " + us.join(", ") + "?")) return;
      Promise.all(us.map(function (u) {
        return fetch("/api/admin/" + (k === "delete" ? "delete" : "ban"), { method: "POST", headers: { Authorization: "Bearer " + tok() }, body: JSON.stringify({ u: u, banned: k === "ban" }) }).then(function (r) { if (!r.ok) throw 0; });
      })).catch(function () { alert("Có tài khoản chưa xử lý được."); }).then(load);
      return;
    }
    if (e.target === ov) ov.classList.add("hidden");
    var b = e.target.closest && e.target.closest("button[data-a]");
    if (!b) return;
    var a = b.dataset.a, u = b.dataset.u;
    if (a === "reset") {
      var np = prompt("Nhập mật khẩu mới cho " + u + " (ít nhất 6 ký tự):");
      if (!np || np.length < 6) return;
      fetch("/api/admin/reset", { method: "POST", headers: { "content-type": "application/json", Authorization: "Bearer " + tok() }, body: JSON.stringify({ u: u, np: np }) }).then(load);
    } else if (a === "ban") {
      var ban = b.dataset.b === "1";
      if (!confirm((ban ? "Khóa tài khoản " : "Mở khóa tài khoản ") + u + "?")) return;
      fetch("/api/admin/ban", { method: "POST", headers: { "content-type": "application/json", Authorization: "Bearer " + tok() }, body: JSON.stringify({ u: u, banned: ban }) }).then(load);
    } else if (a === "del") {
      if (!confirm("XÓA VĨNH VIỄN tài khoản " + u + " và toàn bộ thống kê?")) return;
      fetch("/api/admin/delete", { method: "POST", headers: { "content-type": "application/json", Authorization: "Bearer " + tok() }, body: JSON.stringify({ u: u }) }).then(load);
    }
  });

  btn.onclick = function () { ov.classList.remove("hidden"); load(); };
  ov.querySelector("#admx").onclick = function () { ov.classList.add("hidden"); };
  ov.querySelector("#admrf").onclick = load;
  ov.querySelector("#admq").addEventListener("input", render);

  setInterval(function () { btn.classList.toggle("hidden", !isAdmin()); }, 1000);
  window.ADMIN_DASH = { open: function () { if (isAdmin()) { ov.classList.remove("hidden"); load(); } } };
})();
