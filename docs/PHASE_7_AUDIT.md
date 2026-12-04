# Phase 7A — Audit và quyết định nguồn

Baseline `d5e9b793270507d883994af08104b0ae446d3343`, HTML 17.103.002 byte. Working tree ban đầu sạch; PR #1–#6 đều mở. Nhánh Phase 7 riêng, không merge/deploy. Đã đọc roadmap/schema/sources và báo cáo Phase 1–6.

[Coverage trước](evidence/phase7/coverage-before.json) đo riêng canonical và Bridge: 84/2.383 có nghĩa Việt canonical; learning.nodeNotes có 48 canonical (23 N4, 13 N3, 9 N2, 3 N1). Hán Việt thiếu 2 N1. On/Kun, common/extended/rare, topic, mnemonic, spelling, lexical kana/sense/Vi, reading examples và câu có counts/missing lists theo cấp. 18 Bridge là dữ liệu xác minh nguyên từ riêng; chưa có canonical lexical records hoặc sentence corpus. `verifiedVocabularyKana` trong audit là canonical lexical layer; `bridgeVerifiedKana` ghi riêng để không bỏ sót Bridge. Không đồng nhất có dữ liệu với independent review.

## Quyết định nhập nguồn

- Tái dùng archive JMdict_e Phase 5 đã chấp nhận: SHA-256 `b73d8e46647f8183fa92ebe419f016b278223fb4db2b7458edfffc2bb0a86417`, 10.626.434 byte, 219.335 entries. Không đổi pin hằng ngày. Chỉ chọn entry hữu ích có priority/OpenJLPT overlap, curation và Bridge; không nhúng toàn bộ từ điển. Chọn subset từ full archive đúng hash, giữ complete lexical entries và restrictions, snapshot ZIP tất định. Candidate khác pin phải được review trước.
- [EDRDG licence](https://www.edrdg.org/edrdg/licence.html) áp dụng CC BY-SA 4.0 cho phần Nhật–Anh; bản ngôn ngữ khác có quyền riêng. Giữ attribution/locator/version, các bản Việt do dự án biên soạn có nhãn self-review. Không tìm được tập Nhật–Việt có provenance/quyền đủ rõ để nhập trong phase này; không scrape từ điển thương mại/website miễn phí.
- [Tatoeba terms](https://tatoeba.org/en/terms_of_use) yêu cầu giữ license/attribution từng câu và bản dịch. Phase này không nhập Tatoeba: dùng câu ngắn nguyên tác do dự án/AI biên soạn, license CC BY-SA 4.0, self-review và independent review pending; không giả là corpus/native-speaker review.
- [JmdictFurigana](https://github.com/Doublevil/JmdictFurigana) phân biệt code MIT và resource theo licence JMdict. Dự án nguồn tự ghi có lỗi ở một số cách chia. Không nhập toàn resource hoặc gọi mọi alignment là verified. Dùng phép neo kana bảo thủ cho một Kanji khi có duy nhất reading từ KANJIDIC2; các compound ưu tiên có mapping biên soạn riêng, còn lại unresolved/whole-word furigana. 今日/大人/明日 không bị chia kana tùy ý.

## Model và pipeline

Batch TSV nghĩa Việt + manifest/checksum là inputs, không sửa generated JSON. Canonical lexical entry dùng JMdict entry ID, có spelling/readings, legal combinations và source-versioned sense IDs; spelling không là unique key. Giữ re_restr/re_nokanji/stagk/stagr, POS inheritance, usage/field/dialect và priority riêng từng spelling/reading. Nghĩa Việt gắn sense cụ thể. Trường chưa biên soạn có nhãn thiếu, không fallback Anh.

Reading Map trỏ reading KANJIDIC2 và lexical form, source/method/review status; source-concordant candidate và editorial alignment không được nâng thành independent review. Sentence stable IDs có target spans theo Unicode code point, lexical form/sense, author/license/review. Văn bản tự dán chỉ tra ký tự chính xác, không gửi mạng hoặc tự dịch. Stable entry/form/sense/sentence IDs chuẩn bị API Phase 8, chưa SRS hoặc schema progress mới.
