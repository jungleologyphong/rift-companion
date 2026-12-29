// Verified SKT T1 / T1 championship squads, substitutes, coaches & contributions.
// Local portrait assets available under public/assets/t1/.
export const localPortraits = new Set([
  'zeus','oner','faker','peyz','keria','roach','easyhoon','umti'
]);

const p = (id, name, role, note, mvp = false) => ({ id, name, role, note, mvp });
const c = (id, name, role, note) => ({ id, name, role, note });

export const championships = {
  'worlds:2025': {
    era: 'T1',
    location: 'Thành Đô, Trung Quốc',
    final: 'T1 3–2 KT Rolster',
    mvp: 'Gumayusi',
    headline: 'Cú ăn ba CKTG liên tiếp (Three-peat 2023–2025) đi vào lịch sử LMHT.',
    starters: [
      p('Doran', 'Choi Hyeon-jun', 'Đường trên', 'Gia nhập thay thế Zeus và hòa nhập xuất sắc, chắc tay ở kèo đấu chịu áp lực và mở giao tranh.'),
      p('Oner', 'Moon Hyeon-joon', 'Đi rừng', 'Nhịp độ kiểm soát mục tiêu lớn ổn định, dẫn dắt pha cướp/giữ thế ở loạt trận chung kết căng thẳng.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Thủ lĩnh tinh thần và gọi giao tranh quyết đoán, chạm mốc chức vô địch CKTG thứ 6 trong sự nghiệp.'),
      p('Gumayusi', 'Lee Min-hyeong', 'Đường dưới', 'Finals MVP với khả năng chọn vị trí và gánh sát thương cuối trận trước KT Rolster ở ván 5.', true),
      p('Keria', 'Ryu Min-seok', 'Hỗ trợ', 'Bể tướng hỗ trợ đa dạng, kiểm soát tầm nhìn và mở góc giao tranh then chốt xuyên suốt giải.')
    ],
    subs: [
      p('Smash', 'Sin Geum-jae', 'Dự bị Đường dưới', 'Góp mặt trong danh sách dự bị của hành trình vô địch mùa giải 2025.')
    ],
    coaches: [
      c('kkOma', 'Kim Jeong-gyun', 'HLV trưởng', 'Quản lý nhịp thi đấu và giữ bản lĩnh cho toàn đội trong chuỗi Bo5 nghẹt thở.'),
      c('Tom', 'Im Jae-hyeon', 'Huấn luyện viên', 'Xây dựng cấm/chọn linh hoạt và phương án khắc chế từng đối thủ vòng knock-out.'),
      c('Mata', 'Cho Se-hyeong', 'Huấn luyện viên', 'Nâng tầm khả năng đi đường và kiểm soát tầm nhìn của bộ đôi đường dưới.')
    ]
  },
  'worlds:2024': {
    era: 'T1',
    location: 'London, Vương quốc Anh',
    final: 'T1 3–2 Bilibili Gaming',
    mvp: 'Faker',
    headline: 'Bảo vệ thành công ngôi vương thế giới với bộ khung ZOFGK cùng cú lội ngược dòng 1–2 thành 3–2.',
    starters: [
      p('Zeus', 'Choi Woo-je', 'Đường trên', 'Chịu áp lực mạnh ở cánh trên và tạo lợi thế đẩy lẻ trong các ván bản lề trước BLG.'),
      p('Oner', 'Moon Hyeon-joon', 'Đi rừng', 'Liên tục tìm góc giao tranh bất ngờ và phối hợp chặt với Faker ở giai đoạn giữa trận.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Finals MVP với Sylas và Galio huyền thoại, lật ngược thế trận ở ván 4 và ván 5 định mệnh.', true),
      p('Gumayusi', 'Lee Min-hyeong', 'Đường dưới', 'Ổn định bậc nhất giải đấu, giữ sát thương đều đặn và ít mắc sai lầm ở giao tranh tổng.'),
      p('Keria', 'Ryu Min-seok', 'Hỗ trợ', 'Chơi xuất sắc với Renata, Pyke và Poppy, mở ra hàng loạt pha bắt lẻ quyết định.')
    ],
    subs: [],
    coaches: [
      c('kkOma', 'Kim Jeong-gyun', 'HLV trưởng', 'Trở lại dẫn dắt T1 giữ vững tâm lý thép giữa lịch thi đấu khắc nghiệt.'),
      c('Tom', 'Im Jae-hyeon', 'Huấn luyện viên', 'Thiết kế bài đánh đột biến và phương án xoay chuyển cấm/chọn sau khi bị dẫn trước.'),
      c('Roach', 'Kim Kang-hee', 'Huấn luyện viên', 'Hỗ trợ phân tích kèo đường trên và tối ưu hóa giao tranh mục tiêu.')
    ]
  },
  'worlds:2023': {
    era: 'T1',
    location: 'Seoul, Hàn Quốc',
    final: 'T1 3–0 Weibo Gaming',
    mvp: 'Zeus',
    headline: 'Chấm dứt 7 năm chờ đợi để mang về ngôi sao thứ tư ngay trên sân nhà Hàn Quốc.',
    starters: [
      p('Zeus', 'Choi Woo-je', 'Đường trên', 'Finals MVP áp đảo hoàn toàn cánh trên với Yone, Gwen và Aatrox trong loạt chung kết 3–0.', true),
      p('Oner', 'Moon Hyeon-joon', 'Đi rừng', 'Phong độ bùng nổ ở vòng knock-out, đặc biệt là pha mở giao tranh bằng Rell đi rừng.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Trở lại sau chấn thương để hồi sinh lối chơi toàn đội và kiến tạo những pha giao tranh kinh điển.'),
      p('Gumayusi', 'Lee Min-hyeong', 'Đường dưới', 'Áp đảo đường dưới cùng Keria, nổi tiếng với pha 1v2 Varus hạ gục đối thủ ở bán kết.'),
      p('Keria', 'Ryu Min-seok', 'Hỗ trợ', 'Tạo ra meta xạ thủ hỗ trợ độc đáo khiến mọi đối thủ lúng túng ở khâu cấm/chọn.')
    ],
    subs: [],
    coaches: [
      c('Tom', 'Im Jae-hyeon', 'HLV trưởng tạm quyền', 'Đứng ra gánh vác đội hình giữa giai đoạn khủng hoảng, đưa T1 thẳng lên đỉnh thế giới.'),
      c('Roach', 'Kim Kang-hee', 'Huấn luyện viên', 'Phát triển bể tướng đường trên và phối hợp chiến thuật cùng Tom.'),
      c('Sky', 'Kim Ha-neul', 'Huấn luyện viên', 'Phân tích đối thủ và hỗ trợ tâm lý cho các tuyển thủ trẻ.')
    ]
  },
  'worlds:2016': {
    era: 'SK Telecom T1',
    location: 'Los Angeles, Hoa Kỳ',
    final: 'SKT T1 3–2 Samsung Galaxy',
    mvp: 'Faker',
    headline: 'Cú đúp vô địch CKTG liên tiếp đầu tiên trong lịch sử và chức vô địch thế giới thứ 3 của SKT.',
    starters: [
      p('Duke', 'Lee Ho-seong', 'Đường trên', 'Chốt chặn vững chắc ở đường trên, hoàn thành xuất sắc vai trò chống chịu và đẩy lẻ.'),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', '"Cánh tay phải của Chúa" cứu nguy ở bán kết với ROX và mang về thắng lợi bản lề ở chung kết.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Finals MVP với khả năng tạo áp lực liên tục ở đường giữa và dẫn dắt giao tranh quyết định.', true),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Xạ thủ chủ lực cực kỳ bền bỉ, gây lượng sát thương khổng lồ trong loạt Bo5 căng thẳng.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Bảo kê tuyệt vời cho Bang và tung ra những pha mở giao tranh chính xác.')
    ],
    subs: [
      p('Blank', 'Kang Sun-gu', 'Dự bị Đi rừng', 'Gánh vác giai đoạn vòng bảng và nhiều ván đấu quan trọng khi đội xoay tua nhân sự.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Quản lý toàn diện triều đại SKT và duy trì kỷ luật thi đấu đỉnh cao.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Xây dựng chiến thuật cấm/chọn và đưa ra quyết định thay Bengi/Blank đúng thời điểm.'),
      c('PoohManDu', 'Lee Jeong-hyeon', 'Huấn luyện viên', 'Từ nhà vô địch 2013 trở lại băng ghế huấn luyện hỗ trợ chiến thuật đường dưới.')
    ]
  },
  'worlds:2015': {
    era: 'SK Telecom T1',
    location: 'Berlin, Đức',
    final: 'SKT T1 3–1 KOO Tigers',
    mvp: 'MaRin',
    headline: 'Một trong những giải đấu thống trị nhất lịch sử khi SKT chỉ đánh rơi đúng 1 ván duy nhất.',
    starters: [
      p('MaRin', 'Jang Gyeong-hwan', 'Đường trên', 'Đội trưởng và Finals MVP, thống trị meta đấu sĩ đường trên với Fiora, Renekton và Rumble.', true),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', 'Kiểm soát tầm nhìn và nhịp độ rừng chuẩn mực, làm nền tảng vững chắc cho ba đường.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Gieo rắc nỗi kinh hoàng bằng Ryze và Leblanc, tạo ra sức ép toàn bản đồ.'),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Gần như không nằm xuống trong nhiều ván đấu, hiệu suất sát thương ổn định tuyệt đối.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Ăn ý tuyệt đối cùng Bang với Alistar và Tahm Kench.')
    ],
    subs: [
      p('Easyhoon', 'Lee Ji-hoon', 'Dự bị Đường giữa', 'Ra sân ở vòng bảng và bán kết, tạo sự biến ảo với lối chơi pháp sư kiểm soát như Azir.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Duy trì sự tập trung tuyệt đối cho đội hình 6 người.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Vận hành hoàn hảo chiến thuật xoay tua Faker – Easyhoon suốt cả giải.')
    ]
  },
  'worlds:2013': {
    era: 'SK Telecom T1',
    location: 'Los Angeles, Hoa Kỳ',
    final: 'SKT T1 3–0 Royal Club',
    mvp: 'Faker (Nổi bật)',
    headline: 'Chiếc cúp Summoner’s Cup đầu tiên — khởi nguyên cho đế chế SKT T1 / T1.',
    starters: [
      p('Impact', 'Jeong Eon-young', 'Đường trên', 'Chốt chặn đường trên đáng tin cậy với Jax và Shen, hiếm khi để thua thế trận.'),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', 'Phối hợp ăn ý cùng Faker, đảm bảo quyền kiểm soát rừng và rồng cho đội.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Mùa giải ra mắt chấn động thế giới với khả năng đi đường và xử lý kỹ năng vượt thời đại.', true),
      p('Piglet', 'Chae Gwang-jin', 'Đường dưới', 'Chơi bùng nổ với Vayne và Ezreal, gánh sát thương cực mạnh trong chung kết.'),
      p('PoohManDu', 'Lee Jeong-hyeon', 'Hỗ trợ', 'Tạo ra dấu ấn riêng với Zyra và Nami, đóng góp lớn vào khả năng gọi giao tranh.')
    ],
    subs: [],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Xây dựng nền móng chuyên nghiệp từ những ngày đầu SKT bước vào LMHT.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Phát hiện và kết hợp tài năng của 5 tuyển thủ thành nhà vô địch thế giới.')
    ]
  },

  'lck:Xuân 2022': {
    era: 'T1',
    location: 'Hàn Quốc',
    final: 'T1 3–1 Gen.G',
    mvp: 'Oner',
    headline: 'Kỷ lục bất bại 18–0 ở vòng bảng LCK trước khi đăng quang thuyết phục.',
    starters: [
      p('Zeus', 'Choi Woo-je', 'Đường trên', 'Mùa giải chính thức đầu tiên rực sáng, liên tục thắng đường trước mọi đối thủ.'),
      p('Oner', 'Moon Hyeon-joon', 'Đi rừng', 'Finals MVP với những pha kiểm soát mục tiêu và tạo đột biến bằng Lee Sin, Viego.', true),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Nhạc trưởng kinh nghiệm giữ nhịp cho tập thể trẻ lập kỳ tích 18–0.'),
      p('Gumayusi', 'Lee Min-hyeong', 'Đường dưới', 'Nguồn sát thương chủ lực cực kỳ bùng nổ, dẫn đầu nhiều chỉ số xạ thủ.'),
      p('Keria', 'Ryu Min-seok', 'Hỗ trợ', 'Đoạt MVP vòng bảng nhờ khả năng đọc bản đồ và mở giao tranh sáng tạo.')
    ],
    subs: [],
    coaches: [
      c('Polt', 'Choi Seong-hun', 'HLV trưởng', 'Quản lý tập thể gắn kết và duy trì chuỗi bất bại lịch sử.'),
      c('Moment', 'Kim Ji-hwan', 'Huấn luyện viên', 'Phối hợp chuẩn bị bài đánh và khâu cấm/chọn.'),
      c('Bengi', 'Bae Seong-ung', 'Huấn luyện viên', 'Hỗ trợ phát triển tư duy đi rừng cho Oner.')
    ]
  },
  'lck:Xuân 2020': {
    era: 'T1',
    location: 'Hàn Quốc (Thi đấu trực tuyến)',
    final: 'T1 3–0 Gen.G',
    mvp: 'Đội hình T1',
    headline: 'Chức vô địch LCK đầu tiên dưới tên gọi mới T1, áp đảo hoàn toàn Gen.G ở chung kết.',
    starters: [
      p('Canna', 'Kim Chang-dong', 'Đường trên', 'Tân binh đầy nhiệt huyết, tiến bộ vượt bậc qua từng vòng để trở thành trụ cột cánh trên.'),
      p('Cuzz', 'Moon Woo-chan', 'Đi rừng', 'Kiểm soát nhịp rừng và kết nối các đường mượt mà trong loạt chung kết 3–0.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Chức vô địch LCK thứ 9, thi đấu bản lĩnh trước thế hệ đường giữa mới.'),
      p('Teddy', 'Park Jin-seong', 'Đường dưới', 'Sát thương chủ lực đáng tin cậy xuyên suốt mùa giải và playoff.'),
      p('Effort', 'Lee Sang-ho', 'Hỗ trợ', 'Chắc chắn trong bảo vệ xạ thủ và bắt lẻ đối thủ cùng Cuzz.')
    ],
    subs: [
      p('Roach', 'Kim Kang-hee', 'Dự bị Đường trên', 'Góp mặt trong đội hình xoay tua đầu mùa giải Xuân 2020.'),
      p('Ellim', 'Choi El-lim', 'Dự bị Đi rừng', 'Ra sân trong giai đoạn vòng bảng giúp đội đa dạng phương án.'),
      p('Gumayusi', 'Lee Min-hyeong', 'Dự bị Đường dưới', 'Tập luyện và góp mặt trong danh sách đội một mùa giải 2020.'),
      p('Gori', 'Kim Tae-woo', 'Dự bị Đường giữa', 'Nhân tố dự bị cho khu vực đường giữa.'),
      p('Kuri', 'Choi Won-yeong', 'Dự bị Hỗ trợ', 'Dự bị hỗ trợ cùng đội hình trẻ T1.')
    ],
    coaches: [
      c('Kim', 'Kim Jeong-soo', 'HLV trưởng', 'Tái thiết đội hình mới và đưa tân binh Canna hòa nhập thành công.'),
      c('Comet', 'Lim Hye-sung', 'Huấn luyện viên', 'Hỗ trợ xây dựng chiến thuật và chuẩn bị cho loạt playoff.')
    ]
  },
  'lck:Hè 2019': {
    era: 'SK Telecom T1',
    location: 'Hàn Quốc',
    final: 'SKT T1 3–1 Griffin',
    mvp: 'Clid',
    headline: 'Chức vô địch LCK cuối cùng dưới tên SK Telecom T1 sau hành trình ngược dòng từ vòng Wild Card.',
    starters: [
      p('Khan', 'Kim Dong-ha', 'Đường trên', 'Gánh vác cánh trên bằng kỹ năng cá nhân sắc bén và khả năng ép đường mạnh.'),
      p('Clid', 'Kim Tae-min', 'Đi rừng', 'Finals MVP, tạo lợi thế sớm cực lớn cho toàn đội trước Griffin.', true),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Duy trì nhịp giao tranh chuẩn xác trong hành trình leo tháp playoff lịch sử.'),
      p('Teddy', 'Park Jin-seong', 'Đường dưới', 'Ổn định và bùng nổ sát thương trong mọi ván đấu dài hơi.'),
      p('Effort', 'Lee Sang-ho', 'Hỗ trợ', 'Thay thế xuất sắc ở giai đoạn lượt về, giúp đội lấy lại mạch thắng liên tiếp.')
    ],
    subs: [
      p('Mata', 'Cho Se-hyeong', 'Dự bị Hỗ trợ', 'Đóng góp kinh nghiệm gọi giao tranh và dẫn dắt chuyên môn cho Effort.'),
      p('Haru', 'Kang Min-seung', 'Dự bị Đi rừng', 'Hỗ trợ tập luyện và phương án chiến thuật ở khu vực rừng.'),
      p('Gori', 'Kim Tae-woo', 'Dự bị Đường giữa', 'Thành viên dự bị đường giữa của đội hình 2019.')
    ],
    coaches: [
      c('kkOma', 'Kim Jeong-gyun', 'HLV trưởng', 'Giữ vững niềm tin cho đội qua giai đoạn khó khăn để leo từ Wild Card tới cúp vô địch.'),
      c('Zefa', 'Lee Jae-min', 'Huấn luyện viên', 'Phụ trách chiến thuật và cấm/chọn cho đội hình Super Team.')
    ]
  },
  'lck:Xuân 2019': {
    era: 'SK Telecom T1',
    location: 'Hàn Quốc',
    final: 'SKT T1 3–0 Griffin',
    mvp: 'Teddy',
    headline: 'Sự trở lại ngoạn mục của "Super Team" SKT T1 sau mùa giải 2018 trắng tay.',
    starters: [
      p('Khan', 'Kim Dong-ha', 'Đường trên', 'Áp đặt thế trận mạnh mẽ ở đường trên trong loạt chung kết 3–0.'),
      p('Clid', 'Kim Tae-min', 'Đi rừng', 'Thổi luồng sinh khí mới bằng lối đi rừng chủ động và giàu sức ép.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Nhanh chóng thích nghi với dàn đồng đội mới để lấy lại ngai vàng LCK.'),
      p('Teddy', 'Park Jin-seong', 'Đường dưới', 'Finals MVP với khả năng giữ vị trí và xả sát thương hoàn hảo.', true),
      p('Mata', 'Cho Se-hyeong', 'Hỗ trợ', 'Mang lại tư duy macro sắc sảo và dẫn dắt các pha kêu gọi quan trọng.')
    ],
    subs: [
      p('Effort', 'Lee Sang-ho', 'Dự bị Hỗ trợ', 'Luôn sẵn sàng hỗ trợ và đóng góp trong quá trình luyện tập.'),
      p('Haru', 'Kang Min-seung', 'Dự bị Đi rừng', 'Đảm nhiệm vai trò dự bị cho khu vực rừng.'),
      p('Gori', 'Kim Tae-woo', 'Dự bị Đường giữa', 'Thành viên dự bị đường giữa.')
    ],
    coaches: [
      c('kkOma', 'Kim Jeong-gyun', 'HLV trưởng', 'Kết hợp thành công các ngôi sao hàng đầu thành một tập thể gắn kết.'),
      c('Zefa', 'Lee Jae-min', 'Huấn luyện viên', 'Hoàn thiện bài đánh xoay quanh 3 mũi nhọn chủ lực.')
    ]
  },
  'lck:Xuân 2017': {
    era: 'SK Telecom T1',
    location: 'Incheon, Hàn Quốc',
    final: 'SKT T1 3–0 KT Rolster',
    mvp: 'Peanut',
    headline: 'Áp đảo tuyệt đối "Đại chiến viễn thông" để bổ sung thêm chiếc cúp LCK vào phòng truyền thống.',
    starters: [
      p('Huni', 'Heo Seung-hoon', 'Đường trên', 'Lối chơi bùng nổ và tạo đột biến mạnh mẽ trong các ván đấu then chốt.'),
      p('Peanut', 'Han Wang-ho', 'Đi rừng', 'Finals MVP với màn trình diễn áp đảo ở khu vực rừng trước KT Rolster.', true),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Giữ thế trận trung tâm ổn định và mở ra khoảng trống cho đồng đội tỏa sáng.'),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Gây sát thương ổn định hàng đầu giải đấu suốt vòng bảng lẫn chung kết.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Chắc tay với các tướng mở giao tranh và bảo kê xạ thủ.')
    ],
    subs: [
      p('Blank', 'Kang Sun-gu', 'Dự bị Đi rừng', 'Vào sân xoay tua những thời điểm cần lối đánh kiểm soát chắc chắn.'),
      p('Profit', 'Kim Jun-hyung', 'Dự bị Đường trên', 'Đóng góp các trận thi đấu ở giai đoạn vòng bảng.'),
      p('Sky', 'Kim Ha-neul', 'Dự bị Đường giữa', 'Thành viên dự bị đường giữa của đội hình 2017.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Duy trì tiêu chuẩn thi đấu đỉnh cao sau chức vô địch thế giới 2016.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Khai thác tối đa lối chơi tấn công của Huni và Peanut.'),
      c('RapidStar', 'Jung Min-sung', 'Huấn luyện viên', 'Tăng cường chiều sâu phân tích và cấm/chọn cho đội.')
    ]
  },
  'lck:Xuân 2016': {
    era: 'SK Telecom T1',
    location: 'Seoul, Hàn Quốc',
    final: 'SKT T1 3–1 ROX Tigers',
    mvp: 'Duke',
    headline: 'Chiến thắng bản lĩnh trước đối thủ truyền kiếp ROX Tigers để bước lên đỉnh LCK lần thứ 5.',
    starters: [
      p('Duke', 'Lee Ho-seong', 'Đường trên', 'Finals MVP với khả năng đi đường cực rắn và kiểm soát tốt các kèo đấu chống chịu.', true),
      p('Blank', 'Kang Sun-gu', 'Đi rừng', 'Thể hiện sự tự tin ở loạt trận playoff, kết nối tốt với Faker và Bang.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Áp lực lớn ở đường giữa giúp SKT chủ động ở mọi mục tiêu quan trọng.'),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Đạt hiệu suất sát thương vượt trội trong loạt chung kết.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Chủ động đảo đường và mở giao tranh chuẩn xác.')
    ],
    subs: [
      p('Bengi', 'Bae Seong-ung', 'Dự bị Đi rừng', 'Góp mặt trong giai đoạn vòng bảng và hỗ trợ kinh nghiệm cho Blank.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Dẫn dắt đội vượt qua giai đoạn khởi đầu chậm để vô địch.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Xây dựng phương án khắc chế ROX Tigers hiệu quả.'),
      c('PoohManDu', 'Lee Jeong-hyeon', 'Huấn luyện viên', 'Hỗ trợ điều chỉnh lối chơi cho cặp đôi đường dưới và rừng.')
    ]
  },
  'lck:Hè 2015': {
    era: 'SK Telecom T1',
    location: 'Seoul, Hàn Quốc',
    final: 'SKT T1 3–0 KT Rolster',
    mvp: 'Faker',
    headline: 'Hoàn tất cú đúp LCK Xuân – Hè 2015 đầy thuyết phục với chiến thắng trắng 3–0.',
    starters: [
      p('MaRin', 'Jang Gyeong-hwan', 'Đường trên', 'Đội trưởng xuất sắc, luôn tạo ưu thế về tài nguyên và dịch chuyển.'),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', 'Làm chủ tầm nhìn và bảo vệ vững chắc cho Faker lẫn MaRin.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Playoffs MVP, hủy diệt hoàn toàn trận chung kết với KT Rolster.', true),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Bền bỉ, chính xác và hiếm khi bỏ lỡ cơ hội gây sát thương.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Phối hợp nhịp nhàng cùng Bang và tạo đột biến trong giao tranh.')
    ],
    subs: [
      p('Easyhoon', 'Lee Ji-hoon', 'Dự bị Đường giữa', 'Tiếp tục chia sẻ đường giữa xuất sắc suốt vòng bảng Hè 2015.'),
      p('T0M', 'Im Jae-hyeon', 'Dự bị Đi rừng', 'Phương án đi rừng dự bị góp công ở các trận vòng bảng.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Giữ vững phong độ hủy diệt suốt cả năm 2015.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Dẫn dắt chiến thuật linh hoạt để thống trị giải quốc nội.')
    ]
  },
  'lck:Xuân 2015': {
    era: 'SK Telecom T1',
    location: 'Seoul, Hàn Quốc',
    final: 'SKT T1 3–0 GE Tigers',
    mvp: 'Easyhoon',
    headline: 'Mùa giải đầu tiên sau khi hợp nhất hai đội hình chị em, nổi tiếng với cặp đôi đường giữa Faker – Easyhoon.',
    starters: [
      p('MaRin', 'Jang Gyeong-hwan', 'Đường trên', 'Trụ cột cánh trên mới, mang lại khả năng dẫn dắt và gây áp lực lớn.'),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', 'Góp công lớn ở vòng bán kết và chung kết khi kết hợp hoàn hảo cùng Easyhoon.'),
      p('Easyhoon', 'Lee Ji-hoon', 'Đường giữa', 'Playoffs MVP — tỏa sáng rực rỡ trọn vẹn cả 3 ván chung kết trước GE Tigers.', true),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Bùng nổ từ đội hình SKT S cũ trở thành xạ thủ số một Hàn Quốc.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Kết hợp chặt chẽ cùng Bang kiểm soát vững khu vực đường dưới.')
    ],
    subs: [
      p('Faker', 'Lee Sang-hyeok', 'Dự bị / Xoay tua Đường giữa', 'Thi đấu xuất sắc xuyên suốt vòng bảng và bán kết ngược dòng trước CJ Entus.'),
      p('T0M', 'Im Jae-hyeon', 'Dự bị Đi rừng', 'Gây ấn tượng mạnh với Udyr trong các ván đấu quan trọng ở vòng bảng.'),
      p('Piccaboo', 'Lee Jong-beom', 'Dự bị Hỗ trợ', 'Chia sẻ vị trí hỗ trợ cùng Wolf ở giai đoạn đầu mùa giải.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Quản lý thành công đội hình đông đảo sau khi hợp nhất SKT K và S.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Sáng tạo mô hình thay người chiến thuật để đánh bại GE Tigers.')
    ]
  },
  'lck:Đông 2013–14': {
    era: 'SK Telecom T1 K',
    location: 'Incheon, Hàn Quốc',
    final: 'SKT T1 K 3–0 Samsung Ozone',
    mvp: 'Faker',
    headline: 'Kỳ tích vô địch tuyệt đối 15–0 không để thua bất kỳ một ván đấu nào suốt cả giải.',
    starters: [
      p('Impact', 'Jeong Eon-young', 'Đường trên', 'Ổn định tuyệt đối ở cánh trên suốt hành trình bất bại 15–0.'),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', 'Đọc hướng di chuyển của rừng đối phương xuất sắc, kiểm soát nhịp trận hoàn hảo.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'MVP mùa giải với sự áp đảo toàn diện, nổi bật với màn trình diễn Riven và Gragas.', true),
      p('Piglet', 'Chae Gwang-jin', 'Đường dưới', 'Giữ phong độ đỉnh cao, giành nhiều danh hiệu MVP ván đấu.'),
      p('PoohManDu', 'Lee Jeong-hyeon', 'Hỗ trợ', 'Chơi thông minh và kiểm soát bản đồ gần như tuyệt đối.')
    ],
    subs: [],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Đưa SKT K chạm đến đỉnh cao chưa từng có tại OGN Champions.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Xây dựng lối chơi gắn kết hoàn hảo không có điểm yếu.')
    ]
  },
  'lck:Hè 2013': {
    era: 'SK Telecom T1 2',
    location: 'Seoul, Hàn Quốc',
    final: 'SKT T1 3–2 KT Rolster Bullets',
    mvp: 'Faker',
    headline: 'Màn lội ngược dòng 0–2 thành 3–2 kinh điển và pha solo Zed vs Zed bất tử của Faker trước Ryu.',
    starters: [
      p('Impact', 'Jeong Eon-young', 'Đường trên', 'Chống chịu tốt và giữ thế trận ổn định trong màn lội ngược dòng lịch sử.'),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', 'Gây sức ép liên tục ở đường giữa và cánh trên từ ván 3 trở đi.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'MVP mùa giải, tạo ra pha xử lý Zed vĩ đại nhất lịch sử LMHT ở ván 5.', true),
      p('Piglet', 'Chae Gwang-jin', 'Đường dưới', 'Tỏa sáng rực rỡ trong cuộc lội ngược dòng trước đối thủ KT Bullets.'),
      p('PoohManDu', 'Lee Jeong-hyeon', 'Hỗ trợ', 'Phối hợp mở giao tranh và giữ bình tĩnh giúp đội lật ngược thế cờ.')
    ],
    subs: [],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Ổn định tinh thần cả đội khi bị dẫn trước 0–2 ở chung kết.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Điều chỉnh chiến thuật đúng lúc mở đường cho danh hiệu OGN đầu tiên.')
    ]
  },

  'msi:2017': {
    era: 'SK Telecom T1',
    location: 'Rio de Janeiro, Brazil',
    final: 'SKT T1 3–1 G2 Esports',
    mvp: 'Wolf',
    headline: 'Bảo vệ thành công ngôi vương MSI và duy trì vị thế thống trị toàn cầu của khu vực Hàn Quốc.',
    starters: [
      p('Huni', 'Heo Seung-hoon', 'Đường trên', 'Chủ động đẩy đường và tạo nhiều lợi thế trong các pha giao tranh tổng.'),
      p('Peanut', 'Han Wang-ho', 'Đi rừng', 'Đốt cháy vòng bảng với lối đi rừng tấn công mãnh liệt (đặc biệt là Lee Sin).'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Thu hút sự chú ý của đối phương và giữ nhịp trận chắc chắn ở chung kết.'),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Nguồn sát thương chủ lực cực kỳ tin cậy trong mọi ván đấu dài.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'MVP giải đấu với hàng loạt pha mở giao tranh và kiểm soát đường dưới đỉnh cao.', true)
    ],
    subs: [
      p('Blank', 'Kang Sun-gu', 'Dự bị Đi rừng', 'Sẵn sàng xoay tua và đóng góp phân tích lối chơi rừng tại giải.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Dẫn dắt SKT đến danh hiệu quốc tế thứ hai liên tiếp trong chu kỳ 2016–2017.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Điều chỉnh chiến thuật kịp thời khi G2 gây khó khăn ở chung kết.'),
      c('RapidStar', 'Jung Min-sung', 'Huấn luyện viên', 'Hỗ trợ nghiên cứu các khu vực quốc tế.')
    ]
  },
  'msi:2016': {
    era: 'SK Telecom T1',
    location: 'Thượng Hải, Trung Quốc',
    final: 'SKT T1 3–0 CLG',
    mvp: 'Faker',
    headline: 'Hoàn tất trọn bộ danh hiệu lớn (LCK, MSI, IEM, CKTG) sau khi vượt qua giai đoạn vòng bảng nhiều thử thách.',
    starters: [
      p('Duke', 'Lee Ho-seong', 'Đường trên', 'Thi đấu chắc chắn ở vòng knock-out, khóa chặt mũi nhọn cánh trên của đối thủ.'),
      p('Blank', 'Kang Sun-gu', 'Đi rừng', 'Vượt qua áp lực vòng bảng để bùng nổ mạnh mẽ ở bán kết và chung kết.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'MVP giải đấu — giữ vững phong độ đỉnh cao để đưa SKT giành chiếc cúp MSI đầu tiên.', true),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Rất hiếm mắc lỗi, đóng góp sát thương đều đặn ở mọi giao tranh.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Đảo đường chuẩn xác và mở giao tranh sắc nét ở loạt trận quyết định.')
    ],
    subs: [
      p('Bengi', 'Bae Seong-ung', 'Dự bị Đi rừng', 'Hỗ trợ tinh thần và kinh nghiệm thi đấu quốc tế cho Blank.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Giữ vững tinh thần đồng đội sau chuỗi trận thua bất ngờ ở vòng bảng.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Tái lập kỷ luật chiến thuật ở vòng knock-out trước RNG và CLG.'),
      c('PoohManDu', 'Lee Jeong-hyeon', 'Huấn luyện viên', 'Phụ trách phân tích chiến thuật đường dưới và tầm nhìn.')
    ]
  },

  'ewc:2024': {
    era: 'T1',
    location: 'Riyadh, Ả Rập Xê Út',
    final: 'T1 3–1 Top Esports',
    mvp: 'Faker',
    headline: 'Trở thành nhà vô địch Esports World Cup bộ môn LMHT đầu tiên trong lịch sử.',
    starters: [
      p('Zeus', 'Choi Woo-je', 'Đường trên', 'Gây áp lực đường trên liên tục và thi đấu tự tin xuyên suốt các loạt Bo3/Bo5.'),
      p('Oner', 'Moon Hyeon-joon', 'Đi rừng', 'Cơ động, kiểm soát mục tiêu tốt và mở giao tranh chuẩn xác.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'MVP giải đấu, tạo khác biệt bằng sự lạnh lùng và các pha xử lý quyết định.', true),
      p('Gumayusi', 'Lee Min-hyeong', 'Đường dưới', 'Gánh sát thương chủ lực ở các ván đấu căng thẳng trước TL và TES.'),
      p('Keria', 'Ryu Min-seok', 'Hỗ trợ', 'Tạo lợi thế từ khâu đi đường lẫn kiểm soát tầm nhìn quanh Baron.')
    ],
    subs: [],
    coaches: [
      c('kkOma', 'Kim Jeong-gyun', 'HLV trưởng', 'Giúp T1 giữ nhịp phong độ cao giữa giải đấu quốc tế ngắn ngày.'),
      c('Tom', 'Im Jae-hyeon', 'Huấn luyện viên', 'Thích nghi nhanh với phiên bản và đối thủ từ nhiều khu vực.'),
      c('Roach', 'Kim Kang-hee', 'Huấn luyện viên', 'Chuẩn bị kỹ lưỡng phương án đối đầu các kèo đấu mới.')
    ]
  },

  'kespa:2025': {
    era: 'T1',
    location: 'Hàn Quốc',
    final: 'T1 3–2 Hanwha Life Esports',
    mvp: 'Peyz',
    headline: 'Lần đầu tiên T1 nâng cao chiếc cúp KeSPA Cup sau màn ra mắt bùng nổ của đội hình mới cuối năm 2025.',
    starters: [
      p('Doran', 'Choi Hyeon-jun', 'Đường trên', 'Giữ vững cánh trên trước dàn sao HLE và hỗ trợ tốt trong giao tranh tổng.'),
      p('Oner', 'Moon Hyeon-joon', 'Đi rừng', 'Kiểm soát nhịp rừng hiệu quả, kết nối chặt với tân binh đường dưới.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Gọi giao tranh kinh nghiệm giúp đội giữ bình tĩnh trong loạt 5 ván nghẹt thở.'),
      p('Peyz', 'Kim Su-hwan', 'Đường dưới', 'Finals MVP ngay trong giải đấu đầu tiên khoác áo T1, tỏa sáng ở ván 5 quyết định.', true),
      p('Keria', 'Ryu Min-seok', 'Hỗ trợ', 'Nhanh chóng tạo sự ăn ý với Peyz, làm chủ khu vực đường dưới.')
    ],
    subs: [],
    coaches: [
      c('kkOma', 'Kim Jeong-gyun', 'HLV trưởng', 'Giúp đội hình mới kết nối nhanh chóng chỉ sau thời gian ngắn tập luyện.'),
      c('Tom', 'Im Jae-hyeon', 'Huấn luyện viên', 'Phát huy tối đa thế mạnh sát thương đường dưới của Peyz.'),
      c('Mata', 'Cho Se-hyeong', 'Huấn luyện viên', 'Đồng hành trực tiếp cùng cặp đôi đường dưới mới.')
    ]
  },

  'iem:Katowice 2016': {
    era: 'SK Telecom T1',
    location: 'Katowice, Ba Lan',
    final: 'SKT T1 3–0 Fnatic',
    mvp: 'Đội hình SKT T1',
    headline: 'Vô địch bất bại không để thua một ván đấu nào trên đất Ba Lan (7–0 toàn giải).',
    starters: [
      p('Duke', 'Lee Ho-seong', 'Đường trên', 'Danh hiệu quốc tế đầu tiên cùng SKT, thi đấu chắc chắn ở mọi kèo đường trên.'),
      p('Blank', 'Kang Sun-gu', 'Đi rừng', 'Chứng minh năng lực trên sân khấu lớn sau khi tiếp quản vị trí đi rừng.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Gây áp đảo đường giữa, tạo ra sự chênh lệch rõ rệt trước mọi đối thủ phương Tây.'),
      p('Bang', 'Bae Jun-sik', 'Đường dưới', 'Lượng sát thương vượt trội giúp SKT kết thúc trận đấu rất gọn gàng.'),
      p('Wolf', 'Lee Jae-wan', 'Hỗ trợ', 'Kiểm soát tầm nhìn chặt chẽ, góp công giữ thành tích bất bại.')
    ],
    subs: [
      p('Bengi', 'Bae Seong-ung', 'Dự bị Đi rừng', 'Đồng hành hỗ trợ chuyên môn cho Blank trong suốt chuyến du đấu châu Âu.')
    ],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Giữ nhịp ổn định trong giải đấu quốc tế đầu năm 2016.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Đưa đội hình mới của SKT vào quỹ đạo chiến thắng quốc tế.'),
      c('PoohManDu', 'Lee Jeong-hyeon', 'Huấn luyện viên', 'Hỗ trợ phân tích chiến thuật cho toàn đội.')
    ]
  },
  'iem:Cologne 2012': {
    era: 'SK Telecom T1 (Sơ khai)',
    location: 'Cologne, Đức',
    final: 'SKT T1 2–1 Fnatic',
    mvp: 'Reapered (Đội trưởng)',
    headline: 'Chiếc cúp LMHT đầu tiên trong lịch sử tổ chức SKT T1, ngay sau khi chiêu mộ đội hình Eat Sleep Game.',
    starters: [
      p('Reapered', 'Bok Han-gyu', 'Đường trên · Đội trưởng', 'Linh hồn và người chỉ huy chiến thuật toàn đội, tỏa sáng rực rỡ ở loạt trận chung kết.', true),
      p('H0R0', 'Cho Jae-hwan', 'Đi rừng', 'Hỗ trợ kiểm soát mục tiêu và kết nối các đường rất tốt trên đất Đức.'),
      p('MighTiLy', 'An Jeong-uk', 'Đường giữa', 'Giữ vững khu vực đường giữa và gây sát thương ổn định trước các đội châu Âu.'),
      p('UandME', 'Kim Ae-jun', 'Đường dưới', 'Xạ thủ chủ lực (sau này đổi tên Raven), hoàn thành tốt vai trò dọn dẹp giao tranh.'),
      p('StarLast', 'Han Jin-hui', 'Hỗ trợ', 'Phối hợp chắc chắn cùng UandME giữ vững khu vực đường dưới.')
    ],
    subs: [],
    coaches: [
      c('Reapered', 'Bok Han-gyu', 'Đội trưởng kiêm chỉ đạo', 'Tự xây dựng đội hình Eat Sleep Game và dẫn dắt chiến thuật mang về cúp đầu tiên cho SKT.')
    ]
  },

  'allstar:Paris 2014': {
    era: 'SK Telecom T1 K',
    location: 'Paris, Pháp',
    final: 'SKT T1 K 3–0 OMG',
    mvp: 'Đội hình SKT T1 K',
    headline: 'Vô địch All-Star Invitational 2014 với thành tích toàn thắng tuyệt đối trước các nhà vô địch khu vực.',
    starters: [
      p('Impact', 'Jeong Eon-young', 'Đường trên', 'Ổn định vững vàng và kiểm soát hoàn hảo cánh trên trước đối thủ từ LPL, LCS.'),
      p('Bengi', 'Bae Seong-ung', 'Đi rừng', 'Liên tục thiết lập các pha gank sớm mang lại lợi thế lớn cho Faker và đường dưới.'),
      p('Faker', 'Lee Sang-hyeok', 'Đường giữa', 'Làm chủ hoàn toàn sân khấu Le Zénith Paris với hàng loạt pha xử lý mãn nhãn.'),
      p('Piglet', 'Chae Gwang-jin', 'Đường dưới', 'Chơi hổ báo và áp đảo trong mọi kèo đấu xạ thủ.'),
      p('PoohManDu', 'Lee Jeong-hyeon', 'Hỗ trợ', 'Hỗ trợ đồng đội ăn ý để duy trì chuỗi thắng không thể cản phá tại Pháp.')
    ],
    subs: [],
    coaches: [
      c('cCarter', 'Choi Byoung-hun', 'HLV trưởng', 'Duy trì đẳng cấp thế giới cho SKT K trong chuyến thi đấu tại Paris.'),
      c('kkOma', 'Kim Jeong-gyun', 'Huấn luyện viên', 'Chuẩn bị chiến thuật kỹ lưỡng trước đại diện các khu vực hàng đầu.')
    ]
  }
};

export const getChampionship = (kind, year) => championships[`${kind}:${year}`];
