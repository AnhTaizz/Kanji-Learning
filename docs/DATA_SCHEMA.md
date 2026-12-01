# Schema dữ liệu — version 1

Phase 3 thêm `graph` schemaVersion 1: các `glyphs` giữ rootNodeId, rootOccurrenceId, viewBox, strokes, groups nguyên gốc, occurrences và issues/quarantine. Node canonical vẫn dùng ID `kanji-...`; `componentNodes` bổ sung node ngoài JLPT, variant và fragment ngữ cảnh. Không sao chép canonical record vào graph. Node bộ thủ tái sử dụng `radicals`.

Occurrence có ID thuộc glyph, parentId/contextId, nodeId/physicalNodeId, element, children (occurrence IDs), sourceGroupIds/sourcePaths, segments chứa attributes nguồn, position/positions, strokeIds, partial/variant/split/incompleteParts và evidenceLocator. Một phần ký tự hoặc dãy part chưa đủ dùng node fragment, không coi là ký tự hoàn chỉnh. Nhãn chưa rõ vẫn null/unspecified. Groups giữ hierarchy gốc cả khi nhiều segment được ghép thành một occurrence; phần không gán nhãn không được tự đặt tên Kanji.

`record.components` là projection trực tiếp của root occurrence, có contextId/occurrenceId. Không dùng projection để thay subtree bằng cây ký tự độc lập. `graph-engine.js` truy vấn theo occurrence/context; phân rã đứng riêng chỉ mở khi người học chọn thao tác đó. `classification.js` ủy quyền API components/reverse cho graph engine khi có graph, vẫn hỗ trợ fixture dữ liệu cũ. Curated layer được áp dụng sau import; componentNodes biên soạn được nối với node nhập nguồn thay vì bị xóa, xung đột ID bị từ chối.

`window.KanjiLearning.graph`: `findNode`, `resolve`, `componentsOf`, `occurrenceTree`, `lookup`, `kanjiContainingComponent`, `sharedComponents`, `sameRadical`, `localSubgraph`, `metadata`; các Map nodes/glyphs/occurrences và dictionaryEdges có nguồn. Truy ngược dùng physical element đúng mã Unicode, mặc định bỏ partial/incomplete/self-subset, có lựa chọn includePartial trong API. SHARED_COMPONENT được tính từ reverse index, không lưu toàn bộ cặp chữ. HAS_COMPONENT là cạnh occurrence; HAS_RADICAL/RADICAL_VARIANT là cạnh nguồn từ điển, không phải cạnh hình dạng. Kiểm tra duplicate/dangling/self-edge/cycle trên cây ngữ cảnh, không nối đệ quy vô hạn các định nghĩa ký tự đứng riêng.

Source leaf nghĩa là KanjiVG không tách nhóm thêm trong glyph đó, không phải chứng minh chữ độc thể về lịch sử. Missing-source, source-leaf và context-only là trạng thái riêng. Structure chỉ gán từ vị trí nguồn rõ và partition nét đầy đủ, không giao nhau: left/right, top/bottom, các bộ ba rõ trục và nyo/tare đối ứng. Không phân biệt bao kín/bao một phần chỉ từ nhãn kamae vốn chưa thống nhất; không gán single từ việc không có subgroup.

Bổ sung hardening: `meaningNotes` chứa commonVi/extendedVi/rareVi, lý do, nguồn, bản dịch cũ và cờ self-review; `hanVietNotes` đánh dấu âm nguồn chưa xếp hạng/cần đối chiếu. `learningPath` tách cấp nguồn khỏi thứ tự học đề xuất. Xem [hardening](PHASE_1_HARDENING.md). Dữ liệu nhập và lớp curated có file riêng, được áp dụng sau chuẩn hóa; không sửa trực tiếp canonical để bổ sung kiến thức.

Bổ sung Phase 2: `classificationGroups` có 32 nhóm topic (20 gốc + 12 con) và tám loại structure; mỗi nhóm `{id, dimension, nameVi, parentId, sourceId}`. `topics` là mảng ID, `structure` là ID nullable. `classificationEvidence.topics` có `{groupId, sourceIds, locator, reasonVi}` cho mọi gán chủ đề; build từ chối thiếu evidence, group reference sai, ID trùng hoặc cây có chu trình. Các trường family/phonetic/semantic tiếp tục hỗ trợ overlay, chưa có dữ liệu thật; components và structure đã được bổ sung ở Phase 3.

`radicals` chứa 214 bản ghi `{id, number, character, standardCharacter, radicalSymbol, hanViet, hanVietAlternatives, meaningVi, meaningEn, strokeCount, variants, sources, missingFields, validationStatus}`. Ký tự chuẩn/symbol từ Unicode 17 CJKRadicals; glyph theo nguồn Nhật được giữ riêng khi có. Âm Hán Việt và số nét chỉ nhập khi khớp glyph KANJIDIC2. `variants` hiện chỉ có 氵/忄/亻, có locator KANJIDIC2 cho cùng số bộ; không chia thành nhóm mới. Đếm chữ trong bộ dựa trên `record.radical.number`, không dựa vào việc glyph biến thể trông giống nhau. Các bộ thiếu metadata không bị ẩn khỏi 214 nhóm.

`scripts/classification.js` dựng các nhóm JLPT, radical, strokes, frequency, grade và status từ dữ liệu hiện có. ID động: `jlpt:N5`, `radical-75`, `strokes:4`, `frequency:100|500|1000|rest|unknown`, `grade:<mã>`, `status:new|learning|mastered`. Các nhóm thiếu `topic:unclassified` và `structure:unclassified` được dựng lúc chạy, không gán thành dữ liệu thật. Lớp mã 8/9/10 không phải lớp tiểu học 8/9/10; nhãn UI phân biệt trung học/chữ dùng trong tên.

