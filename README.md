Caro Excel – Caro 2 người, Cờ tỉ phú 4 người, Vẽ & đoán chữ 10 người (Cloudflare Workers + Durable Objects)
`public/index.html`  : giao diện (giống Excel) + chơi với máy + chơi online
`src/worker.js`      : máy chủ. Mỗi phòng là 1 Durable Object, giữ trạng thái ván cờ,
kiểm tra luật (đúng lượt, ô trống, thắng 5 quân) và đẩy realtime qua WebSocket.
`src/mono.mjs`       : luật Cờ tỉ phú (Sheet2)
`src/draw.mjs`       : máy chủ trò Vẽ & đoán chữ (Sheet3) – giữ từ khóa bí mật, chấm đáp án, tính điểm, đếm giờ
`src/words.mjs`      : kho từ khóa (~850 từ, 17 chủ đề, 3 mức Dễ/Vừa/Khó) – thêm từ mới ở đây
`public/draw.js`     : giao diện Sheet3 (khung vẽ nổi như đối tượng Excel, bảng điểm nằm trong ô)
`wrangler.toml`      : cấu hình deploy
Deploy (làm 1 lần)
Cài Node.js bản LTS: https://nodejs.org
Mở Terminal/PowerShell trong thư mục này, chạy:
npm install
npx wrangler login      (trình duyệt mở ra, bấm Allow)
npx wrangler deploy
Cuối lệnh cuối sẽ in link dạng https://caro-excel.<subdomain>.workers.dev
Chạy thử trên máy
       npx wrangler dev        (mở http://localhost:8787 bằng 2 tab)

Sheet3 – Vẽ & đoán chữ (tối đa 10 người)
Các sheet: Sheet1 = Caro, Sheet2 = Cờ tỉ phú, Sheet3 = Vẽ & đoán chữ, Sheet4 = bảng "giả" (phím Esc).
Mỗi lượt máy chủ chọn ngẫu nhiên 1 người vẽ; người đó chọn 1 trong 3 từ (dễ/vừa/khó), 15 giây không chọn thì tự chọn.
Người đoán gõ đáp án (có/không dấu, có/không "con/cái/chiếc..." đều được). Từ khóa KHÔNG được gửi cho người đoán
cho tới khi họ đoán đúng hoặc hết lượt. Chữ cái được gợi ý dần theo thời gian.
Điểm người đoán = (100 + 400 × thời gian còn lại) × hệ số thứ tự (1.0 / 0.8 / 0.65 / 0.5 / 0.4…); người vẽ nhận điểm theo số người đoán đúng.
Chủ phòng chọn số vòng (1–6) và thời gian vẽ (30–150 giây) trong phòng chờ.
Link mời có dạng `https://…/#dK7QA`.
Khi deploy lần đầu sau bản này, `wrangler deploy` sẽ tự chạy migration `v3` (tạo Durable Object `DrawRoom`).
