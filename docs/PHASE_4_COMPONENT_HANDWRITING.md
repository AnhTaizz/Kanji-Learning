# Phase 4 — Component Explorer, họ hình dạng và tra chữ viết tay

Ngày bàn giao: 2026-12-01. Nhánh `feat/phase-04-component-handwriting` bắt đầu từ head PR #3 đã xác minh `8bc87ac99b7b366a33d7e2f664bd06c8f75d7281`. PR #1, #2, #3 đều mở/chưa merge khi kiểm tra. Stacked PR Phase 4 nhắm vào `feat/phase-03-knowledge-graph`; không sửa main, merge, deploy hoặc triển khai Phase 5.

Đã có Component Explorer, Radical Explorer, họ hình dạng, canvas/Top 10 và Recognition Lab trong cùng file HTML offline. **Nhận diện vẫn thử nghiệm: quality gate chữ viết tay thật chưa đạt kiểm chứng, C = NOT RUN**, không gọi là production-ready. Canonical 2.383 chữ, 2.650 glyph, 6.598 node, 16.460 occurrence và 27.027 path của Phase 3 được giữ nguyên. Không mất dữ liệu curated/tiến độ/ghi chú.

## Hardening Phase 3 và đóng gói

Tái hiện lỗi `occurrenceTree('森', {maxNodes:1})`: bản cũ bỏ nhánh nhưng root không báo truncated. Đã bổ sung `omittedChildren` và lan truyền truncated từ con lên root, cả giới hạn depth/node. DNA báo rõ giới hạn 100 nhóm/12 tầng khi cắt; chọn subtree để xem riêng. Regression có các cap 1/2/3/4, depth 0, cap 0 và node không tồn tại. Các kiểm tra cũ về ngữ cảnh 語/吾, physical identity, part/split/repetition, partial/variant, source leaf/missing, reverse, self-edge/cycle và bounds tiếp tục đạt.

[Profile dung lượng](evidence/phase4/data-profile.json) chia **độc quyền** canonical JSON 24.597.272 byte:

| Nhóm | Byte |
| --- | ---: |
| Canonical core | 2.610.196 |
| Legacy references | 877.445 |
| Evidence/provenance canonical | 1.211.400 |
| Projection components canonical | 866.487 |
| Component nodes | 1.018.565 |
| Raw SVG groups | 3.302.275 |
| Occurrence trees / segments / evidence | 9.963.009 |
| Stroke paths | 3.649.108 |
| Metadata glyph | 713.839 |
| Metadata bundle khác | 208.152 |
| Phần bao/tên trường còn lại (residual) | 176.796 |

Raw groups giữ hierarchy nguồn; occurrence giữ cây logic/context và stroke references; segments giữ annotation nguồn khi ghép part/wrapper; canonical projection trỏ occurrence trực tiếp. Những lớp này lặp ID/thuộc tính vì phục vụ kiểm chứng khác nhau. Chẩn đoán chồng lấp: key object chiếm 9.258.981 byte; long strings lặp dư 636.906 byte. Không cộng các chẩn đoán này vào bảng trên.

Chọn **object-tuples-v1 lossless**: tên trường dùng bảng shape, object/array dùng tuple có tag. Canonical JSON ở repo không bị compact/xóa trường; giải mã Python và JavaScript deep-equal toàn bộ object, kể cả legacy, raw groups, segments, stroke IDs và evidence. Bộ giải mã giữ own property `__proto__` an toàn, tái sử dụng shape để tránh property dictionary tăng heap. Không dùng eval, CDN hoặc dependency giải nén. Gzip canonical thử được 3.065.269 byte nhưng chưa dùng để giữ tải đồng bộ/khả năng tương thích đơn giản. Packed canonical còn 15.408.747 byte; runtime JavaScript hiện 108.328 byte. [Profile baseline](evidence/phase4/data-profile-baseline.json) giữ số đo trước tính năng.

## Component Explorer

Thư viện phân biệt canonical, component đầy đủ ngoài JLPT, bộ thủ, variant và fragment ngữ cảnh; không coi 6.598 node là các chữ độc lập có thể viết. Có preview vector của nhóm nét fragment/variant, Hán Việt/nghĩa Việt khi có, số nét nguồn, số chữ có occurrence, khả năng tách tiếp và source/context. Tìm bằng ký tự/Hán Việt/tên bộ, lọc loại và khoảng nét; paging 60 mục tránh tạo toàn bộ DOM cùng lúc.

