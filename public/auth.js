// Trang chào + đăng nhập / đăng ký. Việc kiểm tra mật khẩu và lưu tài khoản nằm ở máy chủ (src/auth.mjs, src/accounts.mjs).
(function () {
  var K = "ss:auth", mem = "", $ = function (i) { return document.getElementById(i); };
  function parse(t) { try { var b = String(t).split(".")[0].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(atob(b)); } catch (e) { return null; } }
  function token() {
    var t = mem; try { t = t || localStorage.getItem(K) || ""; } catch (e) {}
    var o = t && parse(t); return o && o.exp > Date.now() ? t : "";
  }
  window.AUTH = {
    token: token,
    user: function () { var o = parse(token()); return o ? o.u : ""; },
    q: function () { return "?t=" + encodeURIComponent(token()); },           // gắn vào địa chỉ WebSocket
    logout: function () { mem = ""; try { localStorage.removeItem(K); } catch (e) {} location.hash = ""; location.reload(); }
  };

  var h = new Date().getHours();
  $("lgr").textContent = h < 11 ? "Chào buổi sáng" : h < 14 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối";
  if (document.documentElement.classList.contains("locked")) setTimeout(function () { try { $("lu").focus(); } catch (e) {} }, 50);

  var reg = false;
  function setMode(r) {
    reg = r; $("lerr").textContent = "";
    $("ltit").textContent = r ? "Đăng ký" : "Đăng nhập";
    $("lsub").textContent = r ? "Tạo tài khoản mới (tên 3–20 ký tự a-z, 0-9, _ . -; mật khẩu từ 6 ký tự)." : "Đăng nhập để mở sổ làm việc của bạn.";
    $("lgo").textContent = r ? "Đăng ký" : "Đăng nhập";
    $("lp2w").style.display = r ? "" : "none"; $("lp2").required = r;
    $("lp").autocomplete = r ? "new-password" : "current-password";
    $("lsw").innerHTML = r ? 'Đã có tài khoản? <a href="#" id="lswa">Đăng nhập</a>' : 'Chưa có tài khoản? <a href="#" id="lswa">Đăng ký</a>';
    $("lswa").onclick = function (e) { e.preventDefault(); setMode(!reg); };
  }
  setMode(false);

  $("lform").addEventListener("submit", function (e) {
    e.preventDefault();
    var u = $("lu").value.trim(), p = $("lp").value, err = $("lerr"), b = $("lgo"), lbl = b.textContent;
    if (reg && p !== $("lp2").value) { err.textContent = "Mật khẩu nhập lại không khớp."; return; }
    err.textContent = ""; b.disabled = true; b.textContent = "Đang xử lý…";
    fetch(reg ? "/api/register" : "/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ u: u, p: p }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { st: r.status, d: d }; }); })
      .then(function (x) {
        if (x.d && x.d.ok && x.d.token) {
          mem = x.d.token; try { localStorage.setItem(K, x.d.token); } catch (e) {}
          $("lp").value = ""; $("lp2").value = "";
          document.documentElement.classList.remove("locked");
          window.dispatchEvent(new Event("ss:login"));
          window.dispatchEvent(new Event("resize"));            // để các sheet tính lại kích thước sau khi hiện ra
        } else {
          var c = x.d && x.d.error;
          err.textContent = reg
            ? (c === "exists" ? "Tên tài khoản đã có người dùng." : c === "name" ? "Tên tài khoản 3–20 ký tự: a-z, 0-9, _ . -" : c === "pw" ? "Mật khẩu tối thiểu 6 ký tự." : "Không đăng ký được, thử lại sau.")
            : (x.st === 429 ? "Nhập sai quá nhiều lần. Thử lại sau " + Math.max(1, Math.ceil(((x.d && x.d.wait) || 300) / 60)) + " phút." : x.st === 401 ? "Sai tài khoản hoặc mật khẩu." : "Không đăng nhập được, thử lại sau.");
        }
      })
      .catch(function () { err.textContent = "Không kết nối được máy chủ."; })
      .then(function () { b.disabled = false; b.textContent = reg ? "Đăng ký" : "Đăng nhập"; });
  });
})();
