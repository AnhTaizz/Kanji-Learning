# Bàn giao Phase 7.1 và Phase 10

PR dữ liệu: [#10](https://github.com/AnhTaizz/Kanji-Learning/pull/10), từ Phase 9 `2d7d7c9e902f2f3950be2b8ec603d49bd2324472`. Phase 10 tách từ head Phase 7.1 `03a7616`, trên `feat/phase-10-final-polish`. PR Phase 10: [#11](https://github.com/AnhTaizz/Kanji-Learning/pull/11), stacked vào Phase 7.1 và chưa merge. PR #1–#9 mở/chưa merge khi audit; không sửa main, merge hoặc deploy Vercel.

## Dữ liệu và chất lượng

| Cấp | Nghĩa Việt trước → sau / tổng | Có từ có Việt | Câu gắn đúng lexical target |
|---|---:|---:|---:|
| N5 | 84 → 84 / 84 | 84 | 84 |
| N4 | 169 → 169 / 169 | 169 | 169 |
| N3 | 387 → 387 / 387 | 119 | 47 |
| N2 | 100 → 398 / 398 | 69 | 14 |
| N1 | 80 → 1.345 / 1.345 | 102 | 6 |

Thêm 1.563 nghĩa trong 16 batch; source/version/locators, previous values, manifest/checksum và issues được giữ. Không lấy HSK làm nghĩa Nhật. Thêm 192 dòng nghĩa từ: **525/6.887 sense** có Việt, còn **6.362**; không tuyên bố đã hoàn tất mọi từ thông dụng hoặc mọi nghĩa. Tổng **243 câu**, thêm 67 câu nguyên tác dự án/AI, exact legal form/sense/codepoint span; kana toàn câu vẫn null. Thêm **14** mapping đơn Kanji có đối chiếu okurigana, không chia jukujikun. Vẫn **4.918 unresolved**.

Pool sinh bài **19.350 → 23.239**, chỉ là readiness. **18.783 thẻ cũ giữ exact key/signature; 567 thẻ đổi gợi ý dùng version mới.** Thẻ nét/viết theo mẫu/Builder nhìn chữ giữ lịch Phase 9 khi chỉ bổ sung nghĩa không dùng trong câu hỏi. Builder từ gợi ý thay cue vẫn version mới; thay đáp án/evidence được versioned, lịch cũ retired và giữ riêng. Không tạo review hoặc chuyển FSRS sang nghĩa khác. Canonical graph/physical occurrence/paths/recognition, old translations và source forms/restrictions được bảo toàn. [Chi tiết Phase 7.1](PHASE_7_1_COMPLETION.md), [coverage và missing lists](../data/knowledge-coverage.json), [preservation và compatibility](evidence/final/completion-data-results.json).

**Data validation, source concordance và editorial self-review đã thực hiện; independent linguistic review NOT RUN.** Nghĩa mới chọn để học trước, không chứng nhận mọi nghĩa/thuật ngữ/chức danh/từ cổ. [Issues còn mở](../data/knowledge-completion-review.json), [backlog cập nhật](KNOWLEDGE_QUALITY_BACKLOG.md). Real handwriting có **0 mẫu thật được thẩm định**, nhận diện giữ nhãn thử nghiệm. [Protocol ngắn](HANDWRITING_REAL_CHECK.md).

## Giao diện trước/sau

Đã audit workspace, graph, explorer, comparison, handwriting, lexical, practice, learner và panels/tooltips. Bỏ tab Nguồn, HSK/OpenJLPT legacy, raw JSON, source/node/glyph/occurrence/stroke IDs, locators, fingerprint, ranking score và tham số FSRS khỏi giao diện học. Không dựng hàng loạt panel kỹ thuật để chuyển chỗ. Giữ những gì phục vụ học: Kanji, Hán Việt, Việt, On/Kun, cấu tạo, từ/câu, mẹo, cặp nhầm, ghi chú, tiến độ/due và lý do đề xuất. Bỏ nhắc lại nghĩa đầy đủ ở overview khi summary đã nêu; không lặp review warning trên từng card.

Provenance/snapshots/evidence vẫn trong dữ liệu nhúng và repository. **Giới thiệu & nguồn dữ liệu** từ menu đọc được offline, có attribution/license notices, Unicode permission notice và toàn MIT notice của thư viện lịch ôn. Giới hạn nội dung được gom ở đây; cảnh báo ảnh hưởng đáp án, partial/variant, viết thử nghiệm và backup/quota/recovery vẫn giữ tại thao tác liên quan.

Giữ independent scroll, Focus, dark/light, mobile, keyboard/IME và graph occurrence/return. About có focus return và không để Escape đổi workspace phía sau. Import progress/archive dùng guard trước đọc/parse cho file trống hoặc >256 MiB. Không đổi scheduler, namespace hoặc storage architecture.

Ảnh trống, context riêng, không tiến độ thật: [detail trước](evidence/final/ui-before-detail.png)/[sau](evidence/final/ui-after-detail.png), [practice trước](evidence/final/ui-before-practice.png)/[sau](evidence/final/ui-after-practice.png), [graph trước](evidence/final/ui-before-graph.png)/[sau](evidence/final/ui-after-graph.png), [1440](evidence/final/empty-today-1440.png), [1366](evidence/final/empty-today-1366.png), [1920](evidence/final/empty-today-1920.png), [tablet](evidence/final/empty-today-tablet.png), [mobile](evidence/final/empty-today-mobile.png), [dark](evidence/final/empty-today-mobile-dark.png), [About offline](evidence/final/offline-about.png). Ảnh regression khác dùng fixture giả và được ghi nhãn ở raw results.

## Kiểm định kỹ thuật

**PASS 252 browser checks** (230 kế thừa + 22 Chrome/Edge), **PASS 177 API checks** (165 kế thừa + 12 preservation/robustness), **PASS 9 data suites** và fresh deterministic rebuild bản cuối. **PASS syntax 81 JS/CJS và whitespace**. [Data](evidence/final/quality-gates-data.json), [API](evidence/final/quality-gates-api.json), [browser](evidence/final/quality-gates-browser.json), [fresh rebuild cuối](evidence/final/quality-gates-rebuild.json), [Chrome/Edge matrix](evidence/final/final-browser-results.json), [robustness](evidence/final/robustness-results.json), [artifact/codec proof](evidence/final/artifact-verification.json). Sau chỉnh layout cuối, classification/workspace/reading và matrix Chrome/Edge được chạy lại; final rebuild kiểm đúng artifact hiện tại.

Chrome và Edge native fullscreen vào/thoát PASS; CDP viewport 200%, keyboard/focus/IME/reduced-motion, các kích thước yêu cầu và font Kanji qua visual inspection đều đạt trong phạm vi thử. [Edge native](evidence/final/edge-native/native-browser-results.json), [Chrome native](evidence/final/native-browser-results.json). **NOT RUN:** Firefox/WebKit (không có binary trong môi trường), native Ctrl+plus (đã thử nhưng automation không làm viewport đổi), physical touch/stylus thật, screen reader và nghiên cứu người dùng. Emulated touch/synthetic stroke replay tách riêng, không là handwriting thật.

Các assertion metadata hiển thị được chuyển sang kiểm canonical/source evidence còn nguyên, không bỏ kiểm chức năng. Missing-meaning fixture riêng vẫn kiểm label Việt dù canonical đã đủ. Đã sửa lỗi ID nút đánh giá trong đợt đổi nhãn; regression đã kiểm lại review/undo/resume. Các lần test đầu không còn phù hợp sau khi metadata được ẩn không được dùng làm kết quả cuối.

An toàn: notes/mnemonics, pasted HTML, malformed/prototype-like keys, old/current backups, missing/corrupt/wrong-order/duplicate archive, source version, quota, stale tabs, reload và chuyển HTML sang đường dẫn khác đều được kiểm. Không gửi text/progress/nét viết qua mạng; không runtime HTTP/CDN. Không xóa localStorage hoặc snapshot nguồn. Không dùng profile người học thật.

## Artifact và hiệu năng

HTML **20.810.361 → 21,492,074 byte (+3.28%)**. SHA-256 `3ea1c18667a0f120b73a0cb6d1e99e38f74784d249682545fc6d9b34dd2035bb`. Một file mở trực tiếp offline; không bỏ evidence để giảm kích thước. Python build baseline MinGW 3.9.13; learner không cần Python/runtime/server. [Benchmark raw](evidence/final/performance-final.json), [coverage cuối](evidence/final/final-coverage.json), [readiness](evidence/final/practice-readiness.json).

Chrome 158.0.8127.89, 1366×768, ba context offline mới/file; baseline đúng git head Phase 9. OS cache có thể warm, JS/DOM timings không gồm full paint, heap sau GC không phải RSS. Mẫu không chứng minh tăng/giảm tốc chung trên mọi máy.

| Median | Phase 9 chạy lại | Bản cuối |
|---|---:|---:|
| Cold file → tile | 1226.2 ms | 1168.0 ms |
| Startup heap | 41.43 MiB | 42.61 MiB |
| Sau practice và 1 review | 70.28 MiB | 75.98 MiB |
| Mở practice lần đầu | 335.6 ms | 435.0 ms |
| Search filter API, bình quân 3 query/mẫu | 9.7 ms | 8.9 ms |
| Graph navigate, bình quân 2 chữ/mẫu | 30.6 ms | 28.5 ms |
| Daily plan | 42.8 ms | 43.6 ms |
| Map DOM render | 77.4 ms | 100.3 ms |
| Rating/save/render, history ngắn | 19.5 ms | 21.7 ms |

Index practice/learner vẫn lazy ở startup. Dữ liệu giả seed 1909, 40 card nguồn, localStorage thật trong context bỏ đi:

| Review giả | Dashboard refresh | Rating/save | Dashboard sau archive |
|---:|---:|---:|---:|
| 100 | 248.3 ms | 17.7 ms | 197.9 ms |
| 1,000 | 1448.8 ms | 270.3 ms | 593.2 ms |
| 5,000 | 5314.5 ms | 3595.8 ms | 274.8 ms |

Mốc 10.000 bị cap 3 MiB chặn trước ghi và giữ byte trước. Các mẫu nạp/xuất/restore kiểm equality toàn history; benchmark không dùng tiến độ thật hoặc ngoại suy capacity mọi người. 50.000-event audit/IndexedDB probe và giới hạn full restore vẫn [giữ từ Phase 9](PHASE_9_AUDIT.md); Phase 10 không tuyên bố đo lại hoặc lưu trữ vô hạn.

History dài vẫn gây độ trễ đáng kể: mẫu 5.000 review mất khoảng 5,3 giây refresh và 3,6 giây rating/save trong lần đo này; archive giảm dashboard còn khoảng 275 ms. Cần archive và backup định kỳ; không coi history dài chưa compact là tức thời.

Thử cache validation trên input JSON khớp chính xác không cho lợi ích nhất quán: mẫu 1.000 event chậm hơn, 5.000 chỉ cải thiện ít và các lần đo có cạnh tranh tài nguyên. **Không ship candidate**; baseline validator, FSRS và archive giữ nguyên. [Raw thử nghiệm bị loại](evidence/final/validation-cache-performance.json). Không xóa knowledge/evidence để làm file nhỏ hoặc che chi phí history dài.

## Lưu trữ và mức sẵn sàng

Giữ Phase 9 archive/checkpoint: read-back/checksum/current-state verification rồi xác nhận compact, current schedules giữ nguyên, undo không vượt checkpoint. Backup hiện hành + mọi archive là bộ recovery đầy đủ. Restore mới nhất về cũ, duplicate idempotent; file hỏng/thiếu/sai mốc chặn trước ghi. History chưa nạp ghi rõ phạm vi analytics. Ngưỡng SRS **3 MiB**, cảnh báo 70%, quota browser có thể thấp hơn; state nhiều distinct card vẫn đầy dù archive. Một tab ghi; stale check optimistic, không khóa transaction xuyên tab. File/profile/browser có origin/quota khác nhau; không hứa lưu trữ vô hạn.

**Sẵn sàng dùng cá nhân trong phạm vi Chrome/Edge đã kiểm**, với backup định kỳ và các giới hạn nội dung trên. Không coi đây là chứng nhận độc lập về ngôn ngữ, production handwriting hoặc mọi thiết bị/browser. Trước release rộng: người duyệt Nhật–Việt, thuật ngữ và câu tự nhiên, thêm sense có giá trị, protocol handwriting thật, screen reader/native touch/zoom và Firefox/WebKit cần tiếp tục.

[Hướng dẫn học/backup](HUONG_DAN_HOC_VA_SAO_LUU.md), [release notes](RELEASE_NOTES.md), [kế hoạch merge stacked an toàn — chưa thực hiện](SAFE_STACKED_MERGE_PLAN.md). Chưa merge, chưa deploy Vercel. Các PR tiếp theo phải kiểm base/diff và chạy gates trên head thực tế sau conflict resolution.

## Commits và PR

```text
1ec86b6 — test: retain existing tracing schedules across knowledge completion
fbdb6d9 — fix: preserve review keys when added meanings do not change the task
83da0dd — docs: deliver final coverage quality report learner guide and safe merge plan
f15af0f — test: publish final offline artifact browser evidence and verified quality gates
b95e039 — fix: omit empty classification sections in learner details
d929d6e — fix: show readings once and keep only useful topic membership chips
93d5e51 — test: retain learning regressions and audit clean UI recovery and browser compatibility
bf3d5b1 — fix: keep license terms readable offline and keyboard accessible
1ab93ef — fix: keep dialog shortcuts local and remove duplicate learner summaries
1127b04 — feat: simplify learner views and centralize offline attribution and licenses
03a7616 — docs: link stacked knowledge completion pull request
738976a — test: rebuild completed knowledge and verify preserved evidence and card versions
491836a — data: add selected lexical meanings linked N5 N4 sentences and checked readings
a51e975 — data: curate remaining N2 N1 meanings with pinned evidence and pending review
```

Commit evidence/artifact/report và PR URL cuối ghi tại PR; không tự ghi hash của chính commit chứa dòng này.
