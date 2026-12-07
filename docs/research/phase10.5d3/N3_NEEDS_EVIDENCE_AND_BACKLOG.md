# Khoảng trống chứng cứ N3 (`needs-evidence`) & Backlog N5–N4 (`無・飲・飯・鳥`) — Phase 10.5D.3

- **Tổng N3 giữ tại `needs-evidence`:** `13/387` chữ (giữ trạng thái trung thực vì thiếu thành phần đầy đủ hoặc cụm nét chính chưa gán nhãn trong KanjiVG; không nới lỏng `primary_eligible`).
- **Backlog N5–N4 (`無・飲・飯・鳥`):** Giữ nguyên trạng thái `needs-evidence` ở N5/N4; chỉ bổ sung chứng cứ đối chiếu phát hiện được trong tập N3 mà không tự động mở khóa hay nới chuẩn.

## 1. 13 chữ N3 giữ trạng thái `needs-evidence`

| Chữ | Node ID | Số nét | Định vị KanjiVG | Phân tích khoảng trống cấu trúc / nguồn | Ghi chú biểu âm nguồn |
| :---: | --- | ---: | --- | --- | --- |
| 声 | `kanji-58F0` | 7 | `data/upstream/kanjivg.zip#kanji/058f0.svg` | Khối thân dưới `尸`-tương đương (4/7 nét: `s4..s7`) chưa được gán thành phần trong KanjiVG, chỉ còn `士` phủ `3/7` nét (42.9%). | — |
| 表 | `kanji-8868` | 8 | `data/upstream/kanjivg.zip#kanji/08868.svg` | Các thành phần cấp độ lớn đều bị tách từng phần trong KanjiVG (`衣` 5/8 nét và `亠` 1/8 nét đều `kvg:partial="true"`), chỉ còn `二 + 丨` phủ `3/8` nét (37.5%), chưa đủ bằng chứng non-partial để gán thành phần. | — |
| 段 | `kanji-6BB5` | 9 | `data/upstream/kanjivg.zip#kanji/06bb5.svg` | Khối bậc thang bên trái (5/9 nét: `s1..s5`) là cụm nét chưa gán nhãn trong KanjiVG, chỉ còn `殳` phủ `4/9` nét (44.4%). | — |
| 飛 | `kanji-98DB` | 9 | `data/upstream/kanjivg.zip#kanji/098db.svg` | Hai thành phần `十` và `廾` vừa mang cờ `kvg:partial="true"`, vừa để trống 5 nét cánh chim uốn cong (chỉ còn `升` 4/9 nét, 44.4%). | — |
| 馬 | `kanji-99AC` | 10 | `data/upstream/kanjivg.zip#kanji/099ac.svg` | Thân ngựa 6 nét phía trên (`s1..s6`) chưa được gán thành phần trong KanjiVG, chỉ còn `灬` phủ `4/10` nét (40.0%). | — |
| 師 | `kanji-5E2B` | 10 | `data/upstream/kanjivg.zip#kanji/05e2b.svg` | Khối 5 nét bên trái cùng thanh trên bên phải (`s3..s7`) là mảnh chưa gán nhãn đầy đủ, chỉ phủ `5/10` nét (50.0%). | 市 (シ, kanjium, elig=False) |
| 現 | `kanji-73FE` | 11 | `data/upstream/kanjivg.zip#kanji/073fe.svg` | Thành phần bên trái `王` (4/11 nét) mang cờ `kvg:partial="true"` trong KanjiVG (`s4` nét hất nghiêng), nên không thể dùng làm anchor đầy đủ cho 11 nét. | — |
| 球 | `kanji-7403` | 11 | `data/upstream/kanjivg.zip#kanji/07403.svg` | Thành phần bên trái `王` (4/11 nét) mang cờ `kvg:partial="true"` trong KanjiVG; phần còn lại `求` mới chỉ phủ `7/11` nét. | 求 (キュウ, kanji-db-data, elig=True); 求 (キュウ, kanjium, elig=True) |
| 望 | `kanji-671B` | 11 | `data/upstream/kanjivg.zip#kanji/0671b.svg` | Thành phần đáy `王` (4/11 nét) mang cờ `kvg:partial="true"` trong KanjiVG, chỉ còn `亡 + 月` phủ `7/11` nét. | 亡 (ボウ/モウ, kanjium, elig=True) |
| 僅 | `kanji-50C5` | 12 | `data/upstream/kanjivg.zip#kanji/050c5.svg` | Khối 5 nét phần giữa bên phải (`s6..s10`) là mảnh chưa gán nhãn hoàn chỉnh (8/13 nét = 61.5%). | 𦰌 (, kanjium, elig=False) |
| 散 | `kanji-6563` | 12 | `data/upstream/kanjivg.zip#kanji/06563.svg` | Khối 4 nét góc trên trái (`s1..s4`) chưa được gán thành phần hoàn chỉnh trong KanjiVG, mới phủ `8/12` nét (`月 + 攵`). | — |
| 様 | `kanji-69D8` | 14 | `data/upstream/kanjivg.zip#kanji/069d8.svg` | Thành phần góc dưới phải `氺` (4/14 nét) mang cờ `kvg:partial="true"` trong KanjiVG; `木 + 羊` chỉ phủ `10/14` nét. | 羊 (ヨウ, kanjium, elig=True) |
| 舞 | `kanji-821E` | 15 | `data/upstream/kanjivg.zip#kanji/0821e.svg` | Khối 6 nét phía trên (`s2,s4..s8`) chính là cụm chưa gán nhãn đồng dạng phần trên của backlog `無`, chỉ còn `舛` phủ `9/15` nét. | — |

