# Audit UX trước Phase 6

Baseline `bf23c7b495502e36de67fa82d69b6372114cec39`, HTML 17.064.785 byte, working tree sạch. Kiểm tra API GitHub ngày 01/12/2026: PR #1–#5 đều mở, chưa merge. Phase 6 dùng nhánh riêng và PR stacked vào Phase 5.

Quan sát source và ảnh offline tại 1366×768, 1440×900, 1920×1080, 900×1100, 390×844, 844×390: [evidence](evidence/phase6). Số thao tác dưới đây đếm từ Library có chữ đã chọn, không tính gõ văn bản; không phải usability study với người học thật.

| Luồng | Baseline và trở ngại | Hướng thay đổi |
|---|---|---|
| Học N5 mới | Chọn 1 lần; detail xuất hiện cạnh danh sách trên desktop. Phải cuộn qua nhóm và readings để tới cấu tạo/ghi chú | Giữ panel cạnh danh sách; summary gọn và tab chuyên sâu |
| Chuyển chữ liên tục | Nút trước/sau cố định đã hữu ích; các card render lại toàn bộ | Giữ vị trí nút và scroll danh sách |
| Cấu tạo nhiều tầng | 1 nút graph; breadcrumb/history, zoom/pan có sẵn; graph còn tranh không gian với detail | Tái dùng engine, cho mở rộng toàn workspace |
| Tra theo thành phần | 1 nút riêng, giao diện thay Library; 2 vùng kết quả/thành phần có max-height lồng trong trang cuộn | Navigation cố định; vùng nội dung cuộn có chủ đích |
| Viết tay | Nút nhỏ cạnh search; dialog; mở lại mặc định xóa kết quả dù còn nét | Workspace tra viết, giữ nét và Top 10 khi chuyển chế độ |
| So sánh | 1 nút trong detail nhưng phải cuộn; dialog 2–4 chữ; graph/return có đường riêng | Workspace rộng; giữ danh sách, màu nét và context |
| Hán Việt Bridge | Nút trong section sau readings/cấu tạo; mở comparison dialog | Tab ngay từ chữ đang học |
| Ghi chú/mẹo | Ghi chú ở dưới từ vựng; mẹo nằm trong details và dialog; autosave đã có | Tab rõ ràng, tiếp tục dùng dữ liệu cá nhân và autosave cũ |
| Flashcard | 1 nút trên header; có reveal/grade/focus trap, chưa có SRS | Chế độ Ôn tập tái dùng flashcard |
| Quay lại công việc | Filter giữ trong tab; graph close/open tạo lại history; dialog mở lại reset một phần state | Coordinator nhỏ, suspend/resume thay vì đóng/tạo lại |

Ở laptop, header/cấp/chế độ/filter chiếm khoảng 200 px trước nội dung; search chỉ ở Library, có nhiều nút chuyển vùng tách nhau. Desktop đã có cuộn list/detail độc lập, cần bảo toàn. Mobile xếp list rồi detail theo chiều dọc: phải cuộn trang giữa hai vùng; các nút header chiếm nhiều hàng. Hán Việt và nghĩa Việt phân biệt đúng; metadata kỹ thuật và nhãn nguồn phải tiếp tục truy cập nhưng không chiếm mặc định. Font Nhật/Việt dùng system stack offline, phụ thuộc font máy; cỡ chữ phụ 8–11 px quá nhỏ cho phiên học dài.

Keyboard baseline có `/`, arrows, Space, graph focus và native dialogs. Cần kiểm tra IME/composition, focus khi đổi vùng và flashcard. Có touch Pointer Events nhưng chưa đủ để khẳng định bút vật lý hoặc screen reader thật hoạt động tốt. Browser regression PASS không thay thế đánh giá UX.

Benchmark trước: 3 context Chrome offline mới, [raw](evidence/phase6/performance-before.json). ALL 2.383 card: gán scroll cuối buộc layout ~807–1.070 ms; cần đánh giá content visibility trước khi cân nhắc pagination. Đo JS/DOM không đồng nghĩa độ trễ paint hoặc FPS. Không đổi engine/data để tối ưu UI.
