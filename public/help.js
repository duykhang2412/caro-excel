// Trang Hướng dẫn (sửa nội dung trong mảng H)
(function () {
  var H = [
 ["汉 Hán ngữ", "Chọn mục: Bài học (bấm chữ Hán để nghe), Trắc nghiệm, Từ vựng (lọc theo chủ đề, gõ pinyin không dấu), Trò chơi (đoán thanh, chọn nghĩa, gõ pinyin, lật thẻ) và Tiến độ lưu trên trình duyệt này."],
 [
  "Chung",
  "Đăng ký hoặc đăng nhập để vào. Chọn trò ở thanh Sheet dưới cùng. Esc: chuyển nhanh sang bảng tin (Sheet3) và quay lại. Ctrl+K: tìm nhanh. 💬 Comments: chat ở Sheet1, Sheet2. Tab TIỆN ÍCH: hồ sơ, đổi mật khẩu, xếp hạng, đầu hàng, xin hòa, xem lại ván, đăng xuất. Tab View: giao diện sáng/tối, thu phóng, độ rộng cột. Nút Online: xem ai đang trực tuyến."
 ],
 [
  "Sheet1 · Caro",
  "Xếp 5 ô liền nhau (ngang, dọc, chéo) để thắng. Chơi với máy: nút Chạy cục bộ. Online: Tạo phiên mới, gửi mã 4 ký tự cho bạn; người vào sau được xem. Có thể giới hạn 15/30/60 giây mỗi nước."
 ],
 [
  "Sheet2 · Vẽ & đoán chữ",
  "Tối đa 10 người. Một người vẽ từ khóa, những người còn lại đoán qua Comments."
 ],
 [
  "Sheet3 · Bảng tin",
  "Tin tức cập nhật hằng ngày, dùng làm màn hình che."
 ],
 [
  "Sheet4 · Dò mìn",
  "Tối đa 8 người, bảng 16×16, 40 mìn. Ô an toàn +1 điểm, trúng mìn −5 điểm."
 ],
 [
  "Sheet5 · Bulls and Cows",
  "Mỗi người giấu một số 4 chữ số khác nhau rồi lần lượt đoán. Bull: đúng số, đúng chỗ. Cow: đúng số, sai chỗ."
 ],
 [
  "Sheet6 · Đua gõ chữ",
  "Tối đa 6 người gõ cùng một đoạn văn, ai về đích trước thắng."
 ],
 [
  "Sheet7 · Connect 4",
  "Thả quân vào cột, xếp 4 quân liền nhau."
 ],
 [
  "Sheet8 · Cờ vua",
  "2 người, chiếu hết để thắng; có nhập thành, bắt tốt qua đường, phong Hậu."
 ],
 [
  "Sheet9 · 2048",
  "Dùng phím mũi tên để gộp các ô số giống nhau."
 ],
 [
  "Sheet10 · Đấu Trường Ô Tính","Bạn đấu với 7 máy. Vòng 🛒 đi chợ (người ít máu chọn trước), 👾 đánh quái lấy mảnh đồ, ⚔ đấu người chơi. Chuẩn bị 30 giây, hết giờ tự giao tranh. Mua quân ở cửa hàng, bấm quân rồi bấm ô để xếp. Bấm mảnh đồ rồi bấm quân để gắn; 2 mảnh trên cùng quân tự ghép. 3 quân giống nhau lên sao. Phím D đổi cửa hàng, F mua XP, E bán quân."
 ],
 [
  "Sheet11 · Nối chữ",
  "Tạo phòng, chờ bạn (tối đa 4) hoặc Thêm máy (dễ, vừa, khó), rồi Bắt đầu. Nối từ 2 tiếng: tiếng đầu phải là tiếng cuối của từ trước, không lặp lại, phải có trong từ điển. Mỗi lượt 20 giây, hết giờ bị loại. Đúng +1 điểm, trả lời trong 10 giây đầu +2, người còn lại cuối cùng +5. Chỉ ván không có máy mới tính vào bảng xếp hạng."
 ]
];
  var w = document.createElement("div"); w.className = "wrap hidden"; w.id = "hwrap"; document.getElementById("main").appendChild(w);
  w.innerHTML = '<div style="max-width:70ch;margin:auto;padding:16px;font-size:14px;line-height:1.6"><h2>Hướng dẫn sử dụng</h2>' + H.map(function (x, i) { return "<details" + (i ? "" : " open") + ' style="border-bottom:1px solid var(--line);padding:8px 0"><summary style="cursor:pointer;font-weight:600">' + x[0] + "</summary><p>" + x[1] + "</p></details>"; }).join("") + "</div>";
  window.HELP = { show: function (v) { w.classList.toggle("hidden", !v); } };
})();
