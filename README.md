# Caro Excel

Giao diện giả dạng Excel, bên trong là 2 trò chơi nhiều người + 1 màn hình "ẩn":

| Sheet | Nội dung |
|---|---|
| Sheet1 | Caro (chơi với máy, hoặc online 2 người). Bàn cờ dạng Table, **chỉ tô màu ô, không có chữ OK/NG** |
| Sheet2 | Vẽ & đoán chữ (tối đa 10 người, chat qua nút Comments 💬) |
| Sheet3 | Bảng tin tức cập nhật hằng ngày. Cũng là màn hình "ẩn": bấm `Esc` ở bất kỳ đâu để chuyển sang, bấm lại để quay về |

Chạy trên Cloudflare Workers + Durable Objects. Không có database ngoài, không có bước build.

---

## 1. Cấu trúc file

```
wrangler.toml          Cấu hình deploy: binding, migration, thư mục public
src/
  worker.js            Cửa vào máy chủ: định tuyến /api/*, /ws/*, /wsd/*; chứa luôn class Room (phòng Caro)
  auth.mjs             Đăng ký, đăng nhập, ký và kiểm tra token (HMAC)
  accounts.mjs         Class Accounts: kho tài khoản (Durable Object + SQLite)
  draw.mjs             Class DrawRoom: phòng Vẽ & đoán chữ (từ khóa bí mật, chấm điểm, đếm giờ)
  words.mjs            Kho từ khóa cho Sheet2 (thêm từ mới ở đây)
  news.mjs             Lấy tiêu đề tin từ RSS, cache 10 phút
  mono.mjs             (KHÔNG DÙNG) Cờ tỉ phú đã bị xóa, file còn sót lại, có thể xóa
public/                Toàn bộ phần chạy trên trình duyệt (phục vụ như file tĩnh)
  index.html           Giao diện chính: Excel, Caro, trang chào + form đăng nhập/đăng ký, Sheet3
  auth.js              Form đăng ký/đăng nhập, lưu token, định nghĩa window.AUTH
  draw.js              Giao diện Sheet2
  chat.js              Khung Comments bên phải (window.CHAT)
  mono.js              (KHÔNG DÙNG) như mono.mjs
  manifest.webmanifest, icon-*.png
```

## 2. Dữ liệu lưu ở đâu

| Dữ liệu | Nơi lưu | Thời hạn |
|---|---|---|
| Tài khoản đăng ký (tên, salt, mật khẩu đã băm) | Durable Object `Accounts`, bảng SQLite `users`, 1 bản duy nhất tên `main` | Vĩnh viễn |
| Ván Caro, chat Caro | Durable Object `Room` (mỗi mã phòng 4 ký tự là 1 object) | Phòng không có người 6 giờ thì xóa |
| Phòng Vẽ & đoán chữ, chat | Durable Object `DrawRoom` | Tương tự |
| Token đăng nhập | `localStorage["ss:auth"]` trên trình duyệt | 24 giờ (`TTL_MS` trong `auth.mjs`) |
| Màu quân cờ, độ rộng cột, giao diện sáng/tối | `localStorage`: `ss:col`, `ss:cw`, `ss:theme` | Theo trình duyệt |
| Tắt thanh Security Warning | `sessionStorage["ss:sec"]` | Hết phiên |
| Định danh người chơi để kết nối lại phòng | `sessionStorage["ss:tok"]` | Hết phiên |

Mật khẩu **không** lưu nguyên văn: PBKDF2-SHA256, 100.000 vòng, salt ngẫu nhiên riêng cho từng tài khoản.

## 3. Luồng chạy chính

**Đăng nhập / đăng ký**
1. `auth.js` gửi `POST /api/login` hoặc `/api/register` với `{u, p}`.
2. `auth.mjs` kiểm tra rồi hỏi Durable Object `Accounts` (`/register` hoặc `/login`).
3. Thành công thì trả token `base64(json{u,exp}).chữ_ký_HMAC`; trình duyệt lưu vào `localStorage`.
4. Token được gắn vào mọi lời gọi cần quyền: `Authorization: Bearer …` cho `/api/news`, `?t=…` cho WebSocket (`AUTH.q()`).
5. Tài khoản `admin / 123456` là tài khoản dự phòng nằm cứng trong `USERS` ở `auth.mjs`. Tên này bị cấm đăng ký.

**Caro** (`index.html` + class `Room` trong `worker.js`)
- Máy chủ giữ trạng thái và kiểm tra luật, rồi gửi trạng thái cho cả 2 người qua WebSocket `/ws/<MÃ>`.
- Tin nhắn client → server: `join`, `move {r,c}`, `again`, `chat`. Server → client: `you`, `state`, `chat`, `chat-history`, `err`.
- Chế độ chơi với máy chạy hoàn toàn trong trình duyệt (hàm `aiMove`).

**Vẽ & đoán chữ**: `draw.js` ↔ `DrawRoom` (`draw.mjs`) qua WebSocket `/wsd/<MÃ>`. Từ khóa chỉ nằm ở máy chủ cho tới khi có người đoán đúng hoặc hết lượt.

## 4. Cấu trúc giao diện (`index.html`)

```
#land                 Trang chào + form đăng nhập (chỉ hiện khi <html class="locked">)
.tit / .tabrow / #rib Thanh tiêu đề, tab ribbon, ribbon (nội dung ribbon nằm trong biến P)
#fbar                 Thanh công thức
#main                 Khung ngang chứa: #wrap (Sheet1) | #dwrap (Sheet2) | #fake (Sheet3) | #ov | #dov
   #ov                Khung chọn phòng Caro, nằm bên phải Sheet1, tự ẩn khi vào chơi
   #dov               Khung chọn phòng Vẽ, nằm bên phải Sheet2, tự ẩn khi vào phòng
.sbar                 Thanh tab Sheet1/2/3
```

