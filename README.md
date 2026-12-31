# Caro Excel

Giao diện giả dạng Excel, bên trong là nhiều trò chơi và 1 màn hình "ẩn". Mỗi sheet có nút **❓ Hướng dẫn** trên thanh công thức.

| Sheet | Nội dung |
|---|---|
| Sheet1 | Caro (chơi với máy, hoặc online 2 người). Bàn cờ dạng Table, **chỉ tô màu ô, không có chữ OK/NG** |
| Sheet2 | Vẽ & đoán chữ (tối đa 10 người, chat qua nút Comments 💬) |
| Sheet4 | Dò mìn nhiều người (tối đa 8 người, bảng 16x16, 40 mìn): mở ô an toàn +1 điểm, trúng mìn −5 điểm |
| Sheet5 | Bulls and Cows 2 người: giấu số 4 chữ số khác nhau, lần lượt đoán số đối thủ |
| Sheet6 | Đua gõ chữ (tối đa 6 người, gõ cùng một đoạn văn, ai về đích trước thắng) |
| Sheet7 | Connect 4 (2 người, xếp 4 quân liền nhau) |
| Sheet9 | 2048 (một người, có kỷ lục và xếp hạng) |
| Sheet8 | Cờ vua (2 người, luật đầy đủ) |
| Sheet10 | Đấu Trường Ô Tính (bạn đấu với 7 máy) |
| Sheet11 | Nối chữ (tối đa 10 người, có thể thêm máy) |
| Sheet14 | Ai là gián điệp (3-20 người) |
| 汉 Hán ngữ | Học tiếng Trung |
| 📘 Hướng dẫn | Hướng dẫn tổng hợp mọi sheet |
| Sheet3 | Bảng tin tức cập nhật hằng ngày. Cũng là màn hình "ẩn": bấm `Esc` ở bất kỳ đâu để chuyển sang, bấm lại để quay về |

Chạy trên Cloudflare Workers + Durable Objects. Không có database ngoài, không có bước build.

---

## Ai là gián điệp (Sheet14)

| Bước | Thời gian | Kết thúc sớm |
|---|---|---|
| Mô tả | 70 giây | Mọi người đã gửi, hoặc trưởng phòng/admin bấm ⏭ (người chưa gửi bị tính bỏ lượt) |
| Bình chọn | 60 giây | Mọi người đã bỏ phiếu, hoặc trưởng phòng/admin bấm ⏭ (chỉ tính phiếu đã bỏ) |
| Mr. White đoán từ | 30 giây | Khi Mr. White gửi đáp án |

- **Trưởng phòng** là người vào sớm nhất đang online. Người tạo phòng mất kết nối thì quyền tạm chuyển cho người kế tiếp. Quyền kick vẫn theo cơ chế chung trong `kick.mjs`.
- **Admin** (tài khoản `admin`) được kết thúc sớm kể cả khi đang là khán giả.
- Bấm ⏭ khi chưa ai bỏ phiếu thì không ai bị loại và sang vòng mới. Hết giờ mà không ai bỏ phiếu thì ván bị hủy.
- Luật cấm nói từ khóa so theo nguyên tiếng, nên từ ngắn như "Ô" không chặn nhầm "không".
- Thời gian chỉnh ở `SEC` (`src/spy.mjs`), cặp từ ở `PAIRS` (`src/spy-words.mjs`, hiện có 388 cặp, định dạng `Từ A|Từ B;...`). Nội dung hướng dẫn trong `public/help.js`, nếu đổi thời gian nhớ sửa cả ở đó.

## 1. Cấu trúc file

