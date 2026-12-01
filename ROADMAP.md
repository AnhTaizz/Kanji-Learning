# Roadmap

Phase 0–1 và hardening đã triển khai. Phase 2 thêm taxonomy và workspace phân loại; các phase sau cần dữ liệu có nguồn, tiêu chí kiểm chứng và kiểm thử hồi quy tiến độ.

| Phase | Nội dung | Trạng thái |
| --- | --- | --- |
| 0 | Project Foundation | Audit, tài liệu, schema, build và kiểm thử đã triển khai |
| 1 | Vietnamese-first Data | Đủ trường cho 84 N5; bản dịch chờ thẩm định độc lập; N4–N1 chưa đủ nghĩa Việt |
| 2 | Multidimensional Classification | Đã có chủ đề/bộ thủ/bộ lọc; Phase 3 đã bổ sung 2.084 gán cấu trúc có căn cứ |
| 3 | Kanji Knowledge Graph & Recursive Decomposition | Đã có cây occurrence KanjiVG, truy ngược, graph/DNA và tô nét; giữ các giới hạn nguồn |
| 4 | Component Explorer, Radical Explorer, Kanji Families & Handwriting Search | Đã có explorer/họ hình dạng, canvas, Top 10 và Lab; nhận diện thử nghiệm, benchmark chữ viết tay thật NOT RUN |
| 5 | Similar Kanji, Vietnamese Mnemonics & Hán Việt Bridge | Đã có so sánh 2–4 glyph, 34 nhóm, 88 mẹo, mẹo cá nhân và 18 mục Bridge; biên soạn chờ thẩm định độc lập |
| 6 | Full-screen Learning Workspace | Đã có shell thống nhất, detail tabs, Focus, cuộn riêng, panel resize/collapse, mobile list/detail và state theo workspace |
| 7 | Contextual Vocabulary, Readings & Example Sentences | Đã có 820 nghĩa Việt canonical, lexical JMdict chọn lọc, Reading Map/câu/Reading Mode; N2/N1 và nhiều sense còn thiếu, thẩm định độc lập pending |
| 8 | Kanji Builder, Practice & Spaced Repetition | Chưa triển khai SRS; giữ flashcard cơ bản |
| 9 | Personalized Learning Path | Chưa triển khai |
| 10 | Offline Packaging & Final Polish | Chưa hoàn thiện toàn diện; dữ liệu Phase 1 đã được nhúng offline |

Phase 3 giữ riêng ngữ cảnh SVG, không thay subtree bằng phân rã đứng riêng của ký tự. Nhãn phon chỉ là metadata chưa thẩm định; không tạo cạnh biểu âm/biểu nghĩa hoặc từ nguyên.

Phase 4 đã triển khai (xem [báo cáo](docs/PHASE_4_COMPONENT_HANDWRITING.md)):

- Tìm Kanji bằng thành phần, duyệt Radical Explorer và Kanji Families có bằng chứng.
- Vẽ chữ hoặc thành phần bằng chuột, ngón tay hoặc bút cảm ứng, tìm ứng viên rồi truy ngược các chữ chứa nó.
- Đã đo sơ bộ Kanji Canvas ở commit ghim; code có license kiểu MIT kèm backlink, provenance/quyền từng mẫu ref-patterns chưa xác minh riêng nên không nhập upstream vào sản phẩm.
- Đã tạo mẫu dẫn xuất từ KanjiVG, giữ nguồn/ShareAlike; index nhận diện tạo lazy, khoảng cách hình dạng với assignment nét. Có template/synthetic benchmark, chưa có tập chữ viết tay thật đủ điều kiện đánh giá.
- Giữ path SVG, stroke IDs/thứ tự và occurrence; template nhận diện không thay thế evidence nét nguồn. Chưa triển khai bài tập/SRS của phase sau.

Phase 5 đã triển khai [so sánh/mẹo nhớ/Bridge](docs/PHASE_5_COMPARISON_MNEMONICS.md). Các gợi ý thuật toán, nhóm biên soạn, chung thành phần/cách đọc và cặp cá nhân được giữ riêng; không có kết luận biểu âm/từ nguyên từ hình dạng. Recognition real handwriting vẫn NOT RUN.

Phase 6 đã triển khai [workspace thống nhất](docs/PHASE_6_UNIFIED_WORKSPACE.md); giữ source context/tiến độ và các engine Phase 0–5. Trong Phase 6 chưa triển khai SRS, thay thuật toán nhận diện hoặc các Phase 7–10.

Phase 7 đã thêm [kiến thức Việt/từ vựng/câu và Reading Mode](docs/PHASE_7_KNOWLEDGE_ENRICHMENT.md), giữ restrictions/nguồn/review status và nguyên dữ liệu graph/recognition. Chưa coi coverage hiện có là dữ liệu được chuyên gia duyệt.

Đề xuất Phase 8: dùng stable target IDs/API đã chuẩn bị để xây luyện tập và lịch SRS có migration progress riêng, kiểm thử export/import/recovery và khả năng giải thích lịch ôn. Loại thẻ theo Kanji/từ/kana/câu/nhầm lẫn/component cần điều kiện đủ dữ liệu, không ép từ unresolved vào câu hỏi phân bổ reading. Không thực hiện scheduler hoặc bài tập hoàn chỉnh trong Phase 7.
