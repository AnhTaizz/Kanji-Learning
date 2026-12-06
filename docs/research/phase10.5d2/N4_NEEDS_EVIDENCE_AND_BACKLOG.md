# Khoảng trống chứng cứ N4 (`needs-evidence`) & Backlog N5 — Phase 10.5D.2

- **Tổng N4 giữ tại `needs-evidence`:** `3/169` chữ (đã giải quyết `痩`, `験` vào Batch 5; giữ `飲`, `飯`, `鳥` vì thiếu căn cứ full component theo schema).
- **Backlog N5 (`無`):** Giữ nguyên trạng thái `needs-evidence`, không làm chậm tiến độ N4.

## 3 chữ N4 giữ trạng thái `needs-evidence`

| Chữ | Node ID | Số nét | Định vị KanjiVG | Phân tích khoảng trống cấu trúc / nguồn | Ghi chú biểu âm nguồn |
| :---: | --- | ---: | --- | --- | --- |
| 飲 | `kanji-98F2` | 12 | `data/upstream/kanjivg.zip#kanji/098f2.svg (kvg:098f2-g1 kvg:element="飠" kvg:original="食" kvg:partial="true")` | KanjiVG đánh dấu bộ thực 飠 bên trái (kvg:098f2-g1, 8/12 nét = 67%, kvg:partial="true") nên không đủ full component; chỉ có 欠 (o2, 4s) ở phải là full occurrence và tổng 12 nét (>6) không đạt simple-glyph. | — |
| 飯 | `kanji-98EF` | 12 | `data/upstream/kanjivg.zip#kanji/098ef.svg (kvg:098ef-g1 kvg:element="飠" kvg:original="食" kvg:partial="true")` | Tương tự 飲, bộ thực 飠 bên trái (kvg:098ef-g1, 8/12 nét = 67%) mang cờ kvg:partial="true" (khác với 館 có kvg:09928-g1 không partial). Không giả lập full component; giữ needs-evidence dù 反 (o2) có nguồn biểu âm. | kanji-db-data + kanjium ghi nhận 反 (ハン) với literal On overlap = [ハン]. |
| 鳥 | `kanji-9CE5` | 11 | `data/upstream/kanjivg.zip#kanji/09ce5.svg (7 root strokes unlabeled + kvg:09ce5-g1 灬 var=true)` | 7 nét thân chim phía trên (s1..s7 trong kvg:09ce5) không có node thành phần KanjiVG; chỉ có 灬 (kvg:09ce5-g1, 4s, var=True, nghĩa "Lửa, bộ lửa") ở dưới. Tổng 11 nét (>6) không đạt simple-glyph lẫn no-useful-decomposition. | — |

## Backlog N5 (`無`)

- **無 (`kanji-7121`):** `data/upstream/kanjivg.zip#kanji/07121.svg (kvg:07121-g1 unnamed 8s + kvg:07121-g4 灬 4s var=true)` — Giữ nguyên trong backlog N5: cụm trên kvg:07121-g1 (8/12 nét) không mang nhãn thành phần (chỉ tách rời nét phụ 丿 o2, 一 o3) còn 灬 ở dưới mang nghĩa Lửa. Tổng 12 nét (>6) không đạt simple-glyph lẫn no-useful-decomposition; không làm chậm N4.
