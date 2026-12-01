# Roadmap

Phase 0–1 và hardening đã triển khai. Phase 2 thêm taxonomy và workspace phân loại; các phase sau cần dữ liệu có nguồn, tiêu chí kiểm chứng và kiểm thử hồi quy tiến độ.

| Phase | Nội dung | Trạng thái |
| --- | --- | --- |
| 0 | Project Foundation | Audit, tài liệu, schema, build và kiểm thử đã triển khai |
| 1 | Vietnamese-first Data | Đủ trường cho 84 N5; bản dịch chờ thẩm định độc lập; N4–N1 chưa đủ nghĩa Việt |
| 2 | Multidimensional Classification | Đã có 20 chủ đề gốc, nhóm con, 214 nhóm bộ thủ và bộ lọc kết hợp; cấu trúc chưa có nguồn nên chưa gán |
| 3 | Kanji Knowledge Graph & Recursive Decomposition | Đã có cây occurrence KanjiVG, truy ngược, graph/DNA và tô nét; giữ các giới hạn nguồn |
| 4 | Component Explorer, Radical Explorer, Kanji Families & Handwriting Search | Chưa triển khai; chuẩn bị dữ liệu nét và nghiên cứu client-side |
| 5 | Similar Kanji Comparison & Hán Việt Bridge | Chưa triển khai |
| 6 | Full-screen Learning Workspace | Chưa triển khai thiết kế mới; giữ nút toàn màn hình cũ |
| 7 | Contextual Vocabulary, Readings & Example Sentences | Chưa triển khai |
| 8 | Kanji Builder, Practice & Spaced Repetition | Chưa triển khai SRS; giữ flashcard cơ bản |
| 9 | Personalized Learning Path | Chưa triển khai |
| 10 | Offline Packaging & Final Polish | Chưa hoàn thiện toàn diện; dữ liệu Phase 1 đã được nhúng offline |

Phase 3 giữ riêng ngữ cảnh SVG, không thay subtree bằng phân rã đứng riêng của ký tự. Nhãn phon chỉ là metadata chưa thẩm định; không tạo cạnh biểu âm/biểu nghĩa hoặc từ nguyên.

Phase 4 dự kiến:

- Tìm Kanji bằng thành phần, duyệt Radical Explorer và Kanji Families có bằng chứng.
- Vẽ chữ hoặc thành phần bằng chuột, ngón tay hoặc bút cảm ứng, tìm ứng viên rồi truy ngược các chữ chứa nó.
- Đánh giá Kanji Canvas: mã JavaScript client-side có license kiểu MIT kèm backlink; phải kiểm tra riêng provenance/license của ref-patterns trước khi dùng. Chưa nhập thư viện/dữ liệu nhận diện ở Phase 3.
- Có thể tạo tập mẫu riêng từ đường nét KanjiVG đã ghim, giữ attribution/ShareAlike, chuẩn hóa tọa độ và đánh giá độc lập nhận diện chữ/thành phần. Không cần backend, GPU hay AI model.
- Tái sử dụng path SVG, stroke IDs/thứ tự và occurrence để tô nét, hoạt ảnh và luyện viết; hiện chưa triển khai nhận diện hay bài tập viết.
