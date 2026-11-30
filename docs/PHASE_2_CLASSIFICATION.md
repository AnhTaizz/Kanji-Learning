# Phase 2 — Phân loại Kanji đa chiều

Stack trên hardening PR #1 (`e92ad1e1c67068397b4e346d790e31d5d406d5ee`), nhánh `feat/phase-02-classification`. PR Phase 2 nhắm vào nhánh Phase 1; không merge bất kỳ PR nào. Xem [kết quả rà soát Phase 1](PHASE_1_HARDENING.md) để biết thay đổi 84 N5, đề xuất lộ trình, snapshot và bảo toàn biên soạn.

## Taxonomy cuối cùng

20 nhóm chủ đề gốc, 12 nhóm con; tên tiếng Việt có ID ổn định, cây không chu trình. Một chữ có thể thuộc nhiều nhóm. Membership nhóm cha gồm hậu duệ nhưng mỗi chữ chỉ được đếm một lần. Chủ đề do dự án biên soạn từ nghĩa tiếng Nhật có locator/lý do, **không phải phân loại do từ điển hay JLPT xác nhận**.

| Nhóm gốc | Nhóm con hiện có |
| --- | --- |
| Số lượng và đo lường | Số đếm; Đo lường và phần lượng |
| Thời gian | Ngày, tháng và năm; Thời điểm trong ngày |
| Không gian và phương hướng | Phương hướng; Vị trí và khoảng cách |
| Con người và gia đình | Gia đình |
| Cơ thể và sức khỏe | — |
| Thiên nhiên và môi trường | Thời tiết; Địa hình và nước |
| Động vật và thực vật | Cây cối |
| Ăn uống | — |
| Sinh hoạt hằng ngày | — |
| Giáo dục và học tập | — |
| Ngôn ngữ và giao tiếp | Đọc và viết |
| Hoạt động và chuyển động | — |
| Địa điểm và giao thông | Phương tiện giao thông |
| Công việc và nghề nghiệp | — |
| Tiền bạc và kinh tế | — |
| Xã hội và văn hóa | — |
| Cảm xúc và tâm lý | — |
| Tính chất và trạng thái | — |
| Khoa học và công nghệ | — |
| Khái niệm trừu tượng | — |

Ví dụ 木 thuộc Cây cối và Thiên nhiên; 日 thuộc Ngày/tháng/năm và Thiên nhiên; 分 thuộc Đo lường, Thời gian và Khái niệm trừu tượng. Không phân chủ đề theo bộ thủ/hình dạng. “Công việc và nghề nghiệp” chưa có chữ được gán; giữ nhóm cho khả năng mở rộng, không ép chữ vào để lấp số 0.

Tám loại cấu trúc được chuẩn bị: **Độc thể; Trái–phải; Trên–dưới; Trái–giữa–phải; Trên–giữa–dưới; Bao quanh toàn phần; Bao quanh một phần; Cấu trúc đặc biệt**. Chưa nhập phân rã Nhật có nguồn nên **0 chữ được gán cấu trúc**, mọi chữ nằm trong trạng thái chưa phân loại. Không suy từ bộ thủ.

