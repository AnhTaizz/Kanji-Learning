# Phase 7 — Kiến thức Việt, từ vựng ngữ cảnh và Reading Map

Đã triển khai mã nguồn, dữ liệu và HTML offline một file trên nhánh `feat/phase-07-knowledge-enrichment`, từ baseline `d5e9b793270507d883994af08104b0ae446d3343` / PR #6. Working tree ban đầu sạch; PR #1–#6 đều mở khi kiểm tra. PR Phase 7 stacked vào nhánh Phase 6, không sửa main/merge/deploy Vercel hoặc triển khai Phase 8–10.

PR: [#7 — Phase 7](https://github.com/AnhTaizz/Kanji-Learning/pull/7), base `feat/phase-06-unified-workspace`, đã push; chưa merge/deploy.

Kết quả nội dung: **820/2.383** canonical có nghĩa Việt (trước 84); **3,290** lexical entries, **6,351** spelling-reading combinations hợp lệ, **14,654** tổ hợp spelling-reading-sense hợp lệ, **6,887** sense nguồn, **333** sense có nghĩa Việt từ 334 hàng biên soạn. Có **176 câu nguyên tác dự án/AI**, 106 mnemonic (thêm 18), 78 topic assignments bổ sung. Tất cả nội dung Việt/câu/mapping mới là **tự rà soát, chưa thẩm định ngôn ngữ độc lập**. Không ép N2/N1 hoặc mọi sense đạt 100%.

## Audit và batch

Đã đọc AGENTS, roadmap/schema/sources và báo cáo Phase 1–6. [Audit nguồn/kiến trúc Phase 7A](PHASE_7_AUDIT.md), [coverage trước](evidence/phase7/coverage-before.json), [coverage sau và mọi danh sách thiếu](../data/knowledge-coverage.json). Hán Việt, nghĩa canonical, learning.nodeNotes, common/extended/rare, On/Kun, topic, mnemonic, spelling cũ, lexical kana/Vi/sense, reading examples và câu được đo riêng.

| Cấp | Canonical | Nghĩa Việt trước → sau | Còn thiếu nghĩa | NodeNotes giữ riêng | Có On / Kun |
|---|---:|---:|---:|---:|---:|
| N5 | 84 | 84 → 84 | 0 | 0 | 84 / 82 |
| N4 | 169 | 0 → 169 | 0 | 23 | 169 / 149 |
| N3 | 387 | 0 → 387 | 0 | 13 | 385 / 352 |
| N2 | 398 | 0 → 100 | 298 | 9 | 397 / 332 |
| N1 | 1345 | 0 → 80 | 1265 | 3 | 1337 / 1073 |

N5 giữ nguyên 84 bản review cũ và previous translations. N4 đủ 169; N3 đủ 387 qua ba batch; N2/N1 mới 100/80 chữ ưu tiên. **Còn 1.563 chữ chưa có nghĩa Việt canonical** (298 N2, 1.265 N1). NodeNotes cũ không được dùng để giả nâng coverage canonical. Hán Việt còn thiếu hai N1, không mượn từ chữ khác.

| Batch | Cấp | Số chữ | SHA-256 TSV (rút gọn) |
|---|---|---:|---|
| 7b-n4 | N4 | 169 | `30188bcebd42…` |
| 7c-n3-01 | N3 | 129 | `343befd469c7…` |
| 7c-n3-02 | N3 | 129 | `a817fdb0806b…` |
| 7c-n3-03 | N3 | 129 | `e48849478526…` |
| 7d-n2-01 | N2 | 50 | `5e66c8868ac5…` |
| 7d-n2-02 | N2 | 50 | `57e4ce64d394…` |
| 7d-n1-01 | N1 | 50 | `8f28b5f6f75f…` |
| 7d-n1-02 | N1 | 30 | `03e4d0e1ec60…` |

[Manifest đầy đủ](../data/knowledge-manifest.json) giữ path/hash/level/count/reason/review; [coverage](../data/knowledge-coverage.json) có source evidence và danh sách thiếu sau từng batch. TSV là input; `kanji.json` được build, không chỉnh trực tiếp. Hash tính sau chuẩn hóa LF để clone Windows không phá pin. Build từ chối field lạ, chữ thiếu/khác cấp, duplicate và hash sai. `meaningNotes` giữ source/version/locator/KANJIDIC2 gloss, previous values, lý do phạm vi và review pending. Chưa thay các batch đã hoàn thành để lấp chỉ số.

| Cấp | Có common / extended / rare | Topic trước → sau | Mnemonic trước → sau | Hán Việt |
|---|---:|---:|---:|---:|
| N5 | 84 / 26 / 12 | 84 → 84 | 84 → 84 | 84/84 |
| N4 | 169 / 46 / 6 | 3 → 36 | 3 → 9 | 169/169 |
| N3 | 387 / 0 / 0 | 1 → 29 | 1 → 6 | 387/387 |
| N2 | 100 / 0 / 0 | 0 → 15 | 0 → 4 | 398/398 |
| N1 | 80 / 0 / 0 | 0 → 2 | 0 → 3 | 1343/1345 |

Các lớp nghĩa là quyết định học tập, không phải thống kê tần suất sense. N3/N2/N1 mới chủ yếu có nghĩa ưu tiên; extended/rare rỗng không có nghĩa chữ chỉ có một nghĩa. Nghĩa nguồn và bản cũ được giữ. Topic dựa trên nghĩa Nhật có locator/lý do, không từ bộ thủ/spelling; đã loại gán 料/理 vào Ăn uống vì nghĩa từ ghép không đủ cho nghĩa chữ. Mnemonic là liên tưởng, không từ nguyên; component IDs đối chiếu cây thật, không tạo cạnh ngôn ngữ học.

## Vocabulary, restrictions và Reading Map

JMdict entry là lexical identity; 学校 là cùng record khi mở từ 学 hoặc 校. Mỗi record giữ spellings/readings/senses; các form/sense IDs và Kanji occurrences nối nhiều-nhiều, không copy record vào từng Kanji. Spelling không là unique key cho từ đồng hình. Stable form ID chứa entry + hash exact spelling/reading; sense reference chứa ordinal và version hash nguồn.

Parser xử lý `k_ele/r_ele/re_restr/re_nokanji/stagk/stagr`, POS inheritance, usage/field/dialect/notes, priority riêng từng spelling/reading và raw gloss attributes. Không ghép reading của một spelling/sense sang mọi dạng. Complete selected XML được giữ để đối chiếu phần chưa project. Nghĩa Việt theo sense, không lấy âm Hán Việt/HSK làm nghĩa Nhật và không fallback Anh trên card; gloss nguồn chỉ trong evidence.

Tập chọn dựa trên explicit curation, 18 Bridge, source priority, OpenJLPT overlap, độ dài và stable ID; trần chọn N5/N4/N3/N2/N1 là 5/4/3/2/1 candidate entries khi chọn theo mỗi chữ. Một từ có thể được chọn cho nhiều chữ, không nhân bản. **Priority không phải JLPT**; mọi legal form của entry vẫn giữ cùng nhãn hiếm/search-only. Quota là trần chọn, không bảo đảm đủ 5–12 từ phổ biến đã có Việt cho từng chữ. Cần mở rộng bản Việt/sense có kiểm soát sau này.

| Cấp | Chữ có lexical kana/source | Chữ có ít nhất một sense Việt | Unique entries/chữ min / median / max | Reading nguồn có ví dụ / tổng | Câu có chữ / có linked target |
|---|---:|---:|---:|---:|---:|
| N5 | 84/84 | 84/84 | 5 / 8 / 38 | 127/382 | 84 / 57 |
| N4 | 169/169 | 169/169 | 2 / 6 / 21 | 141/665 | 169 / 129 |
| N3 | 387/387 | 78/387 | 1 / 4 / 14 | 261/1513 | 85 / 45 |
| N2 | 397/398 | 33/398 | 0 / 2 / 9 | 293/1195 | 19 / 10 |
| N1 | 1251/1345 | 61/1345 | 0 / 1 / 6 | 556/3727 | 10 / 5 |

Các counts theo Kanji/cấp có thể dùng chung từ/câu, không cộng chúng thành unique lexical count. Còn **6,554 sense nguồn chưa có nghĩa Việt**. Có một chữ N2 và 94 N1 chưa có lexical form trong tập chọn; UI và coverage báo thiếu, không thêm từ hiếm để lấp quota.

Reading Map giữ nguyên 7.482 On/Kun nguồn; **1,378 reading có candidate/mapping ví dụ**, chưa đồng nghĩa verified alignment. Có 1.414 form có candidate theo neo kana (chỉ một Kanji, kana xung quanh khớp nguyên văn và duy nhất reading KANJIDIC2), 19 form mapping tự rà soát, **4,918 form unresolved**. Danh sách form IDs unresolved nằm trong coverage; các trường hợp một form có mapping cho chữ này vẫn có thể chưa map cho chữ khác được Reading Map hiển thị riêng.

生 có セイ→学生/先生, ショウ→一生, い.きる→生きる, う.まれる→生まれる, なま→生魚. Các cặp này đã đối chiếu nguyên từ và reading nguồn. 学→がっ trong 学校, 一→いっ trong 一生, 紙→がみ trong 手紙, 魚→ざかな trong 生魚 có kind/method/review riêng; không thêm các surface vào danh sách On/Kun. Với mapping đủ mọi chữ, build kiểm tra các surface + kana literal tái tạo đúng reading nguyên từ. **今日（きょう）, 大人（おとな）, 明日（あした） giữ unresolved**, không chia kana tùy tiện. Không nhập JmdictFurigana hoặc coi heuristic là nguồn furigana chuẩn.

Bridge cũ đủ 18 mục, nay thêm exact lexical reference theo entry/spelling/reading/sense/source-version. Không tạo record từ vựng thứ hai; giữ false-friend/literal-reading-trap/semantic-range/context/usage khác nhau. Build từ chối link sense nếu pin Bridge và lexical khác version mà chưa migration.

## Câu và Reading Mode

176 câu là nguyên tác dự án/AI, **CC BY-SA 4.0, editorial self-review, independent pending**; không phải Tatoeba/corpus hoặc người Nhật đã duyệt. Mỗi câu có stable ID, text, bản Việt, target canonical IDs, exact lexical form/sense spans theo Unicode code point, source/author/license. Kana toàn câu `null`; chỉ linked word spans có furigana nguyên từ từ JMdict. Không gán kana cho mọi phần chia động từ hoặc phần câu chưa liên kết.

Mọi N5/N4 **xuất hiện trong câu**, nhưng coverage target đã gắn lexical span chỉ **57/84 N5 và 129/169 N4**. Câu có mặt chữ không được báo như đã xác minh mọi cách đọc/sense của chữ. Coverage phân biệt hai chỉ số và có danh sách thiếu. Câu/nghĩa Việt được tự rà theo ý định ngữ cảnh, không tự chọn sense đầu; đã tách ví dụ 休む nghỉ làm/nghỉ ngơi, 借りる mượn/thuê, 貸す cho mượn/cho thuê, 電話 cuộc gọi/thiết bị, 早い nhanh/sớm, 青い xanh lam/xanh lục. Chưa có native-speaker review.

Trong shell Phase 6, tab Hán Việt/Từ có 12 form/trang, search/translated filter, Reading Map, ba câu gợi ý và evidence đầy đủ. Nút từ mở lexical inspector; nút Kanji mở đúng graph, kể cả ngoài bộ lọc, rồi quay về câu. Reading Mode hỗ trợ search, chọn câu, previous/next, bật/tắt furigana/bản dịch, click từ/chữ và paste text. Text tự dán chỉ tra canonical character chính xác, giữ trong tab, không gửi mạng/lưu progress, token hóa/LLM/dịch máy. Dấu ngoặc/HTML và ký tự ngoài canonical giữ literal, không chạy markup.

Giữ query/filter/tab, context/history, notes/mnemonics, source-details mở và scroll panes khi đổi vùng. UI session vẫn theo mô hình Phase 6: reload mở Library N5; progress/layout/theme giữ khóa cũ. Không thêm field progress/SRS. API `practiceReferences` chỉ chuẩn bị stable IDs cho Kanji→nghĩa/Hán Việt/reading, word→nghĩa/kana, cloze, confusion và component-build; chưa scheduler/bài tập Phase 8.

## Nguồn, licence và cập nhật

Tái dùng source pin JMdict_e Phase 5, 10.626.434 byte / 219.335 entries. Selected ZIP **294,603 byte**, XML 2,397,244 byte, 3.290 entries. Không tải dictionary runtime. Nhật–Anh © J. W. Breen / EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html); các ngôn ngữ khác có quyền riêng và không nhập. Việt/câu do dự án biên soạn cùng licence, không lấy website từ điển miễn phí/thương mại. KanjiVG/recognition và NOTICE/attribution cũ giữ nguyên.

