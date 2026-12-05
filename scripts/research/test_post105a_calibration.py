"""Regression and immutability checks for the shape-first research follow-up."""
import copy,json,os,subprocess,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import calibrate_post105a as c
from mnemonics_105a import sha

class CalibrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.report=c.build();cls.old=c.read(c.PILOT)
    def test_complete_fifty_identities_and_frozen_text(self):
        old={r['nodeId']:r for r in self.old['rows']};rows=self.report['rows']
        self.assertEqual(len(rows),50);self.assertEqual(len({r['nodeId'] for r in rows}),50)
        for r in rows:
            self.assertEqual(r['frozenProposedBestTextVi'],old[r['nodeId']]['proposedBestCandidate']['textVi'])
            self.assertEqual(r['originalComponentReferences'],old[r['nodeId']]['proposedBestCandidate']['references'])
            self.assertEqual(r['productionAction'],'NONE')
    def test_original_deficit_is_confirmed_not_redefined(self):
        s=self.report['summary'];self.assertEqual((s['originalWithoutComponentReference'],s['originalExistingFormatWithoutComponentReference'],s['originalExistingFormatTotal']),(26,24,27))
    def test_categories_and_review_status_are_separate(self):
        s=self.report['summary'];self.assertEqual(s['classification'],{'component-association':24,'shape-image':6,'meaning-hint':20})
        self.assertEqual(s['dispositions'],{'retain-structure-candidate':23,'retain-image-exception':6,'rework-with-evidence':20,'limited-shape-review':1})
        for r in self.report['rows']:
            if r['classification']=='component-association':self.assertTrue(r['originalComponentReferences'])
            if r['classification']=='meaning-hint':self.assertEqual(r['disposition'],'rework-with-evidence')
            self.assertIn('pending',r['reviewStatus']);self.assertTrue(r['targetPresent'])
    def test_simple_images_are_not_generic_meaning_scenes(self):
        self.assertEqual({r['character'] for r in self.report['rows'] if r['classification']=='shape-image'},set('日木人水山月'))
        rows={r['character']:r for r in self.report['rows']}
        self.assertEqual(rows['旅']['classification'],'meaning-hint');self.assertEqual(rows['森']['classification'],'meaning-hint')
        self.assertEqual(rows['鬱']['disposition'],'limited-shape-review')
    def test_owner_example_keeps_repeated_physical_occurrences(self):
        r=next(r for r in self.report['rows'] if r['character']=='森')
        self.assertEqual(r['ownerAlternative']['textVi'],'Nhiều cây (木) tụ lại thành rừng rậm (森).')
        self.assertEqual(len(r['ownerAlternative']['references'][0]['occurrenceIds']),3)
        self.assertEqual(len({e['occurrenceId'] for e in r['physicalComponentDossier'] if e['character']=='木'}),3)
    def test_evidence_dossiers_do_not_assert_roles_or_learner_knowledge(self):
        for r in self.report['rows']:
            self.assertTrue(r['reasonVi'])
            for e in r['physicalComponentDossier']:
                self.assertTrue(e['evidenceLocator']);self.assertIn('physical-only',e['role']);self.assertIn('unknown',e['role'])
    def test_no_new_mass_prose_or_unvalidated_workload_estimate(self):
        s=self.report['summary'];self.assertEqual(s['newAssistantMnemonicProse'],0);self.assertEqual(s['newOwnerAlternatives'],1)
        self.assertFalse(s['oldWorkloadScenarioApplicableToNewRubric']);self.assertIsNone(s['newPopulationWorkloadEstimate'])
        self.assertEqual(s['externalLlmApiCalls'],0);self.assertEqual(s['massProductionRewrites'],0)
    def test_target_anchor_alone_cannot_pass_structure_check(self):
        review=c.read(c.FOLDER/'calibration-review.json')
        next(r for r in review['cases'] if r['character']=='旅')['category']='component-association'
        original_read=c.read
        with patch.object(c,'read',side_effect=lambda p:review if p.name=='calibration-review.json' else original_read(p)):
            with self.assertRaisesRegex(AssertionError,'actual non-target anchors'):c.build()
    def test_model_has_explicit_shape_quality_gate(self):
        model=c.read(c.ROOT/'docs/research/phase10.5a/proposed-model.json')
        self.assertIn('learningQualityGate',model)
        for field in ['classification','shapeLink','targetPresent','conceptAnchors','imageException','primaryEligibility']:
            self.assertIn(field,model['learningQualityGate'])
    def test_no_production_or_frozen_report_changes(self):
        allowed={'docs/PHASE_10_5A_RESEARCH.md','docs/research/phase10.5a/proposed-model.json'}
        baseline='76a48ec2c58baeb99d2f4e18c16aaae299ea9fb4'
        changed=subprocess.check_output(['git','diff','--name-only',baseline],cwd=c.ROOT,text=True).splitlines()
        disallowed={p for p in changed if p not in allowed and not p.startswith(('docs/research/post105a/','scripts/research/calibrate_post105a.py','scripts/research/test_post105a_calibration.py')) and p!='docs/POST_10_5A_CALIBRATION.md'}
        self.assertFalse(disallowed,disallowed)
        original=subprocess.check_output(['git','show',baseline+':docs/research/phase10.5a/results/pilot-comparison.json'],cwd=c.ROOT)
        self.assertEqual(sha(original),sha(c.PILOT.read_bytes()))
    def test_deterministic_offline_reports(self):
        hashes=[]
        wrapper="import socket,runpy,sys; socket.socket=lambda *a,**k: (_ for _ in ()).throw(RuntimeError('Network forbidden')); p=sys.argv.pop(1); sys.path.insert(0,str(__import__('pathlib').Path(p).parent)); runpy.run_path(p,run_name='__main__')"
        for seed in ['1','77']:
            with tempfile.TemporaryDirectory(dir=c.ROOT/'.work',prefix='calibration-test-') as temp:
                out=Path(temp)/'results';env={**os.environ,'PYTHONHASHSEED':seed,'PYTHONIOENCODING':'utf-8'}
                p=subprocess.run([sys.executable,'-c',wrapper,str(c.ROOT/'scripts/research/calibrate_post105a.py'),'--out',str(out)],cwd=c.ROOT,env=env,capture_output=True,text=True,encoding='utf8')
                self.assertEqual(p.returncode,0,p.stderr)
                values={name:sha((out/name).read_bytes()) for name in ['pilot-shape-calibration.json','PILOT_SHAPE_CALIBRATION.md']}
                self.assertEqual(values,{name:sha((c.FOLDER/'results'/name).read_bytes()) for name in values})
                hashes.append(values)
        self.assertEqual(hashes[0],hashes[1])
if __name__=='__main__':unittest.main(verbosity=2)
