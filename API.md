# API người chơi

Các endpoint cùng origin `/api/*`, chỉ GET. Server giữ `RIOT_API_KEY`; không chấp nhận key từ trình duyệt hoặc trả key về frontend.

| Endpoint | Tham số | Kết quả |
| --- | --- | --- |
| `/api/status` | Không | Tình trạng cấu hình key/DB, khu vực hỗ trợ, phiên bản công thức |
| `/api/player` | `region=vn2`, `riotId=Tên%23TAG` | Riot ID, PUUID, cấp, icon, hạng, danh sách thông thạo |
| `/api/history` | `region`, `puuid`, `start=0`, `queue=420` | 10 trận kèm chi tiết, `nextStart`, `hasMore`, danh sách trận lỗi |
| `/api/match` | `region=vn2`, `id=VN2_123` | Bảng điểm, trang bị, phép, ngọc, CS, damage, vision và mục tiêu |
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
