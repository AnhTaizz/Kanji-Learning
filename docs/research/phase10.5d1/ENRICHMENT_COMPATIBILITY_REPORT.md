# Báo cáo khả năng tích hợp Batch Enrichment vào Catalog (Phase 10.5D.1)

## 1. Giới hạn của engine pilot 10.5B trước khi điều chỉnh
Ở `origin/main` (`6be4d97`), [mnemonic_catalog.py](../../scripts/mnemonic_catalog.py) và [mnemonic-legacy-lock.json](../../data/mnemonic-legacy-lock.json) khóa hai ràng buộc dành riêng cho giai đoạn pilot 10.5A/B:
1. **Giới hạn 30 chữ trong `pilotNodeIds`:** Mọi `item` trong `mnemonic-engine-curated.json` phải thuộc `pilotNodeIds`, và tổng số phần tử của `pilotNodeIds` bị chặn ở ngưỡng `<= 30` để bảo toàn phép đo phân tầng ngẫu nhiên ban đầu (`29` chữ gồm `5` N5 + `5` N4 hạt nhân).
2. **Khóa hash `sourceRegistrySha256`:** `mnemonic-legacy-lock.json` khóa SHA-256 của `pack['sources']`, nên không thể thêm trực tiếp các trích đoạn nguồn N5 mới (`legacy-curated` hoặc các mục mới của `licensed-kai` ngoài `体`) vào `pack['sources']` mà không làm trôi khóa bảo toàn ban đầu.

## 2. Thiết kế tách Enrichment Manifest tối thiểu
Thay đổi tối thiểu nằm gọn trong [mnemonic_catalog.py](../../scripts/mnemonic_catalog.py) (`register_source_map` và tham số tùy chọn `enrichment=None` trong `build_catalog` + cờ CLI read-only `--enrichment <path> --check`), tách hoàn toàn khỏi pilot lịch sử:

- **Khi `enrichment=None` (luồng production hiện tại):** Hành vi và 4 tệp đầu ra sinh từ [data/mnemonic-engine-curated.json](../../data/mnemonic-engine-curated.json) (`mnemonic-{catalog,published,review-queue,pilot}.json`) giữ nguyên **từng byte** so với `origin/main`.
- **Khi truyền enrichment manifest riêng** (ví dụ [n5-batch1-enrichment-manifest.json](n5-batch1-enrichment-manifest.json)):
  - Ràng buộc schema đóng (`exact(...)`): `schemaVersion`, `manifestVersion`, `releaseCatalogVersion`, `baselineCommit`, `legacySha256`, `sourceRegistrySha256`, `scopeLevels`, `batchNodeIds`, `sources`, `items`, `preferences`, `relationshipAssertions`.
  - **Phạm vi đóng (`N5`/`N4`):** `scopeLevels` bắt buộc là tập con không rỗng của `{"N5", "N4"}`; mọi `item`, `relationship`, `preference` ngoài `batchNodeIds` bị từ chối.
  - **Cơ chế nguồn riêng có version, attribution & checksum:** `register_source_map` kiểm định `license in {'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC-BY-SA-3.0'}`, 64-hex SHA-256 của `files`, `attribution`, `exactTexts`, và cấm ghi đè/trùng tên với `bundle['sources']`, `legacy-curated`, `legacy:*` hay `pack['sources']` (do đó Batch 1 dùng `project-legacy-n5-batch1` và `licensed-kai-n5-batch1` với checksum khóa nguyên trạng).
  - **Không nới lỏng bất kỳ gate nào:** Tất cả candidate trong enrichment vẫn qua đầy đủ `validate_item`, `validate_relationship`, `primary_eligible` (bắt buộc concept tiếng Việt hợp lệ + target anchor + full occurrence hợp lệ hoặc simple-glyph `<= 6` nét + `coverage == 'sufficient'`), `review.authority == 'owner'` & `shapeReview.authority == 'owner'` khi xuất bản, bảo vệ chống ghi đè `pack['preferences']` đang hoạt động nếu thiếu `supersedes`, và append-only `publication-history` + hash-chain `publication-seal`.
  - **Bảo toàn pilot lịch sử:** `result['pilot']` luôn phản ánh đúng 29 chữ pilot và 10 mẫu ngẫu nhiên cố định ban đầu, tách biệt với `result['enrichment']`.

## 3. Kết quả kiểm chứng trên đủ 20 candidate Batch 1

1. **Kiểm định qua pipeline catalog chính thức (`--check --enrichment`):**
   - `python scripts/mnemonic_catalog.py --check --enrichment docs/research/phase10.5d1/n5-batch1-enrichment-manifest.json` đạt `PASS`: cả **20 candidate Batch 1** (`4` tái sử dụng nguyên văn pilot trong `pack['items']` + `16` bản mới/cập nhật trong manifest) và **6 revision v1 cũ** (`日`, `月`, `男`, `国`, `分`, `間`) đều nằm hợp lệ trong `catalog['items']`, đạt `primary_eligible(..., publishing=False)`, trong khi `published['items']` thực tế **giữ nguyên đúng 6 primary đã duyệt** (`休・聞・読・明・問・本`).
2. **Kiểm thử tích hợp bằng Isolated Synthetic Publication Fixture (`tests/phase10-5d1-n5-audit.py`):**
   - Thử nghiệm giả lập **hoàn toàn trong bộ nhớ** (không sửa file đĩa) gắn `revision: 2` owner-approved giả lập cho đủ 20 chữ Batch 1 và `preferences` hợp nhất cùng 6 primary thật (`6 + 20 = 26` primary):
     - `pub.verify_append_only` xác nhận bản ghi release thật `10.5b-approved-1` được giữ làm tiền tố nguyên vẹn ở chỉ số `0`, và release synthetic thứ 2 ghi đủ 20 ID mới cùng `sourceSnapshots`.
     - `published['items']` xuất chính xác **26 primary** (`6` thật + `20` Batch 1), không rò rỉ 6 revision v1 bị thay thế hay bất kỳ candidate chưa duyệt nào.
     - `result['pilot']['pilotKanji'] == 29` không dịch chuyển.
   - Các negative tests xác nhận hệ thống reject ngay khi thiếu owner approval, sai SHA-256 `sourceRegistrySha256`, license chưa duyệt (`UNKNOWN`), lấn sang N2 (`森`), hoặc đổi preference không qua release mới.
3. **Kết luận sẵn sàng:** Khi owner phê duyệt chính thức một phần hoặc toàn bộ Batch 1 ở pha duyệt nội dung tiếp theo, hệ thống có thể nâng các mục được duyệt lên `approved`/`accepted` và tạo release mới nối tiếp append-only ledger mà **không cần sửa cấu trúc engine hay nới lỏng ranh giới an toàn**.
