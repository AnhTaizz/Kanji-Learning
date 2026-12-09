"""Phase 10.5D.3 N3 audit, dependency order, phonetic families, confusable separation, multi-batch validation, and synthetic sequential publication tests."""
import copy
import json
import re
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
import mnemonic_n3_enrichment as n3

NEEDS_EVIDENCE_6 = {'表', '飛', '馬', '師', '舞', '僅'}
RESOLVED_7 = {'望', '様', '声', '散', '段', '現', '球'}
EDITED_26 = {
    '身', '幸', '米', '示', '欠', '責', '石', '全',
    '程', '誤',
    '膝', '育', '易', '権', '果',
    '突', '官',
    '命', '変', '常', '局', '成', '太',
    '選', '盗', '観',
}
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
            for m in cls.inputs['registry']['manifests'][:9]
        ]
        cls.published_n3_manifests = [
            mc.read(ROOT / m['path'])
            for m in cls.inputs['registry']['manifests'][9:]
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
        self.assertEqual([len(s) for s in batch_sets], [47, 50, 46, 46, 47, 47, 49, 49])
        self.assertTrue(all(len(s) <= 50 for s in batch_sets))
        self.assertEqual(sum(len(s) for s in batch_sets), 381)

        ne_nids = {r['nodeId'] for r in self.inputs['editorial']['retainedNeedsEvidence']}
        self.assertEqual({self.resolver.nodes[n]['character'] for n in ne_nids}, NEEDS_EVIDENCE_6)

        groups = [pub_nids, ne_nids] + batch_sets
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                self.assertEqual(groups[i] & groups[j], set())

        self.assertEqual(ne_nids | set().union(*batch_sets), n3_nids)
        self.assertEqual(self.audit['n3Total'], 387)
        self.assertEqual(sum(self.audit['classificationCounts'].values()), 387)
        self.assertEqual(self.audit['classificationCounts']['needs-evidence'], 6)
        self.assertEqual(self.audit['classificationCounts']['shape-image'], 22)
        self.assertEqual(self.summary['editedCount'], 26)
        self.assertEqual(self.summary['preservedPriorCount'], 26)
        self.assertEqual(self.summary['retainedUnchangedCount'], 348)
        self.assertEqual({r['character'] for r in self.summary['resolvedFromNeedsEvidence']}, RESOLVED_7)

        kin_dossier = next(r for r in self.audit['dossiers'] if r['character'] == '僅')
        self.assertEqual(kin_dossier['strokeCount'], 12)
        self.assertEqual(kin_dossier['glyphStrokeCount'], 13)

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

        # Phonetic families: all 132 eligible claims across all 73 unique N3 chars are now in candidates (0 in needs-evidence)
        self.assertEqual(self.phon['eligibleClaimCount'], 132)
        self.assertEqual(len(self.phon['eligibleUniqueN3Chars']), 73)
        self.assertEqual(self.phon['eligibleInCandidatesClaimCount'], 132)
        self.assertEqual(len(self.phon['eligibleInCandidatesUniqueChars']), 73)
        self.assertEqual(self.phon['eligibleInNeedsEvidenceChars'], [])
        self.assertEqual(set(self.phon['taxonomyDistinction'].keys()), {
            'physical-component',
            'mnemonic-association',
            'semantic-relationship',
            'phonetic-relationship',
            'historical-etymology',
        })

        edits_by_char = {e['character']: e for e in self.summary['beforeAfterEdits']}
        self.assertEqual(set(edits_by_char.keys()), EDITED_26)
        prior_ids = {e['beforeId'] for e in self.summary['beforeAfterEdits']}
        self.assertEqual(len(prior_ids), 26)
        all_items = {
            self.resolver.nodes[it['nodeId']]['character']: it
            for m in self.n3_manifests
            for it in m['items']
            if it['id'] not in prior_ids
        }
        self.assertEqual(len(all_items), 381)
        phon_items = {ch for ch, it in all_items.items() if any(r['type'] == 'phonetic-relationship' for r in it['relationships'])}
        self.assertEqual(phon_items, set(self.phon['eligibleInCandidatesUniqueChars']))
        self.assertEqual(sum(len(m['relationshipAssertions']) for m in self.n3_manifests), 132)

        # Strict structural / confusable / algorithmic similarity separation
        self.assertEqual(self.struct_conf['curatedConfusionGroupCount'], 9)
        self.assertEqual(self.struct_conf['algorithmicSimilarCharCount'], 119)
        self.assertEqual(self.struct_conf['algorithmicSimilarPairCount'], 205)
        self.assertGreater(self.struct_conf['majorStructuralFamilyCount'], 0)
        self.assertIn('tách hoàn toàn độc lập', self.struct_conf['separationNotice'])

    def test_all_381_candidates_and_26_priors_pass_schema_union_coverage_and_zero_auto_approval(self):
        with patch.object(mc, 'read', n3._release9_reader(ROOT)):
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

        all_manifest_items = [it for m in self.n3_manifests for it in m['items']]
        self.assertEqual(len(all_manifest_items), 381 + 26)
        prior_ids = {e['beforeId'] for e in self.summary['beforeAfterEdits']}
        active_items = [it for it in all_manifest_items if it['id'] not in prior_ids]
        prior_items = [it for it in all_manifest_items if it['id'] in prior_ids]
        self.assertEqual(len(active_items), 381)
        self.assertEqual(len(prior_items), 26)
        for m in self.n3_manifests:
            self.assertIsNone(m['releaseCatalogVersion'])
            self.assertEqual(m['preferences'], {})
            self.assertEqual(m['scopeLevels'], ['N3'])

        shape_chars = set()
        by_nid = {r['id']: r for r in self.inputs['bundle']['records']}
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
            if it in active_items and it['classification'] == 'shape-image':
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
            if it in active_items:
                cov = n3.compute_union_stroke_coverage(it, by_nid[it['nodeId']], self.resolver)
                if it['classification'] == 'component-association':
                    self.assertLessEqual(cov['overlapStrokeCount'], 1)
                    if ch in {'果', '常', '成'}:
                        self.assertEqual(cov['overlapStrokeCount'], 0)

        self.assertEqual(shape_chars, SHAPE_IMAGE_22)

        # Multi-occurrence check in N3 Batch 1: 幾 (幺 x2)
        kiku = next(it for it in active_items if self.resolver.nodes[it['nodeId']]['character'] == '幾')
        kiku_yo = [a for a in kiku['anchorSpans'] if a['character'] == '幺'][0]
        self.assertEqual(len(kiku_yo['occurrenceIds']), 2)

    def test_official_cli_validates_live_published_and_stacked_draft_n3_manifests(self):
        proc_live = subprocess.run([sys.executable, 'scripts/mnemonic_catalog.py', '--check'], cwd=ROOT, capture_output=True, text=True, check=True)
        out_live = json.loads(proc_live.stdout)
        self.assertEqual(out_live['status'], 'PASS')
        self.assertEqual(out_live['catalogVersion'], '10.5d3-n3-batch8-approved')
        self.assertEqual(out_live['publishedPrimary'], 630)
        self.assertEqual(out_live['publishedByLevel'], {'N3': 381, 'N4': 166, 'N5': 83})
        self.assertEqual(out_live['enrichmentNodes'], 624)
        self.assertEqual(out_live['enrichmentItems'], 1319)
        self.assertEqual(out_live['enrichmentPublishedPrimary'], 624)

        hist = mc.read(ROOT / 'data/mnemonic-publication-history.json')
        seal = mc.read(ROOT / 'data/mnemonic-publication-seal.json')
        reg = mc.read(ROOT / 'data/mnemonic-enrichment-registry.json')
        self.assertEqual(len(hist['releases']), 18)
        self.assertEqual(len(seal['releaseHashes']), 18)
        self.assertEqual(len(reg['manifests']), 17)
        self.assertEqual([len(r['records']) for r in hist['releases'][9:]], [32, 47, 50, 46, 46, 47, 47, 49, 49])
        self.assertEqual(sum(len(r['records']) for r in hist['releases'][:10]), 249)
        self.assertEqual(sum(len(r['records']) for r in hist['releases']), 630)

        published = mc.read(ROOT / 'data/mnemonic-published.json')
        self.assertEqual(published['archive'], {})
        prior_ids = {e['beforeId'] for e in self.summary['beforeAfterEdits']}
        for pid in prior_ids:
            self.assertNotIn(pid, published['items'])
        for ch in NEEDS_EVIDENCE_6 | PRIOR_NEEDS_EVIDENCE_4:
            nid = next(r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch)
            self.assertNotIn(nid, published['nodes'])

        # Independent live stroke-coverage & junction check on all 359 published N3 component-association primaries
        by_nid = {r['id']: r for r in self.inputs['bundle']['records']}
        n3_comp_items = [
            it for it in published['items'].values()
            if by_nid[it['nodeId']]['jlptLevel'] == 'N3' and it['classification'] == 'component-association'
        ]
        self.assertEqual(len(n3_comp_items), 359)
        tot_union = 0
        tot_strokes = 0
        uncov_chars = set()
        junctions = set()
        for it in n3_comp_items:
            ch = by_nid[it['nodeId']]['character']
            cov = n3.compute_union_stroke_coverage(it, by_nid[it['nodeId']], self.resolver)
            tot_union += cov['unionStrokeCount']
            tot_strokes += cov['glyphStrokeCount']
            if cov['uncoveredStrokeCount'] > 0:
                uncov_chars.add(ch)
            if cov['overlapStrokeCount'] == 1:
                junctions.add(ch)
            self.assertLessEqual(cov['overlapStrokeCount'], 1)
            for a in it['anchorSpans']:
                if a['referenceKind'] != 'target':
                    for oid in a['occurrenceIds']:
                        occ = next(o for o in self.resolver.dossier(it['nodeId'])['components'] if o['occurrenceId'] == oid)
                        self.assertFalse(occ['partial'])
        self.assertEqual(tot_union, 3567)
        self.assertEqual(tot_strokes, 3634)
        self.assertEqual(len(uncov_chars), 31)
        self.assertEqual(tot_strokes - tot_union, 67)
        self.assertEqual(junctions, {'亡', '識', '曲', '乗', '制', '職', '互', '局', '産'})
        expected_resolved_cov = {'現': (7, 11), '球': (7, 11), '望': (7, 11), '様': (10, 14), '声': (3, 7), '段': (4, 9), '散': (8, 12)}
        for ch, (exp_union, exp_total) in expected_resolved_cov.items():
            nid = next(r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch)
            it = published['items'][published['nodes'][nid]['preferredPrimaryId']]
            cov = n3.compute_union_stroke_coverage(it, by_nid[nid], self.resolver)
            self.assertEqual((cov['unionStrokeCount'], cov['glyphStrokeCount']), (exp_union, exp_total))
            self.assertEqual(cov['overlapStrokeCount'], 0)

        # Stacking unapproved draft N3 manifests on top of live Release #17 fails closed
        cmd = [sys.executable, 'scripts/mnemonic_catalog.py', '--check']
        for m in self.inputs['registry']['manifests']:
            cmd += ['--enrichment', m['path']]
        cmd += ['--enrichment', 'docs/research/phase10.5d3/n3-batch1-enrichment-manifest.json']
        proc_stacked = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        self.assertNotEqual(proc_stacked.returncode, 0)

    def test_isolated_synthetic_sequential_n3_publication_b1_to_b8_preserves_releases_and_legacy(self):
        prev_hist_full = mc.read(ROOT / 'data/mnemonic-publication-history.json')
        prev_seal_full = mc.read(ROOT / 'data/mnemonic-publication-seal.json')
        prev_hist = copy.deepcopy(prev_hist_full)
        prev_seal = copy.deepcopy(prev_seal_full)
        prev_hist['releases'] = prev_hist['releases'][:10]
        prev_seal['releaseHashes'] = prev_seal['releaseHashes'][:10]
        self.assertEqual(len(prev_hist['releases']), 10)
        hist = copy.deepcopy(prev_hist)
        seal = copy.deepcopy(prev_seal)
        base_enrichment = copy.deepcopy(self.published_manifests)
        prior_ids = {e['beforeId'] for e in self.summary['beforeAfterEdits']}

        expected_totals = [296, 346, 392, 438, 485, 532, 581, 630]
        for idx, bmanifest in enumerate(self.n3_manifests, 1):
            m = copy.deepcopy(bmanifest)
            rel_ver = f'synthetic-10.5d3-n3-b{idx}'
            m['releaseCatalogVersion'] = rel_ver
            for it in m['items']:
                if it['id'] in prior_ids:
                    continue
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
            for pid in prior_ids:
                self.assertNotIn(pid, res['published']['items'])

        self.assertEqual(len(hist['releases']), 18)
        self.assertEqual(len(seal['releaseHashes']), 18)
        self.assertEqual(hist['releases'][:10], prev_hist['releases'])
        self.assertEqual(seal['releaseHashes'][:10], prev_seal['releaseHashes'])
        for ch in NEEDS_EVIDENCE_6 | PRIOR_NEEDS_EVIDENCE_4:
            nid = next(r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch)
            self.assertNotIn(nid, res['published']['nodes'])

    def test_negative_gates_fail_closed(self):
        resolver = self.resolver

        with patch.object(mc, 'read', n3._release9_reader(ROOT)):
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

            # 6. Partial component anchor fails closed (e.g. 現 partial 王 = glyph-073fe:o1)
            m_partial = copy.deepcopy(self.n3_manifests[6])
            gen_it = next(x for x in m_partial['items'] if x['nodeId'] == 'kanji-73FE')
            comp_span = next(a for a in gen_it['anchorSpans'] if a['referenceKind'] != 'target')
            comp_span['occurrenceIds'] = ['glyph-073fe:o1']
            with self.assertRaises((ValueError, SystemExit)):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.published_manifests + [m_partial], use_registry=False)

        # 7. Pilot / default validate_item still rejects N3 outside N5-N4 scope
        with self.assertRaises((ValueError, SystemExit)):
            mc.validate_item(gen_it, resolver, self.n3_manifests[6]['sources'], {}, allowed_levels=('N5', 'N4'))

        # 8. >6-stroke simple-glyph fails primary_eligible (e.g. 身 = 7 strokes)
        shin_item = copy.deepcopy(next(it for it in self.n3_manifests[0]['items'] if resolver.nodes[it['nodeId']]['character'] == '身'))
        shin_item['shapeReview']['imageBasis'] = 'simple-glyph'
        self.assertFalse(mc.primary_eligible(shin_item, '身', resolver, publishing=False))

    def test_deterministic_generation_and_data_html_frozen_preservation(self):
        proc = subprocess.run([sys.executable, 'scripts/mnemonic_n3_enrichment.py', '--check', '--historical'], cwd=ROOT, capture_output=True, text=True, check=True)
        payload = json.loads(proc.stdout)
        self.assertEqual(payload['status'], 'PASS')
        self.assertEqual(payload['bundleRev'], n3.HISTORICAL_BUNDLE_COMMIT)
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
        with tempfile.TemporaryDirectory(dir=ROOT / '.work', prefix='hist-n3-neg-') as tmp:
            tmp_path = Path(tmp)
            dst_dir = tmp_path / 'docs/research/phase10.5d3'
            dst_dir.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(self.d_dir, dst_dir)
            tampered_audit = json.loads((dst_dir / 'n3-audit-387.json').read_text(encoding='utf-8'))
            tampered_audit['dossiers'][0]['hanViet'] = 'TamperedReading'
            (dst_dir / 'n3-audit-387.json').write_text(json.dumps(tampered_audit, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Deterministic drift detected'):
                n3.check_outputs(ROOT, bundle_rev=n3.HISTORICAL_BUNDLE_COMMIT, target_root=tmp_path)


if __name__ == '__main__':
    unittest.main(verbosity=2)
