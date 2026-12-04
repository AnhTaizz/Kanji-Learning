# -*- coding: utf-8 -*-
"""Synthetic validator regressions, not linguistic or human review evidence.

All files are temporary fixtures beneath .work. No canonical knowledge or
learner storage is read or modified by these tests.
"""
import copy
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts'))
import editorial_corrections
import enrichment_data


def encoded(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True,
                      separators=(',', ':')).encode('utf-8')


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


class ValidatorFixtures(unittest.TestCase):
    def setUp(self):
        self.workspace = (ROOT / '.work').resolve()
        self.workspace.mkdir(exist_ok=True)
        self.folder = Path(tempfile.mkdtemp(prefix='phase104-validator-',
                                            dir=str(self.workspace))).resolve()
        self.assertEqual(self.folder.parent, self.workspace)
        (self.folder / 'data' / 'enrichment-batches').mkdir(parents=True)

    def tearDown(self):
        # Never recursively remove a computed path without checking its resolved
        # parent and fixture prefix against the intended scratch directory.
        resolved = self.folder.resolve()
        self.assertEqual(resolved.parent, self.workspace)
        self.assertTrue(resolved.name.startswith('phase104-validator-'))
        shutil.rmtree(str(resolved))

    def write_json(self, path, value):
        (self.folder / path).write_text(
            json.dumps(value, ensure_ascii=False, indent=2) + '\n',
            encoding='utf-8')

    def semantic_fixture(self, summary='Nghĩa mới của fixture'):
        node = {'id': 'kanji-fixture', 'meaningVi': ['Nghĩa cũ của fixture'],
                'shortMeaningVi': 'Tóm tắt cũ của fixture',
                'meaningNotes': {'commonVi': ['Nghĩa cũ của fixture'],
                                 'extendedVi': [], 'rareVi': [],
                                 'sourceGlossesEn': ['synthetic fixture']}}
        evidence = {'url': 'https://example.invalid/synthetic-fixture',
                    'title': 'Synthetic validator fixture; not a dictionary',
                    'locator': 'fixture-only', 'version': 'fixture-v1',
                    'rights': 'Synthetic test data',
                    'checkedFactVi': 'Dữ liệu tổng hợp để kiểm schema, không phải kiến thức.'}
        row = {'id': node['id'],
               'before': {k: copy.deepcopy(node[k])
                          for k in ('meaningVi', 'shortMeaningVi')},
               'after': {'meaningVi': ['Nghĩa mới của fixture'],
                         'shortMeaningVi': summary},
               'reasonVi': 'Fixture kiểm tra kiểu dữ liệu của bản sửa.',
               'evidence': [evidence]}
        ledger = {'version': 1,
                  'reviewStatus': 'llm-source-review-human-review-pending',
                  'independentHumanReview': False,
                  'kanji': [row], 'senses': []}
        ledger['sha256'] = editorial_corrections.digest(
            {'kanji': ledger['kanji'], 'senses': ledger['senses']})
        self.write_json('data/editorial-corrections.json', ledger)
        bundle = {'records': [node], 'lexicon': {'entries': []}, 'sources': {}}
        return bundle, row

    def revision_fixture(self, mutate=None):
        # The glyph is deliberately absent from the minimal graph, producing
        # an explicit glyph:null in the source packet. Absence of the glyph key
        # itself must remain distinguishable from this valid null value.
        bundle = {'records': [{'id': 'kanji-6728', 'character': '木',
                              'meaningVi': ['Nghĩa tổng hợp của fixture'],
                              'hanViet': 'Mộc', 'components': []}],
                  'graph': {'glyphs': []}, 'lexicon': {'entries': []}}
        current = enrichment_data.source_input(bundle, 'mnemonics', '木')
        self.assertIn('glyph', current)
        self.assertIsNone(current['glyph'])
        previous = copy.deepcopy(current)
        previous['hanViet'] = 'Âm trước của fixture'
        change = {'target': '木', 'before': previous,
                  'after': copy.deepcopy(current), 'changedFields': ['hanViet']}
        review = {'batchId': '10.4-mnemonics-fixture', 'kind': 'mnemonics',
                  'previousInputSha256': digest(encoded([previous])),
                  'inputSha256': digest(encoded([current])),
                  'affectedRows': [change],
                  'reviewStatus': 'llm-source-revision-review-human-review-pending',
                  'reviewedOn': '2026-12-04', 'independentHumanReview': False,
                  'reasonVi': 'Fixture kiểm nguồn trước và sau; không phải kiến thức.',
                  'references': ['synthetic-fixture-only']}
        if mutate is not None:
            mutate(review)
        raw = ('character\tcomponentStory\tvisualImage\thanvietVocab\n'
               '木\tLiên tưởng tổng hợp của fixture.\tHình ảnh tổng hợp của fixture.'
               '\tTừ tổng hợp của fixture.\n').encode('utf-8')
        batch = {'id': review['batchId'], 'kind': 'mnemonics',
                 'path': 'data/enrichment-batches/fixture.tsv',
                 'sha256': digest(raw), 'rows': 1,
                 'inputSha256': digest(encoded([current])),
                 'reviewStatus': 'llm-editorial-review-human-review-pending',
                 'reviewPass': 1}
        (self.folder / batch['path']).write_bytes(raw)
        self.write_json('data/enrichment-manifest.json',
                        {'version': 1, 'baseline': 'fa0f365',
                         'reviewStatus': 'llm-editorial-review-human-review-pending',
                         'batches': [batch]})
        self.write_json('data/enrichment-source-reviews.json',
                        {'version': 1, 'independentHumanReview': False,
                         'baseline': 'fa0f365', 'reviews': [review]})
        return bundle, review

    def test_valid_semantic_before_after_is_recoverable(self):
        bundle, row = self.semantic_fixture()
        original = copy.deepcopy(bundle['records'][0])
        editorial_corrections.apply(self.folder, bundle)
        result = bundle['records'][0]
        for key, value in row['after'].items():
            self.assertEqual(result[key], value)
        previous = result['semanticCorrection']['previousFields']
        self.assertEqual(previous, {k: original[k]
                                   for k in ('meaningVi', 'shortMeaningVi', 'meaningNotes')})

    def test_semantic_summary_rejects_containers_and_whitespace(self):
        for summary in (['Invalid list'], {'invalid': 'object'}, ' \t\n '):
            with self.subTest(summary=summary):
                bundle, _ = self.semantic_fixture(summary)
                with self.assertRaises(ValueError):
                    editorial_corrections.apply(self.folder, bundle)

    def test_semantic_serialization_is_identical_across_python_hash_seeds(self):
        bundle, _ = self.semantic_fixture()
        self.write_json('bundle.json', bundle)
        code = (
            'import json,sys;from pathlib import Path;'
            'sys.path.insert(0,sys.argv[1]);import editorial_corrections;'
            'bundle=json.loads(Path(sys.argv[2]).read_text(encoding="utf8"));'
            'editorial_corrections.apply(Path(sys.argv[3]),bundle);'
            'print(json.dumps(bundle,ensure_ascii=False,separators=(",",":")))'
        )
        outputs = []
        for seed in ('1', '2', '3', '42'):
            outputs.append(subprocess.check_output(
                [sys.executable, '-c', code, str(ROOT / 'scripts'),
                 str(self.folder / 'bundle.json'), str(self.folder)],
                env={**os.environ, 'PYTHONHASHSEED': seed,
                     'PYTHONIOENCODING': 'utf-8'}, cwd=str(self.folder)))
        for output in outputs[1:]:
            self.assertEqual(output, outputs[0],
                             'Semantic correction bytes depend on Python hash seed')

    def test_valid_source_revision_passes(self):
        bundle, _ = self.revision_fixture()
        rows = enrichment_data.load_batches(self.folder, bundle, 'mnemonics')
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0][0]['character'], '木')

    def test_source_revision_rejects_unknown_review_fields(self):
        def mutate(review):
            review['unsupportedFixtureField'] = 'must fail'
        bundle, _ = self.revision_fixture(mutate)
        with self.assertRaises(ValueError):
            enrichment_data.load_batches(self.folder, bundle, 'mnemonics')

    def test_source_revision_rejects_unknown_change_fields(self):
        def mutate(review):
            review['affectedRows'][0]['unsupportedFixtureField'] = 'must fail'
        bundle, _ = self.revision_fixture(mutate)
        with self.assertRaises(ValueError):
            enrichment_data.load_batches(self.folder, bundle, 'mnemonics')

    def test_source_revision_rejects_absent_protected_key_even_when_null(self):
        def mutate(review):
            change = review['affectedRows'][0]
            self.assertIsNone(change['before'].pop('glyph'))
            # Recompute the old hash so the fixture tests structural protection,
            # rather than merely failing the old-packet checksum comparison.
            review['previousInputSha256'] = digest(encoded([change['before']]))
        bundle, _ = self.revision_fixture(mutate)
        with self.assertRaises(ValueError):
            enrichment_data.load_batches(self.folder, bundle, 'mnemonics')


if __name__ == '__main__':
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(ValidatorFixtures)
    result = unittest.TextTestRunner(stream=sys.stdout, verbosity=2).run(suite)
    if result.wasSuccessful():
        print('PASS: Phase 10.4 synthetic validator regressions; no linguistic review claimed.')
    sys.exit(0 if result.wasSuccessful() else 1)
