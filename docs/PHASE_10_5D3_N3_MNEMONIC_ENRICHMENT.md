# Phase 10.5D.3 — N3 Mnemonic Content Enrichment (Final N3 Editorial Review)

- **Baseline:** `origin/main` `98c5d954b99a562e82bf561045f6a8cfb6330b56` (`2.546` tracked files khớp `ab50eb8`), active catalog **`10.5d2-n4-batch5-approved`** (`249` primary: `83 N5 + 166 N4`, `7.149` legacy IDs, `9` enrichment manifests, `10` publication releases `#0..#9`).
- **Worktree & Nhánh:** `.work/phase105d3-n3`, nhánh `feat/phase-10.5d3-n3-mnemonic-enrichment` (**Draft PR #27** target `main`, tiếp tục từ `6965b4ea1e09cbfe2ce2c8f57033505ac7bb7054` — giữ nguyên trạng thái Draft, **dừng tại Owner Content Review**).
- **Thay đổi bản đã xuất bản:** `0` (`249` primary, `data/*`, `Kanji_N5-N1_Workspace.html`, stable HTML và 13 script đóng băng giữ nguyên vẹn; `0` tự phê duyệt; `0` external LLM API calls).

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
| `python tests/phase10-5d3-n3-enrichment.py` | **PASS** | `7/7 OK`: phân hoạch `381 + 6 = 387` (+ `26` v1 bảo toàn), DAG liên batch, `132/132` biểu âm / `73` chữ + tách nhóm dễ nhầm, phủ nét hợp nhất, CLI 9+8 manifests → `249` primary & `624` enrichmentNodes, synthetic sequential N3 `B1→B8` (`249 → 630`, bảo toàn Releases `#0..#9`, `7.149` legacy IDs & giữ `26` v1 chưa xuất bản), 8 negative fail-closed gates (bao gồm pilot N5–N4 & N2/N1 fail-closed), determinism & bảo toàn HTML |
| `python scripts/mnemonic_n3_enrichment.py --check` | **PASS** | Xác nhận `28/28` tệp xác định, `0` sai lệch |
| `python scripts/mnemonic_catalog.py --check` (mặc định & 9+8 manifests) | **PASS** | Release `#9` giữ nguyên `249` primary (`83 N5 + 166 N4`), stacked 9+8 đạt `624` enrichmentNodes / `938` items |
| CLI & Python hồi quy N5/N4 (`mnemonic_n5_audit.py --check`, `mnemonic_n5_batches24.py --check`, `mnemonic_n4_enrichment.py --check`, `mnemonic-catalog.py` `26/26`, `dictionary-integration.py` `6/6`, `phase10-5d1-n5-audit.py` `10/10`, `phase10-5d1-n5-batches24.py` `7/7`, `phase10-5d2-n4-enrichment.py` `7/7`) | **PASS** | Toàn bộ CLI & Python suites đều chạy và PASS sau lần chỉnh sửa code/dữ liệu cuối cùng |
| 7 bộ Node & Playwright trình duyệt (`mnemonic-engine.cjs`, `mnemonic-browser.cjs`, `mnemonic-approved-pack-browser.cjs`, `phase10-5c-mnemonic-ui-browser.cjs` `16/16`, `phase10-5d1-batch1-browser.cjs`, `phase10-5d1-batches24-browser.cjs`, `phase10-5d2-n4-batches15-browser.cjs`) | **PASS** | Toàn bộ 7 bộ PASS sau lần chỉnh sửa cuối (redirect `KANJI_EVIDENCE` ra ngoài cây theo dõi), bảo toàn FSRS, export/import, desktop/mobile |
| `python tests/rebuild.py` & toàn vẹn HTML | **PASS** | `PASS` sau lần chỉnh sửa cuối; [Kanji_N5-N1_Workspace.html](../Kanji_N5-N1_Workspace.html) giữ nguyên `SHA-256: e90be599f5e99ad41d4e3c22b41c8168b0bd4f291e21b5775f72d7e20fd8b52a`, stable HTML `086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6` |
| Owner Content & Shape Approval + Xuất bản N3 vào `data/` / HTML | **NOT RUN** | Đã dừng đúng quy trình tại **Owner Content Review** (`releaseCatalogVersion: null`) |
| Thẩm định ngôn ngữ độc lập bởi con người & Nghiên cứu ghi nhớ dài hạn | **NOT RUN** | Ngoài phạm vi Phase 10.5D.3 |
| Mở rộng N2–N1, merge PR, deploy hoặc gắn tag | **NOT RUN** | Ngoài phạm vi Phase 10.5D.3 |
