# Nguồn dữ liệu và điều kiện sử dụng

Cập nhật hardening: các snapshot gốc đã được commit trong `data/upstream/sources.zip`, hash từng file/archive ở manifest. Build mặc định không dùng endpoint hằng ngày và không cần `.work`; phần mô tả giới hạn tải lại snapshot bên dưới là kết quả audit Phase 1 ban đầu. N5 có lớp tự rà soát `data/n5-review.json`, không thẩm định độc lập; tham khảo giáo trình/lộ trình và giới hạn truy cập ghi tại [PHASE_1_HARDENING](PHASE_1_HARDENING.md).

Đối chiếu ngày 2026-11-30. Chỉ các nguồn trong mục “Đã đóng gói” được đưa vào HTML. Coverage là số đo trên snapshot thực tế, không suy từ tuyên bố của nguồn. Bản ghi chuẩn tách dữ liệu tiếng Nhật, âm Hán Việt, bản dịch do dự án biên soạn và tham khảo HSK.

## Đã đóng gói

| Nguồn / phiên bản | Dữ liệu và thay đổi | Giấy phép / attribution |
| --- | --- | --- |
| [OpenJLPT](https://github.com/evanclan/OpenJLPT/tree/0d1d3410bec90bd4098a7c72de820543cb4f707c), commit `0d1d3410bec90bd4098a7c72de820543cb4f707c` | JSON N5–N1: 84/169/387/398/1.345 chữ. Giữ cấp, nghĩa Anh, tần suất, glyph bộ thủ, từ ghép, bản gốc. Mỗi ký tự một bản ghi | CC BY-SA 4.0; OpenJLPT contributors; nguồn cấp Jonathan Waller; JMdict/KANJIDIC2 của EDRDG. [NOTICE gốc](licenses/OpenJLPT-NOTICE.md), [giấy phép](licenses/CC-BY-SA-4.0.txt) |
| [KANJIDIC2 chính thức](https://www.edrdg.org/kanjidic/kanjidic2.xml.gz), file version 4, database `2026-334`, ngày `2026-11-30` | XML gzip; đọc `vietnam`, `ja_on`, `ja_kun`, `nanori`, nét đầu tiên, bộ `classical`. NFC cho Hán Việt; chuyển hệ kana Kun ngoại lệ và ghi lại bản gốc; giữ dấu okurigana. Không dùng trường JLPT cũ 1–4 làm N5–N1 | © James William BREEN và Electronic Dictionary Research and Development Group (EDRDG), CC BY-SA 4.0 theo [điều kiện EDRDG](https://www.edrdg.org/edrdg/licence.html). [Bản điều kiện kèm theo](licenses/EDRDG-licence.html), [tài liệu nguồn](https://www.edrdg.org/wiki/KANJIDIC_Project.html) |
| [hanzi-sino-vietnamese](https://github.com/binhbuithithanh/hanzi-sino-vietnamese/tree/49e5d28ce44ae737bcfc8c1de8f1b26cfdf6dbbd), commit `49e5d28ce44ae737bcfc8c1de8f1b26cfdf6dbbd` | JSON ký tự và bộ. Giữ dữ liệu trùng đúng ký tự tại `legacyReference.hsk` và `referenceRadicals`, không dùng nghĩa/cấu tạo HSK trong trường chuẩn tiếng Nhật | binhbuithithanh/hanzi-sino-vietnamese contributors, CC BY 4.0; [giấy phép](licenses/HSK-CC-BY-4.0.txt). Không tạo quan hệ giản/phồn/Nhật từ trường traditional |
| `data/n5-vi.tsv`, `phase-1-v1` | 84 tóm tắt và bản dịch Việt từ nghĩa tiếng Nhật trong OpenJLPT/KANJIDIC2, lựa chọn âm Hán Việt có mặt trong nguồn. Đây là biên soạn của Kanji-Learning, **chờ thẩm định độc lập** | Bản dịch phái sinh CC BY-SA 4.0, ghi công Kanji-Learning và các nguồn trên; không sao chép từ từ điển Việt có quyền tái phân phối chưa xác minh |

SHA-256 của XML KANJIDIC2 sau giải nén: `243f3f47b72a33062cf86c176e718907ea0a85b85bc1245f0e22f3ef17956fce`. Hash từng JSON nguồn nằm trong `data/coverage.json`. Script build từ chối XML khác hash; endpoint hằng ngày không phải kho lưu snapshot lịch sử. Canonical JSON đã commit đủ để đóng gói lại HTML bằng `package_html.py` mà không tải nguồn.

Dữ liệu chuẩn được phân phối theo CC BY-SA 4.0, phần tham khảo HSK giữ CC BY 4.0. HTML có link ghi công và giấy phép; bản ghi có nguồn theo trường và chỉ rõ thay đổi. Không có bảo trợ của tác giả nguồn. Giữ NOTICE và các điều kiện khi tái phân phối. Snapshot nguồn không đồng nghĩa mọi lựa chọn âm hoặc nghĩa đã được chuyên gia Việt thẩm định.

## Đánh giá các nguồn

Các nhận xét “phù hợp” dưới đây là quyết định kỹ thuật của dự án dựa trên tài liệu chính thức và mẫu thực tế, không phải bảo đảm không có lỗi.

| Nguồn | Accuracy / coverage | Format, tương thích Nhật và hữu ích cho người Việt | Giấy phép, offline và quyết định |
| --- | --- | --- | --- |
| OpenJLPT | Danh sách cộng đồng, không phải JLPT chính thức; thực đo 2.383 chữ | JSON thuận tiện; có dữ liệu Nhật nhưng không có nghĩa Việt | CC BY-SA 4.0; đóng gói offline được, đã dùng |
| KANJIDIC2 | Nguồn chuyên về Kanji; khớp 2.383 ký tự, 2.381 có âm `vietnam` | XML; cách đọc Nhật và biến thể Nhật tốt; có âm Việt nhưng không phải bộ nghĩa Nhật–Việt hoàn chỉnh | CC BY-SA 4.0 và ghi công EDRDG; đã dùng, giữ giới hạn về âm hiếm |
| [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) | Từ điển từ vựng tiếng Nhật, hữu ích hơn dữ liệu HSK cho từ ghép | XML; cần giữ cặp cách viết/cách đọc/nghĩa theo sense; chưa xác nhận tập nghĩa Việt tái phân phối phù hợp | Thành phần Nhật–Anh theo EDRDG CC BY-SA 4.0; các bản dịch ngôn ngữ khác có thể có quyền riêng. Đã dùng gián tiếp qua danh sách từ OpenJLPT; chưa nhập trực tiếp cho Phase 7 |
| [KanjiVG](https://kanjivg.tagaini.net/) | Hình nét và thành phần theo chữ Nhật; không tự suy thành phân tích từ nguyên | SVG có nhóm thành phần; tốt cho hình dạng, vị trí, lặp lại và biến thể | CC BY-SA 3.0, © Ulrich Apel. Có thể đóng gói phần cần thiết sau khi kiểm tra nguồn và xử lý attribution/ShareAlike; chưa nhập ở Phase 1 |
| [Unicode Unihan / UAX #38](https://www.unicode.org/reports/tr38/) | Phủ CJK rộng; không phải mọi trường đều có nghĩa tiếng Nhật; `kVietnamese` không thay nghĩa Việt | Text trong ZIP; phải giữ glyph/version và ngữ cảnh từng property, không chuyển tương đương chữ một cách mù quáng | [Unicode License V3](https://www.unicode.org/license.txt), giữ notice. Phù hợp tra cứu âm/biến thể có nguồn, có thể offline; chưa nhập vì KANJIDIC2 đã đáp ứng N5 |
| [CJKVI IDS](https://github.com/cjkvi/cjkvi-ids) | Phân rã hình dạng CJK, có phân biệt một số glyph khu vực; không mặc định là từ nguyên | Text IDS, có ký tự ngoài JLPT/PUA; cần parser và kiểm tra glyph Nhật | README nêu nguồn CHISE và GPLv2 cho các phần; cần xem từng file và cách kết hợp giấy phép. Chưa nhập vào bundle CC, không kết luận “không được dùng” |
| [Từ điển Hán Nôm Thi Viện](https://hvdic.thivien.net/) | Tổng hợp nhiều tác giả Hán Việt, hữu ích đối chiếu âm; không phải từ điển nghĩa tiếng Nhật | Web, đa nguồn; tra cứu được nhưng cần phân biệt mục/tác giả | Chưa xác minh quyền tái phân phối dữ liệu tổng hợp; không scrape/copy/đóng gói. Chỉ đề xuất làm nguồn đối chiếu thủ công có trích dẫn |
| HSK Hán Việt | 659 chữ Hán theo mô tả nguồn, 443 khớp chính xác trong danh sách hiện tại | JSON có mnemonic/meaning tiếng Trung bằng tiếng Việt; không bao phủ nhiều dạng Nhật | CC BY 4.0, dễ dùng offline; chỉ giữ tham khảo, không ép map 気/氣/气 hoặc 読/讀/读 |

Chưa tìm được trong phạm vi này một bộ nghĩa Nhật–Việt đầy đủ có provenance và giấy phép tái phân phối đủ rõ để nhập tự động. Không lấy nghĩa từ website miễn phí rồi suy ra quyền đóng gói. Vì vậy N4–N1 báo thiếu nghĩa Việt và N5 dùng bản dịch có trạng thái chờ duyệt. Các quan hệ cấu tạo/biểu âm/biểu nghĩa và biến thể còn rỗng có chủ ý.
