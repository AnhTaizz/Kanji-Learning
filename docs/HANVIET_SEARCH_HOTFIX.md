# Hán Việt search: prioritize exact readings

## Kanji lookup and direct application

The owner's clarification makes **Kanji cards the primary result of a Hán Việt lookup**, not just vocabulary rows. Typing `bách` now puts 百 first in the Kanji list and selects its Kanji overview. The cards appear above the optional dictionary results. Accented primary/alternative Hán Việt readings are matched separately; unaccented queries retain ambiguous matches. No readings are invented.

An exact reading lookup searches the complete canonical Kanji collection, independent of the active study filters. Matching Kanji outside those filters have an explicit JLPT/“ngoài bộ lọc” label; the filters themselves remain unchanged. Clearing the query restores the filtered list. This prevents the default JLPT scope from making an existing character appear missing. A Vietnamese meaning query without an exact Hán Việt match keeps the existing filtered-search behavior.

In Graph mode both Kanji list and dictionary results are hidden; the current search/filter state remains available on return to Library. The actual repository-root `Kanji_N5-N1_Workspace.html` and the corresponding three source files were narrowly updated at the owner's explicit request. The previous file was backed up under `.work/hanviet-search/.work/user-artifact-before-graph.html`; source backups are in `.work/hanviet-search/.work/applied-root-backup`. All other original 111 file fingerprints and all embedded knowledge payloads remain unchanged. This supersedes the earlier copy-only checkpoint's statement that all 112 files were untouched.

PASS **14 new Kanji-lookup browser checks on each of the branch artifact and the actual root HTML**, at desktop/mobile sizes: bách→百, bạch→白, unaccented lookup, outside-N4 lookup without changing filters, Kanji selection, Graph results hiding/full height, Library return and clearing the query. PASS **30 Graph regressions** and **6 packaging tests**. The updated combined runtime/CSS packaging is deterministic offline and preserves JSON knowledge. Evidence and actual-root screenshots: [lookup results](evidence/hanviet-kanji-lookup/browser-results.json), [root results](evidence/hanviet-kanji-lookup/actual-root-results.json), [integrity](evidence/hanviet-kanji-lookup/integrity.json). Earlier results below describe the initial lexical-ranking checkpoint; its original screenshots/hashes are retained as historical evidence.

User query: `bách`. Direct testing of the original dirty local HTML (`d63ed578…`) in a clean offline browser did find 百, but dictionary results put 梓, 急 and 白 before 百. The substring index strips Vietnamese accents, merges `bách` with `bạch`, and then sorts by the generic vocabulary preference rather than query relevance. Incidental glosses such as “cây bạch dương”, “cấp bách” or “bạch tuộc” can bury the intended reading. A completely empty result was not reproduced under the clean default N5 filter; this fix addresses the confirmed ranking defect without silently clearing filters.

The lexical search engine retains accent-insensitive recall and existing membership, but ranks exact Japanese spelling/reading first, then exact accented Hán Việt (whole reading, then bounded phrase), then unaccented Hán Việt, and finally other text matches. Within a relevance tier, the previous deterministic ordering remains. `bách` puts 百 first; `bạch` puts 白 first. `bach` still finds both, because the unaccented query cannot determine the intended tone. Hán Việt is read from existing contextual/canonical fields, not generated from a new dictionary or used to infer Japanese word meanings.

Changes are stacked on the Graph hotfix branch at `4682724`; they do not alter PR #17, main, canonical knowledge, mnemonic content or learner/FSRS storage. A narrow `scripts/package_search_hotfix.py` updates only the lexical-engine section in existing offline HTML and preserves the rest of runtime and all JSON data. This avoids the previously documented dictionary full-packaging mnemonic drift. It accepts an optional input and a separate output inside this worktree; the original dirty local file is not overwritten.

Actual validation:

- PASS 10 new search API checks: exact/ambiguous accents, Unicode normalization, Hán Việt compounds, spelling/kana/meaning, inflections, retained gloss matches, pagination and scoping.
- PASS 12 existing lexical API checks.
- PASS 16 offline browser checks on the branch artifact, desktop 1366×768 and mobile 390×844: top bar, Reading search, open word, Back and preserved filters.
- PASS the same 16 browser checks on a separate copy of the actual local artifact with Graph + search fixes.
- PASS 4 packaging tests, byte-identical repeat with sockets denied, unchanged JSON payloads and preserved original 112 local file hashes.
- PASS 30 Graph hotfix regressions; dictionary results remain excluded from the Graph canvas.
- Full 48-suite regression and full knowledge rebuild NOT RUN. No external LLM API, merge or deployment.

Reproduce: `python scripts/package_search_hotfix.py`, `python tests/search_hotfix_package.py`, `node tests/hanviet-search.cjs`, `node tests/lexical.cjs`, `node tests/hanviet-search-browser.cjs`. Existing developer Playwright is used; the learner still opens one offline HTML with no runtime installation.

The tested local copy is `.work/hanviet-search/.work/local-search-fixed.html` relative to the original repository. Screenshots and branch results are under `docs/evidence/hanviet-search`; local-copy results are recorded separately. The assistant inspected the desktop/mobile bách screenshots. Any active library filters still apply to Kanji tiles; the dictionary word search retains its existing global scope.
