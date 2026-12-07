# Phase 10.5D.3 — N3 Mnemonic Content Enrichment (Owner Content Review)

- **Baseline:** `origin/main` `98c5d954b99a562e82bf561045f6a8cfb6330b56` (`2.546` tracked files khớp `ab50eb8`), active catalog **`10.5d2-n4-batch5-approved`** (`249` primary: `83 N5 + 166 N4`, `7.149` legacy IDs, `9` enrichment manifests, `10` publication releases `#0..#9`).
- **Worktree & Nhánh:** `.work/phase105d3-n3`, nhánh `feat/phase-10.5d3-n3-mnemonic-enrichment` (**Draft PR** target `main` — **dừng tại Owner Content Review**).
- **Thay đổi bản đã xuất bản:** `0` (`249` primary, `data/*`, `Kanji_N5-N1_Workspace.html`, stable HTML và 13 script đóng băng giữ nguyên vẹn; `0` tự phê duyệt; `0` external LLM API calls).

## 1. Tổng hợp Audit 387 Kanji N3 & Kết quả biên tập

- **Hồ sơ audit đầy đủ 387 chữ:** [N3_AUDIT_387.md](research/phase10.5d3/N3_AUDIT_387.md) · [n3-audit-387.json](research/phase10.5d3/n3-audit-387.json).
- **Phân loại toàn bộ `387` chữ N3:**
  - `retain`: **0** (chưa có chữ N3 nào được xuất bản trước đó).
  - `format`: **0**.
  - `licensed-reuse`: **117** (tổ hợp tái sử dụng & biên tập từ `licensed-kai` CC BY 4.0, đối chiếu KANJIDIC2/KanjiVG).
  - `editorial-rework`: **235** (tổ hợp biên tập lại từ legacy project + anchor chuẩn).
  - `shape-image`: **22** (`19` chữ `simple-glyph` <=6 nét + `3` chữ `no-useful-decomposition` 0 thành phần có nghĩa: `身` 7s, `非` 8s, `面` 9s).
  - `needs-evidence`: **13** (`表・現・球・望・様・声・段・飛・馬・師・舞・僅・散` — giữ nguyên trạng thái trung thực do `kvg:partial="true"` hoặc cụm nét chính chưa có node thành phần trong KanjiVG).
- **Tái sử dụng nguồn trên `374` candidate mới:** `245` `derive-from-legacy` + `129` `derive-from-licensed-kai` (`352` `component-association` + `22` `shape-image`, `519` anchor `mnemonic-association`, `313/387` chữ N3 sử dụng ít nhất 1 thành phần N5–N4 đã duyệt).
- **Khoảng trống & Backlog ([N3_NEEDS_EVIDENCE_AND_BACKLOG.md](research/phase10.5d3/N3_NEEDS_EVIDENCE_AND_BACKLOG.md)):** ghi nhận chi tiết định vị KanjiVG cho `13` chữ N3 `needs-evidence` và bổ sung bằng chứng đối chiếu từ N3 cho `無・飲・飯・鳥` (`舞`, `馬・点・然・熱`, `次・欲・資・盗・吹`, `返`, `鳴`) mà không nới lỏng `primary_eligible`.

## 2. Thứ tự phụ thuộc, Họ biểu âm & Tách nhóm dễ nhầm

