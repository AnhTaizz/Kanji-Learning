"""Phase 10.5D.2 N4 audit, dependency order, phonetic families, multi-batch validation, and synthetic sequential publication tests."""
import copy
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))

import mnemonic_catalog as mc
import mnemonic_publication as pub
import mnemonic_n4_enrichment as n4

PUBLISHED_N4_RETAIN = {'問', '明'}
NEEDS_EVIDENCE_3 = {'飲', '飯', '鳥'}
RESOLVED_2 = {'痩', '験'}
EDITED_33_CHARS = {
    '夕', '手', '立', '世', '以', '少', '不',
    '紙', '服',
    '者', '青', '売', '切', '楽', '開', '銀',
    '業', '魚', '品', '思', '朝', '死', '新', '別',
    '旅', '強', '族', '悪', '堂', '着', '漢', '質', '親',
}
PHONETIC_19_CHARS = {
    '仕', '借', '凄', '味', '姉', '持', '教', '洋', '理', '町',
    '界', '病', '究', '紙', '花', '貸', '起', '週', '館',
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


class Phase105D2N4Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = n4.load_n4_inputs(ROOT)
        cls.resolver = mc.Resolver(cls.inputs['bundle'])
        cls.d_dir = ROOT / 'docs/research/phase10.5d2'
        cls.n5_manifests = [
            mc.read(ROOT / f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json')
            for i in (1, 2, 3, 4)
        ]
        cls.n4_manifests = [
            mc.read(cls.d_dir / f'n4-batch{i}-enrichment-manifest.json')
            for i in (1, 2, 3, 4, 5)
        ]
        cls.audit = mc.read(cls.d_dir / 'n4-audit-169.json')
        cls.dep = mc.read(cls.d_dir / 'n4-dependency-order.json')
        cls.phon = mc.read(cls.d_dir / 'n4-phonetic-families.json')
        cls.summary = mc.read(cls.d_dir / 'n4-enrichment-summary.json')

    def _release4_reader(self):
        original_read = mc.read
        full_h = original_read(ROOT / 'data/mnemonic-publication-history.json')
        full_s = original_read(ROOT / 'data/mnemonic-publication-seal.json')

        def _reader(path):
            name = Path(path).name
            if name == 'mnemonic-publication-history.json':
                return {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:5])}
            if name == 'mnemonic-publication-seal.json':
                return {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:5])}
            return original_read(path)

        return _reader, {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:5])}, {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:5])}

    def test_exact_169_n4_disjoint_partition_and_zero_overlap_with_active_85(self):
        n4_recs = [r for r in self.inputs['bundle']['records'] if r['jlptLevel'] == 'N4']
        n4_nids = {r['id'] for r in n4_recs}
        self.assertEqual(len(n4_nids), 169)

        pub_nids = set(self.inputs['published']['nodes'].keys())
        self.assertEqual(len(pub_nids), 85)
        pub_n4_nids = {n for n in pub_nids if self.resolver.nodes[n]['jlptLevel'] == 'N4'}
        self.assertEqual({self.resolver.nodes[n]['character'] for n in pub_n4_nids}, PUBLISHED_N4_RETAIN)

        batch_sets = [set(m['batchNodeIds']) for m in self.n4_manifests]
        self.assertEqual([len(s) for s in batch_sets], [33, 33, 33, 33, 32])
        self.assertEqual(sum(len(s) for s in batch_sets), 164)

        ne_nids = {r['nodeId'] for r in self.inputs['editorial']['retainedNeedsEvidence']}
        self.assertEqual({self.resolver.nodes[n]['character'] for n in ne_nids}, NEEDS_EVIDENCE_3)

        groups = [pub_nids, ne_nids] + batch_sets
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                self.assertEqual(groups[i] & groups[j], set())

        self.assertEqual(pub_n4_nids | ne_nids | set().union(*batch_sets), n4_nids)
        self.assertEqual(self.audit['n4Total'], 169)
        self.assertEqual(sum(self.audit['classificationCounts'].values()), 169)

    def test_dependency_order_acyclic_and_phonetic_families_grounded(self):
        ranks = {r['character']: r['rank'] for r in self.dep['order']}
        layers = {r['character']: r['layer'] for r in self.dep['order']}
        self.assertEqual(len(ranks), 169)
        self.assertEqual(sorted(ranks.values()), list(range(1, 170)))
        for row in self.dep['order']:
            for pre in row['n4Prereqs']:
                self.assertLess(layers[pre], row['layer'])
                self.assertLess(ranks[pre], row['rank'])

        # Phonetic families: 34 eligible claims on 21 N4 chars, 20 ineligible claims excluded
        self.assertEqual(self.phon['eligibleClaimCount'], 34)
        self.assertEqual(len(self.phon['eligibleUniqueN4Chars']), 21)
        self.assertEqual(self.phon['ineligibleClaimCount'], 20)

        # Verify only active non-prior items carry phonetic assertions cleanly
        edits_by_char = {e['character']: e for e in self.summary['beforeAfterEdits']}
        self.assertEqual(set(edits_by_char.keys()), EDITED_33_CHARS)
        prior_ids = {e['beforeId'] for e in self.summary['beforeAfterEdits']}
        all_items = {}
        for m in self.n4_manifests:
            for it in m['items']:
                if it['id'] not in prior_ids:
                    all_items[self.resolver.nodes[it['nodeId']]['character']] = it
        self.assertEqual(len(all_items), 164)
        phon_items = {ch for ch, it in all_items.items() if any(r['type'] == 'phonetic-relationship' for r in it['relationships'])}
        self.assertEqual(phon_items, PHONETIC_19_CHARS)

        # Verify rejected phonetic candidates (e.g. 海/毎, 注/主, 妹/未, 旅/方, 歌/可, 験/㑒, 痩/叟) have 0 phonetic claims
        for ch in ('海', '注', '妹', '作', '歌', '英', '映', '地', '通', '店', '勉', '坊', '曜', '験', '痩'):
            self.assertEqual(all_items[ch]['relationships'], [])

    def test_all_164_candidates_and_33_preserved_priors_pass_schema_and_no_auto_approval(self):
        reader4, _, _ = self._release4_reader()
        with patch.object(mc, 'read', reader4):
            res = mc.build_catalog(
                ROOT,
                self.inputs['bundle'],
                self.inputs['legacy'],
                write=False,
                enrichment=self.n5_manifests + self.n4_manifests,
                use_registry=False,
            )
        self.assertEqual(len(res['published']['items']), 85)
        self.assertEqual(res['published']['catalogVersion'], '10.5d1-n5-batch4-approved')

        all_manifest_items = [it for m in self.n4_manifests for it in m['items']]
        self.assertEqual(len(all_manifest_items), 164 + 33)
        prior_ids = {e['beforeId'] for e in self.summary['beforeAfterEdits']}
        active_items = [it for it in all_manifest_items if it['id'] not in prior_ids]
        prior_items = [it for it in all_manifest_items if it['id'] in prior_ids]
        self.assertEqual(len(active_items), 164)
        self.assertEqual(len(prior_items), 33)
        for m in self.n4_manifests:
            self.assertIsNone(m['releaseCatalogVersion'])
            self.assertEqual(m['preferences'], {})
            self.assertEqual(m['scopeLevels'], ['N4'])

        for it in active_items + prior_items:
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
            for a in it['anchorSpans']:
                self.assertEqual(it['textVi'][a['startCodepoint']:a['endCodepoint']], f"{a['conceptVi']} ({a['character']})")
                if a['referenceKind'] != 'target':
                    for oid in a['occurrenceIds']:
                        occ = next(o for o in self.resolver.dossier(it['nodeId'])['components'] if o['occurrenceId'] == oid)
                        self.assertFalse(occ['partial'])
                        self.assertEqual(occ['character'], a['character'])

        by_char = {self.resolver.nodes[it['nodeId']]['character']: it for it in active_items}
        # Verify resolved 痩 (12/12 strokes, 0 partial anchors) and 験 (18/18 strokes, 0 partial anchors)
        for ch in RESOLVED_2:
            it = by_char[ch]
            stroke_cov = set()
            for oid in it['shapeReview']['usefulAnchorOccurrenceIds']:
                occ = next(o for o in self.resolver.dossier(it['nodeId'])['components'] if o['occurrenceId'] == oid)
                self.assertFalse(occ['partial'])
                stroke_cov.update(occ['strokeIds'])
            self.assertEqual(len(stroke_cov), len(self.resolver.glyphs[it['nodeId']]['strokes']))

        # Multi-occurrence checks: 品 (口 x3) and 質 (斤 x2) and 歌 (可 x2) and 朝 (十 x2) and 験 (人 x2 distinct spans)
        hin_kuchi = [a for a in by_char['品']['anchorSpans'] if a['character'] == '口'][0]
        self.assertEqual(len(hin_kuchi['occurrenceIds']), 3)
        shitsu_kin = [a for a in by_char['質']['anchorSpans'] if a['character'] == '斤'][0]
        self.assertEqual(len(shitsu_kin['occurrenceIds']), 2)
        uta_ka = [a for a in by_char['歌']['anchorSpans'] if a['character'] == '可'][0]
        self.assertEqual(len(uta_ka['occurrenceIds']), 2)
        asa_juu = [a for a in by_char['朝']['anchorSpans'] if a['character'] == '十'][0]
        self.assertEqual(len(asa_juu['occurrenceIds']), 2)

    def test_official_cli_validates_live_published_and_draft_check(self):
        proc_live = subprocess.run([sys.executable, 'scripts/mnemonic_catalog.py', '--check'], cwd=ROOT, capture_output=True, text=True, check=True)
        out_live = json.loads(proc_live.stdout)
        self.assertEqual(out_live['status'], 'PASS')
        self.assertEqual(out_live['catalogVersion'], '10.5d3-n3-batch8-approved')
        self.assertEqual(out_live['publishedPrimary'], 630)
        self.assertEqual(out_live['publishedByLevel'], {'N3': 381, 'N4': 166, 'N5': 83})
        self.assertEqual(out_live['enrichmentNodes'], 79 + 164 + 381)
        self.assertEqual(out_live['enrichmentItems'], 170 + 164 + 197 + 407 + 381)
        self.assertEqual(out_live['enrichmentPublishedPrimary'], 79 + 164 + 381)

        cmd = [sys.executable, 'scripts/mnemonic_catalog.py', '--check']
        for i in (1, 2, 3, 4):
            cmd += ['--enrichment', f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json']
        for i in (1, 2, 3, 4, 5):
            cmd += ['--enrichment', f'docs/research/phase10.5d2/n4-batch{i}-enrichment-manifest.json']
        # Ensure live CLI with draft N4 manifests is rejected cleanly unless release ledger is at Release #4
        proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        self.assertNotEqual(proc.returncode, 0)

    def test_isolated_synthetic_sequential_n4_publication_b1_to_b5_preserves_releases_and_legacy(self):
        reader4, hist, seal = self._release4_reader()
        prev_hist = copy.deepcopy(hist)
        prev_seal = copy.deepcopy(seal)
        base_enrichment = copy.deepcopy(self.n5_manifests)
        prior_ids = {e['beforeId'] for e in self.summary['beforeAfterEdits']}

        expected_totals = [85 + 33, 85 + 66, 85 + 99, 85 + 132, 85 + 164]
        for idx, bmanifest in enumerate(self.n4_manifests, 1):
            m = copy.deepcopy(bmanifest)
            rel_ver = f'synthetic-10.5d2-n4-b{idx}'
            m['releaseCatalogVersion'] = rel_ver
            for it in m['items']:
                if it['id'] in prior_ids:
                    continue
                nid = it['nodeId']
                it['review']['status'] = 'approved'
                it['review']['authority'] = 'owner'
                it['review']['reviewer'] = 'owner'
                it['review']['decisionRef'] = f'synthetic-n4-batch{idx}#approved'
                it['shapeReview']['status'] = 'accepted'
                it['shapeReview']['authority'] = 'owner'
                it['shapeReview']['reviewer'] = 'owner'
                it['shapeReview']['decisionRef'] = f'synthetic-n4-batch{idx}#shape-accepted'
                m['preferences'][nid] = {'preferredPrimaryId': it['id'], 'optionalHintIds': []}
            base_enrichment.append(m)

            cur_h = copy.deepcopy(hist)
            cur_s = copy.deepcopy(seal)
            def _reader(path, h=cur_h, s=cur_s):
                name = Path(path).name
                if name == 'mnemonic-publication-history.json':
                    return h
                if name == 'mnemonic-publication-seal.json':
                    return s
                return mc._orig_read(path) if hasattr(mc, '_orig_read') else json.loads(Path(path).read_text(encoding='utf-8'))

            mc._orig_read = mc.read
            try:
                with patch.object(mc, 'read', _reader):
                    res = mc.build_catalog(
                        ROOT,
                        self.inputs['bundle'],
                        self.inputs['legacy'],
                        write=False,
                        publication_decision=f'synthetic-n4-batch{idx}#approved',
                        enrichment=base_enrichment,
                        use_registry=False,
                    )
            finally:
                delattr(mc, '_orig_read')

            prep = res['publicationPreparation']
            pub.verify_append_only(hist, seal, prep['history'], prep['seal'])
            hist, seal = prep['history'], prep['seal']
            self.assertEqual(len(res['published']['items']), expected_totals[idx - 1])
            self.assertEqual(res['published']['archive'], {})
            self.assertEqual(res['catalog']['relationships'] and len(res['catalog']['items']) >= 7149, True)
            # Preserved 33 prior v1 IDs remain unpublished
            for pid in prior_ids:
                self.assertNotIn(pid, res['published']['items'])

        self.assertEqual(len(hist['releases']), 10)
        self.assertEqual(len(seal['releaseHashes']), 10)
        # Prior 5 releases #0..#4 untouched
        self.assertEqual(hist['releases'][:5], prev_hist['releases'])
        self.assertEqual(seal['releaseHashes'][:5], prev_seal['releaseHashes'])
        # Retained needs-evidence 3 N4 + 無 N5 remain unpublished
        for ch in NEEDS_EVIDENCE_3 | {'無'}:
            nid = [r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch][0]
            self.assertNotIn(nid, res['published']['nodes'])

    def test_negative_gates_fail_closed(self):
        resolver = self.resolver
        reader4, _, _ = self._release4_reader()
        b1 = copy.deepcopy(self.n4_manifests[0])
        b1['items'][0]['review']['status'] = 'approved'
        b1['items'][0]['review']['authority'] = 'assistant-screening'
        b1['items'][0]['review']['decisionRef'] = ''
        with patch.object(mc, 'read', reader4):
            with self.assertRaises((ValueError, SystemExit)):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.n5_manifests + [b1], use_registry=False)

        # Tampered source sha256 fails closed
        b1_hash = copy.deepcopy(self.n4_manifests[0])
        b1_hash['items'][0]['derivation']['originalTextSha256'] = '0' * 64
        with patch.object(mc, 'read', reader4):
            with self.assertRaises((ValueError, SystemExit)):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.n5_manifests + [b1_hash], use_registry=False)

        # Partial component anchor fails closed (e.g. 理 partial 王 = glyph-07406:o1)
        b2_partial = copy.deepcopy(self.n4_manifests[1])
        ri_item = next(it for it in b2_partial['items'] if it['nodeId'] == 'kanji-7406')
        ri_item['anchorSpans'][0]['occurrenceIds'] = ['glyph-07406:o1']
        with patch.object(mc, 'read', reader4):
            with self.assertRaises((ValueError, SystemExit)):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.n5_manifests + [b2_partial], use_registry=False)

        # >6 stroke simple-glyph gate
        target_it = copy.deepcopy(self.n4_manifests[4]['items'][0])
        target_it['classification'] = 'shape-image'
        target_it['shapeReview']['imageBasis'] = 'simple-glyph'
        target_it['imageExceptionVi'] = 'invalid'
        self.assertFalse(mc.primary_eligible(target_it, self.resolver.nodes[target_it['nodeId']]['character'], resolver, publishing=False))

    def test_deterministic_generation_and_data_html_frozen_preservation(self):
        proc = subprocess.run([sys.executable, 'scripts/mnemonic_n4_enrichment.py', '--check', '--historical'], cwd=ROOT, capture_output=True, text=True, check=True)
        payload = json.loads(proc.stdout)
        self.assertEqual(payload['status'], 'PASS')
        self.assertEqual(payload['bundleRev'], n4.HISTORICAL_BUNDLE_COMMIT)
        published_doc = mc.read(ROOT / 'data/mnemonic-published.json')
        expected_catalog_tag = (
            '<script type="application/json" id="mnemonicCatalogDataset">'
            + json.dumps(published_doc, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
            + '</script>'
        )
        html_text = (ROOT / 'Kanji_N5-N1_Workspace.html').read_text(encoding='utf-8')
        self.assertIn(expected_catalog_tag, html_text)
        stable_html = ROOT.parents[1] / '.work/stable-v0.10.4.1/Kanji_N5-N1_Workspace.html'
        if stable_html.exists():
            self.assertEqual(
                mc.file_hash(stable_html),
                '086f620d0a38c56f472d0cde9a845b080020a8d852faf724fabcf526527809c6',
            )
        for name in FROZEN_SCRIPTS:
            self.assertTrue((ROOT / 'scripts' / name).exists())

    def test_historical_tamper_rejected(self):
        (ROOT / '.work').mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=ROOT / '.work', prefix='hist-n4-neg-') as tmp:
            tmp_path = Path(tmp)
            dst_dir = tmp_path / 'docs/research/phase10.5d2'
            dst_dir.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(self.d_dir, dst_dir)
            tampered_audit = json.loads((dst_dir / 'n4-audit-169.json').read_text(encoding='utf-8'))
            tampered_audit['dossiers'][0]['hanViet'] = 'TamperedReading'
            (dst_dir / 'n4-audit-169.json').write_text(json.dumps(tampered_audit, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Deterministic drift detected'):
                n4.check_outputs(ROOT, bundle_rev=n4.HISTORICAL_BUNDLE_COMMIT, target_root=tmp_path)


if __name__ == '__main__':
    unittest.main(verbosity=2)
