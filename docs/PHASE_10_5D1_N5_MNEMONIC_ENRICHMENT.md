# Phase 10.5D.1 — N5 Mnemonic Content Enrichment

- **Baseline:** PR #23 (`6be4d979c7cd31fb794e6427f468f29d1bcbf2a6` trên `origin/main`, 2.439 tracked files khớp approved head `1b787ba`, `catalogVersion: 10.5b-approved-1`).
- **Worktree độc lập:** `.work/phase105d1`, nhánh `feat/phase-10.5d1-n5-mnemonic-enrichment`.
- **Mục tiêu:** Rà soát đầy đủ **84 Kanji N5**, sắp xếp thứ tự phụ thuộc học tập D2, và chuẩn bị **Batch 1 gồm 20 candidate** chất lượng cao để owner duyệt nội dung mà không chỉnh sửa engine, giao diện, `data/*`, ledger/seal hay tự xuất bản.

## 1. Deliverables

- **Generator xác định ([mnemonic_n5_audit.py](../scripts/mnemonic_n5_audit.py)):** Sinh và kiểm tra deterministically (`--build` / `--check`) toàn bộ hồ sơ audit, thứ tự D2, Batch 1 và thống kê workload; tái sử dụng trực tiếp validator của [mnemonic_catalog.py](../scripts/mnemonic_catalog.py).
- **Dữ liệu nguồn đã khóa cho N5 ([n5-source-extracts.json](research/phase10.5d1/n5-source-extracts.json)):** Trích lọc các bản ghi có license sạch (`licensed-kai` CC BY 4.0, `kanji-db-data` CC BY-SA 4.0, `kanjium` CC BY-SA 4.0) khớp SHA-256 với [source-lock.json](research/phase10.5a/source-lock.json); loại bỏ các nguồn chưa rõ license (`edrdg-phonetics`, `wanikani-userscripts`, `makemeahanzi`).
- **D1 — Audit 84 Kanji N5 ([N5_AUDIT_84.md](research/phase10.5d1/N5_AUDIT_84.md) · [n5-audit-84.json](research/phase10.5d1/n5-audit-84.json)):** Dossier đầy đủ 84 chữ (Hán Việt, nghĩa Việt, On/Kun, cấu tạo trực tiếp/lồng nhau, thành phần học trước với `assumesLearnerMastery: false`, 3 bản legacy, pilot, Kai reference, quan hệ hình thể/biểu âm có nguồn và khoảng trống evidence).
- **D2 — Thứ tự phụ thuộc học tập ([N5_DEPENDENCY_ORDER.md](research/phase10.5d1/N5_DEPENDENCY_ORDER.md) · [n5-dependency-order.json](research/phase10.5d1/n5-dependency-order.json)):** Sắp xếp topo qua **3 tầng** (`49` tầng 0 → `32` tầng 1 → `3` tầng 2) dựa trên thành phần N5 không `partial` trong KanjiVG, ưu tiên chữ đơn và thành phần dùng nhiều trước; không thay đổi canonical graph hay nhãn JLPT.
- **D3/D4 — Batch 1 (20 chữ N5) & Bảng Owner Review ([OWNER_REVIEW_BATCH1_20.md](research/phase10.5d1/OWNER_REVIEW_BATCH1_20.md) · [n5-batch1-candidates.json](research/phase10.5d1/n5-batch1-candidates.json)):** 20 candidate ở trạng thái `candidate` (`authority: assistant-screening`, `decisionRef: ""`), không trùng 6 chữ đã duyệt (`休・聞・読・明・問・本`).
- **Thống kê tái sử dụng & workload ([workload-stats.json](research/phase10.5d1/workload-stats.json)):** Chi tiết mức độ tái sử dụng và phần N5 còn lại (`60` chữ chưa đưa vào batch).

## 2. Thống kê phân loại 84 chữ N5 & Workload thực tế

| Phân loại | Toàn bộ 84 N5 | Trong Batch 1 | Còn lại sau Batch 1 | Ghi chú tái sử dụng / nguồn |
| --- | ---: | ---: | ---: | --- |
| `retain` | 4 | 0 | 0 | `本・聞・読・休` (đã duyệt ở `10.5b-approved-1`) |
| `format` | 0 | 0 | 0 | 0/252 bản legacy N5 đạt target anchor bằng chuẩn hóa NFC/khoảng trắng |
| `shape-image` | 26 | 8 | 18 | 6 tái sử dụng nguyên văn `phase105a-pilot` (`日・木・人・月・山・水`) + 2 dẫn xuất legacy (`火・川`) |
| `licensed-reuse` | 20 | 5 | 15 | 57/84 chữ N5 có Kai CC BY 4.0; Batch 1 gồm `国・分・名・男・校` |
| `editorial-rework` | 20 | 7 | 13 | Dẫn xuất legacy rút gọn + anchor chuẩn (`中・見・天・東・時・間・話`) |
| `needs-evidence` | 14 | 0 | 14 | Có nhóm chưa gán nhãn / `variant` / `partial` hoặc thiếu nghĩa Việt |
| **Tổng** | **84** | **20** | **60** | `externalLlmApiCalls: 0`, `autoApprovedCount: 0`, `publishedChangesCount: 0` |

## 3. Kiểm thử & Bảo toàn (D5)

- **Post-merge integrity:** `mnemonic_catalog.py --check`, `dictionary-integration.py` (6/6), `mnemonic-catalog.py` (26/26), `mnemonic-engine.cjs` (8/8), `mnemonic-approved-pack-browser.cjs` (16/16), `phase10-5c-mnemonic-ui-browser.cjs` (16/16) — [post-merge-integrity.json](evidence/phase10.5d1/post-merge-integrity.json).
- **Phase 10.5D.1 suite & Determinism:** `python scripts/mnemonic_n5_audit.py --check` PASS; `python tests/phase10-5d1-n5-audit.py` kiểm tra đủ 84 dossier, D2 DAG không chu trình, `assumesLearnerMastery=false`, toàn bộ 20 candidate đạt `validate_item` + `primary_eligible(..., publishing=False)`, không tự phê duyệt/xuất bản, và giữ nguyên `data/*`, `Kanji_N5-N1_Workspace.html`, 7.149 legacy IDs, ledger/seal, 6 primary, 13 script đóng băng và FSRS.
- **Regression & Rebuild:** `tests/rebuild.py`, `tests/mnemonic-catalog.py`, `tests/dictionary-integration.py`, `tests/mnemonic-engine.cjs`, `tests/mnemonic-browser.cjs`, `tests/mnemonic-approved-pack-browser.cjs`, `tests/phase10-5c-mnemonic-ui-browser.cjs` — xem [validation-gates.json](evidence/phase10.5d1/validation-gates.json).
- **NOT RUN:** Chấm duyệt nội dung từ owner, mở rộng batch N5 còn lại (60 chữ) hoặc N4–N1, đánh giá hiệu quả ghi nhớ trên người học thật, thẩm định ngôn ngữ độc lập và gọi external LLM API (`0` calls).

Dừng tại bước **Owner Content Review** cho [OWNER_REVIEW_BATCH1_20.md](research/phase10.5d1/OWNER_REVIEW_BATCH1_20.md). Chưa tự phê duyệt, chưa xuất bản, chưa merge, chưa xóa branch và chưa triển khai bước tiếp theo.