- **Thứ tự phụ thuộc (`Tầng 0: 319 · Tầng 1: 64 · Tầng 2: 4`):** [N3_DEPENDENCY_ORDER.md](research/phase10.5d3/N3_DEPENDENCY_ORDER.md) · [n3-dependency-order.json](research/phase10.5d3/n3-dependency-order.json). Toàn bộ `374` candidate tuân thủ DAG nghiêm ngặt giữa 8 batch (`batch(dep) < batch(char)`, `0` phụ thuộc vào `13` chữ `needs-evidence`). 4 chữ Tầng 2: `最 ← 取・耳`, `資 ← 欠・次`, `盗 ← 欠・次`, `謎 ← 米・迷` (đều ở Batch 8).
- **Họ biểu âm có nguồn (`kanji-db-data` & `kanjium` CC BY-SA 4.0):** [N3_PHONETIC_FAMILIES.md](research/phase10.5d3/N3_PHONETIC_FAMILIES.md) · [n3-phonetic-families.json](research/phase10.5d3/n3-phonetic-families.json). Từ `220` mục nguồn thô: giữ đúng **`132` claim hợp lệ trên `73` chữ N3** (`128` claim trên `70` chữ thuộc 8 batch candidate + `4` claim trên `3` chữ `needs-evidence` `球・望・様`), loại `88` mục không đủ điều kiện.
- **Tách riêng nhóm cấu tạo & cặp dễ nhầm:** [N3_STRUCTURAL_AND_CONFUSABLE_GROUPS.md](research/phase10.5d3/N3_STRUCTURAL_AND_CONFUSABLE_GROUPS.md) · [n3-structural-confusable-groups.json](research/phase10.5d3/n3-structural-confusable-groups.json) tách độc lập `9` nhóm dễ nhầm biên tập (`data/learning-curated.json`), `119` chữ / `205` cặp tương đồng hình dáng ngoài (`kanji-db-data/data/similar-kanji.tsv`), họ thành phần KanjiVG và họ biểu âm có nguồn.

## 3. Tám bảng Owner Review & Manifests Draft (`374` candidate · `releaseCatalogVersion: null`)

| Batch | Manifest (SHA-256) | Số candidate | Bảng duyệt cho Owner (SHA-256) |
| --- | --- | ---: | --- |
| Batch 1 | [n3-batch1-enrichment-manifest.json](research/phase10.5d3/n3-batch1-enrichment-manifest.json) (`c36ace27...`) | 47 | [OWNER_REVIEW_N3_BATCH1.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH1.md) (`1b798bc9...`) |
| Batch 2 | [n3-batch2-enrichment-manifest.json](research/phase10.5d3/n3-batch2-enrichment-manifest.json) (`908e8c37...`) | 48 | [OWNER_REVIEW_N3_BATCH2.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH2.md) (`d02ebd10...`) |
| Batch 3 | [n3-batch3-enrichment-manifest.json](research/phase10.5d3/n3-batch3-enrichment-manifest.json) (`abdf27a7...`) | 45 | [OWNER_REVIEW_N3_BATCH3.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH3.md) (`2ffcc559...`) |
| Batch 4 | [n3-batch4-enrichment-manifest.json](research/phase10.5d3/n3-batch4-enrichment-manifest.json) (`f3cde822...`) | 45 | [OWNER_REVIEW_N3_BATCH4.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH4.md) (`331fea78...`) |
| Batch 5 | [n3-batch5-enrichment-manifest.json](research/phase10.5d3/n3-batch5-enrichment-manifest.json) (`b7c5c1a2...`) | 47 | [OWNER_REVIEW_N3_BATCH5.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH5.md) (`8ec68af7...`) |
| Batch 6 | [n3-batch6-enrichment-manifest.json](research/phase10.5d3/n3-batch6-enrichment-manifest.json) (`bf6ff59a...`) | 46 | [OWNER_REVIEW_N3_BATCH6.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH6.md) (`046dd28f...`) |
| Batch 7 | [n3-batch7-enrichment-manifest.json](research/phase10.5d3/n3-batch7-enrichment-manifest.json) (`81722b57...`) | 48 | [OWNER_REVIEW_N3_BATCH7.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH7.md) (`f913ac23...`) |
| Batch 8 | [n3-batch8-enrichment-manifest.json](research/phase10.5d3/n3-batch8-enrichment-manifest.json) (`14b1f719...`) | 48 | [OWNER_REVIEW_N3_BATCH8.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH8.md) (`004240cc...`) |