```
wrangler.toml          Cấu hình deploy: binding, migration, thư mục public
tools/
  gen-chess-engine.mjs Sinh public/chessengine.js từ src/chess.mjs. Sửa luật cờ vua xong phải chạy: node tools/gen-chess-engine.mjs
src/
  stats.mjs            Hàm report() ghi kết quả ván online vào bảng xếp hạng chung
  worker.js            Cửa vào máy chủ: định tuyến /api/*, /ws/*, /wsd/*; chứa luôn class Room (phòng Caro)
  auth.mjs             Đăng ký, đăng nhập, ký và kiểm tra token (HMAC)
  accounts.mjs         Class Accounts: kho tài khoản (Durable Object + SQLite)
  bulls.mjs            Class BullRoom: phòng Bulls and Cows (Sheet5)
  typing.mjs           Class TypeRoom: phòng Đua gõ chữ (Sheet6), chứa kho đoạn văn TEXTS
  connect4.mjs         Class C4Room: phòng Connect 4 (Sheet7)
  chess.mjs            Bộ luật cờ vua + class ChessRoom (Sheet8)
  mine.mjs             Class MineRoom: phòng Dò mìn nhiều người (Sheet4), mìn bí mật nằm ở máy chủ
  draw.mjs             Class DrawRoom: phòng Vẽ & đoán chữ (từ khóa bí mật, chấm điểm, đếm giờ)
  words.mjs            Kho từ khóa cho Sheet2 (thêm từ mới ở đây)
  spy.mjs              Class SpyRoom: phòng Ai là gián điệp (Sheet14)
  spy-words.mjs        Kho cặp từ cho Sheet14
  noitu.mjs            Phòng Nối chữ (Sheet11)
  kick.mjs             Chủ phòng kick người chơi, bọc ngoài các loại phòng
  chat.mjs             Chat riêng từng phòng (/wsr/*)
  news.mjs             Lấy tiêu đề tin từ RSS, cache 10 phút
  mono.mjs             (KHÔNG DÙNG) Cờ tỉ phú đã bị xóa, file còn sót lại, có thể xóa
public/                Toàn bộ phần chạy trên trình duyệt (phục vụ như file tĩnh)
  index.html           Giao diện chính: Excel, Caro, trang chào + form đăng nhập/đăng ký, Sheet3
  auth.js              Form đăng ký/đăng nhập, lưu token, định nghĩa window.AUTH
  bulls.js             Giao diện Sheet5 (Bulls and Cows), tự dựng #bwrap và #bov vào #main
  bots.js              "Bộ não" của máy cho chế độ chơi với máy (hàm thuần, không đụng giao diện): Connect 4, Bulls, Dò mìn, Cờ vua
  chessengine.js       TỰ SINH từ src/chess.mjs (cùng bộ luật với máy chủ), KHÔNG sửa tay
  game2048.js          Game 2048 (Sheet9)
  typing.js            Giao diện Sheet6 (Đua gõ chữ)
  connect4.js          Giao diện Sheet7 (Connect 4)
  chess.js             Giao diện Sheet8 (Cờ vua)
  mine.js              Giao diện Sheet4 (Dò mìn), tự dựng #mwrap và #mov vào #main
  draw.js              Giao diện Sheet2
  noitu.js             Giao diện Sheet11
  spy.js               Giao diện Sheet14
  help.js              Nút ❓ Hướng dẫn từng sheet và trang 📘 Hướng dẫn
  chat.js              Khung Comments bên phải (window.CHAT)
  mono.js              (KHÔNG DÙNG) như mono.mjs
  manifest.webmanifest, icon-*.png
```

## 2. Dữ liệu lưu ở đâu

| Dữ liệu | Nơi lưu | Thời hạn |
|---|---|---|
| Tài khoản đăng ký (tên, salt, mật khẩu đã băm, số thắng/thua) | Durable Object `Accounts`, bảng SQLite `users` (cột `wins`, `losses`), 1 bản duy nhất tên `main` | Vĩnh viễn |
| Ván Caro, chat Caro | Durable Object `Room` (mỗi mã phòng 4 ký tự là 1 object) | Phòng không có người 6 giờ thì xóa |
| Phòng Vẽ & đoán chữ, chat | Durable Object `DrawRoom` | Tương tự |
| Phòng Dò mìn | Durable Object `MineRoom` (route `/wsm/<MÃ>`) | Tương tự |
| Phòng Bulls and Cows | Durable Object `BullRoom` (route `/wsb/<MÃ>`) | Tương tự |
| Phòng Đua gõ chữ | Durable Object `TypeRoom` (route `/wst/<MÃ>`) | Tương tự |
| Phòng Connect 4 | Durable Object `C4Room` (route `/wsc/<MÃ>`) | Tương tự |
| Phòng Cờ vua | Durable Object `ChessRoom` (route `/wsk/<MÃ>`) | Tương tự |
| Thống kê thắng/thua/hòa theo game, kỷ lục 2048 | Durable Object `Accounts`, bảng `stats` | Vĩnh viễn |
| Ván 2048 đang chơi | `localStorage["ss:2048"]` trên trình duyệt | Theo trình duyệt |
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
5. Tài khoản `admin` là tài khoản dự phòng. Mật khẩu lấy từ secret `ADMIN_PASSWORD` nếu có (khuyên dùng: `npx wrangler secret put ADMIN_PASSWORD`, khi đó mật khẩu không còn nằm trong mã nguồn); nếu chưa đặt secret thì dùng mật khẩu mặc định trong `auth.mjs` (`adminPw`). Tên `admin` bị cấm đăng ký. Admin không có thống kê/kỷ lục.

