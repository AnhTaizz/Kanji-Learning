# Phase 5 — So sánh Kanji, mẹo ghi nhớ Việt và Hán Việt Bridge

Ngày bàn giao: 2026-12-01. Nhánh `feat/phase-05-comparison-mnemonics`, baseline PR #4 `c166787f2d74314937f7a14090ae0313a50a97d9`. Đã kiểm tra PR #1–#4 còn mở/chưa merge. PR mới stacked vào `feat/phase-04-component-handwriting`; không sửa main, merge hoặc deploy.

Đã triển khai gợi ý giống hình, so sánh 2–4 glyph, 34 nhóm đối chiếu biên soạn, 88 mnemonic (đủ 84 N5 và 目/耳/手/足), mẹo cá nhân và 18 mục Bridge. Mọi liên tưởng/diễn giải Việt mới là **biên soạn tự rà soát, chưa thẩm định độc lập**. Recognition real handwriting vẫn **NOT RUN, 0 mẫu**, không cản trở các tính năng học tập khác.

## Similarity và evidence

Tái sử dụng mẫu/feature Phase 4, không tải model hoặc tạo mọi cặp giữa 2.383 chữ. Coarse occupancy 8×8 và độ lệch số nét chọn 96 candidate; minimum-cost assignment của 12 điểm/nét tính khoảng cách vị trí/hình dạng (có dung sai hướng và số nét), cộng 0,06×coarse distance. Loại chính node nguồn, Top-K mặc định 8/tối đa 20; tie theo node ID có thứ tự ổn định. Cấu trúc, occurrence chung và âm On trùng là thông tin đối chiếu riêng, không tự biến thành họ nghĩa/biểu âm. Recognition engine và comparison dùng chung index lazy 2.650 glyph; UI cache tối đa 32 danh sách.

Giữ riêng: `algorithmic-shape` (khoảng cách thuật toán), `curated-shape-confusion` (nhóm dự án), `learner-reported` (cặp cá nhân), sharedComponents và sameOn. Khoảng cách không phải xác suất người học nhầm. Chưa có tập nhầm lẫn của người học được phép dùng để tinh chỉnh, nên các cặp Lab không tự đi vào ranking hoặc dữ liệu dự án. Không có đánh giá recall/accuracy trên một corpus nhầm lẫn độc lập.

34 nhóm đã đối chiếu với glyph/stroke/group nguồn: **未/末; 土/士; 日/目; 人/入; 千/干; 木/本; 大/犬; 口/囗; 牛/午; 王/玉; 白/百; 右/石; 待/持/特; 問/間/聞; 大/太; 太/犬; 休/体; 休/林; 林/森; 日/白; 目/自; 月/用; 田/由/甲/申; 山/出; 上/下; 左/右; 貝/見; 金/全; 清/晴/情; 語/話; 村/材; 打/町; 力/刀; 小/少**. IDs ổn định theo node, có nodeIds/type/explanationVi/differences/source locator/reviewStatus. Các nhóm liên cấp giữ cấp gốc; 囗 là component ngoài JLPT được tái sử dụng, không tạo canonical mới. Vùng focus được chọn theo nét nguồn: 未/末 (hai ngang), 土/士 (ngang trên/dưới), 日/目 (ngang trong khung), 牛/午 (nét dọc), 大/犬 và 王/玉 (chấm), nhóm ghép có focus theo thành phần thật. Những nhóm bố cục tổng thể có scope cả glyph, ghi rõ là vùng đối chiếu biên soạn, không phải thuật toán tự nhận ra từng nét khác biệt.

## Workspace so sánh

Mở từ panel chi tiết, graph, Component Explorer hoặc ứng viên viết tay. Tự thêm bằng ký tự/Hán Việt, tối đa bốn glyph; có Hán Việt, nghĩa Việt khi có, On/Kun, cấp/nét từ điển, tiến độ và nhóm trực tiếp. Các cách đọc chưa nhập của component được báo khác với canonical không có cách đọc trong nguồn. Tab tách so sánh/mnemonic/Bridge, không kéo dài panel chi tiết thành một trang chứa tất cả thông tin.

Chế độ glyph gốc, tô nhãn thành phần chung, hoặc focus đã biên soạn. Nét được tô có gạch đứt và danh sách stroke IDs/evidence, không chỉ màu. Không gán stroke alignment từ điểm tổng; khi chưa có map biên soạn, UI nói rõ chưa có map. Không thêm chế độ overlay tự căn chỉnh vì chưa có mapping đủ căn cứ giữa các glyph. SVG, group và transform gốc được giữ.

