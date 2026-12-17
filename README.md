Caro Excel – Caro 2 người + Vẽ & đoán chữ 10 người (Cloudflare Workers + Durable Objects)
Giao diện giả dạng Excel. Mở trang sẽ thấy trang chào + đăng nhập (tài khoản tạm: `admin` / `123456`).
Sheet	Nội dung
Sheet1	Caro (chơi với máy hoặc online 2 người) – bàn cờ dạng Table, ký hiệu OK/NG trong ô
Sheet2	Vẽ & đoán chữ (tối đa 10 người, ai cũng chat được qua nút Comments 💬)
Sheet3	Bảng tin tức cập nhật mỗi ngày (cũng là màn hình "ẩn": bấm Esc ở bất kỳ đâu để chuyển sang, bấm lại để quay về)
Các file
`public/index.html`  : giao diện chính (Excel, Caro, trang chào, bảng tin tức)
`public/auth.js`     : trang đăng nhập phía trình duyệt
`public/draw.js`     : giao diện Sheet2 (Vẽ & đoán chữ)
`public/chat.js`     : khung Comments
`src/worker.js`      : cửa vào của máy chủ + phòng Caro (Durable Object)
`src/auth.mjs`       : đăng nhập (danh sách tài khoản `USERS` nằm ở đầu file) + token ký HMAC, hết hạn sau 24 giờ
`src/news.mjs`       : lấy tiêu đề tin từ RSS (VnExpress, Tuổi Trẻ, Thanh Niên), cache 10 phút
`src/draw.mjs`       : máy chủ Vẽ & đoán chữ – giữ từ khóa bí mật, chấm đáp án, tính điểm, đếm giờ
`src/words.mjs`      : kho từ khóa (~850 từ, 17 chủ đề, 3 mức Dễ/Vừa/Khó) – thêm từ mới ở đây
`wrangler.toml`      : cấu hình deploy
Deploy (làm 1 lần)
Cài Node.js bản LTS: https://nodejs.org
Mở Terminal/PowerShell trong thư mục này, chạy:
npm install
npx wrangler login      (trình duyệt mở ra, bấm Allow)
npx wrangler secret put SESSION_SECRET     (nhập 1 chuỗi ngẫu nhiên dài – dùng để ký token đăng nhập)
npx wrangler deploy
Cuối lệnh cuối sẽ in link dạng https://caro-excel.<subdomain>.workers.dev
> Nếu bỏ qua bước `SESSION_SECRET`, hệ thống dùng khoá mặc định nằm trong mã nguồn – vẫn chạy được nhưng **không an toàn**
> (ai đọc mã nguồn cũng tự tạo được token). Hãy đặt khoá riêng trước khi chia sẻ link.
Chạy thử trên máy
       npx wrangler dev        (mở http://localhost:8787 bằng 2 tab)

Ghi chú
Đăng nhập được kiểm tra ở máy chủ (`/api/login`); các kết nối WebSocket vào phòng và `/api/news` đều phải kèm token hợp lệ.
Muốn thêm tài khoản: sửa `USERS` trong `src/auth.mjs` (hoặc thay bằng D1/KV sau này).
Trò Cờ tỉ phú đã bị xoá. Migration `v4` trong `wrangler.toml` sẽ gỡ Durable Object `MonoRoom` khi deploy.
Bảng tin tức lấy RSS từ phía máy chủ; nếu không lấy được nguồn nào thì hiện danh sách dự phòng (đổi theo ngày, không có link).
Link mời phòng vẽ có dạng `https://…/#dK7QA`.