Truy vấn AND/OR, occurrence tối thiểu 1–10, trực tiếp/mọi tầng, partial opt-in, vị trí có nguồn và tùy chọn nhóm nét độc lập. Minimum count dùng tập occurrence rời nét tối đa, tránh đếm part/wrapper hoặc nhóm giao nhau thành nhiều bản. Khi cần độc lập giữa nhiều tiêu chí, tìm witness rời nét thực sự; không loại nhầm vì một cách chọn occurrence khác bị giao. Test gồm một fixture giao nét mà greedy sẽ đếm thiếu, tách khỏi dữ liệu sản phẩm.

Đã kiểm tra 日+寺 → 時; 言+吾 → 語; 日+月 → 明; hai 木 có 林, ba 木 có 森 ở mọi tầng nhưng không ở tầng trực tiếp. Cây thật 森 → 木+林 được giữ, không hardcode ví dụ. Ngữ cảnh lồng nhau được báo; có thể kết hợp JLPT/tần suất/trạng thái và tùy chọn áp dụng toàn bộ bộ lọc thư viện (gồm search/nét/chủ đề…). Kết quả hiện tối đa 120 chữ, báo tổng và evidence stroke IDs/locator; click mở đúng chi tiết/graph và tô union các nét khớp. Nút quay lại giữ criteria, chế độ và bộ lọc.

## Radical Explorer và họ chữ

214 bộ thủ duyệt theo số, nét nguồn, Hán Việt; giữ những metadata còn thiếu từ Phase 2, không mượn âm/nghĩa từ glyph khác. Hai kết quả tách riêng: **được từ điển xếp dưới bộ** (KANJIDIC2) và **có đúng hình dạng** (KanjiVG). Các variant 氵/忄/亻 có nguồn riêng, không tự hợp nhất physical identity với 水/心/人. Ví dụ 休 chứa 木 nhưng không thuộc bộ 木 theo từ điển; regression kiểm tra khác biệt này.

Họ hình dạng tính động từ graph, không materialize mọi cặp hoặc thêm cạnh biểu âm/từ nguyên vào canonical. Có thành phần trung tâm, thành viên, vị trí nguồn, nhóm/nét còn lại, On/Kun, Hán Việt/nghĩa Việt và tiến độ live. Lọc JLPT/tần suất/trạng thái; nhấp thành phần còn lại để đổi họ. 青/寺/言/木 được đối chiếu với index thực, không lưu danh sách ví dụ cố định. Partial/context fragment vẫn là nhóm nét trong ngữ cảnh, không được nâng thành họ ngôn ngữ học.

## Lựa chọn nhận diện và nguồn

