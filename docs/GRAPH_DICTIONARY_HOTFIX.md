# Graph workspace: isolate dictionary results

## Provenance and PR boundary

The affected local artifact is the repository-root `Kanji_N5-N1_Workspace.html`, SHA-256 `d63ed578819d730c646116429a6b645b13da72f79f76d390932fda7d89658744`, on dirty worktree branch `feat/dictionary-multi-handwriting`, HEAD `3738e56e96e81fad1ea30e4955738d6160967307`. It is not the stable-main HTML (`6bc1165`, SHA-256 `44954f37438e189fe80337f87fa623be970795cddbd762ea66e2ce9e6ab30cc8`). The existing 112 file fingerprints still match their protected snapshot; nothing in that worktree has been overwritten.

Stable main has no `#quickWordResults`. Dictionary commit `3738e56` adds it as a sibling of `#graphPanel` inside `.library-panel` in `scripts/app-shell.html`. `scripts/workspace.js:renderList` invokes `scripts/lexical-ui.js:renderQuickSearch`, and `scripts/ux-redesign.css` gives results a 240px maximum height and nonshrinking flex behavior. Existing Graph CSS hides only `.side-controls` and `.char-list`; it misses the new sibling. With query 巧, two dictionary cards remain visible below the graph, reducing its height and clipping branches.

The local changes relative to dictionary HEAD include generated knowledge and an edited `scripts/graph-engine.js`. These are unrelated to the selector defect and are not copied into this PR. The stable main has later DNA camera preservation changes absent from dictionary HEAD; the hotfix does not replace either branch's graph engine/UI. A patched copy of the actual local artifact preserves its own runtime bytes.

This branch starts at dictionary HEAD and the PR targets **`feat/dictionary-multi-handwriting`**, not main. That keeps the fix reviewable without bringing the dictionary feature, old data or unrelated local work into stable main. PR #17 remains the research-only proposal at `76a48ec`. Any eventual dictionary integration needs its own review and reconciliation against current main; this PR does not authorize it.

## Changes

- Hide `#quickWordResults` only inside the Graph workspace's library panel. Keep the element mounted, including its query result contents, so returning to Library needs no clearing or synthetic query change.
- Remove the inherited minimum height of `.graph-stage` in Graph mode. The canvas then measures the actual available height on short/mobile viewports, allowing Fit to use visible bounds.
- Keep vocabulary in `#kanjiOverviewWords` within the Kanji detail panel. No lexical search function, camera state, filters, Back navigation, knowledge or progress code is changed.

The dictionary branch's full `scripts/package_html.py` currently does **not** reproduce its committed mnemonic payload. A trial exposed this mismatch and was discarded before commit. Therefore the PR includes `scripts/package_graph_hotfix.py`, a deliberately narrow source-CSS packager: it extracts the bounded hotfix rules from `ux-redesign.css`, modifies only the existing `<style>` block, is idempotent and rejects a wrong/ambiguous artifact. It preserves every byte outside that style block, including all mnemonic data and runtime. This is not a claim that the dictionary branch's full knowledge build is now deterministic; that pre-existing mismatch remains for a separate dictionary integration audit.

## Measured local-artifact result

| Viewport | Graph height before | After | Dictionary height after |
| --- | ---: | ---: | ---: |
| 1366×768 | 359.5px | 599.5px | 0px |
| 1440×900 | 491.5px | 731.5px | 0px |
| 1920×1080 | 663.5px | 903.5px | 0px |
| 390×844 | 472px | 712px | 0px |
| 844×390 | 0px | 199px | 0px |

The mobile-landscape navigation/toolbars still leave limited height: Fit shows the whole tree at a small scale; zoom/pan remain available. This hotfix does not redesign that pre-existing navigation. No horizontal document overflow was observed. The final screenshots use Fit after exercising free zoom/pan, so deliberate camera clipping is not mistaken for the original results-panel defect.

The actual local file was not replaced. Its CSS-only patched copy is `.work/graph-hotfix/.work/local-hotfixed.html` relative to the original repository, SHA-256 `e2238d38f79a1b3df1aa1390914236d06cd0e5ad0b5d7d281c9f73a66418c5cb`. The committed dictionary-base artifact has a different provenance and SHA-256 `e1692fb9f9179c99a06d850b1b7b20439dcc4f8d711cda03ec1c4bc95bc67afa`. Both were opened directly as offline files in isolated Playwright contexts. CSS source newlines are normalized to LF for cross-checkout deterministic packaging; this does not change any rule or non-style byte.

## Validation

| Check | Actual result |
| --- | --- |
| New Graph hotfix browser checks, committed dictionary artifact | PASS — 30 checks, 5 viewports |
| Same checks, CSS-only copy of actual local artifact | PASS — 30 checks, 5 viewports |
| Existing `tests/graph-browser.cjs` | PASS — 26 checks, including graph history, contextual evidence, notes/status, export/import and touch selection |
| `tests/graph_hotfix_package.py` | PASS — 4 tests; preservation, idempotence, wrong artifact and malformed markers |
| Existing `tests/validate_data.py` | PASS — including exact KANJIDIC2 concordance |
| Offline CSS packaging repeat | PASS — byte-identical with socket creation denied |
| All script/data bytes after the style block | PASS — identical to committed dictionary-base artifact; local copy identical to its own local input |
| Original 112 local file hashes, dictionary branch and archive `7d154f2` | PASS — preserved |
| Full 48-suite regression / full knowledge rebuild | NOT RUN to completion for this CSS hotfix; full packaging mnemonic drift is explicitly unresolved |
| Firefox/WebKit and physical mobile hardware | NOT RUN — Chrome viewport/touch emulation only |

For 巧 at depth 2, checks exercise Fit, pointer zoom, background pan, DNA Fit/zoom/pan, Library round-trip, Escape Back with exact camera/history restoration, query/filters, and accessible vocabulary in the detail panel. No browser console errors or HTTP runtime requests were observed. The assistant inspected before/after desktop and mobile screenshots, including DNA. Earlier test attempts used offscreen drag points and a hidden mobile inspector button; those fixtures were corrected to use visible hit-tested backgrounds and the existing mobile Back control. Final results above are from the committed artifact and the matching patched local copy.

Evidence: [integrity and geometry](evidence/graph-dictionary-hotfix/integrity.json), [branch results](evidence/graph-dictionary-hotfix/results.json), [local results](evidence/graph-dictionary-hotfix/local-after-results.json), [before](evidence/graph-dictionary-hotfix/local-before-1366.png), [after](evidence/graph-dictionary-hotfix/local-after-1366.png), [mobile](evidence/graph-dictionary-hotfix/local-after-390.png). Full 5-size Graph/DNA images are in that same evidence directory.

Reproduce from the hotfix checkout, using the project's existing developer Playwright dependency:

```powershell
python scripts/package_graph_hotfix.py
python tests/graph_hotfix_package.py
node tests/graph-dictionary-hotfix.cjs
node tests/graph-browser.cjs
python tests/validate_data.py
```

To create a separate copy of another matching dictionary artifact, pass `--html <existing-file>` and `--out <path-inside-this-hotfix-worktree>`. Do not overwrite an unrelated dirty artifact. No localStorage is cleared; tests create isolated synthetic contexts only. No knowledge, progress/FSRS schema, learner history, branches or worktrees are deleted or migrated. No merge or deployment is performed.
