# Phase 10.1 — Trải nghiệm học Kanji

Baseline PR [#11](https://github.com/AnhTaizz/Kanji-Learning/pull/11), head `18cc81f9dc5782a348450774994221362f53ada7`; nhánh `feat/phase-10.1-learner-experience`. PR bàn giao: [#12](https://github.com/AnhTaizz/Kanji-Learning/pull/12). Stacked vào `feat/phase-10-final-polish`; không merge, sửa main hoặc deploy.

## Học chữ và học từ

On/Kun tách thành hai vùng kana 22px desktop, 20px mobile. Âm có mapping tự rà soát là nút lọc từ; âm chưa đủ căn cứ vẫn hiện từ điển và không mở một tập từ suy đoán. Giữ okurigana. Tổng quan có tối đa 5 entry khác nhau, ưu tiên nghĩa Việt, mapping tới âm của chữ, priority/nf đúng dạng JMdict; priority không phải cấp JLPT của từ. Nếu nguồn có ít hơn 3 entry, chỉ hiển thị những gì có thật. Bộ thủ/số nét/nhóm đặt sau từ và mặc định thu gọn. Chuyển chữ đưa detail lên đầu; lựa chọn tab vẫn giữ.

Tra **動物園 → どうぶつえん → Vườn thú**, Hán Việt **Động vật viên**; từng chữ 動–Động–ドウ, 物–Vật–ブツ, 園–Viên–エン. Nhấp một chữ để xem từ khác chứa nó và mở graph chính xác. Không giới hạn Hán Việt từng chữ ở 18 mục Bridge; các mục Bridge biên soạn vẫn giữ riêng. Nghĩa Nhật lấy sense cả từ, không ghép từ nghĩa Kanji hoặc Hán Việt. Chỉ mapping editorial mới hiện kana từng chữ; biến âm dùng âm thực trong từ và nhãn âm gốc khi khác. 今日・大人・明日 không tách. Mobile mở từ đưa inspector vào vùng nhìn ngay; câu ví dụ vẫn truy cập được bằng cuộn.

Thêm **42 dòng nghĩa Việt**, **13 form mapping** và ba entry từ full JMdict đã ghim cho 授業・授ける・授かる; các từ còn lại trong yêu cầu vốn đã có ở subset. Phiên bản, locators, transformations, licenses, checksum inputs và vấn đề chức danh nằm trong [ledger](../data/learner-experience-review.json) và [nguồn](DATA_SOURCES.md). Chỉ self-review, **independent linguistic review NOT RUN**.

| Coverage | Phase 10 → 10.1 |
|---|---:|
| Kanji có nghĩa Việt | 2.383 → 2.383 |
| Complete lexical entries / senses | 3.290 / 6.887 → 3.293 / 6.892 |
| Sense có nghĩa Việt | 525 → 567 |
| Sense còn thiếu Việt | 6.362 → 6.325 |
| Form mapping editorial / candidate / unresolved | 33 / 1.400 / 4.918 → 46 / 1.399 / 4.909 |
| Câu / linked targets N5, N4 | 243 / 84, 169 → giữ nguyên |
| Eligible practice cards | 23.239 → 23.427 |

Toàn bộ **23.239 key/signature cũ giữ nguyên**; chỉ thêm 188 bài đủ eligibility. Không tạo review giả, chuyển lịch hoặc thay store/scheduler/codec/archive. Canonical Kanji, graph/physical occurrence/nét nguồn, 18 Bridge và câu cũ deep-equal baseline.

## Graph và các workspace

Graph mặc định rộng 76% workspace trên context mới, tự thu sidebar; khi về Thư viện khôi phục lựa chọn sidebar của người dùng. Kích thước node mặc định 192×128px không phụ thuộc tổng chiều cao cây. Tăng độ sâu không tự fit/shrink; kéo nền hoặc dùng con lăn để khám phá, zoom giữ điểm dưới con trỏ. **Căn về chữ** đưa root về giữa ở scale 1; **Xem toàn bộ** mới thu toàn graph vào khung. Fit All có thể làm chữ nhỏ, nhất là mobile; có thể zoom trở lại để đọc. Camera giữ đúng khi suspend/resume, resize và fullscreen. Context-specific occurrence, lịch sử, expand/collapse và tô nét nguồn được giữ.

Thử cây nguồn **万: 2 node, 年: 4, 歌: 10**, và graph truy ngược **木: 25 node**; độ sâu 4 với 語. Snapshot hiện không có cây decomposition canonical >20 node ở độ sâu 4; trường hợp >20 dùng quan hệ truy ngược thực, không thêm node giả. Truy ngược/liên quan giới hạn 24 peer thay 18; decomposition vẫn tối đa 28, DNA vẫn 100. Metadata kỹ thuật không render trên vùng học.

Compare giữ glyph lớn và tô bốn nét thực ở 未/末. Focus mặc định thu sidebar, giữ nút ẩn/hiện đáp án. Handwriting Top 10 dùng card gọn, không debug/rank score, vẫn nhãn thử nghiệm. Explorer giữ nhiều thành phần, số lần xuất hiện, AND/OR và phân biệt bộ thủ/hình dạng. Reading ưu tiên kana/nghĩa/Hán Việt; Practice giữ câu hỏi/đáp án nổi bật. Mobile hiện điều hướng thành ba hàng nút; page không tràn ngang, các tab riêng vẫn cuộn ngang có chủ đích.

## Kiểm thử và ảnh đã tự xem

**PASS 270 browser checks** (252 kế thừa + 18 kiểm thử trải nghiệm mới, 15/15 browser suites gồm contrast 10/10 và native fullscreen Chrome), **PASS 188 API checks** (177 kế thừa + 11 kiểm thử mới, kèm `graph-hardening.cjs` và `bundle-codec.cjs`, tổng 16/16 API suites), **PASS 9/9 data suites** và fresh deterministic offline rebuild (`rebuild.py`). [Data](evidence/phase10.1/quality-gates-data.json), [API](evidence/phase10.1/quality-gates-api.json), [Browser](evidence/phase10.1/quality-gates-browser.json).

Đã mở HTML bằng Playwright với `file://`, offline và context riêng, không dùng profile/tiến độ thật. Tám workspace được chụp tại **1366×768, 1440×900, 1920×1080 và 390×844**. Agent đã tự xem contact sheets của cả 32 ảnh, rồi xem ảnh nguyên kích thước cho graph, Focus, Practice, 動物園 mobile/dark và missing Vietnamese. [Danh sách ảnh/kiểm tra UX](evidence/phase10.1/learner-experience-browser.json), [biên bản tự xem](evidence/phase10.1/visual-review.json), [desktop 1366](evidence/phase10.1/review-contact-1366.jpg), [1440](evidence/phase10.1/review-contact-1440.jpg), [1920](evidence/phase10.1/review-contact-1920.jpg), [mobile](evidence/phase10.1/review-contact-mobile.jpg), [học 動物園 mobile](evidence/phase10.1/mobile-reading.png), [graph Fit All mobile](evidence/phase10.1/mobile-graph-fit.png).

Đã đọc bản vá người dùng `kanji_learner_ux_patch.py`, chạy `plan()` và syntax checks trên bản sao baseline cô lập: [receipt](evidence/phase10.1/patch-review.json). Không chạy `--apply` lên working tree đang sửa. Bổ sung lọc âm, liên kết từ khác qua chữ, curation nguồn, camera giữ tọa độ và nhãn missing-data; không nhận nguyên bản đề xuất chưa browser-test làm sản phẩm.

**NOT RUN:** Firefox/WebKit, screen reader, thiết bị touch/stylus thật và thẩm định ngôn ngữ độc lập. Handwriting trong test là source-derived synthetic replay, **0 mẫu thật**. Các giới hạn storage 3 MiB, archive/backup đầy đủ và một tab ghi giữ từ Phase 10; Phase 10.1 không đo lại benchmark history dài hoặc tuyên bố khắc phục latency đó. [Hướng dẫn sao lưu](HUONG_DAN_HOC_VA_SAO_LUU.md).

HTML **21.492.074 → 21.515.785 byte (+23.711 byte, +0,11%)**. SHA-256: `c6188eaaa08a4cbd46068af222339350651b292ab8695b845f4753b3be84a4a3`. Một file offline duy nhất, không xóa evidence hoặc dữ liệu nguồn.

Tái kiểm: đặt `KANJI_EVIDENCE=docs/evidence/phase10.1`, chạy `node tests/final.cjs --api`, `--browser`, `--data` (bao gồm rebuild). Build bằng Python MinGW 3.9.13 như baseline; người học không cần cài Python hoặc Node. [Backlog còn mở](KNOWLEDGE_QUALITY_BACKLOG.md). Sau khi review, giữ thứ tự stacked PR cũ → #11 → Phase 10.1, kiểm lại base/head và gates sau mọi conflict resolution; chưa thực hiện merge.