214 nhóm bộ thủ dùng số Kangxi duy nhất. Glyph/symbol chuẩn từ Unicode 17; dữ liệu Nhật từ snapshot KANJIDIC2/OpenJLPT. Hiện 210/214 có âm Hán Việt, 66/214 có nghĩa Việt biên soạn, 212/214 có số nét bộ. Hai glyph chuẩn 戶 (#63), 靑 (#174) không khớp literal trong snapshot nên không mượn metadata từ 戸/青; được báo thiếu. 黃 (#201), 黑 (#203) cũng thiếu âm Việt đúng glyph. Giữ 214 nhóm dù metadata chưa đủ.

Ba dạng 氵, 忄, 亻 có locator KANJIDIC2, cùng nhóm với 水 (#85), 心 (#61), 人 (#9). Đây là nhóm theo số bộ, không phải dữ liệu phân rã/biểu âm/từ nguyên. Các biến thể khác chưa được nhập. Mã lớp 8/9/10 được ghi là trung học/chữ dùng trong tên/biến thể tên, không gọi là lớp tiểu học.

## Coverage thực đo

[Dữ liệu coverage máy đọc được](../data/classification-coverage.json) được tính lại mỗi lần build; không có duplicate canonical record trong 2.383 chữ. Chủ đề toàn bộ 84 N5 có evidence; thêm 目/手/足 ở N4 và 耳 ở N3, các chữ khác chưa phân nhóm chủ đề.

| Cấp | Tổng/có JLPT | Chủ đề | Bộ thủ | Số nét | Hạng tần suất | Lớp Nhật | Cấu trúc |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| N5 | 84 | 84 | 84 | 84 | 84 | 84 | 0 |
| N4 | 169 | 3 | 169 | 169 | 168 | 169 | 0 |
| N3 | 387 | 1 | 387 | 387 | 382 | 387 | 0 |
| N2 | 398 | 0 | 398 | 398 | 386 | 398 | 0 |
| N1 | 1.345 | 0 | 1.345 | 1.345 | 1.183 | 1.345 | 0 |

2.295 chữ chưa có chủ đề; 180 chữ chưa có hạng tần suất. Components, families, similarCharacters, phoneticComponents, semanticComponents có coverage **0 ở mọi cấp**; có schema/index để bổ sung sau, không có quan hệ minh họa giả. Tiến độ thuộc dữ liệu cá nhân, không tính là coverage tri thức tĩnh; mọi nhóm tính tiến độ từ trạng thái hiện tại.

## Workspace và API

Giữ chế độ JLPT gọn hai cột. Khi duyệt chủ đề/bộ thủ/nét/tần suất, màn hình lớn có thêm cột nhóm, tablet chuyển nhóm thành dải ngang, mobile có vùng nhóm cuộn riêng. Chọn nhóm thêm điều kiện lọc; không tự bỏ các chiều khác. Mỗi nhóm ghi đã thuộc/tổng và đang học. Con số nhóm áp dụng các bộ lọc còn lại, bỏ điều kiện của chính chiều đó; tổng kết quả áp dụng tất cả điều kiện. Các nhãn giải thích điều này ngay trong sidebar.

Có nhiều cấp cùng lúc, khoảng nét, trạng thái, tần suất, lớp nguồn Nhật và cấu trúc. Điều kiện khác chiều là AND, các cấp là OR. Bỏ từng điều kiện qua chip hoặc xóa toàn bộ để trở về 2.383 chữ. Khoảng nét ngược cho danh sách rỗng, không tự tráo điều kiện. Tìm tên nhóm không làm đổi bộ lọc chữ. Giữ chi tiết đang chọn khi còn phù hợp; nhóm rỗng ẩn nút trạng thái. Nhấp thẻ phân loại trong chi tiết để lọc tương ứng. Bộ lọc UI không lưu qua refresh; tiến độ/note/theme vẫn lưu bằng các khóa cũ.

`scripts/classification.js` dùng index nhóm/membership/reverse-component, không framework. API [được mô tả trong schema](DATA_SCHEMA.md) hỗ trợ nhóm của chữ, chữ trong nhóm, cùng bộ, chung chủ đề và components/reverse components đệ quy khi có nguồn. Không có graph UI ở Phase 2. Status đọc qua callback nên đổi tiến độ cập nhật thống kê ngay, không sửa knowledge JSON.

## Audit JLPT bổ sung

Ngoài snapshot hiện tại và hoạt động nhập môn của Japan Foundation đã ghi trong hardening, đã đối chiếu [N5 Kanji List do Nihongo Kanji biên soạn](https://en.nihongokanji.com/649/). Trang có hai chế độ 103/115 chữ; cả hai có 目・耳・手・足 và không liệt kê 丈・貼・誰 trong danh sách hiển thị. Đây là bằng chứng các lộ trình cộng đồng khác nhau, **không phải căn cứ tự sửa cấp nguồn**. Chỉ ghi nhận khác biệt của bảy chữ, không nhập/copy toàn bộ danh sách hoặc nghĩa từ website có hạn chế tái phân phối. Bảy đề xuất lộ trình vẫn giữ `suggestedJlptLevel:null`.

## Kiểm thử và bằng chứng

PASS — `python tests/validate_data.py`: schema, dữ liệu nhúng, source concordance KANJIDIC2, coverage, duplicate và nguồn. `python tests/classification_data.py`: ID nhóm, cha/con, chu trình, reference/evidence, 214 ánh xạ Unicode đúng hash và các mutation âm tính. Build cũng từ chối các lỗi này trước khi ghi canonical.

PASS — `python tests/rebuild.py`: checkout mới không cache, socket bị chặn, build/package byte-identical, giữ dữ liệu biên soạn qua hai lần rebuild, từ chối field lạ và archive lỗi; promotion có lý do và lịch sử. Fixture thử nghiệm không được đóng gói vào sản phẩm.

PASS — `node tests/classification.cjs`: **19/19** kiểm tra API độc lập gồm membership đa nhóm, khử trùng ancestor, đếm và tiến độ, kết hợp bộ lọc, chưa phân loại, rỗng, component/reverse component bằng fixture, và nhóm biến thể bộ.

PASS — toàn bộ **31/31 regression Phase 1 + hardening**, và **21/21 browser checks Phase 2**, trong Chrome/Playwright profile riêng, mở trực tiếp `file://`, context offline. Bao gồm ba tổ hợp ví dụ trong brief, reset, chọn nhóm, tiến độ, giữ selection, empty state, nhập/xuất/note, sáng/tối, desktop 1440px, tablet 900px và mobile 390px, cùng notice Unicode đi kèm HTML. Không có `pageerror`, `console.error` hay HTTP request của app. Syntax checks JS và kiểm tra whitespace cũng được chạy.

Kết quả: [API](evidence/phase2/classification-results.json), [browser phân loại](evidence/phase2/classification-browser-results.json), [regression](evidence/phase2/browser-results.json). Ảnh đã kiểm tra: [desktop](evidence/phase2/classification-desktop.png), [dark](evidence/phase2/classification-dark.png), [tablet](evidence/phase2/classification-tablet.png), [mobile](evidence/phase2/classification-mobile.png).

NOT RUN: thẩm định ngôn ngữ độc lập; Firefox/WebKit; fullscreen thật; lưu trữ qua nâng cấp trình duyệt/đổi máy; tải live candidate snapshot mới. Không có FAIL còn mở trong các kiểm thử đã thực hiện.

## Giới hạn và hướng Phase 3

Nghĩa Việt N4–N1 chưa bổ sung; chủ đề ngoài N5 còn rất ít. Các tên/âm bộ lấy từ nguồn có thể có âm hiếm, chưa phải danh mục Hán Việt quy ước được chuyên gia duyệt. Không diễn giải số lượng nhóm rỗng thành thiếu chữ trong JLPT. Hạng tần suất phản ánh nguồn báo chí, không phải độ phổ biến của từng âm hay ý nghĩa. HTML lớn hơn baseline vì chứa provenance và metadata; ALL vẫn tạo 2.383 nút, có thể chậm trên thiết bị yếu. Không cần Internet/runtime để người học sử dụng.

Phase 3 nên nhập một tập phân rã Nhật nhỏ có giấy phép rõ, giữ ID cho component ngoài JLPT, từng occurrence/vị trí và evidence. Dựng adjacency và reverse index từ dữ liệu ấy, kiểm tra dangling reference/chu trình, rồi mở graph cho kanji đang chọn. Dùng topic/radical hiện có làm bộ lọc và màu nhóm. Phân rã hình dạng, bộ thủ, nguồn gốc lịch sử, biểu âm/biểu nghĩa và mẹo nhớ phải là các loại bằng chứng khác nhau. Chỉ thêm cạnh khi có nguồn, tiếp tục giữ tiến độ ngoài đồ thị tri thức.
