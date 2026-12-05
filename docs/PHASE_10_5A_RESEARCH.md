# Phase 10.5A — Data-first mnemonic research

Owner calibration follow-up: [Post-10.5A shape-first review](POST_10_5A_CALIBRATION.md) supersedes the retention-quality interpretation below. The original 50 proposals and measured routes remain frozen evidence. In particular, “37 without new prose” and the conditional 801-case scenario do not estimate shape-primary success under the corrected rubric.

Baseline: `origin/main` and annotated tag `v0.10.4` resolve to `6bc116558ddc0cf4236d5c47047a9315e0ec988d`. Research started on a new branch and clean isolated worktree. Production knowledge, generated HTML, glyph/occurrence evidence, progress and FSRS code are unchanged. This phase delivers evidence and a design; nothing below authorizes automatic replacement of learner content.

## Findings

The useful first step is retention and explicit anchor annotation, followed by selective editing. Coverage of 7,149 variants does not establish learning quality. Only 30 existing variants qualify for the narrowly defined automatic formatting preview. The broader pilot needs reviewed anchor spans; it cannot be reproduced safely by a global synonym replacement rule.

No researched external source supplies a verified Vietnamese mnemonic pack for all 2,383 Japanese Kanji. Kai Hanzi offers useful Vietnamese prose at 443 exact canonical literals, but Chinese teaching meanings and splits require Japanese checks. Japanese phonetic datasets are more useful for optional, qualified hints than for complete mnemonic stories. No source justifies silently replacing the canonical KanjiVG tree or treating a story as etymology.

Artifacts:

- [Pinned source manifest](research/phase10.5a/source-lock.json), [inventory](research/phase10.5a/results/source-inventory.json), [2,383-row coverage matrix](research/phase10.5a/results/source-coverage.json), [attribution and reuse boundaries](research/phase10.5a/ATTRIBUTION.md).
- [All 7,149 audited variants](research/phase10.5a/results/mnemonic-audit.json), [summary](research/phase10.5a/results/audit-summary.json), [prioritized review queue](research/phase10.5a/results/review-queue.json), [manual triage of unresolved references](research/phase10.5a/reference-review.json).
- [50-case readable comparison](research/phase10.5a/results/PILOT_COMPARISON.md), [complete pilot evidence](research/phase10.5a/results/pilot-comparison.json), [review inputs](research/phase10.5a/pilot-review.json), [selection](research/phase10.5a/pilot-selection.json).
- [Proposed data model and invariants](research/phase10.5a/proposed-model.json), [reproducibility proof](research/phase10.5a/results/validation.json).

## Sources and measured coverage

Observed 2026-12-04. Every selected external file was acquired and checked against a pinned Git blob, where available, and SHA-256. The EDRDG page has no commit API: its captured bytes, response metadata and digest identify the observation. Raw downloads remain ignored in `.work`; reproducing analysis requires the explicit acquisition command below. No external source code is executed.

“Exact” means the same Unicode character in the selected files, without simplified/traditional mapping, NFKC or glyph substitution. “Components agree” means all declared non-self component labels have full occurrences or explicit source-original variant labels within the selected Japanese glyph. It does **not** establish tree topology, completeness, semantic role, historical identity or Japanese meaning equivalence.

