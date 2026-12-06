"""Phase 10.5D.1 N5 mnemonic audit, dependency order, Batch-1 and preservation tests."""
import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))

import mnemonic_catalog as mc
import mnemonic_n5_audit as audit

APPROVED_SIX = {'休', '聞', '読', '明', '問', '本'}
VALID_CLASSES = {'retain', 'format', 'licensed-reuse', 'editorial-rework', 'shape-image', 'needs-evidence'}
CLEARED_LICENSES = {'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC-BY-SA-3.0'}
FROZEN_SCRIPTS = [
    'graph-ui.js',
    'graph-engine.js',
    'recognition-engine.js',
    'recognition-source.js',
    'practice-engine.js',
    'practice-store.js',
    'practice-writing.js',
    'practice-ui.js',
    'personal-integrity.js',
    'personal-files.js',
    'personal-learning.js',
    'history-archive.js',
    'workspace-shell.js',
]


class Phase105D1Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = audit.load_inputs(ROOT)
        cls.resolver = mc.Resolver(cls.inputs['bundle'])
        cls.sources = audit.build_validation_sources(ROOT, cls.inputs)
        cls.d_dir = ROOT / 'docs/research/phase10.5d1'
        cls.audit_84 = json.loads((cls.d_dir / 'n5-audit-84.json').read_text(encoding='utf8'))
        cls.dep_order = json.loads((cls.d_dir / 'n5-dependency-order.json').read_text(encoding='utf8'))
        cls.batch1 = json.loads((cls.d_dir / 'n5-batch1-candidates.json').read_text(encoding='utf8'))
        cls.stats = json.loads((cls.d_dir / 'workload-stats.json').read_text(encoding='utf8'))

    def test_audit_covers_exact_84_n5_kanji_and_matches_resolver(self):
        expected_n5 = {r['id']: r for r in self.inputs['bundle']['records'] if r['jlptLevel'] == 'N5'}
        self.assertEqual(len(expected_n5), 84)
        self.assertEqual(self.audit_84['totalN5Kanji'], 84)
        dossiers = self.audit_84['dossiers']
        self.assertEqual({d['nodeId'] for d in dossiers}, set(expected_n5))
        for d in dossiers:
            self.assertIn(d['classification'], VALID_CLASSES)
            if d['alreadyApprovedPrimary']:
                self.assertEqual(d['classification'], 'retain')
            res_d = self.resolver.dossier(d['nodeId'])
            self.assertEqual(
                [c['occurrenceId'] for c in d['directComponents']],
                [c['occurrenceId'] for c in res_d['components'] if c['direct']],
            )
            self.assertEqual(
                [c['occurrenceId'] for c in d['nestedComponents']],
                [c['occurrenceId'] for c in res_d['components'] if not c['direct']],
            )
            self.assertTrue(all(x['assumesLearnerMastery'] is False for x in d['learnableBeforehandComponents']))
            self.assertGreaterEqual(len(d['legacyVariants']), 1)

        total_fmt = sum(d['formatPreviewChangesCount'] for d in dossiers)
        self.assertEqual(total_fmt, self.stats['formatOnlyEligibleN5Count'])
        self.assertEqual(self.stats['classificationCountsN5']['format'], 0)
        self.assertEqual(sum(self.stats['classificationCountsN5'].values()), 84)

    def test_dependency_order_is_acyclic_topological_and_non_authoritative(self):
        expected_n5_chars = {r['character'] for r in self.inputs['bundle']['records'] if r['jlptLevel'] == 'N5'}
        rows = self.dep_order['order']
        self.assertEqual(len(rows), 84)
        self.assertEqual({r['character'] for r in rows}, expected_n5_chars)
        self.assertEqual([r['rank'] for r in rows], list(range(1, 85)))
        self.assertIs(self.dep_order['canonicalGraphMutated'], False)
        self.assertIs(self.dep_order['jlptLabelsMutated'], False)
        self.assertIs(self.dep_order['assumesLearnerMastery'], False)

        by_char = {r['character']: r for r in rows}
        for r in rows:
            self.assertIs(r['assumesLearnerMastery'], False)
            for p in r['n5Prerequisites']:
                self.assertLess(by_char[p]['layer'], r['layer'])
                self.assertLess(by_char[p]['rank'], r['rank'])

    def test_batch1_is_valid_unapproved_and_bounded(self):
        items = self.batch1['items']
        self.assertLessEqual(len(items), 20)
        self.assertEqual(len(items), 20)
        self.assertEqual(self.batch1['publishedPrimaryChanges'], 0)
        self.assertEqual(self.batch1['automaticApprovals'], 0)
        self.assertEqual(self.batch1['externalLlmApiCalls'], 0)

        by_nid = {r['id']: r for r in self.inputs['bundle']['records']}
        originals = {
            iid: rs[0]
            for iid, rs in self.inputs['catalog']['items'].items()
            if rs[0].get('origin') == 'retained-project' and 'legacyIndex' in rs[0]
        }

        seen_nids = set()
        for item in items:
            nid = item['nodeId']
            rec = by_nid[nid]
            ch = rec['character']
            self.assertEqual(rec['jlptLevel'], 'N5')
            self.assertNotIn(ch, APPROVED_SIX)
            self.assertNotIn(nid, seen_nids)
            seen_nids.add(nid)

            self.assertEqual(item['review']['status'], 'candidate')
            self.assertEqual(item['review']['authority'], 'assistant-screening')
            self.assertEqual(item['review']['decisionRef'], '')
            self.assertEqual(item['shapeReview']['status'], 'candidate')
            self.assertEqual(item['shapeReview']['authority'], 'assistant-screening')
            self.assertEqual(item['shapeReview']['decisionRef'], '')

            mc.validate_item(item, self.resolver, self.sources, originals)
            self.assertTrue(mc.primary_eligible(item, ch, self.resolver, publishing=False))

            for ref in item['sourceRefs']:
                self.assertIn(self.sources[ref['sourceId']]['license'], CLEARED_LICENSES)
            for rel in item['relationships']:
                mc.validate_relationship(rel, self.resolver, self.sources)

            # Check codepoint spans strictly sorted & non-overlapping
            spans = sorted((a['startCodepoint'], a['endCodepoint']) for a in item['anchorSpans'])
            for s, e in spans:
                self.assertTrue(0 <= s < e <= len(item['textVi']))
            for i in range(len(spans) - 1):
                self.assertLessEqual(spans[i][1], spans[i + 1][0])

    def test_deterministic_generation_check(self):
        proc = subprocess.run(
            [sys.executable, str(ROOT / 'scripts/mnemonic_n5_audit.py'), '--check'],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        payload = json.loads(proc.stdout)
        self.assertEqual(payload['status'], 'PASS')

    def test_canonical_data_html_and_frozen_scripts_preserved(self):
        data_diff = subprocess.check_output(
            ['git', 'diff', '--name-only', 'origin/main', '--', 'data/', 'Kanji_N5-N1_Workspace.html'],
            cwd=ROOT,
            text=True,
        ).strip()
        self.assertEqual(data_diff, '')
        script_diff = subprocess.check_output(
            ['git', 'diff', '--name-only', 'origin/main', '--'] + [f'scripts/{s}' for s in FROZEN_SCRIPTS]
            + ['scripts/mnemonic_catalog.py', 'scripts/mnemonic-engine.js', 'scripts/mnemonic-ui.js', 'scripts/mnemonic-ui.css'],
            cwd=ROOT,
            text=True,
        ).strip()
        self.assertEqual(script_diff, '')


if __name__ == '__main__':
    unittest.main(verbosity=2)
