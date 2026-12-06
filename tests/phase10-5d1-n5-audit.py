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

    def test_official_catalog_pipeline_validates_all_20_without_leaking_to_published(self):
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
            [sys.executable, str(ROOT / 'scripts/mnemonic_catalog.py'), '--check', '--enrichment', str(self.d_dir / 'n5-batch1-enrichment-manifest.json')],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(cli.returncode, 0, cli.stderr)
        payload = json.loads(cli.stdout)
        self.assertEqual(payload['status'], 'PASS')
        self.assertEqual(payload['enrichmentNodes'], 20)
        self.assertEqual(payload['enrichmentPublishedPrimary'], 0)

    def test_isolated_synthetic_publication_of_all_20_batch1_candidates(self):
        original_read = mc.read
        pack_by_cid = {item['id']: item for item in self.inputs['curated']['items']}
        manifest = copy.deepcopy(self.manifest)
        manifest['releaseCatalogVersion'] = '10.5d1-synthetic-batch1'

        # Leave frozen pack untouched; append synthetic revision-2 owner approvals & preferences for all 20 in cloned manifest only
        by_cid = {row['proposedCandidateId']: row for row in self.batch1['reviewTable']}
        manifest_by_cid = {item['id']: item for item in manifest['items']}
        for cid in sorted(by_cid):
            if cid in manifest_by_cid:
                base = copy.deepcopy(manifest_by_cid[cid])
            else:
                base = copy.deepcopy(pack_by_cid[cid])
            base['revision'] = 2
            base['review'].update(status='approved', authority='owner', reviewer='SYNTHETIC OWNER FIXTURE', decisionRef='test-only, never production')
            base['shapeReview'].update(status='accepted', authority='owner', reviewer='SYNTHETIC OWNER FIXTURE', decisionRef='test-only shape usefulness')
            manifest['items'].append(base)
            manifest['preferences'][base['nodeId']] = {'preferredPrimaryId': cid, 'optionalHintIds': []}

        real_history = original_read(ROOT / 'data/mnemonic-publication-history.json')
        real_seal = original_read(ROOT / 'data/mnemonic-publication-seal.json')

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
        pub.verify_append_only(real_history, real_seal, prep_h, prep_s)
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

    def test_enrichment_negative_gates_fail_closed(self):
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

        baseline_res = mc.build_catalog(ROOT, self.inputs['bundle'], self.inputs['legacy'], write=False)
        for key, name in [
            ('catalog', 'mnemonic-catalog'),
            ('published', 'mnemonic-published'),
            ('queue', 'mnemonic-review-queue'),
            ('pilot', 'mnemonic-pilot'),
        ]:
            self.assertEqual((ROOT / 'data' / f'{name}.json').read_bytes(), mc.encoded(baseline_res[key]) + b'\n')

    def test_canonical_data_html_and_frozen_scripts_preserved(self):
        data_diff = subprocess.check_output(
            ['git', 'diff', '--name-only', 'origin/main', '--', 'data/', 'Kanji_N5-N1_Workspace.html'],
            cwd=ROOT,
            text=True,
        ).strip()
        self.assertEqual(data_diff, '')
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
