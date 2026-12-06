# Phase 10.5D.2 — Complete N4 Mnemonic Content Enrichment (Draft Review)

- **Baseline:** `origin/main` `c0f34cd078fc29781144b0ab19d0b3a2f7d96e9c` (`2.500` tracked files khớp `2d8032f`), active catalog **`10.5d1-n5-batch4-approved`** (`85` primary: `83 N5 + 2 N4`, `7.149` legacy IDs, `4` enrichment manifests, `5` publication releases).
- **Worktree & Nhánh:** `.work/phase105d2-n4`, nhánh `feat/phase-10.5d2-n4-mnemonic-enrichment` (Draft PR target `main` — **dừng tại Owner Content Review**).
- **Thay đổi bản đã xuất bản:** `0` (`85` primary, `data/*`, `Kanji_N5-N1_Workspace.html` và 13 script đóng băng giữ nguyên vẹn; `0` tự phê duyệt; `0` external LLM API calls).

## 1. Tổng hợp Audit 169 Kanji N4 & Phân hoạch

- **Hồ sơ audit đầy đủ 169 chữ:** [N4_AUDIT_169.md](research/phase10.5d2/N4_AUDIT_169.md) · [n4-audit-169.json](research/phase10.5d2/n4-audit-169.json).
- **Phân loại toàn bộ `169` chữ N4:**
  - `retain`: **2** (`問`, `明` — đã xuất bản ở `10.5b-approved-1`, giữ nguyên).
  - `licensed-reuse`: **74** (tổ hợp tái sử dụng & biên tập từ `licensed-kai` CC BY 4.0, đối chiếu KANJIDIC2/KanjiVG).
  - `editorial-rework`: **71** (tổ hợp biên tập lại từ legacy project + anchor chuẩn).
  - `shape-image`: **17** (`11` chữ đơn 0 thành phần full + `6` chữ <=6 nét `simple-glyph`: `立`, `方`, `止`, `主`, `世`, `考`).
  - `needs-evidence`: **5** (`飲`, `飯`, `鳥`, `痩`, `験` — giữ lại do khoảng trống `partial: true` lớn hoặc thiếu node thành phần trong KanjiVG).
  - `format`: **0**.
- **Tái sử dụng nguồn trên `162` candidate mới:** `87` `derive-from-licensed-kai` + `75` `derive-from-legacy` (`17` `shape-image` + `145` `component-association`).
- **Backlog N5 (`無`):** Giữ nguyên `無` (`kanji-7121`) trong backlog `needs-evidence` của N5; không làm chậm N4.

## 2. Thứ tự phụ thuộc, Liên kết N5-83 & Họ biểu âm có nguồn

- **Thứ tự phụ thuộc (`Tầng 0: 100 · Tầng 1: 63 · Tầng 2: 6`):** [N4_DEPENDENCY_ORDER.md](research/phase10.5d2/N4_DEPENDENCY_ORDER.md) · [n4-dependency-order.json](research/phase10.5d2/n4-dependency-order.json) — acylic topological sort, không suy diễn người học đã thuộc N5.
- **Tận dụng N5-83:** `106/169` chữ N4 dùng ít nhất 1 thành phần N5 đã xuất bản (các anchor vẫn tự giải thích nghĩa/hình trực tiếp).
- **Họ biểu âm có nguồn (`kanji-db-data` & `kanjium` CC BY-SA 4.0):** [N4_PHONETIC_FAMILIES.md](research/phase10.5d2/N4_PHONETIC_FAMILIES.md) · [n4-phonetic-families.json](research/phase10.5d2/n4-phonetic-families.json)
  - Từ `54` mục nguồn thô: lọc đúng **`34` claim hợp lệ trên `21` chữ N4** (`31` claim trên `19` candidate Batch 2 + `問` đã xuất bản + `飯` ở `needs-evidence`) và loại `20` mục thiếu On overlap KANJIDIC2 hoặc thiếu 1 full occurrence đơn.
  - Phân tách rõ 5 quan hệ: `physical-component`, `mnemonic-association` (`92` anchor), `semantic-relationship`, `phonetic-relationship`, `historical-etymology`.

## 3. Năm bảng Owner Review & Manifests (`162` candidate N4)

