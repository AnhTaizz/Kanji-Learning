# Phase 10.5C — Interactive Mnemonic Learning UI

Baseline: PR #22 (`efcb741876eeb7e47121d4128519abc3aa38a257` trên `origin/main`, approved head `ef894d7`, `catalogVersion: 10.5b-approved-1`). Phát triển trên worktree độc lập `.work/phase105c`, nhánh `feat/phase-10.5c-interactive-mnemonic-ui`. Draft PR bàn giao: [#23](https://github.com/AnhTaizz/Kanji-Learning/pull/23).

## 1. Các hạng mục đã triển khai (C1–C5)

- **C1 — Interactive mnemonic anchors ([mnemonic-ui.js](../scripts/mnemonic-ui.js)):**
  - Dùng đúng Unicode codepoint spans (`Array.from(textVi)`) từ `anchorSpans` đã kiểm định; kiểm tra biên nguyên, không chồng lấn, khớp đúng `conceptVi (character)` và `occurrenceIds` có `strokeIds` hợp lệ trước khi render (không parse bằng regex).
  - Giữ nguyên toàn văn câu mnemonic (`blockquote.innerText === item.textVi`). Các mục legacy, cá nhân hoặc chưa có anchor giữ nguyên hiển thị chuẩn.
- **C2 — Synchronized glyph highlighting ([mnemonic-ui.js](../scripts/mnemonic-ui.js), [mnemonic-ui.css](../scripts/mnemonic-ui.css)):**
  - Hiển thị SVG KanjiVG trực tiếp ngay trong phần học với bảng màu WCAG AA cho chế độ sáng/tối đồng bộ 1-1 với màu của anchor và chip thành phần.
  - Hỗ trợ hover/focus/click cho thành phần lặp (`森`), lồng nhau (`読`, `森`), biến thể (`休 · 亻`) và một phần (`partial`); nét chưa gắn thành phần (ví dụ nét thứ 5 đánh dấu gốc của `本`) giữ màu trung tính và không gán component giả.
- **C3 — Component quick inspector ([mnemonic-ui.js](../scripts/mnemonic-ui.js), [workspace.js](../scripts/workspace.js)):**
  - Mở panel chi tiết nội tuyến ngay khi click anchor trong câu, chip thành phần hoặc trực tiếp trên nét SVG — không tự chuyển workspace và không che mất câu mnemonic hoặc Đồ thị.
  - Hiển thị glyph thu gọn của đúng `occurrenceId`, nghĩa tiếng Việt, Hán Việt, âm On/Kun khi có dữ liệu nguồn, cấu tạo trực tiếp và nút chủ động **Mở đồ thị đầy đủ** (trỏ đúng `occurrenceId`).
  - Xử lý khoảng trống trung thực cho `partial` và ghi nhận biến thể bộ thủ có nguồn (`亻 → 人`) mà không bịa âm đọc.
- **C4 — Related Kanji learning ([mnemonic-ui.js](../scripts/mnemonic-ui.js)):**
  - Hiển thị các Kanji **Chung hình thể** (ưu tiên tiến độ người học `Đã thuộc → Đang học → Chưa học`, tiếp đến cấp JLPT phù hợp và tần suất) kèm khả năng bấm xem chữ liên quan và dùng `← Quay lại` để trở về đúng chữ đang học mà không làm thay đổi tiến độ hay khởi tạo FSRS.
  - Chỉ hiển thị họ biểu âm hoặc quan hệ ngữ nghĩa khi dữ liệu có nguồn rõ ràng; không mặc định người học đã biết thành phần.
- **C5 — UX simplification ([comparison-ui.js](../scripts/comparison-ui.js), [lexical-ui.js](../scripts/lexical-ui.js)):**
  - Ưu tiên câu mnemonic, hình glyph tương tác và Quick Inspector; gom thông tin nguồn, attribution, `occurrenceId`, locator và lưu ý kỹ thuật vào `<details>` thu gọn.
  - Hỗ trợ click anchor ngay trong tab **Tổng quan** và chế độ **Tập trung** (ẩn sạch dưới chế độ **Ẩn thông tin**).
  - Khắc phục triệt để tình trạng `graph-ui.js` (file đóng băng) ghi đè panel chi tiết thành phần cũ khi đổi kích thước màn hình về mobile trong lúc đang ở Thư viện.

## 2. Kết quả kiểm thử, bảo toàn & ảnh tự kiểm tra

