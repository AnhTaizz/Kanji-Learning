# Phase 10.5D.1 — N5 Mnemonic Content Enrichment & Batch 1 Editorial Finalization

- **Baseline:** PR #23 (`6be4d979c7cd31fb794e6427f468f29d1bcbf2a6` trên `origin/main`, 2.439 tracked files khớp approved head `1b787ba`, `catalogVersion: 10.5b-approved-1`).
- **Worktree & Nhánh:** `.work/phase105d1`, nhánh `feat/phase-10.5d1-n5-mnemonic-enrichment` ([Draft PR #24](https://github.com/AnhTaizz/Kanji-Learning/pull/24)).
- **Trạng thái hiện tại:** Đã hoàn tất **Batch 1 Editorial Finalization** (14 giữ nguyên + 6 biên tập mới, bảo toàn đủ 6 revision v1 cũ) và tích hợp khả năng kiểm định qua pipeline catalog chính thức với **0 owner approval ghi sẵn** và **0 publication thật**.

## 1. Deliverables

- **Bảng Owner Content Review cuối cùng (20 chữ Batch 1):** [OWNER_REVIEW_BATCH1_20.md](research/phase10.5d1/OWNER_REVIEW_BATCH1_20.md) · [n5-batch1-candidates.json](research/phase10.5d1/n5-batch1-candidates.json)
  - **14 chữ giữ nguyên từ bản Batch 1 đầu:** `木・人・山・火・川・水・中・見・名・天・東・時・校・話`.
  - **6 bản biên tập mới (content-derived ID mới, provenance & modification notice đầy đủ, bảo toàn revision cũ):** `日・月・男・国・分・間`.
- **Enrichment Manifest tách khỏi pilot lịch sử:** [n5-batch1-enrichment-manifest.json](research/phase10.5d1/n5-batch1-enrichment-manifest.json)
- **Báo cáo khả năng tích hợp Batch vào Catalog:** [ENRICHMENT_COMPATIBILITY_REPORT.md](research/phase10.5d1/ENRICHMENT_COMPATIBILITY_REPORT.md)
- **Thay đổi tối thiểu ở Catalog Engine:** [mnemonic_catalog.py](../scripts/mnemonic_catalog.py) (`register_source_map`, tham số tùy chọn `enrichment=None` và CLI `--check --enrichment <path>` — giữ nguyên từng byte đầu ra khi `enrichment=None`).
- **D1 — Audit 84 Kanji N5:** [N5_AUDIT_84.md](research/phase10.5d1/N5_AUDIT_84.md) · [n5-audit-84.json](research/phase10.5d1/n5-audit-84.json)
- **D2 — Thứ tự phụ thuộc học tập (3 tầng, `assumesLearnerMastery: false`):** [N5_DEPENDENCY_ORDER.md](research/phase10.5d1/N5_DEPENDENCY_ORDER.md) · [n5-dependency-order.json](research/phase10.5d1/n5-dependency-order.json)
- **Generator xác định & Nguồn khóa sạch:** [mnemonic_n5_audit.py](../scripts/mnemonic_n5_audit.py), [n5-editorial-batch1.json](research/phase10.5d1/n5-editorial-batch1.json), [n5-source-extracts.json](research/phase10.5d1/n5-source-extracts.json)
- **Thống kê tái sử dụng & workload:** [workload-stats.json](research/phase10.5d1/workload-stats.json)

## 2. Thống kê phân loại 84 chữ N5 & mức độ tái sử dụng sau Finalization

| Phân loại | Toàn bộ 84 N5 | Trong Batch 1 | Còn lại sau Batch 1 | Chi tiết Batch 1 |
| --- | ---: | ---: | ---: | --- |
| `retain` | 4 | 0 | 0 | `本・聞・読・休` (đã duyệt ở `10.5b-approved-1`) |
| `format` | 0 | 0 | 0 | `0/252` bản legacy N5 đạt target anchor chỉ bằng NFC/khoảng trắng |
| `shape-image` | 26 | 8 | 18 | `4` giữ nguyên pilot (`木・人・山・水`) + `2` dẫn xuất từ pilot (`日・月`) + `2` dẫn xuất legacy (`火・川`) |
| `licensed-reuse` | 20 | 5 | 15 | `2` giữ nguyên (`名・校`) + `3` biên tập mới từ Kai CC BY 4.0 (`男・国・分`) |
| `editorial-rework` | 20 | 7 | 13 | `6` giữ nguyên (`中・見・天・東・時・話`) + `1` biên tập mới từ legacy (`間`) |
| `needs-evidence` | 14 | 0 | 14 | Có nhóm chưa gán nhãn / `variant` / `partial` hoặc thiếu nghĩa Việt nguồn |
| **Tổng** | **84** | **20** | **60** | `14` giữ nguyên · `6` biên tập mới · `6` rev v1 cũ được bảo toàn |

## 3. Kiểm thử & Bảo toàn

- **Post-merge integrity baseline:** [post-merge-integrity.json](evidence/phase10.5d1/post-merge-integrity.json) — PASS toàn bộ.
- **Validation cuối cùng ([validation-gates.json](evidence/phase10.5d1/validation-gates.json)):**
  - `python scripts/mnemonic_n5_audit.py --check` PASS (deterministic, tích hợp luôn `build_catalog(..., enrichment=manifest)`).
  - `python scripts/mnemonic_catalog.py --check` PASS (baseline 4 tệp sinh không đổi từng byte).
  - `python scripts/mnemonic_catalog.py --check --enrichment docs/research/phase10.5d1/n5-batch1-enrichment-manifest.json` PASS (`20/20` candidate + `6` rev cũ hợp lệ trong catalog; `published` giữ nguyên `6` primary thật).
  - `python tests/phase10-5d1-n5-audit.py` PASS — bao gồm **isolated synthetic publication fixture** cho đủ 20 chữ Batch 1 (`6 + 20 = 26` primary, append-only ledger/seal, zero rò rỉ v1/candidate) và negative gates (reject thiếu owner approval, sai checksum, license không hợp lệ, N2 scope creep, thay đổi preference không qua release).
  - `tests/mnemonic-catalog.py` (26/26), `tests/dictionary-integration.py` (6/6), `node tests/mnemonic-engine.cjs` (8/8), `node tests/mnemonic-browser.cjs` (8/8), `node tests/mnemonic-approved-pack-browser.cjs` (16/16), `node tests/phase10-5c-mnemonic-ui-browser.cjs` (16/16), `python tests/rebuild.py` (deterministic offline rebuild).
- **Bảo toàn:** `data/*`, `Kanji_N5-N1_Workspace.html`, 6 primary đã duyệt, 7.149 legacy IDs, ledger/seal, 13 script đóng băng, FSRS, personal choices, canonical graph, nhãn JLPT và stable HTML `v0.10.4.1` nguyên vẹn.
- **NOT RUN:** Owner phê duyệt/xuất bản nội dung thật, xử lý 60 chữ N5 còn lại hoặc N4–N1, đánh giá hiệu quả ghi nhớ trên người học thật, thẩm định ngôn ngữ độc lập và gọi external LLM API (`0` calls).

Giữ PR #24 ở trạng thái **Draft** và dừng tại **Owner Content Review** cho [OWNER_REVIEW_BATCH1_20.md](research/phase10.5d1/OWNER_REVIEW_BATCH1_20.md). Không merge, không deploy, không mở rộng batch tiếp theo hay N4.
