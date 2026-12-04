# Phase 10.3 — Tinh giản luồng học & Khắc phục lỗi điều hướng

Baseline: Phase 10.2 PR [#13](https://github.com/AnhTaizz/Kanji-Learning/pull/13), head `ab9a6c0e6fe61304c05975dd78bc6968e4f2a4f1`. Nhánh `feat/phase-10.3-study-flow-simplification`, stacked vào `feat/phase-10.2-learner-ux-redesign`. PR bàn giao: [#14](https://github.com/AnhTaizz/Kanji-Learning/pull/14). Không merge, không sửa `main`, không deploy.

## 1. Các vấn đề thực tế đã khắc phục (P0 & P1)

### P0 — Điều hướng & đồng bộ lựa chọn ([workspace-shell.js](../scripts/workspace-shell.js), [graph-ui.js](../scripts/graph-ui.js))
* Sửa lỗi chọn `国` trong Thư viện rồi mở Đồ thị nhưng vẫn hiện `日`: tách rõ ngữ cảnh lựa chọn canonical (`libraryId` + `graphNeedsSync`), occurrence/context và lịch sử điều hướng. Chuyển từ Thư viện/Tập trung sang Đồ thị luôn mở đúng chữ đang chọn trong 1 click; `Back`/`Forward` và quay lại từ So sánh/Cấu tạo vẫn giữ nguyên occurrence và lịch sử.
* Nhấp node trên Đồ thị điều hướng ngay, căn lại camera, mở compact detail inspector dạng overlay và đưa scroll về đầu; nút mở/thu nhánh (`+`/`−`) không làm đổi chữ đang chọn.
* Chuyển từ Đồ thị sang Tập trung giữ đúng chữ hiện tại và luôn bắt đầu ở đầu nội dung (không kế thừa scroll của chữ trước).

### P0 — Kanji tiles gọn ([workspace.js](../scripts/workspace.js), [ux-redesign.css](../scripts/ux-redesign.css))
* Bỏ toàn bộ dòng chữ `Chưa học / Đang học / Đã thuộc` hiển thị trên từng tile (giữ `aria-label`, `title` và nhãn `.sr-only` cho trình đọc màn hình + bộ lọc tiến độ).
* Dùng màu nền nhẹ theo trạng thái (trung tính / hổ phách / xanh lá) và viền selection màu xanh dương tách biệt rõ. Áp dụng đồng nhất cho Thư viện, Explorer và Knowledge Map.

### P0 — Lọc nhanh N5–N1 & Filter Modal rộng ([app-shell.html](../scripts/app-shell.html), [workspace-shell.js](../scripts/workspace-shell.js))
* Thêm thanh **Quick Filters** (`Tất cả | N5 | N4 | N3 | N2 | N1`) ngay trên Thư viện để đổi cấp bằng 1 click.
* Chuyển drawer hẹp 360px thành **Filter Modal rộng 920px** căn giữa (fullscreen sheet trên mobile) với cột danh mục bên trái, vùng tùy chọn cuộn riêng bên phải và footer cố định `Hủy / Xem X kết quả`; không làm trống workspace phía sau.

### P0 — Bộ chọn 214 bộ thủ chuyên biệt & Khử trùng lặp thành phần ([explorer-panel.html](../scripts/explorer-panel.html), [explorer-ui.js](../scripts/explorer-ui.js))
* **Khử trùng lặp theo ký tự vật lý** trước khi sắp xếp, phân trang và render ở chế độ cơ bản: loại bỏ hoàn toàn tình trạng lặp `亠, 八, 土, 目, 人, 月, 大` trên toàn bộ danh sách (không khử trùng theo âm Hán Việt, không xóa canonical nodes/occurrence/evidence trong Knowledge Graph, không đếm trùng Kanji).
* **Thư viện 214 bộ thủ** bảo đảm chính xác **214 bộ duy nhất**, mặc định sắp theo **Thường gặp** (độ phổ biến giảm dần, ưu tiên cấp đang học), có tùy chọn **Theo số nét** và **Theo số bộ**, kèm **Modal 214 bộ thủ** (`#openRadicalPicker`) đóng ngay khi chọn xong để kết quả chiếm phần lớn workspace.

### P0 — Đồ thị / DNA gọn & Chế độ Tập trung riêng biệt ([graph-ui.js](../scripts/graph-ui.js), [workspace.js](../scripts/workspace.js))
* DNA loại bỏ nút mở nhánh giả ở chữ đơn (`日`) và bỏ nhãn `"Chưa rõ"` lặp lại khi vị trí không xác định. Reverse/Related dùng lưới peer sạch, không vẽ đường nối cấu tạo gây hiểu nhầm.
* **Tập trung (Focus Mode)** dùng bố cục 2 cột rộng riêng biệt (`data-detail-section="focus"`): không lặp mẹo nhớ, cột trái hiển thị cấu tạo trực quan + nút Mở đồ thị / Luyện viết + ghi chú cá nhân thu gọn; cột phải hiển thị lưới 2×2 từ vựng tiêu biểu + 1 mẹo nhớ đang chọn. Toàn bộ nội dung cốt lõi hiện trọn trên màn hình **1366×768 không cần cuộn**, và bật **Ẩn thông tin** ẩn cả đọc, từ vựng lẫn mẹo nhớ để không lộ đáp án.

### P0 — Giao diện Ôn tập đơn giản & Luyện tự do ([practice-panel.html](../scripts/practice-panel.html), [practice-ui.js](../scripts/practice-ui.js))
* Đưa thẻ **Hôm nay** gọn lên đầu màn hình Ôn tập: số thẻ đến hạn, số thẻ mới dự kiến, phạm vi đang học, **1 nút chính** (`Bắt đầu ôn` / `Tiếp tục phiên` / `Học thẻ mới ngay`) và nút **Luyện tự do (không đổi SRS)** chạy từ danh sách đang lọc mà không ghi review FSRS.
* Thêm **6 preset 1 click** (*Nghĩa & Hán Việt, Nhớ cách đọc, Nhìn nghĩa nhớ Kanji, Luyện viết, Phân biệt chữ, Ghép chữ*). Giữ nguyên FSRS-6, lịch ôn, backup và recovery.

### P1 — Đa dạng từ vựng tiêu biểu & Giảm nhiễu ([lexical-engine.js](../scripts/lexical-engine.js), [lexical-ui.js](../scripts/lexical-ui.js))
* Cải thiện ranking `overview()` để ưu tiên nghĩa Việt, độ phổ biến và **đa dạng hậu tố / cách đọc** (ví dụ `日` hiện `火曜日, 毎日, 日本人, 今日, 日本語` thay vì 5 từ `〜曜日`).
* Ẩn nút xóa tìm kiếm (`×`) khi ô tìm kiếm rỗng; bỏ nhãn từ loại trên thẻ từ gọn trong Tổng quan.

## 2. Kết quả kiểm thử, Ảnh tự xem & Artifact

* **Data & Rebuild:** **PASS 9/9 suites** (bao gồm fresh deterministic offline `rebuild.py`) — [quality-gates-data.json](evidence/phase10.3/quality-gates-data.json).
* **API:** **PASS 17/17 suites** — [quality-gates-api.json](evidence/phase10.3/quality-gates-api.json).
* **Browser:** **PASS 17/17 suites** (16 kế thừa + 10/10 acceptance checks mới trong [phase10-3-browser.cjs](../tests/phase10-3-browser.cjs), 0 lỗi console/page, 0 HTTP runtime) — [quality-gates-browser.json](evidence/phase10.3/quality-gates-browser.json).
* **Ảnh đã mở và tự kiểm tra trực quan:** [1366 Library](evidence/phase10.3/1366-library.png), [1366 Filter Modal](evidence/phase10.3/1366-filter-modal.png), [1366 Radical Modal](evidence/phase10.3/1366-radical-modal.png), [1366 Focus](evidence/phase10.3/1366-focus.png), [1366 Practice](evidence/phase10.3/1366-practice.png), [1366 Dark](evidence/phase10.3/1366-library-dark.png), [1920 Library](evidence/phase10.3/1920-library.png), [Mobile Library](evidence/phase10.3/mobile-library.png).
* **NOT RUN:** Firefox/WebKit, screen reader, thiết bị touch/stylus vật lý, mẫu viết tay thật (0 mẫu) và thẩm định ngôn ngữ độc lập.
* **Artifact:** `Kanji_N5-N1_Workspace.html` — `21,639,765` bytes (`+23,669` bytes so với Phase 10.2 `21,616,096` bytes), SHA-256 `D2A82251B0FA6C362CCD1D029C3F902EB17D642709A59A1E9D6A72D4D3B34A64`.
