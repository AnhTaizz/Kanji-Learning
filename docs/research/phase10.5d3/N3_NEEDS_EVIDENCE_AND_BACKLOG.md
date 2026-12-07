# Khoảng trống chứng cứ N3 (`needs-evidence`) & Backlog N5–N4 (`無・飲・飯・鳥`) — Phase 10.5D.3

- **Kết quả rà soát Final Editorial Review:** Đã giải quyết thành công **`7/13`** chữ sang candidate `component-association` hợp lệ không dùng partial anchor (`望・様・声・散・段・現・球`), đưa số chữ N3 giữ lại `needs-evidence` xuống còn **`6/387`** chữ (`表・飛・馬・師・舞・僅`).
- **Không nới lỏng tiêu chuẩn:** Không giả lập full occurrence từ `kvg:partial="true"`, không nới lỏng `primary_eligible`, và vẫn giữ `無・飲・飯・鳥` ở `needs-evidence`.

## 1. 7 chữ N3 vừa được giải quyết (`resolved-needs-evidence`, `0` partial anchor)

- **Đối chiếu tiền lệ đã xuất bản `理` (`kanji-7406`, `10.5d2-n4-batch2-approved`, Release #6):** `理` đạt `7/11` nét full (`里`, `63.6%`) + mô tả trực quan 4 nét ngọc bên trái (`partial 王` không gắn anchor) và giữ biểu âm nguồn `里 (リ)`.
- Trên cùng nguyên tắc không gắn partial anchor:
  - **現** (`11s`): `見` full `7/11` nét (`63.6%`) + mô tả 4 nét ngọc bên trái (đối xứng trực tiếp `理`).
  - **球** (`11s`): `求` full `7/11` nét (`63.6%`) + mô tả 4 nét ngọc bên trái + giữ 2 biểu âm nguồn `求 [キュウ]`.
  - **望** (`11s`): `亡 + 月` full `7/11` nét (`63.6%`) + mô tả 4 nét bậc vương bên dưới + giữ biểu âm nguồn `亡 [ボウ・モウ]`.
  - **様** (`14s`): `木 + 羊` full `10/14` nét (`71.4%`) + mô tả 4 nét nước tỏa góc dưới phải (`partial 氺` không gắn anchor) + giữ biểu âm nguồn `羊 [ヨウ]`.
  - **散** (`12s`): `月 + 攵` full `8/12` nét (`66.7%`) + mô tả 4 nét giàn cỏ góc trên trái (`s1..s4`).
  - **声** (`7s`): `士` full `3/7` nét (`42.9%`) + mô tả chính xác 4 nét khung hộp phía dưới (`s4..s7`).
  - **段** (`9s`): `殳` full `4/9` nét (`44.4%`) + mô tả chính xác 5 nét xếp bậc thang bên trái (`s1..s5`).

## 2. 6 chữ N3 giữ trạng thái `needs-evidence`

| Chữ | Node ID | KANJIDIC2 / KanjiVG SVG | Full Union | Định vị KanjiVG | Phân tích khoảng trống cấu trúc & ghi chú |
| :---: | --- | :---: | :---: | --- | --- |
| 表 | `kanji-8868` | 8 / 8 | 3/8 (37.5%) | `data/upstream/kanjivg.zip#kanji/08868.svg` | Các thành phần cấp độ lớn đều bị gán `kvg:partial="true"` (`衣` 5/8 nét `s4..s8`, `亠` 1/8 nét `s4`), chỉ còn `二 + 丨` phủ `3/8` nét (37.5%) — thiếu căn cứ trực quan để bù 5 nét đan chéo phần dưới như tiền lệ `理`. |
| 飛 | `kanji-98DB` | 9 / 9 | 4/9 (44.4%) | `data/upstream/kanjivg.zip#kanji/098db.svg` | Hai nhánh cánh uốn và cụm trên dưới (`s1..s3, s8..s9`: 5/9 nét) chỉ có một phần thuộc `十`/`廾` mang cờ `kvg:partial="true"`; phần full chỉ còn `升` (`4/9` nét = 44.4%). |
| 馬 | `kanji-99AC` | 10 / 10 | 4/10 (40.0%) | `data/upstream/kanjivg.zip#kanji/099ac.svg` | Thân ngựa 6 nét phía trên (`s1..s6`) không mang node thành phần KanjiVG, chỉ có `灬` (`4/10` nét = 40.0%) là full occurrence và tổng 10 nét (>6) không đạt `simple-glyph` hay `no-useful-decomposition`. |
| 師 | `kanji-5E2B` | 10 / 10 | 5/10 (50.0%) | `data/upstream/kanjivg.zip#kanji/05e2b.svg` | Khối 5 nét bên trái cùng thanh trên bên phải (`s3..s7`: `5/10` nét) chưa có node thành phần, chỉ tách rời `丿` (`1s`), `丨` (`1s`) và `巾` (`3s`) = `5/10` nét (50.0%). |
| 舞 | `kanji-821E` | 15 / 15 | 9/15 (60.0%) | `data/upstream/kanjivg.zip#kanji/0821e.svg` | Cụm 6 nét trên (`s2, s4..s8`) tương tự phần trên của `無` không có node thành phần KanjiVG; giữ cùng nhóm nghiên cứu đối chiếu với `無` (`9/15` nét full = 60.0%). |
| 僅 | `kanji-50C5` | 12 / 13 | 8/13 (61.5%) | `data/upstream/kanjivg.zip#kanji/050c5.svg` | Bản `data/kanji.json` ghi nhận `12` nét theo KANJIDIC2 trong khi `data/upstream/kanjivg.zip#kanji/050c5.svg` có `13` nét (`s1..s13`, `8/13` nét full = 61.5%); cụm 5 nét giữa bên phải (`s6..s10`) là mảnh chưa gán nhãn hoàn chỉnh (cần kiểm chứng thêm cả sai lệch 12/13 nét). |

- **Lưu ý riêng cho `僅` (`kanji-50C5`):** Tồn tại sai lệch độ đếm nét giữa `data/kanji.json` (`12` nét theo KANJIDIC2) và `kanjivg.zip#kanji/050c5.svg` (`13` nét `s1..s13`, trong đó hợp các thành phần full chỉ phủ `8/13` nét = `61.5%`, bỏ trống cụm 5 nét `s6..s10`). Cần giữ `needs-evidence` để bảo toàn tính trung thực dữ liệu.

## 3. Kết quả nghiên cứu bổ sung cho Backlog N5–N4 từ tập N3 (không nới lỏng kiểm định)

| Chữ (Cấp) | Node ID | Khoảng trống hiện tại | Bằng chứng đối chiếu mới ghi nhận trong N3 & tiền lệ `理` | Kết luận xử lý |
| :---: | --- | --- | --- | --- |
| **無** (N5) | `kanji-7121` | `kvg:07121-g1` (8/12 nét) không mang nhãn thành phần; bên dưới có `灬` (`var=True`, 4s). | Chữ N3 **舞** (`kanji-821E`, 15s) dùng đúng cụm 6 nét trên không nhãn tương tự (`kvg:0821e-g1`); còn **馬・点・然・熱** dùng `灬` full không partial. | Giữ cả `無` và `舞` tại `needs-evidence`. |
| **飲** (N4) | `kanji-98F2` | `飠` bên trái (`kvg:098f2-g1`, 8/12 nét = 66.7%) mang cờ `kvg:partial="true"`, phần full chỉ có `欠` (`4/12` = 33.3%). | Tập N3 có 5 chữ dùng `欠` (4s) full (`次・欲・資・盗・吹`). Khác với `理/現/球/望` (chỉ 4/11 nét `王` partial, còn >=63.6% full), ở `飲` có tới 8/12 nét bên trái là partial. | Giữ `飲` ở `needs-evidence` để tránh biến 8 nét phức tạp thành stroke cue phỏng đoán. |
| **飯** (N4) | `kanji-98EF` | `飠` (`8/12` nét = 66.7%) mang `kvg:partial="true"`, phần full chỉ có `反` (`4/12` = 33.3%) dù `反` có biểu âm `[ハン]`. | Chữ N3 **返** (`kanji-8FD4`, 7s) dùng `反` (4s) hoàn chỉnh, xác nhận vướng mắc duy nhất của `飯` là khối `飠` partial 8 nét chiếm 2/3 chữ. | Giữ `飯` ở `needs-evidence`. |
| **鳥** (N4) | `kanji-9CE5` | 7 nét thân chim không có node thành phần KanjiVG; chỉ có `灬` (`4/11` = 36.4%) ở đáy. | Chữ N3 **鳴** (`kanji-9CF4`, 14s) chứa nguyên khối **鳥** full không partial (`glyph-09cf4:o2`, 11/11 nét) cạnh `口` (3s). | `鳥` dùng được làm thành phần trong `鳴`, nhưng bản thân `鳥` thiếu phân rã KanjiVG nên giữ `needs-evidence`. |