- **Post-merge integrity:** `mnemonic_catalog.py --check` (`7.149` legacy IDs, `253` queue, `29` pilot, `6` primary), `dictionary-integration.py` (6/6), `mnemonic-catalog.py` (26/26), `mnemonic-engine.cjs` (8/8), `mnemonic-approved-pack-browser.cjs` (16/16) — [post-merge-integrity.json](evidence/phase10.5c/post-merge-integrity.json).
- **Deterministic Offline Rebuild & Bảo toàn dữ liệu:** `python scripts/build_data.py`, `tests/rebuild.py` (nằm trong bộ 59 suites sau polish) và `python scripts/mnemonic_catalog.py --check` đều PASS; `git diff --stat origin/main -- data/` và diff trên 13 script đóng băng (Graph, Recognition, Practice/FSRS, Personal integrity/files/learning, Archive, Shell) trống hoàn toàn; HTML sau `rebuild.py` giữ nguyên từng byte (`26,841,454` bytes, SHA-256 `c4a61f2a5ac6004c957c0663da2203b2f0d5906829b2325efd94e722afa72a74`); stable HTML `v0.10.4.1` (tag object `711558ea...`, commit `791d3eec...`, SHA-256 `086f620d...`), 7.149 legacy IDs, ledger và seal nguyên vẹn.
- **So sánh kết quả Trước polish (`f0da8e1`) và Sau polish (`bcccd77`):**

| Giai đoạn | Commit mã & HTML | `Kanji_N5-N1_Workspace.html` | 59 Baseline/Integration Suites | Phase 10.5C Interactive Suite (#60) | Tổng hợp |
| --- | --- | --- | --- | --- | --- |
| **Trước polish** | `f0da8e1e585bc8c6579f596e22e12a7759159d64` | `26,829,021` bytes · SHA-256 `86a4f6724e739e0009e49669284f5f15f3814776b132b510f486d6c29081f6c1` | **59/59 PASS** (`0` fail, `0` pending) — [quality-gates.json](evidence/phase10.5c/quality-gates.json) | **13/13 PASS** (`0` fail) | **60/60 PASS** |
| **Sau polish (Release Readiness)** | `bcccd77356ce40c678110784a53c581e47bd0319` | `26,841,454` bytes · SHA-256 `c4a61f2a5ac6004c957c0663da2203b2f0d5906829b2325efd94e722afa72a74` | **14/14 PASS** vòng polish ([polish-quality-gates.json](evidence/phase10.5c/polish-quality-gates.json)) + **59/59 PASS** đầy đủ trên HTML cuối ([release-quality-gates.json](evidence/phase10.5c/release-quality-gates.json)) | **16/16 PASS** (`0` fail, `0` console error, `0` HTTP request) — [phase10-5c-browser-results.json](evidence/phase10.5c/phase10-5c-browser-results.json) | **60/60 PASS** |

- **4 bản sửa UX Polish sau code review:**
  1. **Related Kanji (`Xem thêm` / `Thu gọn`):** mở rộng thực sự vượt mốc 24 theo từng nấc `8 → 24 → 40 → 56 → 72` (trần 72 chữ kèm nút `Thu gọn`), không tạo nút cụt.
  2. **Multi-occurrence anchors:** highlight toàn bộ các nét thuộc tất cả occurrence trong anchor khi chọn, kèm thanh chuyển `Tất cả (N vị trí)` / `Vị trí 1..N` để xem riêng từng occurrence (mini-SVG, số nét, đồ thị đúng `occurrenceId`) mà không mất ngữ cảnh nhóm.
  3. **Keyboard accessibility:** đồng bộ `focusin`/`focusout` với hover/out, hỗ trợ `Enter`/`Space` và `Escape` đóng inspector, đồng thời bảo toàn focus trên đúng nút điều khiển sau khi re-render (không rơi focus về `document.body`).
  4. **Sourced relationships:** lọc chặt theo schema `phonetic-relationship` và `semantic-relationship` (`locale: "Japanese"`, `explicitClaim`, `evidenceRefs` hợp lệ, trạng thái duyệt và trùng âm On thực tế cho biểu âm), không tự suy diễn khi thiếu nguồn; kiểm chứng qua fixture tách biệt (không publish dữ liệu mới).
- **Thử nghiệm 6 primary thực tế (`休・聞・読・明・問・本`):** PASS đầy đủ C1–C5 trên desktop (`1366×768`) và mobile (`390×844`), light/dark mode.
- **Ảnh chụp đã kiểm tra trực quan:** [Desktop 休](evidence/phase10.5c/1366-inspector-4F11.png) · [Desktop 読](evidence/phase10.5c/1366-inspector-8AAD.png) · [Desktop 本](evidence/phase10.5c/1366-inspector-672C.png) · [Desktop Dark 読](evidence/phase10.5c/1366-inspector-dark.png) · [Mobile 読](evidence/phase10.5c/390-inspector-8AAD.png) · [Mobile Dark 読](evidence/phase10.5c/390-inspector-dark.png).
- **Artifact thử nghiệm:** `Kanji_N5-N1_Workspace.html` — `26,841,454` bytes, SHA-256 `c4a61f2a5ac6004c957c0663da2203b2f0d5906829b2325efd94e722afa72a74` ([artifact.json](evidence/phase10.5c/artifact.json)).
- **NOT RUN:** Firefox/WebKit, screen reader, thiết bị cảm ứng/bút stylus vật lý, đánh giá hiệu quả ghi nhớ thực tế trên người học thật, thẩm định ngôn ngữ độc lập và mở rộng thêm ngoài 6 primary.

Dừng tại bước **Owner UX Review**; chưa merge, chưa deploy, chưa xóa branch hay worktree cũ, và chưa triển khai Phase 10.5D.
