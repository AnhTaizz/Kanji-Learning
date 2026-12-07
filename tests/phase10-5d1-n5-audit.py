"""Phase 10.5D.1 N5 mnemonic audit, dependency order, official catalog compatibility and preservation tests."""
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

APPROVED_SIX = {'休', '聞', '読', '明', '問', '本'}
BATCH1_TWENTY = {'日', '木', '人', '月', '山', '火', '川', '水', '中', '見', '男', '名', '国', '天', '分', '東', '時', '間', '校', '話'}
EXPECTED_26 = APPROVED_SIX | BATCH1_TWENTY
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
RETAINED_FOURTEEN_TEXTS = {
    '木': 'Dáng thân cây (木) thẳng đứng, tán ngang ở trên và hai nhánh rễ tỏa xuống hai bên.',
    '人': 'Giống dáng một người (人) đang bước đi bằng hai chân sải rộng.',
    '山': 'Ba nét sổ nhô lên với đỉnh giữa cao nhất, tạo thành dãy núi (山) ba ngọn.',
    '火': 'Ngọn lửa (火) bùng lên ở giữa với hai tia lửa nhỏ bắn tách ra hai bên.',
    '川': 'Ba nét sổ song song uốn nhẹ như ba luồng nước chảy xuôi dòng sông (川).',
    '水': 'Trục nước (水) chảy thẳng ở giữa, hai bên là những giọt nước bắn tung tóe.',
    '中': 'Nét sổ thẳng (丨) xuyên chính giữa khung vuông (口) đánh dấu ở giữa (中).',
    '見': 'Con mắt (目) bước đi trên đôi chân (儿) để nhìn (見) cho rõ.',
    '名': 'Buổi tối (夕) không thấy rõ mặt nên phải dùng miệng (口) gọi tên (名) nhau.',
    '天': 'Nét ngang (一) phủ ngay trên đầu người to lớn (大) là bầu trời (天).',
    '東': 'Mặt trời (日) mọc lên ngay phía sau tán cây (木) là hướng đông (東).',
    '時': 'Bóng mặt trời (日) dịch chuyển qua sân chùa (寺) báo từng giờ (時).',
    '校': 'Dưới hàng cây (木) bạn bè giao lưu (交) học tập tại trường học (校).',
    '話': 'Dùng cái lưỡi (舌) cất lên lời nói (言) để nói chuyện (話).',
}
UPDATED_SIX_TEXTS = {
    '日': 'Ô lịch hình chữ nhật có vạch ngang ở giữa gợi nhớ một ngày (日).',
    '月': 'Vầng trăng (月) có dáng thuôn dài, cong nhẹ ở chân và có hai vạch ngang bên trong.',
    '男': 'Người đàn ông (男) dùng sức (力) làm ruộng (田).',
    '国': 'Đất nước (国) như viên ngọc quý (玉) được bao bọc bởi đường biên (囗).',
    '分': 'Dùng dao (刀) tách đôi (八) để chia thành từng phần (分).',
    '間': 'Ánh mặt trời (日) lọt qua khe cổng (門), gợi nhớ khoảng giữa (間).',
}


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
        cls.manifest = json.loads((cls.d_dir / 'n5-batch1-enrichment-manifest.json').read_text(encoding='utf8'))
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

    def test_editorial_finalization_14_retained_6_updated_and_prior_revisions_preserved(self):
        by_nid = {r['id']: r for r in self.inputs['bundle']['records']}
        rows_by_char = {r['character']: r for r in self.batch1['reviewTable']}
        items_by_id = {it['id']: it for it in self.batch1['items']}
        prior_by_id = {it['id']: it for it in self.batch1['priorRevisions']}
        self.assertEqual(set(rows_by_char), set(RETAINED_FOURTEEN_TEXTS) | set(UPDATED_SIX_TEXTS))
        self.assertEqual(len(prior_by_id), 4)

        for ch, text in RETAINED_FOURTEEN_TEXTS.items():
            row = rows_by_char[ch]
            self.assertEqual(row['editorialStatus'], 'retained-from-batch1-v1')
            self.assertEqual(row['proposedTextVi'], text)
            self.assertIsNone(row['supersededCandidateId'])

        for ch, text in UPDATED_SIX_TEXTS.items():
            row = rows_by_char[ch]
            self.assertEqual(row['editorialStatus'], 'edited-finalization')
            self.assertEqual(row['proposedTextVi'], text)
            item = items_by_id[row['proposedCandidateId']]
            self.assertEqual(item['id'], mc.candidate_id(item['nodeId'], text))
            self.assertEqual(item['review']['status'], 'candidate')
            self.assertEqual(item['review']['authority'], 'assistant-screening')
            self.assertEqual(item['review']['decisionRef'], '')
            self.assertIsNotNone(item['supersedes'])
            self.assertNotEqual(item['id'], item['supersedes']['id'])
            self.assertIsNotNone(item['derivation'])
            self.assertTrue(item['sourceChangeVi'])
            old_id = row['supersededCandidateId']
            self.assertEqual(old_id, item['supersedes']['id'])
            if ch in {'日', '月'}:
                self.assertIn(old_id, self.inputs['catalog']['items'])
            else:
                self.assertIn(old_id, prior_by_id)
                self.assertEqual(prior_by_id[old_id]['nodeId'], by_nid[item['nodeId']]['id'])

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

    def _release0_reader(self):
        return self._release_reader(1)

    def _release1_reader(self):
        return self._release_reader(2)

    def _release4_reader(self):
        return self._release_reader(5)

    def _release9_reader(self):
        return self._release_reader(10)

    def test_official_catalog_pipeline_validates_all_20_without_leaking_to_published(self):
        reader0, _, _ = self._release0_reader()
        with patch.object(mc, 'read', reader0):
            res = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=self.manifest)
        self.assertEqual(len(res['published']['items']), 6)
        self.assertEqual({self.resolver.nodes[n]['character'] for n in res['published']['nodes']}, APPROVED_SIX)
        self.assertEqual(res['pilot']['pilotKanji'], 29)
        self.assertEqual(res['pilot']['publishedPrimaryCount'], 6)
        self.assertEqual(res['enrichment']['batchNodeCount'], 20)
        self.assertEqual(res['enrichment']['publishedPrimaryCount'], 0)

        for row in self.batch1['reviewTable']:
            cid = row['proposedCandidateId']
            self.assertIn(cid, res['catalog']['items'])
            item = res['catalog']['items'][cid][-1]
            self.assertEqual(item['review']['status'], 'candidate')
            self.assertTrue(mc.primary_eligible(item, row['character'], self.resolver, publishing=False))
            if row['supersededCandidateId']:
                self.assertIn(row['supersededCandidateId'], res['catalog']['items'])

        cli = subprocess.run(
            [
                sys.executable,
                str(ROOT / 'scripts/mnemonic_catalog.py'),
                '--check',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d1-n5-batch1.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d1-n5-batch2.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d1-n5-batch3.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d1-n5-batch4.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d2-n4-batch1.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d2-n4-batch2.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d2-n4-batch3.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d2-n4-batch4.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d2-n4-batch5.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch1.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch2.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch3.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch4.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch5.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch6.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch7.json',
                '--enrichment', 'data/mnemonic-enrichment-batches/10.5d3-n3-batch8.json',
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(cli.returncode, 0, cli.stderr)
        payload = json.loads(cli.stdout)
        self.assertEqual(payload['status'], 'PASS')
        self.assertEqual(payload['publishedPrimary'], 630)
        self.assertEqual(payload['enrichmentNodes'], 79 + 164 + 381)
        self.assertEqual(payload['enrichmentPublishedPrimary'], 79 + 164 + 381)
        self.assertEqual(payload['publishedByLevel'], {'N3': 381, 'N4': 166, 'N5': 83})

    def test_live_registry_publishes_exact_26_primaries_24_n5_and_2_n4(self):
        # Preserve historical Release-1 (26), Release-4 (85) & Release-9 (249) AND verify live Release-17 (630 = 83 N5 + 166 N4 + 381 N3)
        reader1, _, _ = self._release1_reader()
        b1_only = mc.read(ROOT / 'data/mnemonic-enrichment-batches/10.5d1-n5-batch1.json')
        with patch.object(mc, 'read', reader1):
            r1 = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=b1_only, use_registry=False)
        self.assertEqual(r1['published']['catalogVersion'], '10.5d1-n5-batch1-approved')
        self.assertEqual(len(r1['published']['items']), 26)
        self.assertEqual({self.resolver.nodes[n]['character'] for n in r1['published']['nodes']}, EXPECTED_26)

        reader4, _, _ = self._release4_reader()
        n5_b14 = [mc.read(ROOT / f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json') for i in (1, 2, 3, 4)]
        with patch.object(mc, 'read', reader4):
            r4 = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=n5_b14, use_registry=False)
        self.assertEqual(r4['published']['catalogVersion'], '10.5d1-n5-batch4-approved')
        self.assertEqual(len(r4['published']['items']), 85)
        self.assertEqual(r4['enrichment']['publishedByLevel'], {'N4': 2, 'N5': 83})

        reader9, _, _ = self._release9_reader()
        n4_b15 = n5_b14 + [mc.read(ROOT / f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json') for i in (1, 2, 3, 4, 5)]
        with patch.object(mc, 'read', reader9):
            r9 = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=n4_b15, use_registry=False)
        self.assertEqual(r9['published']['catalogVersion'], '10.5d2-n4-batch5-approved')
        self.assertEqual(len(r9['published']['items']), 249)
        self.assertEqual(r9['enrichment']['publishedByLevel'], {'N4': 166, 'N5': 83})

        res = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False)
        pub_doc = res['published']
        self.assertEqual(pub_doc['catalogVersion'], '10.5d3-n3-batch8-approved')
        self.assertEqual(len(pub_doc['items']), 630)
        self.assertEqual(len(pub_doc['nodes']), 630)
        self.assertEqual(pub_doc['archive'], {})
        self.assertEqual(res['pilot']['publishedPrimaryCount'], 6)
        self.assertEqual(res['enrichment']['publishedPrimaryCount'], 79 + 164 + 381)
        self.assertEqual(res['enrichment']['publishedByLevel'], {'N3': 381, 'N4': 166, 'N5': 83})
        self.assertTrue(EXPECTED_26 <= {self.resolver.nodes[n]['character'] for n in pub_doc['nodes']})
        for nid in ('kanji-98F2', 'kanji-98EF', 'kanji-9CE5', 'kanji-7121', 'kanji-8868', 'kanji-98DB', 'kanji-99AC', 'kanji-5E2B', 'kanji-821E', 'kanji-50C5'):
            self.assertNotIn(nid, pub_doc['nodes'])  # 10 needs-evidence chars remain unpublished

        # Superseded v1 revisions & 無 remain strictly unapproved / unpublished
        for row in self.batch1['reviewTable']:
            old_id = row['supersededCandidateId']
            if old_id:
                self.assertNotIn(old_id, pub_doc['items'])
                self.assertEqual(res['catalog']['items'][old_id][-1]['review']['status'], 'candidate')

    def test_isolated_synthetic_publication_of_all_20_batch1_candidates(self):
        original_read = mc.read
        reader0, h0, s0 = self._release0_reader()
        pack_by_cid = {item['id']: item for item in self.inputs['curated']['items']}
        manifest = copy.deepcopy(self.manifest)
        manifest['releaseCatalogVersion'] = '10.5d1-synthetic-batch1'

        by_cid = {row['proposedCandidateId']: row for row in self.batch1['reviewTable']}
        manifest_by_cid = {item['id']: item for item in manifest['items']}
        for cid in sorted(by_cid):
            base = copy.deepcopy(manifest_by_cid[cid] if cid in manifest_by_cid else pack_by_cid[cid])
            base['revision'] = 2
            base['review'].update(status='approved', authority='owner', reviewer='SYNTHETIC OWNER FIXTURE', decisionRef='test-only, never production')
            base['shapeReview'].update(status='accepted', authority='owner', reviewer='SYNTHETIC OWNER FIXTURE', decisionRef='test-only shape usefulness')
            manifest['items'].append(base)
            manifest['preferences'][base['nodeId']] = {'preferredPrimaryId': cid, 'optionalHintIds': []}

        with patch.object(mc, 'read', reader0):
            prep = mc.build_catalog(
                ROOT,
                self.inputs['bundle'],
                self.inputs['legacy'],
                write=False,
                publication_decision='SYNTHETIC BATCH1 TEST RELEASE',
                enrichment=manifest,
            )

        prep_h = prep['publicationPreparation']['history']
        prep_s = prep['publicationPreparation']['seal']
        self.assertEqual(len(prep_h['releases']), 2)
        pub.verify_append_only(h0, s0, prep_h, prep_s)
        self.assertEqual(set(prep_h['releases'][1]['records']), set(by_cid))

        def read_stage2(path):
            name = Path(path).name
            if name == 'mnemonic-publication-history.json':
                return copy.deepcopy(prep_h)
            if name == 'mnemonic-publication-seal.json':
                return copy.deepcopy(prep_s)
            return original_read(path)

        with patch.object(mc, 'read', read_stage2):
            published_res = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=manifest)

        self.assertEqual(len(published_res['published']['items']), 26)
        self.assertEqual(len(published_res['published']['nodes']), 26)
        self.assertEqual(published_res['published']['archive'], {})
        self.assertEqual(published_res['enrichment']['publishedPrimaryCount'], 20)
        self.assertEqual(published_res['pilot']['pilotKanji'], 29)
        self.assertEqual(published_res['pilot']['publishedPrimaryCount'], 6)
        for row in self.batch1['reviewTable']:
            self.assertIn(row['proposedCandidateId'], published_res['published']['items'])
            if row['supersededCandidateId']:
                self.assertNotIn(row['supersededCandidateId'], published_res['published']['items'])

    def test_multi_batch_forward_compatibility_preserves_prior_batches(self):
        original_read = mc.read
        reader1, h1, s1 = self._release1_reader()
        batch1_real = mc.read(ROOT / 'data/mnemonic-enrichment-batches/10.5d1-n5-batch1.json')
        text = 'Chữ học (学) vẽ hình đứa trẻ (子) dưới mái trường.'
        cid = mc.candidate_id('kanji-5B66', text)
        batch2 = {
            'schemaVersion': 1,
            'manifestVersion': '10.5d2-synthetic-batch2',
            'releaseCatalogVersion': '10.5d2-synthetic-test',
            'baselineCommit': mc.BASELINE,
            'legacySha256': self.inputs['lock']['legacySha256'],
            'sourceRegistrySha256': mc.digest(mc.encoded({})),
            'scopeLevels': ['N5'],
            'batchNodeIds': ['kanji-5B66'],
            'sources': {},
            'items': [{
                'id': cid,
                'revision': 1,
                'nodeId': 'kanji-5B66',
                'textVi': text,
                'kind': 'mnemonic-association',
                'labelVi': 'Cấu tạo & gợi hình',
                'origin': 'assistant-editorial',
                'transformation': None,
                'sourceRefs': [{'sourceId': 'phase105a-pilot', 'locator': 'rows/kanji-65E5/proposedBestCandidate'}],
                'sourceChangeVi': 'Synthetic Batch-2 fixture only.',
                'anchorSpans': [
                    {'startCodepoint': text.index('học (学)'), 'endCodepoint': text.index('học (学)') + len('học (学)'), 'conceptVi': 'học', 'character': '学', 'referenceKind': 'target', 'evidenceRefs': [{'sourceId': 'kanjidic2', 'locator': '学'}], 'occurrenceIds': []},
                    {'startCodepoint': text.index('đứa trẻ (子)'), 'endCodepoint': text.index('đứa trẻ (子)') + len('đứa trẻ (子)'), 'conceptVi': 'đứa trẻ', 'character': '子', 'referenceKind': 'physical-component', 'evidenceRefs': [{'sourceId': 'kanjivg', 'locator': '05b66.svg#kvg:05b66-g4'}], 'occurrenceIds': ['glyph-05b66:o4']},
                ],
                'relationships': [],
                'review': {'status': 'approved', 'authority': 'owner', 'reviewer': 'SYNTHETIC OWNER FIXTURE', 'date': '2026-12-06', 'decisionRef': 'synthetic-batch2-test', 'rationaleVi': 'Synthetic forward-compatibility fixture.'},
                'classification': 'component-association',
                'shapeLinkVi': 'Synthetic fixture for multi-batch test.',
                'shapeReview': {'status': 'accepted', 'authority': 'owner', 'reviewer': 'SYNTHETIC OWNER FIXTURE', 'date': '2026-12-06', 'decisionRef': 'synthetic-batch2-shape', 'coverage': 'sufficient', 'reconstructionVi': 'Synthetic multi-batch check.', 'usefulAnchorOccurrenceIds': ['glyph-05b66:o4'], 'featureStrokeIds': [], 'imageBasis': ''},
                'imageExceptionVi': '',
                'limitationsVi': 'Synthetic fixture only.',
                'japaneseCompatibility': None,
                'supersedes': None,
                'derivation': {'sourceRef': {'sourceId': 'phase105a-pilot', 'locator': 'rows/kanji-65E5/proposedBestCandidate'}, 'originalTextSha256': mc.digest('Khung chữ nhật khép kín với một vạch ngang ở giữa như ô lịch chia ngày (日) sáng tối.'.encode('utf8')), 'modificationsVi': 'Synthetic multi-batch fixture.'},
            }],
            'preferences': {'kanji-5B66': {'preferredPrimaryId': cid, 'optionalHintIds': []}},
            'relationshipAssertions': [],
        }
        with patch.object(mc, 'read', reader1):
            prep = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, publication_decision='SYNTHETIC BATCH 2', enrichment=[batch1_real, batch2])
        prep_h = prep['publicationPreparation']['history']
        prep_s = prep['publicationPreparation']['seal']
        pub.verify_append_only(h1, s1, prep_h, prep_s)
        def read_b2(path):
            if Path(path).name == 'mnemonic-publication-history.json':
                return copy.deepcopy(prep_h)
            if Path(path).name == 'mnemonic-publication-seal.json':
                return copy.deepcopy(prep_s)
            return original_read(path)
        with patch.object(mc, 'read', read_b2):
            res2 = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=[batch1_real, batch2])
        self.assertEqual(len(res2['published']['items']), 27)
        self.assertIn(cid, res2['published']['items'])
        for ch in EXPECTED_26:
            nid = next(r['id'] for r in self.inputs['bundle']['records'] if r['character'] == ch)
            self.assertIn(nid, res2['published']['nodes'])

    def test_enrichment_negative_gates_fail_closed(self):
        reader0, _, _ = self._release0_reader()
        with patch.object(mc, 'read', reader0):
            bad = copy.deepcopy(self.manifest)
            bad['unknownField'] = True
            with self.assertRaisesRegex(ValueError, 'Unsupported fields'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=bad)

            bad = copy.deepcopy(self.manifest)
            bad['sourceRegistrySha256'] = '0' * 64
            with self.assertRaisesRegex(ValueError, 'source registry drift'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=bad)

            bad = copy.deepcopy(self.manifest)
            bad['sources']['licensed-kai-n5-batch1']['license'] = 'UNKNOWN'
            bad['sourceRegistrySha256'] = mc.digest(mc.encoded(bad['sources']))
            with self.assertRaisesRegex(ValueError, 'redistribution license'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=bad)

            bad = copy.deepcopy(self.manifest)
            bad['batchNodeIds'].append('kanji-68EE')
            with self.assertRaisesRegex(ValueError, 'allowed scope'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=bad)

            bad = copy.deepcopy(self.manifest)
            row_0 = self.batch1['reviewTable'][0]
            bad['preferences'][row_0['nodeId']] = {'preferredPrimaryId': row_0['proposedCandidateId'], 'optionalHintIds': []}
            with self.assertRaisesRegex(ValueError, 'Unapproved'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=bad)

            bad = copy.deepcopy(self.manifest)
            item = copy.deepcopy(next(i for i in bad['items'] if i['nodeId'] == 'kanji-56FD' and i['supersedes'] is not None))
            item['classification'] = 'meaning-hint'
            item['review'].update(status='approved', authority='owner', decisionRef='synthetic-test')
            bad['items'] = [i for i in bad['items'] if i['id'] != item['id']] + [item]
            bad['preferences']['kanji-56FD'] = {'preferredPrimaryId': item['id'], 'optionalHintIds': []}
            with self.assertRaisesRegex(ValueError, 'Meaning hint'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=bad)

            bad = copy.deepcopy(self.manifest)
            item = copy.deepcopy(next(i for i in bad['items'] if i['nodeId'] == 'kanji-56FD' and i['supersedes'] is not None))
            item['review'].update(status='approved', authority='owner', decisionRef='synthetic-test')
            item['shapeReview'].update(status='accepted', authority='owner', decisionRef='synthetic-test')
            bad['items'] = [i for i in bad['items'] if i['id'] != item['id']] + [item]
            bad['preferences']['kanji-56FD'] = {'preferredPrimaryId': item['id'], 'optionalHintIds': []}
            with self.assertRaisesRegex(ValueError, 'explicit new publication release'):
                mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False, enrichment=bad)

    def test_deterministic_generation_and_historical_baseline_reproducibility(self):
        proc = subprocess.run(
            [sys.executable, str(ROOT / 'scripts/mnemonic_n5_audit.py'), '--check'],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(json.loads(proc.stdout)['status'], 'PASS')

        live_res = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False)
        for key, name in [
            ('catalog', 'mnemonic-catalog'),
            ('published', 'mnemonic-published'),
            ('queue', 'mnemonic-review-queue'),
            ('pilot', 'mnemonic-pilot'),
        ]:
            self.assertEqual((ROOT / 'data' / f'{name}.json').read_bytes(), mc.encoded(live_res[key]) + b'\n')

    def test_canonical_data_html_and_frozen_scripts_preserved(self):
        allowed_data = {
            f'data/mnemonic-{name}.json'
            for name in ['catalog', 'published', 'review-queue', 'pilot', 'publication-history', 'publication-seal', 'enrichment-registry']
        } | {f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json' for i in (1, 2, 3, 4)} | {
            f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json' for i in (1, 2, 3, 4, 5)
        } | {
            f'data/mnemonic-enrichment-batches/10.5d3-n3-batch{i}.json' for i in range(1, 9)
        }
        changed_data = set(subprocess.check_output(
            ['git', 'diff', '--name-only', 'origin/main', '--', 'data/'],
            cwd=ROOT,
            text=True,
        ).splitlines())
        untracked_data = set(subprocess.check_output(
            ['git', 'ls-files', '--others', '--exclude-standard', '--', 'data/'],
            cwd=ROOT,
            text=True,
        ).splitlines())
        self.assertEqual((changed_data | untracked_data) - allowed_data, set())
        script_diff = subprocess.check_output(
            ['git', 'diff', '--name-only', 'origin/main', '--']
            + [f'scripts/{s}' for s in FROZEN_SCRIPTS]
            + [
                'scripts/mnemonic-engine.js',
                'scripts/mnemonic-ui.js',
                'scripts/mnemonic-ui.css',
                'scripts/research',
                'docs/research/phase10.5a',
                'docs/research/post105a',
            ],
            cwd=ROOT,
            text=True,
        ).strip()
        self.assertEqual(script_diff, '')


if __name__ == '__main__':
    unittest.main(verbosity=2)
