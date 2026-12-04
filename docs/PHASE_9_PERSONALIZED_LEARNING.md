# Phase 9 — Lộ trình cá nhân, Knowledge Map và lưu trữ dài hạn

Triển khai trên `feat/phase-09-personalized-learning` từ baseline Phase 8 `344daeace5087a02587c81da72f2b89b370f5d6b`, HTML 20.754.375 byte. Working tree ban đầu sạch. PR #1–#8 được kiểm tra mở/chưa merge, đúng stacked chain. Không sửa main, merge PR, deploy Vercel hoặc triển khai Phase 10.

PR: [#9 — Phase 9: explainable learning paths, personal knowledge map and verified archives](https://github.com/AnhTaizz/Kanji-Learning/pull/9), stacked vào `feat/phase-08-practice-srs`; đã push, đang mở và chưa merge.

Ứng dụng vẫn một HTML/CSS/Vanilla JS mở trực tiếp offline lần đầu. Không backend, runtime CDN, cloud database, framework hoặc LLM đề xuất. Canonical/editorial/lexical/graph/recognition/vendor giữ nguyên theo LF-normalized content; không thêm kiến thức, fake review, mastery hoặc lịch tự sinh. Pool vẫn **19.350 card đủ dữ liệu**, không phải toàn bộ card bắt buộc học. [Audit và quyết định](PHASE_9_AUDIT.md).

## Hardening Phase 8

Tái hiện assisted review → undo → rate lại: baseline mất `helped` và elapsed duration khi dựng draft. Đã sửa để giữ cả hai; unassisted recall không tăng từ một lần đã tra/gợi ý. Builder/writing chỉ có số nét trong event, không có raw token/nét, nên undo yêu cầu làm lại và giữ nhãn trợ giúp; không bịa lại dữ liệu.

Learning/Again/Relearning trước đây có thể đến hạn sau khi queue snapshot đã tạo. Queue nay kiểm lại khi render/đánh giá và mỗi 15 giây ở phiên đã xong đang hiện, chèn sau card hiện tại, không đổi input/draft, không trùng pending key và không tự đánh giá. Bỏ qua không tạo event, không gọi thẻ đó lại trong cùng phiên; tối đa 200 vị trí rồi mở phiên tiếp. Dashboard vẫn hiện tổng due/quá hạn toàn bộ, kể cả ngoài cấp mục tiêu. Session resume/timezone/daily budget/content version/retired/undo/storage errors được giữ.

Giữ **FSRS-6, ts-fsrs 5.2.3 MIT**, vendor pin/license/weights/default steps và official vectors Phase 8; không thay thuật toán hoặc optimizer. Lý do đề xuất không sửa due. [Hardening regressions](evidence/phase9/hardening-results.json).

## Storage audit, kiến trúc và recovery

Đo seed **1909**, 40 card nguồn, review/rating/time giả; không ghi vào tiến độ thật. [100–10.000](evidence/phase9/storage-audit.json), [50.000, quota và IndexedDB](evidence/phase9/storage-long-audit.json). Mỗi mốc một mẫu; không ngoại suy mọi người dùng từ chuỗi Again hoặc số byte/card trung bình.

| Event | Semantic byte | Packed byte | Checkpoint byte |
|---:|---:|---:|---:|
| 100 | 191.908 | 59.444 | 32.463 |
| 1.000 | 1.882.299 | 390.813 | 32.842 |
| 5.000 | 9.425.020 | 1.861.616 | 32.871 |
| 10.000 | 18.872.093 | 3.721.199 | 32.828 |
| 50.000 | 94.540.644 | 18.987.542 | 33.158 |

Ở Chrome 158.0.8127.38 `file://`, localStorage probe trực tiếp lưu mốc 10.000 được nhưng **vượt ngưỡng ứng dụng 3 MiB**; production chặn. 50.000 báo quota denial; checkpoint ghi được. IndexedDB ghi/đọc đủ 50.000 event, so sánh từng lô, còn sau reload; file khác cùng context cũng thấy database đó. Không coi đây là bằng chứng origin/quota giống mọi browser/profile/path. Firefox/WebKit NOT RUN vì chưa có binary. Lần truyền nguyên fixture 50.000 vào browser bị đóng trước kết quả; lần chạy riêng theo lô 1.000 mới hoàn tất, có ghi lại giới hạn đó.

Audit trước cache: 50.000 event validate khoảng 5,64 giây, semantic export 0,81 giây, pack 2,96 giây, packed reload 9,09 giây, idempotent import 22,86 giây, prepare archive 13,77 giây, verify/compact 33,65 giây, restore 19,18 giây trên máy này. Đây là chi phí prototype/full history, không cam kết UI tức thì. Cache checkpoint bản cuối chỉ reuse khi JSON khớp chính xác, tối đa bốn bản; data khác phải kiểm lại. Performance UI bản cuối đo riêng ở phần dưới.

**Chọn localStorage + archive có checkpoint.** IndexedDB thực tế khả thi trong Chrome được thử, nhưng chuyển store đòi migration/transaction giữa progress cũ và database mới, thêm recovery và kiểm origin file. Archive giữ nguồn sự thật hiện tại trong một progress envelope, không tạo migration dang dở hoặc hai kho cùng ghi.

Protocol cho người học:

1. Vào **Dữ liệu và backup**, xuất backup hiện hành. File download chưa tự được gọi là verified; chọn đọc lại để đối chiếu toàn envelope, notes, SRS và metadata.
2. **Xuất archive**, giữ file ở nơi riêng rồi chọn đọc lại. Manifest version 1 có stable SHA-256 ID, parent ID, khoảng thời gian, event count; payload giữ nguyên namespace trước compact. Checksum tính canonical UTF-8 JSON, không phụ thuộc indent file.
3. Sau checksum/manifest/current-state match, người học xác nhận compact. Không có consent hoặc state đổi sau prepare thì chặn. Lỗi quota/stale write không đổi bản trước; không tự prune. Current schedules, unknown metadata/session và introduction times giữ trong checkpoint version 1. Undo chỉ áp dụng phần sau checkpoint.
4. Giữ **backup mới sau compact + mọi archive trong manifest**. Restore từ mới nhất về cũ, kiểm baseline cards/parent chain/event chain trước khi ghép. Không nhân đôi event. State thay trong lúc restore thì chặn áp dụng bản cũ. Bản lớn có thể ghép trong bộ nhớ để xuất; không ghi vượt 3 MiB.

Storage dashboard hiện packed/semantic/envelope bytes, ngưỡng cảnh báo 70%, cap, backup read-back status, import/recovery, manifest và hướng dẫn quota/file://. Trạng thái backup được đối chiếu trong tab, không giả là bản sao bên ngoài tồn tại mãi. Không xóa localStorage hoặc tự xóa nguồn. Backup cũ vẫn nhập được; malformed/read denial giữ raw gốc và chặn ghi; conflict/duplicate ID được validate atomically trước một envelope write. [Schema](DATA_SCHEMA.md).

Giới hạn: localStorage/card snapshots vẫn hữu hạn; nhiều distinct card cũng có thể đầy dù đã archive history. Một namespace đang nạp tối đa 100.000 event để bảo vệ tài nguyên; lịch sử lớn hơn giữ trong bộ backup/archives, không hứa gom vô hạn vào RAM/một file. Giữ file bên ngoài là trách nhiệm thực tế của workflow này; mất archive không thể tái tạo từ checkpoint. Dùng một tab ghi: stale check là optimistic, không khóa giao dịch xuyên tab. Đổi đường dẫn/profile/browser cần chuyển backup và kiểm chứng. Thống kê review/mode/skill chỉ dùng history đang nạp, còn due/lapses dùng current schedule; archive chưa nạp được ghi rõ.

## Learner model theo tám kỹ năng

`scripts/learner-engine.js` tạo index lazy trên catalog source references; không copy toàn pool vào HTML. `model()` dùng effective events sau undo, exact current card key/signature, schedules và explicit user status. Nghĩa Việt, Hán Việt, cách đọc Nhật, từ vựng, cấu tạo, phân biệt hình, viết và ngữ cảnh có trạng thái riêng: chưa đánh giá, có bằng chứng, cần ôn, đang củng cố, ổn định theo tiêu chí.

Mỗi kỹ năng có số card/lượt, updatedAt, loaded review IDs, card/source refs và mode riêng: recall không trợ giúp, MC, self, Builder, writing, assisted. UI giới hạn hiển thị hai card refs/20 review IDs mỗi nhóm; backup/API giữ đầy đủ phần đang nạp. Trạng thái tự đặt không bị đổi thành FSRS hoặc ngược lại; interval dài ở một card không xác nhận mọi kỹ năng. Reading nguyên từ chỉ là bằng chứng cho tác vụ đó, không tự chứng minh mọi On/Kun của từng ký tự.

“Ổn định” cần ≥3 recall đúng không trợ giúp ở ≥3 ngày khác nhau trong lịch sử đang nạp, không có card đến hạn của kỹ năng và ít nhất một card Review interval ≥21 ngày. Đây là tiêu chí UI bảo thủ, không là mastery ngôn ngữ được thẩm định. MC/tự đánh giá/Builder/viết không tự đủ tiêu chí recall. Chưa đủ dữ liệu hiện “chưa đánh giá”, không 0%/100%. Archive chưa nạp có schedules nhưng không bịa lại những lượt quan sát. Thông số FSRS từng card (interval/stability/difficulty) là model estimates riêng, không accuracy toàn Kanji.

## Recommendation và daily plan

Thứ tự nhóm tất định: **due/quá hạn → từng học nhưng yếu → cặp nhầm tự ghi nhận → chữ mới phù hợp**. Due toàn bộ đứng trước, không bị bộ lọc cấp che mất. Trong nhóm dùng due UTC, lapses, score rồi card ID để tie-break. Score: dạng ưu tiên +20; nghĩa Việt +6; đọc nguyên từ +4; JMdict form priority +3 khi nguồn có; frequency rank tốt nhất của Kanji trong card +1–10; chủ đề +8; component đã tiếp cận/tự đánh dấu +4 mỗi thành phần, tối đa 12; gợi ý `after-foundation` −5. Không bắt buộc biết component trước hoặc tạo quan hệ ngôn ngữ học.

Ví dụ lý do: “Đến hạn theo FSRS: [UTC]”, “2 lapses trong lịch hiện hành”, “Có cặp nhầm do bạn tự ghi nhận”, “Cùng chủ đề đã chọn”, “Có thành phần bạn đã học/tự đánh dấu”, “Dạng từ có priority ghi trong JMdict”. Card ID/version/nhóm/score có thể xem cùng lý do. Score chỉ sắp xếp, không là xác suất nhớ/đỗ JLPT hoặc AI đã thẩm định. Chỉ gợi ý source-eligible cards; unresolved/thiếu Việt không được lấp bằng suy đoán.

Cold start dùng cấp/thứ tự biên soạn/frequency/topic/readiness và dữ liệu nguồn, không tạo history. Kế hoạch mặc định **20 phút, 3 Kanji mới trong SRS, tối đa 10 card mới/ngày**, cùng card/day limit Phase 8. Người học chỉnh cấp, phút, giới hạn Kanji/card, preferred types, topic/family. Kanji mới ở đây là lần đầu review SRS trong history/checkpoint hiện có, kể cả chữ từng tự đánh dấu; hai loại trạng thái vẫn tách riêng. Tối đa ba card mới cho mỗi Kanji trong một lượt, không mở cả 15 dạng cùng lúc. Shared-word card tính mọi canonical Kanji mới xuất hiện, không lách daily Kanji budget.

Due được xếp trước; lượng vượt thời gian/200 vị trí vẫn hiện là backlog. Không thêm mới khi due batch còn nhiều hơn lượt dự kiến. Ước lượng mặc định 20 giây/ôn và 45 giây/card mới; chỉ thay phần review bằng trung vị duration khi có ≥20 lượt không trợ giúp, trong khoảng 1–180 giây; model clamp 5–120 giây. Ghi rõ cơ sở estimate, không ép hoàn thành hoặc tạo streak pressure. Có lý do, ẩn/hiện lại gợi ý mới, thay kế hoạch và pause/resume; chỉ mở kế hoạch không ghi review. Phiên đang dở được giữ và yêu cầu tiếp tục trước. Giới hạn của kế hoạch được chụp lúc mở phiên; chỉnh Lộ trình dùng cho kế hoạch mở sau, còn global card/day limit Phase 8 vẫn kiểm khi rate.

## Knowledge Map, điểm yếu và analytics

Map tích hợp trong Ôn tập; tối đa **32 node/trang**, có phân trang và góc JLPT/topic/radical/family/neighbors/weakness. Personal overlay hiện chưa học/đã tiếp cận/cần ôn/tự đánh dấu và đề xuất tiếp. Chọn node xem tám kỹ năng, source occurrence/context/stroke refs; mở graph/detail/comparison rồi quay lại giữ node/góc nhìn/trang. Không sửa canonical graph hoặc render 6.598 node đồng thời. Nhãn thành phần giữ context của glyph, không thay bằng cây đứng riêng ngầm định.

Điểm yếu dùng Again, lapses, recall sai không trợ giúp và cặp cá nhân. Chưa đánh giá tách khỏi kết quả thấp và số chữ chưa đủ readiness. Có ôn thẻ yếu đang due; **luyện thêm ngoài lịch** chỉ xem câu hỏi/đối chiếu/next, không rating, review event, accuracy, daily budget hoặc đổi due. Có thể chọn cặp cá nhân hoặc node để luyện dạng đủ dữ liệu; không ghi FSRS giả.

Analytics có Kanji/card đã tiếp cận, due/quá hạn, explicit status, theo cấp/kỹ năng, ngày hoạt động tối đa 60 ngày đang nạp, phạm vi history và lịch dự kiến từ current schedules. Không gộp assisted/MC/recall/writing thành một accuracy; không dự đoán ngày đỗ JLPT. Thống kê cấp của shared lexical cards không phải cấp JLPT của từ.

## Simulation phần mềm

[Raw 30/60/90 ngày](evidence/phase9/simulation-results.json), seed 901. Catalog mô phỏng chọn **24 Kanji N5/48 meaning–Hán Việt card nguồn**, giữ canonical answers/signatures. Mô phỏng toàn catalog ban đầu được dừng khi tốn thời gian, chuyển sang tập cố định để kiểm lặp lại; không tuyên bố đã mô phỏng mọi 19.350 card trong 90 ngày.

| Hồ sơ giả | Ngày | Review | Archives | Peak packed byte | Due cuối | Card có lịch |
|---|---:|---:|---:|---:|---:|---:|
| Đều, 15 phút/3 Kanji/6 card | 90 | 386 | 1 | 107.139 | 0 | 48 |
| Gián đoạn, 10 phút/2 Kanji/4 card | 60 | 732 | 3 | 121.199 | 0 | 48 |
| Ngắn, 5 phút/1 Kanji/2 card | 30 | 168 | 0 | 76.826 | 2 | 21 |

Kiểm queue, due backlog không giấu, daily card/Kanji budget, ngày học theo timezone, recovery qua mọi archive và current-card equality. Các rating/Again/skip day là giả để exercise code; số review khác nhau do rating/ngắt quãng/lịch, **không phải hiệu quả học thực nghiệm hoặc khuyến nghị tải học cho người thật**.

## HTML, performance và kiểm thử

HTML **20.754.375 → 20,810,361 byte (+0.27%)**; SHA-256 `b1ad1c77840b1b4c8e46b68a8a3170d0aaa16394b8526dbc672f31da55f17d56`. Một file tự chứa; không nhúng bản sao 19.350 cards. Build dùng baseline MinGW Python 3.9.13; Python 3.13 có một khác biệt quantization ở recognition template, đã phát hiện và không nhận thay đổi đó. Protected data/engines vẫn khớp baseline theo LF-normalized content.

[Performance raw bản cuối](evidence/phase9/performance-final.json), Chrome 158.0.8127.38, 1366×768, ba context offline mới/file; baseline lấy chính xác từ git Phase 8. OS cache có thể warm; JS/DOM timings không gồm full paint, heap sau GC không là peak RSS. Không khẳng định tăng tốc chung.

| Median | Phase 8 chạy lại | Phase 9 |
|---|---:|---:|
| Cold file → tile | 1284.8 ms | 1328.0 ms |
| Startup heap sau GC | 41.42 MiB | 41.43 MiB |
| Sau mở practice + một review | 69.16 MiB | 70.20 MiB |
| Mở Ôn tập lần đầu | 293.5 ms | 314.5 ms |
| Rating/lưu/render một lượt, history ngắn | 14.2 ms | 14.7 ms |

Mọi context đều practice/learner chưa initialize ở startup. Lazy learner index median 8.6 ms; plan 42.5 ms; Map projection 63.5 ms, Map DOM render 101.1 ms. Cold start và mở Ôn tập tăng nhẹ ở lần đo này; không dùng số audit Phase 8 ở thời điểm khác để tuyên bố nhanh hơn.

| History giả | Import/persist | Dashboard refresh | Rating/save | Dashboard sau archive |
|---:|---:|---:|---:|---:|
| 100 | 75.0 ms | 227.9 ms | 16.3 ms | 140.1 ms |
| 1,000 | 164.6 ms | 663.3 ms | 443.3 ms | 385.6 ms |
| 5,000 | 1454.9 ms | 2429.7 ms | 2288.7 ms | 263.0 ms |

Mẫu 10.000 bị cap 3 MiB chặn trước ghi, byte cũ không đổi. Mẫu 5.000 dù chưa chạm cap vẫn có synchronous validation/serialization tốn ~2–3 giây mỗi thao tác lớn; archive có ích cả khi UI chậm trước ngưỡng 70%. Không tuyên bố history dài miễn phí. Import/export/validation/reload/quota/growth đã đo riêng trong storage audit; full history/packed/restore đều kiểm equality.

**PASS 230 browser checks** = giữ 209 Phase 8 + 21 Phase 9. **PASS 165 API checks** = giữ 139 + 10 hardening/archive + 16 learner/plan/map. **PASS 9 data suites**, gồm source/schema/checksum, curation preservation, protected canonical/editorial/recognition/engine/vendor, socket-blocked fresh deterministic rebuild; **PASS syntax 72 JS/CJS files và whitespace**. Không runtime HTTP/CDN, console/page errors. Không bỏ assertion cũ để làm xanh.

[Data gates](evidence/phase9/quality-gates-data.json), [API gates](evidence/phase9/quality-gates-api.json), [browser gates](evidence/phase9/quality-gates-browser.json), [new API](evidence/phase9/learner-results.json), [new browser](evidence/phase9/personalized-browser-results.json), [syntax](evidence/phase9/syntax-results.json), [artifact verification](evidence/phase9/artifact-verification.json), [clean walkthrough](evidence/phase9/walkthrough-results.json). Runner ghi exit code thật từng suite; lỗi rebuild trong lúc source chưa đóng gói đã sửa bằng final package, toàn bộ data/browser/API group được chạy lại trên artifact cố định.

PASS Chrome native fullscreen enter/exit và contrast từ regression; CDP viewport 200% PASS. **NOT RUN** Firefox/WebKit (thiếu binary), native Ctrl+plus, physical stylus, screen reader/user study và independent linguistic review. Handwriting thật 0 mẫu; synthetic pointer/touch/source SVG không thay cho đánh giá thật.

Lặp lại developer checks: `node tests/phase9.cjs --data`, `--api`, `--browser` với `KANJI_PYTHON` trỏ interpreter baseline. Storage: `node --expose-gc tests/phase9-storage.cjs`, `node --expose-gc tests/phase9-storage-long.cjs`; simulation: `node tests/phase9-simulation.cjs`; profiling/walkthrough: `node tests/phase9-performance.cjs`, `node tests/phase9-evidence.cjs`. Playwright/Chrome là công cụ phát triển có sẵn trong môi trường kiểm thử, không là dependency runtime người học.

Screenshots sạch dùng profile trống, không progress thật hoặc review giả: [Hôm nay desktop](evidence/phase9/clean-today-1440.png), [mobile](evidence/phase9/clean-today-mobile.png), [tablet](evidence/phase9/clean-today-tablet.png), [dark](evidence/phase9/clean-today-mobile-dark.png), [Lộ trình](evidence/phase9/clean-path-desktop.png), [Map](evidence/phase9/clean-map-desktop.png), [kỹ năng](evidence/phase9/clean-skill-evidence.png), [graph](evidence/phase9/journey-personal-map-graph.png)/[return](evidence/phase9/journey-personal-map-return.png), [Điểm yếu](evidence/phase9/clean-weakness-desktop.png), [analytics](evidence/phase9/clean-analytics-desktop.png), [backup](evidence/phase9/clean-storage-desktop.png). Screenshots regression khác trong cùng thư mục có synthetic fixture riêng và được ghi rõ ở raw results; không phải hồ sơ người học.

## Backlog, giới hạn và bước tiếp

Phase 7.1 **chưa hoàn tất**: 298 N2 + 1.265 N1 thiếu nghĩa Việt, 6.554 lexical sense chưa Việt, 4.918 form unresolved, 27 N5/40 N4 thiếu linked lexical sentence targets. Independent linguistic review NOT RUN; real handwriting vẫn **0 mẫu thật**. Lộ trình N2/N1 báo số thiếu nghĩa và chỉ đề xuất dạng có dữ liệu. Không dịch/đoán reading để làm đẹp coverage. [Kế hoạch sau Phase 9, trước final release](KNOWLEDGE_QUALITY_BACKLOG.md).

Ngoài giới hạn storage/profile/tab đã nêu: chưa optimizer FSRS cá nhân, audio, grammar parser, production handwriting scoring hoặc native studies. Criteria ổn định/ranking weights là thiết kế sản phẩm, chưa được xác nhận bằng nghiên cứu người dùng. Map local không phải đồ thị prerequisite hoặc etymology. Font/render/quota phụ thuộc máy.

Phase 10 chỉ đề xuất: hoàn thành các quality gates 7.1 với reviewer thực tế; browser/file-origin/accessibility/native touch test; cân nhắc IndexedDB có staged migration/rollback hoặc streaming archive verification để giảm RAM và xử lý bộ history rất lớn; audit distinct-card state growth và recovery trên profile mới; polish onboarding/backup. Giữ offline single-file và provenance. Chưa triển khai Phase 10 hoặc deploy trong Phase 9.

## Commits

```text
70817e6 — docs: report Phase 9 storage tradeoffs evidence performance and remaining quality gates
fc5990e — test: verify personalized flows long history simulations and offline artifact
ebc17da — fix: enforce first-SRS Kanji limits and expose bounded map evidence
679966b — feat: integrate Today path map weaknesses analytics and verified backup controls
d1af039 — feat: project bounded personal knowledge maps over canonical source context
04a133b — feat: rank explainable daily plans with separate Kanji and card budgets
4c80a32 — feat: derive separate learner skills from effective source-matched evidence
cb83daa — feat: add verified history archives checkpoints and recoverable long-term storage
994c0ce — fix: preserve assisted undo evidence and refresh short-term due queues
```

Commit báo cáo/PR URL cuối ghi tại PR; không tự ghi hash của chính commit chứa dòng này.