| Source / selected scope | Exact / 2,383 | Components agree | Vietnamese mnemonics | License and decision |
| --- | ---: | ---: | ---: | --- |
| [uball/kanji-db-data](https://github.com/uball/kanji-db-data/tree/a0ca332b153a7538d1f8fd93d515dea4088e87f6), phonetic-series TSV | 660 | 642 | 0 | CC BY-SA 4.0; selected relationship facts may support hints after row checks and upstream attribution. |
| [Kai Hanzi](https://github.com/binhbuithithanh/hanzi-sino-vietnamese/tree/49e5d28ce44ae737bcfc8c1de8f1b26cfdf6dbbd), characters JSON | 443 | 287 | 443 | CC BY 4.0; attribution/change notices required. Six pilot texts selected after Japanese scope checks. |
| [Keisei](https://github.com/mwil/wanikani-userscripts/tree/1b7ef5fa6d0114d0dc41fc8db6185c8cb74b4ca1), composition tables | 2,381 | 1,074 | 0 | GPL 3.0 repository; embedded third-party/WaniKani fields not blanket-cleared. Research only. |
| [Make Me a Hanzi](https://github.com/skishore/makemeahanzi/tree/bddc96d41bef78427ed0e034e9f7e31d71fd1b92), dictionary only | 2,115 | 1,364 | 0 | Dictionary LGPL 3.0-or-later; graphics separately Arphic Public License. No graphics acquired or production reuse. |
| [Kanjium](https://github.com/mifunetoshiro/kanjium/tree/9ebca4589565c696e7c39e089e2e928ad65f678c), selected text tables | 2,383 | 898 | 0 | CC BY-SA 4.0 selected tables with EDRDG/Uros O. credit and explicit upstream exceptions; no origin images/fonts used. |
| [EDRDG/Jim Breen phonetics](https://www.edrdg.org/~jwb/kanjiphonetics/) | 428 | 303 | 0 | No explicit grant for this Hamilton-derived table observed. Reference-only; permission clarification needed before redistribution. |
| Existing pinned KanjiVG | 2,383 | canonical physical evidence | 0 | CC BY-SA 3.0; project adaptations 4.0. Preserve occurrence context and partial/variant flags. |
| Existing pinned KANJIDIC2 | 2,383 | not a decomposition source | 0 | CC BY-SA 4.0; Japanese meanings/readings, not Vietnamese mnemonic prose. |

Full revisions, selected paths, original license files, locators and hashes are recorded in the machine inventory. Existing KanjiVG revision is `9b39713b8901dbd8ac7fc69d27935168e3e44553`; KANJIDIC2 is `2026-334` / 2026-11-30. The EDRDG HTML SHA-256 is `984261f755a2077501552e50e6da6dd47e8d75e6f049cdfac40784974b733587`, Last-Modified 2022-01-08. The page credits Natalie Hamilton / *The Kanji Code* for numbering and names. The [general EDRDG dictionary license](https://www.edrdg.org/edrdg/licence.html) does not explicitly clear that table; no creative English names or table text are installed in the application or pilot prose.

For Keisei, Make Me a Hanzi and EDRDG, the published matrix retains canonical coverage and computed concordance counts/booleans, withholding the external relation labels. EDRDG group mappings are also withheld. Exact-source relationship inspection is reproducible locally from the explicitly fetched cache; the report does not redistribute those relationship tables under ambiguous or mixed terms.

Availability/quality details:

- Kai's actual file contains **768** characters, despite stale repository descriptions mentioning fewer. Exact-match counts come from file contents, not marketing metadata. Its Vietnamese mnemonics are Chinese-oriented pedagogical associations; pinyin is never Japanese On/Kun. 287 physically concordant decompositions are a screening result, not 287 accepted stories.
- Keisei has 2,945 records, including 471 `unprocessed`, 449 `unknown`, and source comments explicitly describing some readings as unsourced (e.g. 是). Preserve those qualifications. Its semantic/phonetic fields are source claims, not automatic “verified” facts.
- Make Me a Hanzi has 9,574 records. IDS can be incomplete (`？`), Chinese etymology annotations need Japanese corroboration, and its graphics follow PRC stroke order. Neither IDS nor glyphs replace project KanjiVG occurrences.
- Uball's selected phonetic table has 5,743 rows; coverage here is that table, not its entire broader database. Kanjium has 6,813 selected dictionary rows. Upstream overlap means agreement is not necessarily independent corroboration.
- EDRDG parses into **130 standard + 20 rhyming groups**. Rhyming remains distinct from a standard same-reading series. An omitted closing table row in the captured HTML is explicitly handled and regression-tested.
- Source-reading overlap is measured only where Japanese readings are parsed (uball, Keisei, Kanjium); the other three matrix fields are `null`, not evidence of zero agreement. Literal overlap alone never proves a phonetic role. Pilot hints additionally require a source relationship claim, physical occurrence, and shared source/component/target Japanese On reading.

## Read-only audit

The audit reads the **actually shipped** `mnemonicVariantsDataset` from offline HTML and the pinned canonical bundle. Every stable ID and original text is retained in its report. All three existing kinds have 2,383 variants each. Counts by project JLPT label: N5 252, N4 507, N3 1,161, N2 1,194, N1 4,035. These labels describe the current project dataset.

| Indicator | Measured result |
| --- | ---: |
| Variants / Kanji | 7,149 / 2,383 |
| Length in Unicode code points: min / median / p90 / p95 / max | 18 / 51 / 74 / 81 / 130 |
| Length ≤60 / 61–100 / 101–150 / >150 | 5,061 / 2,039 / 49 / 0 |
| Target literal appears anywhere in text | 2,249 |
| At least one supported physical-component reference | 2,315 |
| Vietnamese concept + parenthesized single-character anchor | 2 |
| At least one listed mechanical phrase | 2,239 |
| Unresolved-by-glyph references needing context review | 17 |
| No literal target-concept token overlap | 1,853 |
| Safe formatting previews change text | 30 |
| Automatic retention **indicators**, not approvals | 3,741 |
| Exact duplicate groups / character-masked template groups | 0 / 1 |
| Near-duplicate pairs / candidate pairs examined | 14 / 28,935 |

Mechanical phrase occurrences: `tưởng tượng` 2,181; `các nét` 105; `đứng cạnh` 72; `bên trái` 41; `bên phải` 39; `nhìn như` 10; `gợi nhớ` 2. A phrase can be appropriate in context; its presence does not automatically reject a variant. Conversely, short text and literal overlap can still conceal a weak analogy.

Meaning mismatch uses only Vietnamese token overlap with the target labels, after a small stop list. Synonyms, metaphor and context cause false positives. It cannot detect many plausible-sounding semantic errors. There is **no automated linguistic approval** or independent linguistic reviewer claim. Word counts are whitespace counts, not Vietnamese morphological segmentation. Near duplicates use word-trigram Jaccard ≥0.60 with deterministic blocking; cross-Kanji matching is non-exhaustive. The report records the method and all detected pairs.

Queue priority: 5 for unresolved reference, 2 for a listed mechanical phrase, 2 for >180 code points, 1 for absent literal target-concept overlap; descending score, then N5→N1, then stable ID. No current text exceeds 180. This is a reproducible review order, not a quality score. A future editorial pass can process N5/N4 as its first separate checkpoint.

All 17 unresolved-reference variants were additionally triaged in [reference-review.json](research/phase10.5a/reference-review.json): 12 are contrast references, one is a lexical reference, two already qualify a partial shape, and two need closer review of an unqualified/weak physical association (大, 繊). For example 未 mentioning 末 is intentional comparison; 水 in 水蒸気 is lexical, not a whole component claim in 蒸. No production correction was made. Unsupported-by-selected-glyph is not equivalent to linguistically false.

The normalizer only applies NFC/whitespace and brackets an **already present exact Vietnamese label + bare character**. It neither adds a missing target nor changes wording, infers a synonym, converts a compound, or accepts a mnemonic. Thus `người 亻` can become `người (亻)` with explicit source variant evidence; generic prose cannot acquire an invented semantic anchor.

## Pilot: 50 selected Kanji, separate from production

Ten characters per project level N5–N1, deliberately selected for simple shapes, complex forms, pictographic associations, compounds, proposed phonetic/semantic roles, ambiguity and source disagreement. Includes 休, 読, 指 and 旅, plus 末/未, 畑/峠, 鬱, 剝 and supplementary-plane 𠮟. This is a purposive stress sample, **not a random population sample**. Each row has original primary, automatic-format preview, external candidate or explicit absence, proposed best, reasons/limits, source locators and physical evidence.

| Proposed route | Cases | What remains necessary |
| --- | ---: | --- |
| Retain existing prose, add reviewed target anchor, apply safe formatting | 27 | Explicit span approval; these are not 27 fully automatic semantic annotations. Many select the existing visual variant instead of component-story. |
| Reuse unchanged Kai Vietnamese text | 6 | Attribution and final Japanese/editorial review; do not transfer Chinese dictionary meanings. |
| Owner-supplied example | 4 | Review for production use; these are 休, 読, 聞, 諧. |
| Selective new assistant editorial draft | 13 | Owner/human linguistic review; a human editor could do the same work without an LLM. |

Examples of decisions:

- **休:** owner text “Người (亻) tựa vào cây (木) để nghỉ ngơi (休).” Full contextual occurrences support 亻/木. This is a learning association, not a historical assertion.
- **読:** owner text “Đọc (読) lời (言) rao bán (売) hàng.” 言/売 are physical anchors; the story does not establish 売 as a semantic role or historical origin. Keisei's relationship claim and 讀 link stay separate.
- **指:** new pilot draft “Tay (扌) chỉ đúng ý (旨) bằng ngón tay (指).” The physical 扌/旨 anchors and Japanese meaning labels are available; “ý” is an association and requires editorial acceptance. It does not turn the source phonetic role into semantic etymology.
- **旅:** retain the existing visual sentence, adding an approved target span: “Bạn gấp bản đồ bỏ vào túi, kéo vali bắt đầu chuyến đi xa (旅).” No invented whole-person component is inferred from the right fragment. Kai's flag association is shown but not selected because its teaching split does not fully match the selected source occurrences.
- **病 / 根:** reject external explanations presenting 丙 as “lửa” or 艮 as “chắc bền” as if they were verified Japanese component meanings. **慢:** prefer the target's current Japanese arrogance association; a Chinese-oriented slow story is not automatically wrong in every Japanese context, but is unsuitable as the proposed primary here. **好:** prefer “thích” to a generic “tốt đẹp” story for this learning target.

Fifteen pilot characters also have optional fixed-template phonetic hints with qualified evidence. These are separate from the primary stories and do not count as additional accepted mnemonic prose.

**Measured workload:** 37 pilot cases need no new LLM-written prose; 27 of those still require manual anchor annotations and all routes require review. Thirteen new prose drafts were written by this coding assistant. All 50 selections/reasons were reviewed by the assistant, so this is not a zero-LLM-token or independent human-only experiment. External LLM API calls: **0**. Cases that intrinsically require an LLM rather than a human editor: **0**.

For capacity discussion only, applying the per-level pilot new-prose counts (N5 0/10, N4 4/10, N3 3/10, N2 2/10, N1 4/10) to the actual level sizes yields about **801 editorial cases**. This is an unvalidated conditional scenario, **not an estimate of true population rewrite incidence or a commitment to 801 LLM calls**. The selected sample is too small and biased to establish that. No billing-token budget or token-saving percentage is fabricated. Before booking a larger editorial workload, review a randomized stratified sample and measure accepted candidates, retries, reviewer time and actual metered tokens where available. Batch multiple independent candidate records when appropriate; do not regenerate already accepted prose or force three versions.

## Proposed architecture and compatibility

The [machine-readable model](research/phase10.5a/proposed-model.json) describes field types/cardinalities, relationship-specific evidence and invariants. It is a design contract, not an implemented runtime schema or a JSON Schema validator.

1. Keep an immutable catalog containing every existing mnemonic ID, original revision and legacy order. A Kanji has zero or one preferred primary and optional hints; there is no required total count. New prose gets a new identity; revisions and superseded originals remain resolvable.
2. Review retention before normalization. Store explicit concept spans and evidence. Formatting is a reversible preview with rule version, base ID and operations, never a silent content rewrite. No synonym or role inference from substring matching.
3. Gate external reuse by exact selected-file license, attribution, transformation notice, Japanese target meaning and selected-glyph compatibility. Keep conflicts and Chinese-only references labeled. Physically agreeing components are insufficient for semantic acceptance.
4. Store mnemonic association, physical component, semantic relationship, phonetic relationship, historical etymology and Hán Việt association as **six distinct types**. Each has its own evidence/review status. A story, phonetic coincidence or graph occurrence cannot upgrade another type. Structured hints use fixed templates over qualified source assertions, never invented roles.
5. Route unresolved prose to a selective human/LLM editorial queue with a compact evidence packet, original candidate IDs and rejection reasons. Cache approved results by source/content/rule revisions. Never call an API or publish candidates merely to achieve coverage.

Current `scripts/mnemonic_data.py` requires exactly three kinds; future 10.5B would relax this in a new pack/adapter while retaining the entire legacy catalog. `scripts/comparison-ui.js` resolves `selectedMnemonicId`, then `selectedMnemonicIndex`; the fallback must map through **frozen legacy order**, not a filtered new primary/hint list. Existing explicit selections resolve to their old text until the learner chooses an upgrade. `personalMnemonicVi` keeps precedence; `mnemonicHistoryVi`, notes, unknown records/metadata and exports remain recoverable. No localStorage deletion or implicit progress migration is acceptable.

FSRS schedules/history, archive records and graded question/answer/context identities remain unchanged. A later genuine graded-content change needs a separate recoverable version policy, not silent replacement or history deletion. Graph physical occurrence IDs, source evidence and variant/partial flags remain independent of editorial display anchors. Browser regressions for ID/index fallback, personal precedence, export/import and FSRS preservation are prerequisites for a future adapter, not claims demonstrated by this research-only prototype.

## Proposed Phase 10.5B implementation checkpoints

1. Owner reviews this research, license boundaries and pilot. Resolve permission ambiguity or exclude the source. Sample the full corpus randomly by level to calibrate editorial workload; review N5/N4 first.
2. Add a versioned editorial input pack and frozen legacy catalog, separate from generated data. Implement source/license/role validation and explicit anchor spans. Keep zero/one primary plus optional hints; no coverage quota. Do not publish unapproved pilot text by default.
3. Implement the compatibility adapter with fixtures containing selected legacy ID, legacy index, unknown IDs/fields, personal mnemonic/history, notes, import/export and nonempty FSRS/archive history. Prove unchanged round-trips and exact original resolution before changing default presentation.
4. Add deterministic retention/formatting previews and narrowly sourced hint rendering. Require source revision and current occurrence checks; retain rejected/conflicting alternatives in review evidence. Validate each N5/N4 batch, then N3→N1; checkpoint counts and input/output hashes.
5. Only after review, selectively edit unresolved cases. Record proposals, approvals and rejections; don't repeatedly request variants for completed records. Measure actual accepted editorial workload and tokens rather than extrapolating savings from coverage.
6. At runtime-changing milestones run affected workspace/browser checks plus data/codec/progress/FSRS regressions; run the full existing regression at release milestones. No merge or deployment is included in this plan or Phase 10.5A.

## Reproduction and validation

Python standard library only, from repository root. Research output is restricted to this research directory or ignored `.work` subdirectories. Fetching is an explicit separate operation and verifies locked bytes; analysis itself has no network operation. Temporary output is deleted by its temporary-directory context only after staying within `.work`.

```powershell
python scripts/research/fetch_phase105a_sources.py --fetch
python scripts/research/mnemonics_105a.py
python scripts/research/phase105a_pilot.py
python scripts/research/test_phase105a.py
python scripts/research/verify_phase105a.py
python tests/validate_data.py
```

`phase105a_pilot.py` also rebuilds the source inventory/matrix from verified cache, so stale coverage cannot qualify an external candidate. The reproducibility verifier rebuilds seven research artifacts twice with hash seeds 1 and 77 while socket creation is denied, compares all output hashes, and fingerprints every baseline-tracked file before/after. It never rebuilds the production HTML.

Actual checks completed for this phase:

| Check | Result |
| --- | --- |
| Locked source acquisition and checksum verification | PASS — 31 files |
| Research regressions, including evidence, normalization, supplementary Unicode, license gates and rejection fixtures | PASS — 20 tests |
| Research deterministic rebuild with sockets denied, hash seeds 1 and 77 | PASS — all seven output artifacts byte-identical to checked-in results |
| Baseline file fingerprints before/after research rebuild | PASS — 2,099 baseline-tracked files unchanged |
| Existing `tests/validate_data.py` | PASS — including exact upstream KANJIDIC2 concordance |
| Original dirty worktree preservation | PASS — all 112 recorded file hashes unchanged; dictionary head `3738e56` and archive `7d154f2` present |
| Full production rebuild, all 48 existing suites, browser/screenshots | NOT RUN anew — no production or FE change |
| Independent linguistic review; redistribution permission for EDRDG table / ambiguous third-party fields | NOT DONE — candidates remain research-only |

The owner's reported baseline of 48/48 existing suites is context, not a fresh Phase 10.5A certification. Structural tests and assistant review cannot replace independent linguistic review or permission clarification.

Stable HTML SHA-256 remains `44954f37438e189fe80337f87fa623be970795cddbd762ea66e2ce9e6ab30cc8`. Counts remain 2,383 Kanji, 7,149 mnemonic variants and 6,892 Vietnamese lexical senses. Existing unrelated worktrees/branches and the original dirty worktree are preserved; this research is carried on its own branch from stable main.
