# Kanji-Learning

Công cụ học Kanji cá nhân dành cho người Việt, từ N5 đến N1. Học qua chữ, âm Hán Việt và nghĩa tiếng Nhật diễn giải bằng tiếng Việt; hướng tới học qua cấu tạo và mối quan hệ giữa các chữ.

Mở trực tiếp **[Kanji_N5-N1_Workspace.html](Kanji_N5-N1_Workspace.html)** bằng Chrome hoặc Edge. Không cần cài runtime, chạy server hay kết nối Internet. Toàn bộ 2.383 bản ghi và mã ứng dụng nằm trong HTML (~4,3 MB). Các liên kết từ điển bên ngoài cần Internet.

- Chọn cấp, tìm chữ/Hán Việt có hoặc không dấu/nghĩa Việt/cách đọc. Tìm kiếm cũng bao gồm bộ thủ và nghĩa Anh trong nguồn.
- Mỗi thẻ có chữ, âm Hán Việt, nghĩa Việt ngắn và trạng thái học. Dữ liệu còn thiếu được báo bằng tiếng Việt.
- Chọn chữ để đọc chi tiết, ghi chú, đổi trạng thái hoặc ôn tập theo bộ lọc hiện tại.
- Dùng **Xuất tiến độ** để sao lưu; **Nhập tiến độ** gộp dữ liệu, giữ ghi chú khác. File N5 cũ dạng `known` vẫn được hỗ trợ.
- Phím `/` tìm kiếm; `←`/`→` chuyển chữ; `Space` đổi trạng thái khi không nhập liệu hoặc thao tác nút. Giao diện sáng/tối được ghi nhớ.

Tiến độ lưu trong trình duyệt tại khóa cũ `kanji-n5n1-workspace-v1`, độc lập với dữ liệu từ điển. Cùng file được chuyển sang đường dẫn/trình duyệt khác có thể có vùng lưu trữ khác, đặc biệt với `file://`; hãy xuất trước khi chuyển. Ứng dụng báo rõ khi không lưu được. Không tự xóa localStorage hoặc cache cũ.

Phase 0–1 đã xây dựng nền tảng, dữ liệu chuẩn và giao diện Vietnamese-first. 84/84 chữ N5 đủ trường bắt buộc; **bản dịch Việt của dự án vẫn chờ thẩm định độc lập**, chưa được tuyên bố là bộ Gold đã kiểm chứng hoàn toàn. N4–N1 có cách đọc/số nét/bộ thủ; nghĩa Việt còn thiếu. HSK chỉ nằm trong mục tham khảo tiếng Trung, không làm nghĩa hoặc phân rã chuẩn cho tiếng Nhật. Phân cấp JLPT là danh sách cộng đồng, không phải danh sách chính thức.

Xem [roadmap](ROADMAP.md), [nguồn và giấy phép](docs/DATA_SOURCES.md), [schema](docs/DATA_SCHEMA.md), [audit, coverage và kiểm thử](docs/DATA_QUALITY.md).

Phát triển bằng HTML/CSS/Vanilla JS. `data/kanji.json` là dữ liệu chuẩn; `scripts/workspace.js` là nguồn runtime. Chạy `python scripts/package_html.py` để đóng gói, hoặc `python scripts/build_data.py` để tái tạo dữ liệu từ snapshot nguồn đã commit; cả hai đều chạy offline trên clone mới. SHA-256 bảo vệ archive và từng file. `python scripts/download_sources.py` chỉ giải nén cache offline; tải bản cập nhật chỉ xảy ra khi dùng `--candidate <thư-mục-mới>`. Xem quy trình chấp nhận snapshot và bảo toàn dữ liệu tại [báo cáo hardening](docs/PHASE_1_HARDENING.md). Người học không cần các công cụ phát triển này.

Kiểm tra: `python tests/validate_data.py`, `python tests/rebuild.py`, `node --check scripts/workspace.js`. Kiểm thử trình duyệt: `npm.cmd install --prefix .work --no-save --package-lock=false playwright`, rồi `node tests/browser.cjs`; dùng Chrome cài sẵn hoặc đặt `KANJI_BROWSER` tới executable khác tương thích Chromium. Bộ kiểm thử dùng profile tạm, không đụng dữ liệu người học.

Dữ liệu chuẩn và bản dịch phái sinh dùng [CC BY-SA 4.0](docs/licenses/CC-BY-SA-4.0.txt). Có dữ liệu OpenJLPT, danh sách Jonathan Waller, JMdict/KANJIDIC2 của James William BREEN và EDRDG. Dữ liệu tham khảo HSK của binhbuithithanh/hanzi-sino-vietnamese dùng CC BY 4.0. Ghi công, thay đổi và giới hạn được nêu tại [DATA_SOURCES](docs/DATA_SOURCES.md); không ngụ ý tác giả nguồn bảo trợ dự án.
