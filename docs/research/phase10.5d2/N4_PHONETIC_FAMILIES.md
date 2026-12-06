# Báo cáo họ biểu âm có nguồn (N4) — Phase 10.5D.2

- **Tổng trích xuất thô N4 (`kanji-db-data` + `kanjium`):** `54` mục.
- **Đủ điều kiện `phonetic-relationship`:** `34` claim trên **`21` chữ N4** (`仕, 借, 凄, 味, 問, 姉, 持, 教, 洋, 理, 町, 界, 病, 究, 紙, 花, 貸, 起, 週, 飯, 館`).
- **Bị loại do không thỏa điều kiện nguồn + KanjiVG + On overlap:** `20` mục.

## Chuẩn 5 phân biệt quan hệ

- `physical-component`: Thành phần vật lý có nodeId & strokeIds xác định trực tiếp trong KanjiVG (không partial).
- `mnemonic-association`: Nhãn hình ảnh học tập để ghi nhớ nét/bộ, không mặc định là nghĩa từ điển hay từ nguyên.
- `semantic-relationship`: Quan hệ gợi nghĩa khi và chỉ khi có nguồn Nhật kiểm định cho phép vai trò semantic-relationship.
- `phonetic-relationship`: Quan hệ biểu âm có nguồn (kanji-db-data / kanjium CC BY-SA 4.0) kèm trùng âm On hiện đại KANJIDIC2 và 1 full KanjiVG occurrence.
- `historical-etymology`: Lịch sử cấu tạo chữ Hán cổ — ngoài phạm vi suy diễn nếu thiếu nguồn Nhật chuẩn.

## Liên kết họ biểu âm N5–N4 nổi bật (giữ nguyên snapshot 85 primary đã xuất bản)

- `寺 (ジ)`: **時** (`N5`, đã xuất bản ở `10.5d1-n5-batch1-approved`) ↔ **持** (`N4` Batch 2 candidate mới).
- `門 (モン)`: **聞** (`N5`, đã xuất bản ở `10.5b-approved-1`) ↔ **問** (`N4`, đã xuất bản ở `10.5b-approved-1`).
- `九 (キュウ・ク)`: **九** (`N5`, đã xuất bản ở `10.5d1-n5-batch2-approved`) ↔ **究** (`N4` Batch 2 candidate mới).
- `代 (タイ)`: **代** (`N4` Batch 1 candidate mới) ↔ **貸** (`N4` Batch 2 candidate mới).
- Lưu ý: không tự cập nhật snapshot của 85 primary đã xuất bản để thêm quan hệ mới và không suy diễn âm On chỉ từ thành phần tương tự.

## Các họ biểu âm hợp lệ trong N4 (kết nối N5 đã xuất bản nếu có)

| Thành phần biểu âm | Cấp thành phần | Âm On thành phần | Chữ N4 (On trùng · nguồn) | Liên kết N5 liên quan |
| :---: | :---: | --- | --- | --- |
| 丁 | N1 | チョウ、テイ、チン、トウ、チ | 町 (チョウ · kanji-db-data, kanjium) | — |
| 丙 | N1 | ヘイ | 病 (ヘイ · kanji-db-data, kanjium) | — |
| 九 | N5 | キュウ、ク | 究 (キュウ・ク · kanji-db-data, kanjium) | — |
| 介 | N2 | カイ | 界 (カイ · kanji-db-data, kanjium) | — |
| 代 | N4 | ダイ、タイ | 貸 (タイ · kanji-db-data, kanjium) | — |
| 化 | N3 | カ、ケ | 花 (カ・ケ · kanji-db-data, kanjium) | — |
| 反 | N3 | ハン、ホン、タン、ホ | 飯 (ハン · kanji-db-data, kanjium) | — |
| 周 | N2 | シュウ | 週 (シュウ · kanjium) | — |
| 士 | N1 | シ | 仕 (シ · kanjium) | — |
| 妻 | N3 | サイ | 凄 (サイ · kanji-db-data, kanjium) | — |
| 孝 | N2 | コウ、キョウ | 教 (キョウ · kanji-db-data) | — |
| 官 | N3 | カン | 館 (カン · kanji-db-data, kanjium) | — |
| 寺 | N2 | ジ | 持 (ジ · kanji-db-data, kanjium) | 時 (ジ, N5) |
| 己 | N1 | コ、キ | 起 (キ · kanji-db-data, kanjium) | — |
| 市 | N3 | シ | 姉 (シ · kanjium) | — |
| 昔 | N3 | セキ、シャク | 借 (シャク · kanji-db-data, kanjium) | — |
| 未 | N3 | ミ、ビ | 味 (ミ · kanjium) | — |
| 氏 | N1 | シ | 紙 (シ · kanji-db-data, kanjium) | — |
| 羊 | N1 | ヨウ | 洋 (ヨウ · kanjium) | — |
| 里 | N1 | リ | 理 (リ · kanji-db-data) | — |
| 門 | N2 | モン | 問 (モン · kanjium) | 聞 (モン, N5) |

