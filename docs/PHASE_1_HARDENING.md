# Phase 1 hardening

Baseline PR #1: `5bb2d2030038591e21356316d8d351cd106efa86`. Hardening nằm trên nhánh Phase 1; không merge PR. Bản triển khai này không phải thẩm định ngôn ngữ độc lập.

## Rà soát 84 N5

`data/n5-review.json` có đủ 84 mục: nghĩa học trước, mở rộng, hiếm/chuyên biệt, lý do, nguồn đối chiếu và bản dịch Phase 1 cũ nguyên văn. Nghĩa Anh và các âm nguồn vẫn giữ trong canonical/legacyReference. Các tầng là quyết định sư phạm của Agent, không phải thống kê tần suất nghĩa hay chứng nhận chuyên gia.

Những nhóm chỉnh chính: 日/年 tách lượng từ; 一/二/八/川 tách tên bộ; 本 tách lượng từ và nghĩa theo từ ghép; 中/長/出/行/見 tách nghĩa phụ; 分 ưu tiên **phần, phút, chia, hiểu**, chuyển đơn vị shaku sang chuyên biệt; 子/午 tách địa chi và giờ cổ; 下/来/先 tách nghĩa theo từ ghép; 西/土 tách tên nước viết tắt; 校 ưu tiên trường học; 丈 tách đơn vị cổ và lối xưng gọi. 生/気/名/半/天/休 được sắp xếp lại để dễ học. Những mục còn lại được rà soát và giữ nghĩa ngắn trực tiếp.

Đối chiếu mọi mục với nghĩa tiếng Nhật và cách đọc trong snapshot KANJIDIC2/OpenJLPT; riêng 分 tham khảo thêm [漢字ペディア của 日本漢字能力検定協会](https://www.kanjipedia.jp/kanji/0006175200). Không sao chép bộ định nghĩa của website này. Âm thay thế vẫn giữ; các mục bất thường như 三/Tám, 来/Lay/Lơi/Ray/Rơi, 雨/Vú, 聞/Vặn được đánh dấu **cần đối chiếu**, không khẳng định sai hay hiếm khi chưa có bằng chứng. Những âm khác ghi rõ chưa xếp độ phổ biến.

## Audit cấp JLPT và lộ trình

Giữ nguyên 84 N5 và toàn bộ phân cấp OpenJLPT. Không gọi bất kỳ danh sách cộng đồng nào là danh sách JLPT chính thức. [Hoạt động 9-3 của Japan Foundation](https://www.kyozai.jpf.go.jp/kyozai/material/KTS00092/ja/render.do) có 目・耳・手・足 và được gắn cấp cũ 4; đó là căn cứ học sớm từ vựng cơ thể, **không phải bằng chứng một danh sách kanji N5 mới**.

| Chữ | Cấp nguồn | Grade nguồn Nhật | Đề xuất lộ trình |
| --- | --- | ---: | --- |
| 目, 手, 足 | N4 | 1 | Học nền tảng sớm |
| 耳 | N3 | 1 | Học nền tảng sớm |
| 丈, 貼 | N5 | 8 | Có thể học sau chữ cơ thể, số và phương hướng |
| 誰 | N5 | 8 | Ưu tiên nhận diện từ hỏi trước luyện viết |

`learningPath` lưu cấp nguồn, `suggestedJlptLevel:null`, chặng học đề xuất, nguồn và lý do. Không tự đổi N3/N4 thành N5. Tất cả bảy đề xuất nằm trong `data/jlpt-audit.json` và lớp curated. PDF Tanos không tải được do DNS; PDF Irodori trả 403; trang JLPT chính thức bảo trì/timeout lúc đối chiếu. Các giới hạn này được lưu, không giả vờ đã đọc tài liệu không truy cập được.

## Build và bảo toàn biên soạn

Bốn lớp dữ liệu riêng: snapshot upstream có hash → chuẩn hóa → bổ sung project → tiến độ trong localStorage. `data/curated.json` giữ topics, families, components, structure, mnemonicVi, relations, variants và các trường tương lai được hỗ trợ; không sửa cấp/đọc/nét nguồn bằng overlay. Build áp dụng overlay sau cùng, từ chối key chưa hỗ trợ hoặc chữ đã mất khỏi nguồn. Không lặng lẽ bỏ biên soạn. N5 review và nguồn đối chiếu riêng cũng được áp dụng lại sau mỗi build.

Clone mới chứa `data/upstream/sources.zip` và manifest: tám file nguồn gồm XML gzip KANJIDIC2 đúng ngày, năm JSON OpenJLPT và hai JSON HSK. Giấy phép và attribution giữ như [DATA_SOURCES](DATA_SOURCES.md). Zip phục vụ phát triển; người học chỉ cần HTML.

Quy trình cập nhật có chủ ý:

1. `python scripts/download_sources.py --candidate .work/candidate-<tên-mới>` tải endpoint vào thư mục mới, tạo manifest và báo cáo hash/version; không sửa canonical hoặc curated.
2. Kiểm tra dữ liệu, giấy phép, khác biệt và chỉnh biên soạn nếu cần. Các URL commit Git vẫn ghim; thay nguồn/ref phải được review trong manifest/importer.
3. `python scripts/download_sources.py --promote .work/candidate-<tên> --reason "Lý do chấp nhận"` xác minh archive, lưu lịch sử hash cũ/mới, chấp nhận nguồn. Không tự promote theo ngày hoặc theo lỗi hash.
4. Chạy build, validation, rebuild regression và browser tests; review diff rồi mới commit/push. Chưa thực hiện cập nhật nguồn mới trong hardening này.

`tests/rebuild.py` dựng checkout mới không có cache, chặn socket, chứng minh build và packaging cho kết quả byte-identical; chèn dữ liệu giả chỉ trong fixture rồi rebuild hai lần để kiểm tra giữ nguyên các trường biên soạn. Cũng kiểm tra từ chối field lạ, kiểm tra hash, promotion cần lý do và lịch sử cập nhật. Không có dữ liệu giả nào vào bản học.

Kết quả kiểm thử và screenshot hardening được lưu trong `docs/evidence/hardening/`; regression Phase 1 được giữ nguyên và bổ sung kiểm tra tầng nghĩa/lộ trình. Chưa có thẩm định Việt độc lập, Firefox/WebKit, hay kiểm tra tuổi thọ localStorage qua nâng cấp trình duyệt.
