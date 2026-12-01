# Audit và chất lượng dữ liệu — Phase 0 & 1

Báo cáo này giữ lịch sử audit Phase 0–1. Kết quả hiện tại về graph/cấu trúc nằm ở [Phase 3](PHASE_3_KNOWLEDGE_GRAPH.md); explorer, đóng gói lossless và nhận diện thử nghiệm nằm ở [Phase 4](PHASE_4_COMPONENT_HANDWRITING.md). Benchmark recognition tách template/synthetic và chữ viết tay thật NOT RUN, không thay thế thẩm định ngôn ngữ học.

Phase 5 bổ sung [báo cáo so sánh/mnemonic/Bridge](PHASE_5_COMPARISON_MNEMONICS.md) và `data/learning-coverage.json`. Các diễn giải Việt ngắn trong lớp học tập không tự nâng canonical N4–N1 thành đủ nghĩa hoặc đã thẩm định độc lập.

Audit baseline `8682eabf7eed476729a0de04ef2f78ab5c98ef13`, ngày 2026-11-30. Working tree ban đầu sạch; `main` và `origin/main` cùng baseline, đã fetch lại trước khi công bố branch. Thay đổi trên `feat/phase-01-vietnamese-data-foundation`, không merge main.

## Kết quả audit baseline

Baseline tải năm JSON Kanji từ OpenJLPT và hai JSON HSK qua CDN/raw GitHub `@main`. Không ghim phiên bản, không có dữ liệu nhúng. Các số dưới đây được **tái hiện phép join baseline trên snapshot nguồn đã ghim**, không phải ảnh chụp cache lịch sử của người học. Chi tiết snapshot/hash và từng chữ thiếu nằm trong [coverage.json](../data/coverage.json).

- Thực tế 2.383 chữ, đúng 84/169/387/398/1.345 theo N5–N1; **0 ký tự trùng giữa các cấp**. Không mặc định số hiển thị cứng trên UI là bằng chứng.
- `renderList()` dùng `h?.sinoViet || k.meanings?.[0] || k.level`. Đây là nguyên nhân 間/東/入/気/無/木 có thể hiện nghĩa Anh. Flashcard cũng fallback `h?.meaningVi || k.meanings`.
- `hskByChar` chỉ join đúng ký tự, không map giản/phồn/Nhật. Có 443 khớp; khác glyph làm giảm coverage. Tuy nhiên khớp ký tự không bảo đảm cùng nghĩa: nghĩa/mnemonic/phân rã HSK là tiếng Trung, không được dùng như kiến thức Nhật đã xác minh.
- Không có schema chuẩn, validation, provenance theo trường hoặc snapshot nguồn. Bộ thủ chính OpenJLPT và phần tử `radicals` trong HSK đang nằm ở các lớp khác nhau nhưng UI dễ khiến người học hiểu là cùng dữ liệu phân tích.
- Tiến độ version 1 theo ký tự trong `kanji-n5n1-workspace-v1`, note lưu mỗi lần nhập; theme dùng khóa riêng, hỗ trợ `known` bản N5 cũ. Kiến thức tải về lưu ở `kanji-data:*`.
- Cache chỉ dùng sau khi thử các URL mạng; mở offline lần đầu không được, lần sau phụ thuộc cache đầy đủ/localStorage và có thể chờ lỗi mạng. Không có bảo đảm offline độc lập.
- Search gộp chữ, kana, nghĩa Anh, dữ liệu HSK và bộ thủ. `norm()` thay `đ` trước lowercase nên chữ `Đ` hoa không được chuẩn hóa đúng. Search tiếng Việt phụ thuộc dữ liệu HSK.
- Khi đổi trạng thái trong bộ lọc trạng thái, chi tiết có thể giữ chữ đã rời danh sách. Nhánh danh sách rỗng return trước cập nhật thống kê. Clear search không đồng bộ lại lựa chọn.
- Flashcard rỗng theo bộ lọc tự đổi sang toàn bộ chữ; khi hết deck xây lại từ currentList nên phạm vi ôn có thể thay đổi. Keyboard có thể chuyển chữ nền khi dialog mở.
- Import gộp trực tiếp từng entry không kiểm tra status/note, có thể ghi dở dang; import `known` làm mất note. JSON localStorage lỗi không có quy trình khôi phục an toàn. Theme button thiếu dấu Việt, nút xuất/nhập bị giấu ở một số kích thước.
- Footer có liên kết CC nhưng thiếu bản NOTICE upstream, phiên bản nguồn và attribution EDRDG đầy đủ. Bổ sung nguồn và giấy phép tại [DATA_SOURCES](DATA_SOURCES.md).

## Coverage trước và sau