| Batch | Manifest (SHA-256) | Số chữ | Bảng duyệt cho Owner |
| --- | --- | ---: | --- |
| Batch 1 | [n4-batch1-enrichment-manifest.json](research/phase10.5d2/n4-batch1-enrichment-manifest.json) (`1694ca4c...`) | 33 | [OWNER_REVIEW_N4_BATCH1.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH1.md) (`a25166ba...`) |
| Batch 2 | [n4-batch2-enrichment-manifest.json](research/phase10.5d2/n4-batch2-enrichment-manifest.json) (`a36cf6ff...`) | 33 | [OWNER_REVIEW_N4_BATCH2.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH2.md) (`3a06ebac...`) |
| Batch 3 | [n4-batch3-enrichment-manifest.json](research/phase10.5d2/n4-batch3-enrichment-manifest.json) (`28c7206c...`) | 33 | [OWNER_REVIEW_N4_BATCH3.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH3.md) (`57274d04...`) |
| Batch 4 | [n4-batch4-enrichment-manifest.json](research/phase10.5d2/n4-batch4-enrichment-manifest.json) (`eece9699...`) | 33 | [OWNER_REVIEW_N4_BATCH4.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH4.md) (`223a3a40...`) |
| Batch 5 | [n4-batch5-enrichment-manifest.json](research/phase10.5d2/n4-batch5-enrichment-manifest.json) (`3a0e83de...`) | 30 | [OWNER_REVIEW_N4_BATCH5.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH5.md) (`cadaa2b1...`) |

- Báo cáo bổ sung: [N4_NEEDS_EVIDENCE_AND_BACKLOG.md](research/phase10.5d2/N4_NEEDS_EVIDENCE_AND_BACKLOG.md) · [WORKLOAD_AND_SOURCES_N4.md](research/phase10.5d2/WORKLOAD_AND_SOURCES_N4.md) · [n4-enrichment-summary.json](research/phase10.5d2/n4-enrichment-summary.json) · [n4-source-extracts.json](research/phase10.5d2/n4-source-extracts.json) · [mnemonic_n4_enrichment.py](../scripts/mnemonic_n4_enrichment.py).

## 4. Kiểm định & Bảo toàn ([validation-gates.json](evidence/phase10.5d2/validation-gates.json))

- `python tests/phase10-5d2-n4-enrichment.py`: **7/7 PASS** (phân hoạch rời 169 chữ, thứ tự phụ thuộc không chu trình, họ biểu âm, 162 candidate hợp lệ, kiểm định CLI đa manifest 4 N5 + 5 N4, **synthetic sequential publication B1→B5 `85 → 118 → 151 → 184 → 217 → 247` bảo toàn Releases #0..#4 và 7.149 legacy IDs**, negative gates fail-closed, determinism).
- `python scripts/mnemonic_n4_enrichment.py --check`: **PASS** (`19/19` file xác định).
- `python scripts/mnemonic_catalog.py --check` (mặc định & kèm đủ `--enrichment` 4 N5 + 5 N4): **PASS** (`enrichmentNodes: 241`, `publishedPrimary: 85` = `83 N5 + 2 N4`).
- `scripts/mnemonic_n5_audit.py --check`, `scripts/mnemonic_n5_batches24.py --check`, `tests/mnemonic-catalog.py` (`26/26`), `tests/dictionary-integration.py` (`6/6`), `tests/phase10-5d1-n5-audit.py` (`10/10`), `tests/phase10-5d1-n5-batches24.py` (`7/7`), `tests/mnemonic-engine.cjs`, `tests/mnemonic-browser.cjs`, `tests/mnemonic-approved-pack-browser.cjs` (`16/16`), `tests/phase10-5c-mnemonic-ui-browser.cjs` (`16/16`), `tests/phase10-5d1-batch1-browser.cjs` (`8/8`), `tests/phase10-5d1-batches24-browser.cjs` (`10/10`) và `tests/rebuild.py`: đều **PASS**.
- `Kanji_N5-N1_Workspace.html` (`27.210.742` bytes, `SHA-256: 3548202a0d59e44e0ef3882ee34123d7fa608cfd303471fa79303b3a23dbc325`) và stable HTML (`086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6`) nguyên vẹn.
- **NOT RUN:** Phê duyệt của Owner & xuất bản thật N4 Batches 1–5, mở rộng N3–N1, xử lý 5 chữ `needs-evidence` & backlog `無`, thẩm định ngôn ngữ độc lập, đánh giá người học dài hạn, merge/deploy, hoặc gọi external LLM API (`0` calls).
