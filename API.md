# API người chơi

Các endpoint cùng origin `/api/*`, chỉ GET. Server giữ `RIOT_API_KEY`; không chấp nhận key từ trình duyệt hoặc trả key về frontend.

| Endpoint | Tham số | Kết quả |
| --- | --- | --- |
| `/api/status` | Không | Tình trạng cấu hình key/DB, khu vực hỗ trợ, phiên bản công thức |
| `/api/ladder` | `region=vn2`, `queue=RANKED_SOLO_5x5` hoặc `RANKED_FLEX_SR`, `page=0` | Thách Đấu theo LP, 10 người/trang. Lưu bảng 5 phút và Riot ID 1 giờ. |
| `/api/player` | `region=vn2`, `riotId=Tên%23TAG` | Riot ID, PUUID, cấp, icon, hạng, danh sách thông thạo |
| `/api/history` | `region`, `puuid`, `start=0`, `queue=420` | 10 trận kèm chi tiết, `nextStart`, `hasMore`, danh sách trận lỗi |
| `/api/match` | `region=vn2`, `id=VN2_123` | Bảng điểm, trang bị, phép, ngọc, CS, damage, vision và mục tiêu |
| `/api/timeline` | `region=vn2`, `id=VN2_123` | Mạng hạ gục, rồng và Baron theo giây, tọa độ và mã người tham gia. Lưu sự kiện rút gọn trong 24 giờ. |
| `/api/rankings` | `champion=34`, `region=vn2` hoặc `all`, `metric=performance` hoặc `mastery`, `page=0` | 25 người/trang, số ứng viên, phạm vi, điểm và phân tích công thức |

`region` là platform routing của Riot, ví dụ `vn2`, `kr`, `euw1`, `na1`. Tên+tag cần URL encode. Account-V1 cho khu vực SEA dùng cụm `asia`; Match-V5 dùng routing theo platform; Summoner/Mastery/League dùng platform host.

Tìm hồ sơ trước khi tải lịch sử để tạo bản ghi người chơi. Lịch sử được lưu không trùng theo người/trận; bảng hiệu quả chỉ tính queue 420. API match kiểm tra prefix mã trận phải khớp platform.

Cache Riot: hồ sơ/ngọc thông thạo/hạng 300 giây; danh sách mã trận 120 giây; dữ liệu trận kết thúc được lưu lâu dài. Có ngân sách upstream 15 request/giây và 90 request/120 giây để phù hợp giới hạn key phát triển phổ biến; vẫn xử lý Retry-After thực tế của Riot và cooldown toàn app. Có giới hạn 40 yêu cầu API/phút theo người dùng Site hoặc địa chỉ kết nối được băm. Đây là mức mặc định bảo thủ, không tự suy luận giới hạn mọi loại key.

Lịch sử có thể trả một phần khi gặp rate limit: `failures` chứa ID và thời gian thử lại. Giao diện giữ các trận đã tải, cho tải lại trang chứa trận lỗi và không đếm trùng. Không tự thử lại liên tục.

Lỗi có cấu trúc `{ error: { code, message, retryAfter } }`:

- 400: input, region, Riot ID, match ID hoặc phân trang không hợp lệ.
- 404: không tìm thấy tài khoản/trận hoặc hồ sơ chưa được lập chỉ mục.
- 429: giới hạn app/Riot; có header `Retry-After`.
- 503: chưa có DB/key hoặc key hết hạn/thiếu quyền.
- 502: lỗi/timeout upstream Riot; không hiển thị response gốc hay token.

Demo là module riêng `public/demo-players.mjs`, không fallback ngầm khi API thật lỗi và không ghi vào DB.

## Kiểm tra máy chủ local

Xem [danh mục API Riot và các phương thức Rift dùng](RIOT-API.md).

Chạy `npm run preview:local` để mở bản Node.js tại http://127.0.0.1:4198. Máy chủ đọc khóa từ `.dev.vars`, tự tải lại khi mã backend thay đổi và lưu dữ liệu riêng tại `.sites-runtime/rift-local.sqlite`. Khởi động lại khi thay khóa. Bản này dùng SQLite riêng, không đồng bộ dữ liệu D1 của Wrangler.

Nếu `/api/timeline?region=kr&id=KR_8421752997` trả `NOT_FOUND`, kiểm tra phiên bản máy chủ đang chạy. `RIOT_NOT_FOUND` là phản hồi khác, tương ứng với Riot không tìm thấy dữ liệu. Khi chạy Wrangler, build và khởi động lại sau khi cập nhật backend.

### Tier list

`GET /api/tiers` tổng hợp các trận Đơn/Đôi đã lưu từ mọi máy chủ theo phiên bản, vị trí và tướng. Loại trận đấu lại và trận dưới 5 phút. Giao diện xếp bậc bằng điểm (thắng + 10) / (trận + 20) và hiển thị phần trăm thắng chưa điều chỉnh.

### Bản hiện hành

Giao diện Tier list dùng `GET /api/meta`. Máy chủ lấy bảng chính và năm vị trí của cùng phiên bản LoLalytics, lưu một giờ và thử lại sau năm phút nếu nguồn lỗi. Khi chưa có bản đầy đủ trên máy chủ, giao diện lấy bản mới nhất trong `assets/meta-tiers.json`. API `/api/tiers` chỉ dùng để phân tích trận nội bộ.

### Top người chơi theo tướng

`GET /api/champion-board?champion=ahri&region=vn2` lấy bảng trên LoLalytics, tối đa 50 người. Dùng `region=all` cho toàn cầu. Dữ liệu được lưu một giờ theo tướng và máy chủ, dùng lại bản đã lưu khi nguồn lỗi. Biểu đồ tròn cộng lượt chơi theo vị trí được nguồn ghi nhận. Biểu đồ cột dùng số trận của 10 người đứng đầu. Biểu đồ miền thể hiện tỉ lệ thắng theo thứ hạng.