Các ô là **số bản ghi có dữ liệu**, không phải số bản ghi được chuyên gia thẩm định. “Cách đọc” = có ít nhất một On hoặc Kun; “cấu tạo” baseline = có thành phần HSK và không `monolithic`. “Thiếu” = thiếu ít nhất một trường bắt buộc (Hán Việt/nghĩa Việt/nghĩa ngắn sau chuẩn hóa/số nét/bộ thủ/cách đọc). Tất cả số tính bằng script từ dữ liệu thực tế.

Baseline: nghĩa Việt, cấu tạo và mẹo nhớ sau đây là **tham khảo HSK tiếng Trung, chưa kiểm chứng cho tiếng Nhật**.

| Cấp | Tổng | Hán Việt | Nghĩa Việt (HSK) | Cách đọc | Số nét | Bộ thủ | Cấu tạo (HSK) | Mẹo nhớ (HSK) | Từ ghép | Thiếu |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| N5 | 84 | 57 | 57 | 84 | 84 | 84 | 38 | 57 | 84 | 27 |
| N4 | 169 | 91 | 91 | 169 | 169 | 169 | 78 | 91 | 169 | 78 |
| N3 | 387 | 136 | 136 | 387 | 387 | 387 | 131 | 136 | 387 | 251 |
| N2 | 398 | 62 | 62 | 398 | 398 | 398 | 56 | 62 | 395 | 336 |
| N1 | 1.345 | 97 | 97 | 1.345 | 1.345 | 1.345 | 89 | 97 | 798 | 1.248 |

Sau: chỉ tính **trường chuẩn cho tiếng Nhật**. 443 tham khảo HSK và toàn bộ bản ghi OpenJLPT gốc được bảo toàn riêng, nên số 0 cấu tạo/mẹo nhớ không có nghĩa đã xóa dữ liệu gốc.

| Cấp | Tổng | Hán Việt | Nghĩa Việt | Nghĩa ngắn | Cách đọc | Số nét | Bộ thủ | Cấu tạo | Mẹo nhớ | Từ ghép | Thiếu |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| N5 | 84 | 84 | 84 | 84 | 84 | 84 | 84 | 0 | 0 | 84 | 0 |
| N4 | 169 | 169 | 0 | 0 | 169 | 169 | 169 | 0 | 0 | 169 | 169 |
| N3 | 387 | 387 | 0 | 0 | 387 | 387 | 387 | 0 | 0 | 387 | 387 |
| N2 | 398 | 398 | 0 | 0 | 398 | 398 | 398 | 0 | 0 | 395 | 398 |
| N1 | 1.345 | 1.343 | 0 | 0 | 1.345 | 1.345 | 1.345 | 0 | 0 | 798 | 1.345 |

N5 đạt 100% coverage các trường bắt buộc, **0 trùng**, **0 thiếu không báo cáo**, **0 fallback Anh trên thẻ/flashcard**. Nghĩa Việt N5 là bản dịch của dự án, **0/84 bản được thẩm định tiếng Việt độc lập**; đủ trường không đồng nghĩa “Gold đã kiểm chứng hoàn toàn”. N4–N1 chưa có nghĩa Việt chuẩn trong lần nhập này. Hai chữ N1 **剝** và **𠮟** thiếu âm `vietnam` trong snapshot; không tự mượn âm từ biến thể.

On/Kun nhập đầy đủ theo snapshot KANJIDIC2, giữ cả dấu chấm và dấu nối. N5 **電, 校** không có Kun được nguồn liệt kê; UI ghi rõ. Hai ngoại lệ kana ngoài N5: 粉 `デシメートル` → `でしめーとる`, 志 `シリング` → `しりんぐ`; chỉ đổi hệ chữ, giữ bản gốc trong `readingTransformations`. Không tự bổ sung cấu tạo, vai trò biểu âm/biểu nghĩa, biến thể hoặc mẹo nhớ để đạt chỉ tiêu.

Ví dụ hiển thị đã kiểm tra: **間 — Gian — Khoảng, ở giữa; 東 — Đông — Phía đông; 入 — Nhập — Vào, đưa vào; 気 — Khí — Tinh thần, khí; 無 — Vô — Không có; 木 — Mộc — Cây, gỗ**. Âm từ KANJIDIC2; nghĩa là diễn giải Việt của nghĩa tiếng Nhật trong nguồn, chờ thẩm định độc lập.

## Kiểm thử thực tế

PASS — `python tests/validate_data.py`: schema, duy nhất ký tự/ID, thiếu tiếng Việt được báo cáo, hệ kana, tính hợp lệ số nét/bộ thủ, nguồn theo trường, coverage từng cấp, reference component, bản JSON/runtime nhúng đồng bộ. Đã so trực tiếp tất cả âm Hán Việt, On/Kun, dấu okurigana, số nét và số bộ với XML KANJIDIC2 đúng hash; nghĩa Anh và từ ghép bảo toàn theo nguồn. Negative tests từ chối ký tự trùng và reference cấu tạo không tồn tại. Kiểm tra concordance nguồn sẽ báo NOT RUN nếu clone mới chưa có snapshot trong `.work`.

