"""Phase 10.5D.3 N3 audit, dependency order, phonetic families, confusable separation, multi-batch validation, and synthetic sequential publication tests."""
import copy
import json
import re
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))

import mnemonic_catalog as mc
import mnemonic_publication as pub
import mnemonic_n3_enrichment as n3

NEEDS_EVIDENCE_13 = {'表', '現', '球', '望', '様', '声', '段', '飛', '馬', '師', '舞', '僅', '散'}
PRIOR_NEEDS_EVIDENCE_4 = {'無', '飲', '飯', '鳥'}
SHAPE_IMAGE_22 = {
    '与', '収', '夫', '欠', '王', '号', '平', '未', '末', '民', '由',
    '申', '石', '示', '全', '共', '米', '老', '耳', '身', '非', '面',
}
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


class Phase105D3N3Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = n3.load_n3_inputs(ROOT)
        cls.resolver = mc.Resolver(cls.inputs['bundle'])
        cls.d_dir = ROOT / 'docs/research/phase10.5d3'
        cls.published_manifests = [
            mc.read(ROOT / m['path'])
            for m in cls.inputs['registry']['manifests']
        ]
        cls.n3_manifests = [
            mc.read(cls.d_dir / f'n3-batch{i}-enrichment-manifest.json')
            for i in range(1, 9)
        ]
        cls.audit = mc.read(cls.d_dir / 'n3-audit-387.json')
        cls.dep = mc.read(cls.d_dir / 'n3-dependency-order.json')
        cls.phon = mc.read(cls.d_dir / 'n3-phonetic-families.json')
        cls.struct_conf = mc.read(cls.d_dir / 'n3-structural-confusable-groups.json')
        cls.summary = mc.read(cls.d_dir / 'n3-enrichment-summary.json')

    def test_exact_387_n3_disjoint_partition_and_zero_overlap_with_active_249(self):
        n3_recs = [r for r in self.inputs['bundle']['records'] if r['jlptLevel'] == 'N3']
        n3_nids = {r['id'] for r in n3_recs}
        self.assertEqual(len(n3_nids), 387)

        pub_nids = set(self.inputs['published']['nodes'].keys())
        self.assertEqual(len(pub_nids), 249)
        pub_n3_nids = {n for n in pub_nids if self.resolver.nodes[n]['jlptLevel'] == 'N3'}
        self.assertEqual(pub_n3_nids, set())

        batch_sets = [set(m['batchNodeIds']) for m in self.n3_manifests]
        self.assertEqual([len(s) for s in batch_sets], [47, 48, 45, 45, 47, 46, 48, 48])
        self.assertTrue(all(len(s) <= 50 for s in batch_sets))
        self.assertEqual(sum(len(s) for s in batch_sets), 374)

        ne_nids = {r['nodeId'] for r in self.inputs['editorial']['retainedNeedsEvidence']}
        self.assertEqual({self.resolver.nodes[n]['character'] for n in ne_nids}, NEEDS_EVIDENCE_13)

        groups = [pub_nids, ne_nids] + batch_sets
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                self.assertEqual(groups[i] & groups[j], set())

        self.assertEqual(ne_nids | set().union(*batch_sets), n3_nids)
        self.assertEqual(self.audit['n3Total'], 387)
        self.assertEqual(sum(self.audit['classificationCounts'].values()), 387)
        self.assertEqual(self.audit['classificationCounts']['needs-evidence'], 13)
        self.assertEqual(self.audit['classificationCounts']['shape-image'], 22)

    def test_dependency_order_acyclic_cross_batch_dag_and_phonetic_and_confusable_separation(self):
        ranks = {r['character']: r['rank'] for r in self.dep['order']}
        layers = {r['character']: r['layer'] for r in self.dep['order']}
        batches = {r['character']: r['batchKey'] for r in self.dep['order']}
        self.assertEqual(len(ranks), 387)
        self.assertEqual(sorted(ranks.values()), list(range(1, 388)))
        for row in self.dep['order']:
            for pre in row['n3Prereqs']:
                self.assertLess(layers[pre], row['layer'])
                self.assertLess(ranks[pre], row['rank'])
                if batches[row['character']].startswith('batch'):
                    self.assertTrue(batches[pre].startswith('batch'))
                    self.assertLess(
                        int(batches[pre].replace('batch', '')),
                        int(batches[row['character']].replace('batch', '')),
                    )

        # Phonetic families: 132 eligible claims across 73 unique N3 chars (128 in 70 candidates + 4 in 3 needs-evidence)
        self.assertEqual(self.phon['eligibleClaimCount'], 132)
        self.assertEqual(len(self.phon['eligibleUniqueN3Chars']), 73)
        self.assertEqual(self.phon['eligibleInCandidatesClaimCount'], 128)
        self.assertEqual(len(self.phon['eligibleInCandidatesUniqueChars']), 70)
        self.assertEqual(set(self.phon['eligibleInNeedsEvidenceChars']), {'球', '望', '様'})
        self.assertEqual(set(self.phon['taxonomyDistinction'].keys()), {
            'physical-component',
            'mnemonic-association',
            'semantic-relationship',
            'phonetic-relationship',
            'historical-etymology',
        })

        all_items = {
            self.resolver.nodes[it['nodeId']]['character']: it
            for m in self.n3_manifests
            for it in m['items']
        }
        self.assertEqual(len(all_items), 374)
        phon_items = {ch for ch, it in all_items.items() if any(r['type'] == 'phonetic-relationship' for r in it['relationships'])}
        self.assertEqual(phon_items, set(self.phon['eligibleInCandidatesUniqueChars']))
        self.assertEqual(sum(len(m['relationshipAssertions']) for m in self.n3_manifests), 128)

        # Strict structural / confusable / algorithmic similarity separation
        self.assertEqual(self.struct_conf['curatedConfusionGroupCount'], 9)
        self.assertEqual(self.struct_conf['algorithmicSimilarCharCount'], 119)
        self.assertEqual(self.struct_conf['algorithmicSimilarPairCount'], 205)
        self.assertGreater(self.struct_conf['majorStructuralFamilyCount'], 0)
        self.assertIn('tách hoàn toàn độc lập', self.struct_conf['separationNotice'])

    def test_all_374_candidates_pass_schema_and_zero_auto_approval(self):
        res = mc.build_catalog(
            ROOT,
            self.inputs['bundle'],
            self.inputs['legacy'],
            write=False,
            enrichment=self.published_manifests + self.n3_manifests,
            use_registry=False,
        )
        self.assertEqual(len(res['published']['items']), 249)
        self.assertEqual(res['published']['catalogVersion'], '10.5d2-n4-batch5-approved')

        all_items = [it for m in self.n3_manifests for it in m['items']]
        self.assertEqual(len(all_items), 374)
        for m in self.n3_manifests:
            self.assertIsNone(m['releaseCatalogVersion'])
            self.assertEqual(m['preferences'], {})
            self.assertEqual(m['scopeLevels'], ['N3'])

        shape_chars = set()
        for it in all_items:
            ch = self.resolver.nodes[it['nodeId']]['character']
            self.assertEqual(it['revision'], 1)
            self.assertEqual(it['id'], mc.candidate_id(it['nodeId'], it['textVi']))
            self.assertEqual(it['review']['status'], 'candidate')
            self.assertEqual(it['review']['authority'], 'assistant-screening')
            self.assertEqual(it['review']['decisionRef'], '')
            self.assertEqual(it['shapeReview']['status'], 'candidate')
            self.assertEqual(it['shapeReview']['decisionRef'], '')
            self.assertIsNotNone(it['derivation'])
            self.assertIsNotNone(it['supersedes'])
            self.assertIn(it['id'], res['catalog']['items'])
            self.assertTrue(mc.primary_eligible(it, ch, self.resolver, publishing=False), f'primary_eligible failed for {ch}')
            if it['classification'] == 'shape-image':
                shape_chars.add(ch)
            anchored_chars = {a['character'] for a in it['anchorSpans']}
            for p in re.findall(r'\(([\u3400-\u9fff\u2e80-\u2eff\uf900-\ufaff]+)\)', it['textVi']):
                self.assertIn(p, anchored_chars, f'Unanchored parenthesized CJK {p} in {ch}')
            for a in it['anchorSpans']:
                self.assertEqual(it['textVi'][a['startCodepoint']:a['endCodepoint']], f"{a['conceptVi']} ({a['character']})")
                if a['referenceKind'] != 'target':
                    for oid in a['occurrenceIds']:
                        occ = next(o for o in self.resolver.dossier(it['nodeId'])['components'] if o['occurrenceId'] == oid)
                        self.assertFalse(occ['partial'])
                        self.assertEqual(occ['character'], a['character'])

        self.assertEqual(shape_chars, SHAPE_IMAGE_22)

        # Multi-occurrence check in N3 Batch 1: 幾 (幺 x2)
        kiku = next(it for it in self.n3_manifests[0]['items'] if self.resolver.nodes[it['nodeId']]['character'] == '幾')
        kiku_yo = [a for a in kiku['anchorSpans'] if a['character'] == '幺'][0]
        self.assertEqual(len(kiku_yo['occurrenceIds']), 2)

    def test_official_cli_validates_live_published_and_stacked_draft_n3_manifests(self):
        proc_live = subprocess.run([sys.executable, 'scripts/mnemonic_catalog.py', '--check'], cwd=ROOT, capture_output=True, text=True, check=True)
        out_live = json.loads(proc_live.stdout)
        self.assertEqual(out_live['status'], 'PASS')
        self.assertEqual(out_live['catalogVersion'], '10.5d2-n4-batch5-approved')
        self.assertEqual(out_live['publishedPrimary'], 249)
        self.assertEqual(out_live['publishedByLevel'], {'N4': 166, 'N5': 83})

        cmd = [sys.executable, 'scripts/mnemonic_catalog.py', '--check']
        for m in self.inputs['registry']['manifests']:
            cmd += ['--enrichment', m['path']]
        for i in range(1, 9):
            cmd += ['--enrichment', f'docs/research/phase10.5d3/n3-batch{i}-enrichment-manifest.json']
        proc_stacked = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, check=True)
        out_stacked = json.loads(proc_stacked.stdout)
        self.assertEqual(out_stacked['status'], 'PASS')
        self.assertEqual(out_stacked['publishedPrimary'], 249)
        self.assertEqual(out_stacked['publishedByLevel'], {'N4': 166, 'N5': 83})
        self.assertGreaterEqual(out_stacked['enrichmentNodes'], 243 + 374)

    def test_isolated_synthetic_sequential_n3_publication_b1_to_b8_preserves_releases_and_legacy(self):
        prev_hist = mc.read(ROOT / 'data/mnemonic-publication-history.json')
        prev_seal = mc.read(ROOT / 'data/mnemonic-publication-seal.json')
        self.assertEqual(len(prev_hist['releases']), 10)
        hist = copy.deepcopy(prev_hist)
        seal = copy.deepcopy(prev_seal)
        base_enrichment = copy.deepcopy(self.published_manifests)

        expected_totals = [296, 344, 389, 434, 481, 527, 575, 623]
        for idx, bmanifest in enumerate(self.n3_manifests, 1):
            m = copy.deepcopy(bmanifest)
            rel_ver = f'synthetic-10.5d3-n3-b{idx}'
            m['releaseCatalogVersion'] = rel_ver
            for it in m['items']:
                nid = it['nodeId']
                it['review']['status'] = 'approved'
                it['review']['authority'] = 'owner'
                it['review']['reviewer'] = 'owner'
                it['review']['decisionRef'] = f'synthetic-n3-batch{idx}#approved'
                it['shapeReview']['status'] = 'accepted'
                it['shapeReview']['authority'] = 'owner'
                it['shapeReview']['reviewer'] = 'owner'
                it['shapeReview']['decisionRef'] = f'synthetic-n3-batch{idx}#shape-accepted'
                m['preferences'][nid] = {'preferredPrimaryId': it['id'], 'optionalHintIds': []}
            base_enrichment.append(m)

            cur_h = copy.deepcopy(hist)
            cur_s = copy.deepcopy(seal)
            orig_read = mc.read

            def _reader(path, h=cur_h, s=cur_s, orig=orig_read):
                name = Path(path).name
                if name == 'mnemonic-publication-history.json':
                    return h
                if name == 'mnemonic-publication-seal.json':
                    return s
                return orig(path)

            with patch.object(mc, 'read', _reader):
                res = mc.build_catalog(
                    ROOT,
                    self.inputs['bundle'],
                    self.inputs['legacy'],
                    write=False,
                    publication_decision=f'synthetic-n3-batch{idx}#approved',
                    enrichment=base_enrichment,
                    use_registry=False,
                )

            prep = res['publicationPreparation']
            pub.verify_append_only(hist, seal, prep['history'], prep['seal'])
            hist, seal = prep['history'], prep['seal']
            self.assertEqual(len(res['published']['items']), expected_totals[idx - 1])
            self.assertEqual(res['published']['archive'], {})
            self.assertGreaterEqual(len(res['catalog']['items']), 7149)

        self.assertEqual(len(hist['releases']), 18)
        self.assertEqual(len(seal['releaseHashes']), 18)
        self.assertEqual(hist['releases'][:10], prev_hist['releases'])
        self.assertEqual(seal['releaseHashes'][:10], prev_seal['releaseHashes'])
        for ch in NEEDS_EVIDENCE_13 | PRIOR_NEEDS_EVIDENCE_4:
            nid = next(r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch)
            self.assertNotIn(nid, res['published']['nodes'])

    def test_negative_gates_fail_closed(self):
        resolver = self.resolver

        # 1. N2 / N1 scopeLevels fail closed
        for bad_level in ('N2', 'N1'):
            m_bad = copy.deepcopy(self.n3_manifests[0])
            m_bad['scopeLevels'] = [bad_level]
            with self.assertRaises((ValueError, SystemExit)):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.published_manifests + [m_bad], use_registry=False)

        # 2. N3 item placed inside N5/N4-only scopeLevels fails closed
        m_wrong_scope = copy.deepcopy(self.n3_manifests[0])
        m_wrong_scope['scopeLevels'] = ['N4']
        with self.assertRaises((ValueError, SystemExit)):
            mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.published_manifests + [m_wrong_scope], use_registry=False)

        # 3. Unowned approval fails closed
        m_unowned = copy.deepcopy(self.n3_manifests[0])
        m_unowned['items'][0]['review']['status'] = 'approved'
        m_unowned['items'][0]['review']['authority'] = 'assistant-screening'
        m_unowned['items'][0]['review']['decisionRef'] = ''
        with self.assertRaises((ValueError, SystemExit)):
            mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.published_manifests + [m_unowned], use_registry=False)

        # 4. Tampered derivation sha256 fails closed
        m_hash = copy.deepcopy(self.n3_manifests[0])
        m_hash['items'][0]['derivation']['originalTextSha256'] = '0' * 64
        with self.assertRaises((ValueError, SystemExit)):
            mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.published_manifests + [m_hash], use_registry=False)

        # 5. Tampered sourceRegistrySha256 fails closed
        m_reg_hash = copy.deepcopy(self.n3_manifests[0])
        m_reg_hash['sourceRegistrySha256'] = '0' * 64
        with self.assertRaises((ValueError, SystemExit)):
            mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.published_manifests + [m_reg_hash], use_registry=False)

        # 6. Partial component anchor fails closed
        partial_target = None
        for m in self.n3_manifests:
            for it in m['items']:
                if it['classification'] != 'component-association':
                    continue
                partials = [o for o in resolver.dossier(it['nodeId'])['components'] if o['partial'] and o['character']]
                if partials:
                    partial_target = (m, it['nodeId'], partials[0]['occurrenceId'])
                    break
            if partial_target:
                break
        self.assertIsNotNone(partial_target)
        m_partial = copy.deepcopy(partial_target[0])
        pit = next(x for x in m_partial['items'] if x['nodeId'] == partial_target[1])
        comp_span = next(a for a in pit['anchorSpans'] if a['referenceKind'] != 'target')
        comp_span['occurrenceIds'] = [partial_target[2]]
        with self.assertRaises((ValueError, SystemExit)):
            mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.published_manifests + [m_partial], use_registry=False)

        # 7. >6-stroke simple-glyph fails primary_eligible (e.g. 身 = 7 strokes)
        shin_item = copy.deepcopy(next(it for it in self.n3_manifests[0]['items'] if resolver.nodes[it['nodeId']]['character'] == '身'))
        shin_item['shapeReview']['imageBasis'] = 'simple-glyph'
        self.assertFalse(mc.primary_eligible(shin_item, '身', resolver, publishing=False))

    def test_deterministic_generation_and_data_html_frozen_preservation(self):
        proc = subprocess.run([sys.executable, 'scripts/mnemonic_n3_enrichment.py', '--check'], cwd=ROOT, capture_output=True, text=True, check=True)
        self.assertEqual(json.loads(proc.stdout)['status'], 'PASS')
        self.assertEqual(
            mc.file_hash(ROOT / 'Kanji_N5-N1_Workspace.html'),
            'e90be599f5e99ad41d4e3c22b41c8168b0bd4f291e21b5775f72d7e20fd8b52a',
        )
        stable_html = ROOT.parents[1] / '.work/stable-v0.10.4.1/Kanji_N5-N1_Workspace.html'
        if stable_html.exists():
            self.assertEqual(
                mc.file_hash(stable_html),
                '086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6',
            )
        for name in FROZEN_SCRIPTS:
            self.assertTrue((ROOT / 'scripts' / name).exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