**Caro** (`index.html` + class `Room` trong `worker.js`)
- Máy chủ giữ trạng thái và kiểm tra luật, rồi gửi trạng thái cho cả 2 người qua WebSocket `/ws/<MÃ>`.
- Tin nhắn client → server: `join {tl}`, `move {r,c}`, `again`, `resign`, `draw`, `nodraw`, `chat`. Server → client: `you` (side là `X`, `O` hoặc `S` = khán giả), `state`, `chat`, `chat-history`, `err`.
- Chế độ chơi với máy chạy hoàn toàn trong trình duyệt (hàm `aiMove`).

**Vẽ & đoán chữ**: `draw.js` ↔ `DrawRoom` (`draw.mjs`) qua WebSocket `/wsd/<MÃ>`. Từ khóa chỉ nằm ở máy chủ cho tới khi có người đoán đúng hoặc hết lượt.

**Bảng xếp hạng:** khi một ván Caro online kết thúc, `Room.move()` gọi `Accounts /result` để cộng thắng/thua. Tên tài khoản do `worker.js` gắn vào header `x-user` (client không giả được) và lưu trong `s.users`. Ván hai tab cùng một tài khoản không được tính. Xem bảng qua tab TIỆN ÍCH → 🏆 Xếp hạng (`GET /api/top`).

## 4. Cấu trúc giao diện (`index.html`)

