# Phase 10.5B — Shape-first mnemonic engine

Baseline: `791d3eec339726b7773190df06a68d4efd7295ce`, stable tag `v0.10.4.1`. This branch adds the engine and a bounded owner-review pilot. It does not replace existing learner mnemonics with unapproved proposals. **Owner review checkpoint: no new approved primary is shipped.** N3–N1 authoring, Phase 10.5C, merge and deployment are outside this change.

## Authoritative inputs and build

- `data/mnemonic-engine-curated.json`: editorial revisions, explicit concept spans, source registry, review decisions, publication preferences and the fixed-seed pilot. Edit this input for review decisions.
- `data/mnemonic-legacy-lock.json`: immutable digest of all 7,149 original IDs, kinds, labels, texts and order, plus the pinned external/research source registry. It is an identity guard, not replacement linguistic data.
- Existing mnemonic inputs, all canonical Japanese data and graph evidence remain authoritative and unchanged.
- `scripts/mnemonic_catalog.py` deterministically generates `data/mnemonic-{catalog,published,review-queue,pilot}.json`. Do not edit these generated outputs instead of the inputs.
- The full `scripts/build_data.py` → `scripts/package_html.py` pipeline embeds the unchanged legacy dataset and only the approved publication projection. Candidate/rejected/needs-evidence prose is not added to the learner HTML. Legacy text already present in the old application remains available.

The full review catalog contains every original revision and its exact curated-file or TSV row/column provenance. Revisions append; original text cannot be changed under an ID. New text has a content-derived ID. Each node has a frozen `legacyOrder`, nullable `preferredPrimaryId` and ordered optional hints. A new pack need not contain three variants. The old three-variant archive is preserved as compatibility data, not a new authoring quota.

## Resolver and selection

The build resolver and `scripts/mnemonic-engine.js` traverse the selected glyph's real occurrence tree, including nested/repeated components. A contextual occurrence never silently becomes a standalone subtree. Exact/variant/partial flags, original labels, stroke IDs, source groups and locators remain distinct. Partial groups do not receive whole-character meanings/readings. Variant labels do not silently inherit a different Unicode character's lexeme.

Dossiers retain glyph identity, Vietnamese metadata, Hán Việt, source-listed On/Kun and evidence. Full components with Vietnamese metadata are presented first. Learner familiarity remains unknown unless explicitly supplied as a separate set of learner-reported node IDs. Canonical coverage does not prove familiarity. The collapsed component lesson in the mnemonic tab opens the original contextual Graph occurrence.

Physical components, authored associations, Hán Việt associations, semantic roles, phonetic roles and etymology have separate evidence gates. A physical occurrence or matching reading does not create a semantic role. A phonetic claim needs an explicitly permitted Japanese source, a full contextual occurrence and literal source-listed On readings. Historical claims need their own source; none are inferred from stories.

Selection order is existing, explicitly shape-reviewed prose → reversible NFC/whitespace formatting → licensed external prose with Japanese scope checks → fixed-template physical hints → editorial review. This orders review candidates; it never approves them. No heuristic score is an approval mechanism. The source registry retains revisions, selected-file hashes, licenses and attribution. The one Kai reuse candidate retains its original CC BY 4.0 text and Chinese-reference qualification; Japanese meaning/occurrences are checked separately. No ambiguous EDRDG, Keisei or Make Me a Hanzi prose/relationship table is imported.

Six already-qualified phonetic source-claims from pinned Kanjium/uball rows are reused for 聞・持・病・問. The queue keeps exact source locators, Japanese On readings and contextual glyph evidence, separate from physical dossiers and semantic/historical roles. They are review-only structured hint candidates. Attribution/change notices for an approved mnemonic are available under its collapsed source details; the publication projection omits the source registry's other unapproved excerpts.

Formatting normalizes non-Han Vietnamese prose only. CJK compatibility ideographs are protected even from NFC folding (for example 神 stays 神, distinct from 神); supplementary literals and variant/partial identities are retained.

## Compatibility

The adapter is read-only until an explicit learner choice. Personal mnemonics retain precedence. An explicit legacy ID always resolves original revision 1, even when a new default exists. A saved legacy index uses frozen order, never the filtered preferred/hint list. New approved IDs take precedence over an old index; choosing one does not remap that legacy index. Unknown selections remain recoverable with a Vietnamese explanation; no field is deleted or silently migrated.

Personal history, notes, unknown records/metadata and import/export retain the existing storage envelope. The engine does not change FSRS questions/answers/context identities, schedules, history, archive or storage code. The new default is presentation knowledge only; a future graded-content change would require a separate explicit, recoverable policy.

## Pilot and workload

