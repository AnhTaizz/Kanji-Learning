# Quality track — Phase 7.1 trước Phase 10

**Hiện tại sau Phase 10.1:** thêm 42 dòng nghĩa Việt ở đúng sense JMdict và 13 form có mapping biên soạn; snapshot nối thêm đúng ba entry 授業・授ける・授かる từ full pin cũ. Có **567/6.892 sense Việt**, còn **6.325 sense chưa Việt**, **4.909 form unresolved**; 46 form manual và 1.399 candidate được giữ riêng. [Ledger source/version/locator/inputs/issues](../data/learner-experience-review.json). 今日・大人・明日 giữ kana nguyên từ. Chức danh 教授・助教授 cần đối chiếu hệ thống/thời kỳ, không tự đồng nhất với chức danh Việt. Independent review và real handwriting vẫn chưa thực hiện. Các mốc dưới đây là lịch sử.

**Cập nhật sau Phase 7.1:** đã thêm toàn bộ 298 N2 + 1.265 N1 thiếu nghĩa Việt học trước, linked targets đạt N5 84/84 và N4 169/169, thêm 192 dòng nghĩa từ và 14 mapping đơn Kanji. Còn **6.362/6.887 sense chưa Việt**, **4.918 form unresolved**. Nội dung đã biên soạn vẫn **editorial self-review / independent pending**, không đóng phần thẩm định chuyên gia. [Issues thuật ngữ và ngữ cảnh](../data/knowledge-completion-review.json), [báo cáo](PHASE_7_1_COMPLETION.md). Bảng bên dưới là baseline lịch sử trước đợt bổ sung, không phải coverage hiện tại.

Phase 8 không dùng số lượng thẻ để thay cho chất lượng nội dung. Những khoảng trống của Phase 7 vẫn được giữ trong coverage và hàng chờ duyệt.

Phase 9 giữ nguyên toàn bộ số liệu dưới đây. Lộ trình/cá nhân hóa không đóng bất kỳ mục thẩm định ngôn ngữ hoặc handwriting nào. Thực hiện sau Phase 9, trước final release theo thứ tự: (1) sửa lỗi N5/N4 ảnh hưởng đáp án và linked sentence targets; (2) từng batch nghĩa N2/N1 và sense Việt có locator/restrictions, giữ bản trước; (3) đối chiếu reading unresolved với nguồn, giữ nguyên từ khi chưa đủ căn cứ; (4) người duyệt Nhật–Việt thực tế và tập handwriting thật có protocol/provenance riêng. Mỗi batch chạy coverage/source/build/regression, cập nhật card signature và báo rõ lịch nội dung cũ; không tạo review giả để chuyển lịch sang nội dung mới. Chỉ đóng phạm vi được người duyệt thực tế xác nhận.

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
