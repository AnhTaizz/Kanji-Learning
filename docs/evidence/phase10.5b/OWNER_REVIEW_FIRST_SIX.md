# Owner review đầu tiên — 休・聞・読・明・問・本

**Cả sáu đều chưa được owner duyệt và chưa publish.** Mẹo đề xuất dưới đây là nguyên văn candidate đã có ở 10.5A, không có câu mới. Cấu tạo là evidence hình thể, không phải khẳng định ngữ nghĩa/từ nguyên.

| Chữ | Cấu tạo / cue nguồn | Mẹo cũ (legacy thứ nhất) | Mẹo đề xuất (nguyên văn) | Lý do cần review |
| --- | --- | --- | --- | --- |
| 休 | 亻 + 木 | Một người 亻 dựa lưng vào thân cây 木 mát rượi: nghỉ ngơi thật thoải mái. | Người (亻) tựa vào cây (木) để nghỉ ngơi (休). | 亻 tựa 木 gắn hình và nghĩa nghỉ; owner cần xác nhận neo Người/Người dạng bộ và cách diễn đạt. Không phải từ nguyên. |
| 聞 | 門 + 耳 | Cái tai 耳 áp sát vào khe cánh cổng 門 để lắng nghe xem bên trong nói gì. | Áp tai (耳) vào cửa (門) để nghe (聞). | 門 bao 耳; câu áp tai vào cửa giúp nhớ vị trí. Hint On モン là source-claim riêng, không phải nghĩa của cấu tạo. |
| 読 | 言 + 売 | Lời nói 言 bên trái, chữ bán 売 bên phải: đọc to lời rao bán cho mọi người nghe. | Đọc (読) lời (言) rao bán (売) hàng. | 言 và 売 có occurrence nguồn; câu lời rao bán là liên tưởng. Không suy 売 giữ vai trò ngữ nghĩa hay lịch sử. |
| 明 | 日 + 月 | 日 và 月 đứng cạnh nhau: cả mặt trời lẫn mặt trăng cùng giúp soi sáng. | Mặt trời (日) và mặt trăng (月) cùng tỏa sáng (明). | 日 và 月 đều có nghĩa Việt nguồn; liên tưởng hai nguồn sáng ngắn, có đủ target anchor tỏa sáng (明). |
| 問 | 門 + 口 | 口 ở trong 門: có người đứng trong cổng cất tiếng hỏi. | Miệng (口) cất tiếng hỏi (問) ngay trong cổng (門). | 門 bao 口; câu hỏi từ miệng trong cổng liên kết đúng hình và có target hỏi (問). |
| 本 | 木 + nét đánh dấu gốc (cue nét, không suy cạnh 一) | Chữ cây 木 có thêm một vạch ngang đánh dấu ngay phần gốc rễ bên dưới. | Chữ cây (木) có thêm một vạch ngang đánh dấu ngay phần gốc rễ (本) bên dưới. | 木 và nét đánh dấu gốc; nét này là cue trực quan, không tạo whole-component 一. Cần review cách câu phân biệt 本 với 木/末/未. |

Để review: kiểm tra target anchor nghĩa Việt `(Kanji)`, component anchors + occurrence IDs, tính tự nhiên và khả năng dựng/nhận diện hình. Sau đó ghi quyết định thực của owner riêng cho chất lượng shape và approval; chưa thay `preferences` hoặc publication ledger trong checkpoint này.

CLI dossiers: `python scripts/mnemonic_catalog.py --review 休` (thay bằng một trong sáu chữ). Các bản cũ, nguyên văn nguồn, attribution và tất cả lựa chọn người học vẫn được giữ.
