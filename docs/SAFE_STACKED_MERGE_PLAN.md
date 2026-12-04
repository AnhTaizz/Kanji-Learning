# Kế hoạch merge an toàn — chưa thực hiện

Không có PR nào được tự merge hoặc deploy trong lần bàn giao này. PR #1–#9 đã được audit mở/chưa merge; các PR mới phải tiếp tục chain hiện tại.

1. Sao lưu progress hiện hành + mọi archive trước khi đổi bản HTML. Đối chiếu file đọc lại, giữ bản HTML cũ.
2. Reviewer xem dữ liệu Phase 7.1, trạng thái pending và các giới hạn trước; xem Phase 10 riêng cho UI/robustness. Engineering PASS không thay thẩm định ngôn ngữ.
3. Merge lần lượt từ PR #1 vào main, rồi #2, #3…#9, Phase 7.1 (#10), Phase 10. Sau mỗi lần, kiểm tra base và diff của PR tiếp theo; retarget về main nếu cần. Dùng chiến lược giữ ancestry hoặc rebase có kiểm soát để không lặp toàn bộ stacked diff.
4. Nếu squash/rebase làm đổi ancestry, dừng và dựng lại branch tiếp theo trên head đã merge; kiểm tra diff chỉ còn thay đổi của phase đó. Không force push nhánh người khác hoặc bỏ commit mà chưa so sánh.
5. Trước mỗi merge, chạy source/data/checksum, API, browser và deterministic rebuild trên head thực tế. Không coi gate từ ancestor là đủ sau conflict resolution.
6. Kiểm cuối single-file offline, license, old backup + archive restore trên profile thử riêng và screenshot. Ghi SHA-256 artifact release. Chỉ đánh dấu bản sử dụng cá nhân ổn định trong phạm vi browser đã thử; giữ review/handwriting pending.

Merge cần thao tác được người dùng cho phép riêng; tài liệu này chỉ là kế hoạch. Không deploy Vercel.
