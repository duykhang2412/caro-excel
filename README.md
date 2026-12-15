# Caro Excel – online 2 người (Cloudflare Workers + Durable Objects)

- `public/index.html`  : giao diện (giống Excel) + chơi với máy + chơi online
- `src/worker.js`      : máy chủ. Mỗi phòng là 1 Durable Object, giữ trạng thái ván cờ,
                         kiểm tra luật (đúng lượt, ô trống, thắng 5 quân) và đẩy realtime qua WebSocket.
- `wrangler.toml`      : cấu hình deploy

## Deploy (làm 1 lần)
1. Cài Node.js bản LTS: https://nodejs.org
2. Mở Terminal/PowerShell trong thư mục này, chạy:
       npm install
       npx wrangler login      (trình duyệt mở ra, bấm Allow)
       npx wrangler deploy
3. Cuối lệnh cuối sẽ in link dạng https://caro-excel.<subdomain>.workers.dev

## Chạy thử trên máy
       npx wrangler dev        (mở http://localhost:8787 bằng 2 tab)
