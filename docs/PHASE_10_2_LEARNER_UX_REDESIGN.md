# Phase 10.2 — Cải tổ UX lấy người học làm trung tâm & Mẹo nhớ 3 phương án

Baseline: Phase 10.1 PR [#12](https://github.com/AnhTaizz/Kanji-Learning/pull/12), commit `3d4f0adba0a2583ef2b25bf1442315e87e099412`. Nhánh `feat/phase-10.2-learner-ux-redesign`, stacked vào `feat/phase-10.1-learner-experience`. PR bàn giao: [#13](https://github.com/AnhTaizz/Kanji-Learning/pull/13). Không merge, không sửa `main`, không deploy.

## 1. Nghiên cứu UX đối chiếu

Xem đầy đủ bảng đối chiếu 6 công cụ (*Kanji Study, WaniKani, Kanji Alive, Jisho, Ringotan, Anki*) → vấn đề → ứng dụng tại [PHASE_10_2_COMPETITIVE_UX.md](PHASE_10_2_COMPETITIVE_UX.md). Không sao chép giao diện hay nội dung có bản quyền.

## 2. Các hạng mục cải tổ đã triển khai

### P0 — Bộ thủ & Thành phần dạng lưới ([explorer-panel.html](../scripts/explorer-panel.html), [explorer-ui.js](../scripts/explorer-ui.js))
* Thay danh sách card dọc có 4 nút trên mỗi ô bằng **lưới glyph gọn** (nhấp trực tiếp để bật/tắt lọc).
* **214 bộ thủ** chia theo từng nhóm số nét (`1 nét`, `2 nét`...); tìm theo ký tự, Hán Việt có/không dấu, tên bộ thủ và khoảng số nét; giữ biến thể (`水/氵`, `人/亻`, `手/扌`) và phân biệt rõ bộ thủ từ điển với thành phần hình dạng.
* Ưu tiên bộ thủ và thành phần nhận diện được; không render 6.598 node cùng lúc; biến thể/nhóm nét nhỏ (`variant`/`fragment`) truy cập trong **Tùy chọn nâng cao**.
* **Làm mờ (dimming)** tự động các thành phần không còn tạo ra kết quả hợp lệ theo tổ hợp `AND` hiện tại; hiện chip đã chọn, đếm kết quả tức thời, **Lịch sử thành phần gần đây**, thanh thao tác ngữ cảnh (`Họ chữ`, `Đồ thị`, `So sánh`) và kết quả mặc định dạng **lưới Kanji** kèm nút đổi sang **Xem chi tiết**.

### P0 — Cửa sổ Bộ lọc thống nhất ([app-shell.html](../scripts/app-shell.html), [workspace-shell.js](../scripts/workspace-shell.js))
* Chuyển toàn bộ bộ lọc (JLPT N5–N1, Chủ đề, Bộ thủ, Khoảng số nét, Trạng thái, Tần suất, Lớp, Cấu trúc) vào **Unified Filter Drawer** trượt mở khi bấm **Bộ lọc**.
* Màn hình chính chỉ còn nút **Bộ lọc**, các chip đang áp dụng và số kết quả; hỗ trợ **Áp dụng**, **Hủy** (khôi phục trạng thái lọc trước khi mở), **Xóa bộ lọc**, **Đóng**, focus trap, phím `Escape` và giữ nguyên bộ lọc khi chuyển workspace.

### P0 — Đồ thị toàn vùng nhìn ([graph-ui.js](../scripts/graph-ui.js), [ux-redesign.css](../scripts/ux-redesign.css))
* Gom toàn bộ điều khiển thành **một thanh công cụ gọn duy nhất**, chuyển bảng **Nét chữ** thành thẻ nổi thu gọn được, ẩn panel chi tiết mặc định (mở dạng drawer qua **Chi tiết** hoặc bật **Song song** khi cần) — đưa diện tích canvas tại 1366×768 từ **33,6% → 87,0%**.
* Layout tách biệt theo mục đích: **Cấu tạo** dùng thuật toán cây tính theo bề rộng từng nhánh con; **Truy ngược / Liên quan** dùng bố cục lưới gọn quanh chữ trung tâm, tránh đường nối rối mắt và không tạo tầng giả.
* Node chỉ hiển thị chữ lớn + Hán Việt (nghĩa hiện khi đủ zoom `>= 0,72` hoặc ở chữ trung tâm); loại bỏ ID/locator/metadata kỹ thuật trên node.
* Camera hỗ trợ zoom quanh con trỏ, kéo nền, **pinch zoom 2 ngón**, **Căn về chữ** và **Xem toàn bộ** tách biệt (tính đủ bounds gồm nút mở nhánh, không cắt mép trên chữ trung tâm).

### P0 — Chi tiết Kanji gọn, Highlight từ vựng & Word Detail Drawer ([workspace.js](../scripts/workspace.js), [lexical-ui.js](../scripts/lexical-ui.js))
* **Compact Study Header:** Glyph lớn + Hán Việt + Nghĩa chính + **On/Kun đặt gọn trên cùng một hàng** (không còn 2 thẻ cao rỗng cho 1 âm).
* Ngay dưới header là **Từ vựng tiêu biểu** (5 từ hiển thị gọn dạng lưới 2 cột, thấy đủ **5 từ ngay trên màn hình đầu 1366×768** mà không cần cuộn) và **Mẹo nhớ 1 phương án + nút Đổi mẹo**.
* Highlight tất cả vị trí xuất hiện của Kanji đang học trong mặt chữ (`<mark class="kanji-hit">`), chỉ highlight phần kana tương ứng khi có mapping đã đối chiếu; giữ nguyên kana cả từ cho `今日`, `大人`, `明日`. Từ chưa có nghĩa Việt được gom vào mục thu gọn.
* Nhấp từ mở **Word Detail Drawer** trượt bên phải mà không rời workspace hiện tại: xem `動物園 → どうぶつえん → Vườn thú · Động vật viên` và từng chữ `動/物/園`, nhấp từng chữ để xem từ khác chứa nó và quay lại đúng ngữ cảnh.

### P0 — Mẹo nhớ 3 phương án ([mnemonics-curated.json](../data/mnemonics-curated.json), [mnemonic_data.py](../scripts/mnemonic_data.py))
* Tách thành file biên soạn riêng `data/mnemonics-curated.json` (bảo toàn byte-identical `data/learning-curated.json` và `personal-learning.js` của Phase 7).
* Mỗi chữ có **3 phương án thực chất khác nhau** (Theo nét & thành phần / Liên tưởng hình ảnh / Hán Việt & từ quen), tiếng Việt tự nhiên, `historicalEtymology: false`, không dùng câu template vô nghĩa để ép số lượng.
* Mặc định hiện 1 mẹo; bấm **Đổi mẹo (1/3)** để chuyển phương án và tự động lưu `selectedMnemonicIndex` vào tiến độ `kanji-n5n1-workspace-v1` (tương thích export/import/reload), giữ nguyên mẹo cá nhân và lịch sử cũ.

| Cấp JLPT | Đã biên soạn 3 phương án | Tổng số chữ | Số phương án | Ghi chú |
|---|---:|---:|---:|---|
| N5 | **84** | 84 | 252 | Phủ **100% N5** |
| N4 | **3** | 169 | 9 | `動`, `物`, `古` (batch tiếp theo cần biên soạn tự nhiên, không dùng template) |
| N3 | **3** | 387 | 9 | `未`, `末`, `園` |
| N2 | **0** | 398 | 0 | Chưa biên soạn |
| N1 | **1** | 1.345 | 3 | `授` |
| **Tổng** | **91** | **2.383** | **273** | Self-review; **independent linguistic review NOT RUN** |

### P1 — Tinh giản các workspace còn lại & Lược bỏ văn bản kỹ thuật
* **Focus:** ẩn sidebar, ẩn thanh tab, căn giữa 1 chữ + On/Kun + 3 từ tiêu biểu + Mẹo nhớ gọn trên 1 màn hình không cần cuộn.
* **Handwriting:** canvas lớn 420×420, Top 10 dạng lưới gọn, đưa **Recognition Lab** vào mục **Nâng cao** thu gọn, bỏ thông số debug/score.
* **Comparison & Reading:** glyph lớn, bỏ nhãn `evidence`/`glyph`/`KanjiVG`/`JMdict` lặp lại; giữ toàn bộ provenance và giấy phép trong dữ liệu và mục **Giới thiệu & nguồn dữ liệu**.

## 3. Chỉ số Usability trước / sau (1366×768 offline Chrome)

Nguồn đo tự động từ Playwright trên bản baseline Phase 10.1 và bản build Phase 10.2 ([usability-metrics.json](evidence/phase10.2/usability-metrics.json)):

| Chỉ số (1366×768) | Phase 10.1 | Phase 10.2 | Thay đổi |
|---|---:|---:|---:|
| Diện tích canvas Đồ thị / workarea | 33,6% (902×318) | **87,0% (1340×555)** | **+53,4 điểm % (gấp 2,59×)** |
| Số từ vựng nhìn thấy ngay đầu Tổng quan (`語`) | 1 từ | **5 từ** | **+4 từ (không cần cuộn)** |
| Thuật ngữ kỹ thuật mặc định trên Tổng quan | 0 | **0** | Sạch trên toàn bộ màn học |
| Thời gian mở file → lưới đầu tiên (cold start) | 2.101 ms | **1.400 ms** | Nhanh hơn |
| Thời gian chuyển sang Đồ thị | 149 ms | **103 ms** | Nhanh hơn |

## 4. Kiểm thử, Ảnh tự xem & Giới hạn

* **Data & Rebuild:** **PASS 9/9 suites** (`validate_data.py`, `classification_data.py`, `graph_data.py`, `recognition_data.py`, `learning_data.py`, `workspace-source.py`, `knowledge_data.py`, `practice_data.py`, `rebuild.py`) — [quality-gates-data.json](evidence/phase10.2/quality-gates-data.json).
* **API:** **PASS 17/17 suites** (16 kế thừa + `phase10-2-ux.cjs`) — [quality-gates-api.json](evidence/phase10.2/quality-gates-api.json).
* **Browser:** **PASS 16/16 suites** (15 kế thừa + `phase10-2-browser.cjs`, gồm 10/10 contrast và native fullscreen Chrome; 0 lỗi console/page, 0 HTTP runtime) — [quality-gates-browser.json](evidence/phase10.2/quality-gates-browser.json).
* **Ảnh đã mở và tự kiểm tra trực quan:** [1366 Library](evidence/phase10.2/1366-library.png), [1366 Dark](evidence/phase10.2/1366-library-dark.png), [1366 Graph](evidence/phase10.2/1366-graph.png), [1366 Graph Depth 4](evidence/phase10.2/1366-graph-depth4.png), [1366 Explorer](evidence/phase10.2/1366-explorer.png), [1366 Word Drawer 動物園](evidence/phase10.2/1366-word-drawer-zoo.png), [1366 Focus](evidence/phase10.2/1366-focus.png), [1366 Handwriting](evidence/phase10.2/1366-handwriting.png), [1366 Compare](evidence/phase10.2/1366-compare.png), [1366 Reading](evidence/phase10.2/1366-reading.png), [Mobile Library](evidence/phase10.2/mobile-library.png).
* **NOT RUN:** Firefox/WebKit, screen reader, thiết bị touch/stylus vật lý, mẫu chữ viết tay thật (0 mẫu) và thẩm định ngôn ngữ độc lập. Mnemonic 3 phương án mới phủ 100% N5 + 7 chữ trọng tâm (91/2.383); các batch N4–N1 tiếp theo cần tiếp tục biên soạn thủ công chất lượng cao.
* **Artifact:** `Kanji_N5-N1_Workspace.html` **21.515.785 → 21.616.096 byte (+100.311 byte, +0,47%)**, SHA-256: `9ddf3f3eedf07eab615027a6f7cbbc5d5e63e07edd2e46beff767a8dd9d69f7a`. Một file HTML offline duy nhất.