## Các mục nguồn thô không đủ điều kiện (không tự suy diễn biểu âm)

| Chữ | Thành phần nguồn | Nguồn (Locator) | On mục tiêu | On thành phần | Trùng On | Full Occ | Lý do loại |
| :---: | :---: | --- | --- | --- | --- | :---: | --- |
| 作 | 乍 | kanji-db-data (`data/phonetic-series.tsv#line=154`) | サク、サ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 歌 | 哥 | kanji-db-data (`data/phonetic-series.tsv#line=1519`) | カ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 映 | 央 | kanjium (`data/source_files/kanjidict.txt#line=133`) | エイ | オウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 英 | 央 | kanjium (`data/source_files/kanjidict.txt#line=143`) | エイ | オウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 歌 | 可 | kanjium (`data/source_files/kanjidict.txt#line=234`) | カ | カ、コク | カ | Không | Có 2 vị trí lặp (không phải 1 occurrence đơn) |
| 海 | 毎 | kanjium (`data/source_files/kanjidict.txt#line=286`) | カイ | マイ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 験 | 㑒 | kanjium (`data/source_files/kanjidict.txt#line=771`) | ケン、ゲン | — | — | Không | Thiếu full occurrence đơn |
| 作 | 乍 | kanjium (`data/source_files/kanjidict.txt#line=1018`) | サク、サ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 使 | 史 | kanjium (`data/source_files/kanjidict.txt#line=1074`) | シ | シ | シ | Không | Thiếu full occurrence đơn |
| 新 | 亲 | kanjium (`data/source_files/kanjidict.txt#line=1433`) | シン | — | — | Không | Thiếu full occurrence đơn |
| 親 | 亲 | kanjium (`data/source_files/kanjidict.txt#line=1448`) | シン | — | — | Không | Thiếu full occurrence đơn |
| 痩 | 叟 | kanjium (`data/source_files/kanjidict.txt#line=1671`) | ソウ、チュウ、シュウ、シュ | — | — | Không | Thiếu full occurrence đơn |
| 地 | 也 | kanjium (`data/source_files/kanjidict.txt#line=1833`) | チ、ジ | ヤ、エ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 注 | 主 | kanjium (`data/source_files/kanjidict.txt#line=1863`) | チュウ | シュ、ス、シュウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 通 | 甬 | kanjium (`data/source_files/kanjidict.txt#line=1924`) | ツウ、ツ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 店 | 占 | kanjium (`data/source_files/kanjidict.txt#line=1999`) | テン | セン | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 勉 | 免 | kanjium (`data/source_files/kanjidict.txt#line=2501`) | ベン | メン | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 坊 | 方 | kanjium (`data/source_files/kanjidict.txt#line=2561`) | ボウ、ボッ | ホウ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 妹 | 未 | kanjium (`data/source_files/kanjidict.txt#line=2607`) | マイ | ミ、ビ | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
| 曜 | 翟 | kanjium (`data/source_files/kanjidict.txt#line=2769`) | ヨウ | — | — | Có | Không trùng âm On KANJIDIC2 hiện đại |
