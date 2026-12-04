# Post-10.5A — Shape-first quality calibration

This research-only follow-up reassesses the frozen 50 proposals from PR #17, commit `76a48ec`. It does not rewrite production mnemonics, change runtime/HTML, or implement Phase 10.5B. PR #17 remains at its original commit for separate owner review. This follow-up is stacked on its research branch and can be retargeted to main after #17 merges, preserving history.

## Corrected success criterion

The primary goal is to remember the **shape of a Kanji through known characters/components**, with natural Vietnamese meaning links. The old “37/50 without new prose” number measures a route through the editorial pipeline, not success at shape learning. A fluent scene about the target's meaning does not become a structure mnemonic merely by appending `(target)`.

The seven rubric rules, explicit decisions for every case, physical component dossiers and old candidates are in [calibration-review.json](research/post105a/calibration-review.json) and [pilot-shape-calibration.json](research/post105a/results/pilot-shape-calibration.json). The [50-row review table](research/post105a/results/PILOT_SHAPE_CALIBRATION.md) is the reading entry point. All original candidates and all production knowledge remain unchanged.

1. Prefer natural associations connecting supported components to the target concept and shape.
2. Anchor Vietnamese concepts to the corresponding character/component in parentheses. A naked component list or position phrase is insufficient.
3. Include the target Kanji in the sentence.
4. A target-only parenthesis is not evidence of a structure mnemonic.
5. Accept shape-based visual imagery for simple characters or documented cases without a useful decomposition. A suitcase that only means “trip” is not a shape image of 旅. Exceptions require a recorded rationale, not a blanket visual-image exemption for complex characters.
6. For complex characters, use known components, sourced phonetic families or other qualified relationships. “Known” must eventually depend on learner knowledge or an accessible component lesson; current canonical coverage cannot prove what a learner knows. Preserve gaps instead of inventing roles or historical stories.
7. Do not require every stroke/component or three variants. Distinguish learning associations, physical components, semantic relationships, phonetic relationships, etymology and Hán Việt.

## Reassessment of the original 50

| Category | Cases | Disposition |
| --- | ---: | --- |
| Component association | 24 | 23 retained as shape-learning candidates for owner review; 鬱 needs additional review of limited shape support. |
| Shape-based visual image | 6 | 日・木・人・水・山・月 qualify for a documented simple-shape exception, pending owner review. |
| Meaning-only hint | 20 | Not accepted as the primary shape mnemonic; send back to evidence-based editorial review. May remain an optional meaning hint. |

This confirms **26/50 lack a component reference**, including **24/27 existing-format candidates**. Six of those 26 are legitimate shape-image exceptions; the other 20 are meaning hints. Merely having a component reference is also insufficient: 鬱 mentions 木 but leaves much of the distinguishing shape unaddressed. Explaining every stroke is not required, yet a useful anchor for a tiny portion is not automatically enough.

The 20 meaning hints are 旅・持・安・海・病・待・情・好・森・寺・銅・橋・雲・根・請・詩・謝・慢・博・剝. Each row identifies why the original proposal fails the shape goal, an existing component-story alternative for review, physical occurrences from the selected glyph and any already qualified optional source hint. These alternatives are **not automatically promoted**: many old component stories still contain mechanical prose or unsupported semantic interpretations.

Specific decisions:

- **休 / 聞 / 植:** retain the anchored associations supplied/reviewed in 10.5A. They connect actual component shapes to a natural scene.
- **指:** retain “Tay (扌) chỉ đúng ý (旨) bằng ngón tay (指)” as an association candidate, not historical or semantic-role proof. Approval still requires language review.
- **森:** the old forest scene only anchored 森. The owner's new example “Nhiều cây (木) tụ lại thành rừng rậm (森)” is recorded as a separate improved proposal. Repeated 木 occurrence IDs remain separate; no production replacement is made.
- **旅:** keep pending review. A suitcase does not teach the glyph, and the uncertain right-hand fragment must not be relabeled whole 人. Use sourced physical/phonetic information where defensible; otherwise record an evidence gap.
- **病 / 根 / 博:** do not force a story to replace an evidence gap. 丙 is not automatically “fire”; 艮 is not automatically “firm”; 尃 needs evidence before a component gloss is attached.
- **本 / 末 / 未:** their 木 anchors and distinguishing stroke observations can support shape learning. An individual stroke must not become a fabricated whole-component edge 一.

The category labels and decisions are assistant editorial judgments, **not independent linguistic approval or measured learning outcomes**. Physical evidence checks establish that the named shapes occur in the chosen glyph; they do not establish the quality of the Vietnamese analogy or historical roles. No learner progress was accessed to infer familiarity.

## Impact on Phase 10.5B design and workload

The schema proposal now includes an explicit `learningQualityGate`. A candidate needs separate fields for category, shape linkage, concept anchors, target inclusion, exception rationale, relationship qualification and reviewer disposition. An automatic “has component” predicate is only a screening indicator. A meaning hint cannot become preferred primary unless a reviewer reclassifies it after a shape-focused change; it can remain an optional hint.

Retain the original identity/legacy-index/FSRS compatibility contract. Perform source and occurrence checks first, then review shape learning, Vietnamese clarity and semantic scope. Retention of a stable ID does not imply retention as the new default primary. Store alternative defaults separately and keep an explicitly selected original resolvable. Do not replace personal content or schedules.

**Workload:** the pilot now has 20 rework cases plus one limited-shape review case. The 29 other cases are candidates pending owner review, not proven accepted or “zero editorial work.” The previous conditional 801-case scenario and 37-case no-new-prose count cannot estimate successful retention under this rubric. No new population LLM workload or token-saving percentage is claimed. A human may edit all unresolved cases; no case intrinsically requires an LLM.

For 10.5B, first review a stratified random sample against this rubric, distinguish simple-shape exceptions from compound characters, record approved shape-primary counts separately from optional meaning hints, and measure editing/rejection effort. Start N5/N4. Prefer existing component prose or fixed-template sourced hints when they pass review; call an LLM selectively only after that screening. Do not optimize for coverage, three variants or absence of new prose.

## Checks and PR #17 readiness

Run from this isolated worktree:

```powershell
python scripts/research/calibrate_post105a.py
python scripts/research/test_post105a_calibration.py
```

The tests check all 50 identities, original text preservation, evidence categories, the 26/50 and 24/27 findings, the simple-shape exception list, the owner 森 example, source/evidence gaps and deterministic output. They also verify that the source/production/runtime baseline and frozen 10.5A reports have not changed. No live LLM API or mass mnemonic generation is involved.

Actual result: **PASS — 11 calibration tests**, including two byte-identical offline report rebuilds with hash seeds 1/77 and sockets denied. Full browser regression and the existing 48 suites are **NOT RUN anew** for this research-only change. Owner/independent linguistic approval is **NOT DONE**.

PR #17 was rechecked as open, mergeable and research-only at `76a48ec`; its 23 changed paths are under research documentation/scripts and the main research report. `origin/main` remains `6bc1165`. No GitHub review approval was present when checked. Merge remains an owner action after approval; do not auto-merge or mix the dictionary hotfix into #17. The old report remains the audit record; this document and its linked machine report supersede its retention-quality interpretation, not its measurements.
