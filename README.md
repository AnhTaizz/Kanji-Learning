# Kanji-Learning

Công cụ học Kanji cá nhân dành cho người Việt, từ N5 đến N1. Học qua chữ, âm Hán Việt và nghĩa tiếng Nhật diễn giải bằng tiếng Việt; hướng tới học qua cấu tạo và mối quan hệ giữa các chữ.

Mở trực tiếp **[Kanji_N5-N1_Workspace.html](Kanji_N5-N1_Workspace.html)** bằng Chrome hoặc Edge. Không cần cài runtime, chạy server hay kết nối Internet. Toàn bộ 2.383 bản ghi, dữ liệu nét/đồ thị, mẫu nhận diện dẫn xuất và mã ứng dụng nằm trong HTML (~16,94 MB). Các liên kết nguồn bên ngoài cần Internet.

- Chọn cấp, tìm chữ/Hán Việt có hoặc không dấu/nghĩa Việt/cách đọc. Tìm kiếm cũng bao gồm bộ thủ và nghĩa Anh trong nguồn.
- Mỗi thẻ có chữ, âm Hán Việt, nghĩa Việt ngắn và trạng thái học. Dữ liệu còn thiếu được báo bằng tiếng Việt.
- Chọn chữ để đọc chi tiết, ghi chú, đổi trạng thái hoặc ôn tập theo bộ lọc hiện tại.
- Dùng **Xuất tiến độ** để sao lưu; **Nhập tiến độ** gộp dữ liệu, giữ ghi chú khác. File N5 cũ dạng `known` vẫn được hỗ trợ.
- Phím `/` tìm kiếm; `←`/`→` chuyển chữ; `Space` đổi trạng thái khi không nhập liệu hoặc thao tác nút. Giao diện sáng/tối được ghi nhớ.

Tiến độ lưu trong trình duyệt tại khóa cũ `kanji-n5n1-workspace-v1`, độc lập với dữ liệu từ điển. Cùng file được chuyển sang đường dẫn/trình duyệt khác có thể có vùng lưu trữ khác, đặc biệt với `file://`; hãy xuất trước khi chuyển. Ứng dụng báo rõ khi không lưu được. Không tự xóa localStorage hoặc cache cũ.

Phase 0–1 đã xây dựng nền tảng và dữ liệu Vietnamese-first; hardening tự rà soát 84 N5, tách nghĩa học trước/mở rộng/chuyên biệt và đề xuất lộ trình riêng. **Bản dịch Việt vẫn chờ thẩm định độc lập**. Phase 2 có 20 chủ đề gốc, 12 nhóm con, 214 nhóm bộ thủ, nhóm số nét/tần suất/lớp Nhật và bộ lọc kết hợp. Mọi N5 có chủ đề có căn cứ; phần lớn N4–N1 còn chưa phân chủ đề và thiếu nghĩa Việt. Phase 3 nhập nét KanjiVG cho cả 2.383 chữ, phân loại cấu trúc có căn cứ cho 2.084 chữ; 299 chữ chưa đủ căn cứ vị trí. Đây là phân rã hình dạng, chưa thẩm định ngôn ngữ học độc lập. HSK chỉ là tham khảo tiếng Trung; phân cấp JLPT là nguồn cộng đồng, không phải danh sách chính thức.

Dùng thanh **Theo chủ đề / Theo bộ thủ / Theo số nét / Theo tần suất** để duyệt một chiều; chọn nhóm sẽ thêm điều kiện vào các bộ lọc đang dùng. Mở **Kết hợp cấp học…** để chọn nhiều cấp, khoảng nét, lớp nguồn Nhật hoặc cấu trúc. Các thẻ bộ lọc cho phép bỏ từng điều kiện; **Xóa bộ lọc** trở về toàn bộ 2.383 chữ. Nhấp thẻ nhóm trong chi tiết để mở nhóm đó. Số cạnh mỗi nhóm tính theo các bộ lọc còn lại, có tiến độ đã thuộc/đang học. Thay đổi nhóm vẫn giữ chữ đang chọn nếu còn phù hợp. Xem [báo cáo Phase 2](docs/PHASE_2_CLASSIFICATION.md).

