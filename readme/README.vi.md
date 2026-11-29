# Chess AI Analyzer

**Phân tích và chơi cờ vua ngoại tuyến, được hỗ trợ bởi một engine Stockfish thực sự chạy cục bộ.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Không có API đám mây, không cần tài khoản, không CDN, không phông chữ từ xa và
không có engine giả lập. Mọi đánh giá đều đến từ một tiến trình Stockfish trên
chính máy của bạn qua UCI; luật cờ vua đến từ `chess.js`. Giao diện là một PWA
cục bộ hoạt động trong trình duyệt, trong Termux hoặc trong Android WebView.

![Chess AI Analyzer — phân tích MultiPV trực tiếp với các mũi tên trên bàn cờ](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](../README.md) · [English](./README.en.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Lý do bạn sẽ thích nó

- **Engine thật, độ sâu thật.** Phân tích MultiPV trực tiếp (3 đường biến hàng
  đầu), thanh đánh giá, mũi tên nước đi tốt nhất có màu, xem trước PV,
  độ sâu/điểm/thời gian và các tìm kiếm có thể hủy qua một hàng đợi engine được
  tuần tự hóa.
- **Chơi theo cách của bạn.** Người với người hoặc người với engine, chọn màu
  và cấp độ sức mạnh, đồng hồ cờ vua thật với hệ số cộng, hoàn tác và chơi lại.
- **Xem lại từng nước đi.** Phân tích toàn bộ ván đấu phân loại từng nước đi (tốt
  nhất, xuất sắc, tốt, thiếu chính xác, sai lầm, sai lầm nghiêm trọng, bỏ lỡ
  chiến thắng, nước đi xuất chúng), hiển thị độ chính xác của cả hai bên và so
  sánh với nước đi tốt nhất của Stockfish.
- **Ván cờ của bạn là của bạn.** Lưu, đổi tên, phát lại, tiếp tục và xuất ván cờ
  sang PGN. Phân tích được lưu bộ nhớ đệm theo từng ván và vô hiệu khi ván cờ hoặc
  cài đặt engine thay đổi.
- **Được tạo cho màn hình nhỏ.** Giao diện RTL tiếng Ba Tư và LTR tiếng Anh, chủ
  đề bàn cờ gỗ, 12 quân cờ SVG được tạo cục bộ, không gian làm việc dạng tab,
  nhập bằng chạm/kéo thả và PWA ngoại tuyến có thể cài đặt.

| Máy tính để bàn | Điện thoại |
| --- | --- |
| ![Không gian làm việc phân tích trên máy tính để bàn](../screenshots/desktop-analysis.png) | ![Bàn cờ phân tích trên điện thoại](../screenshots/mobile-analysis.png) |

## Bắt đầu nhanh

Bạn cần [Bun](https://bun.sh) và một tệp thực thi Stockfish. Không cần Docker.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Mở <http://127.0.0.1:8787> trong trình duyệt của bạn. Máy chủ theo mặc định
chỉ liên kết với `127.0.0.1` (`HOST` và `PORT` có thể ghi đè điều đó).

Trên Android/Termux:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Sau đó mở `http://127.0.0.1:8787` trong Chrome và dùng **Thêm vào màn hình chính** để cài đặt PWA.

Các lệnh hữu ích:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Tìm kiếm engine

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ đường dẫn hệ thống Termux → `/usr/bin/stockfish` → `/usr/local/bin/stockfish`
→ `PATH`. Quá trình phát hiện không bao giờ gọi `which` qua shell. Tệp thực thi
Stockfish được phát hành đã nhúng mạng NNUE, nên không cần tệp `.nnue` riêng.

## Các thành phần kết hợp với nhau thế nào

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Hai điểm nối nhỏ giữ cho logic đã được kiểm tra độc lập với môi trường chạy của
nó:

- `src/client/api.ts` là module duy nhất gọi `/api/*`; nó có thể được thay bằng
  Tauri IPC.
- `EngineTransport` hoạt động theo từng dòng, nên một tiến trình cục bộ, một cầu
  JNI hoặc một worker wasm đều có thể điều khiển `UciEngine`.

```
src/
  chess/          rules wrapper, FEN/SAN/PGN, snapshots
  engine/         UciEngine, UCI parser, transport, engine discovery
  classification/ centipawn loss, move quality, accuracy, caches
  server/         HTTP routes, analysis/game-analysis/play services
  storage/        atomic JSON stores and Tauri adapters
  shared/         pure logic: clocks, orientation, strength, validation
  client/         API facade and Tauri bridge
web/              index.html, styles.css, app.ts → app.js, service worker
scripts/          build, env check, engine verification, asset generators
src-tauri/        Tauri 2 back end (engine commands, app-private storage)
tests/            unit and integration tests
data/             runtime games and analyses (gitignored)
```

## API HTTP

| Điểm cuối | Mục đích |
| --- | --- |
| `GET /api/status` | đường dẫn engine, phiên bản và trạng thái kết nối |
| `POST /api/analyze` / `POST /api/stop` | phân tích MultiPV trực tiếp / hủy |
| `POST /api/game-analysis/start` `status` `stop` | công việc xem lại toàn ván đấu |
| `GET /api/games` `POST` | liệt kê / lưu các ván cờ |
| `GET|PUT|PATCH|DELETE /api/games/:id` | tải / cập nhật / đổi tên / xóa |
| `GET /api/games/:id/pgn` | xuất PGN |
| `GET /api/games/:id/analysis` | bản xem lại được lưu bộ nhớ đệm |
| `POST /api/pgn/import` | xác thực và nhập PGN |
| `/api/play/*` | chế độ chơi với engine |
| `/api/wake-lock/*` | khóa thức màn hình Termux tùy chọn |

Dữ liệu đầu vào UCI được xác thực ở phía máy chủ (chỉ các thế trận FEN, các
trường có giới hạn và danh sách trắng lệnh); dữ liệu không hợp lệ trả về 422.
Hãy thử `curl -sS http://127.0.0.1:8787/api/status`.

## Trạng thái nền tảng

| Mục tiêu | Trạng thái |
| --- | --- |
| Trình duyệt / PWA (máy chủ Bun) | Hoạt động; có thể cài đặt, lớp vỏ ngoại tuyến, engine trực tiếp qua localhost |
| Termux / Android WebView | Hoạt động; khóa thức màn hình là tùy chọn |
| Tauri 2 trên máy tính để bàn | Phần back end biên dịch được và các lệnh đã được kiểm tra; việc chạy đầy đủ từ đầu đến cuối trên máy tính để bàn vẫn chưa được xác minh |
| APK độc lập | Đang phát triển; xem [docs/ANDROID.md](../docs/ANDROID.md) |

## Tài liệu

- [Kiến trúc](../docs/ARCHITECTURE.md)
- [Ghi chú chuyển đổi frontend](../docs/FRONTEND-MIGRATION.md)
- [Ghi chú xây dựng Android](../docs/ANDROID.md)
- [Quy tắc phân loại](../src/classification/README.md)
- [Định dạng lưu trữ](../src/storage/README.md)
- [Chi tiết bên trong máy chủ](../src/server/README.md)

## Giới hạn đã biết

- Việc xem lại một ván chưa lưu chỉ tồn tại trong bộ nhớ.
- Các ván đã lưu không bị ghi đè tại chỗ; các chỉnh sửa khi xem lại vẫn nằm
  trong bộ nhớ cho đến khi được lưu.
- Ứng dụng phụ trợ cho Windows chưa được đóng gói; PWA là phương thức cài đặt
  được hỗ trợ.
- Ứng dụng máy tính để bàn chưa được chạy thử từ đầu đến cuối; các ảnh chụp
  giao diện ở trên cho thấy giao diện trình duyệt/PWA.

## Giấy phép

MIT — xem [LICENSE](../LICENSE).
