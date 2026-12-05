# First approved mnemonic pack — PR #22

Release `10.5b-approved-1` contains exactly six preferred primaries: **休・聞・読・明・問・本**. [Owner approval](OWNER_APPROVAL.md) records the explicit task decision, and [approval-record.json](approval-record.json) pins the original review-table hash and release seal. The other 23 pilot Kanji keep their original decisions; no optional hints were published.

All original candidate revisions, sources and attribution remain intact. Six revision-2 records append owner/content and owner/shape acceptance. Their mnemonic prose and contextual anchors are unchanged. The first ledger release retains immutable item/source snapshots; its seal is verified against the approval record and the committed history prefix. The stale pending-owner limitation was corrected only on the six approved revisions before sealing this first release.

Open the experimental [standalone HTML](../../../../Kanji_N5-N1_Workspace.html) directly in Chrome or Edge. It was rebuilt with `python scripts/build_data.py` and checked with `python scripts/mnemonic_catalog.py --check`. [artifact.json](artifact.json) records its SHA-256 and size.

Validation evidence:

**PASS: 59/59 suites, 0 failures, 0 pending**, using `python tests/run-dictionary-integration.py --with-mnemonic-engine --out .work/first-approved-pack-gates`. The actual-pack suite passes all **16 check groups**. Catalog regeneration/check and whitespace checks also pass.

- [quality-gates.json](quality-gates.json): complete production/integration and mnemonic suite results, commands, exit codes and qualifications.
- [results.json](results.json): actual production projection, all six exact default texts on desktop/mobile, overview/detail concordance, explicit primary selection and reload, no progress/FSRS writes from viewing, legacy ID/index and personal precedence, import/export with nonempty FSRS/history/archive, unknown records/metadata and graded-content identity preservation. No approvals/publication fixtures are injected into this suite.
- All 7,149 frozen legacy IDs, text, labels and order, 2,383 canonical Kanji, the other embedded datasets, source attribution and FSRS/storage runtime are checked against the preserved baseline. Invalid import rejection remains atomic.
- Source-only offline rebuild is deterministic, preserves curation and rejects unsupported input fields. Publication lifecycle/tamper/shape-gate tests retain separate synthetic fixtures.

All twelve screenshots were visually inspected; mnemonic text is visible within the detail viewport. Examples: [desktop 休](1366-primary-kanji-4F11.png), [desktop 明](1366-primary-kanji-660E.png), [mobile 本](390-primary-kanji-672C.png), [mobile 聞](390-primary-kanji-805E.png). The directory contains desktop/mobile captures for every approved character.

Independent linguistic review, learning-outcome evaluation, physical mobile/stylus hardware and Firefox/WebKit: **NOT RUN**. Owner approval is acceptance of these authored learning associations and shape links, not historical etymology or independent linguistic accreditation. Test progress is isolated fixture data only.

Scope remains experimental PR #22: no merge, deployment, new PR, batch expansion or Phase 10.5C.
