// Menu chung, link mời, thông báo, công cụ quản trị
(function () {
  function el(tag, txt, css) { var e = document.createElement(tag); if (txt) e.textContent = txt; if (css) e.style.cssText = css; return e; }
  function api(p, body) {
    return fetch(p, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + AUTH.token() }, body: body && JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (d) { if (!d.ok) throw new Error("Lỗi"); return d; });
  }
  var menu = el("details", "", "position:fixed;right:8px;bottom:34px;z-index:20;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:6px 10px;font:12px 'Segoe UI',sans-serif;max-height:70vh;overflow:auto");
  var head = el("summary", "☰ Menu"), note = el("div", "", "position:fixed;left:50%;top:4px;transform:translateX(-50%);max-width:90vw;z-index:30;background:#fff4ce;color:#222;padding:6px 12px;border-radius:6px;cursor:pointer");
  var dlg = el("dialog", "", "width:min(560px,92vw);max-height:80vh;overflow:auto;background:var(--bg);color:var(--fg)");
  menu.appendChild(head); note.hidden = true; note.title = "Bấm để ẩn"; document.body.append(menu, note, dlg);
  function item(label, fn) { var b = el("button", label, "display:block;width:100%;margin:4px 0;cursor:pointer"); b.type = "button"; b.onclick = fn; menu.appendChild(b); return b; }
  item("👤 Hồ sơ của tôi", function () { PROFILE.open(); });
  var pr = document.getElementById("prbtn"); if (pr) { pr.style.cssText = "position:static;display:block;width:100%;margin:4px 0"; menu.appendChild(pr); }
  item("🔗 Sao chép link mời", function () {
    var r = window.ROOM; if (!r) return alert("Hãy vào một phòng chơi trước.");
    var p = r[1] === "ws" ? "" : r[1] === "wsn" || r[1] === "wsf" ? "join-" + r[1].slice(2) + "-" : r[1].slice(2);
    var link = location.origin + location.pathname + "#" + p + r[2];
    navigator.clipboard.writeText(link).then(function () { alert("Đã sao chép: " + link); }, function () { prompt("Sao chép link:", link); });
  });
  var mute = item("", function () { localStorage.setItem("ss:mute", localStorage.getItem("ss:mute") === "1" ? "0" : "1"); label(); });
  function label() { mute.textContent = localStorage.getItem("ss:mute") === "1" ? "🔕 Âm báo: tắt" : "🔔 Âm báo: bật"; }
  label();
  var kick = document.getElementById("kickbox"); if (kick) { kick.style.cssText = ""; menu.appendChild(kick); }
  function show(title, nodes) { dlg.textContent = ""; var x = el("button", "Đóng"); x.onclick = function () { dlg.close(); }; dlg.append(x, el("h3", title)); nodes.forEach(function (n) { dlg.appendChild(n); }); if (!dlg.open) dlg.showModal(); }
  function mb(n) { return ((n || 0) / 1048576).toFixed(2) + " MB"; }
  function when(t) { return new Date(t).toLocaleString("vi-VN"); }
  var adm = [
    item("📊 Tổng quan", function () {
      Promise.all([api("/api/admin/list"), api("/api/admin/overview")]).then(function (a) {
        var s = a[0].summary, o = a[1], name = { a: "Ảnh đại diện", c: "Ảnh chat", s: "Sticker", e: "Emoji" };
        show("Tổng quan", [el("p", "Đang online: " + s.onlineUsers + " / " + s.totalUsers + " tài khoản"), el("p", "Mới trong 7 ngày: " + o.fresh.length + (o.fresh.length ? " (" + o.fresh.map(function (x) { return x.u; }).join(", ") + ")" : "")), el("p", "Dung lượng ảnh: " + mb(o.usage.reduce(function (t, x) { return t + x.size; }, 0)))].concat(o.usage.map(function (x) { return el("div", name[x.kind] + ": " + x.n + " ảnh, " + mb(x.size)); })));
      });
    }),
    item("🖼️ Kho ảnh", function gallery() {
      api("/api/admin/images").then(function (d) {
        show("Kho ảnh (200 ảnh mới nhất)", d.items.map(function (x) {
          var f = el("figure", "", "display:inline-block;width:110px;margin:4px;text-align:center"), i = el("img", "", "width:100px;height:100px;object-fit:contain"), b = el("button", "Xóa");
          i.src = "/img/" + x.id; i.alt = "";
          b.onclick = function () { if (confirm("Xóa ảnh này?")) api("/api/admin/imgdel", { id: x.id }).then(gallery); };
          f.append(i, el("figcaption", x.u + " · " + ({ a: "đại diện", c: "chat", s: "sticker", e: "emoji" })[x.kind]), b); return f;
        }));
      });
    }),
    item("📢 Đăng thông báo", function () { var t = prompt("Nội dung thông báo (để trống để gỡ):", note.textContent); if (t !== null) api("/api/admin/notice", { text: t }).then(sync); }),
    item("📜 Nhật ký quản trị", function () { api("/api/admin/log").then(function (d) { show("Nhật ký quản trị", d.items.map(function (x) { return el("div", when(x.at) + " · " + x.act + " · " + x.target); })); }); })
  ];
  var seen = "";
  function sync() {
    if (!window.AUTH || !AUTH.user()) return;
    api("/api/social").then(function (d) {
      window.AV = d.avatars; if (d.notice !== note.textContent) seen = "";
      note.textContent = d.notice; note.hidden = !d.notice || seen === d.notice;
      head.textContent = "☰ " + AUTH.user();
      if (AV[AUTH.user()]) { var i = el("img", "", "width:20px;height:20px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:4px"); i.src = AV[AUTH.user()]; i.alt = ""; head.prepend(i); }
    }).catch(function () {});
  }
  note.onclick = function () { seen = note.textContent; note.hidden = true; };
  setInterval(function () {
    var u = window.AUTH && AUTH.user();
    menu.hidden = !u; if (!u) note.hidden = true;
    adm.forEach(function (b) { b.hidden = u !== "admin"; });
    menu.style.right = document.documentElement.classList.contains("cdock") ? "308px" : "8px";
  }, 500);
  sync(); setTimeout(sync, 3000); setInterval(sync, 30000);
  var j = /^#join-([nf])-([A-Z0-9]{4})$/.exec(location.hash);
  if (j) setTimeout(function () {
    var n = j[1] === "n"; if (window.__sheet) __sheet(n ? 11 : 10);
    setTimeout(function () { var i = document.getElementById(n ? "ncode" : "tcode"), b = document.getElementById(n ? "njoin" : "tjoin"); if (i && b) { i.value = j[2]; b.click(); } }, 500);
  }, 1500);
})();
