// Hướng dẫn: nút "❓ Hướng dẫn" trên mỗi sheet và trang tổng hợp ở tab 📘 (sửa nội dung trong mảng H)
(function () {
  // [số sheet (0 = chung), tiêu đề, các ý]
  var H = [
    [0, "Chung", [
      "Đăng ký hoặc đăng nhập để vào. Chọn trò ở thanh Sheet dưới cùng.",
      "Chơi cùng bạn: một người tạo phòng, gửi mã 4 ký tự (hoặc ☰ Menu → Sao chép link mời) cho những người còn lại.",
      "Esc: chuyển nhanh sang bảng tin (Sheet3) và quay lại. Ctrl+K: tìm nhanh.",
      "💬 Comments: chat tổng và chat riêng của phòng đang chơi.",
      "Tab TIỆN ÍCH: hồ sơ, đổi mật khẩu, xếp hạng, đầu hàng, xin hòa, xem lại ván, đăng xuất. Tab View: giao diện sáng/tối, thu phóng, độ rộng cột."
    ]],
    [1, "Sheet1 · Caro", [
      "Mục tiêu: xếp 5 ô liền nhau (ngang, dọc hoặc chéo).",
      "Chơi với máy: bấm Chạy cục bộ. Chơi online: Tạo phiên mới rồi gửi mã cho bạn; người vào sau được xem.",
      "Có thể giới hạn 15, 30 hoặc 60 giây mỗi nước khi tạo phòng. Đầu hàng và xin hòa ở tab TIỆN ÍCH."
    ]],
    [2, "Sheet2 · Vẽ & đoán chữ", [
      "Tối đa 10 người, cần ít nhất 2 người để bắt đầu.",
      "Chủ phòng chọn số vòng và thời gian vẽ. Mỗi lượt một người chọn từ và vẽ, những người còn lại gõ đáp án vào ô đoán rồi Enter.",
      "Đoán đúng càng sớm càng nhiều điểm. Gợi ý chữ cái mở dần theo thời gian."
    ]],
    [3, "Sheet3 · Bảng tin", ["Tin tức cập nhật hằng ngày, dùng làm màn hình che. Bấm Esc để quay lại."]],
    [4, "Sheet4 · Dò mìn", [
      "Tối đa 8 người cùng mở một bảng 16×16 có 40 mìn. Có thể chơi với máy.",
      "Số trong ô là số mìn ở 8 ô xung quanh. Lần mở đầu tiên luôn an toàn.",
      "Cắm cờ: chuột phải, hoặc bật Chế độ cắm cờ (dùng cho điện thoại).",
      "Mỗi ô an toàn +1 điểm, trúng mìn −5 điểm. Mở hết ô an toàn, ai nhiều điểm nhất thắng."
    ]],
    [5, "Sheet5 · Bulls and Cows", [
      "2 người (hoặc đấu máy). Mỗi người giấu một số 4 chữ số khác nhau rồi lần lượt đoán số của đối thủ.",
      "Bull: đúng số, đúng chỗ. Cow: đúng số, sai chỗ. Ai được 4 Bull trước thì thắng."
    ]],
    [6, "Sheet6 · Đua gõ chữ", [
      "Tối đa 6 người (hoặc đấu máy). Chủ phòng bấm bắt đầu.",
      "Đếm ngược xong thì gõ đúng đoạn văn vào ô nhập. Ai hoàn thành trước thắng."
    ]],
    [7, "Sheet7 · Connect 4", [
      "2 người (hoặc đấu máy), bàn 7 cột × 6 hàng.",
      "Bấm vào cột để thả quân. Xếp được 4 quân liền nhau trước là thắng; đầy bàn thì hòa."
    ]],
    [8, "Sheet8 · Cờ vua", [
      "2 người (hoặc đấu máy). Bấm vào quân rồi bấm vào ô muốn đi. Quân ghi bằng chữ K Q R B N P.",
      "Chiếu hết để thắng. Có nhập thành, bắt tốt qua đường; Tốt tới cuối bàn tự phong Hậu.",
      "Mỗi ván mới đổi màu quân."
    ]],
    [9, "Sheet9 · 2048", [
      "Chơi một mình. Dùng phím mũi tên, vuốt, hoặc các nút bên cạnh để trượt ô.",
      "Hai ô cùng số chạm nhau sẽ gộp lại. Cố tạo ô 2048; kỷ lục được lưu theo tài khoản."
    ]],
    [10, "Sheet10 · Đấu Trường Ô Tính", [
      "Bạn đấu với 7 máy. Vòng 🛒 đi chợ (người ít máu chọn trước), 👾 đánh quái lấy mảnh đồ, ⚔ đấu người chơi.",
      "Chuẩn bị 30 giây, hết giờ tự giao tranh. Mua quân ở cửa hàng, bấm quân rồi bấm ô để xếp.",
      "Bấm mảnh đồ rồi bấm quân để gắn; 2 mảnh trên cùng quân tự ghép. 3 quân giống nhau lên sao.",
      "Phím D đổi cửa hàng, F mua XP, E bán quân."
    ]],
    [11, "Sheet11 · Nối chữ", [
      "Tạo phòng, chờ bạn hoặc Thêm máy (dễ, vừa, khó), tối đa 10 người, rồi Bắt đầu.",
      "Nối từ 2 tiếng: tiếng đầu phải là tiếng cuối của từ trước, không lặp lại, phải có trong từ điển.",
      "Chủ phòng chọn 10, 20, 30 hoặc 60 giây mỗi lượt; hết giờ bị loại.",
      "Đúng +1 điểm, trả lời trong nửa thời gian đầu +2, người cuối cùng còn lại +5. Chỉ ván không có máy mới tính xếp hạng."
    ]],
    [14, "Sheet14 · Ai là gián điệp", [
      "3 đến 20 người. Dân thường nhận cùng một từ, Gián điệp nhận từ gần giống, Mr. White không có từ. Bạn chỉ thấy từ của mình, không được biết trước vai.",
      "Mô tả (70 giây): gõ một gợi ý về từ của bạn rồi Enter, không được nói chính từ đó. Gợi ý chỉ công bố khi hết giờ hoặc mọi người đã gửi.",
      "Bình chọn (60 giây): thảo luận ở 💬 Comments, chọn người nghi ngờ hoặc bỏ phiếu trắng. Người nhiều phiếu nhất bị loại; hòa thì những người hòa mô tả thêm.",
      "Mr. White bị loại được 30 giây đoán từ của dân thường, đoán đúng là thắng.",
      "Dân thường thắng khi loại hết Gián điệp và Mr. White. Phe còn lại thắng khi chỉ còn tối đa 1 Dân thường.",
      "Trưởng phòng hoặc admin có nút ⏭ để kết thúc sớm phần mô tả hoặc bình chọn. Nếu trưởng phòng mất kết nối, người vào sớm nhất đang online tạm thay."
    ]],
    [13, "汉 Hán ngữ", [
      "Bài học: bấm chữ Hán để nghe. Trắc nghiệm, Từ vựng (lọc theo chủ đề, gõ pinyin không dấu).",
      "Trò chơi: đoán thanh, chọn nghĩa, gõ pinyin, lật thẻ. Tiến độ lưu trên trình duyệt này."
    ]]
  ];
  function list(x) { return "<ul style=\"padding-left:20px;margin:8px 0\">" + x[2].map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>"; }

  var w = document.createElement("div"); w.className = "wrap hidden"; w.id = "hwrap"; document.getElementById("main").appendChild(w);
  w.innerHTML = '<div style="max-width:70ch;margin:auto;padding:16px;font-size:14px;line-height:1.6"><h2>Hướng dẫn sử dụng</h2>' + H.map(function (x, i) {
    return "<details" + (i ? "" : " open") + ' style="border-bottom:1px solid var(--line);padding:8px 0"><summary style="cursor:pointer;font-weight:600">' + x[1] + "</summary>" + list(x) + "</details>";
  }).join("") + "</div>";

  var btn = document.createElement("button"), dlg = document.createElement("dialog"), cur = 1;
  btn.type = "button"; btn.id = "helpbtn"; btn.textContent = "❓ Hướng dẫn"; btn.title = "Cách chơi ở sheet này";
  btn.style.cssText = "flex:none;margin:0 6px;padding:2px 8px;cursor:pointer;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:4px;font:12px 'Segoe UI',sans-serif";
  dlg.style.cssText = "width:min(560px,92vw);max-height:80vh;overflow:auto;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;font:14px/1.6 'Segoe UI',sans-serif";
  document.getElementById("fbar").appendChild(btn); document.body.appendChild(dlg);
  btn.onclick = function () {
    var x = H.filter(function (h) { return h[0] === cur; })[0]; if (!x) return;
    dlg.innerHTML = '<button type="button" style="float:right;cursor:pointer">Đóng</button><h3 style="margin:0">' + x[1] + "</h3>" + list(x);
    dlg.firstChild.onclick = function () { dlg.close(); };
    dlg.showModal();
  };

  window.HELP = {
    show: function (v) { w.classList.toggle("hidden", !v); },
    // Sheet3 là màn hình che nên không hiện nút; đổi sheet thì đóng hộp đang mở
    sheet: function (n) { cur = n; btn.hidden = n === 3 || n === 12; if (dlg.open) dlg.close(); }
  };
})();
