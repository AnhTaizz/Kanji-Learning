# Phase 8 — Practice Engine, Kanji Builder và SRS

Đã triển khai trên `feat/phase-08-practice-srs`, từ baseline `5e7efbc87fa9e9d8197522be52b078e404aa38a5` / PR #7, HTML 20.584.362 byte. Working tree ban đầu sạch; PR #1–#7 mở/chưa merge khi audit. Không sửa main, merge PR, deploy Vercel hoặc triển khai Phase 9–10.

PR: [#8 — Phase 8: source-bound practice, Kanji Builder and offline FSRS review](https://github.com/AnhTaizz/Kanji-Learning/pull/8), stacked vào `feat/phase-07-knowledge-enrichment`; đã push, đang mở và chưa merge.

Ứng dụng vẫn một HTML/CSS/Vanilla JS chạy offline lần đầu. Có dashboard hôm nay, phiên học, FSRS-6, Builder và luyện nét trong vùng Ôn tập Phase 6. Canonical/editorial/lexical/graph/recognition data Phase 7 giữ nguyên; progress/status/note/mnemonic/cặp nhầm cũ giữ riêng. Tổng **19.350 card đủ điều kiện** là khả năng sinh bài theo nguồn, không phải đã học, nội dung đã thẩm định hoặc số Kanji mới.

## Readiness và nội dung

Baseline giữ 2.383 Kanji, 820 có nghĩa Việt, 3.290 lexical entries, 6.351 forms, 6.887 source senses (333 có Việt), 176 câu, 34 confusion groups và 106 mnemonic. [Audit quyết định](PHASE_8_AUDIT.md), [readiness đầy đủ và IDs bị loại](evidence/phase8/practice-readiness.json).

| Dạng | Unique cards | N5 | N4 | N3 | N2 | N1 | Không có occurrence trong 2.383 chữ |
|---|---:|---:|---:|---:|---:|---:|---:|
| Kanji → nghĩa Việt | 820 | 84 | 169 | 387 | 100 | 80 | 0 |
| Kanji → Hán Việt | 2381 | 84 | 169 | 387 | 398 | 1343 | 0 |
| Hán Việt → Kanji | 1369 | 105 | 192 | 409 | 415 | 974 | 0 |
| Nguyên từ → kana | 5227 | 981 | 1251 | 1745 | 1149 | 1737 | 400 |
| Reading theo ký tự trong từ | 44 | 32 | 12 | 0 | 0 | 0 | 0 |
| Từ → nghĩa Việt theo sense | 748 | 245 | 279 | 99 | 45 | 105 | 89 |
| Nghĩa Việt → từ | 748 | 245 | 279 | 99 | 45 | 105 | 89 |
| Phân biệt chữ | 66 | 31 | 17 | 12 | 5 | 1 | 0 |
| Cloze exact span | 355 | 153 | 208 | 53 | 11 | 5 | 0 |
| Chọn từ theo ngữ cảnh | 355 | 153 | 208 | 53 | 11 | 5 | 0 |
| Builder từ gợi ý | 825 | 18 | 51 | 118 | 140 | 498 | 0 |
| Builder nhìn chữ | 826 | 18 | 51 | 118 | 140 | 499 | 0 |
| Thứ tự nét | 2383 | 84 | 169 | 387 | 398 | 1345 | 0 |
| Viết theo mẫu | 2383 | 84 | 169 | 387 | 398 | 1345 | 0 |
| Tự nhớ và viết | 820 | 84 | 169 | 387 | 100 | 80 | 0 |

Từ/câu có thể dùng chung nhiều cấp, nên tổng các cột không là unique count. Reverse Hán Việt đếm nhóm reading nguồn; một chữ có nhiều alias có thể thuộc nhiều nhóm. Cấp là của Kanji trong spelling, không gán JLPT cho từ từ priority. Dạng từ không chứa canonical occurrence vẫn giữ source form/sense và chỉ xuất hiện khi bỏ giới hạn cấp (chọn cả 5 cấp); không mượn occurrence của spelling khác để gán cấp. Chọn không cấp nào cho pool rỗng.

- **Nghĩa Việt:** 1.563 chữ thiếu nghĩa không vào dạng nghĩa. Ưu tiên commonVi; nhập đồng nghĩa chưa liệt kê dùng self-assessment. MC nghĩa chỉ có 12 tập khái niệm tự rà soát; khác chuỗi chưa đủ làm distractor.
- **Hán Việt:** nhóm theo đúng dấu/thanh và các alias nguồn. Đao/Đạo không bị gộp. Reverse chấp nhận mọi canonical phù hợp trong nhóm, có thể có hai lựa chọn đúng; chọn một đáp án hợp lệ là đạt. Input thiếu dấu chưa khớp được tự đánh giá.
- **Kana:** nhóm theo exact spelling và các legal forms nguồn đã chọn, chấp nhận mọi reading trong nhóm và chuẩn hóa katakana/hiragana. Loại 143 prompt đã hiển thị ngay một đáp án kana. Cách đọc ngoài subset chuyển tự đánh giá. Chỉ 6 tập MC đã kiểm full archive đúng pin, với distractors không thuộc inventory đó.
- **Reading theo ký tự:** 44 assignment từ 19 form manual self-review, đối chiếu vị trí/reading KANJIDIC2 và reconstruction khi đủ mapping. Full word kana là ngữ cảnh cho bài phân bổ reading; không dùng kết quả này để chứng minh nhớ nguyên từ khi không có gợi ý. Candidate-only/unresolved, kể cả 今日/大人/明日, không sinh dạng này.
- **Vocabulary/cloze:** card nghĩa gắn exact form + source-versioned sense. 355 target spans tạo hai dạng cloze/context riêng. Dùng Unicode codepoint indexing và surface nguyên văn; không đổi thành dạng từ điển khác ngữ pháp. Prompt không render furigana đích. Từ khác có thể phù hợp: tự đánh giá, không tự chấm sai một lựa chọn ngoài ý định câu của dự án.

Full-pin audit phát hiện 学生 có がくしょう/がくそう và 先生 có các reading ở entry ngoài selected subset. Hai spelling này không được dùng cho MC tự chấm sai, và không tự thêm reading vào canonical data. [Receipt](evidence/phase8/kana-inventory-audit.json), tái kiểm bằng `python scripts/audit_practice_kana.py --archive <full-pin-JMdict_e.gz>`. Meaning/reading/câu/mapping vẫn self-review, independent linguistic review pending.

## Engine, Builder và viết

`practice-engine.js` tách source → eligibility → descriptor → prompt/check/choices; khởi tạo lazy, chỉ render câu hiện tại. `practiceReferences()` Phase 7 là reference ban đầu, không đủ điều kiện tự chấm. Exercise có stable ID/type/target, answers, context/explanation/evidence, content version/signature và eligibility. Nội dung, schedule, events và canonical source ở các lớp riêng.

Builder có 826 glyph đủ partition, hai chiều nhìn chữ/chọn phần và ghép từ gợi ý (825). Root partition 2–3 nhóm với trục/vị trí rõ, đầy đủ nét không giao nhau, physical identity và occurrence IDs thật. Click/Tab/Enter, touch hoặc drag/drop; token lặp có occurrence riêng, undo/reset/hint. Kết quả hiện đúng source glyph/các phần và mở graph. 299 chữ chưa phân loại không bị ép layout; enclosure/partial/variant/fragment/incomplete/split bị loại theo rule bảo thủ. 林 bị loại vì 木 trái có variant flag; 多/羽/炎 vẫn hỗ trợ lặp, 森 dùng 木 trên + 林 dưới. Không thay subtree đứng riêng hoặc gọi hình dạng là từ nguyên.

Stroke animation giữ nguyên path/transforms/order, phát từng nét, pause/replay, tốc độ và highlight. Guided tracing có mẫu đầy đủ/mờ/từng nét/ẩn dần/ẩn, Pointer Events mouse/touch/stylus API, undo/reset. Free recall chỉ dùng 820 chữ có nghĩa và gợi ý đủ phân biệt trong canonical pool; mẫu và aria label glyph ẩn trước đáp án, hiện model/số nét/Top 5 sau đó. Recognition giữ thuật toán thử nghiệm, số nét và khoảng cách không xác nhận viết đúng/thứ tự đúng; rating writing do người học chọn. Không lưu nét thành training hoặc Lab/canonical; draft nét chỉ thuộc phiên cá nhân.

## Scheduler và lịch học

[ts-fsrs 5.2.3](https://github.com/open-spaced-repetition/ts-fsrs/tree/v5.2.3), **FSRS-6**, commit `0d72a487efbd1ee57bae9a6265cf413b20ae4338`, © Open Spaced Repetition, [MIT](licenses/ts-fsrs-MIT.txt). Đã nghiên cứu API/model v6 mới; chọn synchronous UMD ghim nhỏ và có vectors cho lần tích hợp này, không optimizer/WASM hoặc dependency runtime. Fuzz tắt, short-term bật, weights/steps theo pin; retention cấu hình 80/85/90/95% qua UI (schema 0,70–0,97). Cấu hình mới áp dụng review sau, không tự dời due cũ.

[Manifest](../data/upstream/fsrs-manifest.json) giữ archive/npm SRI và UMD/license/reference-test hashes. Archive SHA-256 `6238f310a7b6a3cfab21943ff5da200c24b105b2d5c0ac56bd150da46b79ad2c`; UMD `86d829291cfcca322068f86673697ada4c14b801a5e415e88092e3c8b63c2e9c`. Vendor/tests giữ byte; bản nhúng chỉ chuẩn hóa dòng whitespace, full MIT notice nằm trong HTML. Không CDN, learner Node installation hoặc tự gọi heuristic là FSRS.

Official vectors tại [cùng tag](../data/upstream/ts-fsrs-reference.test.ts): interval history `[0,2,11,46,163,498,0,0,2,4,7,12,21]`, memory state short-term 53,62691 / difficulty 6,3574867; long-term stability 53,335106. Kiểm cả bốn rating, New/Learning/Review/Relearning và rollback. Clock inject; review thực lấy UTC timestamp tại explicit rating, day budget theo IANA calendar, DST/day rollover được test. Clock lùi chặn ghi; app không tự đoán/sửa đồng hồ ngoài đời hoặc lấy thời gian server.

Dashboard ưu tiên due trước new trong phạm vi chọn, mặc định 10 **thẻ** mới/ngày, max 200/phiên; thống kê vẫn hiển thị toàn bộ quá hạn ngoài phạm vi và lịch nội dung cũ giữ riêng. Có scope cấp/topic/bộ thủ/họ và dạng bài, cặp nhầm cá nhân ưu tiên new trong scope. Mở thẻ, nhập, xem đáp án hay skip không tự tạo review. Pause/resume/reload giữ draft; explicit Again/Hard/Good/Easy ghi event + schedule + index cùng giao dịch; token session/index/attempt chống duplicate. Undo append event, trả nguyên schedule trước và budget, không xóa lịch sử. Undo giới hạn phiên hiện tại; có nút xem phiên gần nhất sau khi về dashboard.

Tra nguyên từ/detail/graph/comparison rồi quay lại đúng câu và input; dùng tra cứu/hint được gắn assisted. Flashcard status cũ vẫn có, không ghi SRS và không bị dùng để tự chuyển mastered thành lịch giả.

## Identity, storage, backup và analytics

Progress key/envelope version 1 giữ nguyên, namespace `practice` version 1 chứa settings/cards/events/session. Card ID gồm type + node/form/sense/span/occurrence phù hợp; version fingerprint đi cùng **exact signature**. Nếu content/answer/source thay đổi, key mới; snapshot cũ giữ riêng, không trỏ lịch sử sang nghĩa mới. Không tự đánh dấu cả Kanji mastered từ interval hoặc một card.

Chọn localStorage đồng bộ cho một lần ghi envelope nguyên khối trên file:// đã kiểm, cùng progress cũ. Plain namespace và packed namespace cùng được nhận; localStorage dùng `object-tuples-strings-v2`, export JSON semantic dễ đọc. Encoder JS đối chiếu Python và full decoded history, giữ Unicode/prototype-like own keys và metadata chưa biết. [Candidate benchmark](evidence/phase8/storage-candidates.json): 100 review giả từ 185,009 byte còn 32,361 byte payload, deep equality PASS trước khi chọn. Có cache formatter IANA và cache validation theo exact serialized input, tránh lặp kiểm lại lịch sử không đổi.

Old backup không có SRS giữ namespace hiện tại. Merge stable event IDs idempotent; conflict payload/chain/undo bị từ chối trước ghi. Incoming settings có hiệu lực, session của history nhiều event hơn được giữ (tie giữ current; namespace mới khôi phục incoming). Raw hỏng giữ byte/recovery; không đọc được storage thì chặn write/import; quota fail giữ state trước, draft còn export/retry. Optimistic check phát hiện thay đổi đã có ở tab khác; **chỉ dùng một tab ghi** vì localStorage không có lock transaction xuyên tab.

History hữu hạn: **3 MiB sau mã hóa** là ngưỡng an toàn, actual quota có thể đến sớm hơn. Không prune/xóa hoặc tạo review trước ngày học; khi đầy chặn ghi và giữ backup, chưa có UI archive để tiếp tục vượt ngưỡng. Đây là giới hạn thực tế cần quality track lưu trữ dài hạn hơn, không hứa history vô hạn. File:// storage còn phụ thuộc browser/profile/path; nên export thường xuyên.

Analytics tách typed matching, MC, Builder, tự đánh giá và writing; có đúng/sai **theo type và theo response mode**, lượt mới/due/review, lapse, cặp nhầm, lịch tới và bảng theo cấp. Không cộng các tỷ lệ thành một “khả năng nhớ Kanji”. Reading có cue kana được ghi rõ phạm vi tác vụ. Self Good/Easy là tự báo cáo, writing không có accuracy tự động. Thời gian dựa tương tác trong tab, idle mỗi đoạn cap 60 giây / tổng 1 giờ mỗi card; không là phép đo học hiệu quả đã thẩm định.

## Offline, dung lượng và benchmark

HTML **20.584.362 → 20.754.375 byte (+0,83%)**, SHA-256 `d2b7f62f1bdda7cd222616dc7244d78dcb556e2d8b8a2ced07a4153986aecd4b`. Không nhúng toàn pool; canonical data/graph/strokes/templates/lexical evidence giữ nguyên, model và indexes sinh lazy. [Raw performance](evidence/phase8/performance-final.json), Chrome 158.0.8127.38, 1366×768, ba context mới/file, OS cache có thể warm. JS/DOM timing không gồm paint đầy đủ; heap sau GC không là peak RSS.

| Median | Phase 7 | Phase 8 |
|---|---:|---:|
| File → card đầu | 1087 ms | 919 ms |
| Startup heap sau GC | 41.37 MiB | 41.42 MiB |
| Sau mở practice và 1 review | — | 69.15 MiB |
| Mở vùng practice lần đầu | — | 308.6 ms |
| Sinh lazy catalog | — | 202.6 ms |
| Tạo queue một card | — | 20.1 ms |
| Rating + lưu + render | — | 23.7 ms |

Mọi mẫu current đều `initializedAtStartup=false`. Model scheduling 1.000 lượt đo riêng: median 0.000 ms, P95 0.100 ms; độ phân giải clock có thể cho 0 ms ở thao tác rất ngắn, tổng các mẫu 17.8 ms. Không phải latency mọi thiết bị.

| Review giả | Byte lưu mã hóa | Byte semantic export | Start/reveal/rate cuối mẫu | Deep equality |
|---:|---:|---:|---:|---|
| 1 | 1,831 | 2,352 | 4.0 ms | True |
| 100 | 35,516 | 187,316 | 37.0 ms | True |
| 500 | 175,916 | 936,116 | 138.1 ms | True |

500 event Again trên một card nguồn, clock giả, localStorage thật trong context bỏ đi; đo chuỗi API store start/reveal/rate, tách overhead kiểm byte/equality và không có UI render trong phép đo storage này. Mẫu có nhiều chuỗi lặp, không ngoại suy số review/capacity cho mọi người; synchronous write/validation/copy tăng theo history. Không dùng profile làm bằng chứng retention hoặc writing accuracy.

## Quality gates và evidence

- **PASS 209 browser checks** = giữ 176 cũ + 33 Phase 8. Từng dạng, multiple answers/tone, sense/cloze, Builder lặp/position/keyboard/drag/touch, animation/tracing/recall, graph/lexical/return, IME, pause/reload, undo, packed persistence/plain backup, import idempotence/old backup/unknown notes, malformed/read-denied/quota/concurrent-change và offline/no HTTP/no errors.
- **PASS 139 API checks** = giữ 85 cũ + 24 generation + 30 scheduler/storage; thêm codec/structural hardening đã có. Official vectors, fake clock/day/DST, restrictions, corrupted/unsupported inputs, packed/plain/prototype/Unicode/Python equality, clock rollback, limits và content-version retirement.
- **PASS** data/schema/source/checksum, complete Phase 7 canonical/editorial/engine preservation, source paths/templates, socket-blocked fresh rebuild và deterministic output, curation edits survive, source/manifest negatives. JS syntax và whitespace được chốt trước publish.
- **PASS** Chrome native fullscreen/contrast từ regression. **NOT RUN** Firefox/WebKit do thiếu binary, native Ctrl+plus (CDP viewport 200% PASS), physical stylus/screen reader/user study, independent linguistic/native-speaker review. **Real handwriting 0 mẫu**, vẫn thử nghiệm; pointer replay/emulated touch thuộc synthetic integration.

[Data gates](evidence/phase8/quality-gates-data.json), [fresh rebuild bản HTML cuối](evidence/phase8/quality-gates-rebuild.json), [API gates](evidence/phase8/quality-gates-api.json), [browser gates](evidence/phase8/quality-gates-browser.json), [generation](evidence/phase8/practice-api-results.json), [SRS](evidence/phase8/srs-api-results.json), [UI](evidence/phase8/practice-browser-results.json). Runner ghi exit code thật, không che lỗi suite giữa chừng. Syntax 58 file JS và whitespace PASS. Screenshots walkthrough dùng context mới, không tiến độ người học; trace là mouse giả, không có review thật.

| Evidence | Link |
|---|---|
| Dashboard 1366 / 1440 / 1920 | [1366](evidence/phase8/practice-clean-1366x768.png), [1440](evidence/phase8/practice-clean-1440x900.png), [1920](evidence/phase8/practice-clean-1920x1080.png) |
| Dark / tablet / mobile / landscape | [Dark](evidence/phase8/practice-clean-dark.png), [tablet](evidence/phase8/practice-clean-tablet.png), [mobile](evidence/phase8/practice-clean-mobile.png), [landscape](evidence/phase8/practice-clean-landscape.png) |
| Draft → graph → trở lại | [Draft](evidence/phase8/journey-practice-1-draft.png), [graph](evidence/phase8/journey-practice-2-graph.png), [return](evidence/phase8/journey-practice-3-returned.png) |
| Kana / Builder / lặp / mobile | [Kana](evidence/phase8/practice-clean-kana-answer.png), [Builder](evidence/phase8/practice-clean-builder.png), [lặp](evidence/phase8/practice-clean-builder-repeat.png), [mobile](evidence/phase8/practice-clean-builder-mobile.png) |
| Nét / tracing / cloze | [Nét](evidence/phase8/practice-clean-stroke.png), [tracing](evidence/phase8/practice-clean-tracing.png), [cloze](evidence/phase8/practice-clean-cloze.png), [đáp án](evidence/phase8/practice-clean-cloze-answer.png) |

## Backlog, giới hạn và Phase 9

[Quality track Phase 7.1](KNOWLEDGE_QUALITY_BACKLOG.md) vẫn mở: 298 N2 và 1.265 N1 thiếu nghĩa, 6.554 senses chưa Việt, 4.918 form unresolved, 27 N5/40 N4 thiếu linked lexical target trong câu, independent review và real handwriting evaluation. Không dịch hoặc bịa để tạo thêm card. Bản nghĩa/mapping/câu hiện tại chưa được chuyên gia duyệt; FSRS không sửa chất lượng nội dung. Scope cẩn trọng khiến nhiều chữ không có Builder/free recall/per-character reading. Không có audio, grammar parser, optimizer tham số cá nhân, history archive UI hoặc production handwriting scoring.

Phase 9 nên đề xuất lộ trình theo từng kỹ năng/quality gates với lý do rõ, tách measured matching và self-report, giữ backup/migration và giải thích khi content đổi. Nghiên cứu archive/IndexedDB/file:// compatibility trước khi tăng storage scale; không tự prune lịch sử. Chưa xây learning-path algorithm/Knowledge Map Phase 9–10 trong Phase 8.

## Commits

```text
43b8ba7 — docs: report Phase 8 readiness scheduling storage benchmarks and limits
bc5976e — test: verify Phase 8 practice storage regressions and offline artifact
4ce883b — fix: keep daily review actions visible before scope controls
70634fa — fix: isolate imported exercise type keys in personal analytics
be4cc81 — feat: separate exercise analytics by response mode and retain session results
34ac939 — fix: preserve reading distinctions and compact review history without loss
dab40ba — feat: integrate daily study Builder and source-guided writing workspace
d8129f7 — fix: preserve unreadable progress storage and reject stale imports
e8f56c3 — feat: add pinned FSRS scheduler and atomic versioned personal review storage
14dcae2 — feat: generate eligible source-bound practice cards and reviewed distractors
49bc63c — docs: audit Phase 8 readiness storage choices and knowledge quality backlog
```

Commit test/artifact/report và URL cuối được ghi tại PR; không tự ghi hash của chính commit chứa báo cáo.