Graph occurrence được chuyển nguyên reference sang comparison; ví dụ 吾 trong 語 vẫn dùng các nét/context của 語, không tự thay bằng 吾 độc lập. Chọn nhóm biên soạn là thao tác mở các glyph đứng riêng rõ ràng. Context fragment/variant chưa có mẫu độc lập không được tự alias thành mẫu similarity đầy đủ. Mở graph từng chữ rồi quay lại giữ danh sách; đóng dialog giữ bộ lọc và nơi mở. Desktop 2–4 cột, tablet hai cột, mobile một cột cuộn; chưa redesign workspace Phase 6.

## Mnemonic, cá nhân và coverage

Mỗi mnemonic có câu Việt ngắn, component IDs tham khảo đúng cây nguồn, kiểu liên tưởng, meaningLinkVi, locator cấu tạo và cờ `historicalEtymology:false`. Với source leaf có thể dùng hình ảnh/nghĩa/số/Hán Việt; không ép mọi chữ thành câu chuyện phân rã. Các câu như 木/thân cây, 日/ô lịch, 九/đếm chín viên bi là gợi ý ghi nhớ của dự án, không giải thích nguồn gốc lịch sử. Không sao chép mẹo HSK vào trường Nhật.

| Cấp nguồn | Canonical | Mnemonic | Node có Bridge | Diễn giải Việt ngắn bổ sung |
| --- | ---: | ---: | ---: | ---: |
| N5 | 84 | 84 | 19 | 0 |
| N4 | 169 | 3 | 8 | 23 |
| N3 | 387 | 1 | 3 | 13 |
| N2 | 398 | 0 | 0 | 9 |
| N1 | 1345 | 0 | 0 | 3 |

Tổng 88 mnemonic; 50 diễn giải ngắn dựa trên gloss KANJIDIC2 gồm 48 canonical và hai component (吾, 囗). N5 đã có nghĩa Việt từ phase trước nên các note bổ sung ưu tiên N4–N1. Note ở lớp `learning.nodeNotes` dùng trong workspace học tập, không giả nâng canonical thành bản dịch nghĩa đầy đủ hoặc xóa missingFields. Các cách đọc/âm nguồn và metadata bộ thủ chưa có chứng cứ bổ sung vẫn giữ nguyên; tên bộ thủ còn thiếu như Phase 4. N4–N1 ngoài tập ưu tiên vẫn là khoảng trống cho giai đoạn sau, không dịch toàn bộ 2.383 chữ.

Mẹo cá nhân nằm trong progress envelope version 1, tách mnemonic dự án; autosave, xóa rõ bằng chuỗi rỗng và khôi phục bản trước (app giữ tối đa 10). Export/import giữ note/status/metadata/record ngoài dataset và tương thích `known` cũ. Field mới sai kiểu bị từ chối nguyên khối; không tự ghi đè dữ liệu lưu lỗi. Cặp cá nhân chỉ được ghi khi bấm nút, lưu theo expected→actual và count; merge roundtrip lấy count lớn hơn để không cộng đôi. Giới hạn 500 cặp được kiểm tra cả thêm/merge trước khi lưu để không tạo envelope lỗi ở lần mở tiếp. Không lưu vào canonical hoặc dùng làm dữ liệu model.

## Hán Việt Bridge và bẫy

