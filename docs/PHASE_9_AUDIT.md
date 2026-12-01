# Audit Phase 9

Baseline `344daeace5087a02587c81da72f2b89b370f5d6b`, nhánh `feat/phase-08-practice-srs`, HTML 20.754.375 byte; working tree ban đầu sạch. PR #1–#8 mở/chưa merge, đúng chain khi kiểm tra. Phase 9 dùng nhánh `feat/phase-09-personalized-learning`, stacked vào Phase 8 nếu #8 vẫn chưa merge. Không sửa main, merge, deploy Vercel hoặc bắt đầu Phase 10.

## Hardening

- Tái hiện assisted review → undo → rate lại: baseline khôi phục input/mode/outcome nhưng mất `helped` và `durationMs`. Bản sửa giữ hai trường; viết/Builder không có raw đáp án trong review event được yêu cầu làm lại, giữ nhãn trợ giúp, không tạo nét/token giả.
- Queue baseline là snapshot. Thêm refresh due có scope, không nhân đôi pending key, không thay draft hiện tại, giữ skipped trong phiên và giới hạn 200 vị trí. Lượt Learning/Relearning đến hạn được chèn sau card đang trả lời; phiên xong tự kiểm mỗi 15 giây khi tab hiện. Hết 200 vị trí thì mở phiên tiếp; dashboard luôn giữ tổng quá hạn toàn bộ.
- Giữ nguyên ts-fsrs 5.2.3/FSRS-6, weights/default steps và official vectors. Content key/signature cũ, retired state, clock rollback, timezone/day budget, pause/resume và lỗi ghi vẫn được kiểm.

## Quyết định lưu trữ

Đã đo cả localStorage + archive/checkpoint và IndexedDB thực tế trong context Chrome 158 mới, offline `file://`. [100–10.000 lượt](evidence/phase9/storage-audit.json), [50.000 lượt và file compatibility](evidence/phase9/storage-long-audit.json). Seed 1909, 40 thẻ nguồn, rating và khoảng thời gian giả; không dùng tiến độ thật. Một mẫu đo mỗi mốc, không phải capacity chung.

| Review | Semantic byte | Packed byte | Checkpoint byte |
|---:|---:|---:|---:|
| 100 | 191.908 | 59.444 | 32.463 |
| 1.000 | 1.882.299 | 390.813 | 32.842 |
| 5.000 | 9.425.020 | 1.861.616 | 32.871 |
| 10.000 | 18.872.093 | 3.721.199 | 32.828 |
| 50.000 | 94.540.644 | 18.987.542 | 33.158 |

localStorage ghi trực tiếp mốc 10.000 trong browser thử được nhưng đã vượt ngưỡng ứng dụng 3 MiB; production vẫn chặn. Mốc 50.000 báo `QuotaExceededError`; checkpoint ghi được. IndexedDB lưu/đọc lại đúng từng event ở cả 50.000, còn sau reload; đường dẫn file khác trong cùng context Chrome cũng thấy database này. Không suy ra mọi browser/profile/đường dẫn có cùng origin/quota. Firefox/WebKit NOT RUN vì chưa có binary.

Lần đầu đưa toàn bộ fixture 50.000 vào browser một lần bị đóng trước kết quả; giữ ghi nhận này, chạy lại trong process riêng, giải phóng bản tạm và truyền từng lô 1.000 event. Kết quả hoàn chỉnh có deep equality toàn history/codec/import/restore. Validation/import/archive lịch sử dài có thể mất nhiều giây; không gọi thao tác này tức thì hoặc không giới hạn.

**Chọn A: localStorage + archive có checkpoint và recovery.** Giữ atomic progress envelope hiện tại, không tạo giao dịch dang dở giữa hai kho hoặc nguồn sự thật thứ hai. IndexedDB khả thi trên Chrome được thử nhưng cần migration xuyên store và kiểm tương thích riêng; chưa chọn làm nguồn tiến độ. Sự lựa chọn này đòi người học giữ bộ archive bên ngoài và compact thủ công có xác nhận; card states vẫn hữu hạn, không phải lưu trữ vô hạn.

Archive version 1 giữ namespace trước compact nguyên vẹn cùng SHA-256 canonical JSON, stable ID, parent ID, khoảng thời gian và số event. Checkpoint version 1 giữ current schedules, digest card snapshots, manifest chain, số review hữu hiệu và thời điểm mở từng card để đổi timezone vẫn tính đúng ngân sách ngày. Full validation dùng exact-JSON cache giới hạn bốn checkpoint; JSON thay dù một trường phải kiểm lại. Không lược bỏ unknown metadata/notes/mnemonics. Không có migration tự động hoặc xóa nguồn cũ.

Chỉ compact sau khi chọn đọc lại file, verify manifest/checksum/deep state equality và xác nhận. Download không tự được coi là backup đã kiểm chứng. State đổi sau prepare thì chặn compact; lỗi ghi giữ nguyên trước. Undo không vượt checkpoint. Restore từ archive mới nhất về cũ, kiểm mỗi mắt xích trước ghép; bản lớn khôi phục trong bộ nhớ để xuất đầy đủ, không tự ghi vượt 3 MiB. Backup hiện hành kèm mọi archive trong manifest tạo bộ phục hồi đầy đủ. Checksum kiểm integrity, không chứng nhận tính thật của lịch học hoặc bản dịch.

## Phạm vi dữ liệu và công cụ

Giữ nguyên canonical/editorial/lexical/graph/recognition/vendor. Không thêm kiến thức hoặc giả evidence để tăng pool 19.350 card. Backlog Phase 7.1 vẫn mở; lý do gợi ý dùng nguồn hiện có và personal evidence riêng.

Build phải dùng cùng Python baseline: MinGW Python 3.9.13 trên máy này. Python 3.13 tạo một khác biệt quantization ở template `kanji-884C`; đã phát hiện và rebuild bằng interpreter baseline, không chấp nhận thay recognition templates trong Phase 9. Báo cáo cuối ghi checksum và deterministic rebuild. Những thay đổi mã hóa thông báo trong quá trình sửa đã được kiểm lại UTF-8 trước xuất bản.
