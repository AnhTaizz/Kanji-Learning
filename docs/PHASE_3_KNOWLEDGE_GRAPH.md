# Phase 3 — Đồ thị tri thức và phân rã Kanji

Ngày kiểm tra: 2026-12-01. Nhánh `feat/phase-03-knowledge-graph` được tạo từ head Phase 2 `7e7753dd0654a5e36753e53d1c20546e5847fb05`. PR #1 và #2 còn mở, chưa merge khi xác minh baseline. PR Phase 3 nhắm vào `feat/phase-02-classification`; không thay main hoặc triển khai hosting.

Đã triển khai đồ thị SVG tương tác, truy ngược, chữ chung thành phần/bộ thủ và Kanji DNA trong file HTML offline. Node ngoài bộ lọc được mở với thông báo rõ, giữ bộ lọc thư viện khi quay lại. Có lịch sử lùi/tiến, breadcrumb, về chữ ban đầu, mở/thu nhánh, zoom/pan, chuột/cảm ứng/bàn phím và tô nét theo stroke IDs thật. Ghi chú, trạng thái và import/export dùng nguyên schema tiến độ riêng.

## Nguồn, snapshot và giấy phép

Chọn [KanjiVG](https://github.com/KanjiVG/kanjivg/tree/9b39713b8901dbd8ac7fc69d27935168e3e44553), commit `9b39713b8901dbd8ac7fc69d27935168e3e44553`, sau khi đọc [định dạng SVG](https://kanjivg.tagaini.net/svg-format.html), [biến thể](https://kanjivg.tagaini.net/variants.html) và [bộ thủ](https://kanjivg.tagaini.net/radicals.html). Nguồn có nét vector, thứ tự nét, nhóm thành phần và vị trí của glyph Nhật; không phải phân tích từ nguyên. Không dùng cấu tạo HSK làm chuẩn Nhật.

| Artifact | Kích thước / SHA-256 |
| --- | --- |
| Full codeload ZIP của commit ghim, đầu vào để chuẩn bị snapshot | 24.094.874 byte; `b3667b48ec382a69e579a84bf6edbd059cdad6469ec293c833be2a5b4f0be038` |
| [Snapshot đã chọn](../data/upstream/kanjivg.zip) | 4.613.011 byte; `be8b15acdcdaed9d0046fc30812fd786445663691935353db8f734c705d48307` |
| [Manifest](../data/upstream/kanjivg-manifest.json) | Pin, URL, checksum archive và từng SVG, quy tắc lựa chọn |

Snapshot chứa 2.650 SVG mặc định: 2.383 ký tự canonical và closure glyph đứng riêng của element/original có đúng mã Unicode. Giữ nguyên byte nguồn; không gộp dạng Nhật/Trung bằng NFKC, không tự dùng file suffix làm alias. Script `prepare_kanjivg_snapshot.py --archive <full-zip>` kiểm tra full hash và tái tạo selected ZIP tất định; đã tái tạo và đối chiếu đúng hash. Build thông thường chỉ dùng snapshot đã commit, không tải mạng/cache.

© Ulrich Apel và cộng tác viên, [CC BY-SA 3.0](licenses/KanjiVG-CC-BY-SA-3.0.txt). Snapshot giữ COPYING/README gốc. Cây occurrence và dữ liệu chuyển đổi của dự án dùng CC BY-SA 4.0, giữ ghi công, liên kết giấy phép và mô tả thay đổi. Bản HTML mang metadata/ghi công để đi cùng file offline. [DATA_SOURCES](DATA_SOURCES.md) ghi các giấy phép khác của bundle.

## Coverage thực đo

| Cấp | Canonical | Có glyph và nét | Có phân nhóm trực tiếp | Source leaf | Có cấu trúc rõ |
| --- | ---: | ---: | ---: | ---: | ---: |
| N5 | 84 | 84 | 62 | 22 | 37 |
| N4 | 169 | 169 | 158 | 11 | 136 |
| N3 | 387 | 387 | 382 | 5 | 335 |
| N2 | 398 | 398 | 388 | 10 | 347 |
| N1 | 1.345 | 1.345 | 1.335 | 10 | 1.229 |
| Tổng | 2.383 | 2.383 | 2.325 | 58 | 2.084 |

Không có canonical thiếu SVG hoặc glyph bị quarantine. **100% coverage glyph/nét không có nghĩa 100% phân rã đầy đủ**: source leaf chỉ nói nguồn không tách thêm nhóm, không khẳng định chữ độc thể về lịch sử. Trạng thái missing-source, source-leaf và context-only được phân biệt trong API/UI. N5 đã được người triển khai đọc đối chiếu toàn bộ 84 tóm tắt cây nguồn, vị trí, nét; [bản ghi rà soát](../data/n5-decomposition-review.json) là tự rà soát, chưa phải thẩm định ngôn ngữ học độc lập. Toàn bộ 84 có số nét khớp từ điển. Các chữ học sớm vẫn dùng cùng graph theo ký tự canonical, không bị giới hạn bởi cấp hay lộ trình.

Cấu trúc: 1.296 trái–phải, 631 trên–dưới, 155 bao một phần theo cặp nyo/tare đối ứng, 2 trên–giữa–dưới; 299 chưa phân loại. Chỉ gán khi các nhóm có nhãn vị trí rõ và tạo partition nét đầy đủ, không giao nhau. Không suy bao kín từ kamae hoặc suy single từ source leaf. Bộ lọc Phase 2 dùng các gán này, có regression trên dữ liệu thật.

| Thực thể / quan hệ | Số lượng |
| --- | ---: |
| Node canonical | 2.383 |
| Component đầy đủ ngoài JLPT | 383 |
| Node variant theo ngữ cảnh | 1.870 |
| Node fragment theo ngữ cảnh | 1.748 |
| Node bộ thủ | 214 |
| Tổng node | 6.598 |
| Glyph context | 2.650 |
| Occurrence, gồm root | 16.460 |
| HAS_COMPONENT theo occurrence | 13.810 |
| HAS_RADICAL từ điển | 2.383 |
| RADICAL_VARIANT từ điển | 3 |
| Tổng cạnh có kiểu lưu/khởi tạo | 16.196 |
| Đường nét vector | 27.027 |

SHARED_COMPONENT được tính động từ reverse index, không materialize mọi cặp chữ. Số cạnh trên không phải số cặp canonical duy nhất: một thành phần xuất hiện nhiều lần hoặc trong nhiều context có các cạnh riêng. Node canonical được tái sử dụng, không nhân bản record. Âm Hán Việt của component ngoài JLPT lấy từ KANJIDIC2 đúng ký tự khi có; thiếu nghĩa Việt được báo rõ, không dùng nghĩa Anh làm fallback.

## Bảo toàn ngữ cảnh và trường hợp phức tạp

Mỗi occurrence giữ parent/context, ID, node vật lý, vị trí, group ID/path, raw attributes, stroke IDs và evidence locator. Parser ghép `part` không liên tục theo `number`/chuỗi part, giữ các occurrence lặp. `partial`, `variant`, `original`, `radical`, `phon` được lưu nguyên; phon không tạo cạnh ngôn ngữ học. Variant/fragment dùng node ngữ cảnh, không giả làm ký tự đầy đủ.

- 語 → 言 + 吾; trong context 語, 吾 → 五 + 口. Cây 五 → 二 trong context này không có nhánh 一 như dạng 吾 đứng riêng. UI giữ cây gốc; “Xem dạng độc lập” là thao tác rõ ràng.
- 明 → 日 + 月. 林 có hai occurrence 木. 森 → 木 + 林, rồi 林 → hai 木: DNA có ba 木 mà không flatten/hardcode nguồn.
- 五 có một occurrence 二 gồm nét s1 và s4, không đếm part1/part2 thành hai 二.
- 哥 có hai chuỗi 丁 không có number, vẫn giữ hai occurrence độc lập. Fixture 圖 kiểm tra hai 囗 có number và các part tách rời; 圖 không được thêm vào canonical chỉ vì là fixture.
- 巨 có các wrapper đồng phạm vi: giữ nhóm gốc và alternate annotation, tránh self-edge giả. 慈/農 kiểm tra partial, part chưa đủ và nét giao nhau.

Các fixture là SVG nguyên byte có manifest checksum, không phải ví dụ tự dựng làm dữ liệu sản phẩm. Validator từ chối ID trùng, dangling reference, self-edge, chu trình, sai parent/multiple-parent, occurrence không tới được và tham chiếu nét/group sai. Cây occurrence trong glyph được kiểm tra riêng; không nối đệ quy vô hạn các định nghĩa ký tự độc lập.

[Coverage](../data/graph-coverage.json) và [danh sách vấn đề theo glyph](../data/graph-issues.json) ghi 252 nhóm anh em giao nét, 6 wrapper đồng phạm vi, 9 chuỗi part chưa đủ. Có 198 occurrence partial, 1.906 variant và 633 split; các tập có thể giao nhau. Nét vẫn giữ nguyên, UI giải thích phần giao nhau; default reverse bỏ partial/incomplete thay vì khẳng định chứa trọn ký tự. Không loại bỏ âm thầm nhóm bất thường.

Chín số nét KANJIDIC2/KanjiVG khác nhau: 謎 16/17, 餌 14/15, 僅 12/13, 餅 14/15, 遜 13/14, 遡 13/14, 葛 11/12, 賭 15/16, 牙 5/4. Giữ nguyên cả hai nguồn, cảnh báo trên hình vector; bộ lọc số nét vẫn dùng trường từ điển. Chưa phân xử từng khác biệt. Không tạo PHONETIC_COMPONENT/SEMANTIC_COMPONENT hoặc kết luận từ nguyên.

## Offline, kích thước và hiệu năng

HTML Phase 2 tại `7e7753d`: **4.596.475 byte**; Phase 3: **24.700.845 byte** (24,70 MB thập phân; tăng 20.104.370 byte, khoảng 5,37 lần). Phần tăng giữ nét, raw groups và cây ngữ cảnh cho khả năng kiểm chứng; chưa nén dữ liệu runtime. Quyết định giữ JSON trực tiếp dựa trên benchmark hiện tại, tránh thêm dependency giải nén. Không HTTP/CDN/fetch runtime, người học chỉ mở file bằng trình duyệt.

Chrome headless 158.0.8127.38 trên máy phát triển, mở `file://` với profile cô lập; [benchmark JSON](evidence/phase3/graph-benchmark.json):

| Thao tác | Mẫu | Median | P95 / max |
| --- | ---: | ---: | ---: |
| File → thẻ học sẵn sàng | 1 | 998 ms | — |
| Parse JSON | 1 | 184,5 ms | — |
| Dựng index | 1 | 121,9 ms | — |
| Render graph | 16 | 1,2 ms | 4,5 ms |
| Chuyển node | 14 | 2,0 ms | 3,2 ms |
| Mở/thu nhánh | 2 | 4,5 ms | 4,5 ms |

Các số thao tác graph đo JavaScript + cập nhật DOM, không phải thời gian paint hoàn chỉnh hay cam kết trên mọi thiết bị; mẫu mở nhánh còn nhỏ. Mặc định tối đa 28 node cấu tạo, 18 chữ liên quan, DNA 100 node. Không dựng toàn bộ 2.383 chữ cùng lúc. Cần đo máy di động yếu trước khi thêm dữ liệu lớn hơn.

## Kiểm thử đã chạy

| Kiểm thử | Kết quả |
| --- | --- |
| `python tests/validate_data.py` | PASS: nguồn, schema, bundle/HTML đồng bộ, graph validation |
| `python tests/classification_data.py` | PASS: taxonomy và ánh xạ Unicode |
| `python tests/graph_data.py` | PASS: fixture thật, context/part/partial/variant, mutation rejection, coverage/N5 |
| `python tests/rebuild.py` | PASS: fresh rebuild chặn socket, không cache, byte-identical; curated giữ qua rebuild; checksum/promotion protection |
| `node tests/classification.cjs` | PASS 19/19 |
| `node tests/graph.cjs` | PASS 18/18 |
| `node tests/browser.cjs` | PASS 31/31 |
| `node tests/classification-browser.cjs` | PASS 21/21 |
| `node tests/graph-browser.cjs` | PASS 26/26 |

Browser tests bao gồm file offline lần đầu, context nhiều tầng/độc lập, component ngoài JLPT, ngoài bộ lọc, lịch sử/breadcrumb, expand/collapse, tô đúng nét, các mode, giới hạn node, bộ thủ riêng, trạng thái source leaf/missing/empty, chuột/zoom/pan, chọn node cảm ứng giả lập, bàn phím/focus, sáng/tối, desktop/tablet/mobile, ghi chú/trạng thái và import/export. Không lỗi console hoặc HTTP runtime trong các phiên test. Test dùng tiến độ tổng hợp/profile tạm, không dùng dữ liệu cá nhân. Evidence JSON và ảnh nằm tại [evidence/phase3](evidence/phase3).

![Đồ thị desktop](evidence/phase3/graph-desktop.png)

![Đồ thị mobile](evidence/phase3/graph-mobile.png)

Ảnh [dark](evidence/phase3/graph-dark.png) và [tablet](evidence/phase3/graph-tablet.png) bổ sung kiểm tra responsive. Desktop/mobile đã xem trực quan. NOT RUN: Firefox/WebKit, cảm ứng/bút thật, kiểm nghiệm ngôn ngữ học độc lập, độ bền lưu trữ lâu dài trên mọi trình duyệt. Không gọi những mục này là PASS.

## Giới hạn và Phase 4

KanjiVG có nhãn vị trí/variant chưa đồng nhất, nhóm giao nét và part chưa đủ; source leaf không phải kết luận chữ độc thể. 299 cấu trúc chưa gán và nghĩa Việt đa số N4–N1/component còn thiếu. Reverse hình dạng khớp physical element chính xác, không tự hợp nhất theo original; partial/incomplete bị bỏ mặc định nên kết quả là bảo thủ. Không có từ nguyên hay vai trò biểu âm/biểu nghĩa được xác minh. File 24,70 MB phù hợp kiểm tra hiện tại nhưng vẫn là chi phí tải/sao chép và bộ nhớ cần theo dõi.

Phase 4 đề xuất Component Explorer, Radical Explorer, Kanji Families có chứng cứ và tìm bằng nét chuột/ngón tay/bút; vẽ component rồi truy các chữ chứa nó. [Kanji Canvas](https://github.com/asdfjkl/kanjicanvas) là hướng client-side đáng thử. [Giấy phép mã](https://github.com/asdfjkl/kanjicanvas/blob/master/LICENSE.TXT) có điều khoản kiểu MIT kèm backlink; quyền và provenance `ref-patterns.js` phải kiểm tra riêng, chưa được coi là đã thông qua chỉ vì mã có license. Có thể thử tự tạo mẫu từ nét KanjiVG và đánh giá độ chính xác/ShareAlike. Chỉ nghiên cứu/roadmap trong Phase 3; chưa nhập thư viện, mẫu nhận diện hay triển khai handwriting. Không cần backend, GPU hoặc API AI.

Commit tính năng: `ec7d2b6` — contextual KanjiVG knowledge graph và recursive DNA. Báo cáo/ảnh/evidence nằm trong commit bàn giao tiếp theo; mã commit bàn giao và URL stacked PR được cung cấp trong phần bàn giao cuối cùng. Baseline đầy đủ đã ghi đầu báo cáo.
