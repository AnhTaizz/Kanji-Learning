# Phase 7.1 — Bổ sung kiến thức

Baseline Phase 9 `2d7d7c9e902f2f3950be2b8ec603d49bd2324472`; working tree ban đầu sạch. PR #1–#9 mở/chưa merge và đúng stacked chain khi audit. Nhánh `feat/phase-07.1-knowledge-completion`, nhắm vào Phase 9. Không sửa main, merge hoặc deploy Vercel.

PR: [#10 — Phase 7.1](https://github.com/AnhTaizz/Kanji-Learning/pull/10), stacked vào Phase 9, chưa merge.

## Kết quả biên soạn

| Cấp | Nghĩa Việt trước → sau | Tổng chữ | Linked sentence targets sau |
|---|---:|---:|---:|
| N5 | 84 → 84 | 84 | 84 |
| N4 | 169 → 169 | 169 | 169 |
| N3 | 387 → 387 | 387 | 47 |
| N2 | 100 → 398 | 398 | 14 |
| N1 | 80 → 1.345 | 1.345 | 6 |

Thêm 1.563 nghĩa Việt trong 16 batch có SHA-256, source locator/version, previous values và trạng thái **editorial self-review, independent pending**. Chỉ chọn nghĩa học trước, không khẳng định bao phủ mọi nghĩa hoặc tần suất từng nghĩa. Dùng gloss Nhật–Anh từ KANJIDIC2 đã ghim; không lấy HSK làm nghĩa Nhật. Hai mục thực vật/ngọc đã đối chiếu bổ sung từ điển Nhật, chỉ ghi tham chiếu và diễn giải sự kiện, không nhập văn bản bản quyền. [Manifest](../data/knowledge-manifest.json), [đối chiếu và issues](../data/knowledge-completion-review.json).

Thêm 192 dòng biên soạn nghĩa từ dựa trên exact JMdict spelling/reading/sense, ưu tiên những từ liên quan N5/N4. Tổng sense có Việt **333 → 525 / 6.887**; còn **6.362 sense chưa Việt**. Đây không phải hoàn tất toàn bộ từ thông dụng N5/N4/N3 hoặc mọi sense. Source priority không đồng nghĩa cấp JLPT của từ. Bản dịch cũ giữ nguyên; source forms/restrictions/POS/priority không đổi. [Checksum inputs và pin](../data/completion-manifest.json).

Thêm 67 câu nguyên tác dự án/AI để lấp 27 N5/40 N4 thiếu linked targets. Tổng 243 câu, exact codepoint spans và legal sense refs được validate; kana toàn câu vẫn null. Ví dụ số đếm có một số câu giải thích chính từ, vẫn ghi rõ tác vụ. Tất cả câu mới chờ người duyệt Nhật–Việt; không gọi đây là câu corpus hoặc thẩm định độc lập.

Thêm 14 mapping đơn Kanji với kana/okurigana khớp nguyên văn dictionary và form. Curation có 36 records gồm ba unresolved được giữ; 33 forms có mapping tự rà soát, 1.400 candidate và 4.918 unresolved. Không chia 今日/大人/明日 hoặc suy jukujikun. Mọi On/Kun nguồn và cây occurrence/physical identity giữ nguyên.

## Compatibility và kiểm chứng

Eligible catalog sau build: **23.239 card**, trước 19.350. Số card không là thước đo thẩm định. ID vẫn theo target/type; nội dung/nguồn không đổi giữ exact signature/key, đáp án hoặc evidence đổi có version khác, lịch cũ retired được giữ. Không tạo review hoặc chuyển schedule sang nghĩa khác. [Readiness](evidence/completion/practice-readiness.json), [tests preservation/compatibility](evidence/completion/completion-data-results.json).

Canonical JSON/coverage/review queue được rebuild từ inputs, không sửa generated JSON để thay curation. Graph, glyph paths/occurrences, recognition templates, old translations, notes/status và personal history không bị xóa. Runtime vẫn Vanilla JS/single-file offline; Phase 10 mới dọn UI, không đổi architecture.

Data/source/checksum, 9 data suites/rebuild và 165 API regression Phase 9 đều PASS. Engineering gates và artifact cuối sau UI integration xem [báo cáo Phase 10](PHASE_10_FINAL_REPORT.md); không lấy structural validation làm linguistic review.

## Chưa hoàn tất

- Independent Japanese–Vietnamese review: **NOT RUN**, cần người duyệt thực tế.
- 6.362 lexical senses chưa Việt, 4.918 forms chưa chia reading; không ép đạt quota.
- Tên cây/cá/chim thần, từ cổ, chức danh và kính ngữ còn issues cần đối chiếu chuyên môn.
- N3–N1 chưa phủ linked sentences hoặc nhiều nghĩa chuyên biệt; không tuyên bố nội dung N5–N1 được chứng nhận hoàn toàn.
- Real handwriting: 0 mẫu thật, nhận diện vẫn thử nghiệm.

Commits và PR URL được ghi khi publish; không tự merge. Phase 10 tách nhánh từ head Phase 7.1 sau khi chốt dữ liệu.
