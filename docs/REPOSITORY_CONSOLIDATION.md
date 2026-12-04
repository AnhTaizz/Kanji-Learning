# Repository consolidation — Phase 0–10.4

Integration candidate: `integrate/phase-0-10.4-stable`, created directly from verified PR #15 head `ec76126f99c509738602f58463f5d55a796ee45e`. Target: `main`. This PR preserves the original development commits; it does not squash, rewrite, merge or delete any branch.

At audit time, local and remote main were both `8682eabf7eed476729a0de04ef2f78ab5c98ef13` (Phase 0). Main is an ancestor of Phase 10.4 and can receive all 112 existing development commits without a history conflict. **Nothing has been merged into main by this task.** The owner must review and merge the Integration PR using a merge commit, with automatic branch deletion disabled. Do not choose squash or rebase.

## PR and branch ancestry

All heads below were fetched from GitHub pull refs, matched against live PR metadata, and checked individually with `git merge-base --is-ancestor <head> ec76126f99c509738602f58463f5d55a796ee45e`. “PASS” means included in the integration candidate, not already merged into main. Every old PR remains open; none was closed or retargeted.

| PR | Branch | Verified head | PR status | In candidate history |
| --- | --- | --- | --- | --- |
| [#1](https://github.com/AnhTaizz/Kanji-Learning/pull/1) | `feat/phase-01-vietnamese-data-foundation` | `e92ad1e` | Open | PASS |
| [#2](https://github.com/AnhTaizz/Kanji-Learning/pull/2) | `feat/phase-02-classification` | `7e7753d` | Open | PASS |
| [#3](https://github.com/AnhTaizz/Kanji-Learning/pull/3) | `feat/phase-03-knowledge-graph` | `8bc87ac` | Open | PASS |
| [#4](https://github.com/AnhTaizz/Kanji-Learning/pull/4) | `feat/phase-04-component-handwriting` | `c166787` | Open | PASS |
| [#5](https://github.com/AnhTaizz/Kanji-Learning/pull/5) | `feat/phase-05-comparison-mnemonics` | `bf23c7b` | Open | PASS |
| [#6](https://github.com/AnhTaizz/Kanji-Learning/pull/6) | `feat/phase-06-unified-workspace` | `d5e9b79` | Open | PASS |
| [#7](https://github.com/AnhTaizz/Kanji-Learning/pull/7) | `feat/phase-07-knowledge-enrichment` | `5e7efbc` | Open | PASS |
| [#8](https://github.com/AnhTaizz/Kanji-Learning/pull/8) | `feat/phase-08-practice-srs` | `344daea` | Open | PASS |
| [#9](https://github.com/AnhTaizz/Kanji-Learning/pull/9) | `feat/phase-09-personalized-learning` | `2d7d7c9` | Open | PASS |
| [#10](https://github.com/AnhTaizz/Kanji-Learning/pull/10) | `feat/phase-07.1-knowledge-completion` | `03a7616` | Open | PASS |
| [#11](https://github.com/AnhTaizz/Kanji-Learning/pull/11) | `feat/phase-10-final-polish` | `18cc81f` | Open | PASS |
| [#12](https://github.com/AnhTaizz/Kanji-Learning/pull/12) | `feat/phase-10.1-learner-experience` | `3d4f0ad` | Open | PASS |
| [#13](https://github.com/AnhTaizz/Kanji-Learning/pull/13) | `feat/phase-10.2-learner-ux-redesign` | `ab9a6c0` | Open | PASS |
| [#14](https://github.com/AnhTaizz/Kanji-Learning/pull/14) | `feat/phase-10.3-study-flow-simplification` | `0f56f68` | Open | PASS |
| [#15](https://github.com/AnhTaizz/Kanji-Learning/pull/15) | `feat/phase-10.4-knowledge-visual-learning` | `ec76126` | Open, draft | PASS |

The [machine-readable audit](evidence/consolidation/audit.json) includes all local/remote branch refs, exact SHAs, main ancestry, PR states and the original uncommitted-file fingerprints. Fetch used no pruning or force updates.

## Excluded and preserved work

| Work | Decision |
| --- | --- |
| Local and remote `feat/dictionary-multi-handwriting`, `3738e56e96e81fad1ea30e4955738d6160967307` | Outside Phase 10.4 history. Its multi-character handwriting, deconjugation and unified-search changes are excluded. Both branches and their commit remain intact for separate owner review. |
| Previously unreferenced `7d154f201bd037e6896b06da9d867fd47788f7aa` | Preserved with local `archive/audit-unreachable-7d154f2`. Not integrated or pushed. Its tree differs from the later in-chain `5bb2d20` only in three license files; the later version uses revised attribution/license text. Exact old commit remains available. |
| 112 original worktree files | Left in place without stash, reset, checkout, clean or copy into the candidate. 79 match Phase 10.4 bytes, 11 match after newline normalization, 21 differ and one patch path is absent from the baseline. Differing files and the separate patch remain for owner review. |

No branch was deleted. No garbage collection was requested. Git object validation succeeded; unreachable blobs/trees were observed and retained. The old unreachable commit was given a local safety ref.

## Data, runtime and validation

The candidate keeps exactly 2,383 Kanji, 7,149 mnemonic variants and 6,892 Vietnamese lexical senses. Its parsed data and offline HTML match the verified Phase 10.4 artifact. HTML SHA-256: `44954f37438e189fe80337f87fa623be970795cddbd762ea66e2ce9e6ab30cc8`.

All knowledge inputs, source archives, runtime, progress schema, FSRS code and existing tests remain unchanged. Browser checks use isolated contexts and never read or clear real learner storage. Existing 22 component-label gaps, 13 Hán Việt gaps and the pending independent human linguistic review remain documented; consolidation creates no new knowledge.

Validation status: **PASS 48/48 suites** in this clean integration worktree: nine data suites including fresh deterministic offline rebuild, seventeen API suites, seventeen browser suites and five enrichment suites. [Full results](evidence/consolidation/quality-gates.json), [data/runtime preservation](evidence/consolidation/integrity.json) and [summary](evidence/consolidation/summary.json) record the new run. No test or product code was changed for consolidation. The earlier Phase 10.4 visual review remains associated with the identical HTML hash; screenshot capture alone is not a new visual-review claim.

## Owner merge and later verification

1. Review this Integration PR, its ancestry audit, excluded work and validation results. Merge with a **merge commit**, preserving original commit IDs. Do not auto-delete branches.
2. After the owner has merged, fetch remote without pruning and verify `git merge-base --is-ancestor ec76126f99c509738602f58463f5d55a796ee45e origin/main`. Check each of the 15 exact head SHAs in the audit against `origin/main` the same way, and confirm the Integration PR commit is also an ancestor.
3. Check out the new main in a clean worktree. Recheck the three coverage counts, offline HTML, source/progress/FSRS preservation and relevant quality gates. Until this happens, post-merge verification is **NOT RUN — awaiting owner merge**.
4. Re-query PR #1–#15 states before any closure. Decide whether remaining open stacked PRs are superseded only after main ancestry and data checks pass. Do not close them as part of this pre-merge audit.
5. Audit local/remote branches again before cleanup. Keep dictionary `3738e56`, the safety branch, and all uncommitted changes unless the owner separately decides their fate. A branch name alone does not prove its commits are integrated.
6. Create Phase 10.5 directly from the newly verified main. No Phase 10.5 branch or implementation is created by this task.

No merge, force push, branch deletion, Vercel deployment, learner migration or knowledge edit is performed here.
