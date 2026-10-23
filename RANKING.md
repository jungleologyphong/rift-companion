# Bảng xếp hạng người chơi theo tướng

Phiên bản công thức: `rift-champion-v1`. Mã nguồn chuẩn nằm ở `server/ranking.mjs`. Build sao chép cùng file sang `public/ranking.mjs` để demo và backend dùng chung một công thức; test kiểm tra hai bản giống nhau.

## Hai bảng riêng

**Thông thạo**: sắp xếp `championPoints` từ Riot Champion-Mastery-V4 giảm dần. Đây là điểm thông thạo tích lũy, không phải đánh giá hiệu quả hay MMR.

**Hiệu quả chơi tướng**: chỉ tính các trận Đơn/Đôi (`queueId=420`) của đúng tướng, kéo dài ít nhất 300 giây, trong 90 ngày tính đến thời điểm truy vấn và đã được tải vào cơ sở dữ liệu. Trận tương lai bị loại. Khóa `(player_key, match_id)` ngăn tính trùng trận.

## Công thức hiệu quả

Với mỗi cửa sổ `t = 90 ngày` và `t = 30 ngày`:

```text
KDA_t = (tổng kills + tổng assists) / max(tổng deaths, 1)
K_t   = min(KDA_t, 5) / 5
V_t   = min(1, ln(1 + n_t) / ln(201))
S_t   = 1000 × (0.60 × W_t + 0.25 × K_t + 0.15 × V_t)
```

`W_t` là cận dưới Wilson 95% của tỉ lệ thắng, với `z=1.96`, `p=wins/n`:

```text
W = [p + z²/(2n) − z × sqrt((p(1−p) + z²/(4n))/n)] / [1 + z²/n]
```

Khi `n=0`, `W=0` và `S=0`.

```text
C = min(1, n90 / 80)
P = 2 ^ (−max(0, 5 − n30))
A = 2 ^ (−d / 30)

Score = (0.75 × S90 + 0.25 × S30) × C × P × A
```

`d` là số ngày thực từ trận Đơn/Đôi gần nhất của tướng đã thu thập, tối thiểu 0. Điều kiện tham gia: `n90 ≥ 20` và `n30 ≥ 1`.

Wilson giảm độ tin cậy khi ít trận; KDA bị chặn để tránh thống trị điểm; lượng trận có hiệu quả giảm dần; C giảm điểm mẫu nhỏ; P giảm điểm khi thiếu hoạt động gần đây; A giảm theo thời gian. Đây là lựa chọn thiết kế ban đầu, chưa được hiệu chỉnh bằng tập dữ liệu lớn hoặc thẩm định thống kê độc lập.

Điểm được làm tròn 3 chữ số trước khi sắp xếp; giao diện hiển thị 1 chữ số. Các điểm có thể trông bằng nhau trên giao diện nhưng vẫn khác ở chữ số tiếp theo. Mỗi lần truy vấn tính lại A theo thời gian UTC; `computedAt` được trả về.

## Đồng điểm

Sắp giảm dần theo điểm chính; tiếp theo điểm thông thạo, số trận 90 ngày, thời gian trận gần nhất; cuối cùng so sánh `player_key` tăng dần. Áp dụng cùng tiêu chí phụ cho bảng thông thạo.

Hạng Riot được hiển thị riêng và không tham gia công thức. Không ước lượng MMR hoặc thay thế hệ thống xếp hạng chính thức của Riot.

## Phạm vi và thu thập dữ liệu

- Chỉ xét người chơi đã được tra cứu qua `/api/player`.
- Thông thạo được lưu khi tra cứu hồ sơ; cache upstream tối đa 5 phút.
- Lịch sử tải 10 trận/trang qua `/api/history`, lưu toàn bộ chi tiết và thống kê của người đang được tra cứu. Tải thêm trang để tăng phạm vi mẫu.
- Lọc tướng trên hồ sơ áp dụng cho các trận đã tải. Chọn đúng hàng chờ trước khi tải thêm.
- Bảng hiệu quả dùng các trận đã thu thập trong 90 ngày, không khẳng định đã tải đủ toàn bộ lịch sử hoặc mùa giải.
- Không giới hạn ứng viên trước khi tính điểm; sắp xếp toàn bộ ứng viên đã lập chỉ mục rồi phân trang 25 dòng.
- Không lấy bảng này làm thứ hạng toàn cầu/đầy đủ máy chủ. Muốn đạt phạm vi đó cần pipeline thu thập ứng viên và lịch sử quy mô lớn, API key phù hợp và kế hoạch vận hành riêng.
- Tập demo là các tên hư cấu, chỉ xuất hiện khi chọn rõ chế độ minh họa; không ghi vào bảng dữ liệu thật.

## Tham khảo

Trang League of Graphs do người dùng cung cấp: https://www.leagueofgraphs.com/vn/rankings/summoners/anivia

League of Graphs mô tả điểm mùa giải và 30 ngày với trọng số 75/25, điều kiện số trận và hoạt động gần đây. Rift chỉ tham khảo cấu trúc cửa sổ/độ tin cậy; dùng cửa sổ 90/30 ngày và công thức độc lập. Không tuyên bố sao chép hoặc tái hiện điểm League of Graphs.

Riot API: https://developer.riotgames.com/apis

Riot routing và chính sách: https://developer.riotgames.com/docs/lol
