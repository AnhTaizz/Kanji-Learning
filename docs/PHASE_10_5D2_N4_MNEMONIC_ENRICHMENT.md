# Phase 10.5D.2 — Complete N4 Mnemonic Content Enrichment (Final Editorial Review)

- **Baseline:** `origin/main` `c0f34cd078fc29781144b0ab19d0b3a2f7d96e9c` (`2.500` tracked files khớp `2d8032f`), active catalog **`10.5d1-n5-batch4-approved`** (`85` primary: `83 N5 + 2 N4`, `7.149` legacy IDs, `4` enrichment manifests, `5` publication releases).
- **Worktree & Nhánh:** `.work/phase105d2-n4`, nhánh `feat/phase-10.5d2-n4-mnemonic-enrichment` (**Draft PR #26** target `main` — giữ nguyên trạng thái Draft, **dừng tại Owner Content Review**).
- **Thay đổi bản đã xuất bản:** `0` (`85` primary, `data/*`, `Kanji_N5-N1_Workspace.html` và 13 script đóng băng giữ nguyên vẹn; `0` tự phê duyệt; `0` external LLM API calls).

## 1. Tổng hợp Audit 169 Kanji N4 & Kết quả Final Editorial Review

- **Hồ sơ audit đầy đủ 169 chữ:** [N4_AUDIT_169.md](research/phase10.5d2/N4_AUDIT_169.md) · [n4-audit-169.json](research/phase10.5d2/n4-audit-169.json).
- **Phân loại toàn bộ `169` chữ N4 sau rà soát cuối kỳ:**
  - `retain`: **2** (`問`, `明` — đã xuất bản ở `10.5b-approved-1`, giữ nguyên).
  - `licensed-reuse`: **74** (tổ hợp tái sử dụng & biên tập từ `licensed-kai` CC BY 4.0, đối chiếu KANJIDIC2/KanjiVG).
  - `editorial-rework`: **73** (tổ hợp biên tập lại từ legacy project + anchor chuẩn, tăng +2 nhờ giải quyết `痩` và `験`).
  - `shape-image`: **17** (`11` chữ đơn 0 thành phần full + `6` chữ <=6 nét `simple-glyph`: `立`, `方`, `止`, `主`, `世`, `考`).
  - `needs-evidence`: **3** (`飲`, `飯`, `鳥` — giữ lại do khoảng trống `kvg:partial="true"` trên 8/12 nét `飠` hoặc 7/11 nét thân chim không có node thành phần trong KanjiVG).
  - `format`: **0**.
- **Biên tập Final Review & Bảo toàn bản cũ ([N4_BEFORE_AFTER_EDITS.md](research/phase10.5d2/N4_BEFORE_AFTER_EDITS.md)):**
  - Tổng **`164`** candidate active trong 5 batch: **`129` giữ nguyên từ v1** (`retained-v1`) + **`33` câu đã chỉnh sửa** (`edited-review`: toàn bộ 15 chữ ưu tiên `夕・少・切・不・朝・紙・者・銀・青・思・死・着・族・堂・旅` cùng 18 chữ `立・手・世・以・服・売・楽・開・業・魚・品・新・別・悪・強・漢・質・親`) + **`2` chữ giải quyết từ `needs-evidence`** (`痩` `12/12` nét không partial, `験` `18/18` nét không partial).
  - Toàn bộ **`33` bản v1 cũ** được bảo toàn nguyên văn với ID bất biến trong `priorCandidates` của từng manifest, liên kết rõ `supersedes` từ bản v2.
- **Tái sử dụng nguồn trên `164` candidate active:** `87` `derive-from-licensed-kai` + `77` `derive-from-legacy` (`17` `shape-image` + `147` `component-association`).
- **Backlog N5 (`無`):** Giữ nguyên `無` (`kanji-7121`, `kvg:07121-g1` 8/12 nét không mang nhãn thành phần + `灬` ở dưới) ở `needs-evidence` tại [N4_NEEDS_EVIDENCE_AND_BACKLOG.md](research/phase10.5d2/N4_NEEDS_EVIDENCE_AND_BACKLOG.md); không làm chậm N4.

## 2. Thứ tự phụ thuộc, Liên kết N5-83 & Họ biểu âm có nguồn

- **Thứ tự phụ thuộc (`Tầng 0: 100 · Tầng 1: 63 · Tầng 2: 6`):** [N4_DEPENDENCY_ORDER.md](research/phase10.5d2/N4_DEPENDENCY_ORDER.md) · [n4-dependency-order.json](research/phase10.5d2/n4-dependency-order.json) (`106/169` chữ N4 dùng ít nhất 1 thành phần N5-83; không suy diễn người học đã thuộc N5).
- **Họ biểu âm có nguồn (`kanji-db-data` & `kanjium` CC BY-SA 4.0):** [N4_PHONETIC_FAMILIES.md](research/phase10.5d2/N4_PHONETIC_FAMILIES.md) · [n4-phonetic-families.json](research/phase10.5d2/n4-phonetic-families.json)
  - Từ `54` mục nguồn thô: giữ đúng **`34` claim hợp lệ trên `21` chữ N4** (`31` claim trên `19` candidate Batch 2 + `問` đã xuất bản + `飯` giữ ở `needs-evidence`) và loại `20` mục thiếu On overlap KANJIDIC2 hoặc thiếu 1 full occurrence đơn.
  - Ưu tiên liên kết N5–N4 (`寺 → 時・持 [ジ]`, `門 → 聞・問 [モン]`, `九 → 九・究 [キュウ・ク]`), giữ nguyên snapshot 85 primary đã xuất bản.

## 3. Năm bảng Owner Review & Manifests cuối cùng (`164` candidate active + `33` v1 bảo toàn)

| Batch | Manifest (SHA-256) | Candidate active (+ v1 bảo toàn) | Bảng duyệt cho Owner |
| --- | --- | ---: | --- |
| Batch 1 | [n4-batch1-enrichment-manifest.json](research/phase10.5d2/n4-batch1-enrichment-manifest.json) (`ee56cf34...`) | 33 (+7) | [OWNER_REVIEW_N4_BATCH1.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH1.md) (`ff0e9c90...`) |
| Batch 2 | [n4-batch2-enrichment-manifest.json](research/phase10.5d2/n4-batch2-enrichment-manifest.json) (`b50a4c20...`) | 33 (+2) | [OWNER_REVIEW_N4_BATCH2.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH2.md) (`3a506858...`) |
| Batch 3 | [n4-batch3-enrichment-manifest.json](research/phase10.5d2/n4-batch3-enrichment-manifest.json) (`220edeef...`) | 33 (+7) | [OWNER_REVIEW_N4_BATCH3.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH3.md) (`2c1098eb...`) |
| Batch 4 | [n4-batch4-enrichment-manifest.json](research/phase10.5d2/n4-batch4-enrichment-manifest.json) (`78514674...`) | 33 (+8) | [OWNER_REVIEW_N4_BATCH4.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH4.md) (`a0d002cf...`) |
| Batch 5 | [n4-batch5-enrichment-manifest.json](research/phase10.5d2/n4-batch5-enrichment-manifest.json) (`f09eb2c7...`) | 32 (+9) | [OWNER_REVIEW_N4_BATCH5.md](research/phase10.5d2/OWNER_REVIEW_N4_BATCH5.md) (`d37ab5e6...`) |

- Tài liệu bổ trợ: [WORKLOAD_AND_SOURCES_N4.md](research/phase10.5d2/WORKLOAD_AND_SOURCES_N4.md) · [n4-enrichment-summary.json](research/phase10.5d2/n4-enrichment-summary.json) · [n4-source-extracts.json](research/phase10.5d2/n4-source-extracts.json) · [mnemonic_n4_enrichment.py](../scripts/mnemonic_n4_enrichment.py).

## 4. Kiểm định & Bảo toàn ([validation-gates.json](evidence/phase10.5d2/validation-gates.json))

- `python tests/phase10-5d2-n4-enrichment.py`: **7/7 PASS** (phân hoạch rời 169 chữ, thứ tự phụ thuộc không chu trình, họ biểu âm, 164 candidate + 33 bản v1 bảo toàn hợp lệ, kiểm định CLI đa manifest 4 N5 + 5 N4 → `enrichmentNodes: 243`, `enrichmentItems: 367`, **synthetic sequential publication B1→B5 `85 → 118 → 151 → 184 → 217 → 249` bảo toàn Releases #0..#4, 7.149 legacy IDs và không xuất bản 33 bản v1 cũ hay `飲・飯・鳥・無`**, negative gates fail-closed, determinism).
- `python scripts/mnemonic_n4_enrichment.py --check`: **PASS** (`20/20` file xác định).
- `python scripts/mnemonic_catalog.py --check` (mặc định & kèm đủ `--enrichment` 4 N5 + 5 N4): **PASS** (`publishedPrimary: 85` = `83 N5 + 2 N4`).
- `scripts/mnemonic_n5_audit.py --check`, `scripts/mnemonic_n5_batches24.py --check`, `tests/mnemonic-catalog.py` (`26/26`), `tests/dictionary-integration.py` (`6/6`), `tests/phase10-5d1-n5-audit.py` (`10/10`), `tests/phase10-5d1-n5-batches24.py` (`7/7`), `tests/mnemonic-engine.cjs`, `tests/mnemonic-browser.cjs`, `tests/mnemonic-approved-pack-browser.cjs` (`16/16`), `tests/phase10-5c-mnemonic-ui-browser.cjs` (`16/16`), `tests/phase10-5d1-batch1-browser.cjs` (`8/8`), `tests/phase10-5d1-batches24-browser.cjs` (`10/10`) và `tests/rebuild.py`: đều **PASS**.
- `Kanji_N5-N1_Workspace.html` (`27.210.742` bytes, `SHA-256: 3548202a0d59e44e0ef3882ee34123d7fa608cfd303471fa79303b3a23dbc325`) và stable HTML (`086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6`) nguyên vẹn.
- **NOT RUN (giai đoạn draft trước xuất bản):** Phê duyệt & xuất bản thực tế trước đó (đã hoàn tất ở Mục 5 bên dưới).

## 5. N4 Publication Completion Report (`10.5d2-n4-batch1..5-approved`)

Sau quyết định phê duyệt nguyên văn của Owner tại commit `c201e2e67a572abd860f5282b0674abccb982f88` ([OWNER_APPROVAL.md](evidence/phase10.5d2/n4-batches15-approved/OWNER_APPROVAL.md) · [approval-record.json](evidence/phase10.5d2/n4-batches15-approved/approval-record.json)), toàn bộ 5 batch N4 đã được xuất bản tuần tự theo append-only ledger/seal:

- **Chuỗi 5 release N4 nối tiếp Releases #0–#4 (`85` primary):**
  - Release #5 — `10.5d2-n4-batch1-approved`: `+33` primary (`85 → 118`), hash `1da15e09b2dfce22f0a753216d6e6d0ad392febb3aec21affac2bd06cb15784a` ([10.5d2-n4-batch1.json](../data/mnemonic-enrichment-batches/10.5d2-n4-batch1.json))
  - Release #6 — `10.5d2-n4-batch2-approved`: `+33` primary (`118 → 151`), hash `2a4066a448fc0456827644201724af39032b44b314a5074ef82bef638ce632da` ([10.5d2-n4-batch2.json](../data/mnemonic-enrichment-batches/10.5d2-n4-batch2.json))
  - Release #7 — `10.5d2-n4-batch3-approved`: `+33` primary (`151 → 184`), hash `8cf8e5c0d2fad1b86a194e1374fcad1e676b19e5411004361c3aced54c6c5526` ([10.5d2-n4-batch3.json](../data/mnemonic-enrichment-batches/10.5d2-n4-batch3.json))
  - Release #8 — `10.5d2-n4-batch4-approved`: `+33` primary (`184 → 217`), hash `73a2179c59b4b85bf5830de1f445323823c8231e332241fc0e127a300410ff8d` ([10.5d2-n4-batch4.json](../data/mnemonic-enrichment-batches/10.5d2-n4-batch4.json))
  - Release #9 — `10.5d2-n4-batch5-approved`: `+32` primary (`217 → 249`), hash `02ffc82027b49c0b5158acff82a28f1bea892dc47b9c976eb857737e2fc06d20` ([10.5d2-n4-batch5.json](../data/mnemonic-enrichment-batches/10.5d2-n4-batch5.json))
- **Tổng kết xuất bản thực tế:**
  - **Tổng active primaries:** **`249`** (**`83 N5 + 166 N4`**), gồm **`166/169`** Kanji N4 (`2` bản `10.5b-approved-1` `問・明` + `164` bản N4 mới: `17` `shape-image`, `147` `component-association`, `105` anchor `mnemonic-association`, `31` claim biểu âm trên `19` chữ mới) và `83/84` Kanji N5.
  - **Backlog & bảo toàn:** `3` chữ N4 (`飲`, `飯`, `鳥`) và `1` chữ N5 (`無`) giữ nguyên trạng thái `needs-evidence` (`legacy-default`); toàn bộ `33` bản v1 bị thay thế giữ ở `revision: 1`, `status: candidate` (không xuất bản); Releases `#0..#4`, `7.149` legacy IDs, FSRS, lựa chọn cá nhân và 13 script đóng băng không thay đổi (`10` releases, `9` enrichment manifests, `archive: {}`).
  - **Sản phẩm HTML chính thức:** [Kanji_N5-N1_Workspace.html](../Kanji_N5-N1_Workspace.html) (`28.048.981` bytes, `SHA-256: e90be599f5e99ad41d4e3c22b41c8168b0bd4f291e21b5775f72d7e20fd8b52a`, deterministic rebuild `PASS`), stable baseline giữ nguyên `086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6`.

### Bảng trạng thái kiểm định (PASS / FAIL / NOT RUN)

| Hạng mục | Trạng thái | Chi tiết xác nhận |
| --- | :---: | --- |
| Master quality gate (`run-dictionary-integration.py --with-mnemonic-engine`) | **PASS** | **`59/59 PASS`**, `0 FAIL`, `0 PENDING` ([release-quality-gates.json](evidence/phase10.5d2/n4-batches15-approved/release-quality-gates.json)) |
| Bộ kiểm thử trình duyệt N4 mới (`tests/phase10-5d2-n4-batches15-browser.cjs`) | **PASS** | **`10/10 PASS`**, `0` console/page errors, `0` HTTP; kiểm tra đủ `17` `shape-image`, `147` `component-association`, `105` `mnemonic-association`, `31` phonetic claims / `19` chữ + `寺→時・持`, multi-occurrence `朝・品・質・歌・多・験`, FSRS/export-import, desktop & mobile light/dark ([n4-batches15-browser-results.json](evidence/phase10.5d2/n4-batches15-approved/n4-batches15-browser-results.json)) |
| Standalone suites 10.5C / 10.5D.1 / 10.5D.2 (6 suites còn lại) | **PASS** | `phase10-5d1-n5-audit.py` (`10/10`), `phase10-5d1-n5-batches24.py` (`7/7`), `phase10-5d2-n4-enrichment.py` (`7/7`), `phase10-5c-mnemonic-ui-browser.cjs` (`16/16`), `phase10-5d1-batch1-browser.cjs` (`8/8`), `phase10-5d1-batches24-browser.cjs` (`10/10`) — tổng **`66/66` suites PASS** |
| CLI validators (`--check`) & artifact bundle | **PASS** | `4/4` PASS (`mnemonic_catalog.py`, `mnemonic_n5_audit.py`, `mnemonic_n5_batches24.py`, `mnemonic_n4_enrichment.py`); xem [artifact.json](evidence/phase10.5d2/n4-batches15-approved/artifact.json) |
| Kiểm tra trực quan 7 ảnh chụp N4 (desktop & mobile, light/dark) | **PASS** | Đã đối chiếu trực tiếp 7 PNG tại `docs/evidence/phase10.5d2/n4-batches15-approved/`: không tràn ngang, tương phản đọc tốt, highlight nét SVG khớp từng anchor |
| Thẩm định ngôn ngữ độc lập bởi con người | **NOT RUN** | Chưa thực hiện review ngôn ngữ độc lập ngoài kiểm tra nguồn |
| Nghiên cứu ghi nhớ dài hạn trên người học thực tế | **NOT RUN** | Chưa thu thập dữ liệu học tập thực tế |
| Mở rộng N3–N1, xử lý `飲・飯・鳥・無`, merge/deploy/tag | **NOT RUN** | Ngoài phạm vi Phase 10.5D.2 |
