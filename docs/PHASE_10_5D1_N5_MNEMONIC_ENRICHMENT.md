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
