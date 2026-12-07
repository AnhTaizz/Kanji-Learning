# Thống kê nguồn & Khối lượng biên tập N3 — Phase 10.5D.3 (Final Editorial Review)

- **Phạm vi N3:** `387` chữ (`381` candidate active trong 8 batch DAG gồm `348` `retained-v1` + `26` `edited-review` + `7` `resolved-needs-evidence`, cùng `6` giữ `needs-evidence`).
- **Bản v1 được bảo toàn bất biến trong `priorCandidates`:** `26` revision.
- **Thay đổi bản đã xuất bản:** `0` · **Phê duyệt tự động:** `0` · **External LLM API calls:** `0`.
- **Liên kết kiến thức N5–N4 đã duyệt:** `313/387` chữ N3 sử dụng ít nhất 1 thành phần N5-83 hoặc N4-166 đã xuất bản.

## Phân bố 8 batch review (`<= 50` chữ / batch)

| Batch | Manifest | Candidate active (+ v1 bảo toàn) | Trọng tâm |
| --- | --- | ---: | --- |
| `batch1` | `10.5d3-n3-batch1` | 47 (+8) | N3 Batch 1 — Nền tảng Tầng 0, Gợi hình & Cặp dễ nhầm cơ bản (47 chữ) |
| `batch2` | `10.5d3-n3-batch2` | 50 (+2) | N3 Batch 2 — Họ biểu âm N5–N4–N3 có nguồn kiểm chứng (50 chữ) |
| `batch3` | `10.5d3-n3-batch3` | 46 (+0) | N3 Batch 3 — Nhóm Nhân, Ngôn, Tâm & Thủ (46 chữ) |
| `batch4` | `10.5d3-n3-batch4` | 46 (+5) | N3 Batch 4 — Nhóm Thiên nhiên, Thủy, Mộc, Thổ, Hỏa & Nhật Nguyệt (46 chữ) |
| `batch5` | `10.5d3-n3-batch5` | 47 (+2) | N3 Batch 5 — Nhóm Di chuyển, Địa lý, Kiến trúc & Không gian (47 chữ) |
| `batch6` | `10.5d3-n3-batch6` | 47 (+0) | N3 Batch 6 — Nhóm Vật thể, Kinh tế, Công cụ & Thân thể (47 chữ) |
| `batch7` | `10.5d3-n3-batch7` | 49 (+6) | N3 Batch 7 — Nhóm Cấu tạo mở rộng, Họ chữ & Cặp dễ nhầm nâng cao (49 chữ) |
| `batch8` | `10.5d3-n3-batch8` | 49 (+3) | N3 Batch 8 — Nhóm Tầng 1–2 phụ thuộc sâu & Tổng hợp nâng cao (49 chữ) |

## Thống kê tái sử dụng nguồn & Phủ nét hợp nhất (`381` candidate active)

- Biên tập tái sử dụng từ legacy project (`data/mnemonics-curated.json` & `data/enrichment-batches/10.4-mnemonics-*.tsv`): **`247`** chữ.
- Biên tập tái sử dụng từ nguồn mở `licensed-kai` (CC BY 4.0, đối chiếu nghĩa Nhật KANJIDIC2 & nét KanjiVG): **`134`** chữ.
- Tỷ trọng loại candidate: `359` `component-association` + `22` `shape-image` (`19` `simple-glyph`, `3` `no-useful-decomposition`).
- Anchor `mnemonic-association`: `524` · Claim biểu âm nguồn N3 (`kanji-db-data` + `kanjium`): **`132/132`** claim trên trọn vẹn **`73/73`** chữ N3 (`0` claim bị kẹt ở `needs-evidence`).
- **Kiểm soát phủ nét hợp nhất (`component-association`):** `359` chữ có tổng hợp nét rời `3567/3634` (`overlapPairsCount: 9` chữ giao đúng 1 nét nối khớp tại ranh giới bộ thủ; `0` chữ lồng tập con).
- Phân loại audit 387 chữ: `retain: 0`, `format: 0`, `licensed-reuse: 122`, `editorial-rework: 237`, `shape-image: 22`, `needs-evidence: 6`.
