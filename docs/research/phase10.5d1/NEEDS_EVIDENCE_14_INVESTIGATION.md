# Điều tra 14 Kanji N5 thuộc nhóm `needs-evidence`

Kiểm tra cấu tạo thực tế trên KanjiVG (phân biệt `full component`, `variant`, `partial`, và `fragment / stroke cue`), đối chiếu với KANJIDIC2, `n5-source-extracts.json` và `pilot` lịch sử.

- **Tổng số điều tra:** `14` chữ
- **Đủ cơ sở đề xuất vào Batch 4 (kèm ranh giới minh bạch):** `9` chữ (`行・右・左・円・母・後・七・下・前`)
- **Giữ nguyên `needs-evidence` (không ép đủ 60):** `5` chữ (`毎・先・北・無・電`)

| Kanji | Full component (KanjiVG) | Variant / Partial | Nhóm nét chưa gán nhãn (fragment) | Kết luận | Giải trình & đề xuất |
| --- | --- | --- | --- | --- | --- |
| **行** (`kanji-884C`) | 彳(3n) | 亻(V,2n) | o3(3n) | **Phục hồi vào Batch 4** (`component-association`) | Tách rõ full component 彳 (3 nét) + 3 nét mô tả trực quan bên phải (loại bỏ 亍 không có trong KanjiVG). → Đề xuất: "Bước chân (彳) tiến dọc hai nét ngang cùng nét móc bên phải để bước đi (行)." |
| **右** (`kanji-53F3`) | 丆(2n), 口(3n) | — | — | **Phục hồi vào Batch 4** (`component-association`) | Neo chính xác 口 (3 nét) + mô tả 2 nét trên làm dấu hiệu hình nét (không neo 𠂇 hay 丆 thiếu nghĩa). → Đề xuất: "Hai nét chéo phía trên đưa gần miệng (口), nhớ ngay phía bên phải (右)." |
| **左** (`kanji-5DE6`) | 工(3n) | — | o1(2n) | **Phục hồi vào Batch 4** (`component-association`) | Neo chính xác 工 (3 nét) + mô tả 2 nét trên làm dấu hiệu hình nét (không neo fragment 𠂇). → Đề xuất: "Hai nét chéo phía trên tựa vào thước thợ (工), nhớ ngay phía bên trái (左)." |
| **円** (`kanji-5186`) | 冂(2n) | — | o2(2n) | **Phục hồi vào Batch 4** (`component-association`) | Neo full component 冂 (2 nét) + mô tả 2 nét chia khoang bên trong. → Đề xuất: "Khung hộp úp (冂) ôm hai nét chia khoang gọn gàng như quầy đổi đồng yên (円)." |
| **母** (`kanji-6BCD`) | — | 毋(V,3n) | — | **Phục hồi vào Batch 4** (`shape-image`) | Chuyển sang shape-image simple-glyph (5 nét) tránh xung đột nghĩa của variant 毋 ('đừng'). → Đề xuất: "Khung tròn ôm hai chấm và vạch ngang ở giữa như vòng tay dịu dàng của người mẹ (母)." |
| **後** (`kanji-5F8C`) | 彳(3n), 幺(lồng,3n), 夂(lồng,3n) | 亻(V,2n) | o3(6n) | **Phục hồi vào Batch 4** (`component-association`) | KanjiVG chứa đủ 3 full non-variant component có nghĩa là 彳 + 幺 + 夂 (9/9 nét). → Đề xuất: "Đang bước đi (彳) mà vướng sợi chỉ (幺) khiến chân chậm lại (夂) tụt về phía sau (後)." |
| **七** (`kanji-4E03`) | 一(1n) | 乙(V,1n) | — | **Phục hồi vào Batch 4** (`shape-image`) | Chuyển sang shape-image simple-glyph (2 nét) tránh gán nghĩa 'thứ hai' từ variant 乙. → Đề xuất: "Một nét ngang hơi xiên cắt qua nét móc gập như số 7 lật ngược gợi nhớ số bảy (七)." |
| **下** (`kanji-4E0B`) | 一(1n) | 卜(V,2n) | — | **Phục hồi vào Batch 4** (`shape-image`) | Chuyển sang shape-image simple-glyph (3 nét) đáp ứng nhận xét pilot về variant 卜. → Đề xuất: "Dưới vạch ngang trên cùng có nét sổ cùng nét chấm chĩa xuống gợi nhớ phía dưới (下)." |
| **前** (`kanji-524D`) | — | 八(V,2n), 月(V,4n), 刂(V,2n) | o1(3n), o3(6n) | **Phục hồi vào Batch 4** (`component-association`) | Neo 2 thành phần lồng 月 + 刂 (đều đánh dấu variant=true rõ ràng để owner review) + mô tả 3 nét đầu. → Đề xuất: "Dưới hai nét chấm trên vạch ngang, con dao (刂) mở lối dưới vầng trăng (月) tiến về phía trước (前)." |
| **毎** (`kanji-6BCE`) | 𠂉(2n), 丿(lồng,1n) | 毋(P,4n) | — | **Giữ `needs-evidence`** | Trong KanjiVG gồm 𠂉 (o1, 2 nét — rỗng meaningVi trong kanji.json) và 毋 (o3, 4 nét — mang cờ partial=true và thiếu nghĩa Việt phù hợp); không thể dựng anchor hợp lệ mà không suy diễn. |
| **先** (`kanji-5148`) | 儿(2n), 丿(lồng,1n) | — | o1(4n) | **Giữ `needs-evidence`** | 4 nét phía trên là fragment không gán nodeId trong KanjiVG (chữ 土 của Kai không tồn tại trong KanjiVG của 先); chỉ có 儿 (2 nét chân) ở dưới nên nếu tách chỉ dựa vào 儿 dễ lẫn với 元/兄. |
| **北** (`kanji-5317`) | 匕(2n) | — | o1(3n) | **Giữ `needs-evidence`** | 3 nét bên trái là fragment không có nodeId (tránh bịa là 丬 như Kai), còn bên phải 匕 có nghĩa từ điển nguồn là 'thìa, muỗng' không khớp nghĩa hướng Bắc hay câu quay lưng cổ. |
| **無** (`kanji-7121`) | 丿(lồng,1n), 一(lồng,1n) | 灬(V,4n) | o1(8n) | **Giữ `needs-evidence`** | 8/12 nét phần trên là fragment lớn không có thành phần cấp 1 ngoài các nét đơn 丿/一 lồng bên trong, và nhóm 灬 bên dưới mang cờ variant; không thể mô tả gọn mà không rơi vào đoán mò. |
| **電** (`kanji-96FB`) | 日(lồng,4n) | 雨(V,8n) | o2(5n) | **Giữ `needs-evidence`** | Pilot Phase 10.5A/B đã ghi rõ needs-evidence: dù có 雨 (variant, 8 nét) và 日 (lồng bên trong), 5 nét uốn cong phía dưới là fragment không có nghĩa tia chớp hay từ điển xác nhận. |