Đã nghiên cứu/đo [Kanji Canvas commit a921410](https://github.com/asdfjkl/kanjicanvas/tree/a9214105f156def3b96930e5fcf10b7652b7a1f7). Mã dùng moment normalization, lấy đặc trưng nét, coarse endpoint matching rồi fine distance/stroke mapping; có hỗ trợ đổi thứ tự/số nét theo heuristic. License code kiểu MIT có yêu cầu backlink; provenance/quyền tái phân phối từng mẫu chưa được xác minh riêng. **Không nhập code/ref-patterns vào sản phẩm**; cache nghiên cứu bị ignore. Hash/kích thước/đo sơ bộ lưu ở [evaluation](evidence/phase4/kanjicanvas-evaluation.json).

Đo thực tế 2.213 mẫu/2.213 ký tự, khớp 2.177/2.383 canonical; mã minified 16.140 byte, ref-patterns 6.705.472 byte. Trên 15 đầu vào SVG chọn sơ bộ, Top-1/5/10 là 66,7/100/100%; đảo nét 66,7/100/100%; thiếu nét 33,3/60/66,7%, latency median khoảng 8–11 ms. Đây là đánh giá thay thế nhỏ, khác tập mẫu với benchmark sản phẩm, **không phải cuộc so accuracy viết tay**. Không có kết luận chất lượng real handwriting cho upstream.

Chọn bộ so khớp do dự án viết trên KanjiVG đã ghim `9b39713b8901dbd8ac7fc69d27935168e3e44553`, không neural network/backend/GPU. Pipeline: cubic sampling 32 bước/segment trong build → arc resample 12 điểm/nét → chuẩn hóa vị trí/kích thước giữ tỉ lệ → lượng tử 8-bit → occupancy prefilter → assignment nét chi phí tối thiểu có dummy cho lệch số nét → xếp hạng khoảng cách. Thứ tự nét đầu vào không bắt buộc theo template. Giới hạn 64 nét, prefilter 96 ứng viên, Top 10; khoảng cách **không phải xác suất**. Chưa xử lý tốt nối/tách nét và biến dạng viết tay lớn.

Thử lấy mẫu SVG native lúc runtime mất 23.507 ms lần đầu ([thử ban đầu](evidence/phase4/recognition-initial-native.json)); sau đo mới chuyển sang dẫn xuất trong build. Mẫu [recognition-templates.json](../data/recognition-templates.json) 1.375.880 byte, có glyphId/sourceCommit/hash; toàn bộ path/evidence gốc vẫn còn. Index lazy đo 336.1 ms, feature typed arrays 3.272.992 byte; chưa tính overhead object/engine vào con số feature. Mã build dùng Python stdlib; fresh rebuild không cần browser/network. Sampler từ chối command/transform mới chưa rà soát thay vì âm thầm lấy mẫu sai.

Nguồn SVG KanjiVG © Ulrich Apel và cộng tác viên, CC BY-SA 3.0; chuyển đổi dự án CC BY-SA 4.0 với ghi công, locator và thay đổi như [DATA_SOURCES](DATA_SOURCES.md). Mẫu dẫn xuất là nét máy, **không phải dữ liệu viết tay thật**. 267/383 component đầy đủ ngoài JLPT có glyph độc lập; các mục thiếu mẫu vẫn tra được bằng Explorer. Full-character pool có 2.650 glyph, đủ 2.383 canonical. Component pool riêng có 798 glyph có reverse membership đầy đủ; số này gồm cả canonical và component ngoài JLPT. Fragment/context-only không có mẫu độc lập (0), không giả nhận diện thành bộ thủ.

## Quality gate nhận diện

[Benchmark](evidence/phase4/recognition-benchmark.json) tách A/template, B/synthetic và C/real. Chọn trước 148 glyph: toàn bộ 84 N5, 10 chữ nhiều nét nhất mỗi N4–N1, thêm component/cặp dễ nhầm. Component sanity là 76 glyph có reverse membership, chọn **trước** khi ranking. Seed 7211; noise ±2,5 đơn vị nguồn, slant 0,14, đổi vị trí/kích thước, đảo toàn bộ thứ tự và bỏ/thêm một nét. Tổng 1.259 lượt gồm 224 template và 1.035 synthetic. Đầu vào nguồn SVG được lấy bằng API native trình duyệt để đối chiếu sampler build; vẫn không độc lập với hình dạng nguồn.

| Nhóm | Mẫu | Top-1 | Top-5 | Top-10 | MRR | Median / P95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| template-sanity | 148 | 100.00% | 100.00% | 100.00% | 1.000 | 4.5 / 19.8 |
| synthetic-translation | 148 | 100.00% | 100.00% | 100.00% | 1.000 | 3.8 / 20.9 |
| synthetic-small-offcenter | 148 | 100.00% | 100.00% | 100.00% | 1.000 | 3.9 / 22.7 |
| synthetic-noise | 148 | 100.00% | 100.00% | 100.00% | 1.000 | 3.8 / 22.8 |
| synthetic-reordered | 148 | 100.00% | 100.00% | 100.00% | 1.000 | 4.3 / 27.4 |
| synthetic-extra-stroke | 148 | 75.00% | 97.30% | 97.30% | 0.839 | 4.8 / 25.2 |
| synthetic-slant | 148 | 100.00% | 100.00% | 100.00% | 1.000 | 3.8 / 27.0 |
| component-template-sanity | 76 | 100.00% | 100.00% | 100.00% | 1.000 | 1.2 / 5.4 |
| synthetic-missing-stroke | 147 | 61.90% | 87.76% | 91.16% | 0.722 | 3.6 / 30.1 |

**C/real handwriting: NOT RUN, 0 mẫu.** Chưa nhập corpus viết tay có giấy phép/quyền provenance được xác minh; mouse/touch/pen tự động từ SVG không được gọi là chữ viết tay người thật. Các kết quả 100% ở A/biến đổi nhẹ chỉ xác minh pipeline, không chứng minh production accuracy. Thiếu/thừa nét giảm rõ chất lượng; ví dụ thất bại/không đứng đầu: 一 (synthetic-extra-stroke: hạng ngoài Top 10); 七 (synthetic-missing-stroke: hạng 5); 七 (synthetic-extra-stroke: hạng 2); 万 (synthetic-missing-stroke: hạng 3); 万 (synthetic-extra-stroke: hạng 2); 丈 (synthetic-missing-stroke: hạng 9); 丈 (synthetic-extra-stroke: hạng 4); 三 (synthetic-missing-stroke: hạng 2); 上 (synthetic-missing-stroke: hạng 3); 下 (synthetic-missing-stroke: hạng ngoài Top 10); 中 (synthetic-missing-stroke: hạng 2); 九 (synthetic-missing-stroke: hạng ngoài Top 10). Toàn bộ failures/ranks có trong JSON, không chỉ giữ ví dụ thành công.

Thiết bị: Chrome headless 158.0.8127.38, Windows development workstation, viewport 1440×1000; latency là thời gian xếp hạng JS trên máy này, không phải cam kết điện thoại. Không benchmark physical stylus/hardware. Môi trường browser/thiết bị và source pin được ghi cùng mỗi evidence.

## Canvas và Recognition Lab

Nút bút cạnh tìm kiếm mở canvas trống, lưới căn chữ, Pointer Events chuột/touch/pen, DPI cao, undo/redo/clear, số nét, không cuộn khi viết. Pointer cancel/lost capture không commit nét chưa xong; nét quá ngắn được báo và bỏ. Nhận diện theo nút bấm; index không tạo lúc startup. Request token loại kết quả cũ khi đổi nét/mode/xóa/đóng hoặc tra liên tiếp; không tự chọn ứng viên.

Top 10 có glyph, Hán Việt/nghĩa Việt nếu có, cấp/nét vector và khoảng cách. Xác nhận chữ mở đúng canonical hoặc component ngoài JLPT với giới hạn metadata rõ. Chế độ **vẽ thành phần** dùng pool riêng, chỉ khi người học xác nhận mới thêm vào criteria và truy ngược; có thể vẽ/thêm tiếp thành phần. Không gán mọi kết quả nhận diện là bộ thủ.

Hướng dẫn kiểm thử thủ công:

1. Mở file offline, bấm bút; tự viết các chữ N5 và các cặp 日/目, 土/士, 未/末; thêm vài chữ N4–N1 nhiều nét. Dùng chuột, ngón tay hoặc bút thật ở các lượt riêng.
2. Tra, xem cả Top 10 rồi kiểm tra đúng ký tự trước khi chọn. Thử nhỏ/lệch tâm/nghiêng/đảo thứ tự/thiếu hoặc thừa nét và ghi lỗi thực tế.
3. Mở Recognition Lab, nhập nhãn một ký tự, lưu lượt có nhãn. Lab tính Top-1/5/10/MRR **sơ bộ trên các lượt tự gắn nhãn**, giữ nét, input mode, pointer types, candidates/rank, latency và source pin trong bộ nhớ tab.
4. Xuất Lab để tự lưu file JSON, hoặc xóa lượt Lab. Không tự gửi mạng, ghi vào localStorage tiến độ hay nhập vào canonical. Dữ liệu tạm mất khi đóng/reload tab; không dùng số liệu nhỏ/tự chọn để công bố accuracy chung.

## Hiệu năng và kích thước

HTML baseline **24.700.845 byte** → hiện tại **16.944.937 byte**, giảm 31.40% dù có explorer/nhận diện và mẫu dẫn xuất. Không runtime fetch/CDN/dependency hoặc cài đặt runtime cho người học. Build tất định từ snapshot nguồn + dữ liệu curated; không xóa field để đạt dung lượng.

[So sánh cùng lượt đo](evidence/phase4/performance-final.json): ba browser context mới/file, OS file cache có thể còn ấm, Chrome headless. Median:

| Thao tác | Phase 3 | Phase 4 |
| --- | ---: | ---: |
| File → thẻ sẵn sàng | 987 ms | 1069 ms |
| Parse + hydrate dữ liệu | 125.8 ms | 183.0 ms |
| Trong đó decode tuple | — | 78.1 ms |
| Dựng graph/classification index | 58.7 ms | 60.8 ms |
| Mở graph đầu tiên (JS + DOM) | 6.1 ms | 6.7 ms |
| JS heap sau graph + explicit GC | 35.11 MB | 36.00 MB |

Tuple hydrate có chi phí CPU; kích thước nhỏ hơn không đồng nghĩa parse nhanh hơn. Cold readiness gần nhau trong ba mẫu, không chứng minh tăng tốc phổ quát. Heap CDP không phải peak RSS/toàn bộ bộ nhớ trình duyệt; recognition index chưa tạo tại điểm đo. Graph giới hạn cũ 28 node/18 peers/DNA 100 vẫn giữ; [benchmark graph](evidence/phase4/graph-benchmark.json) có navigation/render/expand. Không cần rewrite lớn hoặc Worker ở latency hiện tại.

## Kiểm thử và giới hạn

PASS: 31/31 browser Phase 1, 21/21 Phase 2, 26/26 Phase 3 (đủ 78 cũ), 13/13 Explorer và 15/15 handwriting = **106 browser checks**. PASS: 19/19 classification + 18/18 graph cũ, 14/14 explorer và 8/8 recognition = **59 API checks**, thêm graph hardening/codec deep-equality scripts. Data validation/source concordance, taxonomy/Unicode, real SVG fixtures, 2.650 template checksum/source/length, HTML embedding và fresh socket-blocked rebuild cũng PASS. Browser chạy file:// trong profile cô lập; không HTTP runtime, lỗi console/page trong các phiên đã kiểm tra. Mouse/touch/pen là tự động/giả lập; Lab export tách progress.

Source tests: `python tests/validate_data.py`, `tests/classification_data.py`, `tests/graph_data.py`, `tests/recognition_data.py`, `tests/rebuild.py`; JS/browser commands trong README. Research Kanji Canvas là tùy chọn dev-only `tests/kanjicanvas-research.cjs`, cần cache upstream đúng SHA, không là dependency build/sản phẩm. [Evidence Phase 4](evidence/phase4) giữ results JSON, benchmark, failures và ảnh.

![Explorer desktop](evidence/phase4/explorer-desktop.png)

![Handwriting desktop](evidence/phase4/handwriting-desktop.png)

Ảnh [Explorer mobile](evidence/phase4/explorer-mobile.png), [handwriting mobile](evidence/phase4/handwriting-mobile.png), dark/tablet trong cùng thư mục. Desktop và mobile đã được xem trực quan; các ảnh recognition vẽ tự động từ SVG, không trình bày như mẫu người thật.

Known limitations: nghĩa Việt N4–N1/component và 148 gloss bộ thủ còn thiếu; không tự bịa để đạt coverage. 116 component ngoài JLPT không có glyph độc lập và fragment không có mẫu nhận diện. Không tự gộp Unicode/original hay diễn giải họ hình dạng thành quan hệ ngôn ngữ học. Các vấn đề nguồn Phase 3 (giao nét, part chưa đủ, chín khác biệt số nét) giữ nguyên/có evidence. Nhận diện không có threshold xác suất/OOD rejection được hiệu chỉnh; chữ ngoài tập hoặc nét biến dạng vẫn có thể nhận gợi ý sai. Chưa đánh giá chữ viết tay thật, physical stylus, Firefox/WebKit, storage lâu dài và thẩm định ngôn ngữ học độc lập: **NOT RUN**.

## Git và Phase 5

Các commit tách theo phạm vi:

| Commit | Nội dung |
| --- | --- |
| `d001b1f765ccbde240fc5fdea082fa0dfaecbffb` | Graph hardening và đóng gói lossless |
| `8b7c311a57fb5fe527499b7a5dff1c295e9f27a9` | Component/radical/family explorer |
| `a0c3feba9bfb3468cc9fb417a95d4aadaa649691` | Recognition engine |
| `a883ccf76a9873811a9b89a0b4bc2be38f2b0471` | UI/Lab, template build, validation và benchmark |

Commit báo cáo/tài liệu cuối và URL stacked PR được ghi trong phần bàn giao/PR. Không tự merge/deploy.

Đề xuất Phase 5: so sánh chữ dễ nhầm song song bằng nét khác biệt có evidence; Hán Việt Bridge phân biệt âm Hán Việt/cách đọc Nhật/nghĩa; đồng thời thu tập viết tay có giấy phép/consent và protocol đánh giá độc lập để đóng quality gate nhận diện. Chưa thực hiện Phase 5.
