# Audit 84 Kanji N5 — Phase 10.5D.1

Rà soát toàn bộ **84 Kanji N5** từ dữ liệu nguồn đã khóa (`data/kanji.json`, `KanjiVG`, `KANJIDIC2`, `data/mnemonic-catalog.json`, `licensed-kai` CC BY 4.0, `kanji-db-data` CC BY-SA 4.0 và `kanjium` CC BY-SA 4.0). Không có candidate mới nào bị tự phê duyệt hay xuất bản.

## Thống kê phân loại 84 chữ N5

| Phân loại | Số lượng | Tỷ lệ | Ý nghĩa |
| --- | ---: | ---: | --- |
| `retain` | 4 | 4.8% | Giữ nguyên (đã được owner duyệt ở 10.5b-approved-1) |
| `format` | 0 | 0.0% | Chỉ chuẩn hóa khoảng trắng/NFC (không cần viết lại) |
| `licensed-reuse` | 20 | 23.8% | Tái sử dụng có ghi nguồn từ Kai (CC BY 4.0) |
| `editorial-rework` | 20 | 23.8% | Biên tập lại câu Việt ngắn tự nhiên + anchor chuẩn |
| `shape-image` | 26 | 31.0% | Chữ đơn / không phân rã thành phần mang nghĩa |
| `needs-evidence` | 14 | 16.7% | Có khoảng trống thành phần/variant/partial cần bổ sung chứng cứ |

## Bảng dossier 84 Kanji N5 (theo thứ tự phụ thuộc học tập D2)

