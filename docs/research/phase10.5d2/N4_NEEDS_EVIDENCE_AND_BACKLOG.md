# Khoảng trống chứng cứ N4 (`needs-evidence`) & Backlog N5 — Phase 10.5D.2

- **Tổng N4 giữ tại `needs-evidence`:** `5/169` chữ (không ép viết candidate khi thiếu cấu trúc KanjiVG đầy đủ).
- **Backlog N5 (`無`):** Giữ nguyên trạng thái `needs-evidence`, không làm chậm tiến độ N4.

## 5 chữ N4 giữ trạng thái `needs-evidence`

| Chữ | Node ID | Số nét | Phân tích khoảng trống cấu trúc / nguồn | Ghi chú biểu âm nguồn |
| :---: | --- | ---: | --- | --- |
| 鳥 | `kanji-9CE5` | 11 | 7 nét phần thân chim phía trên không có node thành phần trong KanjiVG (chỉ có 灬 4 nét var=True có nghĩa Lửa ở dưới); tổng 11 nét (>6) nên không đạt simple-glyph và cũng không đạt no-useful-decomposition. | — |
| 飲 | `kanji-98F2` | 12 | Bộ 飠 (8/12 nét = 67%) bị KanjiVG đánh dấu partial=true, chỉ còn 欠 (4 nét) là full occurrence; không đủ chứng cứ thành phần để tái tạo trọn chữ. | — |
| 飯 | `kanji-98EF` | 12 | Bộ 飠 (8/12 nét = 67%) bị KanjiVG đánh dấu partial=true tương tự 飲; dù có nguồn biểu âm 反 (ハン) từ kanji-db-data & kanjium, vẫn giữ ở needs-evidence cho đến khi có occurrence 飠 đầy đủ. | kanji-db-data + kanjium ghi nhận 反 (ハン) với literal On overlap = [ハン]. |
| 痩 | `kanji-75E9` | 12 | Phần 叟 (7 nét) và 日 (4 nét) bên phải bị đánh dấu partial=true, chỉ tách rời 申 + 又 thiếu liên kết nghĩa rõ ràng trong 12 nét. | — |
| 験 | `kanji-9A13` | 18 | Phần 㑒 (8/18 nét) bên phải bị đánh dấu partial=true và chứa cụm 6 nét không nhãn trước khi tách vụn thành 人 + 一 + 口 + 人. | — |

## Backlog N5 (`無`)

- **無 (`kanji-7121`):** Giữ nguyên trong backlog N5: 8/12 nét phần trên không có nhãn thành phần KanjiVG (chỉ có 灬 var=True ở dưới), tương đồng với 鳥 ở N4; chưa bổ sung candidate do không đạt simple-glyph (<=6 nét) lẫn no-useful-decomposition.