The review queue contains all **84 N5 + 169 N4 = 253** characters. The proof of concept contains **29**: all 20 N5/N4 cases from the frozen research plus a stratified random sample of 5 N5 and 5 N4, with one overlap. Sample selection precedes screening: rank each level by SHA-256 of `phase10.5b-workload-v1 + NUL + nodeId` and take five. The sample is 下・雨・学・書・電 / 始・海・切・院・使.

| Proposed route | All 29 pilot cases | Fixed random sample of 10 |
| --- | ---: | ---: |
| Reuse existing shape-linked prose | 13 | 0 |
| Formatting only | 0 | 0 |
| Licensed source reuse | 1 | 0 |
| Structured physical hints first | 3 | 3 |
| Editorial rework | 9 | 4 |
| More evidence needed | 3 | 3 |

These are routing decisions, not accepted quality or measured learning outcomes. Fourteen proposals remain candidates, nine need evidence and six prior meaning-only proposals are rejected as shape primaries. **Owner-approved/published new primaries: 0.** The six rejected proposals remain recoverable in the review catalog; legacy selections are not removed. 森/植 belong to N2 in the canonical project labels, so they are resolver regression fixtures only, not pilot authoring.

No new assistant narrative mnemonic prose is written in this phase; existing research prose, original legacy prose and fixed factual templates are reused. External LLM API calls: 0. Assistant screening and implementation still use conversation tokens. This ten-case random sample does not support a population token-saving percentage or acceptance estimate.

## Owner review

1. Rebuild and validate the inputs, then read `data/mnemonic-engine-curated.json` alongside the queue dossier and frozen calibration. Review shape linkage, natural Vietnamese, exact concept spans, variant/partial scope and license/Japanese compatibility separately.
2. Keep rejected/needs-evidence records separate. If wording changes, assign the new content-derived ID; retain originals/revisions. Do not change the legacy lock to accommodate edits.
3. Record a real owner decision in the revision's `review`: `status: approved`, `authority: owner`, reviewer, ISO date, decision reference and rationale. Assistant screening is insufficient. Meaning-only hints cannot become shape primaries.
4. Explicitly add at most one approved `preferredPrimaryId` and any approved `optionalHintIds` under that node in `preferences`. Approval alone does not silently publish a new default. Rebuild; tests reject dangling/unapproved/cross-node references.
5. Review the new HTML and regress personal/legacy choices and FSRS before accepting the pack. Stop here before expanding the pilot or starting 10.5C.

```powershell
python scripts/build_data.py
python scripts/mnemonic_catalog.py --check
python scripts/mnemonic_catalog.py --review 休
python tests/mnemonic-catalog.py
node tests/mnemonic-engine.cjs
node tests/mnemonic-browser.cjs
python tests/run-dictionary-integration.py --with-mnemonic-engine
```

## Validation

Validation evidence and screenshots are recorded under `docs/evidence/phase10.5b/` after the final run. The full offline rebuild compares all four generated engine outputs as well as the existing canonical outputs/HTML. New tests cover owner-only publication, schema/license/locator rejection, immutable revisions, seed determinism, supplementary Unicode, variant/partial context, cross-language resolver equality, personal/ID/index precedence and nonempty FSRS/archive import/export. Approved new-default UI behavior is tested only in clearly isolated synthetic fixtures, not by publishing a real candidate.

Final result: **58/58 suites PASS** (all 55 production/integration suites plus three new mnemonic suites: 19 schema/evidence tests, six API groups and seven browser groups). A final source-license separation and CJK NFC guard were followed by a fresh offline rebuild and all three mnemonic suites; a supplemental browser run asserts the open lesson is actually visible before desktop/mobile capture. These checks all passed, with no failed suite attempts. The final learner HTML remains byte-identical to the complete 58-suite run, SHA-256 `e45610cb05713988b6d40be7b6a3f3aefb64d35fc428f80b2d5f9d6e44943b45`.

All existing embedded knowledge datasets, 2,383 Kanji, 7,149 legacy IDs/texts/labels/order and 6,892 Vietnamese lexical senses are unchanged. CLI `--check` and exact-character `--review 休` pass. All 115 protected local files, 43 original archives, 11 old worktrees, existing branch refs/tags and the stable daily HTML are preserved. New catalog JSON/evidence have explicit LF checkout rules for reproducible Windows builds.

Read [the 29-case review table](evidence/phase10.5b/PILOT_REVIEW.md), [per-suite process output](evidence/phase10.5b/quality-gates.json), [integrity](evidence/phase10.5b/integrity.json), [build/source hashes](evidence/phase10.5b/build-manifest.json), [preservation proof](evidence/phase10.5b/preservation.json), [visual inspection](evidence/phase10.5b/visual-review.json) and [source attribution](licenses/MNEMONIC_CATALOG_NOTICE.md).

Frozen 10.5A/calibration golden reports are unchanged. Their original checks run only at their historical baselines; current production tests validate this runtime. Independent linguistic validation and physical handwriting hardware are not claimed by structural/browser tests.
