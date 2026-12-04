# Hán Việt search: prioritize exact readings

User query: `bách`. Direct testing of the original dirty local HTML (`d63ed578…`) in a clean offline browser did find 百, but dictionary results put 梓, 急 and 白 before 百. The substring index strips Vietnamese accents, merges `bách` with `bạch`, and then sorts by the generic vocabulary preference rather than query relevance. Incidental glosses such as “cây bạch dương”, “cấp bách” or “bạch tuộc” can bury the intended reading. A completely empty result was not reproduced under the clean default N5 filter; this fix addresses the confirmed ranking defect without silently clearing filters.

The search engine retains accent-insensitive recall and existing membership, but ranks exact Japanese spelling/reading first, then exact accented Hán Việt (whole reading, then bounded phrase), then unaccented Hán Việt, and finally other text matches. Within a relevance tier, the previous deterministic ordering remains. `bách` puts 百 first; `bạch` puts 白 first. `bach` still finds both, because the unaccented query cannot determine the intended tone. Hán Việt is read from existing contextual/canonical fields, not generated from a new dictionary or used to infer Japanese word meanings.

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
