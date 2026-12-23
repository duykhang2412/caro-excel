// Hồ sơ thành viên (chính chủ tự sửa, admin xem và sửa được mọi người)
(function () {
  function el(tag, css, txt) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (txt !== undefined) e.textContent = txt; return e; }
  function api(path, opt) {
    opt = opt || {}; opt.headers = { Authorization: "Bearer " + (window.AUTH ? AUTH.token() : "") };
    return fetch(path, opt).then(function (r) { return r.json(); }).then(function (d) { if (!d.ok) throw new Error("Không thực hiện được. Hãy đăng nhập lại hoặc thử ảnh khác."); return d; });
  }
  function upload(file, kind, max) {
    return createImageBitmap(file).then(function (img) {
      var s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
      var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, "image/jpeg", 0.8); });
    }).then(function (blob) { return api("/api/upload?k=" + kind, { method: "POST", body: blob }); }).then(function (d) { return d.url; });
  }
  var box = el("dialog", "width:min(420px,92vw);max-height:90vh;overflow:auto;background:var(--bg);color:var(--fg);border:1px solid var(--line);padding:16px;font:13px 'Segoe UI',Arial,sans-serif");
  document.body.appendChild(box);
  function open(u) {
    var me = AUTH.user(), q = "/api/profile?u=" + encodeURIComponent(u || me);
    api(q).then(function (d) {
      var p = d.profile, own = d.u === me, inputs = {};
      box.textContent = "";
      box.appendChild(el("h3", "margin:0 0 8px", "Hồ sơ: " + d.u));
      var av = el("img", "width:96px;height:96px;border-radius:50%;object-fit:cover;background:var(--line)"); av.alt = "Ảnh đại diện"; if (p.avatar) av.src = p.avatar; box.appendChild(av);
      if (own) {
        var f = el("input", "display:block;margin:6px 0"); f.type = "file"; f.accept = "image/*"; f.setAttribute("aria-label", "Đổi ảnh đại diện");
        f.onchange = function () { if (f.files[0]) upload(f.files[0], "a", 256).then(function (url) { av.src = url; }).catch(function (e) { alert(e.message); }); };
        box.appendChild(f);
      }
      [["name", "Họ tên", "text"], ["birthday", "Ngày sinh", "date"], ["phone", "Điện thoại", "tel"], ["email", "Email", "email"], ["bio", "Giới thiệu", "text"]].forEach(function (x) {
        var l = el("label", "display:block;margin-top:8px", x[1]), i = el("input", "display:block;width:100%;box-sizing:border-box;padding:5px");
        i.type = x[2]; i.value = p[x[0]] || ""; inputs[x[0]] = i; l.appendChild(i); box.appendChild(l);
      });
      if (d.user) box.appendChild(el("p", "", "Tham gia: " + new Date(d.user.created).toLocaleDateString("vi-VN") + ". Hoạt động cuối: " + (d.user.last_seen ? new Date(d.user.last_seen).toLocaleString("vi-VN") : "chưa có") + ". Trạng thái: " + (d.user.banned ? "bị khóa" : "bình thường") + "."));
      d.stats.forEach(function (s) { box.appendChild(el("div", "", s.g === "2048" ? "2048: kỷ lục " + s.best : s.g + ": " + s.wins + " thắng, " + s.losses + " thua, " + s.draws + " hòa")); });
      var save = el("button", "margin:12px 8px 0 0;padding:6px 14px", "Lưu hồ sơ"), close = el("button", "padding:6px 14px", "Đóng");
      save.onclick = function () {
        var b = {}; for (var k in inputs) b[k] = inputs[k].value;
        api(q, { method: "POST", body: JSON.stringify(b) }).then(function () { save.textContent = "Đã lưu"; }).catch(function (e) { alert(e.message); });
      };
      close.onclick = function () { box.close(); };
      box.appendChild(save); box.appendChild(close);
      if (!box.open) box.showModal();
    }).catch(function (e) { alert(e.message); });
  }
  box.addEventListener("keydown", function (e) { e.stopPropagation(); });
  function card(u) {
    api("/api/card?u=" + encodeURIComponent(u)).then(function (d) {
      var c = d.card; box.textContent = "";
      var av = el("img", "width:96px;height:96px;border-radius:50%;object-fit:cover;background:var(--line)"); av.alt = ""; if (c.avatar) av.src = c.avatar;
      var close = el("button", "padding:6px 14px", "Đóng"); close.onclick = function () { box.close(); };
      box.append(av, el("h3", "", c.name || c.u), el("p", "", "@" + c.u), el("p", "", c.bio || "Chưa có giới thiệu."), close);
      if (!box.open) box.showModal();
    }).catch(function (e) { alert(e.message); });
  }
  window.PROFILE = { open: open, card: card, upload: upload };
})();
