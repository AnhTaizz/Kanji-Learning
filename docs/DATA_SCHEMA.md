# Schema dữ liệu — version 1

Bổ sung hardening: `meaningNotes` chứa commonVi/extendedVi/rareVi, lý do, nguồn, bản dịch cũ và cờ self-review; `hanVietNotes` đánh dấu âm nguồn chưa xếp hạng/cần đối chiếu. `learningPath` tách cấp nguồn khỏi thứ tự học đề xuất. Xem [hardening](PHASE_1_HARDENING.md). Dữ liệu nhập và lớp curated có file riêng, được áp dụng sau chuẩn hóa; không sửa trực tiếp canonical để bổ sung kiến thức.

`data/kanji.json` và `#kanjiDataset` trong HTML chứa cùng một object: `schemaVersion`, `sources`, `classificationGroups`, `componentNodes`, `referenceRadicals`, `records`. Build đồng bộ hai bản; test phát hiện bản nhúng lỗi thời. Runtime đọc JSON nhúng, không fetch dữ liệu.

| Trường bản ghi | Kiểu / ý nghĩa |
| --- | --- |
| `id`, `character` | `kanji-<Unicode code point viết hoa>` và đúng một Unicode scalar; không phụ thuộc cấp |
| `jlptLevel` | Một cấp tham khảo N5–N1; nếu nguồn trùng cấp, giữ cấp dễ nhất, lưu nguồn còn lại trong legacyReference |
| `hanViet`, `hanVietAlternatives` | Âm chính nullable và mảng âm khác; không phải nghĩa. NFC; N5 chọn âm có mặt trong KANJIDIC2, các cấp khác giữ thứ tự nguồn, chưa xếp độ phổ biến |
| `meaningVi`, `shortMeaningVi`, `meaningEn` | Mảng nghĩa Việt, tóm tắt Việt nullable, mảng nghĩa Anh nguồn. Không lấy nghĩa HSK làm nghĩa Nhật |
| `onyomi`, `kunyomi`, `nanori` | Mảng cách đọc. On Katakana, Kun Hiragana. Giữ `.` okurigana và `-` tiền/hậu tố; không suy ra cách đọc mới |
| `readingAvailability` | `listed` hoặc `not-listed-in-source` riêng cho On/Kun. Mảng rỗng không có nghĩa là lỗi nếu nguồn không liệt kê |
| `readingTransformations` | Mảng `{field, original, normalized, rule}`. Chuyển hệ kana khi nguồn dùng Katakana cho âm Kun đơn vị đo; giữ nguyên chính tả, dấu và bản gốc |
| `strokeCount`, `frequency`, `grade` | Số nét nguyên dương; hạng tần suất và lớp tiểu học Nhật có thể null. Frequency giữ từ OpenJLPT |
| `radical` | `{id: radical-N, number: 1..214, character}`; bộ thủ từ điển, khác với cấu tạo |
| `components`, `structure` | Mảng occurrence cấu tạo và cấu trúc không gian nullable. Hiện rỗng/null vì chưa có nguồn Nhật được thẩm định |
| `topics`, `families` | Mảng ID nhiều nhóm cho một chữ; không nhân bản chữ. Hiện rỗng |
| `mnemonicVi` | Nullable; liên tưởng sư phạm, không phải từ nguyên. Hiện chưa có bản đã thẩm định cho tiếng Nhật |
| `vocabulary` | `{text, reading, meaningVi, sourceId}`; hiện chỉ có text từ OpenJLPT, các trường bổ sung null |
| `similarCharacters`, `variants`, `relations` | Mảng có nguồn; hiện rỗng. Không tự ghép dạng giản/phồn/Nhật bằng hình dáng |
| `sources` | Mảng `{sourceId, locator, fields}` nối nguồn và trường; metadata nguồn gốc gồm URL, commit/ngày/hash, giấy phép, ghi công ở cấp bundle |
| `validationStatus` | `{status, missingFields, meaningVi, hanViet, decomposition}`; không gộp “đủ trường” và “đã thẩm định độc lập” |
| `legacyReference` | Toàn bộ bản ghi OpenJLPT cũ, HSK trùng đúng ký tự nếu có; chỉ làm bằng chứng/tham khảo, không dùng làm fallback tri thức chuẩn |

Thiếu dữ liệu dùng null/mảng rỗng, không dùng chuỗi giả như `unknown` để đạt coverage. Trường bắt buộc để hoàn chỉnh dữ liệu học: âm Hán Việt, nghĩa Việt đầy đủ và ngắn, số nét, bộ thủ, ít nhất một nhóm On/Kun. Mọi thiếu hụt có trong `missingFields` và `data/coverage.json`. N5 電 và 校 không có Kun trong snapshot; không tạo Kun để đạt chỉ tiêu.

Chuẩn bị graph, chưa triển khai graph/index/UI: một occurrence component có `{nodeId, occurrence, position, sourceId}`; có thể mở rộng `path`, `analysisType` và locator bằng chứng. `occurrence` phân biệt hai 木 trong 林 hoặc ba 木 trong 森; thứ tự mảng và `position` giữ vị trí. `componentNodes` có ID độc lập và không bắt buộc thuộc JLPT, nhờ đó hỗ trợ phân rã nhiều tầng. Khi có dữ liệu, xây adjacency/reverse index từ ID, giữ mọi occurrence; cần kiểm tra chu trình và nguồn trước khi duyệt đệ quy.

Các loại quan hệ dự kiến: `HAS_COMPONENT`, `HAS_RADICAL`, `RADICAL_VARIANT`, `PHONETIC_COMPONENT`, `SEMANTIC_COMPONENT`, `SIMILAR_SHAPE`, `SHARED_COMPONENT`, `SAME_TOPIC`, `USED_IN_WORD`. Mỗi cạnh cần `targetId`, `sourceId`, locator bằng chứng và loại phân tích. Bộ thủ có miền ID riêng; nhóm có `{id, nameVi, dimension, sourceId}`; từ vựng có miền ID riêng khi nâng cấp. Biến thể như 水/氵 phải có bằng chứng; không suy từ văn bản ví dụ. Phân rã hình dạng, vai trò biểu âm/biểu nghĩa, từ nguyên và mẹo nhớ là các lớp khác nhau. Hiện không có cạnh giả để minh họa.

Tiến độ giữ nguyên schema riêng version 1: `{version:1, updatedAt, progress:{[character]:{status:'new'|'learning'|'mastered', note, ...unknownFields}}, ...unknownMetadata}` tại khóa `kanji-n5n1-workspace-v1`. Theme giữ `kanji-n5n1-theme-v1`. Khóa cũ `kanji-n5-tai-v1` với `known` được gộp cho chữ chưa có tiến độ, không xóa dữ liệu gốc. Import `known` đổi trạng thái nhưng không xóa ghi chú. Version chưa hỗ trợ, JSON lỗi và bản ghi không hợp lệ bị từ chối nguyên khối. Nếu dữ liệu lưu lỗi, không tự ghi đè; xuất có kèm nguyên văn, nhập hợp lệ sẽ sao lưu khóa recovery trước khi ghi.