API nội bộ: `window.KanjiLearning.classification` cung cấp `query(filters)`, `groupsForKanji(character)`, `kanjiInGroup(id)`, `statistics(id, filters)`, `sameRadical(character)`, `sharedTopics(character)`, `componentsOf(character, recursive)`, `kanjiContainingComponent(nodeId, recursive)`. `query` kết hợp AND giữa các chiều và OR giữa các cấp trong `levels`. Mảng levels rỗng là mọi cấp. Các hàm trả tham chiếu tới cùng canonical records, không nhân bản bản ghi. Index nhóm có membership ancestor đã khử trùng; reverse components giữ node/occurrence, không tự tạo cạnh. Status được lấy bằng callback tiến độ hiện tại, không nằm trong knowledge bundle. `getFilters()` cung cấp trạng thái bộ lọc UI để kiểm tra/tái sử dụng.

`data/kanji.json` và `#kanjiDataset` trong HTML chứa cùng một object: `schemaVersion`, `sources`, `classificationGroups`, `componentNodes`, `radicals`, `referenceRadicals`, `records`, `graph`. Build đồng bộ hai bản; test phát hiện bản nhúng lỗi thời. Runtime đọc JSON nhúng, không fetch dữ liệu.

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
| `components`, `structure` | Projection occurrence trực tiếp và cấu trúc không gian nullable từ KanjiVG; giữ contextId/occurrenceId để truy cây nguồn |
| `topics`, `families` | Mảng ID nhiều nhóm cho một chữ; không nhân bản chữ. Topics đã có biên soạn Phase 2; families chưa có dữ liệu |
| `mnemonicVi` | Nullable; liên tưởng sư phạm, không phải từ nguyên. Hiện chưa có bản đã thẩm định cho tiếng Nhật |
| `vocabulary` | `{text, reading, meaningVi, sourceId}`; hiện chỉ có text từ OpenJLPT, các trường bổ sung null |
| `similarCharacters`, `variants`, `relations` | Mảng có nguồn; hiện rỗng. Không tự ghép dạng giản/phồn/Nhật bằng hình dáng |
| `sources` | Mảng `{sourceId, locator, fields}` nối nguồn và trường; metadata nguồn gốc gồm URL, commit/ngày/hash, giấy phép, ghi công ở cấp bundle |
| `validationStatus` | `{status, missingFields, meaningVi, hanViet, decomposition}`; không gộp “đủ trường” và “đã thẩm định độc lập” |
| `legacyReference` | Toàn bộ bản ghi OpenJLPT cũ, HSK trùng đúng ký tự nếu có; chỉ làm bằng chứng/tham khảo, không dùng làm fallback tri thức chuẩn |

Thiếu dữ liệu dùng null/mảng rỗng, không dùng chuỗi giả như `unknown` để đạt coverage. Trường bắt buộc để hoàn chỉnh dữ liệu học: âm Hán Việt, nghĩa Việt đầy đủ và ngắn, số nét, bộ thủ, ít nhất một nhóm On/Kun. Mọi thiếu hụt có trong `missingFields` và `data/coverage.json`. N5 電 và 校 không có Kun trong snapshot; không tạo Kun để đạt chỉ tiêu.

Graph/index/UI đã triển khai ở Phase 3 theo mô hình đầu tài liệu. `occurrence` trong projection là số thứ tự; `occurrenceId` định danh nhóm nét trong glyph, phân biệt hai 木 trong 林 và ba 木 qua cây 森 → 木 + 林. `componentNodes` có ID độc lập và không bắt buộc thuộc JLPT. Adjacency/reverse index giữ các occurrence; kiểm tra chu trình và nguồn trước khi duyệt đệ quy.

Các loại quan hệ dự kiến: `HAS_COMPONENT`, `HAS_RADICAL`, `RADICAL_VARIANT`, `PHONETIC_COMPONENT`, `SEMANTIC_COMPONENT`, `SIMILAR_SHAPE`, `SHARED_COMPONENT`, `SAME_TOPIC`, `USED_IN_WORD`. Mỗi cạnh cần `targetId`, `sourceId`, locator bằng chứng và loại phân tích. Bộ thủ có miền ID riêng; nhóm có `{id, nameVi, dimension, sourceId}`; từ vựng có miền ID riêng khi nâng cấp. Biến thể như 水/氵 phải có bằng chứng; không suy từ văn bản ví dụ. Phân rã hình dạng, vai trò biểu âm/biểu nghĩa, từ nguyên và mẹo nhớ là các lớp khác nhau. Hiện không có cạnh giả để minh họa.

Tiến độ giữ nguyên schema riêng version 1: `{version:1, updatedAt, progress:{[character]:{status:'new'|'learning'|'mastered', note, ...unknownFields}}, ...unknownMetadata}` tại khóa `kanji-n5n1-workspace-v1`. Theme giữ `kanji-n5n1-theme-v1`. Khóa cũ `kanji-n5-tai-v1` với `known` được gộp cho chữ chưa có tiến độ, không xóa dữ liệu gốc. Import `known` đổi trạng thái nhưng không xóa ghi chú. Version chưa hỗ trợ, JSON lỗi và bản ghi không hợp lệ bị từ chối nguyên khối. Nếu dữ liệu lưu lỗi, không tự ghi đè; xuất có kèm nguyên văn, nhập hợp lệ sẽ sao lưu khóa recovery trước khi ghi.
