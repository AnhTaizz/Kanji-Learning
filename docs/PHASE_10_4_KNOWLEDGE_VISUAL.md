# Phase 10.4 — implementation checkpoints

Baseline: PR #14, `0f56f68c55d1cc6c083788c0b931e3c91f71db26`.
Branch: `feat/phase-10.4-knowledge-visual-learning`. Work is in progress; no merge or deployment.
Stacked draft: [PR #15](https://github.com/AnhTaizz/Kanji-Learning/pull/15), targeting the unchanged Phase 10.3 branch.

Current accepted checkpoint: 35 authored batches, with 1,375 new Vietnamese senses, 1,200 new mnemonic variants, 459 radical/component labels and topic curation for 675 Kanji. There are 234 contextual Hán Việt selections. The inventory audit is not a claim that every reading has received a complete contextual editorial review.

| Coverage | Present | Remaining |
| --- | ---: | ---: |
| Vietnamese lexical senses | 1,942 / 6,892 | 4,950 |
| Mnemonic variants | 1,473 / 7,149 | 5,676 |
| Kanji with three mnemonic variants | 491 / 2,383 | 1,892 |
| Radical Vietnamese labels | 212 / 214 | 2 |
| Named component Vietnamese labels | 313 / 383 | 70 |

Topic coverage is N5 84/84, N4 169/169, N3 387/387, N2 199/398 and N1 2/1,345. Missing labels without an exact Japanese dictionary literal/gloss remain explicit gaps; shape fragments receive no invented meanings.

`data/enrichment-manifest.json` records accepted authored batches, normalized TSV checksums and hashes of their exact dictionary inputs. `scripts/enrichment_batch.py` prepares inputs and accepts explicitly reviewed prose; it does not generate translations or mnemonic templates. Rebuilds reject duplicate targets, changed checksums, source drift and overwriting an existing translation. `data/enrichment-coverage.json` reports actual coverage and every remaining gap.

The legacy mnemonic review covers all 273 earlier variants. Its ledger retains the previous text for the 18 revisions and records stable identities. The separate review pass is LLM self-review, **not independent human linguistic review**. Additional authored variants and Vietnamese senses retain that limitation.

Hán Việt selections live in `data/hanviet-curated.json`. Pinned KANJIDIC2 inventories remain in evidence. External Hán Nôm references supply explicitly checked readings; Japanese new/old forms require Japanese semantic identity evidence. For example, 芸 in the Japanese artistic sense corresponds to 藝; the homographic plant character is a different use. These checks do not replace Unicode identities, canonical glyphs, occurrences or graph edges. Bibliographic references and reading facts are recorded; external dictionary definitions are not redistributed.

Primary readings, source alternatives, contextual compound readings, actual Vietnamese words and Japanese meanings are separate. Invalid earlier Nôm/homograph labels remain recoverable in evidence rather than becoming accepted teaching answers. Shape-only practice retains its legacy signature when a non-displayed reading hint changes. Reading-dependent exercises receive a new key; old schedules and events remain recoverable, without an implicit migration.

The latest review checks 100 additional existing polyphonic selections and four further characters. It retains exact source inventories with NFC normalization recorded, removes unsupported teaching alternatives such as Cuốc for 国 and Tuổi for 歳, and separates Xử/Xứ, Dị/Dịch and Giáng/Hàng by lexical context. For example, 処理 is Xử lý, 住処 is Trú xứ, 容易 is Dung dị, 貿易 is Mậu dịch and 降服 is Hàng phục; these labels are not substitutes for Vietnamese translations of the Japanese senses.

`data/hanviet-practice-compatibility.json` retains the reading evidence versions already published at `6a69bfe`. Regression tests load that exact historical engine and compare every unchanged question/answer signature. A source note alone does not retire a schedule; corrected answers receive different signatures. Old metadata, schedules and events remain recoverable without automatic writes or migration.

The new Word workspace replaces the narrow drawer for learner navigation. The shared history stores the selected word/Kanji, detail tab, filters, vocabulary query, scroll, graph occurrence, expansion and camera. New content begins at the top; Back restores the saved view. Category facets hide empty groups unless selected or the full catalog is requested. The 214-radical catalog remains separate and complete.

Validation is recorded per run. `tests/phase10-4-data.cjs` checks overlays, source preservation, coverage, identities and schedule compatibility. `tests/phase10-4-browser.cjs` opens the actual offline HTML in an isolated context, exercises navigation and captures ten views at 1366×768, 1920×1080 and 390×844 in both themes. Screenshot capture alone is not visual approval; images must be inspected separately. Existing nine data, seventeen API and seventeen browser suites remain required.

The published checkpoint passes **45/45 suites**: 9 data (including deterministic offline rebuild), 17 API, 17 browser and 2 Phase 10.4 regression suites. [Complete results](evidence/phase10.4/quality-gates-data-api-browser-enrichment.json) and the separate [visual self-review](evidence/phase10.4/visual-review.json) include 60 original screenshots and six contact sheets. The first full inspection found and led to fixing stale graph-mode captures and an initially offscreen mobile DNA root. In this subsequent run, all PNG hashes were compared: 53 were byte-identical to reviewed images and all seven changed images were inspected at full resolution. Mouse traces in handwriting screenshots come from canonical source shapes; they do not measure real handwriting accuracy. Physical touch/stylus, screen reader, Firefox/WebKit and independent human linguistic review were not run.

The same run includes the separately committed Graph Related change `083864e`. Eight additional offline captures were inspected: Related for 試 (direct labels 言/式) on desktop/mobile in both themes, plus Word views for 処理, 住処, 容易 and 貿易. 処理 and 容易 now have authored Vietnamese senses, with permanent API/browser regression coverage; the engineering sense of 降伏 is kept separate from surrender, with a [Japanese terminology cross-check](evidence/phase10.4/supplemental/technical-sense-review.json). Their results and image hashes are in [supplemental review](evidence/phase10.4/supplemental/visual-review.json).

Remaining work includes the full sense/mnemonic backlog, broader topic/component curation and outstanding global Hán Việt cases. Consult generated coverage instead of treating a checkpoint as completion. Validation and image review results are recorded with the evidence for each checkpoint.
