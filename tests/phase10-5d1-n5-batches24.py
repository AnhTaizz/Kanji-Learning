"""Phase 10.5D.1 N5 Batches 2-4 validation, multi-batch synthetic publication, and preservation tests."""
import copy
import json
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))

import mnemonic_catalog as mc
import mnemonic_publication as pub
import mnemonic_n5_audit as audit
import mnemonic_n5_batches24 as b24

ACTIVE_26_CHARS = {'休', '聞', '読', '明', '問', '本', '日', '木', '人', '月', '山', '火', '川', '水', '中', '見', '男', '名', '国', '天', '分', '東', '時', '間', '校', '話'}
RETAINED_1_CHARS = {'無'}
PROMOTED_13_CHARS = {'行', '右', '左', '円', '母', '後', '七', '下', '前', '毎', '先', '北', '電'}
EDITED_12_CHARS = {'生', '友', '右', '左', '書', '来', '百', '西', '半', '前', '貼', '南'}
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


class Phase105D1Batches24Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = audit.load_inputs(ROOT)
        cls.resolver = mc.Resolver(cls.inputs['bundle'])
        cls.d_dir = ROOT / 'docs/research/phase10.5d1'
        cls.b1 = mc.read(ROOT / 'data/mnemonic-enrichment-batches/10.5d1-n5-batch1.json')
        cls.b2 = mc.read(cls.d_dir / 'n5-batch2-enrichment-manifest.json')
        cls.b3 = mc.read(cls.d_dir / 'n5-batch3-enrichment-manifest.json')
        cls.b4 = mc.read(cls.d_dir / 'n5-batch4-enrichment-manifest.json')
        cls.summary = mc.read(cls.d_dir / 'n5-batches-2-4-summary.json')
        cls.spec_doc = mc.read(cls.d_dir / 'n5-editorial-batches-2-4.json')

    def _release_reader(self, count):
        original_read = mc.read
        full_h = original_read(ROOT / 'data/mnemonic-publication-history.json')
        full_s = original_read(ROOT / 'data/mnemonic-publication-seal.json')
        def _reader(path):
            name = Path(path).name
            if name == 'mnemonic-publication-history.json':
                return {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:count])}
            if name == 'mnemonic-publication-seal.json':
                return {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:count])}
            return original_read(path)
        return _reader, {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:count])}, {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:count])}

    def _release1_reader(self):
        return self._release_reader(2)

    def _release4_reader(self):
        return self._release_reader(5)

    def _release9_reader(self):
        return self._release_reader(10)

    def test_exact_84_n5_disjoint_partition_and_zero_overlap_with_active_26(self):
        n5_recs = [r for r in self.inputs['bundle']['records'] if r['jlptLevel'] == 'N5']
        n5_nids = {r['id'] for r in n5_recs}
        hist = mc.read(ROOT / 'data/mnemonic-publication-history.json')
        pub_nids = set(hist['releases'][1]['preferences'])
        self.assertEqual(len(pub_nids), 26)
        pub_n5_nids = {n for n in pub_nids if self.resolver.nodes[n]['jlptLevel'] == 'N5'}
        self.assertEqual(len(pub_n5_nids), 24)

        b2_nids = set(self.b2['batchNodeIds'])
        b3_nids = set(self.b3['batchNodeIds'])
        b4_nids = set(self.b4['batchNodeIds'])
        ret_nids = {r['nodeId'] for r in self.summary['retainedNeedsEvidence']}

        self.assertEqual(len(b2_nids), 20)
        self.assertEqual(len(b3_nids), 20)
        self.assertEqual(len(b4_nids), 19)
        self.assertEqual(len(ret_nids), 1)
        self.assertEqual({r['character'] for r in self.summary['retainedNeedsEvidence']}, RETAINED_1_CHARS)

        groups = [pub_nids, b2_nids, b3_nids, b4_nids, ret_nids]
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                self.assertEqual(groups[i] & groups[j], set())

        self.assertEqual(pub_n5_nids | b2_nids | b3_nids | b4_nids | ret_nids, n5_nids)
        b4_chars = {self.resolver.nodes[n]['character'] for n in b4_nids}
        self.assertTrue(PROMOTED_13_CHARS <= b4_chars)

    def test_all_59_candidates_pass_schema_anchors_derivation_ids_and_editorial_invariants(self):
        reader1, _, _ = self._release1_reader()
        with patch.object(mc, 'read', reader1):
            res = mc.build_catalog(
                ROOT,
                self.inputs['bundle'],
                self.inputs['legacy'],
                write=False,
                enrichment=[self.b1, self.b2, self.b3, self.b4],
                use_registry=False,
            )
        self.assertEqual(len(res['published']['items']), 26)
        self.assertEqual({self.resolver.nodes[n]['character'] for n in res['published']['nodes']}, ACTIVE_26_CHARS)

        all_rows = self.summary['batch2Rows'] + self.summary['batch3Rows'] + self.summary['batch4Rows']
        active_cids = {r['proposedCandidateId'] for r in all_rows}
        superseded_cids = {r['supersededCandidateId'] for r in all_rows if r['supersededCandidateId']}
        self.assertEqual(len(active_cids), 59)
        self.assertEqual(len(superseded_cids), 12)
        self.assertEqual({r['character'] for r in all_rows if r['supersededCandidateId']}, EDITED_12_CHARS)

        all_manifest_items = self.b2['items'] + self.b3['items'] + self.b4['items']
        self.assertEqual(len(all_manifest_items), 71)
        active_items = [it for it in all_manifest_items if it['id'] in active_cids]
        prior_items = [it for it in all_manifest_items if it['id'] in superseded_cids]
        self.assertEqual(len(active_items), 59)
        self.assertEqual(len(prior_items), 12)

        for item in active_items + prior_items:
            ch = self.resolver.nodes[item['nodeId']]['character']
            self.assertEqual(item['revision'], 1)
            self.assertEqual(item['id'], mc.candidate_id(item['nodeId'], item['textVi']))
            self.assertEqual(item['review']['status'], 'candidate')
            self.assertEqual(item['review']['authority'], 'assistant-screening')
            self.assertEqual(item['review']['decisionRef'], '')
            self.assertEqual(item['shapeReview']['status'], 'candidate')
            self.assertEqual(item['shapeReview']['decisionRef'], '')
            self.assertIsNotNone(item['derivation'])
            self.assertIsNotNone(item['supersedes'])
            self.assertIn(item['id'], res['catalog']['items'])
            self.assertTrue(mc.primary_eligible(item, ch, self.resolver, publishing=False), f'primary_eligible failed for {ch}')
            for a in item['anchorSpans']:
                self.assertEqual(item['textVi'][a['startCodepoint']:a['endCodepoint']], f"{a['conceptVi']} ({a['character']})")

        items_by_char = {self.resolver.nodes[it['nodeId']]['character']: it for it in active_items}
        # 何 has 2 corroborated phonetic claims on 可/カ; 語 & 気 must have 0
        ka_claims = items_by_char['何']['relationships']
        self.assertEqual(len(ka_claims), 2)
        self.assertEqual({r['evidenceRefs'][0]['sourceId'] for r in ka_claims}, {'kanji-db-data', 'kanjium'})
        self.assertTrue(all(r['object'] == '可' and r['targetReadings'] == ['カ'] for r in ka_claims))
        self.assertEqual(items_by_char['語']['relationships'], [])
        self.assertEqual(items_by_char['気']['relationships'], [])

        # 三 uses 1 multi-occurrence anchor covering all 3 occurrences of 一
        san = items_by_char['三']
        ichi_anchors = [a for a in san['anchorSpans'] if a['character'] == '一']
        self.assertEqual(len(ichi_anchors), 1)
        self.assertEqual(ichi_anchors[0]['occurrenceIds'], ['glyph-04e09:o1', 'glyph-04e09:o3', 'glyph-04e09:o4'])

        # Editorial polish invariants
        tomo = items_by_char['友']
        mata_anchor = next(a for a in tomo['anchorSpans'] if a['character'] == '又')
        self.assertEqual(mata_anchor['referenceKind'], 'mnemonic-association')

        han = items_by_char['半']
        self.assertEqual(han['classification'], 'shape-image')
        self.assertEqual(han['shapeReview']['imageBasis'], 'simple-glyph')

        mae = items_by_char['前']
        tsuki_anchor = next(a for a in mae['anchorSpans'] if a['character'] == '月')
        self.assertEqual(tsuki_anchor['referenceKind'], 'mnemonic-association')
        self.assertNotIn('mặt trăng', mae['textVi'])
        self.assertNotIn('vầng trăng', mae['textVi'])

        sho = items_by_char['書']
        self.assertNotIn('ánh mặt trời', sho['textVi'])

        # Paired 右 & 左 cross-reference each other explicitly
        self.assertIn('thước thợ', items_by_char['右']['textVi'])
        self.assertIn('miệng', items_by_char['左']['textVi'])
        self.assertEqual(next(a for a in items_by_char['左']['anchorSpans'] if a['character'] == '工')['referenceKind'], 'mnemonic-association')

        # 毎・先・北・電 resolutions respect KanjiVG without inventing components
        for ch in ('毎', '北'):
            self.assertEqual(items_by_char[ch]['classification'], 'shape-image')
            self.assertEqual(items_by_char[ch]['shapeReview']['imageBasis'], 'simple-glyph')
        self.assertEqual([a['character'] for a in items_by_char['先']['anchorSpans'] if a['referenceKind'] != 'target'], ['儿'])
        self.assertEqual([a['character'] for a in items_by_char['電']['anchorSpans'] if a['referenceKind'] != 'target'], ['雨'])

    def test_official_catalog_cli_incremental_and_live_85_release(self):
        cmd = [sys.executable, str(ROOT / 'scripts/mnemonic_catalog.py'), '--check']
        for i in (1, 2, 3, 4):
            cmd.extend(['--enrichment', f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json'])
        for i in (1, 2, 3, 4, 5):
            cmd.extend(['--enrichment', f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json'])
        for i in range(1, 9):
            cmd.extend(['--enrichment', f'data/mnemonic-enrichment-batches/10.5d3-n3-batch{i}.json'])
        proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        payload = json.loads(proc.stdout)
        self.assertEqual(payload['status'], 'PASS')
        self.assertEqual(payload['catalogVersion'], '10.5d3-n3-batch8-approved')
        self.assertEqual(payload['publishedPrimary'], 630)
        self.assertEqual(payload['enrichmentNodes'], 79 + 164 + 381)
        self.assertEqual(payload['enrichmentPublishedPrimary'], 79 + 164 + 381)
        self.assertEqual(payload['publishedByLevel'], {'N3': 381, 'N4': 166, 'N5': 83})

    def test_live_publication_releases_0_to_4_and_exact_85_primaries(self):
        hist = mc.read(ROOT / 'data/mnemonic-publication-history.json')
        seal = mc.read(ROOT / 'data/mnemonic-publication-seal.json')
        pub.validate(hist, seal)
        self.assertEqual([r['catalogVersion'] for r in hist['releases'][:5]], [
            '10.5b-approved-1',
            '10.5d1-n5-batch1-approved',
            '10.5d1-n5-batch2-approved',
            '10.5d1-n5-batch3-approved',
            '10.5d1-n5-batch4-approved',
        ])
        self.assertEqual([len(r['preferences']) for r in hist['releases'][:5]], [6, 26, 46, 66, 85])

        approval = mc.read(ROOT / 'docs/evidence/phase10.5d1/n5-batches24-approved/approval-record.json')
        reader4, _, _ = self._release4_reader()
        n5_b14 = [mc.read(ROOT / f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json') for i in (1, 2, 3, 4)]
        with patch.object(mc, 'read', reader4):
            rel4 = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=n5_b14, use_registry=False)
        self.assertEqual(rel4['published']['catalogVersion'], '10.5d1-n5-batch4-approved')
        self.assertEqual(len(rel4['published']['items']), 85)
        self.assertEqual(rel4['enrichment']['publishedByLevel'], {'N4': 2, 'N5': 83})

        reader9, _, _ = self._release9_reader()
        n4_b15 = n5_b14 + [mc.read(ROOT / f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json') for i in (1, 2, 3, 4, 5)]
        with patch.object(mc, 'read', reader9):
            rel9 = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=n4_b15, use_registry=False)
        self.assertEqual(rel9['published']['catalogVersion'], '10.5d2-n4-batch5-approved')
        self.assertEqual(len(rel9['published']['items']), 249)
        self.assertEqual(rel9['enrichment']['publishedByLevel'], {'N4': 166, 'N5': 83})

        live = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False)
        pub_doc = live['published']
        self.assertEqual(pub_doc['catalogVersion'], '10.5d3-n3-batch8-approved')
        self.assertEqual(len(pub_doc['items']), 630)
        self.assertEqual(len(pub_doc['nodes']), 630)
        self.assertEqual(live['enrichment']['publishedByLevel'], {'N3': 381, 'N4': 166, 'N5': 83})
        self.assertNotIn('kanji-7121', pub_doc['nodes'])
        for row in approval['approved']:
            self.assertIn(row['id'], pub_doc['items'])
            self.assertEqual(pub_doc['items'][row['id']]['textVi'], row['textVi'])
            self.assertEqual(pub_doc['items'][row['id']]['review']['status'], 'approved')
            self.assertEqual(pub_doc['items'][row['id']]['shapeReview']['status'], 'accepted')
        for old_id in approval['excludedSupersededCandidateIds']:
            self.assertNotIn(old_id, pub_doc['items'])
            self.assertEqual(live['catalog']['items'][old_id][-1]['review']['status'], 'candidate')

    def test_isolated_synthetic_sequential_publication_b2_b3_b4_preserves_releases_and_legacy(self):
        original_read = mc.read
        _, live_h, live_s = self._release1_reader()
        self.assertEqual(len(live_h['releases']), 2)

        superseded_all = {
            r['supersededCandidateId']
            for r in (self.summary['batch2Rows'] + self.summary['batch3Rows'] + self.summary['batch4Rows'])
            if r['supersededCandidateId']
        }

        def approve_manifest(manifest, tag, active_cids):
            out = copy.deepcopy(manifest)
            out['releaseCatalogVersion'] = f'10.5d1-synthetic-{tag}'
            approved_items = []
            for base in manifest['items']:
                if base['id'] not in active_cids:
                    continue
                rev2 = copy.deepcopy(base)
                rev2['revision'] = 2
                rev2['review'].update(status='approved', authority='owner', reviewer='SYNTHETIC OWNER', decisionRef=f'synthetic-{tag}')
                rev2['shapeReview'].update(status='accepted', authority='owner', reviewer='SYNTHETIC OWNER', decisionRef=f'synthetic-{tag}-shape')
                approved_items.append(rev2)
                out['preferences'][base['nodeId']] = {'preferredPrimaryId': base['id'], 'optionalHintIds': []}
            out['items'] = out['items'] + approved_items
            return out

        syn_b2 = approve_manifest(self.b2, 'b2', {r['proposedCandidateId'] for r in self.summary['batch2Rows']})
        syn_b3 = approve_manifest(self.b3, 'b3', {r['proposedCandidateId'] for r in self.summary['batch3Rows']})
        syn_b4 = approve_manifest(self.b4, 'b4', {r['proposedCandidateId'] for r in self.summary['batch4Rows']})

        cur_h, cur_s = copy.deepcopy(live_h), copy.deepcopy(live_s)
        acc_manifests = [copy.deepcopy(self.b1)]
        for syn_m, exp_total, exp_n5 in [(syn_b2, 46, 44), (syn_b3, 66, 64), (syn_b4, 85, 83)]:
            acc_manifests.append(syn_m)
            def _reader(path, h=cur_h, s=cur_s):
                name = Path(path).name
                if name == 'mnemonic-publication-history.json':
                    return copy.deepcopy(h)
                if name == 'mnemonic-publication-seal.json':
                    return copy.deepcopy(s)
                return original_read(path)
            with patch.object(mc, 'read', _reader):
                prep = mc.build_catalog(
                    ROOT,
                    self.inputs['bundle'],
                    self.inputs['legacy'],
                    write=False,
                    publication_decision=f'SYNTHETIC {syn_m["releaseCatalogVersion"]}',
                    enrichment=acc_manifests,
                )
            next_h = prep['publicationPreparation']['history']
            next_s = prep['publicationPreparation']['seal']
            pub.verify_append_only(cur_h, cur_s, next_h, next_s)
            cur_h, cur_s = next_h, next_s
            with patch.object(mc, 'read', lambda p, h=cur_h, s=cur_s: copy.deepcopy(h) if Path(p).name == 'mnemonic-publication-history.json' else copy.deepcopy(s) if Path(p).name == 'mnemonic-publication-seal.json' else original_read(p)):
                res = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=acc_manifests)
            self.assertEqual(len(res['published']['items']), exp_total)
            self.assertEqual(res['enrichment']['publishedByLevel'], {'N4': 2, 'N5': exp_n5})
            for ch in ACTIVE_26_CHARS:
                nid = next(r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch)
                self.assertIn(nid, res['published']['nodes'])
            for ch in RETAINED_1_CHARS:
                nid = next(r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch)
                self.assertNotIn(nid, res['published']['nodes'])
            for old_id in superseded_all:
                self.assertNotIn(old_id, res['published']['items'])

    def test_negative_gates_fail_closed(self):
        reader1, _, _ = self._release1_reader()
        # 1. Duplicate node across enrichment manifests
        dup_b3 = copy.deepcopy(self.b3)
        dup_item = copy.deepcopy(self.b2['items'][0])
        dup_b3['batchNodeIds'].append(dup_item['nodeId'])
        dup_b3['items'].append(dup_item)
        with patch.object(mc, 'read', reader1):
            with self.assertRaisesRegex(ValueError, 'Duplicate|Revision'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=[self.b1, self.b2, dup_b3], use_registry=False)

        # 2. Overlapping node between Batch 1 & Batch 2
        with patch.object(mc, 'read', reader1):
            with self.assertRaisesRegex(ValueError, 'Revision|ID cannot be reassigned'):
                bad_b2 = copy.deepcopy(self.b2)
                bad_b2['items'][0] = copy.deepcopy(self.b1['items'][0])
                bad_b2['batchNodeIds'].append(self.b1['items'][0]['nodeId'])
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=[self.b1, bad_b2], use_registry=False)

        # 3. Partial occurrence anchor rejected (毎 + 毋 partial)
        bad_part = copy.deepcopy(self.b2)
        bad_text = 'Mỗi ngày nhớ mẹ (毋) của mỗi (毎).'
        bad_part['batchNodeIds'].append('kanji-6BCE')
        bad_part['items'].append({
            'id': mc.candidate_id('kanji-6BCE', bad_text),
            'revision': 1,
            'nodeId': 'kanji-6BCE',
            'textVi': bad_text,
            'kind': 'mnemonic-association',
            'labelVi': 'Cấu tạo & gợi hình',
            'origin': 'assistant-editorial',
            'transformation': None,
            'sourceRefs': [{'sourceId': 'phase105a-pilot', 'locator': 'rows/kanji-65E5/proposedBestCandidate'}],
            'sourceChangeVi': 'Negative partial fixture.',
            'anchorSpans': [
                {'startCodepoint': bad_text.index('mẹ (毋)'), 'endCodepoint': bad_text.index('mẹ (毋)') + len('mẹ (毋)'), 'conceptVi': 'mẹ', 'character': '毋', 'referenceKind': 'physical-component', 'evidenceRefs': [{'sourceId': 'kanjivg', 'locator': '06bce.svg#kvg:06bce-g2'}], 'occurrenceIds': ['glyph-06bce:o3']},
                {'startCodepoint': bad_text.index('mỗi (毎)'), 'endCodepoint': bad_text.index('mỗi (毎)') + len('mỗi (毎)'), 'conceptVi': 'mỗi', 'character': '毎', 'referenceKind': 'target', 'evidenceRefs': [{'sourceId': 'kanjidic2', 'locator': '毎'}], 'occurrenceIds': []},
            ],
            'relationships': [],
            'review': {'status': 'candidate', 'authority': 'assistant-screening', 'reviewer': 'neg-test', 'date': '2026-12-06', 'decisionRef': '', 'rationaleVi': 'neg'},
            'classification': 'component-association',
            'shapeLinkVi': 'neg',
            'shapeReview': {'status': 'candidate', 'authority': 'assistant-screening', 'reviewer': 'neg-test', 'date': '2026-12-06', 'decisionRef': '', 'coverage': 'sufficient', 'reconstructionVi': 'neg', 'usefulAnchorOccurrenceIds': ['glyph-06bce:o3'], 'featureStrokeIds': [], 'imageBasis': ''},
            'imageExceptionVi': '',
            'limitationsVi': 'neg',
            'japaneseCompatibility': None,
            'supersedes': None,
            'derivation': {'sourceRef': {'sourceId': 'phase105a-pilot', 'locator': 'rows/kanji-65E5/proposedBestCandidate'}, 'originalTextSha256': mc.digest('Khung chữ nhật khép kín với một vạch ngang ở giữa như ô lịch chia ngày (日) sáng tối.'.encode('utf8')), 'modificationsVi': 'neg'},
        })
        with patch.object(mc, 'read', reader1):
            with self.assertRaisesRegex(ValueError, 'Partial'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=[bad_part], use_registry=False)

        # 4. simple-glyph rejected for 8-stroke 雨
        rain_item = copy.deepcopy(next(it for it in self.b2['items'] if it['nodeId'] == 'kanji-96E8'))
        rain_item['shapeReview']['imageBasis'] = 'simple-glyph'
        self.assertFalse(mc.primary_eligible(rain_item, '雨', self.resolver, publishing=False))

        # 5. Source checksum tamper & unowned approval rejected
        tampered = copy.deepcopy(self.b2)
        tampered['sourceRegistrySha256'] = 'f' * 64
        with patch.object(mc, 'read', reader1):
            with self.assertRaisesRegex(ValueError, 'source registry drift'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=[tampered], use_registry=False)

        bad_appr = copy.deepcopy(self.b2)
        bad_appr['items'][0]['review']['status'] = 'approved'
        with patch.object(mc, 'read', reader1):
            with self.assertRaisesRegex(ValueError, 'owner decision'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=[bad_appr], use_registry=False)

    def test_deterministic_generation_and_data_html_preservation(self):
        proc = subprocess.run([sys.executable, str(ROOT / 'scripts/mnemonic_n5_batches24.py'), '--check'], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        payload = json.loads(proc.stdout)
        self.assertEqual(payload['status'], 'PASS')
        self.assertEqual(payload['validCandidatesTotal'], 59)
        self.assertEqual(payload['retainedNeedsEvidenceTotal'], 1)
        self.assertEqual(payload['externalLlmApiCalls'], 0)
        self.assertEqual(payload['automaticApprovals'], 0)
        self.assertEqual(payload['publishedPrimaryChanges'], 0)

        diff = subprocess.run(
            ['git', 'diff', '--name-only', 'origin/main', '--', 'data/kanji.json', 'data/curated.json', 'data/n5-vi.tsv', 'data/n5-review.json', 'data/mnemonic-engine-curated.json', 'data/mnemonic-legacy-lock.json'] + [f'scripts/{s}' for s in FROZEN_SCRIPTS],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=True,
        )
        self.assertEqual(diff.stdout.strip(), '')


if __name__ == '__main__':
    unittest.main(verbosity=2)