Tập nhỏ 18 mục được tra nguyên từ trong [JMdict chính thức](https://www.edrdg.org/jmdict/j_jmdict.html), giữ spelling/reading/re_restr, stagk/stagr, sense indices và nhãn nguồn. Build kiểm tra Hán Việt từng ký tự đúng KANJIDIC2 (NFC); không suy kana/nghĩa nguyên từ từ việc ghép Hán Việt. Từ/reading khác của cùng spelling không được nhập nhầm vào thẻ thông dụng. Nguồn raw giữ 22 complete entries gồm mục ít dùng để đối chiếu, không phải 22 từ được dạy mới.

| Từ Nhật | Kana chọn | Hán Việt từng chữ | Nghĩa Nhật diễn giải | Loại |
| --- | --- | --- | --- | --- |
| 学生 | がくせい | học sinh | sinh viên, người đang học | bridge |
| 学校 | がっこう | học hiệu | trường học | bridge |
| 学問 | がくもん | học vấn | việc học, học thuật | bridge |
| 火山 | かざん | hỏa sơn | núi lửa | bridge |
| 火事 | かじ | hỏa sự | hỏa hoạn, đám cháy | bridge |
| 日本 | にほん | nhật bản | Nhật Bản | bridge |
| 日本人 | にほんじん | nhật bản nhân | người Nhật | bridge |
| 読書 | どくしょ | độc thư | đọc sách | bridge |
| 電車 | でんしゃ | điện xa | tàu điện | bridge |
| 休日 | きゅうじつ | hưu nhật | ngày nghỉ | bridge |
| 友人 | ゆうじん | hữu nhân | bạn bè, một người bạn | bridge |
| 勉強 | べんきょう | miễn cường | học, việc học | false-friend |
| 手紙 | てがみ | thủ chỉ | thư, lá thư | literal-reading-trap |
| 大丈夫 | だいじょうぶ | đại trượng phu | ổn, không sao, an toàn | false-friend |
| 情報 | じょうほう | tình báo | thông tin, tin tức | semantic-range |
| 無理 | むり | vô lý | không hợp lý; không thể; quá sức | context-trap |
| 新聞 | しんぶん | tân văn | báo, tờ báo | literal-reading-trap |
| 先生 | せんせい | tiên sinh | giáo viên; cách gọi kính trọng chuyên gia | usage-difference |

Trong bảy ví dụ cần nghiên cứu: **勉強/miễn cưỡng** và **大丈夫/đại trượng phu** được xếp bẫy liên tưởng trong cách dùng thông dụng được chọn; 大丈夫 cũng có cách đọc/sense người đàn ông lớn lao nên không phủ nhận mọi sense đó. 手紙/新聞 là bẫy ghép âm từng chữ, không gọi thủ chỉ/tân văn là từ Việt thông dụng tương đương. 情報 có phạm vi rộng gồm cả thông tin và intelligence, nên liên tưởng tình báo không luôn sai. 無理 cần ngữ cảnh (không hợp lý/không thể/quá sức); 先生 khác phạm vi dùng, có phần chồng lấp với tiên sinh. Vì vậy chỉ hai mục mang nhãn `false-friend`, không ép cả bảy vào cùng loại.

Phần Nhật–Anh © James William BREEN / EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html); Việt là diễn giải dự án cùng giấy phép, chưa thẩm định độc lập. Snapshot tải từ `https://www.edrdg.org/pub/Nihongo/JMdict_e.gz`: gzip 10.626.434 byte SHA-256 `b73d8e46647f8183fa92ebe419f016b278223fb4db2b7458edfffc2bb0a86417`; XML subset 14432 byte SHA-256 `f0045c307c4ccbb4ed4453d70389fa5eac5ca4ce477b1743997f9f042bfeeab9`. Full archive không đóng gói; manifest giữ version/hash và quy tắc chọn. `prepare_bridge_snapshot.py --archive <file>` đã tái tạo đúng checksum, không mạng; cập nhật pin khác phải review candidate/giấy phép/spelling/senses trước khi chấp nhận. Build thường chỉ dùng subset đã commit.

Các cấu tạo/nét dùng pin KanjiVG Phase 3, CC BY-SA 3.0 nguồn/4.0 phần chuyển đổi, giữ attribution/locator. KANJIDIC2 pin cũ và các trường nguyên gốc không đổi. Source/curation ở `learning-curated.json`, `bridge-curated.json`, snapshot/manifest riêng; tiến độ người dùng là lớp khác. Không mở rộng nhập từ điển lớn hoặc ví dụ câu của Phase 7.

## Recognition quality track

Giữ nhãn thử nghiệm và khoảng cách không phải xác suất. Ứng viên có nút so sánh, quay lại giữ nét và Top 10. Nút “Chữ đúng không có trong Top 10” mở Lab, cho gắn nhãn lượt thất bại (rank null, không đẩy một ứng viên lên thành đúng). Có thể ghi cặp nhầm cá nhân rõ ràng; không tự ghi chỉ vì click/chọn. Nếu chữ ngoài dataset, không thay thành chữ khác. Cặp/tập cá nhân không được thu làm corpus nếu chưa có sự cho phép.

Sáu kiểm tra integration mới dùng mouse replay từ SVG trong profile cô lập; đây không phải viết tay người thật. **C/real handwriting: NOT RUN, 0 mẫu**, không có đánh giá chia người viết/thiết bị hay tập tuning/evaluation. Benchmark 1.259 template/synthetic của Phase 4 giữ làm tham khảo lịch sử; Phase 5 không thay rank/sampler/templates và không công bố accuracy viết tay mới. Vẫn chưa có calibrated uncertainty/OOD rejection; Top 10 có thể thiếu chữ đúng.

## Hiệu năng và kiểm thử

HTML **16.944.937 → 17.064.785 byte** (+119.848 byte, 0,71%). Giữ lossless codec và deep equality, không runtime HTTP/CDN/fetch, không backend/runtime cài đặt cho người học. Similarity không thêm template trùng; vẫn có 2.650 glyph nhận diện gồm đủ 2.383 canonical, component pool riêng 798 và toàn bộ 27.027 paths. Test so với JSON baseline xác nhận graph/componentNodes/radicals/classification/reference và mọi field record cũ ngoài mnemonicVi/source bổ sung giữ nguyên.

