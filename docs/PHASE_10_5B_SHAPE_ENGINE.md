# Phase 10.5B — Shape-first mnemonic engine

Baseline: `791d3eec339726b7773190df06a68d4efd7295ce`, stable tag `v0.10.4.1`. This branch adds the engine and a bounded owner-review pilot. It does not replace existing learner selections with new defaults. **Current pack: owner explicitly approved six unchanged primaries for the experimental PR #22 HTML.** The remaining 23 pilot Kanji, N3–N1 authoring, Phase 10.5C, merge and deployment are outside this approval.

## First owner-approved pack — current status

The owner's task-conversation decision authorizes exactly **休・聞・読・明・問・本**, verbatim from the review table at `a797c7d`, including their shape links, as the first experimental pack. [The approval record](evidence/phase10.5b/first-approved-pack/OWNER_APPROVAL.md) quotes the actual decision and lists the six exact texts. It does not claim independent linguistic accreditation or etymological truth.

The candidate revisions are preserved. Each approved ID has an appended **revision 2** with owner approval and accepted owner shape review; text, anchors and source attribution remain unchanged. `10.5b-approved-1` is the first real publication release, sealed by the append-only ledger. It contains **six preferred primaries, zero optional hints and zero archived items**. The other 23 pilot characters retain their complete original records/statuses. No new mnemonic prose is written.

Fresh learners see the new preferred primaries without creating a saved choice or initializing FSRS. Explicit legacy ID/index, personal mnemonic/history, notes and unknown fields retain precedence. The learner can explicitly select any approved primary and reload without losing that selection. The actual-pack browser suite opens the real generated HTML/projection on desktop and mobile; it does not inject a publication or synthetic approval. Its progress/FSRS test records are isolated fixtures.

Build/review: `python scripts/build_data.py`, `python scripts/mnemonic_catalog.py --check`, and `python tests/run-dictionary-integration.py --with-mnemonic-engine`. The last command retains all 55 production/integration suites and adds the three existing engine suites plus the new actual-pack suite (**59 suites total**). Current evidence and all twelve actual-primary screenshots are in `docs/evidence/phase10.5b/first-approved-pack/`.

The sections below retain the design and earlier checkpoint history. Earlier statements about an empty/unapproved publication projection describe those previous checkpoints, before this explicit six-candidate owner approval.

## Publication-readiness revision (after `781b085`)

The original validation below describes the first implementation. The publication-readiness revision adds immutable publication history and stricter shape gates, with separate current evidence in `evidence/phase10.5b/publication-readiness/`. The pilot remains 29 and the population queue 253; no approval, primary, optional hint or publication release has been recorded.

Start owner review with [休・聞・読・明・問・本](evidence/phase10.5b/OWNER_REVIEW_FIRST_SIX.md): six rows show sourced structure, original legacy text, unchanged proposed text and a short rationale. These are review proposals, not owner decisions.

### Published identity lifecycle

`data/mnemonic-publication-history.json` is an append-only ledger of actual publication releases. `data/mnemonic-publication-seal.json` seals each release's canonical JSON hash in a linked chain. Each first publication snapshots the entire approved revision, exact source metadata/attribution, anchor evidence and first catalog version. Both files are empty at this checkpoint. They are authoritative inputs, never generated from the currently active subset or from personal exports.

The schema-2 learner projection separates active `items` (current default or optional hints) from `archive` (every previously published ID no longer active), with per-ID source snapshots and first-publication versions. Thus A can publish X and B can choose Y as its default while an explicit selection/import of X resolves exactly X, including its original attribution. X is not silently reclassified as an optional hint or offered as a default. An already selected archived item remains in that learner's chooser with an explicit historical label; it stays recoverable if the current editorial candidate is removed. Legacy ID/index and personal precedence remain unchanged.

The build rejects active IDs not explicitly recorded in history, history/seal mismatch, mutated snapshots, duplicate publication identities and default/hint changes without a new release. Repository regression also compares the history/seal against the committed Git HEAD prefix, preventing a change to both files from silently deleting prior publications. Seals detect drift; Git history plus review establishes the independently retained baseline. No seal is described as a signature or proof that a human approved a claim.

Release preparation is explicit and read-only: after a real owner has approved both the item and shape review, `build_catalog(root, bundle, legacy, write=False, publication_decision=<actual owner release decision reference>)` returns proposed `publicationPreparation.history` / `seal`. It does not write them, approve a candidate, change progress or publish a release. Review and persist the proposed append-only inputs before a release build. Normal builds never append history or infer publication from a score. Do not invoke release preparation as approval; absent approvals are rejected.

### Shape-first primary gate

A new primary must have a reviewed codepoint span matching a real Vietnamese concept followed by the exact parenthesized target, such as `nghỉ ngơi (休)`. A bare target anywhere in a sentence, an incorrect span or a Han-only concept is insufficient. Component primaries additionally require useful full contextual component anchors, an explicit reconstruction explanation and `coverage: sufficient`. A separate owner `shapeReview` must accept their usefulness; structural checks cannot make that judgment. Limited/unknown coverage, target-only anchors and partial or substituted original labels cannot pass.

A shape image needs a specific exception rationale, actual selected-glyph stroke references and an owner-reviewed explanation of the visible shape. This bounded implementation accepts either a simple glyph with at most six source strokes or a documented absence of useful full components. It rejects a generic meaning scene for a complex decomposable glyph. This conservative boundary is not an etymological or population-quality assertion.

Source prose and attribution remain exact. Adding a target anchor to source text changes it: retain the source excerpt unchanged and create a new content-derived identity with `derivation.sourceRef`, its original text SHA-256 and an explicit modification notice. A changed story cannot keep `licensed-external` or pretend to be retained verbatim. The untouched 体 source excerpt still lacks the required formatted target anchor and therefore cannot become a new primary unchanged; it remains a review candidate/possible optional association until a separately reviewed derivative exists.

Production `shapeReview` entries remain assistant-screened candidates/needs-evidence. No `accepted` owner shape decision was inserted. First publication and future default changes are tested with clearly synthetic approvals in isolated fixtures only, including a real FSRS schedule, archive/checkpoint and export/import through A→B.

Publication-readiness validation: **58/58 suites PASS**, including the full deterministic offline rebuild, **25 schema/evidence/lifecycle tests**, **seven API groups** and **eight browser groups**. The A→B browser fixture preserves the stored selection byte-for-byte on reload, exact archived X text and attribution, export/import content, FSRS schedule/checkpoint/history, archive restoration and graded card key/version/signature. Stored packed practice and decoded export are compared through the production validator. Early test-only fixtures were adapted to the stricter shape/derivation schema; the final full run contains no failed suites. Current HTML SHA-256: `650dde964e9b57a8f845c888fef41be895621237b80bdd44b0bb48becd1cc274`.

All pre-existing embedded datasets, 2,383 Kanji, 7,149 legacy IDs/texts/order, 6,892 Vietnamese senses, the 29-case pilot/source prose, FSRS/storage/graph code and stable daily HTML are preserved. See [current results](evidence/phase10.5b/publication-readiness/quality-gates.json), [integrity and lifecycle qualification](evidence/phase10.5b/publication-readiness/integrity.json), [source hashes](evidence/phase10.5b/publication-readiness/build-manifest.json) and [current visual review](evidence/phase10.5b/publication-readiness/visual-review.json). Independent linguistic/learning-outcome review and physical mobile/stylus testing remain NOT RUN.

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
