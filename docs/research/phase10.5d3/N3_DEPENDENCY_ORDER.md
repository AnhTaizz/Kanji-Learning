# Thứ tự phụ thuộc học tập N3 — Phase 10.5D.3

> **Lưu ý:** Thứ tự phụ thuộc chỉ là lộ trình gợi ý học tập có cấu trúc; không phải phê duyệt chất lượng và không suy diễn người học đã thuộc toàn bộ N5–N4.

## Phân tầng cấu tạo N3 (Topological Layers)

- **Tầng 0 (`319` chữ):** Không phụ thuộc chữ N3 khác (chữ đơn gốc, hình thể <=6 nét, chữ N3 chỉ ghép từ thành phần N5–N4 đã duyệt hoặc bộ thủ độc lập). `Batch 1–2` thuộc hoàn toàn Tầng 0.
- **Tầng 1 (`64` chữ):** Phụ thuộc thành phần N3 ở Tầng 0 (tiêu biểu từ `米/耳/夫/亡/共/由/欠/才/束/非/相/示`).
- **Tầng 2 (`4` chữ):** Phụ thuộc thành phần N3 ở Tầng 1 (`最 ← 取・耳` (`batch8`), `資 ← 欠・次` (`batch8`), `盗 ← 欠・次` (`batch8`), `謎 ← 米・迷` (`batch8`)).
- **Tuân thủ DAG liên batch:** Mọi candidate trong `Batch k` (`k = 2..8`) chỉ phụ thuộc thành phần N3 đã nằm ở `Batch < k` (`0` chu trình, `0` phụ thuộc vào 13 chữ `needs-evidence`).

## Phân tách 5 loại quan hệ (không suy diễn chéo)

- `physical-component`: Thành phần vật lý có nodeId & strokeIds xác định trực tiếp trong KanjiVG (không partial).
- `mnemonic-association`: Nhãn hình ảnh học tập để ghi nhớ nét/bộ, không mặc định là nghĩa từ điển hay từ nguyên.
- `semantic-relationship`: Quan hệ gợi nghĩa khi và chỉ khi có nguồn Nhật kiểm định cho phép vai trò semantic-relationship.
- `phonetic-relationship`: Quan hệ biểu âm có nguồn (kanji-db-data / kanjium CC BY-SA 4.0) kèm trùng âm On hiện đại KANJIDIC2 và đúng 1 full KanjiVG occurrence.
- `historical-etymology`: Lịch sử cấu tạo chữ Hán cổ — ngoài phạm vi suy diễn nếu thiếu nguồn Nhật chuẩn.

## Danh sách 387 Kanji N3 theo thứ tự phụ thuộc