[Benchmark](evidence/phase5/performance.json): Chrome 158.0.8127.38, Windows, headless 1440×1000, ba context mới/file, OS file cache có thể còn ấm. File→thẻ median Phase 4 1470 ms, Phase 5 953 ms; các lần đo có biến thiên và không chứng minh tăng tốc phổ quát. [Lượt đầu](evidence/phase5/performance-initial.json) cũng được giữ, không chỉ giữ số đẹp. JSON ghi kích thước đúng snapshot từng lượt đo; số HTML phía trên là bản bàn giao cuối.

| Thao tác Phase 5 | Mẫu | Median / P95 |
| --- | ---: | ---: |
| Mở/render comparison (JS + DOM) | 15 | 1.4 / 28.9 ms |
| Sinh gợi ý sau khi index sẵn sàng | 15 | 3.5 / 9.2 ms |
| Gợi ý lần đầu, gồm lazy index | 3 | 421.5 ms median |

Heap CDP sau explicit GC: baseline startup 35.78 MB, Phase 5 sau comparison/gợi ý/index 40.07 MB. Hai trạng thái feature khác nhau, không coi chênh lệch là chi phí startup thuần; không phải peak RSS hay cam kết thiết bị yếu. Mở comparison lần đầu gồm layout/fonts và chậm hơn những lượt sau; UI chỉ dựng 2–4 card và tối đa 8 gợi ý mặc định, không hàng nghìn cặp.

PASS: toàn bộ **106 browser cũ + 16 comparison + 6 recognition track = 128**; **59 API cũ + 6 similarity + 8 personal = 73**. Thêm data/source/schema/Unicode/real SVG, negative mutations, source-gloss/Hán Việt/sense concordance, graph hardening/codec deep equality, syntax và whitespace. Fresh rebuild trong thư mục mới chặn socket/không cache, packaging byte-identical, curated cổ điển và chỉnh sửa mnemonic/Bridge giả lập trong fixture giữ qua hai lần normalize. Không có dữ liệu fixture hay tiến độ cá nhân thật vào bản học.

Các phiên browser mở `file://` offline, profile riêng, không runtime HTTP/console/page errors trong phạm vi kiểm tra. Có 2–4 glyph, linked graph/explorer/handwriting, focus/context, personal persistence/import/export/atomic rejection, thiếu tiếng Việt, sáng/tối, desktop/tablet/mobile. Các script/JSON nằm ở [evidence Phase 5](evidence/phase5); lệnh mới trong README. Một lượt rebuild bị gián đoạn do cập nhật nhãn UI giữa lúc chạy đã được nhận diện và chạy lại trên runtime cố định; không dùng lượt lỗi đó làm PASS.

![So sánh desktop](evidence/phase5/comparison-desktop.png)

![So sánh mobile](evidence/phase5/comparison-mobile.png)

Đã xem ảnh desktop/mobile; [dark](evidence/phase5/comparison-dark.png) và [tablet](evidence/phase5/comparison-tablet.png) trong cùng thư mục. Source SVG là glyph gốc, không phải ảnh viết tay thật.

## Giới hạn, Git và Phase 6

Chưa có chuyên gia độc lập thẩm định các câu Việt, hiệu quả ghi nhớ hoặc confusion groups. Similarity chỉ đo hình dạng, Top-K có thể bỏ cặp người thật nhầm; không đủ căn cứ cho quan hệ biểu âm/từ nguyên. Focus một số nhóm là toàn glyph, không mapping từng nét giữa hai chữ. Bridge chỉ 18 mục/sense chọn, không từ điển đầy đủ; N4–N1 và metadata bộ thủ còn nhiều khoảng trống. Personal component ngoài canonical chưa có progress/mnemonic riêng; không giả làm Kanji học tập. Physical stylus/touch thật, Firefox/WebKit, lưu trữ qua nâng cấp/đổi máy và real handwriting: **NOT RUN**.

Các commit nội dung đã tách:

```
5ec10957dd49302f291672e086ba4d2b2bc60b56 data: add source-verified Han Viet Bridge and qualified false friends
bba98225540c6ae403d7afbdfa5520e84a7ba0b0 data: add 34 confusion groups and 88 Vietnamese mnemonics
ee5f72772355fa26fbf94326bf21bdb59943ae98 feat: add contextual comparison workspace and personal learning controls
e732eddcacc5f48a816b9bcd51dd92e2d4f25ce7 feat: add bounded source-based Kanji similarity queries
```

Commit kiểm thử/artifact: `54d76e4bba77b85667d322065b56d7942bb9422f`.

Commit testing/artifact và báo cáo cuối, full head và URL stacked PR được ghi ở phần bàn giao/PR. Không tự merge/deploy. Phase 6 đề xuất cải thiện workspace tập trung, chuyển so sánh/ghi nhớ/graph thuận tiện, điều hướng/focus/mobile bằng thử nghiệm người dùng; không triển khai Phase 6 trong nhiệm vụ này.