Các điểm móc nối cần nhớ:
- `sheet(n)` đổi sheet, bật/tắt đúng khung (`#ov`, `#dov`), rồi bắn sự kiện `resize`.
- `window.AUTH` (token, user, q, logout), `window.CHAT` (bind, recv, hist, toggle...), `window.DRAW` (on, show) là giao tiếp giữa các file.
- Sự kiện `ss:login` được bắn sau khi đăng nhập thành công.
- Quân cờ chỉ là class `X` / `O` trên `<td>`; màu lấy từ biến CSS `--cx` / `--co`.

## 5. Quy tắc khi sửa code (đọc trước khi cải tiến)

**Giao diện**
- Khung chọn phòng (`#ov`, `#dov`) **phải nằm trong `#main`**, không dùng `position: fixed` che màn hình. Người dùng cần thao tác các phần khác trong lúc khung còn hiện.
- `chat.js` đẩy bảng tính bằng `.cdock #main { margin-right: 300px }`. Đổi id `main` thì phải sửa cả `chat.js`.
- `draw.js` tự co bảng vẽ theo bề rộng `#dwrap`. Mỗi khi bạn ẩn/hiện một khung làm bề rộng đổi, hãy bắn `window.dispatchEvent(new Event("resize"))`.
- Không thêm chữ vào ô cờ Caro. Thông tin ai đi nước nào chỉ thể hiện bằng màu.
- Khi thêm màu mới, định nghĩa cả giao diện sáng và tối (`:root`, `@media (prefers-color-scheme:dark)`, `:root[data-theme="dark"]`).
- Trang đăng nhập dựa vào class `locked` ở thẻ `<html>`; đoạn script nhỏ ở đầu `<head>` quyết định bật class này. Đừng bỏ.

**Máy chủ**
- Mọi route mới dưới `/api/*` đã được `run_worker_first` trong `wrangler.toml` cho đi qua `worker.js`. Route ngoài `/api/*`, `/ws/*`, `/wsd/*` sẽ bị coi là file tĩnh.
- Route cần đăng nhập phải gọi `verify(token, env)` như `/api/news`.
- Luôn kiểm tra dữ liệu client gửi lên ở máy chủ (độ dài, kiểu, giới hạn tọa độ...). Đừng tin trình duyệt.

**Durable Object và migration (quan trọng nhất)**
- **Không đổi tên hoặc xóa class** `Room`, `DrawRoom`, `Accounts` nếu chưa làm migration đổi tên (`renamed_classes`). Nếu làm sai, toàn bộ dữ liệu của class đó (kể cả tài khoản) sẽ mất.
- Thêm Durable Object mới: viết class, `export` trong `worker.js`, thêm binding `[[durable_objects.bindings]]`, thêm migration mới với `tag` kế tiếp (hiện đã dùng đến `v5`) và `new_sqlite_classes`. **Không sửa các migration cũ.**
- Muốn đổi cấu trúc bảng `users`: thêm cột bằng `ALTER TABLE` trong constructor của `Accounts` (đừng xóa bảng).
- Giữ PBKDF2 ở 100.000 vòng: Cloudflare Workers không cho vượt mức này.
- Nếu đổi cách băm mật khẩu, tài khoản cũ sẽ không đăng nhập được; phải hỗ trợ cả cách cũ và mới.

**Bảo mật**
- Đặt `SESSION_SECRET` (xem mục 6). Nếu không, hệ thống dùng khóa mặc định nằm trong mã nguồn, ai đọc code cũng tự tạo được token.
- Đổi `SESSION_SECRET` sẽ làm mọi người bị đăng xuất, nhưng không mất tài khoản.
- Token chưa có cơ chế thu hồi: đến hạn mới hết hiệu lực.
- Chưa giới hạn số lần đăng ký/đăng nhập sai theo IP. Nếu mở công khai, nên cân nhắc thêm (ví dụ rate limit của Cloudflare).

## 6. Deploy

Cách 1: nối repo GitHub với Cloudflare (Workers Builds). Mỗi lần commit lên nhánh chính sẽ tự deploy.

Cách 2: chạy lệnh trên máy (cần Node.js LTS):
```
npm install
npx wrangler login
npx wrangler secret put SESSION_SECRET     # nhập 1 chuỗi ngẫu nhiên dài, làm 1 lần
npx wrangler deploy
```
Chạy thử trên máy: `npx wrangler dev` rồi mở http://localhost:8787 bằng 2 tab.

## 7. Checklist sau khi sửa code

- [ ] Đăng ký tài khoản mới, đăng xuất, đăng nhập lại bằng tài khoản đó
- [ ] Đăng nhập `admin / 123456` vẫn vào được
- [ ] Sheet1: khung chọn phòng hiện bên phải, bấm vào các tab ribbon khác vẫn được
- [ ] Chơi với máy: ô chỉ tô màu, không có chữ
- [ ] Online 2 tab: tạo phòng ở tab 1, vào bằng mã ở tab 2, đánh được
- [ ] Sheet2: khung chọn phòng hiện bên phải; vào phòng thì khung ẩn và bảng vẽ giãn rộng
- [ ] Mở Comments (💬) ở cả 2 sheet, bảng tính co lại đúng
- [ ] `Esc` chuyển sang Sheet3 và quay lại
- [ ] Giao diện sáng và tối đều đọc được
- [ ] Màn hình hẹp (điện thoại): khung chọn phòng chuyển xuống dưới bảng