- Tài liệu & công cụ bổ trợ: [WORKLOAD_AND_SOURCES_N3.md](research/phase10.5d3/WORKLOAD_AND_SOURCES_N3.md) · [n3-enrichment-summary.json](research/phase10.5d3/n3-enrichment-summary.json) · [n3-source-extracts.json](research/phase10.5d3/n3-source-extracts.json) · [mnemonic_n3_enrichment.py](../scripts/mnemonic_n3_enrichment.py) · [validation-gates.json](evidence/phase10.5d3/validation-gates.json).

## 4. Trạng thái kiểm định (PASS / FAIL / NOT RUN)

| Hạng mục | Trạng thái | Chi tiết xác nhận |
| --- | :---: | --- |
| `python tests/phase10-5d3-n3-enrichment.py` | **PASS** | `7/7 OK`: phân hoạch 387 chữ, DAG liên batch, 132 biểu âm + tách nhóm dễ nhầm, 374 schema (`0` auto-approval), CLI 9+8 manifests → `249` primary, synthetic sequential N3 `B1→B8` (`249 → 623`, bảo toàn Releases `#0..#9` & `7.149` legacy IDs), 7 negative fail-closed gates, determinism & bảo toàn HTML |
| `python scripts/mnemonic_n3_enrichment.py --check` | **PASS** | Xác nhận `27/27` tệp xác định, `0` sai lệch |
| `python scripts/mnemonic_catalog.py --check` (mặc định & 9+8 manifests) | **PASS** | Release `#9` giữ nguyên `249` primary (`83 N5 + 166 N4`), stacked 9+8 đạt `617` enrichmentNodes / `905` items |
| CLI & Python hồi quy N5/N4 (`mnemonic_n5_audit.py --check`, `mnemonic_n5_batches24.py --check`, `mnemonic_n4_enrichment.py --check`, `mnemonic-catalog.py` `26/26`, `dictionary-integration.py` `6/6`, `phase10-5d1-n5-audit.py` `10/10`, `phase10-5d1-n5-batches24.py` `7/7`, `phase10-5d2-n4-enrichment.py` `7/7`) | **PASS** | Toàn bộ CLI & Python suites PASS trước khi chỉnh 2 hàm render markdown ở bước cuối, trong đó `tests/phase10-5d3-n3-enrichment.py`, `mnemonic_n3_enrichment.py --check` và `mnemonic_catalog.py --check` đã chạy lại sau lần sửa cuối |
| 7 bộ Node & Playwright trình duyệt (`mnemonic-engine.cjs`, `mnemonic-browser.cjs`, `mnemonic-approved-pack-browser.cjs`, `phase10-5c-mnemonic-ui-browser.cjs` `16/16`, `phase10-5d1-batch1-browser.cjs`, `phase10-5d1-batches24-browser.cjs`, `phase10-5d2-n4-batches15-browser.cjs`) | **PASS** | Tất cả 7 bộ PASS sau lần sửa cuối (redirect `KANJI_EVIDENCE` ra ngoài cây theo dõi), bảo toàn nguyên trạng FSRS, export/import, desktop/mobile |
| `python tests/rebuild.py` & toàn vẹn HTML | **PASS** | `PASS` sau lần sửa cuối; [Kanji_N5-N1_Workspace.html](../Kanji_N5-N1_Workspace.html) giữ nguyên `SHA-256: e90be599f5e99ad41d4e3c22b41c8168b0bd4f291e21b5775f72d7e20fd8b52a`, stable HTML `086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6` |
| Owner Content & Shape Approval + Xuất bản N3 vào `data/` / HTML | **NOT RUN** | Đã dừng đúng quy trình tại **Owner Content Review** (`releaseCatalogVersion: null`) |
| Thẩm định ngôn ngữ độc lập bởi con người & Nghiên cứu ghi nhớ dài hạn | **NOT RUN** | Ngoài phạm vi Phase 10.5D.3 |
| Mở rộng N2–N1, merge PR, deploy hoặc gắn tag | **NOT RUN** | Ngoài phạm vi Phase 10.5D.3 |
