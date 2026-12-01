# Quality track — Phase 7.1 trước Phase 10

Phase 8 không dùng số lượng thẻ để thay cho chất lượng nội dung. Những khoảng trống của Phase 7 vẫn được giữ trong coverage và hàng chờ duyệt.

| Ưu tiên | Công việc | Baseline còn thiếu | Điều kiện đóng |
|---|---|---:|---|
| P1 | Nghĩa Việt N2 / N1 theo batch | 298 / 1.265 chữ | Input curation, source locator/version, self-review và coverage; sau đó đưa vào pool nghĩa |
| P1 | Linked lexical targets trong câu N5 / N4 | 27 / 40 chữ | Exact form/sense/span, giữ đúng dạng câu và okurigana; có mặt chữ chưa đủ |
| P1 | Thẩm định Nhật–Việt độc lập | Chưa thực hiện | Người duyệt thực tế, phạm vi và sửa đổi được ghi rõ; không lấy test cấu trúc làm review ngôn ngữ |
| P2 | Sense Việt lexical | 6.554 sense | Theo sense, giữ restrictions/nguồn và bản trước; không dịch chỉ để tạo thẻ |
| P2 | Reading Map | 4.918 form unresolved | Alignment có nguồn/phương pháp và đối chiếu; giữ nguyên từ nếu chưa chắc chắn |
| P2 | Đủ inventory đồng hình/cách đọc cho câu hỏi chấm tự động | Tập chọn chưa bao trùm full JMdict | Audit full archive đúng pin hoặc thêm ngữ cảnh rõ; cách đọc ngoài tập không tự chấm sai |
| P2 | Distractors nghĩa Việt | Mới có 12 tập tự rà soát | Khác khái niệm theo nghĩa đang học; khác chuỗi không đủ làm distractor |
| P2 | Real handwriting evaluation | 0 mẫu thật có thẩm định | Tập thật tách template/synthetic, có provenance và protocol; không dùng SVG pointer replay để chứng nhận accuracy |

Ưu tiên lỗi ảnh hưởng trực tiếp N5/N4, sau đó mở rộng có kiểm soát. Phase 8 loại chữ thiếu nghĩa khỏi dạng nghĩa, không dùng alignment unresolved/candidate để chấm reading theo ký tự, loại structure/fragment/variant không đủ căn cứ khỏi Builder. Không bắt buộc hoàn tất dịch trong Phase 8; Phase 9 không được tự xem backlog này là đã xong.