| Hash | SHA-256 |
|---|---|
| upstreamArchiveSha256 | `b73d8e46647f8183fa92ebe419f016b278223fb4db2b7458edfffc2bb0a86417` |
| upstreamXmlSha256 | `8e1c2077467b19554cfeb6def63a7bebfca0e81fe831a13706c24fe062f03d20` |
| archiveSha256 | `22e2c70f641c753a63526cdadee3575550cf2768c882be89feaefd5ae7287d71` |
| subsetSha256 | `643b003abdaa1dfbd884961957d871dae9b46f95cb5464fe0f82dee3e4347b99` |

KANJIDIC2 XML giữ pin `243f3f47b72a33062cf86c176e718907ea0a85b85bc1245f0e22f3ef17956fce`. [Snapshot manifest](../data/upstream/lexical-manifest.json), [reproduction receipt](evidence/phase7/snapshot-reproduction.json), [nguồn/điều kiện](DATA_SOURCES.md). Chuẩn bị ZIP từ full archive đúng hash; candidate khác bị từ chối, không tự nhận nguồn hằng ngày. Build clone mới từ ZIP/curation, không cần full archive/cache/mạng. Chưa nhập nguồn Nhật–Việt bên ngoài có quyền chưa rõ. [Tatoeba](https://tatoeba.org/en/terms_of_use) và [JmdictFurigana](https://github.com/Doublevil/JmdictFurigana) đã được nghiên cứu về licence/alignment, không đóng gói resource/câu từ đó.

Bốn cấp được tách: schema valid → source concordance → editorial self-review → independent linguistic review. Ba cấp đầu có kiểm tra tương ứng, **cấp 4 NOT RUN**. [Hàng chờ](../data/linguistic-review-queue.json) có 820 Kanji, 333 sense Việt và 176 câu; xuất được từ Reading Mode, không kèm progress cá nhân. Đây là queue để người duyệt sửa theo batch, không chứng nhận accuracy.

## Đóng gói và hiệu năng

Đã benchmark trước khi chọn tối ưu: tuple-only prototype ~22,82 MB và string-pool prototype ~20,49 MB trên nội dung lúc đo. Lossless string table giảm lặp version/ID/nhãn, giữ v1 decoder và thêm v2 `[-2,stringId]`. [Raw so sánh candidate](evidence/phase7/performance-candidates.json) ghi ba context mới/file, cả lần cold OS cache rất chậm; không bỏ số đó. Không bỏ evidence hoặc thay recognition algorithm/template.

HTML cuối **17.103.002 → 20,584,362 byte (+20.36%)**, UTF-8/LF. SHA-256 `89a0f5068b1393fc3504ce323363b161288f2bda1816bf2ec2605d2a79e09d6d`. Vẫn chỉ mở một file offline, không frontend dependency/CDN/server/runtime cài thêm cho người học.

| Embedded block (cộng đúng HTML) | Byte |
|---|---:|
| kanjiDataset | 18,954,358 |
| recognitionDataset | 1,375,943 |
| runtimeCode | 166,929 |
| styles | 58,247 |
| shellAndRemainingBytes | 28,885 |

| Canonical JSON category (cộng đúng 34,425,401 byte) | Byte |
|---|---:|
| graph | 17,726,358 |
| sentences | 195,573 |
| editorialVietnameseKanjiFields | 834,385 |
| editorialVietnameseSenseFields | 131,073 |
| vocabularyRemaining | 8,526,651 |
| kanjiCoreLegacyLearningAndSourceMetadata | 7,011,361 |

Recognition JSON riêng giữ 1,375,880 byte. Editorial categories gồm evidence/bản trước/empty-field overhead, không chỉ ký tự tiếng Việt. Core còn metadata/legacy/learning cũ. [Profile đầy đủ](evidence/phase7/data-profile.json). Lexical/sentence indexes lazy, renderer chỉ 12 form và vài ví dụ; không materialize mọi cặp Kanji-word-sentence ở startup.

Chrome 158.0.8127.38, 1366×768, ba profile offline mới mỗi file; OS cache có thể warm. JS/DOM latency không gồm paint đầy đủ, heap sau GC không phải peak RSS.

| Đo median | Phase 6 | Phase 7 |
|---|---:|---:|
| Cold file → card | 1334 ms | 1223 ms |
| Startup heap sau GC | 34.30 MiB | 41.37 MiB |
| Heap sau mở tab/index | Không có lexical index | 43.20 MiB |
| Mở tab từ lần đầu | — | 127.5 ms |
| Lazy lexical index | — | 34.7 ms |
| Search từ (15 lượt) | — | 0.50 ms |

[Raw benchmark cuối](evidence/phase7/performance-final.json). Các mẫu đo không chứng minh tăng tốc chung; file và heap tăng vì thêm nội dung. Không benchmark accuracy handwriting mới.

## Kiểm thử và screenshots

- **PASS 156/156 browser regression cũ + 20/20 Phase 7 = 176**; giữ assertions chức năng. Test missing-data chọn một chữ chưa biên soạn thay vì N4 vốn đã đủ nghĩa. Kiểm scope exact card vì query theo từ ghép có thể khớp nhiều chữ.
- **PASS 73 API cũ + 12 lexical API = 85**, thêm graph-truncation/codec deep equality và malformed string-reference checks.
- **PASS** schema/source checksum/concordance, legal forms/senses/POS/no-kanji fixtures, duplicate detection, whole-word unresolved, reading reconstruction, source versions, spans/author/license, Bridge link, review gaps và preservation toàn graph/recognition/N5/old translations/topics/mnemonics.
- **PASS** socket-blocked fresh rebuild không seed HTML, deterministic source packaging, future curation/sentence edits survive rebuild, unsupported fields/hash changes/invalid source rejected. Snapshot reproduction đúng pin. Python/JS decode deep-equal toàn JSON, không chỉ sample.
- **PASS** offline first start, không HTTP/CDN runtime, không console/page errors, responsive desktop/tablet/mobile, theme, IME, focus, import/export/atomic validation, native fullscreen và contrast token của Phase 6. **Firefox/WebKit NOT RUN** vì binary không có; native Ctrl+plus không đổi viewport nên NOT RUN, CDP viewport 200% PASS.
- **NOT RUN** independent linguistic/native-speaker review, screen-reader/physical stylus/long-duration user study và real handwriting (0 mẫu). Không nâng nhận diện khỏi nhãn thử nghiệm.

[Data gates](evidence/phase7/quality-gates-data.json), [API](evidence/phase7/quality-gates-api.json), [browser](evidence/phase7/quality-gates-browser.json), [Phase 7 UI](evidence/phase7/knowledge-browser-results.json), [API mới](evidence/phase7/lexical-api-results.json). Runner lưu exit code từng suite, không che failure ở giữa. `git diff --check` và JS syntax PASS.

| Evidence | Link |
|---|---|
| Tab từ vựng / Reading Map | [Vocabulary](evidence/phase7/vocabulary-desktop.png), [map](evidence/phase7/reading-map-source.png) |
| Laptop 1366×768 | [Light](evidence/phase7/reading-clean-1366x768.png), [dark](evidence/phase7/reading-clean-dark.png) |
| 1440×900 / 1920×1080 | [1440](evidence/phase7/reading-clean-1440x900.png), [1920](evidence/phase7/reading-clean-1920x1080.png) |
| Tablet / mobile / landscape | [Tablet](evidence/phase7/reading-clean-tablet.png), [mobile](evidence/phase7/reading-clean-mobile.png), [landscape](evidence/phase7/reading-clean-landscape.png) |
| Câu → graph → đúng câu cũ | [Câu](evidence/phase7/journey-reading-1-sentence.png), [graph](evidence/phase7/journey-reading-2-graph.png), [trở lại](evidence/phase7/journey-reading-3-returned.png) |

Ảnh walkthrough dùng context mới, nội dung chọn có chủ đích, không dùng progress người học; ảnh regression/raw results khác ở cùng thư mục. Không quay video.

## Giới hạn và Phase 8

N2/N1 chưa hoàn tất: 1.563 nghĩa còn thiếu, đa số sense từ vựng chưa có Việt, nhiều reading map unresolved. Chưa đạt mục tiêu tham khảo nhiều từ đã biên soạn cho mọi chữ. Câu của N5/N4 phủ mặt chữ, target spans và independent review chưa phủ toàn bộ. Không có audio hoặc sentence tokenizer/translation engine; không nhập corpus ngoài hoặc gán furigana từng Kanji khi thiếu căn cứ. Font phụ thuộc máy, session/canvas/Lab không phục hồi sau reload theo thiết kế Phase 6.

Phase 8 nên xây thẻ/scheduler trên stable IDs với migration/backup rõ, chỉ tạo câu hỏi khi đủ nghĩa/kana/sense/target evidence; không dùng unresolved alignment cho câu hỏi chia reading. Tách review nội dung và hiệu quả SRS; bắt đầu với tập có quality gates, bảo toàn progress/import/export/recovery và không thu Lab cá nhân làm training nếu chưa được phép. Phase 7 chỉ chuẩn bị API, chưa triển khai Phase 8.

## Commits

```text
417eca5 — docs: report Phase 7 coverage provenance benchmarks and review gaps
966dd5d — test: verify lexical enrichment regressions and publish offline evidence
eea5648 — fix: harden curation validation and preserve reading evidence state
17d1f6e — perf: pool repeated strings after lossless packaging benchmarks
674c3d1 — feat: integrate lexical detail reading maps and offline sentence workspace
bca3a5b — data: add editorial sentence spans and sourced topic mnemonic enrichment
22e628a — data: add labelled reading maps and unresolved whole-word exceptions
32c44c2 — data: select pinned JMdict lexical entries with sense-level Vietnamese curation
f7fa62d — data: add selected N2 N1 meanings and batch integrity manifests
f0d087d — data: add three controlled Vietnamese meaning batches for 387 N3 kanji
60fad82 — data: add self-reviewed Vietnamese meanings for 169 N4 kanji
bd53001 — feat: add source-concordant lexical and controlled Vietnamese batch pipeline
637be0a — docs: audit Phase 7 knowledge gaps and source licensing decisions
```

Commit tests/artifact/report và URL cuối xem ở PR; không tự ghi hash của chính commit chứa báo cáo.