```
#land                 Trang chào + form đăng nhập (chỉ hiện khi <html class="locked">)
.tit / .tabrow / #rib Thanh tiêu đề, tab ribbon, ribbon (nội dung ribbon nằm trong biến P)
#fbar                 Thanh công thức
#main                 Khung ngang chứa: #wrap (Sheet1) | #dwrap (Sheet2) | #fake (Sheet3) | #ov | #dov
   #ov                Khung chọn phòng Caro, nằm bên phải Sheet1, tự ẩn khi vào chơi
   #dov               Khung chọn phòng Vẽ, nằm bên phải Sheet2, tự ẩn khi vào phòng
.sbar                 Thanh tab Sheet1..9 (chat.js tự ẩn Comments từ Sheet3 trở đi)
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
- Thêm Durable Object mới: viết class, `export` trong `worker.js`, thêm binding `[[durable_objects.bindings]]`, thêm migration mới với `tag` kế tiếp (hiện đã dùng đến `v10`; lần nâng cấp 2048 + bảng xếp hạng chung KHÔNG cần migration mới) và `new_sqlite_classes`. **Không sửa các migration cũ.**
- Muốn đổi cấu trúc bảng `users`: thêm cột bằng `ALTER TABLE` trong constructor của `Accounts` (đừng xóa bảng).
- Giữ PBKDF2 ở 100.000 vòng: Cloudflare Workers không cho vượt mức này.
- Nếu đổi cách băm mật khẩu, tài khoản cũ sẽ không đăng nhập được; phải hỗ trợ cả cách cũ và mới.

**Bảo mật**
- Đặt `SESSION_SECRET` (xem mục 6). Nếu không, hệ thống dùng khóa mặc định nằm trong mã nguồn, ai đọc code cũng tự tạo được token.
- Đổi `SESSION_SECRET` sẽ làm mọi người bị đăng xuất, nhưng không mất tài khoản.
- Token bị từ chối khi tài khoản bị khóa, bị xóa hoặc số phiên bản token thay đổi.
- Chống đoán mật khẩu khóa theo **tên tài khoản** (không theo IP), nên kẻ xấu có thể cố tình khóa tài khoản của người khác trong 5 phút. Tài khoản `admin` dự phòng chưa bị giới hạn số lần thử. Nếu mở công khai, nên thêm rate limit theo IP của Cloudflare.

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
- [ ] Đăng nhập `admin` bằng mật khẩu mới được, mật khẩu cũ `123456` bị từ chối
- [ ] Sheet1: khung chọn phòng hiện bên phải, bấm vào các tab ribbon khác vẫn được
- [ ] Chơi với máy: ô chỉ tô màu, không có chữ
- [ ] Online 2 tab: tạo phòng ở tab 1, vào bằng mã ở tab 2, đánh được
- [ ] Sheet2: khung chọn phòng hiện bên phải; vào phòng thì khung ẩn và bảng vẽ giãn rộng
- [ ] Mở Comments (💬) ở cả 2 sheet, bảng tính co lại đúng
- [ ] `Esc` chuyển sang Sheet3 và quay lại
- [ ] Giao diện sáng và tối đều đọc được
- [ ] Màn hình hẹp (điện thoại): khung chọn phòng chuyển xuống dưới bảng

## 8. Tiến độ cải tiến (cập nhật mỗi lần làm xong một món)

Đã xong:
- [x] Đăng ký / đăng nhập, lưu tài khoản trong Durable Object
- [x] Bỏ OK/NG, chỉ tô màu
- [x] Khung chọn phòng chuyển sang bên phải mỗi sheet
- [x] Bảng xếp hạng thắng/thua (Caro online)
- [x] Hồ sơ cá nhân (TIỆN ÍCH → 👤 Hồ sơ), đổi mật khẩu (`/api/passwd`), chống đoán mật khẩu (sai 5 lần liên tiếp khóa tài khoản đó 5 phút, bảng `fails` trong `Accounts`, chỉnh `LIMIT`/`LOCK_MS`)
- [x] Caro: đồng hồ mỗi nước (chọn lúc tạo phòng: không giới hạn/15/30/60 giây), đầu hàng, xin hòa (TIỆN ÍCH → Ván cờ). Máy chủ xử thua khi hết giờ bằng alarm của Durable Object (`Room.alarm`, `Room.end`). `winner` giờ có thể là `"D"` (hòa) và `result` là `line|resign|time|draw`; ván hòa không tính thắng/thua
- [x] Khán giả xem ván Caro: người vào phòng đã đủ 2 người tự thành khán giả (`side: "S"` trong attachment; chỉ xem và chat, không đánh/đầu hàng/làm mới được). Không giới hạn số khán giả. Số khán giả gửi trong `pub().spec`
- [x] Bulls and Cows 2 người (Sheet5, `bulls.mjs` + `bulls.js`, migration `v7`, route `/wsb/*`). Mỗi người chỉ nhận số của mình; số đối thủ chỉ lộ khi hết ván (`pubFor` gửi riêng từng người)
- [x] Đua gõ chữ (Sheet6, `typing.mjs` + `typing.js`, migration `v8`, route `/wst/*`). Tối đa 6 người, chủ phòng (người tạo) bấm bắt đầu; máy chủ tự tính thời gian về đích và từ chối bản gõ sai hoặc nhanh hơn 15 ký tự/giây. Kho đoạn văn nằm trong mảng `TEXTS` của `typing.mjs` (thêm đoạn mới ở đó)
- [x] Connect 4 (Sheet7, `connect4.mjs` + `connect4.js`, migration `v9`, route `/wsc/*`). Bàn 7x6, 2 người, đầy bàn thì hòa (`winner = "D"`)
- [x] Trang admin (TIỆN ÍCH → 🛠 Quản trị, chỉ tài khoản `admin`): xem danh sách tài khoản, đặt lại mật khẩu, xóa tài khoản. API `/api/admin/list|delete|reset`, kiểm tra quyền trong `auth.mjs` (`admin()`).
- [x] Cờ vua (Sheet8, `chess.mjs` + `chess.js`, migration `v10`, route `/wsk/*`). Luật đầy đủ (nhập thành, bắt tốt qua đường, phong cấp tự lên Hậu, chiếu hết, hết nước đi, thiếu quân), đã kiểm chứng bằng perft chuẩn. Chưa có hòa do lặp thế cờ / luật 50 nước. Mỗi ván đổi màu. Lưu ý: tin nhắn nước đi dùng `from`/`to`, KHÔNG dùng khóa `t` vì `t` là loại tin
- [x] Chế độ chơi với máy cho Dò mìn, Bulls and Cows, Đua gõ chữ, Connect 4, Cờ vua (Caro đã có từ trước, game Vẽ không có). Mỗi game có nút "🤖 Chơi với máy" + chọn độ khó (Dễ/Vừa/Khó) ở khung bên phải. Chạy 100% trong trình duyệt, không qua máy chủ, không tính vào bảng xếp hạng. Cách làm chung: biến `local`, hàm `send()` được chặn lại để gọi `lmsg()` xử lý tại chỗ, trạng thái `S` dựng cùng dạng với máy chủ nên `render()` dùng chung. Muốn chỉnh độ mạnh của máy: sửa `public/bots.js` (độ sâu tìm kiếm, tỉ lệ đi bừa) hoặc mảng `CPS` trong `typing.js` (tốc độ gõ của máy)
- [x] Đổi mật khẩu admin (mặc định trong `auth.mjs`, ghi đè được bằng secret `ADMIN_PASSWORD`)
- [x] Bảng xếp hạng chung cho mọi game online: bảng SQLite `stats (u, g, wins, losses, draws, best)` trong `Accounts`. Các game báo điểm qua `src/stats.mjs` (`report()`), chỉ tính ván online giữa người với người, hai tab cùng một tài khoản không được tính. Tổng hợp = 3 điểm/thắng + 1 điểm/hòa. Điểm Caro cũ (cột `users.wins/losses`) được tự chuyển sang `stats`. API: `GET /api/top?g=all|caro|mine|bulls|typing|c4|chess|2048`. Muốn thêm game mới vào bảng: thêm mã game vào mảng `GAMES` trong `accounts.mjs`, thêm tên vào danh sách `G` trong hàm `rank` ở `index.html`, rồi gọi `report(env, "<mã>", [{u, r:"w"|"l"|"d"}])` khi ván kết thúc (tên tài khoản lấy từ header `x-user`, xem cách làm trong `bulls.mjs`)
- [x] Quân cờ giống Excel: bảng màu lấy từ Excel (Caro mặc định xanh/cam Accent 40%, ô nền xám Gray 25%), cờ vua dùng chữ cái K Q R B N P trong ô tô màu thay cho biểu tượng, Dò mìn dùng chữ F/M thay emoji. Màu Caro lưu ở khóa `ss:col2` (đổi từ `ss:col` nên màu cũ của người dùng được đặt lại)
- [x] 2048 (Sheet9, `game2048.js`, một người, chơi hoàn toàn trên trình duyệt). Kỷ lục lưu theo tài khoản (`POST /api/score`, máy chủ giới hạn tối đa 3.932.156 điểm), ván đang chơi lưu ở `localStorage` khóa `ss:2048`
- [x] Dò mìn nhiều người (Sheet4, `mine.mjs` + `mine.js`, migration `v6`, route `/wsm/*`)
- [x] Replay ván Caro (TIỆN ÍCH → Xem lại ván; biến `rp` trong `index.html`, chỉ ảnh hưởng hàm `render`, không đổi dữ liệu ván)

- [x] Ai là gián điệp (Sheet14, `spy.mjs` + `spy.js`, migration `v14`, route `/wsp/*`), luật Undercover, 3-20 người, mọi người mô tả cùng lúc và chỉ công bố khi hết giờ hoặc đã gửi đủ. Cặp từ nằm ở `PAIRS`, thời gian mỗi bước ở `SEC`
- [x] Sheet14: mô tả 70s, bình chọn 60s, nút kết thúc sớm cho trưởng phòng/admin, thanh thời gian, thông báo lỗi và kết nối lại, thêm từ (388 cặp), sửa lỗi chặn nhầm từ khóa ngắn
- [x] Hướng dẫn riêng cho từng sheet (nút ❓ Hướng dẫn)

Dự kiến, làm theo thứ tự:
- [ ] Các game khó còn lại (Ma sói, Ludo), kèm chế độ chơi với máy nếu phù hợp

Khi mở chat mới, gửi kèm README này và đúng các file cần sửa, rồi nói "làm món tiếp theo trong mục 8".

## 9. Lưu ý khi sửa luật cờ vua hoặc chế độ chơi với máy

- Luật cờ vua nằm ở MỘT chỗ: `src/chess.mjs`. Sau khi sửa phải chạy `node tools/gen-chess-engine.mjs` để cập nhật `public/chessengine.js`, nếu không máy chủ và chế độ chơi với máy sẽ dùng hai bộ luật khác nhau.
- Tin nhắn nước đi cờ vua dùng `from`/`to`. Không dùng khóa `t` cho dữ liệu vì `t` là loại tin nhắn.
- Chế độ chơi với máy kiểm tra được mà không cần trình duyệt: `bots.js` và `chessengine.js` là hàm thuần, chạy được bằng Node.

## 10. Hồ sơ, chat và quản trị
- Hồ sơ: chủ tài khoản và admin xem/sửa đầy đủ; người khác chỉ thấy tên, giới thiệu, ảnh đại diện (`/api/card`).
- Chat: chat tổng và chat phòng, `@tên`, trả lời, âm báo, emoji, sticker. Chat giữ 80 tin, xóa sau 6 giờ không có tin mới. Admin xóa được tin ở chat tổng.
- Menu `public/extra.js`: hồ sơ, online, link mời, quản lý phòng; admin có tổng quan, kho ảnh, thông báo, nhật ký.
- Dữ liệu thêm trong `Accounts`: `profiles`, `imgs`, `lib`, `kv`, `audit` (không cần migration).
- Link ảnh `/img/<id>` mở được mà không cần đăng nhập.
