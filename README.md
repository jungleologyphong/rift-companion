# Rift — League Companion v2

Website tiếng Việt lấy cảm hứng từ trải nghiệm tra cứu LoL của Blitz và bảng người chơi theo tướng của League of Graphs. Thiết kế riêng, không liên kết với các dịch vụ này hoặc Riot Games.

## Chức năng

- 173 tướng: tìm kiếm, lọc, yêu thích, build mẫu, kỹ năng và cốt truyện Riot.
- Tier list mẫu, trang bị, bộ đồ tự chọn và ngọc bổ trợ.
- Tìm người chơi thật bằng Riot ID `Tên#TAG` và máy chủ; Việt Nam là mặc định.
- Hồ sơ: cấp, icon, hạng Riot Đơn/Đôi, thắng/thua và tướng thông thạo.
- Lịch sử: 10 trận/trang, lọc chế độ, lọc tướng trong tập trận đã tải; xem tỉ lệ thắng/KDA mẫu.
- Chi tiết trận: người chơi, KDA, CS/phút, trang bị, phép, ngọc, sát thương, vàng, tầm nhìn, mục tiêu và mở hồ sơ người cùng trận.
- Bảng theo từng tướng: điểm thông thạo Riot và điểm hiệu quả Rift; chọn máy chủ, phân trang, mở hồ sơ, xem cách tính từng điểm.
- Trang công thức công khai, bộ dữ liệu demo tách biệt và responsive desktop/mobile.

## Chạy local

Yêu cầu **Node.js >= 22.13**. Backend dùng Vinext/Cloudflare Workers và D1; không còn dùng HTTP server tĩnh của v1.

```sh
cd /Users/pc95/Desktop/ReactNative/sites/rift-companion
npm ci
npm run build
```

Áp dụng migration local lần đầu (không chạy lại nếu đã áp dụng):

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_harsh_photon.sql
```

Tạo `.dev.vars` riêng tại thư mục project, theo `.dev.vars.example`, và đặt `RIOT_API_KEY` hợp lệ. File này được gitignore. Không đưa key vào mã nguồn, hosting.json, ảnh chụp hoặc chat. Với `npm start`, truyền rõ file qua `--env-file .dev.vars`; không copy file bí mật vào thư mục build hoặc gói xuất bản.

```sh
npm run dev -- --port 5173
# hoặc chạy bản đã build:
npm start -- --port 4175 --env-file .dev.vars
```

Không có key vẫn dùng được toàn bộ trang dữ liệu tĩnh và các trang minh họa. Tìm người chơi thật hiển thị trạng thái chưa kết nối thay vì bịa hồ sơ.

Kiểm tra:

```sh
npm run check
npm test
npm run build
```

## Bật dữ liệu thật trên Site

Site hiện tại giữ project ID trong `.openai/hosting.json` và quyền xem riêng tư. Thiết lập biến **bí mật runtime** `RIOT_API_KEY` trong cấu hình Site, rồi triển khai/khởi động lại phiên bản với runtime đã cập nhật. Không lưu giá trị vào source hoặc file công khai. D1 được Sites provision và áp dụng migration khi xuất bản.

Key phát triển Riot có thể hết hạn; dùng key phù hợp từ Riot Developer Portal cho vận hành thực tế. Key cần giữ trong secret runtime hoặc file local được gitignore. Backend đã được kiểm thử với upstream giả lập, SQL và local D1; tình trạng key thật tùy giá trị cấu hình và thời hạn Riot.

## Phạm vi bảng xếp hạng

Bảng chỉ gồm **người chơi đã tra cứu và các trận đã tải** trên Rift. Điểm hiệu quả cần ít nhất 20 trận Đơn/Đôi với đúng tướng trong 90 ngày và một trận trong 30 ngày. Không tuyên bố top toàn cầu hoặc dữ liệu cả mùa. Chọn hồ sơ và tải thêm lịch sử để tăng tập mẫu.

Công thức độc lập: `Score = (0.75 S90 + 0.25 S30) × C × P × A`, trong đó S dùng Wilson thắng, KDA và lượng trận. Có giải thích chi tiết, đồng điểm và điều kiện trong [RANKING.md](RANKING.md) và trang `#/formula`. Hạng Riot chỉ hiển thị, không dùng tính MMR hay hạng thay thế.

[API.md](API.md) mô tả các endpoint, cache, giới hạn truy cập và xử lý lỗi.

## Cấu trúc

```text
public/             Frontend HTML/CSS/JS và tài sản Riot
  players.js        Tìm kiếm, hồ sơ, lịch sử, chi tiết trận, leaderboard
  demo-players.mjs   Dữ liệu demo hư cấu tách biệt
  ranking.mjs       Bản sao công thức cho demo (tạo khi build)
app/                Vinext: root và API routes
server/             Riot client, API service và công thức chuẩn
worker/             Worker entrypoint của starter Sites
db/schema.ts        Schema Drizzle
drizzle/            Migration SQL, snapshot và journal
tests/              Unit/integration: công thức, SQL/API, frontend gốc
scripts/            Build/runtime Sites, đồng bộ công thức
.openai/hosting.json Project ID, binding D1
```

Dữ liệu Riot tĩnh khóa tại Data Dragon `16.21.1`, `vi_VN`. Thống kê meta và build gốc vẫn là mẫu theo nhóm tướng. Các trang demo người chơi/trận có nhãn rõ; không tự động dùng demo khi API thật lỗi. Yêu thích, bộ đồ, khu vực và lịch sử tìm kiếm gần đây lưu trên trình duyệt. Hồ sơ/trận/điểm thật lưu D1 dùng chung Site.

## Nguồn tham khảo

- https://blitz.gg/lol
- https://blitz.gg/lol/champions/overview
- https://blitz.gg/lol/champions/Ahri/build
- https://www.leagueofgraphs.com/vn/rankings/summoners/anivia
- https://developer.riotgames.com/docs/lol
- https://developer.riotgames.com/apis

League of Legends và tài sản hình ảnh thuộc Riot Games.
