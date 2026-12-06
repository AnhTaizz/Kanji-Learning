# Thống kê nguồn & Khối lượng biên tập N4 — Phase 10.5D.2

- **Phạm vi N4:** `169` chữ (`2` đã xuất bản `問・明`, `164` candidate mới trong 5 batch gồm `129` `retained-v1` + `33` `edited-review` + `2` `resolved-needs-evidence`, và `3` giữ `needs-evidence`).
- **Bản v1 được bảo toàn bất biến trong manifest:** `33` revision.
- **Thay đổi bản đã xuất bản:** `0` · **Phê duyệt tự động:** `0` · **External LLM API calls:** `0`.
- **Liên kết kiến thức N5-83:** `106/169` chữ N4 sử dụng ít nhất 1 thành phần N5 đã xuất bản.

## Phân bố theo 5 batch review

| Batch | Manifest | Số chữ | Trọng tâm |
| --- | --- | ---: | --- |
| `batch1` | `10.5d2-n4-batch1` | 33 | N4 Batch 1 — Nền tảng tầng 0 (11 chữ đơn 0-thành-phần + 6 gợi hình <=6 nét + 16 nền tảng N4) |
| `batch2` | `10.5d2-n4-batch2` | 33 | N4 Batch 2 — Họ biểu âm có nguồn (19 chữ) & tổ hợp N5 nền tảng (14 chữ) |
| `batch3` | `10.5d2-n4-batch3` | 33 | N4 Batch 3 — Tổ hợp tầng 0 mở rộng (33 chữ) |
| `batch4` | `10.5d2-n4-batch4` | 33 | N4 Batch 4 — Chữ tầng 1 & đa vị trí N5+N4 (33 chữ) |
| `batch5` | `10.5d2-n4-batch5` | 32 | N4 Batch 5 — Chữ tầng 1 hoàn thiện & tầng 2 phụ thuộc sâu (30 chữ) |

## Thống kê tái sử dụng nguồn (`164` candidate mới)

- Biên tập tái sử dụng từ legacy project (`data/mnemonics-curated.json` & `data/enrichment-batches/10.4-mnemonics-001..004.tsv`): **`77`** chữ.
- Biên tập tái sử dụng từ nguồn mở `licensed-kai` (CC BY 4.0, đối chiếu nghĩa Nhật KANJIDIC2 & nét KanjiVG): **`87`** chữ.
- Tỷ trọng loại candidate: `147` `component-association` + `17` `shape-image`.
- Anchor `mnemonic-association`: `105` · Claim biểu âm nguồn N4 (`kanji-db-data` + `kanjium`): `31` claim trên `19` chữ (loại trừ `問` đã xuất bản và `飯` giữ ở `needs-evidence`).
