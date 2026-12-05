# -*- coding: utf-8 -*-
"""Research-only regression tests; no network or production writes."""
import collections,copy,hashlib,json,subprocess,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import mnemonics_105a as audit
import phase105a_sources as sources
import phase105a_pilot as pilot
import fetch_phase105a_sources as fetcher

ROOT=audit.ROOT
FOLDER=ROOT/'docs/research/phase10.5a'
def read(name):return json.loads((FOLDER/name).read_text(encoding='utf8'))

class ResearchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bundle,cls.mnemonics,cls.fp=audit.load_inputs()
        cls.nodes={n['character']:n for n in cls.bundle['records']}
        cls.report=read('results/mnemonic-audit.json')
        cls.pilot=read('results/pilot-comparison.json')
        cls.coverage=read('results/source-coverage.json')
        cls.inventory=read('results/source-inventory.json')

    def test_baseline_counts_and_html_checksum(self):
        self.assertEqual(len(self.nodes),2383)
        self.assertEqual(sum(len(r['variants']) for r in self.mnemonics['records'].values()),7149)
        self.assertEqual(sum(bool(s['meaningVi']) for e in self.bundle['lexicon']['entries'] for s in e['senses']),6892)
        self.assertEqual(self.fp['htmlSha256'],'44954f37438e189fe80337f87fa623be970795cddbd762ea66e2ce9e6ab30cc8')

    def test_complete_audit_keeps_every_stable_id_and_original_text(self):
        expected={v['id']:v['textVi'] for r in self.mnemonics['records'].values() for v in r['variants']}
        actual={r['id']:r['textVi'] for r in self.report['variants']}
        self.assertEqual(actual,expected);self.assertEqual(len(self.report['variants']),len(actual))
        self.assertEqual(self.report['method']['inputs'],self.fp)
        self.assertFalse(self.report['method']['independentLinguisticReview'])

    def test_queue_is_complete_ordered_and_prioritizes_levels_on_ties(self):
        rows=read('results/review-queue.json')['queue'];levels={'N5':0,'N4':1,'N3':2,'N2':3,'N1':4}
        self.assertEqual(len(rows),7149)
        self.assertEqual({r['id'] for r in rows},{r['id'] for r in self.report['variants']})
        self.assertEqual(rows,sorted(rows,key=lambda r:(-r['priority'],levels[r['jlpt']],r['id'])))

    def test_summary_arithmetic_and_near_duplicate_evidence(self):
        rows=self.report['variants'];s=self.report['summary']
        self.assertEqual(sum(s['lengthBins'].values()),7149)
        self.assertEqual(sum(bool(r['mechanicalPhrases']) for r in rows),s['withMechanicalPhrase'])
        by_id={r['id']:r for r in rows}
        for pair in self.report['nearDuplicates']:
            self.assertIn(pair['a'],by_id);self.assertIn(pair['b'],by_id)
            self.assertGreaterEqual(pair['wordTrigramJaccard'],.60)

    def test_normalizer_is_idempotent_preserves_prose_and_compounds(self):
        original='Người 亻 tựa cây 木; nghỉ ngơi 休. 日本 (木)'
        aliases={'亻':['người'],'木':['cây'],'休':['nghỉ ngơi']}
        candidate=audit.normalize_candidate(original,aliases)['textVi']
        self.assertEqual(candidate,'Người (亻) tựa cây (木); nghỉ ngơi (休). 日本 (木)')
        self.assertEqual(audit.normalize_candidate(candidate,aliases)['textVi'],candidate)
        self.assertEqual(pilot.prose_words(original),pilot.prose_words(candidate))
        for r in self.report['variants']:
            n=r['normalizedCandidate'];self.assertEqual(pilot.prose_words(r['textVi']),pilot.prose_words(n['textVi']))
            self.assertFalse(n['proseRewritten'])

    def test_safe_formatting_does_not_add_missing_words_or_target(self):
        self.assertEqual(audit.normalize_candidate('Một người nghỉ dưới bóng mát.',{'休':['nghỉ']})['textVi'],'Một người nghỉ dưới bóng mát.')
        self.assertEqual(audit.normalize_candidate('Chữ 木 trong 木曜日.',{'木':['cây']})['textVi'],'Chữ 木 trong 木曜日.')

    def test_supplementary_unicode_and_fullwidth_anchors(self):
        self.assertEqual(audit.glyphs('miệng (口) quở trách (𠮟)'),['口','𠮟'])
        self.assertEqual([r['character'] for r in audit.anchor_pairs('Quở trách（𠮟）; cây (木).')],['𠮟','木'])

    def test_physical_variant_and_partial_are_distinct(self):
        ctx=audit.context(self.bundle,self.nodes['休'])
        self.assertEqual(audit.component_match('亻',ctx)['kind'],'physical-exact')
        self.assertEqual(audit.component_match('人',ctx)['kind'],'source-original-variant-label')
        self.assertEqual(audit.component_match('火',ctx)['kind'],'unsupported-by-this-glyph')
        ctx=audit.context(self.bundle,self.nodes['島'])
        self.assertEqual(audit.component_match('鳥',ctx)['kind'],'partial-only-not-whole-component')
        self.assertTrue(audit.component_match('鳥',ctx)['occurrenceIds'])

    def test_original_label_requires_explicit_variant_flag(self):
        ctx={'occurrences':[{'element':'亻','originalLabels':['人'],'partial':False,'variant':False,'occurrenceId':'o1'}]}
        self.assertEqual(audit.component_match('人',ctx)['kind'],'unsupported-by-this-glyph')

    def test_pilot_selection_and_legacy_identity_contract(self):
        rows=self.pilot['rows'];self.assertEqual(len(rows),50);self.assertEqual(len({r['character'] for r in rows}),50)
        self.assertEqual(collections.Counter(r['jlpt'] for r in rows),dict.fromkeys(['N5','N4','N3','N2','N1'],10))
        self.assertTrue({'休','読','指','旅'}<={r['character'] for r in rows})
        for r in rows:
            legacy=self.mnemonics['records'][r['nodeId']]['variants']
            self.assertEqual(r['allLegacyVariantIdsPreserved'],[v['id'] for v in legacy])
            self.assertEqual(r['existingPrimary'],next(v for v in legacy if v['kind']=='component-story'))
            self.assertFalse(r['proposedBestCandidate']['historicalEtymology'])
            self.assertTrue(r['limitationsVi']);self.assertFalse(r['llmAssessment']['strictlyRequiresLlmInsteadOfHuman'])
            self.assertTrue(all(v['kind'] in ['physical-exact','source-original-variant-label'] for v in r['proposedBestCandidate']['references']))

    def test_pilot_routes_and_workload_are_qualified(self):
        s=self.pilot['summary'];self.assertEqual(s['routes'],{'existing-format':27,'selective-editorial':13,'owner-example':4,'external-kai':6})
        self.assertEqual(s['withoutNewLlmProse'],37);self.assertEqual(s['externalLlmApiCalls'],0)
        self.assertIsNone(s['populationWorkloadScenario']['validatedPopulationEstimate'])
        self.assertIsNone(s['populationWorkloadScenario']['tokenSavingsPercentage'])
        for r in self.pilot['rows']:
            recipe=r['proposedBestCandidate']['formatRecipe']
            if recipe:
                self.assertTrue(recipe['manualAnnotationRequired']);self.assertFalse(recipe['newVietnameseProse'])

    def test_selected_external_text_is_unchanged_and_attributed(self):
        chosen=[r for r in self.pilot['rows'] if r['proposedBestCandidate']['route']=='external-kai']
        self.assertEqual({r['character'] for r in chosen},{'体','信','困','晴','清','河'})
        for r in chosen:
            e=r['externalSourceBackedCandidate']
            self.assertEqual(e['textVi'],r['proposedBestCandidate']['textVi'])
            self.assertEqual(e['license'],'CC-BY-4.0');self.assertTrue(e['revision']);self.assertTrue(e['locator']);self.assertTrue(e['attribution'])
            self.assertFalse(e['sourceMeaningTransferAllowed'])
            self.assertTrue(e['physicalCompatibility']['allDeclaredComponentsSupportedBySelectedGlyph'])

    def test_phonetic_hints_use_qualified_sources_and_literal_readings(self):
        for r in self.pilot['rows']:
            n=self.nodes[r['character']]
            for h in r['sourceBackedOptionalHints']:
                self.assertIn(h['sourceId'],['kanji-db-data','kanjium'])
                self.assertFalse(h['historicalEtymology']);self.assertFalse(h['semanticRoleInferred'])
                self.assertTrue(h['targetReadings'])
                self.assertTrue(set(h['targetReadings'])<=set(n['onyomi']))
                self.assertTrue(set(map(sources.hira,h['targetReadings']))<=set(map(sources.hira,h['componentReadings'])))

    def test_reference_review_covers_all_and_preserves_false_positive_distinction(self):
        rows=[r for r in self.report['variants'] if r['unresolvedReferenceCharacters']]
        reviewed=read('reference-review.json')['dispositions']
        self.assertEqual({(r['character'],r['kind']) for r in rows},{(r['character'],r['kind']) for r in reviewed})
        self.assertEqual(len(rows),17)
        self.assertIn('retain-contrast-reference',{r['decision'] for r in reviewed})

    def test_source_matrix_identity_and_license_boundaries(self):
        rows=self.coverage['rows'];self.assertEqual(len(rows),2383)
        self.assertEqual({r['nodeId'] for r in rows},{n['id'] for n in self.nodes.values()})
        expected={'kanji-db-data':660,'hanzi-sino-vietnamese':443,'wanikani-userscripts':2381,'makemeahanzi':2115,'kanjium':2383,'edrdg-phonetics':428,'project-kanjivg':2383,'project-kanjidic2':2383}
        self.assertEqual({s['id']:s['coverage']['exactCanonicalMatches'] for s in self.inventory['sources']},expected)
        self.assertEqual(sources.POLICY['edrdg-phonetics']['redistribution'],'not-cleared-reference-only')
        for sid in ['makemeahanzi','hanzi-sino-vietnamese','edrdg-phonetics']:
            self.assertTrue(all(r['sources'][sid].get('japaneseOnLiteralOverlap') is None for r in rows))
        for sid in ['makemeahanzi','wanikani-userscripts','edrdg-phonetics']:
            self.assertTrue(all(not r['sources'][sid].get('componentChecks') for r in rows))

    def test_edrdg_parser_handles_implicit_row_end_and_rhyme_groups(self):
        p=sources.Tables()
        p.feed('<a name="K130"></a><tr><td>130</td><td>青</td><td>セイ</td><td>x</td><td>type</td><td><a href="wwwjdic?x">清</a></td><a name="KR1"></a><tr><td>R1</td><td>生</td><td>セイ</td><td>x</td><td>type</td><td><a href="wwwjdic?y">星</a></td></tr>')
        self.assertEqual([(r['locator'],r['kanji']) for r in p.rows],[('K130',['清']),('KR1',['星'])])
        m=self.inventory['measurements'];self.assertEqual((m['edrdgStandardGroups'],m['edrdgRhymingGroups']),(130,20))

    def test_source_hash_drift_is_rejected_without_network(self):
        with tempfile.TemporaryDirectory(dir=ROOT/'.work') as tmp:
            path=Path(tmp)/'s';path.mkdir();(path/'f').write_bytes(b'changed')
            lock={'sources':[{'id':'s','files':[{'path':'f','sha256':hashlib.sha256(b'original').hexdigest()}]}]}
            with patch.object(sources.json,'loads',return_value=lock):
                with self.assertRaisesRegex(ValueError,'snapshot drift'):sources.verify_cache(Path(tmp))

    def test_downloader_rejects_blob_mismatch_before_overwriting(self):
        with tempfile.TemporaryDirectory(dir=ROOT/'.work') as tmp:
            cache=Path(tmp);(cache/'s').mkdir();(cache/'s/f').write_bytes(b'keep')
            with self.assertRaisesRegex(ValueError,'Git blob mismatch'):fetcher.fetch(cache,{'id':'s'},{'path':'f','url':'unused','gitBlobSha1':'0'*40})
            self.assertEqual((cache/'s/f').read_bytes(),b'keep')

    def test_cli_rejects_production_output_and_missing_fetch_opt_in(self):
        for script in ['mnemonics_105a.py','phase105a_sources.py','phase105a_pilot.py']:
            p=subprocess.run([sys.executable,str(ROOT/'scripts/research'/script),'--out',str(ROOT/'data')],capture_output=True)
            self.assertNotEqual(p.returncode,0);self.assertIn(b'Research' if script!='mnemonics_105a.py' else b'production paths forbidden',p.stderr)
        p=subprocess.run([sys.executable,str(ROOT/'scripts/research/fetch_phase105a_sources.py')],capture_output=True)
        self.assertNotEqual(p.returncode,0);self.assertIn(b'--fetch',p.stderr)

    def test_proposed_model_separates_roles_and_preserves_progress(self):
        d=read('proposed-model.json')
        self.assertEqual(len(d['relationship']['type']),6)
        for field in ['selectedMnemonicId','selectedMnemonicIndex','personalMnemonicVi','mnemonicHistoryVi','notesAndUnknownProgress','FSRS','canonicalGraph']:
            self.assertIn(field,d['compatibilityContract'])
        self.assertIn('DESIGN ONLY',d['status'])

if __name__=='__main__':unittest.main(verbosity=2)