**Đồ thị Kanji** mở chữ đang chọn: Cấu tạo, Truy ngược, Chữ liên quan và Kanji DNA. Nhấp node để làm trung tâm; lùi/tiến, breadcrumb và nút chữ ban đầu giữ lịch sử. Node ngoài cấp đang lọc vẫn mở được, có thông báo và không đổi bộ lọc thư viện. Tô nét theo stroke IDs thật; hover/focus node để xem phần nét tương ứng. Dùng +/− và kéo nền để zoom/pan bằng chuột hoặc cảm ứng. Enter/Space chọn node, phím mũi tên chuyển focus, Escape về thư viện. **Xem dạng độc lập** là thao tác riêng vì phân rã trong chữ cha có thể khác khi đứng riêng. Xem [báo cáo Phase 3](docs/PHASE_3_KNOWLEDGE_GRAPH.md).

**Tra cứu cấu tạo** mở thư viện thành phần, 214 bộ thủ và họ hình dạng. Thêm nhiều thành phần để tìm AND/OR, đặt số occurrence tối thiểu/vị trí, chọn trực tiếp hoặc mọi tầng và partial khi cần. Kết quả có evidence, mở graph với các nét khớp và nút quay lại giữ truy vấn. Bộ thủ từ điển được truy riêng với hình dạng của bộ/biến thể; họ chữ không được coi là họ biểu âm.

Nút **✎ cạnh ô tìm kiếm** mở vùng viết trống: chuột/ngón tay/bút qua Pointer Events, bỏ nét/làm lại/xóa, rồi **Tìm ứng viên**. Có chế độ viết toàn chữ hoặc vẽ thành phần để đưa vào truy vấn cấu tạo; không tự chọn ứng viên đầu. Nhận diện **đang thử nghiệm, chưa kiểm chứng trên tập chữ viết tay thật**. Top 10 là xếp hạng khoảng cách, không phải xác suất. Recognition Lab cho phép tự gắn nhãn và xuất lượt đo riêng, không đổi tiến độ. Xem [báo cáo và hướng dẫn Phase 4](docs/PHASE_4_COMPONENT_HANDWRITING.md).

Xem [roadmap](ROADMAP.md), [nguồn và giấy phép](docs/DATA_SOURCES.md), [schema](docs/DATA_SCHEMA.md), [audit, coverage và kiểm thử](docs/DATA_QUALITY.md).

Phát triển bằng HTML/CSS/Vanilla JS. `data/kanji.json` là dữ liệu chuẩn; `scripts/workspace.js` là nguồn runtime. Chạy `python scripts/package_html.py` để đóng gói, hoặc `python scripts/build_data.py` để tái tạo dữ liệu từ snapshot nguồn đã commit; cả hai đều chạy offline trên clone mới. SHA-256 bảo vệ archive và từng file. `python scripts/download_sources.py` chỉ giải nén cache offline; tải bản cập nhật chỉ xảy ra khi dùng `--candidate <thư-mục-mới>`. Xem quy trình chấp nhận snapshot và bảo toàn dữ liệu tại [báo cáo hardening](docs/PHASE_1_HARDENING.md). Người học không cần các công cụ phát triển này.

Kiểm tra: `python tests/validate_data.py`, `python tests/classification_data.py`, `python tests/graph_data.py`, `python tests/recognition_data.py`, `python tests/rebuild.py`; `node tests/classification.cjs`, `node tests/graph.cjs`, `node tests/graph-hardening.cjs`, `node tests/bundle-codec.cjs`, `node tests/explorer.cjs`, `node tests/recognition.cjs`. Kiểm thử trình duyệt: cài Playwright tạm như trước, rồi chạy `node tests/browser.cjs`, `node tests/classification-browser.cjs`, `node tests/graph-browser.cjs`, `node tests/explorer-browser.cjs`, `node tests/handwriting-browser.cjs`; dùng Chrome cài sẵn hoặc đặt `KANJI_BROWSER`. Đặt `KANJI_EVIDENCE=docs/evidence/phase4` cho regression cũ để giữ evidence các phase trước. `node tests/recognition-benchmark.cjs` đo riêng template/synthetic và ghi rõ chữ viết tay thật NOT RUN. Các bài test dùng profile tạm, không đụng dữ liệu người học.

Dữ liệu chuẩn và bản dịch phái sinh dùng [CC BY-SA 4.0](docs/licenses/CC-BY-SA-4.0.txt). Có dữ liệu OpenJLPT, danh sách Jonathan Waller, JMdict/KANJIDIC2 của James William BREEN và EDRDG. Dữ liệu tham khảo HSK của binhbuithithanh/hanzi-sino-vietnamese dùng CC BY 4.0. Ghi công, thay đổi và giới hạn được nêu tại [DATA_SOURCES](docs/DATA_SOURCES.md); không ngụ ý tác giả nguồn bảo trợ dự án.
