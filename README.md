# Rift — League Companion

Website tiếng Việt lấy cảm hứng từ cấu trúc tra cứu LoL của Blitz.gg, với thiết kế riêng tông tối và xanh lime. Project độc lập, không liên kết với Blitz hoặc Riot Games.

## Chạy local

Yêu cầu Node.js 20+ cho kiểm tra và Python 3 để chạy server. Không cần cài npm dependencies.

```sh
cd /Users/pc95/Desktop/ReactNative/sites/rift-companion
npm start
```

Mở http://localhost:4175. Không mở trực tiếp `index.html` qua `file://` vì ứng dụng tải JSON qua fetch.

```sh
npm run check
npm test
```

## Chức năng

- Trang tổng quan, danh sách 173 tướng với tìm kiếm, lọc vị trí, lưới/bảng và sắp xếp bảng.
- Tier list mẫu cho xếp hạng, ARAM, Arena.
- Trang chi tiết mỗi tướng: build mẫu, ngọc, thứ tự kỹ năng, cốt truyện, khắc chế/phối hợp mẫu và kỹ năng/mẹo chơi từ Riot.
- Danh mục trang bị: tìm kiếm, lọc loại, xem thành phần và tạo bộ đồ tối đa 6 ô; tính tổng vàng.
- Tra cứu 5 nhánh ngọc và mô tả đầy đủ.
- Lưu tướng yêu thích và bộ trang bị trong localStorage.
- Tìm kiếm nhanh bằng nút trên header hoặc Ctrl/Cmd+K.
- Hồ sơ và 8 trận đấu minh họa; responsive desktop/tablet/mobile.

## Cấu trúc

```text
dist/
  index.html       Khung trang và điều hướng
  styles.css       Thiết kế và responsive
  app.js           Hash routing, render và xử lý tương tác
  assets/
    champions.json Danh sách tướng Riot
    champions/     Dữ liệu chi tiết của từng tướng
    portraits/     Ảnh đại diện tướng
    items.json     Dữ liệu trang bị
    item-icons/    Ảnh trang bị
    runes.json     Dữ liệu ngọc
    splashes/      Ảnh cho trang chủ
tests/app.test.mjs Kiểm tra logic và tích hợp với DOM adapter
.openai/hosting.json Cấu hình Sites
```

## Nguồn dữ liệu và giới hạn

Nguồn Riot Data Dragon `16.21.1`, ngôn ngữ `vi_VN`. 173 tướng, chi tiết kỹ năng, cốt truyện, trang bị, ngọc và ảnh là dữ liệu Riot được tải khi xây dựng. Phiên bản nội dung được khóa, không tự cập nhật. [Tài liệu Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon).

Tier, tỉ lệ thắng/chọn/cấm, số trận, điểm đối đầu/phối hợp và hồ sơ người chơi là dữ liệu mẫu cố định. Gợi ý build/ngọc/thứ tự kỹ năng được chọn theo nhóm tướng, không phải dữ liệu meta hoặc hướng dẫn đã được tối ưu cho từng tướng. Giao diện có ghi rõ các giới hạn này.

Chưa có backend, đăng nhập, kết nối Riot API, tra cứu tài khoản thật, Pro Builds trực tiếp, auto import hoặc in-game overlay. Để thêm dữ liệu người chơi thật, cần backend giữ Riot API key và xử lý giới hạn truy cập/cache. Không đặt API key vào JavaScript frontend.

Dữ liệu và ảnh danh sách/trang bị nằm trong project. Splash chi tiết tướng, icon kỹ năng/ngọc và Google Fonts cần kết nối mạng. Font hệ thống được dùng khi Google Fonts không khả dụng.

Kiểm tra tự động dùng DOM adapter trong Node để kiểm tra luồng render và tương tác, không thay cho kiểm tra hình ảnh trên trình duyệt.

## Các trang đã tham khảo

- https://blitz.gg/lol
- https://blitz.gg/lol/champions/overview
- https://blitz.gg/lol/tierlist
- https://blitz.gg/lol/champions/Ahri/build
- https://blitz.gg/lol/champions/Ahri/counters
- https://blitz.gg/lol/champions/Ahri/abilities

League of Legends và tài sản hình ảnh thuộc Riot Games.