| # (D2) | Tầng | Chữ | Hán Việt | Nghĩa Việt chính | Trực tiếp (KanjiVG) | Phân loại | Nguồn tái sử dụng / Pilot | Khoảng trống & ghi chú nguồn |
| ---: | ---: | :---: | --- | --- | --- | --- | --- | --- |
| 1 | 0 | 一 | Nhất | Một; Tên bộ Nhất (bộ số 1) | Chữ đơn | `shape-image` | derive-from-legacy · Kai#0 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 2 | 0 | 日 | Nhật | Ngày; Mặt trời; Nhật Bản | Chữ đơn | `shape-image` | reuse-pilot-verbatim · **Batch 1** · Kai#260 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. |
| 3 | 0 | 木 | Mộc | Cây; gỗ | Chữ đơn | `shape-image` | reuse-pilot-verbatim · **Batch 1** | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. |
| 4 | 0 | 十 | Thập | Mười | Chữ đơn | `shape-image` | derive-from-legacy · Kai#46 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 5 | 0 | 八 | Bát | Tám; Tên bộ Bát (bộ số 12) | ?, ? | `shape-image` | derive-from-legacy · Kai#34 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Hai nét tách đôi trong KanjiVG không mang nodeId thành phần riêng. |
| 6 | 0 | 二 | Nhị | Hai; Tên bộ Nhị (bộ số 7) | ?, ? | `shape-image` | derive-from-legacy · Kai#16 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Hai nét ngang trong KanjiVG không mang nodeId thành phần riêng. |
| 7 | 0 | 土 | Thổ | Đất; Mặt đất; Thổ Nhĩ Kỳ (cách viết tắt) | Chữ đơn | `shape-image` | derive-from-legacy | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 8 | 0 | 人 | Nhân | Người; con người | Chữ đơn | `shape-image` | reuse-pilot-verbatim · **Batch 1** · Kai#20 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. |
| 9 | 0 | 大 | Đại | To; lớn | Chữ đơn | `shape-image` | derive-from-legacy · Kai#75 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. KanjiVG xếp nguyên khối 3 nét. |
| 10 | 0 | 月 | Nguyệt | Tháng; mặt trăng | Chữ đơn | `shape-image` | reuse-pilot-verbatim · **Batch 1** · Kai#109 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. |
| 11 | 0 | 山 | Sơn | Núi | Chữ đơn | `shape-image` | reuse-pilot-verbatim · **Batch 1** · Kai#435 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. |
| 12 | 0 | 子 | Tử | Con; Trẻ em; Chi Tý | Chữ đơn | `shape-image` | derive-from-legacy · Kai#83 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 13 | 0 | 雨 | Vũ | Mưa | Chữ đơn | `shape-image` | derive-from-legacy · Kai#177 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần con trong KanjiVG; giữ ranh giới liên tưởng học tập. |
| 14 | 0 | 父 | Phụ | Cha; bố | ?, ? | `shape-image` | derive-from-legacy | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Hai nhóm nét trong KanjiVG không có nhãn thành phần. |
| 15 | 0 | 小 | Tiểu | Nhỏ; bé | Chữ đơn | `shape-image` | derive-from-legacy · Kai#89 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 16 | 0 | 女 | Nữ | Phụ nữ; nữ giới | Chữ đơn | `shape-image` | derive-from-legacy · Kai#78 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 17 | 0 | 金 | Kim | Vàng | ?, ? | `shape-image` | derive-from-legacy | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần mang nghĩa trong KanjiVG. |
| 18 | 0 | 車 | Xa | Xe; ô tô | Chữ đơn | `shape-image` | derive-from-legacy | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần con trong KanjiVG. |
| 19 | 0 | 火 | Hỏa | Lửa | Chữ đơn | `shape-image` | derive-from-legacy · **Batch 1** · Kai#277 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 20 | 0 | 西 | Tây | Phía tây; Tây Ban Nha (cách viết tắt) | Chữ đơn | `shape-image` | derive-from-legacy · Kai#154 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. KanjiVG xếp nguyên khối 6 nét. |
| 21 | 0 | 川 | Xuyên | Sông; Dòng nước; Tên bộ Xuyên (bộ số 47) | Chữ đơn | `shape-image` | derive-from-legacy · **Batch 1** | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 22 | 0 | 水 | Thủy | Nước | Chữ đơn | `shape-image` | reuse-pilot-verbatim · **Batch 1** · Kai#125 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. |
| 23 | 0 | 生 | Sinh | Sống; Sinh ra; Sự sống | Chữ đơn | `shape-image` | derive-from-legacy · Kai#136 | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. KanjiVG xếp nguyên khối 5 nét. |
| 24 | 0 | 入 | Nhập | Đi vào; đưa vào | Chữ đơn | `shape-image` | derive-from-legacy | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần cấu tạo độc lập. |
| 25 | 0 | 長 | Trường | Dài; Người đứng đầu; Cấp trên | Chữ đơn | `shape-image` | derive-from-legacy | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần con trong KanjiVG. |
| 26 | 0 | 食 | Thực | Ăn; thức ăn | Chữ đơn | `shape-image` | derive-from-legacy | Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét. Không có thành phần con trong KanjiVG. |
| 27 | 0 | 中 | Trung | Trong; Ở giữa; Trung tâm | 口, 丨 | `editorial-rework` | derive-from-legacy · **Batch 1** · Kai#8 | Đủ evidence cơ bản. |
| 28 | 0 | 九 | Cửu | Chín | 丿, 乙 | `editorial-rework` | derive-from-legacy · Kai#10 | Đủ evidence cơ bản. |
| 29 | 0 | 見 | Kiến | Nhìn; Thấy; Ý kiến | 目, 儿 | `editorial-rework` | derive-from-legacy · **Batch 1** | Đủ evidence cơ bản. |
| 30 | 0 | 友 | Hữu | Bạn; bạn bè | 𠂇, 又 | `licensed-reuse` | derive-from-licensed-kai · Kai#49 | Đủ evidence cơ bản. |
| 31 | 0 | 行 | Hành | Đi; Thực hiện; Hành trình | 彳, ? | `needs-evidence` | needs-evidence · Kai#317 | Nhóm o3 chưa có nodeId trong KanjiVG. |
| 32 | 0 | 毎 | Mỗi | Mỗi; mọi | 𠂉, 毋(P) | `needs-evidence` | needs-evidence | 𠂉 rỗng meaningVi; 毋 là partial occurrence. |
| 33 | 0 | 右 | Hữu | Bên phải | 丆, 口 | `needs-evidence` | needs-evidence · Kai#205 | 丆 chưa có meaningVi trong kanji.json. |
| 34 | 0 | 男 | Nam | Đàn ông; nam giới | 田, 力 | `licensed-reuse` | derive-from-licensed-kai · **Batch 1** · Kai#284 | Đủ evidence cơ bản. |
| 35 | 0 | 左 | Tả | Bên trái | ?, 工 | `needs-evidence` | needs-evidence · Kai#230 | Nhóm o1 chưa có nodeId và nghĩa Việt nguồn. |
| 36 | 0 | 先 | Tiên | Trước; Đi trước; Phía trước | ?, 儿 | `needs-evidence` | needs-evidence · Kai#33 | Nhóm o1 chưa gán nhãn trong KanjiVG. |
| 37 | 0 | 高 | Cao | Cao; cao lớn; đắt | ?, 冋 | `licensed-reuse` | derive-from-licensed-kai · Kai#181 | Nhóm trên o1 là bọc trung gian; các thành phần nằm ở mức lồng 亠/口. |
| 38 | 0 | 北 | Bắc | Phía bắc | ?, 匕 | `needs-evidence` | needs-evidence · Kai#391 | Nhóm o1 chưa gán nhãn thành phần; tránh gán nhãn tùy tiện theo Kai. |
| 39 | 0 | 名 | Danh | Tên; Danh tiếng; Nổi tiếng | 夕, 口 | `licensed-reuse` | derive-from-licensed-kai · **Batch 1** · Kai#55 | Đủ evidence cơ bản. |
| 40 | 0 | 円 | Viên | Hình tròn; đồng yên; tròn | 冂, ? | `needs-evidence` | needs-evidence | Nhóm nét bên trong o2 chưa có nodeId thành phần. |
| 41 | 0 | 四 | Tứ | Bốn | 囗, 儿 | `licensed-reuse` | derive-from-licensed-kai · Kai#68 | Đủ evidence cơ bản. |
| 42 | 0 | 外 | Ngoại | Bên ngoài | 夕, 卜 | `licensed-reuse` | derive-from-licensed-kai · Kai#216 | Đủ evidence cơ bản. |
| 43 | 0 | 母 | Mẫu | Mẹ | 毋(V) | `needs-evidence` | needs-evidence | 2 nét giữa/chấm chưa có thành phần và nghĩa 毋 khác với Mẹ. |
| 44 | 0 | 気 | Khí | Tinh thần; Tâm trạng; Không khí | 气, 乂 | `editorial-rework` | derive-from-legacy · Ph: 气(no-On) | Kanjium nêu 气 nhưng không có On dùng chung ở 気. |
| 45 | 0 | 国 | Quốc | Đất nước; quốc gia | 囗, 玉 | `licensed-reuse` | derive-from-licensed-kai · **Batch 1** · Kai#70 | Đủ evidence cơ bản. |
| 46 | 0 | 後 | Hậu | Phía sau; sau; về sau | 彳, ? | `needs-evidence` | needs-evidence | Nhóm o3 chưa có nhãn trực tiếp; thành phần lồng ít quen ở N5. |
| 47 | 0 | 聞 | Văn | Nghe; hỏi; lắng nghe | 門, 耳 | `retain` | already-approved · **Approved** · Ph: 門(モン) | Đủ evidence cơ bản. |
| 48 | 0 | 読 | Độc | Đọc | 言, 売 | `retain` | already-approved · **Approved** | Đủ evidence cơ bản. |
| 49 | 0 | 誰 | Thùy | Ai; người nào đó | 言, 隹 | `editorial-rework` | derive-from-legacy | Đủ evidence cơ bản. |
| 50 | 1 | 白 | Bạch | Trắng | ?, 日 | `licensed-reuse` | derive-from-licensed-kai · Kai#286 | Nét đầu (o1) không có nodeId trong KanjiVG; chỉ neo thành phần 日. |
| 51 | 1 | 千 | Thiên | Một nghìn | 丿, 十 | `licensed-reuse` | derive-from-licensed-kai · Kai#203 | Đủ evidence cơ bản. |
| 52 | 1 | 五 | Ngũ | Năm (số 5) | 二 | `licensed-reuse` | derive-from-licensed-kai · Kai#17 | Hai nét giữa của 五 không có nodeId độc lập ngoài 2 occurrence của 二/一. |
| 53 | 1 | 三 | Tam | Ba | 一, ? | `editorial-rework` | derive-from-legacy · Kai#2 | Nhóm o2 hai nét dưới chưa có nhãn thành phần cấp 1; thành phần 一 nằm lồng bên trong. |
| 54 | 1 | 天 | Thiên | Trời; Bầu trời; Thuộc hoàng gia (trong từ ghép) | 一, 大 | `editorial-rework` | derive-from-legacy · **Batch 1** · Kai#76 | Đủ evidence cơ bản. |
| 55 | 1 | 七 | Thất | Bảy | 一, 乙(V) | `needs-evidence` | needs-evidence · Kai#1 | 乙 được đánh dấu variant trong 七. |
| 56 | 1 | 今 | Kim | Bây giờ; hiện tại | 人, ? | `editorial-rework` | derive-from-legacy · Kai#22 | Nhóm dưới o2 có nét không gán thành phần. |
| 57 | 1 | 分 | Phân | Phần; Phút; Chia | 八, 刀 | `licensed-reuse` | derive-from-licensed-kai · **Batch 1** · Kai#43 | 八 có nghĩa từ điển là Tám; dùng ở đây như hình tách đôi. |
| 58 | 1 | 上 | Thượng | Phía trên; lên | 卜, 一 | `licensed-reuse` | derive-from-licensed-kai · Kai#3 | Đủ evidence cơ bản. |
| 59 | 1 | 六 | Lục | Sáu | 亠, 八 | `licensed-reuse` | derive-from-licensed-kai · Kai#35 | Đủ evidence cơ bản. |
| 60 | 1 | 東 | Đông | Phía đông | 木, 日 | `editorial-rework` | derive-from-legacy · **Batch 1** | Đủ evidence cơ bản. |
| 61 | 1 | 出 | Xuất | Ra; Đi ra; Đưa ra | 山, 凵 | `licensed-reuse` | derive-from-licensed-kai · Kai#42 | Đủ evidence cơ bản. |
| 62 | 1 | 午 | Ngọ | Buổi trưa; Chi Ngọ; Giờ Ngọ (11 giờ–13 giờ) | ?, 干 | `editorial-rework` | derive-from-legacy · Kai#47 | Nhóm o1 hai nét trên chưa có nhãn thành phần tổng hợp. |
| 63 | 1 | 半 | Bán | Một nửa; Nửa; Giữa | 丶, 二, 十 | `licensed-reuse` | derive-from-licensed-kai · Kai#392 | Đủ evidence cơ bản. |
| 64 | 1 | 万 | Vạn | Mười nghìn (10.000) | 一 | `editorial-rework` | derive-from-legacy · Kai#356 | Hai nét dưới không có nodeId thành phần trong KanjiVG. |
| 65 | 1 | 丈 | Trượng | Chiều cao; Độ dài; Vóc dáng | 一, 乂 | `licensed-reuse` | derive-from-licensed-kai · Kai#182 | Khác biệt nghĩa HSK vs Kanji tiếng Nhật; phải chặn chuyển nghĩa tiếng Trung. |
| 66 | 1 | 本 | Bản | Sách; Gốc; Chính | 木 | `retain` | already-approved · **Approved** · Kai#114 | Đủ evidence cơ bản. |
| 67 | 1 | 南 | Nam | Phía nam | 十, ? | `editorial-rework` | derive-from-legacy · Kai#394 | Nhóm bao o2 dưới chỉ tách nhãn ở mức lồng. |
| 68 | 1 | 下 | Hạ | Dưới; Xuống; Hạ xuống | 一, 卜(V) | `needs-evidence` | needs-evidence · Kai#4 | 卜 được đánh dấu variant; liên tưởng trần/nền cần review riêng. |
| 69 | 1 | 何 | Hà | Cái gì; gì | 亻, 可 | `licensed-reuse` | derive-from-licensed-kai · Kai#629 · Ph: 可(カ), 可(カ) | Đủ evidence cơ bản. |
| 70 | 1 | 前 | Tiền | Phía trước; trước | ?, ? | `needs-evidence` | needs-evidence · Kai#44 | Hai nhóm trực tiếp o1, o3 chưa gán nhãn; các thành phần lồng đều là variant. |
| 71 | 1 | 時 | Thời | Thời gian; giờ | 日, 寺 | `editorial-rework` | derive-from-legacy · **Batch 1** · Ph: 寺(ジ), 寺(ジ) | Đủ evidence cơ bản. |
| 72 | 1 | 間 | Gian | Khoảng thời gian; khoảng không gian | 門, 日 | `editorial-rework` | derive-from-legacy · **Batch 1** · Ph: 門(no-On) | Kanjium liệt kê 門 là thanh phù nhưng On không trùng hiện đại. |
| 73 | 1 | 年 | Niên | Năm; Đơn vị đếm năm | 丿, 干 | `editorial-rework` | derive-from-legacy · Kai#94 | Kai giả định 𠂉 không có trong KanjiVG của 年. |
| 74 | 1 | 休 | Hưu | Nghỉ; Ngày nghỉ; Nghỉ hưu | 亻(V), 木 | `retain` | already-approved · **Approved** · Kai#191 | Đủ evidence cơ bản. |
| 75 | 1 | 来 | Lai | Đến; Sắp tới; Đến hạn | 米 | `editorial-rework` | derive-from-legacy · Kai#116 | Bất đồng cách phân rã giữa Kai (木) và KanjiVG (米). |
| 76 | 1 | 学 | Học | Học; việc học; khoa học | ?, 子 | `licensed-reuse` | derive-from-licensed-kai · Kai#85 | Nhóm o1 chưa gán nhãn trực tiếp, thành phần nằm ở mức lồng 冖 và ⺍. |
| 77 | 1 | 書 | Thư | Viết | 聿, 日 | `editorial-rework` | derive-from-legacy | Đủ evidence cơ bản. |
| 78 | 1 | 校 | Hiệu | Trường học; Hiệu đính; Bản in thử | 木, 交 | `licensed-reuse` | derive-from-licensed-kai · **Batch 1** · Kai#119 · Ph: 交(コウ), 交(コウ) | Đủ evidence cơ bản. |
| 79 | 1 | 無 | Vô | Không có; không; sự không tồn tại | ?, 灬(V) | `needs-evidence` | needs-evidence | Nhóm o1 8 nét chưa gán thành phần; 灬 là variant. |
| 80 | 1 | 貼 | Thiếp | Dán; dán lên; áp lên | 貝, 占 | `editorial-rework` | derive-from-legacy | Đủ evidence cơ bản. |
| 81 | 1 | 電 | Điện | Điện | 雨(V), ? | `needs-evidence` | needs-evidence | Nhóm o2 5 nét chưa có nodeId; 雨 mang cờ variant. |
| 82 | 2 | 百 | Bách | Một trăm | 一, 白 | `licensed-reuse` | derive-from-licensed-kai · Kai#287 | Đủ evidence cơ bản. |
| 83 | 2 | 話 | Thoại | Câu chuyện; nói chuyện | 言, 舌 | `editorial-rework` | derive-from-legacy · **Batch 1** | Đủ evidence cơ bản. |
| 84 | 2 | 語 | Ngữ | Từ; lời nói; ngôn ngữ | 言, 吾 | `editorial-rework` | derive-from-legacy · Ph: 吾(no-On), 五(ゴ) | Xung đột nguồn biểu âm 吾 vs 五 (ゴ). |