## 2. Kết quả nghiên cứu bổ sung cho Backlog N5–N4 từ tập N3 (không nới lỏng kiểm định)

| Chữ (Cấp) | Node ID | Khoảng trống hiện tại | Bằng chứng đối chiếu mới ghi nhận trong N3 | Kết luận xử lý |
| :---: | --- | --- | --- | --- |
| **無** (N5) | `kanji-7121` | `kvg:07121-g1` (8/12 nét) không mang nhãn thành phần; bên dưới có `灬` (`var=True`, 4s). | Chữ N3 **舞** (`kanji-821E`, 15s) dùng đúng cụm 6 nét trên không nhãn tương tự (`kvg:0821e-g1`); còn **馬・点・然・熱** dùng `灬` full không partial. | Giữ cả `無` và `舞` tại `needs-evidence`; có thể mở khóa sau nếu owner bổ sung chứng cứ SVG/cấp phép `simple-glyph` không ép buộc. |
| **飲** (N4) | `kanji-98F2` | `飠` bên trái (`kvg:098f2-g1`, 8/12 nét) mang cờ `kvg:partial="true"`, chỉ có `欠` (4s) là full. | Tập N3 cung cấp 5 chữ dùng `欠` (4s) full không partial (`次・欲・資・盗・吹`), khẳng định vướng mắc duy nhất của `飲` nằm ở cờ `partial` của `飠`. | Giữ `飲` ở `needs-evidence` theo quy tắc cấm partial anchor. |
| **飯** (N4) | `kanji-98EF` | `飠` (`8/12` nét) mang `kvg:partial="true"`, dù `反` mang nguồn biểu âm `[ハン]`. | Chữ N3 **返** (`kanji-8FD4`, 7s) cung cấp `反` (4s) hoàn chỉnh, xác nhận khoảng trống duy nhất của `飯` vẫn là `飠` (`partial`). | Giữ `飯` ở `needs-evidence`. |
| **鳥** (N4) | `kanji-9CE5` | 7 nét thân chim không có node thành phần KanjiVG; chỉ có `灬` (4s) ở đáy. | Chữ N3 **鳴** (`kanji-9CF4`, 14s) chứa nguyên khối **鳥** full không partial (`glyph-09cf4:o2`, 11/11 nét) cạnh `口` (3s). | Chứng minh `鳥` là khối đơn vị hợp lệ khi làm thành phần trong `鳴`, nhưng bản thân `鳥` (11 nét) vẫn thiếu phân rã KanjiVG nên giữ `needs-evidence`. |
