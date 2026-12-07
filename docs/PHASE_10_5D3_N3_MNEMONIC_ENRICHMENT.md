# Phase 10.5D.3 — N3 Mnemonic Content Enrichment & Publication (Batches 1–8)

- **Baseline:** `origin/main` `98c5d954b99a562e82bf561045f6a8cfb6330b56` (`2.546` tracked files khớp `ab50eb8`), xuất phát từ Release `#9` (`10.5d2-n4-batch5-approved`, `249` primary: `83 N5 + 166 N4`, `9` manifests, `10` releases `#0..#9`), tiếp tục trên `4711e43fb8426a143001c5491f0288f8c62ce453` sau khi Owner phê duyệt nguyên văn toàn bộ **`381` candidate cuối cùng** trong `OWNER_REVIEW_N3_BATCH1..8.md`.
- **Worktree & Nhánh:** `.work/phase105d3-n3`, nhánh `feat/phase-10.5d3-n3-mnemonic-enrichment` (**PR #27** target `main`).
- **Kết quả xuất bản hiện hành:** Release `#17` **`10.5d3-n3-batch8-approved`** — tổng **`630` primary (`83 N5 + 166 N4 + 381 N3`)**, `17` enrichment manifests, `18` publication releases `#0..#17`, [Kanji_N5-N1_Workspace.html](../Kanji_N5-N1_Workspace.html) **`30.297.033` bytes** (`SHA-256: 54b6a83fea7476e238abab585c79c44c02579f75b46b77179daff50ba4a66ecc`). Bảo toàn tuyệt đối Releases `#0..#9`, `7.149` legacy IDs, `26` bản v1 bị thay thế (`0` xuất bản), FSRS/personal mnemonics/archive, stable HTML và `13` script đóng băng.

## 1. Tổng hợp Audit 387 Kanji N3 & Kết quả Final Editorial Review

- **Hồ sơ audit đầy đủ 387 chữ:** [N3_AUDIT_387.md](research/phase10.5d3/N3_AUDIT_387.md) · [n3-audit-387.json](research/phase10.5d3/n3-audit-387.json).
- **Phân loại toàn bộ `387` chữ N3 sau rà soát cuối kỳ:**
  - `retain`: **0** (chưa có chữ N3 nào được xuất bản trước đó).
  - `format`: **0**.
  - `licensed-reuse`: **122** (tổ hợp tái sử dụng & biên tập từ `licensed-kai` CC BY 4.0, đối chiếu KANJIDIC2/KanjiVG).
  - `editorial-rework`: **237** (tổ hợp biên tập lại từ legacy project + anchor chuẩn).
  - `shape-image`: **22** (`19` chữ `simple-glyph` <=6 nét + `3` chữ `no-useful-decomposition` 0 thành phần có nghĩa: `身` 7s, `非` 8s, `面` 9s).
  - `needs-evidence`: **6** (`表・飛・馬・師・舞・僅` — giữ nguyên trạng thái trung thực do `kvg:partial="true"`, cụm nét chính chưa gán nhãn trong KanjiVG, và độ lệch `12` KANJIDIC2 / `13` KanjiVG SVG nét ở `僅`).
- **Biên tập Final Review & Bảo toàn bản cũ ([N3_BEFORE_AFTER_EDITS.md](research/phase10.5d3/N3_BEFORE_AFTER_EDITS.md)):**
  - Tổng **`381`** candidate active trong 8 batch DAG: **`348` giữ nguyên từ v1** (`retained-v1`) + **`26` câu đã chỉnh sửa có chọn lọc** (`edited-review`: `身・幸・米・示・欠・責・石・全・程・誤・膝・育・易・権・果・突・官・命・変・常・局・成・太・選・盗・観`) + **`7` chữ giải quyết từ `needs-evidence`** (`resolved-needs-evidence`: `望・様・声・散・段・現・球`).
  - Toàn bộ **`26` bản v1 cũ** được bảo toàn nguyên văn với ID bất biến trong `priorCandidates` của từng manifest và liên kết `supersedes` từ bản v2.
- **Tái sử dụng nguồn & Phủ nét hợp nhất trên `381` candidate active:**
  - Nguồn gốc: `247` `derive-from-legacy` + `134` `derive-from-licensed-kai` (`359` `component-association` + `22` `shape-image`, `524` anchor `mnemonic-association`, `313/387` chữ N3 dùng ít nhất 1 thành phần N5–N4 đã duyệt).
  - Phủ nét hợp nhất (`component-association`, `359` chữ): tổng hợp nét rời `3.567/3.634` nét (`9` chữ giao đúng 1 nét nối khớp tại ranh giới bộ thủ; `0` lồng tập con; loại bỏ hoàn toàn chồng lấn ở `果・常・成`).
- **Khoảng trống & Backlog ([N3_NEEDS_EVIDENCE_AND_BACKLOG.md](research/phase10.5d3/N3_NEEDS_EVIDENCE_AND_BACKLOG.md)):**
  - Đối chiếu trực tiếp tiền lệ đã xuất bản `理` (`7/11` = `63.6%` full `里` + 4 nét ngọc bên trái) giúp giải quyết hợp lệ `現・球・望・様` (`0` partial anchor) cùng `声・散・段` bằng stroke cues chuẩn xác.
  - Ghi nhận minh bạch `僅` (`kanji-50C5`): `data/kanji.json` ghi `12` nét theo KANJIDIC2 trong khi `kanjivg.zip#kanji/050c5.svg` có `13` nét (`8/13` full = `61.5%`, trống 5 nét `s6..s10`).
  - Giữ nguyên `無・飲・飯・鳥` ở `needs-evidence` (bổ sung đối chiếu với `舞`, `馬・点・然・熱`, `次・欲・資・盗・吹`, `返`, `鳴` và lý do `飠` partial `8/12` nét ở `飲・飯` khác tiền lệ `理`).

## 2. Thứ tự phụ thuộc, Họ biểu âm & Nhóm dễ nhầm Comparison

- **Thứ tự phụ thuộc (`Tầng 0: 319 · Tầng 1: 64 · Tầng 2: 4`):** [N3_DEPENDENCY_ORDER.md](research/phase10.5d3/N3_DEPENDENCY_ORDER.md) · [n3-dependency-order.json](research/phase10.5d3/n3-dependency-order.json). Toàn bộ `381` candidate tuân thủ DAG nghiêm ngặt giữa 8 batch (`batch(dep) < batch(char)`, `0` phụ thuộc vào `6` chữ `needs-evidence`). 4 chữ Tầng 2: `最 ← 取・耳`, `資 ← 欠・次`, `盗 ← 欠・次`, `謎 ← 米・迷` (đều ở Batch 8).
- **Họ biểu âm có nguồn (`kanji-db-data` & `kanjium` CC BY-SA 4.0):** [N3_PHONETIC_FAMILIES.md](research/phase10.5d3/N3_PHONETIC_FAMILIES.md) · [n3-phonetic-families.json](research/phase10.5d3/n3-phonetic-families.json). Từ `220` mục nguồn thô: bảo toàn toàn bộ **`132/132` claim hợp lệ trên trọn vẹn `73/73` chữ N3** đều đã nằm trong 8 batch candidate (`0` claim bị giữ ở `needs-evidence` sau khi kích hoạt `望 [亡: ボウ・モウ]`, `様 [羊: ヨウ]`, `球 [求: キュウ x2]`), loại `88` mục không đủ điều kiện.
- **Tách riêng nhóm cấu tạo & cặp dễ nhầm:** [N3_STRUCTURAL_AND_CONFUSABLE_GROUPS.md](research/phase10.5d3/N3_STRUCTURAL_AND_CONFUSABLE_GROUPS.md) · [n3-structural-confusable-groups.json](research/phase10.5d3/n3-structural-confusable-groups.json) tách độc lập `9` nhóm dễ nhầm biên tập (`data/learning-curated.json`, tối ưu hỗ trợ đối chiếu trong Comparison hiện có như `未/末`, `右/石`, `大/太`, `太/犬`, `金/全`, `田/由/甲/申`, `清/晴/情`, `打/町`, `王/玉`), `119` chữ / `205` cặp tương đồng hình dáng ngoài (`kanji-db-data/data/similar-kanji.tsv`), họ thành phần KanjiVG và họ biểu âm có nguồn.

## 3. Tám bảng Owner Review cuối cùng & Manifests Draft (`381` active + `26` v1 bảo toàn · `releaseCatalogVersion: null`)

| Batch | Manifest (SHA-256) | Candidate active (+ v1 bảo toàn) | Bảng duyệt cho Owner (SHA-256) |
| --- | --- | ---: | --- |
| Batch 1 | [n3-batch1-enrichment-manifest.json](research/phase10.5d3/n3-batch1-enrichment-manifest.json) (`9703da5a...`) | 47 (+8) | [OWNER_REVIEW_N3_BATCH1.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH1.md) (`e09b6922...`) |
| Batch 2 | [n3-batch2-enrichment-manifest.json](research/phase10.5d3/n3-batch2-enrichment-manifest.json) (`0d603d3b...`) | 50 (+2) | [OWNER_REVIEW_N3_BATCH2.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH2.md) (`afc9e89c...`) |
| Batch 3 | [n3-batch3-enrichment-manifest.json](research/phase10.5d3/n3-batch3-enrichment-manifest.json) (`4f05b391...`) | 46 (+0) | [OWNER_REVIEW_N3_BATCH3.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH3.md) (`796ff9d0...`) |
| Batch 4 | [n3-batch4-enrichment-manifest.json](research/phase10.5d3/n3-batch4-enrichment-manifest.json) (`e75b28c9...`) | 46 (+5) | [OWNER_REVIEW_N3_BATCH4.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH4.md) (`4c532820...`) |
| Batch 5 | [n3-batch5-enrichment-manifest.json](research/phase10.5d3/n3-batch5-enrichment-manifest.json) (`e0dd0a33...`) | 47 (+2) | [OWNER_REVIEW_N3_BATCH5.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH5.md) (`3d60611c...`) |
| Batch 6 | [n3-batch6-enrichment-manifest.json](research/phase10.5d3/n3-batch6-enrichment-manifest.json) (`feb4b476...`) | 47 (+0) | [OWNER_REVIEW_N3_BATCH6.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH6.md) (`87a76ff2...`) |
| Batch 7 | [n3-batch7-enrichment-manifest.json](research/phase10.5d3/n3-batch7-enrichment-manifest.json) (`6f84f6f4...`) | 49 (+6) | [OWNER_REVIEW_N3_BATCH7.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH7.md) (`df676f21...`) |
| Batch 8 | [n3-batch8-enrichment-manifest.json](research/phase10.5d3/n3-batch8-enrichment-manifest.json) (`72ac90bc...`) | 49 (+3) | [OWNER_REVIEW_N3_BATCH8.md](research/phase10.5d3/OWNER_REVIEW_N3_BATCH8.md) (`6534b629...`) |

- Tài liệu & công cụ bổ trợ: [WORKLOAD_AND_SOURCES_N3.md](research/phase10.5d3/WORKLOAD_AND_SOURCES_N3.md) · [N3_BEFORE_AFTER_EDITS.md](research/phase10.5d3/N3_BEFORE_AFTER_EDITS.md) · [n3-enrichment-summary.json](research/phase10.5d3/n3-enrichment-summary.json) · [n3-source-extracts.json](research/phase10.5d3/n3-source-extracts.json) · [mnemonic_n3_enrichment.py](../scripts/mnemonic_n3_enrichment.py) · [validation-gates.json](evidence/phase10.5d3/validation-gates.json).

## 4. Trạng thái kiểm định sau lần chỉnh sửa cuối (`PASS` / `FAIL` / `NOT RUN`)

| Hạng mục | Trạng thái | Chi tiết xác nhận |
| --- | :---: | --- |
| `python tests/run-dictionary-integration.py --with-mnemonic-engine --out .work/n3-release-gates` | **PASS** | **`59/59 PASS` (`fail: 0`, `pending: 0`)** bao gồm `validate_data.py`, `classification_data.py`, `graph_data.py`, `recognition_data.py`, `learning_data.py`, `knowledge_data.py`, `dictionary-integration.py`, `mnemonic-catalog.py`, `mnemonic-engine.cjs`, `mnemonic-browser.cjs`, `mnemonic-approved-pack-browser.cjs`, `rebuild.py` — lưu tại [release-quality-gates.json](evidence/phase10.5d3/n3-batches18-approved/release-quality-gates.json) |
| `node tests/phase10-5d3-n3-batches18-browser.cjs` | **PASS** | **`11/11 PASS` (`errors: 0`, `http: 0`)** trên HTML thực tế (`30.297.033` bytes): Release `#17` (`630 = 83 N5 + 166 N4 + 381 N3`), bảo toàn `249` prior ở Releases `#0..#9`, loại `26` ID v1 & `10` chữ `needs-evidence`, toàn bộ `22` `shape-image`, `359` `component-association` + `524` anchor `mnemonic-association` + `9` điểm giao 1 nét, đa lần xuất hiện `幾`/`選` & lặp `険`, `7` chữ giải quyết (`0` partial anchor), `132/132` họ biểu âm / `73` chữ + chuỗi liên cấp `丁/化/己/羊`, Comparison UI, Graph contextual, Dictionary integration, desktop/mobile light/dark (kiểm tra trực quan đủ 7 ảnh PNG), cold-read/FSRS/export-import |
| `python tests/phase10-5d3-n3-enrichment.py` | **PASS** | **`7/7 OK`**: phân hoạch `381 + 6 = 387` (+ `26` v1 bảo toàn), DAG liên batch, `132/132` biểu âm / `73` chữ + tách nhóm dễ nhầm, phủ nét hợp nhất sống `3.567/3.634` (`67` nét text cue / `31` chữ, `9` điểm giao 1 nét), CLI live `18` releases / `17` manifests → `630` primary (`N3: 381, N4: 166, N5: 83`), reject draft trên Release `#17`, synthetic sequential N3 `B1→B8`, 8 negative fail-closed gates, HTML SHA-256 & determinism |
| 3 suite Python độc lập N5/N4 (`phase10-5d1-n5-audit.py` `10/10`, `phase10-5d1-n5-batches24.py` `7/7`, `phase10-5d2-n4-enrichment.py` `7/7`) | **PASS** | Toàn bộ chạy và PASS sau lần chỉnh sửa cuối (`0` fail, `0` error) |
| 4 suite Playwright độc lập trước đó (`phase10-5c-mnemonic-ui-browser.cjs` `16/16`, `phase10-5d1-batch1-browser.cjs` `8/8`, `phase10-5d1-batches24-browser.cjs` `10/10`, `phase10-5d2-n4-batches15-browser.cjs` `10/10`) | **PASS** | Toàn bộ chạy và PASS (`0` errors, `0` HTTP, redirect `KANJI_EVIDENCE` để giữ nguyên evidence cũ) |
| 5 lệnh kiểm định CLI (`mnemonic_catalog.py`, `mnemonic_n5_audit.py`, `mnemonic_n5_batches24.py`, `mnemonic_n4_enrichment.py`, `mnemonic_n3_enrichment.py` với `--check`) | **PASS** | Toàn bộ `PASS`; `publishedPrimary: 630` (`N3: 381, N4: 166, N5: 83`), `enrichmentNodes: 624`, `enrichmentItems: 1319`, `legacyIds: 7149`, `automaticApprovals: 0` |
| `python tests/rebuild.py` & toàn vẹn HTML | **PASS** | Build lặp lại xác định tuyệt đối (`30.297.033` bytes, `SHA-256: 54b6a83fea7476e238abab585c79c44c02579f75b46b77179daff50ba4a66ecc`), stable HTML `086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6` |
| `10` chữ `needs-evidence` thống nhất (`無・飲・飯・鳥・表・飛・馬・師・舞・僅`) | **NOT RUN** | Giữ nguyên trạng thái chưa xuất bản do thiếu chứng cứ KanjiVG non-partial / sai lệch nét |
| Thẩm định ngôn ngữ độc lập bởi con người & Nghiên cứu ghi nhớ dài hạn | **NOT RUN** | Ngoài phạm vi Phase 10.5D.3 |
| Mở rộng N2–N1, merge PR, deploy hoặc gắn tag | **NOT RUN** | Ngoài phạm vi Phase 10.5D.3 |

## 5. Báo cáo Hoàn tất Xuất bản N3 Batches 1–8 (`10.5d3-n3-batch8-approved`)

- **Quyết định phê duyệt của Owner:** [OWNER_APPROVAL.md](evidence/phase10.5d3/n3-batches18-approved/OWNER_APPROVAL.md) · [approval-record.json](evidence/phase10.5d3/n3-batches18-approved/approval-record.json) · [artifact.json](evidence/phase10.5d3/n3-batches18-approved/artifact.json).
  - Phê duyệt nguyên văn **`381`** candidate active cuối cùng từ `OWNER_REVIEW_N3_BATCH1.md`..`OWNER_REVIEW_N3_BATCH8.md` tại commit `4711e43fb8426a143001c5491f0288f8c62ce453` (`review: approved`, `shapeReview: accepted`, `authority: owner`).
  - **Phân biệt trạng thái N3 (`387` chữ):** **`381` active đã xuất bản** (`22` `shape-image` + `359` `component-association`) · **`26` bản v1 bị thay thế bị loại khỏi xuất bản** (`supersededV1ApprovedCount: 0`, giữ nguyên ID rev1 trong `data/mnemonic-catalog.json` & batch manifests) · **`6` chữ N3 ở `needs-evidence`** (`表・飛・馬・師・舞・僅`).
- **Chuỗi Append-Only Releases `#10..#17` (`249 → 630` primary):**

| Release | Catalog Version | Batch File (`SHA-256`) | Release Hash (`SHA-256`) | +Active | Tổng Primary |
| :---: | --- | --- | --- | ---: | ---: |
| `#10` | `10.5d3-n3-batch1-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch1.json` (`1af8784af388...`) | `b3d89a7a86a9...` | +47 | **296** |
| `#11` | `10.5d3-n3-batch2-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch2.json` (`b58b8fb2c4c6...`) | `1aa7ec78808e...` | +50 | **346** |
| `#12` | `10.5d3-n3-batch3-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch3.json` (`4d5a4f8e1139...`) | `499911e2fb01...` | +46 | **392** |
| `#13` | `10.5d3-n3-batch4-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch4.json` (`eb801bf10e6b...`) | `5e543ea46f11...` | +46 | **438** |
| `#14` | `10.5d3-n3-batch5-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch5.json` (`af65a27a4eb7...`) | `4e01ca255875...` | +47 | **485** |
| `#15` | `10.5d3-n3-batch6-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch6.json` (`8540c3839375...`) | `d27411d55065...` | +47 | **532** |
| `#16` | `10.5d3-n3-batch7-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch7.json` (`fe878eee5377...`) | `fd9cb0c5dcd5...` | +49 | **581** |
| `#17` | `10.5d3-n3-batch8-approved` | `data/mnemonic-enrichment-batches/10.5d3-n3-batch8.json` (`bb0032b73e45...`) | `5947f29af397...` | +49 | **630** |

- **Độ phủ toàn bộ N5–N3 sau xuất bản:** **`630/640`** primary hoạt động (`83/84` N5 · `166/169` N4 · `381/387` N3).
- **Danh sách `10` chữ `needs-evidence` thống nhất còn giữ lại chưa xuất bản:**
  - **N5 (1):** `無`
  - **N4 (3):** `飲・飯・鳥`
  - **N3 (6):** `表・飛・馬・師・舞・僅` (`僅`: `data/kanji.json` ghi `12` nét theo KANJIDIC2 trong khi `kanjivg.zip#kanji/050c5.svg` có `13` nét, `8/13 = 61.5%` full).
- **Đối chiếu tiền lệ `理` & chỉ số phủ nét thực tế sau xuất bản:**
  - Tiền lệ `理` (`kanji-7406`) được xác nhận chính xác thuộc **`10.5d2-n4-batch2-approved`** (Release `#6`, manifest `licensed-kai-n4-batch2`).
  - `7` chữ giải quyết (`現・球・望・様・声・段・散`) đạt đúng phủ nét thành phần non-partial (`7/11`, `7/11`, `7/11`, `10/14`, `3/7`, `4/9`, `8/12`) với **`0` partial anchor** và cues mô tả nét còn lại rõ ràng.
  - Toàn bộ `359` mục `component-association` N3 đạt `3.567/3.634` nét (`67` nét dùng text cue trên `31` chữ; đúng `9` chữ có `1` nét giao ranh giới `亡・識・曲・乗・制・職・互・局・産`; `0` đếm trùng tập con); `132/132` họ biểu âm có nguồn trên `73` chữ N3 hiển thị chính xác.
