// Trang chào + đăng nhập. Tạm thời chỉ có tài khoản admin; việc kiểm tra mật khẩu nằm ở máy chủ (src/auth.mjs).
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

  $("lform").addEventListener("submit", function (e) {
    e.preventDefault();
    var u = $("lu").value.trim(), p = $("lp").value, err = $("lerr"), b = $("lgo");
    err.textContent = ""; b.disabled = true; b.textContent = "Đang đăng nhập…";
    fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ u: u, p: p }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { st: r.status, d: d }; }); })
      .then(function (x) {
        if (x.d && x.d.ok && x.d.token) {
          mem = x.d.token; try { localStorage.setItem(K, x.d.token); } catch (e) {}
          $("lp").value = "";
          document.documentElement.classList.remove("locked");
          window.dispatchEvent(new Event("ss:login"));
          window.dispatchEvent(new Event("resize"));            // để các sheet tính lại kích thước sau khi hiện ra
        } else err.textContent = x.st === 401 ? "Sai tài khoản hoặc mật khẩu." : "Không đăng nhập được, thử lại sau.";
      })
      .catch(function () { err.textContent = "Không kết nối được máy chủ."; })
      .then(function () { b.disabled = false; b.textContent = "Đăng nhập"; });
  });
})();