PASS — `node --check scripts/workspace.js`, `node --check tests/browser.cjs`; `git diff --check`.

PASS — **29/29 kiểm tra Chromium bằng Playwright**, mở trực tiếp `file://` trong profile tạm, với context offline. [Kết quả máy đọc được](evidence/browser-results.json) ghi browser version và từng case. Các case gồm:

- Mở lần đầu offline, không cache/HTTP; 84 thẻ N5 đầy đủ bốn trường và chuyển N5–N1/ALL đúng số lượng.
- Tìm Kanji, Hán Việt có/không dấu, chữ `Đ` hoa, nghĩa Việt và kana có okurigana; chọn chi tiết, sort nét/ký tự, selection theo filter.
- Đổi trạng thái, ghi chú có tiếng Việt và ký tự HTML, refresh giữ dữ liệu, export/import round trip.
- Gộp tiến độ hiện tại, chữ ngoài danh sách và metadata bản ghi; import `known` không xóa note; JSON cấu trúc sai/status sai/version lạ bị từ chối nguyên khối.
- Di chuyển dữ liệu N5 cũ mà giữ khóa gốc; giữ nguyên JSON lưu lỗi, sao lưu recovery trước khi nhập khôi phục; localStorage bị chặn vẫn học được và hiện cảnh báo.
- Flashcard theo bộ lọc, lật thẻ/chấm trạng thái, không tự lấy tất cả khi bộ lọc rỗng, đóng Escape/khôi phục focus.
- Sáng/tối, refresh giữ theme, nghĩa Việt thiếu ở N4 được báo rõ, mobile 390px không tràn ngang trang.
- Không có lỗi JavaScript `pageerror` hoặc `console.error` trên phiên chính; không có HTTP request từ app đã sửa.
- Chụp baseline bằng đúng mã git ban đầu và response nguồn đã ghim trong profile riêng; ảnh trước là tái hiện có kiểm soát, không phải ảnh lịch sử người học.

FAIL còn mở: **0** trong bộ kiểm tra đã chạy. Một lần chạy đầu có assertion flashcard dùng query `木`, vốn cũng khớp bộ thủ của 本; đã sửa test dùng `Cây, gỗ` và chạy lại toàn bộ. Đây không phải lý do thay đổi hành vi tìm kiếm đúng.

NOT RUN: Firefox/WebKit; full-screen qua browser chrome thật (headless không đại diện); độ bền lưu trữ qua nâng cấp trình duyệt/đổi máy; thẩm định ngôn ngữ Việt độc lập. Không đánh dấu các mục này PASS.

Ảnh đã xem kiểm tra bố cục: [trước](evidence/before.png), [sau — sáng](evidence/after-light.png), [sau — tối](evidence/after-dark.png), [mobile](evidence/after-mobile.png). File screenshot và dữ liệu kiểm thử dùng profile tổng hợp, không chứa tiến độ thật.

## Giới hạn và rủi ro hồi quy

HTML ~4,3 MB vì dữ liệu đã nhúng, gồm tham khảo gốc; hiển thị ALL tạo 2.383 nút DOM, có thể chậm trên thiết bị yếu. Chưa tối ưu đồ thị, virtual list hay SRS trong Phase 0–1. Font Nhật dùng font hệ thống để không cần tải mạng. Dữ liệu nguồn có thể chứa âm hiếm; không coi thứ tự nguồn là tần suất đọc.

Nghĩa ngắn không liệt kê tất cả nghĩa trong mọi ngữ cảnh; từ ghép mới có mặt chữ, chưa có đọc/nghĩa Việt theo từng từ. Gỡ HSK khỏi tri thức chuẩn làm lộ thiếu hụt N4–N1 có chủ ý; phần tham khảo vẫn xem được. Chưa có quan hệ cấu tạo chuẩn nên không tuyên bố đã có Knowledge Graph. Khi di chuyển đường dẫn HTML, vùng lưu `file://` tùy trình duyệt; sao lưu bằng export trước khi chuyển.

Phase 2 nên dùng nhóm đa chiều theo [ROADMAP](../ROADMAP.md), bắt đầu bằng dữ liệu có sẵn và nhóm chủ đề Việt được duyệt trên N5; giữ tiến độ ngoài tri thức. Thẩm định bản dịch N5 và chọn nguồn phân rã Nhật có giấy phép phù hợp trước khi xây phân loại dựa trên cấu tạo.
