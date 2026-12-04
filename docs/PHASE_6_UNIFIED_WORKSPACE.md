# Phase 6 — Workspace học Kanji thống nhất

Đã triển khai mã nguồn và HTML offline một file, Vietnamese-first. Không framework/backend/CDN, không runtime cài thêm cho người học, không đổi thuật toán nhận diện, không thực hiện Phase 7–10, deploy Vercel hoặc merge PR.

Baseline `bf23c7b495502e36de67fa82d69b6372114cec39`. Working tree ban đầu sạch. Kiểm tra GitHub ngày 01/12/2026: PR #1–#5 đều mở; PR #5 vẫn ở baseline khi kiểm tra lại trước xuất bản. Nhánh `feat/phase-06-unified-workspace`, stacked vào `feat/phase-05-comparison-mnemonics`.

PR: [#6 — Unified offline learning workspace](https://github.com/AnhTaizz/Kanji-Learning/pull/6), base Phase 5. Chưa merge.

## Audit và thiết kế mới

[Audit trước thay đổi](PHASE_6_UX_AUDIT.md) phân tích đủ mười journeys, thao tác/cuộn, khả năng tìm chức năng, dialog, bàn phím/touch, font và state. Desktop cũ đã có list/detail cuộn riêng; điểm yếu là header/filter chiếm khoảng 200 px ở laptop, ghi chú/mẹo nằm sâu, các công cụ có đường mở/đóng khác nhau và mở lại có thể reset state. Browser PASS không được coi là bằng chứng UX tốt.

Shell mới có header tìm kiếm/viết tay luôn truy cập được, navigation Thư viện / Đồ thị / Cấu tạo / Viết tay / So sánh / Tập trung / Ôn tập. Sidebar gom cấp, nhóm, bộ lọc và tiến độ. Header + navigation khoảng 116 px ở 1366×768. Dùng toàn viewport, bỏ giới hạn chiều rộng 1.900 px; list và inspector cuộn độc lập. Chọn chữ cuối vẫn thấy summary cạnh danh sách.

Summary có glyph, Hán Việt, nghĩa Việt, JLPT, nét, On/Kun; trạng thái và trước/sau cố định. Bảy tab nội dung cộng nút Graph/DNA: Tổng quan, Cấu tạo, Liên quan, Mẹo nhớ, Hán Việt/Từ, Ghi chú, Nguồn. Nhóm trực tiếp trong tab Cấu tạo/Focus lấy từ engine, mở đúng occurrence; giữ partial/variant/part chưa đủ, không thay subtree đứng riêng. Metadata sâu và dữ liệu chưa thẩm định vẫn có nhãn, truy cập được.

So sánh/viết tay là section trong workspace, không còn modal chồng graph. Graph tái dùng engine, history/breadcrumb/home, zoom/pan/expand, inspector và mở rộng toàn vùng. Focus có cấu tạo/mẹo/note, ẩn/hiện đáp án, mở Graph/Compare. Ôn tập dùng flashcard cũ theo bộ lọc, chưa có SRS.

Sidebar thu gọn được. Ranh giới list/graph hỗ trợ kéo và phím mũi tên/Home/End; Tùy chọn có reset layout, theme, import/export, fullscreen, phím tắt. Mobile portrait/landscape thấp dùng một vùng list ↔ detail; graph có “Chi tiết node”. Comparison bốn chữ thành một cột có nút thao tác riêng mỗi glyph. Canvas đủ rộng, touch-action:none và backing resolution theo DPI ngay khi mở.

## State và nguồn frontend

| Loại | Nơi giữ và hành vi |
|---|---|
| Knowledge | Canonical bundle và recognition templates; không chứa progress/UI |
| Learner progress | Khóa cũ `kanji-n5n1-workspace-v1`, envelope v1; giữ notes, mnemonics/history, personal pairs, unknown records/metadata, migration/import/export/recovery |
| Session/UI | Coordinator nhỏ + state engine: mode, selection/graph center/occurrence, filter/query, criteria, history, compare IDs/color, tab, scroll/focus, canvas/Top 10; suspend/resume khi đổi vùng |
| Preferences | `kanji-workspace-layout-v1` cho width/collapse/expand, theme giữ khóa cũ; layout JSON hỏng được giữ và sao lưu recovery trước khi ghi thay thế |

`scripts/app-shell.html` là nguồn shell, `workspace-shell.js` phối hợp UI, `workspace-shell.css` định nghĩa layout; `base.css` giữ kiểu dùng chung. Panel/style của từng engine có source riêng. Packager thay đúng một lần mỗi slot template, không sửa chuỗi trên generated HTML cũ. Output UTF-8/LF cố định trong `.gitattributes`; rebuild không cần seed HTML hay mạng/cache. Không thêm global state framework.

## User journeys trước/sau

Đây là kiểm tra nội bộ, chưa phải usability study. Không khẳng định mọi luồng ít click hơn; mục tiêu là giảm cuộn, đổi ngữ cảnh và mất state. Số click không tính gõ văn bản/focus field.

| Luồng | Trước | Sau và bằng chứng |
|---|---|---|
| A · học N5 | Detail đã ở cạnh trên desktop; cấu tạo/note nằm sâu trong trang cuộn | Cấp → chữ cuối → Cấu tạo → Ghi chú → trạng thái → tiếp theo: 6 click điều hướng, không cuộn trang về đầu. [Ảnh](evidence/phase6/journey-a-selected-last.png) |
| B · 語/吾 | Context graph tốt, nhưng close/open reset history; compare là dialog | Graph → 吾 trong 語 → Compare → Explorer → Graph giữ đúng ID/history → Library giữ N5. [Context](evidence/phase6/sequence-b-1-context.png), [Compare](evidence/phase6/sequence-b-2-comparison.png), [trở lại](evidence/phase6/sequence-b-3-returned.png) |
| C · viết tay | Mở lại mặc định xóa kết quả dù còn nét | Canvas → Top 10 → chọn 木 → Graph → canvas giữ nét và thứ hạng; test so sánh deep equality. [Top 10](evidence/phase6/journey-c-top10.png) |
| D · phân biệt | Dialog 2–4 chữ, đường return riêng | 未/末 → nét có evidence → mẹo/nhãn thiếu → Graph → Compare giữ IDs/color. [Nét](evidence/phase6/sequence-d-1-difference.png), [Graph](evidence/phase6/sequence-d-2-graph.png), [trở lại](evidence/phase6/sequence-d-3-returned.png) |
| E · mobile | List và detail xếp dọc, phải cuộn trang | Chọn cấp → tìm → detail → graph/inspector → Library → canvas → lưu note; query giữ nguyên. [Ảnh](evidence/phase6/journey-e-mobile-note.png) |
| F · persistence | Envelope/validation đã có | Note + mnemonic + status + unknown record → export/reload/import deep equality; malformed import atomic. [Kết quả](evidence/phase6/workspace-browser-results.json) |

## Chức năng được bảo toàn

- Phase 0–1: 2.383 Kanji, 84 N5, nghĩa Việt/nhãn thiếu, Hán Việt tách nghĩa Nhật, On/Kun/okurigana, nguồn/reference/HSK chưa xác minh, ghi chú, legacy progress, unknown metadata, export/import/recovery và flashcard.
- Phase 2: cấp/chủ đề/bộ thủ/nét/tần suất/lớp/cấu trúc/trạng thái, nhóm nhiều tầng, bộ lọc kết hợp, số lượng và tiến độ.
- Phase 3: Graph/DNA/reverse/related, history/home, zoom/pan/expand/collapse, SVG thật, stroke IDs/evidence, node ngoài JLPT/bộ lọc và context/standalone tách biệt.
- Phase 4: Explorer AND/OR/count/position/direct/recursive/partial/independent, 214 bộ thủ/họ hình dạng, evidence/tô union nét; canvas undo/redo/clear, component pool/Top 10/xác nhận, Lab và export riêng.
- Phase 5: comparison 2–4 glyph original/shared/curated focus; similarity, curated groups và personal confusion riêng; 34 nhóm, 88 mẹo, clear/restore/autosave, 18 mục Bridge và personal pairs.

Không thêm knowledge data. Deep equality toàn canonical/editorial JSON và recognition templates so với Phase 5 PASS; các data/recognition engines giữ nguyên. Các nhãn review/license/provenance cũ giữ nguyên, không có thẩm định ngôn ngữ độc lập mới.

## Quality gates cuối

| Gate | Kết quả |
|---|---|
| Browser regression cũ | **PASS 128/128**; giữ assertions, helpers chỉ mở menu/tab/vùng theo layout mới |
| Workspace A–F/state/keyboard/IME/mobile/layout | **PASS 28/28**, tổng chính **156 browser checks** |
| API | **PASS 73/73**; codec deep equality và graph truncation checks riêng cũng PASS |
| Data/source/schema/coverage | **PASS**, exact source concordance; không phải linguistic review |
| Canonical/templates/editorial/engine preservation | **PASS**, đối chiếu đầy đủ với Phase 5 |
| Fresh socket-blocked rebuild | **PASS**, không seed HTML, deterministic packaging/curation/source snapshot guards |
| Contrast | **PASS 10/10** cặp token chữ ở hai theme, tối thiểu 5,19:1; không phải audit WCAG toàn bộ SVG/UI |
| Native fullscreen | **PASS** vào/thoát trong Chrome hiển thị thật; có screenshot/fallback không hỗ trợ/từ chối |
| Offline/console | **PASS**, không HTTP/CDN runtime hoặc console/page errors trong các phiên kiểm tra |
| Firefox/WebKit | **NOT RUN**, đã thử launch nhưng không có binary |
| Zoom | **PASS** viewport CDP tương đương 200%; native Ctrl+plus **NOT RUN** vì phím tự động không đổi viewport |
| Real handwriting / stylus vật lý / screen reader thật | **NOT RUN**; 0 mẫu viết tay thật, pen/touch chỉ emulation |

[Data gates](evidence/phase6/quality-gates-data.json), [API](evidence/phase6/quality-gates-api.json), [browser](evidence/phase6/quality-gates-browser.json), [workspace](evidence/phase6/workspace-browser-results.json), [contrast](evidence/phase6/contrast-results.json), [native](evidence/phase6/native-browser-results.json). Runner ghi exit code thật từng suite, không che failure giữa nhiều lệnh. JS syntax và `git diff --check` PASS.

## Screenshots

| Viewport | Baseline | Workspace mới |
|---|---|---|
| 1366×768 | [Trước](evidence/phase6/before-1366x768.png) | [Light](evidence/phase6/workspace-1366x768-light.png), [Dark](evidence/phase6/workspace-1366x768-dark.png) |
| 1440×900 | [Trước](evidence/phase6/before-1440x900.png) | [Sau](evidence/phase6/workspace-1440x900-light.png) |
| 1920×1080 | [Trước](evidence/phase6/before-1920x1080.png) | [Sau](evidence/phase6/workspace-1920x1080-light.png) |
| 900×1100 tablet | [Trước](evidence/phase6/before-900x1100.png) | [Sau](evidence/phase6/workspace-900x1100-light.png) |
| 390×844 mobile | [Trước](evidence/phase6/before-390x844.png) | [Sau](evidence/phase6/workspace-390x844-light.png) |
| 844×390 landscape | [Trước](evidence/phase6/before-844x390.png) | [Sau](evidence/phase6/workspace-844x390-light.png) |

[Focus](evidence/phase6/focus-desktop.png), [comparison mobile 4 glyph](evidence/phase6/comparison-4-mobile.png), [native fullscreen](evidence/phase6/native-fullscreen.png), [CDP 200%](evidence/phase6/workspace-zoom-200.png). Graph/Explorer/Comparison/Handwriting có ảnh desktop/tablet/mobile/dark trong cùng thư mục. Chuỗi screenshot B/D minh họa luồng phức tạp; không quay video.

## Benchmark và artifact

Chrome 158.0.8127.38, 1366×768, ba context offline mới mỗi bản. Median trên máy phát triển, OS cache có thể warm. Thời gian thao tác là JS/DOM đồng bộ, không phải paint latency/FPS. Baseline là file checkout Windows ban đầu; output mới dùng LF. Không đo accuracy viết tay bằng benchmark UI.

| Thao tác | Phase 5 | Phase 6 |
|---|---:|---:|
| Cold start tới card đầu (wall time) | 1215.0 ms | 995.0 ms |
| Chuyển Kanji (15 lượt) | 26.8 ms | 10.7 ms |
| Mở graph | 10.0 ms | 14.6 ms |
| Mở comparison | 31.9 ms | 9.8 ms |
| Tìm văn bản | 7.7 ms | 5.0 ms |
| Render ALL 2.383 card | 63.3 ms | 38.9 ms |
| Gán scroll cuối + layout đồng bộ | 877.9 ms | 20.9 ms |
| Chuyển workspace khi đang mở ALL (12 lượt) | Chưa có coordinator | 54.1 ms |
| Heap sau cùng chuỗi thao tác và GC | 34.56 MiB | 34.67 MiB |

Raw: [trước](evidence/phase6/performance-before.json), [sau](evidence/phase6/performance-after.json). Baseline ALL cho thấy layout lúc gán scroll cuối tốn đáng kể; sau khi đo dùng CSS content-visibility/intrinsic size, giữ đủ 2.383 DOM card, không pagination/cắt evidence. Thay đổi gồm cả layout mới, không quy mọi cải thiện cho một thuộc tính CSS. Chưa đo FPS cuộn thật và không khẳng định mọi thao tác nhanh hơn trên mọi máy.

HTML **17,064,785 → 17,103,002 byte (+0.22%)**.

SHA-256 HTML: `9e78d08c25540b351a7ed426741260d3b120f95ceced1dbb22d1d8a70c924b26`.

## Giới hạn và Phase 7

UI session giữ trong tab khi đổi workspace; reload mở Library N5, không khôi phục graph/canvas/Lab. Layout/theme và progress/notes/mnemonics lưu riêng. Font Nhật/Việt dùng system stack offline, phụ thuộc máy. Cần usability study dài ngày và kiểm tra screen reader/bút vật lý; emulation không thay thế các đánh giá này.

N4–N1 còn nhiều nghĩa Việt thiếu; mnemonic/Bridge giữ coverage/review status cũ. 未/末 không tự được thêm mẹo khi editorial chưa có. Nhận diện real handwriting tiếp tục **thử nghiệm**, không có accuracy production mới.

Phase 7 đề xuất: từ vựng theo nguyên từ Nhật, kana/sense/usage và câu ví dụ có source/version/license để phân phối offline; quản lý spelling/kana/sense restrictions và bản Việt được thẩm định. Không suy cách đọc từ Hán Việt, chưa triển khai dữ liệu này hoặc SRS trong Phase 6.

## Commits

```text
edc6229 — docs: report Phase 6 architecture journeys evidence and performance limits
07ae35b — test: preserve Phase 0-5 regressions and verify unified offline journeys
1678f2e — fix: retain invalid layout preferences before saving a replacement
f95a96b — fix: expose sourced focus components and improve learning status contrast
96f28a6 — fix: preserve graph scroll and complete responsive workspace semantics
c6eba3a — feat: add responsive panels focus mode and accessible workspace controls
47d0e24 — feat: integrate contextual graph comparison explorer and handwriting workspaces
41087b6 — feat: introduce source application shell and unified workspace state
a987c94 — docs: audit Phase 6 journeys and capture offline UX baseline
```

Commit báo cáo/publish cuối xem trong lịch sử PR; không tự ghi hash của chính commit chứa báo cáo.