| # | Tầng | Batch | Chữ | Hán Việt | Nét | ĐK N3 trước | Liên kết N5–N4 | Dùng trong N3 | Biểu âm nguồn | Cờ Variant / Partial |
| ---: | ---: | --- | :---: | --- | ---: | --- | --- | ---: | --- | --- |
| 1 | 0 | `batch1` | 米 | Mễ | 6 | — | — | 9 | — | — |
| 2 | 0 | `batch1` | 欠 | Khiếm | 4 | — | — | 5 | — | — |
| 3 | 0 | `batch1` | 耳 | Nhĩ | 6 | — | — | 5 | — | — |
| 4 | 0 | `batch1` | 示 | Thị | 5 | — | — | 2 | — | — |
| 5 | 0 | `batch1` | 非 | Phi | 8 | — | — | 2 | — | — |
| 6 | 0 | `batch1` | 身 | Thân | 7 | — | — | 0 | — | — |
| 7 | 0 | `batch8` | 疑 | Nghi | 14 | — | 人、大、天 | 0 | — | 大 (glyph-07591:o5, variant), 天 (glyph-07591:o4, variant), 矢 (glyph-07591:o3, variant) |
| 8 | 0 | `needs-evidence` | 表 | Biểu | 8 | — | 二 | 0 | — | 亠 (glyph-08868:o6, partial), 衣 (glyph-08868:o5, partial) |
| 9 | 0 | `batch1` | 面 | Diện | 9 | — | — | 0 | — | — |
| 10 | 0 | `batch1` | 王 | Vương | 4 | — | — | 0 | — | — |
| 11 | 0 | `batch7` | 命 | Mệnh | 8 | — | 一、人、口 | 0 | — | — |
| 12 | 0 | `needs-evidence` | 師 | Sư | 10 | — | — | 0 | — | — |
| 13 | 0 | `batch2` | 放 | Phóng | 8 | — | 方 | 0 | 方 | 攵 (glyph-0653e:o4, variant) |
| 14 | 0 | `batch2` | 居 | Cư | 8 | — | 十、口、古 | 0 | 古 | — |
| 15 | 0 | `batch2` | 景 | Cảnh | 12 | — | 小、日、京、口 | 0 | 京 | — |
| 16 | 0 | `batch2` | 客 | Khách | 9 | — | 口 | 0 | 各 | — |
| 17 | 0 | `batch2` | 登 | Đăng | 12 | — | 口 | 0 | 豆 | — |
| 18 | 0 | `batch2` | 吸 | Hấp | 6 | — | 口 | 0 | 及 | 又 (glyph-05438:o4, variant) |
| 19 | 0 | `batch2` | 判 | Phán | 7 | — | 二、十、半 | 0 | 半 | 刂 (glyph-05224:o5, variant) |
| 20 | 0 | `batch2` | 冷 | Lãnh | 7 | — | 一、人 | 0 | 令 | — |
| 21 | 0 | `batch2` | 努 | Nỗ | 7 | — | 女、力 | 0 | 奴 | — |
| 22 | 0 | `batch2` | 性 | Tính | 8 | — | 生 | 0 | 生 | 忄 (glyph-06027:o1, variant) |
| 23 | 0 | `batch2` | 彼 | Bỉ | 8 | — | — | 0 | 皮 | 亻 (glyph-05f7c:o2, variant) |
| 24 | 0 | `batch2` | 招 | Chiêu | 8 | — | 口 | 0 | 召 | 扌 (glyph-062db:o1, variant) |
| 25 | 0 | `batch2` | 抱 | Bão | 8 | — | — | 0 | 包 | 扌 (glyph-062b1:o1, variant) |
| 26 | 0 | `batch2` | 泳 | Vịnh | 8 | — | 水 | 0 | 永 | 水 (glyph-06cf3:o4, variant), 氵 (glyph-06cf3:o1, variant) |
| 27 | 0 | `batch2` | 怖 | Phố | 8 | — | — | 0 | 布 | 忄 (glyph-06016:o1, variant) |
| 28 | 0 | `batch2` | 政 | Chánh | 9 | — | 止、正 | 0 | 正 | 攵 (glyph-0653f:o4, variant) |
| 29 | 0 | `batch2` | 指 | Chỉ | 9 | — | 日 | 0 | 旨 | 扌 (glyph-06307:o1, variant) |
| 30 | 0 | `batch2` | 係 | Hệ | 9 | — | — | 0 | 系 | 亻 (glyph-04fc2:o1, variant) |
| 31 | 0 | `batch2` | 洗 | Tẩy | 9 | — | 先 | 0 | 先 | 氵 (glyph-06d17:o1, variant) |
| 32 | 0 | `batch2` | 怒 | Nộ | 9 | — | 女、心 | 0 | 奴 | — |
| 33 | 0 | `batch2` | 祖 | Tổ | 9 | — | 一、月 | 0 | 且 | 礻 (glyph-07956:o1, variant) |
| 34 | 0 | `batch2` | 記 | Kí | 10 | — | 口、言 | 0 | 己 | — |
| 35 | 0 | `batch2` | 格 | Cách | 10 | — | 木、口 | 0 | 各 | — |
| 36 | 0 | `batch2` | 消 | Tiêu | 10 | — | 月 | 0 | 肖 | ⺌ (glyph-06d88:o3, variant), 月 (glyph-06d88:o4, variant), 氵 (glyph-06d88:o1, variant) |
| 37 | 0 | `batch2` | 捕 | Bộ | 10 | — | 用 | 0 | 甫 | 扌 (glyph-06355:o1, variant), 用 (glyph-06355:o3, variant) |
| 38 | 0 | `batch2` | 庭 | Đình | 10 | — | — | 0 | 廷 | — |
| 39 | 0 | `batch2` | 疲 | Bì | 10 | — | — | 0 | 皮 | — |
| 40 | 0 | `batch2` | 済 | Tế | 11 | — | 二、文 | 0 | 斉 | 斉 (glyph-06e08:o2, variant), 氵 (glyph-06e08:o1, variant) |
| 41 | 0 | `batch2` | 組 | Tổ | 11 | — | 一、月 | 0 | 且 | — |
| 42 | 0 | `batch2` | 側 | Trắc | 11 | — | 八、目 | 0 | 則 | 亻 (glyph-05074:o1, variant), 刂 (glyph-05074:o6, variant) |
| 43 | 0 | `batch2` | 情 | Tình | 11 | — | 月、青 | 0 | 青 | 忄 (glyph-060c5:o1, variant) |
| 44 | 0 | `batch2` | 訪 | Phỏng | 11 | — | 口、方、言 | 0 | 方 | — |
| 45 | 0 | `batch2` | 頂 | Đính | 11 | — | 一、八、目 | 0 | 丁 | — |
| 46 | 0 | `batch2` | 猫 | Miêu | 11 | — | 田 | 0 | 苗 | ⺨ (glyph-0732b:o1, variant), 艹 (glyph-0732b:o3, variant) |
| 47 | 0 | `batch2` | 渡 | Độ | 12 | — | 十、度 | 0 | 度 | 氵 (glyph-06e21:o1, variant) |
| 48 | 0 | `batch2` | 程 | Trình | 12 | — | 木、口 | 0 | 呈 | 王 (glyph-07a0b:o6, partial) |
| 49 | 0 | `batch2` | 絵 | Hội | 12 | — | 二、人、会 | 0 | 会 | — |
| 50 | 0 | `batch2` | 晴 | Tình | 12 | — | 日、月、青 | 0 | 青 | — |
| 51 | 0 | `batch2` | 働 | Động | 13 | — | 十、千、力、動、重 | 0 | 動 | 亻 (glyph-050cd:o1, variant) |
| 52 | 0 | `batch2` | 認 | Nhận | 14 | — | 口、心、言 | 0 | 忍 | — |
| 53 | 0 | `batch2` | 増 | Tăng | 14 | — | 土、日、田 | 0 | 曽 | 土 (glyph-05897:o1, variant) |
| 54 | 0 | `needs-evidence` | 様 | Dạng | 14 | — | 木 | 0 | 羊 | 氺 (glyph-069d8:o5, variant), 氺 (glyph-069d8:o5, partial) |
| 55 | 0 | `batch2` | 誤 | Ngộ | 14 | — | 八、口、言 | 0 | 呉 | — |
| 56 | 0 | `batch2` | 慣 | Quán | 14 | — | 八、目 | 0 | 貫 | 忄 (glyph-06163:o1, variant), 毋 (glyph-06163:o3, partial) |
| 57 | 0 | `batch2` | 頭 | Đầu | 16 | — | 八、口、目 | 0 | 豆 | — |
| 58 | 0 | `batch2` | 諦 | Đế | 16 | — | 口、言 | 0 | 帝 | — |
| 59 | 0 | `batch2` | 優 | Ưu | 17 | — | 日、百、心 | 0 | 憂 | 亻 (glyph-0512a:o1, variant) |
| 60 | 0 | `batch2` | 警 | Cảnh | 19 | — | 口、言 | 0 | 敬 | 攵 (glyph-08b66:o8, variant), 艹 (glyph-08b66:o3, variant) |
| 61 | 0 | `batch2` | 議 | Nghị | 20 | — | 口、言 | 0 | 義 | 羊 (glyph-08b70:o4, variant) |
| 62 | 0 | `batch1` | 夫 | Phu | 4 | — | 大 | 4 | — | — |
| 63 | 0 | `batch1` | 由 | Do | 5 | — | — | 3 | — | 日 (glyph-07531:o1, partial) |
| 64 | 0 | `batch1` | 共 | Cộng | 6 | — | 八 | 3 | — | — |
| 65 | 0 | `batch1` | 亡 | Vong | 3 | — | — | 3 | — | 匸 (glyph-04ea1:o2, variant) |
| 66 | 0 | `batch1` | 石 | Thạch | 5 | — | 口 | 2 | — | — |
| 67 | 0 | `batch1` | 束 | Thúc | 7 | — | 木、口 | 2 | — | — |
| 68 | 0 | `batch1` | 余 | Dư | 7 | — | 人、小 | 2 | — | — |
| 69 | 0 | `batch1` | 直 | Trực | 8 | — | 十、目 | 2 | — | — |
| 70 | 0 | `batch1` | 才 | Tài | 3 | — | — | 2 | — | 扌 (glyph-0624d:o1, variant) |
| 71 | 0 | `batch1` | 相 | Tương | 9 | — | 木、目 | 2 | — | — |
| 72 | 0 | `batch1` | 可 | Khả | 5 | — | 一、口 | 1 | — | — |
| 73 | 0 | `batch1` | 予 | Dự | 4 | — | — | 1 | — | — |
| 74 | 0 | `batch1` | 反 | Phản | 4 | — | — | 1 | — | — |
| 75 | 0 | `batch1` | 申 | Thân | 5 | — | — | 1 | — | 日 (glyph-07533:o1, partial) |
| 76 | 0 | `batch1` | 合 | Hợp | 6 | — | 一、人、口 | 1 | — | — |
| 77 | 0 | `batch1` | 幸 | Hạnh | 8 | — | 十、土 | 1 | — | — |
| 78 | 0 | `batch1` | 責 | Trách | 11 | — | 八、目 | 1 | — | — |
| 79 | 0 | `batch1` | 化 | Hóa | 4 | — | — | 1 | — | 亻 (glyph-05316:o1, variant) |
| 80 | 0 | `batch1` | 列 | Liệt | 6 | — | 一、夕 | 1 | — | 刂 (glyph-05217:o4, variant) |
| 81 | 0 | `batch7` | 求 | Cầu | 7 | — | — | 1 | — | 氺 (glyph-06c42:o1, variant) |
| 82 | 0 | `batch1` | 良 | Lương | 7 | — | — | 1 | — | — |
| 83 | 0 | `batch1` | 更 | Canh | 7 | — | 一、日 | 1 | — | — |
| 84 | 0 | `batch1` | 単 | Đơn | 9 | — | 一、十 | 1 | — | 日 (glyph-05358:o4, partial) |
| 85 | 0 | `batch1` | 争 | Tranh | 6 | — | — | 1 | — | ⺕ (glyph-04e89:o4, variant), 𠂊 (glyph-04e89:o1, variant) |
| 86 | 0 | `batch1` | 原 | Nguyên | 10 | — | 小、日、白 | 1 | — | — |
| 87 | 0 | `batch1` | 害 | Hại | 10 | — | 口 | 1 | — | — |
| 88 | 0 | `batch1` | 幾 | Kỉ | 12 | — | 一、人 | 1 | — | 一 (glyph-05e7e:o9, variant), 人 (glyph-05e7e:o7, variant), 戍 (glyph-05e7e:o3, variant) |
| 89 | 0 | `batch1` | 民 | Dân | 5 | — | 一 | 1 | — | 氏 (glyph-06c11:o1, variant) |
| 90 | 0 | `batch1` | 両 | Lạng | 6 | — | 一、山 | 1 | — | — |
| 91 | 0 | `batch1` | 到 | Đáo | 8 | — | 土 | 1 | — | 刂 (glyph-05230:o4, variant) |
| 92 | 0 | `needs-evidence` | 馬 | Mã | 10 | — | — | 0 | — | 灬 (glyph-099ac:o1, variant) |
| 93 | 0 | `batch1` | 未 | Vị | 5 | — | 木 | 0 | — | — |
| 94 | 0 | `batch4` | 曲 | Khúc | 6 | — | 日 | 0 | — | — |
| 95 | 0 | `batch7` | 支 | Chi | 4 | — | 十 | 0 | — | — |
| 96 | 0 | `batch6` | 加 | Gia | 5 | — | 力、口 | 0 | — | — |
| 97 | 0 | `batch6` | 具 | Cụ | 8 | — | 八、目 | 0 | — | — |
| 98 | 0 | `batch7` | 交 | Giao | 6 | — | 父 | 0 | — | — |
| 99 | 0 | `batch7` | 光 | Quang | 6 | — | 一 | 0 | — | ⺌ (glyph-05149:o1, variant) |
| 100 | 0 | `batch4` | 果 | Quả | 8 | — | 日、木、田 | 0 | — | — |
| 101 | 0 | `batch4` | 昔 | Tích | 8 | — | 十、日 | 0 | — | 丿 (glyph-06614:o4, variant), 廾 (glyph-06614:o2, variant) |
| 102 | 0 | `batch7` | 内 | Nội | 4 | — | 人 | 0 | — | — |
| 103 | 0 | `batch3` | 必 | Tất | 5 | — | 心 | 0 | — | 心 (glyph-05fc5:o1, variant) |
| 104 | 0 | `batch3` | 付 | Phó | 5 | — | — | 0 | — | 亻 (glyph-04ed8:o1, variant) |
| 105 | 0 | `batch7` | 成 | Thành | 6 | — | — | 0 | — | 𠂊 (glyph-06210:o1, variant) |
| 106 | 0 | `batch6` | 告 | Cáo | 7 | — | 口、牛 | 0 | — | 牛 (glyph-0544a:o1, variant) |
| 107 | 0 | `batch7` | 市 | Thị | 5 | — | — | 0 | — | — |
| 108 | 0 | `batch6` | 回 | Hồi | 6 | — | 口 | 0 | — | — |
| 109 | 0 | `batch7` | 因 | Nhân | 6 | — | 大 | 0 | — | — |
| 110 | 0 | `batch6` | 利 | Lợi | 7 | — | 木 | 0 | — | 刂 (glyph-05229:o4, variant) |
| 111 | 0 | `batch3` | 折 | Chiết | 7 | — | — | 0 | — | 扌 (glyph-06298:o1, variant) |
| 112 | 0 | `batch5` | 官 | Quan | 8 | — | 口 | 0 | — | — |
| 113 | 0 | `batch7` | 皆 | Giai | 9 | — | 日、白 | 0 | — | — |
| 114 | 0 | `batch7` | 能 | Năng | 10 | — | 月 | 0 | — | — |
| 115 | 0 | `batch7` | 太 | Thái | 4 | — | 大 | 0 | — | — |
| 116 | 0 | `batch1` | 平 | Bình | 5 | — | 一、十 | 0 | — | — |
| 117 | 0 | `batch1` | 末 | Mạt | 5 | — | 木 | 0 | — | — |
| 118 | 0 | `batch1` | 全 | Toàn | 6 | — | 人 | 0 | — | 王 (glyph-05168:o2, partial) |
| 119 | 0 | `batch7` | 式 | Thức | 6 | — | 工 | 0 | — | 工 (glyph-05f0f:o2, variant) |
| 120 | 0 | `batch5` | 完 | Hoàn | 7 | — | 二、元 | 0 | — | — |
| 121 | 0 | `batch6` | 君 | Quân | 7 | — | 口 | 0 | — | ⺕ (glyph-0541b:o2, variant) |
| 122 | 0 | `batch5` | 定 | Định | 8 | — | 人 | 0 | — | 疋 (glyph-05b9a:o3, variant) |
| 123 | 0 | `batch4` | 育 | Dục | 8 | — | 月 | 0 | — | — |
| 124 | 0 | `batch3` | 念 | Niệm | 8 | — | 一、人、今、心 | 0 | — | — |
| 125 | 0 | `batch4` | 若 | Nhược | 8 | — | 右、口 | 0 | — | 艹 (glyph-082e5:o1, variant) |
| 126 | 0 | `batch7` | 首 | Thủ | 9 | — | 目、自 | 0 | — | — |
| 127 | 0 | `batch5` | 容 | Dung | 10 | — | 口 | 0 | — | — |
| 128 | 0 | `batch7` | 差 | Sai | 10 | — | 工 | 0 | — | 羊 (glyph-05dee:o1, variant) |
| 129 | 0 | `batch8` | 路 | Lộ | 13 | — | 口、足 | 0 | — | — |
| 130 | 0 | `batch1` | 与 | Dữ | 3 | — | 一 | 0 | — | — |
| 131 | 0 | `batch7` | 処 | Xử | 5 | — | — | 0 | — | — |
| 132 | 0 | `batch3` | 任 | Nhậm | 6 | — | — | 0 | — | 亻 (glyph-04efb:o1, variant) |
| 133 | 0 | `batch5` | 守 | Thủ | 6 | — | — | 0 | — | — |
| 134 | 0 | `needs-evidence` | 声 | Thanh | 7 | — | — | 0 | — | 士 (glyph-058f0:o1, variant) |
| 135 | 0 | `batch5` | 戻 | Lệ | 7 | — | 大 | 0 | — | — |
| 136 | 0 | `batch6` | 制 | Chế | 8 | — | 牛 | 0 | — | 刂 (glyph-05236:o5, variant) |
| 137 | 0 | `batch7` | 受 | Thụ | 8 | — | — | 0 | — | ⺤ (glyph-053d7:o2, variant) |
| 138 | 0 | `batch7` | 参 | Tham | 8 | — | 大 | 0 | — | — |
| 139 | 0 | `batch4` | 易 | Dị | 8 | — | 日 | 0 | — | — |
| 140 | 0 | `batch7` | 妻 | Thê | 8 | — | 女 | 0 | — | ⺕ (glyph-059bb:o2, variant) |
| 141 | 0 | `batch7` | 要 | Yếu | 9 | — | 女 | 0 | — | 覀 (glyph-08981:o1, variant) |
| 142 | 0 | `batch4` | 乗 | Thừa | 9 | — | 十、千、木 | 0 | — | — |
| 143 | 0 | `needs-evidence` | 段 | Đoạn | 9 | — | — | 0 | — | — |
| 144 | 0 | `batch5` | 連 | Liên | 10 | — | 車 | 0 | — | — |
| 145 | 0 | `batch7` | 留 | Lưu | 10 | — | 田 | 0 | — | 卯 (glyph-07559:o1, variant) |
| 146 | 0 | `batch3` | 息 | Tức | 10 | — | 心、目、自 | 0 | — | — |
| 147 | 0 | `batch5` | 宿 | Túc | 11 | — | 日、白、百 | 0 | — | 亻 (glyph-05bbf:o4, variant) |
| 148 | 0 | `batch6` | 頃 | Khoảnh | 11 | — | 八、目 | 0 | — | 匕 (glyph-09803:o1, variant) |
| 149 | 0 | `batch4` | 然 | Nhiên | 12 | — | 大、月、犬 | 0 | — | 灬 (glyph-07136:o6, variant) |
| 150 | 0 | `batch8` | 喜 | Hỉ | 12 | — | 口 | 0 | — | 士 (glyph-0559c:o2, variant) |
| 151 | 0 | `batch3` | 感 | Cảm | 13 | — | 一、口、心 | 0 | — | 戍 (glyph-0611f:o2, variant) |
| 152 | 0 | `batch8` | 愛 | Ái | 13 | — | 心 | 0 | — | ⺤ (glyph-0611b:o1, variant) |
| 153 | 0 | `batch7` | 引 | Dẫn | 4 | — | — | 0 | — | — |
| 154 | 0 | `batch1` | 収 | Thu | 4 | — | — | 0 | — | — |
| 155 | 0 | `batch7` | 互 | Hỗ | 4 | — | 一、二 | 0 | — | — |
| 156 | 0 | `batch3` | 打 | Đả | 5 | — | 一 | 0 | — | 扌 (glyph-06253:o1, variant) |
| 157 | 0 | `batch3` | 他 | Tha | 5 | — | — | 0 | — | 乙 (glyph-04ed6:o3, variant), 亻 (glyph-04ed6:o1, variant) |
| 158 | 0 | `batch1` | 号 | Hiệu | 5 | — | 一、口 | 0 | — | — |
| 159 | 0 | `batch5` | 込 | None | 5 | — | 入 | 0 | — | — |
| 160 | 0 | `batch3` | 払 | Phất | 5 | — | — | 0 | — | 扌 (glyph-06255:o1, variant) |
| 161 | 0 | `batch7` | 犯 | Phạm | 5 | — | — | 0 | — | ⺨ (glyph-072af:o1, variant) |
| 162 | 0 | `batch7` | 礼 | Lễ | 5 | — | — | 0 | — | 乙 (glyph-0793c:o2, variant), 礻 (glyph-0793c:o1, variant) |
| 163 | 0 | `batch7` | 尻 | Khào | 5 | — | 九 | 0 | — | — |
| 164 | 0 | `batch7` | 当 | Đang | 6 | — | — | 0 | — | ⺌ (glyph-05f53:o1, variant), ⺕ (glyph-05f53:o2, variant) |
| 165 | 0 | `batch6` | 向 | Hướng | 6 | — | 口 | 0 | — | — |
| 166 | 0 | `batch1` | 在 | Tại | 6 | — | 土 | 0 | — | 亻 (glyph-05728:o2, variant) |
| 167 | 0 | `batch3` | 件 | Kiện | 6 | — | 牛 | 0 | — | 亻 (glyph-04ef6:o1, variant) |
| 168 | 0 | `batch5` | 宅 | Trạch | 6 | — | 一、七 | 0 | — | — |
| 169 | 0 | `batch3` | 伝 | Truyền | 6 | — | 二 | 0 | — | 亻 (glyph-04f1d:o1, variant) |
| 170 | 0 | `batch7` | 好 | Hảo | 6 | — | 女、子 | 0 | — | 女 (glyph-0597d:o1, variant) |
| 171 | 0 | `batch1` | 存 | Tồn | 6 | — | 子 | 0 | — | 亻 (glyph-05b58:o2, variant) |
| 172 | 0 | `batch7` | 危 | Nguy | 6 | — | — | 0 | — | 𠂊 (glyph-05371:o1, variant) |
| 173 | 0 | `batch1` | 老 | Lão | 6 | — | 土 | 0 | — | 耂 (glyph-08001:o1, partial) |
| 174 | 0 | `batch7` | 対 | Đối | 7 | — | 文 | 0 | — | — |
| 175 | 0 | `batch4` | 決 | Quyết | 7 | — | 人、大 | 0 | — | 氵 (glyph-06c7a:o1, variant) |
| 176 | 0 | `batch6` | 初 | Sơ | 7 | — | — | 0 | — | 衤 (glyph-0521d:o1, variant) |
| 177 | 0 | `batch3` | 投 | Đầu | 7 | — | — | 0 | — | 扌 (glyph-06295:o1, variant) |
| 178 | 0 | `batch3` | 位 | Vị | 7 | — | 立 | 0 | — | 亻 (glyph-04f4d:o1, variant) |
| 179 | 0 | `batch7` | 局 | Cục | 7 | — | 口 | 0 | — | — |
| 180 | 0 | `batch7` | 状 | Trạng | 7 | — | 大、犬 | 0 | — | ⺦ (glyph-072b6:o1, variant) |
| 181 | 0 | `batch5` | 役 | Dịch | 7 | — | — | 0 | — | 亻 (glyph-05f79:o2, variant) |
| 182 | 0 | `batch6` | 助 | Trợ | 7 | — | 一、月、力 | 0 | — | 且 (glyph-052a9:o1, variant), 月 (glyph-052a9:o2, variant) |
| 183 | 0 | `batch6` | 労 | Lao | 7 | — | 力 | 0 | — | — |
| 184 | 0 | `batch7` | 形 | Hình | 7 | — | 十 | 0 | — | 十 (glyph-05f62:o5, partial), 干 (glyph-05f62:o4, partial), 开 (glyph-05f62:o1, partial) |
| 185 | 0 | `batch6` | 否 | Phủ | 7 | — | 一、不、口 | 0 | — | — |
| 186 | 0 | `batch5` | 迎 | Nghênh | 7 | — | — | 0 | — | — |
| 187 | 0 | `batch3` | 抜 | Bạt | 7 | — | 友 | 0 | — | 扌 (glyph-0629c:o1, variant) |
| 188 | 0 | `batch4` | 困 | Khốn | 7 | — | 木 | 0 | — | — |
| 189 | 0 | `batch3` | 似 | Tự | 7 | — | 人、以 | 0 | — | 亻 (glyph-04f3c:o1, variant) |
| 190 | 0 | `batch5` | 実 | Thực | 8 | — | 一、三、人 | 0 | — | — |
| 191 | 0 | `batch4` | 法 | Pháp | 8 | — | 土、去 | 0 | — | 氵 (glyph-06cd5:o1, variant) |
| 192 | 0 | `batch7` | 的 | Đích | 8 | — | 日、白 | 0 | — | — |
| 193 | 0 | `batch4` | 治 | Trị | 8 | — | 口、台 | 0 | — | 氵 (glyph-06cbb:o1, variant) |
| 194 | 0 | `batch6` | 和 | Hòa | 8 | — | 木、口 | 0 | — | — |
| 195 | 0 | `batch5` | 所 | Sở | 8 | — | — | 0 | — | — |
| 196 | 0 | `batch6` | 呼 | Hô | 8 | — | 口 | 0 | — | — |
| 197 | 0 | `batch5` | 突 | Đột | 8 | — | 八、大 | 0 | — | — |
| 198 | 0 | `batch4` | 苦 | Khổ | 8 | — | 十、口、古 | 0 | — | 艹 (glyph-082e6:o1, variant) |
| 199 | 0 | `batch3` | 押 | Áp | 8 | — | — | 0 | — | 扌 (glyph-062bc:o1, variant), 日 (glyph-062bc:o3, partial) |
| 200 | 0 | `batch6` | 刻 | Khắc | 8 | — | 人 | 0 | — | 刂 (glyph-0523b:o4, variant) |
| 201 | 0 | `batch4` | 杯 | Bôi | 8 | — | 一、木、不 | 0 | — | — |
| 202 | 0 | `batch6` | 約 | Ước | 9 | — | — | 0 | — | — |
| 203 | 0 | `batch4` | 点 | Điểm | 9 | — | 口 | 0 | — | 灬 (glyph-070b9:o4, variant) |
| 204 | 0 | `batch4` | 活 | Hoạt | 9 | — | 千、口 | 0 | — | 氵 (glyph-06d3b:o1, variant) |
| 205 | 0 | `batch3` | 信 | Tín | 9 | — | 口、言 | 0 | — | 亻 (glyph-04fe1:o1, variant) |
| 206 | 0 | `batch4` | 昨 | Tạc | 9 | — | 日 | 0 | — | — |
| 207 | 0 | `batch7` | 変 | Biến | 9 | — | — | 0 | — | — |
| 208 | 0 | `batch5` | 限 | Hạn | 9 | — | — | 0 | — | ⻖ (glyph-09650:o1, variant) |
| 209 | 0 | `batch5` | 追 | Truy | 9 | — | — | 0 | — | — |
| 210 | 0 | `batch5` | 退 | Thoái | 9 | — | — | 0 | — | — |
| 211 | 0 | `batch6` | 負 | Phụ | 9 | — | 八、目 | 0 | — | 𠂊 (glyph-08ca0:o1, variant) |
| 212 | 0 | `batch7` | 美 | Mỹ | 9 | — | 大 | 0 | — | ⺷ (glyph-07f8e:o1, variant) |
| 213 | 0 | `batch6` | 科 | Khoa | 9 | — | 木 | 0 | — | — |
| 214 | 0 | `needs-evidence` | 飛 | Phi | 9 | — | 十 | 0 | — | 十 (glyph-098db:o2, partial), 廾 (glyph-098db:o3, partial) |
| 215 | 0 | `batch4` | 背 | Bối | 9 | — | 北、月 | 0 | — | 月 (glyph-080cc:o4, variant) |
| 216 | 0 | `batch5` | 逃 | Đào | 9 | — | — | 0 | — | — |
| 217 | 0 | `batch4` | 草 | Thảo | 9 | — | 十、日、早 | 0 | — | 艹 (glyph-08349:o1, variant) |
| 218 | 0 | `batch4` | 畑 | None | 9 | — | 火、田 | 0 | — | — |
| 219 | 0 | `batch3` | 拶 | Tạt | 9 | — | 夕 | 0 | — | 扌 (glyph-062f6:o1, variant) |
| 220 | 0 | `batch4` | 流 | Lưu | 10 | — | 川 | 0 | — | 川 (glyph-06d41:o6, variant), 氵 (glyph-06d41:o1, variant) |
| 221 | 0 | `batch7` | 配 | Phối | 10 | — | 一、西 | 0 | — | — |
| 222 | 0 | `batch5` | 席 | Tịch | 10 | — | 十 | 0 | — | — |
| 223 | 0 | `batch7` | 残 | Tàn | 10 | — | 一、三、夕 | 0 | — | 戋 (glyph-06b8b:o4, variant) |
| 224 | 0 | `batch3` | 候 | Hậu | 10 | — | 大、天 | 0 | — | 亻 (glyph-05019:o1, variant) |
| 225 | 0 | `batch7` | 殺 | Sát | 10 | — | 木 | 0 | — | — |
| 226 | 0 | `batch5` | 座 | Tọa | 10 | — | 人、土 | 0 | — | — |
| 227 | 0 | `batch5` | 降 | Giáng | 10 | — | — | 0 | — | ⻖ (glyph-0964d:o1, variant) |
| 228 | 0 | `batch4` | 浮 | Phù | 10 | — | 子 | 0 | — | ⺤ (glyph-06d6e:o3, variant), 孚 (glyph-06d6e:o2, variant), 氵 (glyph-06d6e:o1, variant) |
| 229 | 0 | `batch5` | 徒 | Đồ | 10 | — | 土、走 | 0 | — | 亻 (glyph-05f92:o2, variant) |
| 230 | 0 | `batch3` | 恐 | Khủng | 10 | — | 工、心 | 0 | — | — |
| 231 | 0 | `batch7` | 笑 | Tiếu | 10 | — | 大 | 0 | — | 竹 (glyph-07b11:o1, variant) |
| 232 | 0 | `batch4` | 酒 | Tửu | 10 | — | 一、西 | 0 | — | 氵 (glyph-09152:o1, variant) |
| 233 | 0 | `batch4` | 脇 | Hiếp | 10 | — | 月、力 | 0 | — | 月 (glyph-08107:o1, variant) |
| 234 | 0 | `batch3` | 挨 | Ai | 10 | — | 大、天 | 0 | — | 扌 (glyph-06328:o1, variant) |
| 235 | 0 | `batch5` | 部 | Bộ | 11 | — | 口、立 | 0 | — | ⻏ (glyph-090e8:o6, variant) |
| 236 | 0 | `batch6` | 経 | Kinh | 11 | — | 土 | 0 | — | — |
| 237 | 0 | `needs-evidence` | 現 | Hiện | 11 | — | 見、目 | 0 | — | 王 (glyph-073fe:o1, partial) |
| 238 | 0 | `batch5` | 都 | Đô | 11 | — | 土、日、者 | 0 | — | ⻏ (glyph-090fd:o5, variant), 耂 (glyph-090fd:o2, partial) |
| 239 | 0 | `batch5` | 進 | Tiến | 11 | — | — | 0 | — | 亻 (glyph-09032:o2, variant) |
| 240 | 0 | `batch7` | 産 | Sản | 11 | — | 生、立 | 0 | — | — |
| 241 | 0 | `batch5` | 得 | Đắc | 11 | — | 一、日 | 0 | — | 亻 (glyph-05f97:o2, variant) |
| 242 | 0 | `batch7` | 常 | Thường | 11 | — | 口 | 0 | — | ⺌ (glyph-05e38:o2, variant), 冂 (glyph-05e38:o4, variant), 尚 (glyph-05e38:o1, variant) |
| 243 | 0 | `batch3` | 術 | Thuật | 11 | — | 木、行 | 0 | — | 亻 (glyph-08853:o3, variant), 木 (glyph-08853:o5, variant) |
| 244 | 0 | `batch7` | 商 | Thương | 11 | — | 口 | 0 | — | 儿 (glyph-05546:o5, variant), 立 (glyph-05546:o1, partial) |
| 245 | 0 | `batch4` | 深 | Thâm | 11 | — | 木 | 0 | — | 氵 (glyph-06df1:o1, variant) |
| 246 | 0 | `batch6` | 敗 | Bại | 11 | — | 八、目 | 0 | — | 攵 (glyph-06557:o4, variant) |
| 247 | 0 | `batch7` | 婦 | Phụ | 11 | — | 女 | 0 | — | ⺕ (glyph-05a66:o3, variant), 女 (glyph-05a66:o1, variant) |
| 248 | 0 | `batch5` | 険 | Hiểm | 11 | — | 一、人、口 | 0 | — | ⻖ (glyph-0967a:o1, variant), 㑒 (glyph-0967a:o2, partial) |
| 249 | 0 | `batch7` | 船 | Thuyền | 11 | — | 八、口 | 0 | — | — |
| 250 | 0 | `batch3` | 許 | Hứa | 11 | — | 十、午、口、言 | 0 | — | — |
| 251 | 0 | `batch7` | 婚 | Hôn | 11 | — | 女、日 | 0 | — | 女 (glyph-05a5a:o1, variant) |
| 252 | 0 | `batch3` | 探 | Thám | 11 | — | 木 | 0 | — | 扌 (glyph-063a2:o1, variant) |
| 253 | 0 | `batch3` | 掛 | Quải | 11 | — | 土 | 0 | — | 扌 (glyph-0639b:o1, variant) |
| 254 | 0 | `batch3` | 雪 | Tuyết | 11 | — | 雨 | 0 | — | ⺕ (glyph-096ea:o2, variant), 雨 (glyph-096ea:o1, variant) |
| 255 | 0 | `batch5` | 窓 | Song | 11 | — | 八、心 | 0 | — | 八 (glyph-07a93:o4, variant), 穴 (glyph-07a93:o1, variant) |
| 256 | 0 | `batch6` | 貧 | Bần | 11 | — | 八、分、目 | 0 | — | — |
| 257 | 0 | `batch3` | 偶 | Ngẫu | 11 | — | 日、田 | 0 | — | 亻 (glyph-05076:o1, variant), 田 (glyph-05076:o4, variant) |
| 258 | 0 | `batch7` | 戚 | Thích | 11 | — | 一、上、小 | 0 | — | — |
| 259 | 0 | `batch4` | 期 | Kỳ | 12 | — | 八、十、月 | 0 | — | — |
| 260 | 0 | `batch4` | 勝 | Thắng | 12 | — | 二、人、月、力 | 0 | — | 劵 (glyph-052dd:o2, variant), 月 (glyph-052dd:o1, variant) |
| 261 | 0 | `batch5` | 過 | Quá | 12 | — | 口 | 0 | — | — |
| 262 | 0 | `batch6` | 費 | Phí | 12 | — | 八、目 | 0 | — | — |
| 263 | 0 | `batch3` | 備 | Bị | 12 | — | 用 | 0 | — | 亻 (glyph-05099:o1, variant), 艹 (glyph-05099:o3, variant) |
| 264 | 0 | `batch4` | 葉 | Diệp | 12 | — | 一、十、木、世 | 0 | — | 艹 (glyph-08449:o1, variant) |
| 265 | 0 | `batch4` | 落 | Lạc | 12 | — | 口 | 0 | — | 氵 (glyph-0843d:o3, variant), 艹 (glyph-0843d:o1, variant) |
| 266 | 0 | `batch5` | 達 | Đạt | 12 | — | 土 | 0 | — | — |
| 267 | 0 | `batch5` | 富 | Phú | 12 | — | 一、口、田 | 0 | — | — |
| 268 | 0 | `batch8` | 覚 | Giác | 12 | — | 見、目 | 0 | — | — |
| 269 | 0 | `needs-evidence` | 散 | Tán | 12 | — | 月 | 0 | — | 攵 (glyph-06563:o3, variant) |
| 270 | 0 | `batch6` | 絶 | Tuyệt | 12 | — | 色 | 0 | — | 𠂊 (glyph-07d76:o3, variant) |
| 271 | 0 | `batch8` | 等 | Đẳng | 12 | — | 土 | 0 | — | 竹 (glyph-07b49:o1, variant) |
| 272 | 0 | `batch6` | 勤 | Cần | 12 | — | 一、三、力 | 0 | — | 艹 (glyph-052e4:o2, variant), 菫 (glyph-052e4:o1, variant) |
| 273 | 0 | `batch5` | 遅 | Trì | 12 | — | — | 0 | — | — |
| 274 | 0 | `batch8` | 越 | Việt | 12 | — | 土、走 | 0 | — | 厂 (glyph-08d8a:o5, variant) |
| 275 | 0 | `batch8` | 痛 | Thống | 12 | — | 用 | 0 | — | — |
| 276 | 0 | `batch5` | 遊 | Du | 12 | — | 子、方 | 0 | — | — |
| 277 | 0 | `batch5` | 陽 | Dương | 12 | — | 一、日 | 0 | — | ⻖ (glyph-0967d:o1, variant) |
| 278 | 0 | `batch5` | 御 | Ngự | 12 | — | 十、午、止、正 | 0 | — | 亻 (glyph-05fa1:o2, variant) |
| 279 | 0 | `batch4` | 晩 | Vãn | 12 | — | 日 | 0 | — | 𠂊 (glyph-06669:o4, variant) |
| 280 | 0 | `batch5` | 寒 | Hàn | 12 | — | 一、三、八 | 0 | — | — |
| 281 | 0 | `batch3` | 偉 | Vĩ | 12 | — | 口 | 0 | — | 亻 (glyph-05049:o1, variant) |
| 282 | 0 | `needs-evidence` | 僅 | Cận | 12 | — | 一、三 | 0 | — | 亻 (glyph-050c5:o1, variant), 艹 (glyph-050c5:o4, variant) |
| 283 | 0 | `batch6` | 続 | Tục | 13 | — | 売 | 0 | — | — |
| 284 | 0 | `batch8` | 解 | Giải | 13 | — | 牛 | 0 | — | 𠂊 (glyph-089e3:o2, variant) |
| 285 | 0 | `batch8` | 歳 | Tuế | 13 | — | 一、小、止 | 0 | — | — |
| 286 | 0 | `batch5` | 違 | Vi | 13 | — | 口 | 0 | — | — |
| 287 | 0 | `batch8` | 福 | Phúc | 13 | — | 一、口、田 | 0 | — | 礻 (glyph-0798f:o1, variant) |
| 288 | 0 | `batch8` | 園 | Viên | 13 | — | 土、口 | 0 | — | 衣 (glyph-05712:o4, variant), 亠 (glyph-05712:o5, partial), 衣 (glyph-05712:o4, partial) |
| 289 | 0 | `batch8` | 辞 | Từ | 13 | — | 十、千、口、立 | 0 | — | — |
| 290 | 0 | `batch5` | 遠 | Viễn | 13 | — | 土、口 | 0 | — | 衣 (glyph-09060:o3, variant), 亠 (glyph-09060:o4, partial), 衣 (glyph-09060:o3, partial) |
| 291 | 0 | `batch8` | 夢 | Mộng | 13 | — | 夕 | 0 | — | 罒 (glyph-05922:o3, variant), 艹 (glyph-05922:o2, variant) |
| 292 | 0 | `batch5` | 寝 | Tẩm | 13 | — | — | 0 | — | ⺕ (glyph-05bdd:o6, variant), ⺦ (glyph-05bdd:o4, variant) |
| 293 | 0 | `batch4` | 暗 | Ám | 13 | — | 日、立、音 | 0 | — | — |
| 294 | 0 | `batch4` | 腹 | Phúc | 13 | — | 日、月 | 0 | — | 月 (glyph-08179:o1, variant) |
| 295 | 0 | `batch4` | 煙 | Yên | 13 | — | 土、火 | 0 | — | 覀 (glyph-07159:o3, variant) |
| 296 | 0 | `batch4` | 溺 | Nịch | 13 | — | — | 0 | — | 冫 (glyph-06eba:o5, variant), 冫 (glyph-06eba:o9, variant) |
| 297 | 0 | `batch5` | 関 | Quan | 14 | — | 大、天 | 0 | — | — |
| 298 | 0 | `batch4` | 構 | Cấu | 14 | — | 一、三、土、木 | 0 | — | 土 (glyph-069cb:o12, variant) |
| 299 | 0 | `batch3` | 説 | Thuyết | 14 | — | 八、兄、口、言 | 0 | — | 八 (glyph-08aac:o4, variant) |
| 300 | 0 | `batch6` | 種 | Chủng | 14 | — | 十、千、木、重 | 0 | — | — |
| 301 | 0 | `batch5` | 適 | Thích | 14 | — | 十、口、古 | 0 | — | — |
| 302 | 0 | `batch8` | 雑 | Tạp | 14 | — | 九、木 | 0 | — | 亻 (glyph-096d1:o6, variant), 木 (glyph-096d1:o4, variant) |
| 303 | 0 | `batch6` | 緒 | Tự | 14 | — | 土、日、者 | 0 | — | 耂 (glyph-07dd2:o3, partial) |
| 304 | 0 | `batch4` | 暮 | Mộ | 14 | — | 大、日 | 0 | — | 艹 (glyph-066ae:o2, variant) |
| 305 | 0 | `batch6` | 鳴 | Minh | 14 | — | 口 | 0 | — | 灬 (glyph-09cf4:o3, variant) |
| 306 | 0 | `batch8` | 髪 | Phát | 14 | — | 友、長 | 0 | — | 長 (glyph-09aea:o2, variant) |
| 307 | 0 | `batch3` | 調 | Điều | 15 | — | 口、言 | 0 | — | 冂 (glyph-08abf:o4, variant) |
| 308 | 0 | `batch4` | 権 | Quyền | 15 | — | 木 | 0 | — | 亻 (glyph-06a29:o5, variant) |
| 309 | 0 | `batch3` | 論 | Luận | 15 | — | 一、人、十、口、言 | 0 | — | 丿 (glyph-08ad6:o11, variant), 十 (glyph-08ad6:o10, variant), 廾 (glyph-08ad6:o9, variant) |
| 310 | 0 | `batch3` | 談 | Đàm | 15 | — | 火、口、言 | 0 | — | — |
| 311 | 0 | `needs-evidence` | 舞 | Vũ | 15 | — | 一、夕 | 0 | — | 舛 (glyph-0821e:o4, variant) |
| 312 | 0 | `batch4` | 熱 | Nhiệt | 15 | — | 九、土 | 0 | — | 灬 (glyph-071b1:o12, variant) |
| 313 | 0 | `batch4` | 膝 | Tất | 15 | — | 月、木 | 0 | — | 月 (glyph-0819d:o1, variant), 氺 (glyph-0819d:o4, variant) |
| 314 | 0 | `batch4` | 薬 | Dược | 16 | — | 日、木、白、楽 | 0 | — | 艹 (glyph-085ac:o1, variant) |
| 315 | 0 | `batch6` | 鍋 | Oa | 17 | — | 金、口 | 0 | — | — |
| 316 | 0 | `batch8` | 観 | Quan | 18 | — | 見、目 | 0 | — | 亻 (glyph-089b3:o4, variant) |
| 317 | 0 | `batch6` | 顔 | Nhan | 18 | — | 目、立 | 0 | — | — |
| 318 | 0 | `batch3` | 識 | Thức | 19 | — | 日、口、立、言、音 | 0 | — | — |
| 319 | 0 | `batch8` | 籠 | Lung | 22 | — | 月、立 | 0 | — | 竹 (glyph-07c60:o1, variant) |
| 320 | 1 | `batch8` | 務 | Vụ | 11 | 予 | 力 | 0 | 矛 | 攵 (glyph-052d9:o8, variant) |
| 321 | 1 | `batch3` | 忙 | Mang | 6 | 亡 | — | 0 | 亡 | 匸 (glyph-05fd9:o4, variant), 忄 (glyph-05fd9:o1, variant) |
| 322 | 1 | `batch3` | 忘 | Vong | 7 | 亡 | 心 | 0 | 亡 | 匸 (glyph-05fd8:o3, variant) |
| 323 | 1 | `batch3` | 供 | Cung | 8 | 共 | 八 | 0 | 共 | 亻 (glyph-04f9b:o1, variant) |
| 324 | 1 | `batch8` | 神 | Thần | 9 | 申 | — | 0 | 申 | 礻 (glyph-0795e:o1, variant), 日 (glyph-0795e:o3, partial) |
| 325 | 1 | `batch6` | 財 | Tài | 10 | 才 | 八、目 | 0 | 才 | 扌 (glyph-08ca1:o5, variant) |
| 326 | 1 | `batch5` | 速 | Tốc | 10 | 束 | 木、口 | 0 | 束 | — |
| 327 | 1 | `batch3` | 倒 | Đảo | 10 | 到 | 土 | 0 | 到 | 亻 (glyph-05012:o1, variant), 刂 (glyph-05012:o6, variant) |
| 328 | 1 | `batch6` | 眠 | Miên | 10 | 民 | 目 | 0 | 民 | 氏 (glyph-07720:o3, variant) |
| 329 | 1 | `needs-evidence` | 球 | Cầu | 11 | 求 | — | 0 | 求 | 氺 (glyph-07403:o3, variant), 王 (glyph-07403:o1, partial) |
| 330 | 1 | `needs-evidence` | 望 | Vọng | 11 | 亡 | 月 | 0 | 亡 | 匸 (glyph-0671b:o4, variant), 王 (glyph-0671b:o7, partial) |
| 331 | 1 | `batch5` | 寄 | Kí | 11 | 可 | 一、大、口 | 0 | 奇 | 大 (glyph-05bc4:o4, variant) |
| 332 | 1 | `batch3` | 悲 | Bi | 12 | 非 | 心 | 0 | 非 | — |
| 333 | 1 | `batch3` | 想 | Tưởng | 13 | 相 | 木、心、目 | 0 | 相 | — |
| 334 | 1 | `batch6` | 靴 | Ngoa | 13 | 化 | 十 | 0 | 化 | 亻 (glyph-09774:o6, variant) |
| 335 | 1 | `batch5` | 際 | Tế | 14 | 示 | 月 | 0 | 祭 | ⻖ (glyph-0969b:o1, variant) |
| 336 | 1 | `batch8` | 精 | Tinh | 14 | 米 | 月、青 | 0 | 青 | 米 (glyph-07cbe:o1, variant) |
| 337 | 1 | `batch8` | 静 | Tĩnh | 14 | 争 | 月、青 | 0 | 青 | ⺕ (glyph-09759:o7, variant), 𠂊 (glyph-09759:o5, variant) |
| 338 | 1 | `batch4` | 横 | Hoành | 15 | 由 | 八、木 | 0 | 黄 | — |
| 339 | 1 | `batch8` | 箱 | Tương | 15 | 相 | 木、目 | 0 | 相 | 竹 (glyph-07bb1:o1, variant) |
| 340 | 1 | `batch4` | 機 | Cơ | 16 | 幾 | 一、人、木 | 0 | 幾 | 一 (glyph-06a5f:o11, variant), 人 (glyph-06a5f:o9, variant), 戍 (glyph-06a5f:o5, variant) |
| 341 | 1 | `batch6` | 積 | Tích | 16 | 責 | 八、木、目 | 0 | 責 | — |
| 342 | 1 | `batch7` | 次 | Thứ | 6 | 欠 | — | 2 | — | — |
| 343 | 1 | `batch6` | 取 | Thủ | 8 | 耳 | — | 1 | — | — |
| 344 | 1 | `batch5` | 迷 | Mê | 9 | 米 | — | 1 | — | 米 (glyph-08ff7:o1, variant) |
| 345 | 1 | `batch8` | 失 | Thất | 5 | 夫 | 大 | 0 | — | — |
| 346 | 1 | `batch8` | 番 | Phiên | 12 | 米 | 田 | 0 | — | — |
| 347 | 1 | `batch8` | 規 | Quy | 11 | 夫 | 大、見、目 | 0 | — | — |
| 348 | 1 | `batch8` | 歯 | Xỉ | 12 | 米 | 止 | 0 | — | 米 (glyph-06b6f:o4, variant) |
| 349 | 1 | `batch8` | 察 | Sát | 14 | 示 | 月 | 0 | — | 月 (glyph-05bdf:o5, variant) |
| 350 | 1 | `batch6` | 頼 | Lại | 16 | 束 | 八、木、口、目 | 0 | — | — |
| 351 | 1 | `batch5` | 返 | Phản | 7 | 反 | — | 0 | — | — |
| 352 | 1 | `batch6` | 吹 | Xuy | 7 | 欠 | 口 | 0 | — | — |
| 353 | 1 | `batch3` | 例 | Lệ | 8 | 列 | 一、夕 | 0 | — | 亻 (glyph-04f8b:o1, variant), 刂 (glyph-04f8b:o6, variant) |
| 354 | 1 | `batch3` | 便 | Tiện | 9 | 更 | 日 | 0 | — | 亻 (glyph-04fbf:o1, variant) |
| 355 | 1 | `batch3` | 値 | Trị | 10 | 直 | 十、目 | 0 | — | 亻 (glyph-05024:o1, variant) |
| 356 | 1 | `batch8` | 破 | Phá | 10 | 石 | 口 | 0 | — | — |
| 357 | 1 | `batch8` | 除 | Trừ | 10 | 余 | 人、小 | 0 | — | ⻖ (glyph-09664:o1, variant) |
| 358 | 1 | `batch8` | 途 | Đồ | 10 | 余 | 人、小 | 0 | — | — |
| 359 | 1 | `batch8` | 娘 | Nương | 10 | 良 | 女 | 0 | — | 女 (glyph-05a18:o1, variant) |
| 360 | 1 | `batch3` | 恥 | Sỉ | 10 | 耳 | 心 | 0 | — | — |
| 361 | 1 | `batch6` | 袖 | Tụ | 10 | 由 | — | 0 | — | 衤 (glyph-08896:o1, variant), 日 (glyph-08896:o3, partial) |
| 362 | 1 | `batch8` | 断 | Đoạn | 11 | 米 | — | 0 | — | 米 (glyph-065ad:o2, variant) |
| 363 | 1 | `batch8` | 欲 | Dục | 11 | 欠 | 口 | 0 | — | — |
| 364 | 1 | `batch8` | 閉 | Bế | 11 | 才 | — | 0 | — | 扌 (glyph-09589:o5, variant) |
| 365 | 1 | `batch8` | 報 | Báo | 12 | 幸 | 十、土 | 0 | — | — |
| 366 | 1 | `batch6` | 割 | Cát | 12 | 害 | 口 | 0 | — | 刂 (glyph-05272:o7, variant) |
| 367 | 1 | `batch4` | 港 | Cảng | 12 | 共 | 八 | 0 | — | 氵 (glyph-06e2f:o1, variant) |
| 368 | 1 | `batch4` | 満 | Mãn | 12 | 両 | 十、山 | 0 | — | 氵 (glyph-06e80:o1, variant) |
| 369 | 1 | `batch6` | 給 | Cấp | 12 | 合 | 一、人、口 | 0 | — | — |
| 370 | 1 | `batch8` | 粧 | Trang | 12 | 米 | 土 | 0 | — | 米 (glyph-07ca7:o1, variant) |
| 371 | 1 | `batch8` | 戦 | Chiến | 13 | 単 | 一 | 0 | — | 日 (glyph-06226:o4, partial) |
| 372 | 1 | `batch8` | 数 | Số | 13 | 米 | 女 | 0 | — | 攵 (glyph-06570:o4, variant), 米 (glyph-06570:o2, variant) |
| 373 | 1 | `batch8` | 置 | Trí | 13 | 直 | 十、目 | 0 | — | 罒 (glyph-07f6e:o1, variant) |
| 374 | 1 | `batch8` | 罪 | Tội | 13 | 非 | — | 0 | — | 罒 (glyph-07f6a:o1, variant) |
| 375 | 1 | `batch4` | 演 | Diễn | 14 | 由 | 八 | 0 | — | 八 (glyph-06f14:o10, variant), 氵 (glyph-06f14:o1, variant), 日 (glyph-06f14:o7, partial) |
| 376 | 1 | `batch6` | 餌 | Nhị | 14 | 耳 | — | 0 | — | — |
| 377 | 1 | `batch8` | 選 | Tuyển | 15 | 共 | 八 | 0 | — | — |
| 378 | 1 | `batch8` | 確 | Xác | 15 | 石 | 口 | 0 | — | 亻 (glyph-078ba:o7, variant), 寉 (glyph-078ba:o3, variant), 宀 (glyph-078ba:o4, partial) |
| 379 | 1 | `batch6` | 賛 | Tán | 15 | 夫 | 八、大、目 | 0 | — | 大 (glyph-08cdb:o3, variant), 夫 (glyph-08cdb:o2, variant) |
| 380 | 1 | `batch6` | 職 | Chức | 18 | 耳 | 日、立、音 | 0 | — | — |
| 381 | 1 | `batch8` | 難 | Nan | 18 | 夫 | 大、口 | 0 | — | 亻 (glyph-096e3:o7, variant), 艹 (glyph-096e3:o2, variant) |
| 382 | 1 | `batch6` | 類 | Loại | 18 | 米 | 八、大、目 | 0 | — | 大 (glyph-0985e:o3, variant), 米 (glyph-0985e:o2, variant) |
| 383 | 1 | `batch6` | 願 | Nguyện | 19 | 原 | 八、小、日、白、目 | 0 | — | — |
| 384 | 2 | `batch8` | 最 | Tối | 12 | 取、耳 | 日 | 0 | 取 | — |
| 385 | 2 | `batch8` | 資 | Tư | 13 | 欠、次 | 八、目 | 0 | 次 | — |
| 386 | 2 | `batch8` | 盗 | Đạo | 11 | 欠、次 | — | 0 | — | — |
| 387 | 2 | `batch8` | 謎 | Mê | 16 | 米、迷 | 口、言 | 0 | — | 米 (glyph-08b0e:o4, variant) |
