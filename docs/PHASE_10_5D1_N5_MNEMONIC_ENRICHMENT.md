# Phase 10.5D.1 — N5 Mnemonic Content Enrichment & Publish Batch 1

- **Baseline:** PR #23 (`6be4d979c7cd31fb794e6427f468f29d1bcbf2a6` trên `origin/main`, 2.439 tracked files, `catalogVersion: 10.5b-approved-1`).
- **Owner Review Commit:** `8f6c1e636dd160192cddc58b2e389034b5da032c` ([OWNER_REVIEW_BATCH1_20.md](research/phase10.5d1/OWNER_REVIEW_BATCH1_20.md), SHA-256 `b811ec9663edc98815a9fd1abf03094a9afa096bff97b12233fd5133f50ac4d2`).
- **Worktree & Nhánh:** `.work/phase105d1`, nhánh `feat/phase-10.5d1-n5-mnemonic-enrichment` ([PR #24](https://github.com/AnhTaizz/Kanji-Learning/pull/24)).
- **Trạng thái xuất bản:** Đã phát hành thử nghiệm **`10.5d1-n5-batch1-approved`** gồm **26 primary** (**24 N5 + 2 N4** = 6 primary gốc `休・聞・読・明・問・本` + 20 candidate Batch 1 đã được owner phê duyệt nguyên văn). Các revision v1 bị thay thế và 60 chữ N5 còn lại **không** được phê duyệt/xuất bản.

## 1. Deliverables xuất bản Batch 1

- **Registry đa batch xác định:** [mnemonic-enrichment-registry.json](../data/mnemonic-enrichment-registry.json) trỏ vào batch [10.5d1-n5-batch1.json](../data/mnemonic-enrichment-batches/10.5d1-n5-batch1.json) (`SHA-256: 13a6e77086aa269679cec503bffcd52c34f1014df743d573caf313d9d6285209`). Engine [mnemonic_catalog.py](../scripts/mnemonic_catalog.py) giữ nguyên frozen pilot 29 chữ, nạp tuần tự nhiều batch theo version/checksum để không làm mất các batch trước khi mở rộng sau này.
- **Hồ sơ phê duyệt của Owner:** [OWNER_APPROVAL.md](evidence/phase10.5d1/n5-batch1-approved/OWNER_APPROVAL.md) · [approval-record.json](evidence/phase10.5d1/n5-batch1-approved/approval-record.json).
- **Ledger & Seal nối thêm (append-only):**
  - Release #0 (`10.5b-approved-1`, hash `40fa05da03f12a919e5c1e05e2a38832aa04a5746424564691a6f90170d25b45`): bảo toàn nguyên vẹn trong [mnemonic-publication-history.json](../data/mnemonic-publication-history.json).
  - Release #1 (`10.5d1-n5-batch1-approved`, hash `d5e8c7b19f1ce4e1dc9b2891c6ebb3ce80a4bf8c689d89e355d991cbfd7f7b62`): ghi nối thêm trong [mnemonic-publication-history.json](../data/mnemonic-publication-history.json) và [mnemonic-publication-seal.json](../data/mnemonic-publication-seal.json).
- **HTML thử nghiệm đã build (`26` primary):** [Kanji_N5-N1_Workspace.html](../Kanji_N5-N1_Workspace.html)
  - Kích thước: `26.935.855` bytes
  - SHA-256: `91d0ee3d9104a748fb806b6369610b8f099c95dfef183721f314e547b87ed859`
  - 6 primary gốc bảo toàn: `休・聞` (`N4`), `読・明・問・本` (`N5`).
  - 20 primary Batch 1 mới (`N5`): `日・木・人・月・山・火・川・水・中・見・男・名・国・天・分・東・時・間・校・話` (`8` `shape-image` + `12` `component-association`).
- **Tài liệu nghiên cứu & audit N5 (giữ nguyên nguồn nền):** [N5_AUDIT_84.md](research/phase10.5d1/N5_AUDIT_84.md), [N5_DEPENDENCY_ORDER.md](research/phase10.5d1/N5_DEPENDENCY_ORDER.md), [OWNER_REVIEW_BATCH1_20.md](research/phase10.5d1/OWNER_REVIEW_BATCH1_20.md), [ENRICHMENT_COMPATIBILITY_REPORT.md](research/phase10.5d1/ENRICHMENT_COMPATIBILITY_REPORT.md).

## 2. Phân loại 84 Kanji N5 sau khi xuất bản Batch 1

| Phân loại | Toàn bộ 84 N5 | Đã xuất bản (`10.5b` + `10.5d1`) | Chưa phê duyệt | Ghi chú |
| --- | ---: | ---: | ---: | --- |
| `retain` | 4 | 4 | 0 | 4 chữ N5 đã duyệt ở `10.5b-approved-1` (`本・読・明・問`; ngoài ra `10.5b` còn có `休・聞` ở N4) |
| `shape-image` | 26 | 8 | 18 | `日・木・人・月・山・火・川・水` (`shapeReview: accepted`) |
| `licensed-reuse` | 20 | 5 | 15 | `男・名・国・分・校` (`Kai CC BY 4.0` + biên tập) |
| `editorial-rework` | 20 | 7 | 13 | `中・見・天・東・時・間・話` |
| `needs-evidence` | 14 | 0 | 14 | Chờ bổ sung evidence nguồn ở batch sau |
| **Tổng N5 (+2 N4)** | **84 N5** | **24 N5 (+2 N4 = 26)** | **60 N5** | `6` revision v1 cũ vẫn chỉ là `candidate`, không xuất bản |

## 3. Kiểm thử & Evidence thực tế (`62/62` suites PASS)

- **Evidence tổng hợp:** [artifact.json](evidence/phase10.5d1/n5-batch1-approved/artifact.json) · [validation-gates.json](evidence/phase10.5d1/validation-gates.json) · [release-quality-gates.json](evidence/phase10.5d1/n5-batch1-approved/release-quality-gates.json) · [batch1-browser-results.json](evidence/phase10.5d1/n5-batch1-approved/batch1-browser-results.json).
- **Trình duyệt trực tiếp trên HTML thực tế (`tests/phase10-5d1-batch1-browser.cjs` — `8/8 PASS`, `0` console/page errors, `0` HTTP):**
  - Kiểm tra đủ 26 primary (`24 N5 + 2 N4`), 8 `shape-image` (`8` SVG + target anchor + zero thành phần bịa), 12 `component-association` (sync nét SVG + Quick Inspector), họ biểu âm có nguồn trên `時` (`寺/ジ`) và `校` (`交/コウ`), không gán sai biểu âm cho `間` (`門`), bảo toàn legacy ID/index, mẹo cá nhân, FSRS, archive và export/import.
  - **Ảnh chụp đại diện đã rà soát trực quan:**
    - Desktop `1366×768`: `1366-batch1-6708-tsuki.png` (`月` shape-image), `1366-batch1-56FD-kuni.png` (`国` component-association + Inspector `囗`), `1366-batch1-6642-toki.png` (`時` + Inspector `寺`), `1366-batch1-6821-kou.png` (`校` + Inspector `交`).
    - Mobile `390×844`: `390-batch1-6642-toki.png`, `390-batch1-5206-bun.png` (`分` — `0` tràn ngang).
- **Hồi quy & Deterministic Rebuild:**
  - `python tests/run-dictionary-integration.py --with-mnemonic-engine` -> **`59/59 PASS`** (`0` fail, `0` pending; gồm `tests/rebuild.py`, `tests/dictionary-integration.py`, `tests/mnemonic-catalog.py`, `tests/mnemonic-engine.cjs`, `tests/mnemonic-browser.cjs`, `tests/mnemonic-approved-pack-browser.cjs` bảo vệ nguyên vẹn 6 primary cũ và `tests/phase10-4-browser.cjs` cập nhật chu kỳ 4 biến thể của `日`).
  - `python tests/phase10-5d1-n5-audit.py` -> **`10/10 PASS`** (bao gồm tương thích nhiều batch nối tiếp & các negative gate).
  - `node tests/phase10-5c-mnemonic-ui-browser.cjs` -> **`16/16 PASS`** (`0` console/HTTP).
  - `python scripts/mnemonic_catalog.py --check` (`26` primary = `24 N5 + 2 N4`, `7.149` legacy IDs) & `python scripts/mnemonic_n5_audit.py --check` -> **PASS**.
- **Bảo toàn:** Release #0 (`10.5b-approved-1`) & 6 primary gốc, `7.149` legacy IDs, 13 script đóng băng, FSRS, personal mnemonics/notes, archive, export/import, canonical graph, nhãn JLPT và stable HTML `.work/stable-v0.10.4.1/Kanji_N5-N1_Workspace.html` (`SHA-256: 086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6`) nguyên vẹn.
- **NOT RUN:** Mở rộng Batch 2+ (60 chữ N5 còn lại hoặc N4–N1), thẩm định ngôn ngữ độc lập ngoài kiểm tra nguồn, đánh giá hiệu quả ghi nhớ trên người học thật, merge/deploy hoặc gọi external LLM API (`0` calls).

## 4. Chuẩn bị Batches 2–4 cho 60 Kanji N5 còn lại (Draft — Final Editorial Review)

- **Baseline nhánh:** `feat/phase-10.5d1-n5-batches-2-4` từ `origin/main` (`ddea0e2b01f13b4469d091288690ca52edef84cc`, 2.471 tracked files).
- **Trạng thái xuất bản:** Giữ nguyên **`26` primary (`24 N5 + 2 N4`)** ở `10.5d1-n5-batch1-approved`; `0` auto-approval, `0` thay đổi `data/*` hoặc `Kanji_N5-N1_Workspace.html`, `0` external LLM API calls.
- **Tích hợp CLI:** [mnemonic_catalog.py](../scripts/mnemonic_catalog.py) bổ sung `action='append'` cho `--enrichment` để kiểm định đồng thời nhiều manifest qua pipeline chính thức mà không chạm registry hay ledger/seal hiện hành.
- **Bảng Owner Review & Tài liệu (`59` candidate hợp lệ + `12` bản v1 được bảo toàn + `1` giữ `needs-evidence` `無`):**
  - **Batch 2 (`20` candidate — tầng 0 nền tảng; biên tập lại `生・西・友`, bảo toàn `3` bản v1):** [OWNER_REVIEW_BATCH2.md](research/phase10.5d1/OWNER_REVIEW_BATCH2.md) · [n5-batch2-enrichment-manifest.json](research/phase10.5d1/n5-batch2-enrichment-manifest.json)
  - **Batch 3 (`20` candidate — chữ ghép độ tin cậy cao; biên tập lại `半` sang `simple-glyph` & `南`, bảo toàn `2` bản v1; gồm biểu âm nguồn `何` `可/カ` và multi-occurrence `三`):** [OWNER_REVIEW_BATCH3.md](research/phase10.5d1/OWNER_REVIEW_BATCH3.md) · [n5-batch3-enrichment-manifest.json](research/phase10.5d1/n5-batch3-enrichment-manifest.json)
  - **Batch 4 (`19` candidate + `1` giữ `needs-evidence` `無`; biên tập lại `右・左・書・来・百・貼・前`, bảo toàn `7` bản v1; giải quyết `毎・先・北・電`):** [OWNER_REVIEW_BATCH4.md](research/phase10.5d1/OWNER_REVIEW_BATCH4.md) · [n5-batch4-enrichment-manifest.json](research/phase10.5d1/n5-batch4-enrichment-manifest.json)
  - **Điều tra 14 chữ `needs-evidence` (`13` giải quyết vào Batch 4, `1` giữ `needs-evidence` `無`):** [NEEDS_EVIDENCE_14_INVESTIGATION.md](research/phase10.5d1/NEEDS_EVIDENCE_14_INVESTIGATION.md)
  - **Nguồn & Workload (`39` legacy + `20` Kai CC BY 4.0; `34` `component-association` + `25` `shape-image`; `4` anchor `mnemonic-association` tách khỏi nghĩa từ điển):** [WORKLOAD_AND_SOURCES_BATCHES_2_4.md](research/phase10.5d1/WORKLOAD_AND_SOURCES_BATCHES_2_4.md) · [n5-batches-2-4-summary.json](research/phase10.5d1/n5-batches-2-4-summary.json) · [n5-editorial-batches-2-4.json](research/phase10.5d1/n5-editorial-batches-2-4.json) · [mnemonic_n5_batches24.py](../scripts/mnemonic_n5_batches24.py)
- **Kiểm định Final Review ([batches-2-4-review/validation-gates.json](evidence/phase10.5d1/batches-2-4-review/validation-gates.json)):**
  - `python scripts/mnemonic_n5_batches24.py --check` (`59` candidate + `12` bản v1 bảo toàn + `1` retained `needs-evidence`), `python tests/phase10-5d1-n5-batches24.py` (`6/6 OK`, gồm synthetic sequential B2→B3→B4 `26 -> 46 -> 66 -> 85` & negative gates), `python scripts/mnemonic_catalog.py --check --enrichment b1 b2 b3 b4` (`enrichmentNodes: 79`, `enrichmentItems: 111`, `publishedPrimary: 26`), `scripts/mnemonic_n5_audit.py --check`, `tests/phase10-5d1-n5-audit.py` (`10/10`), `tests/mnemonic-catalog.py` (`26/26`), `tests/dictionary-integration.py` (`6/6`), `mnemonic-engine.cjs`, `mnemonic-browser.cjs`, `mnemonic-approved-pack-browser.cjs` (`16/16`), `phase10-5c-mnemonic-ui-browser.cjs` (`16/16`), `phase10-5d1-batch1-browser.cjs` (`8/8`) và `tests/rebuild.py` đều **PASS**.
  - **NOT RUN ở bước chuẩn bị Draft:** Phê duyệt & xuất bản thật Batches 2–4, mở rộng N4–N1, các suite ngoài nhóm mnemonic trong bộ 59 suite (vì không sửa runtime JS/canonical data/HTML), thẩm định ngôn ngữ độc lập, đánh giá người học thật, merge hoặc deploy.

## 5. Xuất bản Batches 2–4 & Tổng kết hoàn tất N5 (`10.5d1-n5-batch4-approved` — 83/84 N5 + 2 N4 = 85 primary)

- **Owner Decision & Commit được duyệt:** Owner phê duyệt nguyên văn **59 candidate** trong `OWNER_REVIEW_BATCH2.md` (`557049ab...`), `OWNER_REVIEW_BATCH3.md` (`cd34dd89...`) và `OWNER_REVIEW_BATCH4.md` (`0c03bfdd...`) tại commit `c5e899cb00fde3712cd694878e7b2643107f22a9` ([OWNER_APPROVAL.md](evidence/phase10.5d1/n5-batches24-approved/OWNER_APPROVAL.md) · [approval-record.json](evidence/phase10.5d1/n5-batches24-approved/approval-record.json)); **không** phê duyệt `12` revision v1 bị thay thế và chữ `無` (`kanji-7121`, `needs-evidence`).
- **Chuỗi phát hành append-only (PR #25 — `26 → 46 → 66 → 85` primary):**
  - Release #0 (`10.5b-approved-1`, `6` primary): hash `40fa05da03f12a919e5c1e05e2a38832aa04a5746424564691a6f90170d25b45` (bảo toàn).
  - Release #1 (`10.5d1-n5-batch1-approved`, `+20 → 26` primary): hash `d5e8c7b19f1ce4e1dc9b2891c6ebb3ce80a4bf8c689d89e355d991cbfd7f7b62` (bảo toàn).
  - Release #2 (`10.5d1-n5-batch2-approved`, `+20 → 46` primary): hash `e2c567de1244472ebffdf0189ddd5a765a111359fa2f35ae99252ccaab3dc6af` ([10.5d1-n5-batch2.json](../data/mnemonic-enrichment-batches/10.5d1-n5-batch2.json), `SHA-256: 82fea330393db6875738aa63f2cdc29d1f8f04d81a5d1577f9fa19150681d6c6`).
  - Release #3 (`10.5d1-n5-batch3-approved`, `+20 → 66` primary): hash `1beee03e5f42b0219546840ba64fd610ba290da9f28ff6f0fd29c6d2474c8df9` ([10.5d1-n5-batch3.json](../data/mnemonic-enrichment-batches/10.5d1-n5-batch3.json), `SHA-256: a70c89b4692fd98b29239dbc897ee1498deeabccf57c5fc4782d89b5ef0746d6`).
  - Release #4 (`10.5d1-n5-batch4-approved`, `+19 → 85` primary): hash `a5542b77cff7fc1a66a84d30f5699b1f5b0f60ca8bb260eb68e481d690779f1e` ([10.5d1-n5-batch4.json](../data/mnemonic-enrichment-batches/10.5d1-n5-batch4.json), `SHA-256: c51fb4bf251c055662e3aab48b4589193bc3229f5dd715e1021cecbf7102c1f9`).
  - Registry & Ledger/Seal: [mnemonic-enrichment-registry.json](../data/mnemonic-enrichment-registry.json) (`SHA-256: e84bd5c30f0e3e89541c43770d8a590a4645e9a793caaf1638c648c7a9e85b03`), [mnemonic-publication-history.json](../data/mnemonic-publication-history.json) (`40e418cc...`), [mnemonic-publication-seal.json](../data/mnemonic-publication-seal.json) (`3136be3e...`).
- **HTML thử nghiệm chính thức (`85` primary = `83/84 N5 + 2 N4`):** [Kanji_N5-N1_Workspace.html](../Kanji_N5-N1_Workspace.html)
  - Kích thước: `27.210.742` bytes · `SHA-256: 3548202a0d59e44e0ef3882ee34123d7fa608cfd303471fa79303b3a23dbc325`.
  - Độ phủ N5 cuối kỳ: **83/84 N5 đã xuất bản** (`4` từ `10.5b` + `20` Batch 1 + `20` Batch 2 + `20` Batch 3 + `19` Batch 4), cộng `2` chữ N4 từ `10.5b` (`休・聞`) = **85 primary**. Chữ **`無` (`kanji-7121`)** giữ nguyên trạng thái `needs-evidence` (`legacy-default`), cùng `12` revision v1 bị thay thế **không** xuất bản.
- **Kiểm thử & Evidence tổng hợp (`64/64` suites PASS):**
  - [artifact.json](evidence/phase10.5d1/n5-batches24-approved/artifact.json) · [release-quality-gates.json](evidence/phase10.5d1/n5-batches24-approved/release-quality-gates.json) · [batches24-browser-results.json](evidence/phase10.5d1/n5-batches24-approved/batches24-browser-results.json) · [validation-gates.json](evidence/phase10.5d1/batches-2-4-review/validation-gates.json).
  - `node tests/phase10-5d1-batches24-browser.cjs` (`10/10 PASS`, `0` console/page errors, `0` HTTP): kiểm tra trực tiếp cả 59 primary mới (`25` `shape-image` + `34` `component-association`), `4` anchor `mnemonic-association` (`友/又`, `南/十`, `左/工`, `前/月`), flag `variant` (`前` `月`/`刂`, `電` `雨`), multi-occurrence `三` (`一` × 3), biểu âm có nguồn `何` (`可/カ`), loại trừ biểu âm sai trên `語`/`気`, loại trừ `無` & 12 ID v1 cũ, desktop/mobile sáng/tối (`0` tràn ngang), và bảo toàn localStorage/FSRS/legacy/mẹo cá nhân/export-import.
  - 6 ảnh chụp đại diện đã rà soát trực quan trong [evidence/phase10.5d1/n5-batches24-approved/](evidence/phase10.5d1/n5-batches24-approved/): `1366-light-96FB-den.png` (`電`), `1366-light-4E09-san.png` (`三`), `1366-light-4F55-nani.png` (`何`), `1366-dark-524D-mae.png` (`前`), `390-light-534A-han.png` (`半`), `390-dark-4F55-nani.png` (`何`).
  - `python tests/run-dictionary-integration.py --with-mnemonic-engine` -> **`59/59 PASS`** (`0` fail, `0` pending; gồm deterministic `tests/rebuild.py`, `tests/mnemonic-catalog.py` `26/26`, `tests/mnemonic-browser.cjs`, `tests/mnemonic-engine.cjs`, `tests/mnemonic-approved-pack-browser.cjs`); ngoài ra `tests/phase10-5d1-n5-audit.py` (`10/10`), `tests/phase10-5d1-n5-batches24.py` (`7/7`), `tests/phase10-5c-mnemonic-ui-browser.cjs` (`16/16`) và `tests/phase10-5d1-batch1-browser.cjs` (`8/8`) đều **PASS**, kèm 3 CLI `--check`.
- **Bảo toàn & NOT RUN:** Release #0 & #1, `7.149` legacy IDs, 13 script đóng băng, FSRS, mẹo cá nhân, export/import/archive, canonical graph, nhãn JLPT và stable HTML (`086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6`) giữ nguyên vẹn. **NOT RUN:** bổ sung evidence cho `無` (`needs-evidence`), mở rộng N4–N1, thẩm định ngôn ngữ độc lập, đánh giá người học dài hạn, merge/deploy hoặc gọi external LLM API (`0`).
