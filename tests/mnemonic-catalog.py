"""Shape-first schema/evidence/publication gates. Synthetic approvals never modify production inputs."""
import collections,copy,hashlib,json,os,re,subprocess,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import mnemonic_catalog as m
import mnemonic_publication as pub
import importlib.util
spec=importlib.util.spec_from_file_location('publication_fixture',ROOT/'tests/mnemonic-publication-fixture.py');publication_fixture=importlib.util.module_from_spec(spec);spec.loader.exec_module(publication_fixture)

class CatalogTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.bundle=m.read(ROOT/'data/kanji.json');cls.productionPack=m.read(ROOT/'data/mnemonic-engine-curated.json');cls.pack=publication_fixture.unpublished_pack(cls.productionPack);cls.lock=m.read(ROOT/'data/mnemonic-legacy-lock.json')
  cls.legacy=json.loads(re.search(r'<script type="application/json" id="mnemonicVariantsDataset">(.*?)</script>',(ROOT/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf8'),re.S)[1])
  cls.resolver=m.Resolver(cls.bundle)
 def build(self,pack=None,legacy=None,lock=None,history=None,seal=None):
  original=m.read
  if history is None and pack and pack['preferences']:
   draft=copy.deepcopy(pack);draft['preferences']={};r=self.build(draft)
   ids={i for pref in pack['preferences'].values() for i in ([pref['preferredPrimaryId']] if pref['preferredPrimaryId'] else [])+pref['optionalHintIds']}
   records={i:{'item':r['catalog']['items'][i][-1],'sources':{sid:r['catalog']['sources'][sid] for sid in pub.source_ids(r['catalog']['items'][i][-1])}} for i in ids if i in r['catalog']['items'] and r['catalog']['items'][i][-1]['review']['status']=='approved'}
   history,seal=pub.append_release({'schemaVersion':1,'releases':[]},{'schemaVersion':1,'releaseHashes':[]},pack['catalogVersion'],'SYNTHETIC OWNER RELEASE',records,pack['preferences']) if len(records)==len(ids) else ({'schemaVersion':1,'releases':[]},{'schemaVersion':1,'releaseHashes':[]})
  if history is None:history={'schemaVersion':1,'releases':[]}
  if seal is None:seal={'schemaVersion':1,'releaseHashes':[]}
  def read(path):
   if Path(path).name=='mnemonic-engine-curated.json':return copy.deepcopy(pack or self.pack)
   if Path(path).name=='mnemonic-legacy-lock.json':return copy.deepcopy(lock or self.lock)
   if Path(path).name=='mnemonic-publication-history.json' and history is not None:return copy.deepcopy(history)
   if Path(path).name=='mnemonic-publication-seal.json' and seal is not None:return copy.deepcopy(seal)
   return original(path)
  with patch.object(m,'read',read):return m.build_catalog(ROOT,self.bundle,legacy or self.legacy,write=False,use_registry=False)
 def approved(self):
  p=copy.deepcopy(self.pack);item=next(i for i in p['items'] if i['nodeId']=='kanji-4F11')
  item['review'].update(status='approved',authority='owner',reviewer='SYNTHETIC OWNER FIXTURE',decisionRef='test-only, never production')
  item['shapeReview'].update(status='accepted',authority='owner',reviewer='SYNTHETIC OWNER FIXTURE',decisionRef='test-only shape usefulness')
  p['preferences'][item['nodeId']]={'preferredPrimaryId':item['id'],'optionalHintIds':[]};return p,item
 def test_frozen_7149_original_ids_texts_labels_and_order(self):
  r=self.build();self.assertEqual(len(r['catalog']['nodes']),2383)
  for nid,row in self.legacy['records'].items():
   self.assertEqual(r['catalog']['nodes'][nid]['legacyOrder'],[v['id'] for v in row['variants']])
   for v in row['variants']:
    original=r['catalog']['items'][v['id']][0]
    self.assertEqual((original['textVi'],original['labelVi'],original['legacyKind']),(v['textVi'],v['labelVi'],v['kind']))
    self.assertTrue(original['sourceRefs']);self.assertEqual(original['revision'],1)
 def test_bounded_253_queue_29_pilot_and_seed_before_screening(self):
  r=self.build();self.assertEqual(len(r['queue']['rows']),253);self.assertEqual(r['pilot']['pilotKanji'],29)
  self.assertEqual([self.resolver.nodes[n]['jlptLevel'] for n in r['pilot']['sampleNodeIds']],['N5']*5+['N4']*5)
  self.assertEqual(r['pilot']['sampleNodeIds'],['kanji-4E0B','kanji-96E8','kanji-5B66','kanji-66F8','kanji-96FB','kanji-59CB','kanji-6D77','kanji-5207','kanji-9662','kanji-4F7F'])
  self.assertIsNone(r['pilot']['populationTokenSavingsEstimate'])
 def test_unapproved_prose_is_absent_from_published_projection(self):
  r=self.build();self.assertEqual(r['published']['nodes'],{});self.assertEqual(r['published']['items'],{})
  self.assertEqual(r['pilot']['publishedPrimaryCount'],0)
  self.assertTrue(all(not x['automaticApproval'] for x in r['queue']['rows']))
  self.assertEqual(r['published']['archive'],{})
 def test_real_first_pack_is_exactly_six_unchanged_owner_approved_revisions(self):
  expected={'休','聞','読','明','問','本'}
  original_read=m.read;full_h=original_read(ROOT/'data/mnemonic-publication-history.json');full_s=original_read(ROOT/'data/mnemonic-publication-seal.json')
  # 1) Protect exact historical 6-primary pack independently (without enrichment batches)
  def read_first_only(path):
   if Path(path).name=='mnemonic-publication-history.json':return {'schemaVersion':1,'releases':copy.deepcopy(full_h['releases'][:1])}
   if Path(path).name=='mnemonic-publication-seal.json':return {'schemaVersion':1,'releaseHashes':copy.deepcopy(full_s['releaseHashes'][:1])}
   return original_read(path)
  with patch.object(m,'read',read_first_only):
   r_first=m.build_catalog(ROOT,self.bundle,self.legacy,write=False,use_registry=False)
  first_pub=r_first['published'];self.assertEqual(len(first_pub['items']),6);self.assertEqual(len(first_pub['nodes']),6);self.assertEqual(first_pub['archive'],{})
  self.assertEqual({self.resolver.nodes[n]['character'] for n in first_pub['nodes']},expected)
  original=json.loads(subprocess.check_output(['git','show','a797c7d:data/mnemonic-engine-curated.json'],cwd=ROOT))
  self.assertEqual(self.productionPack['items'][:len(original['items'])],original['items'])
  approval=m.read(ROOT/'docs/evidence/phase10.5b/first-approved-pack/approval-record.json')
  table=subprocess.check_output(['git','show',approval['reviewedCommit']+':docs/evidence/phase10.5b/OWNER_REVIEW_FIRST_SIX.md'],cwd=ROOT)
  self.assertEqual(hashlib.sha256(table).hexdigest(),approval['reviewTableSha256'])
  earliest={i['id']:i for i in original['items']}
  latest={i['id']:i for i in self.productionPack['items']}
  for iid,item in first_pub['items'].items():
   self.assertEqual(item['revision'],2);self.assertEqual(item['textVi'],earliest[iid]['textVi']);self.assertEqual(item['sourceRefs'],earliest[iid]['sourceRefs'])
   self.assertEqual(item['review']['authority'],'owner');self.assertEqual(item['review']['status'],'approved');self.assertEqual(item['shapeReview']['status'],'accepted')
   self.assertTrue(m.primary_eligible(item,self.resolver.nodes[item['nodeId']]['character'],self.resolver,True))
   self.assertIn('first-approved-pack/OWNER_APPROVAL.md',item['review']['decisionRef'])
   self.assertNotIn('owner chưa duyệt',item['limitationsVi'])
   self.assertEqual(r_first['catalog']['items'][iid][0],earliest[iid])
  for iid,item in latest.items():
   if self.resolver.nodes[item['nodeId']]['character'] not in expected:self.assertEqual(item,earliest[iid]);self.assertNotEqual(item['review']['status'],'approved')
  self.assertEqual(self.productionPack['sources'],original['sources']);self.assertEqual(self.productionPack['pilotNodeIds'],original['pilotNodeIds'])

  # 2) Verify Release #1 (10.5b-approved-1 + 10.5d1-n5-batch1-approved) preserves all 6 original primaries + adds 20 Batch-1 primaries = 26 (24 N5 + 2 N4)
  def read_through_rel1(path):
   if Path(path).name=='mnemonic-publication-history.json':return {'schemaVersion':1,'releases':copy.deepcopy(full_h['releases'][:2])}
   if Path(path).name=='mnemonic-publication-seal.json':return {'schemaVersion':1,'releaseHashes':copy.deepcopy(full_s['releaseHashes'][:2])}
   return original_read(path)
  b1_only=[m.read(ROOT/'data/mnemonic-enrichment-batches/10.5d1-n5-batch1.json')]
  with patch.object(m,'read',read_through_rel1):
   r1=m.build_catalog(ROOT,self.bundle,self.legacy,write=False,enrichment=b1_only,use_registry=False)
  published_r1=r1['published'];self.assertEqual(len(published_r1['items']),26);self.assertEqual(len(published_r1['nodes']),26);self.assertEqual(published_r1['archive'],{})
  for iid,item in first_pub['items'].items():self.assertEqual(published_r1['items'][iid],item)
  b1_approval=m.read(ROOT/'docs/evidence/phase10.5d1/n5-batch1-approved/approval-record.json')
  b1_table=subprocess.check_output(['git','show',b1_approval['reviewedCommit']+':docs/research/phase10.5d1/OWNER_REVIEW_BATCH1_20.md'],cwd=ROOT)
  self.assertEqual(hashlib.sha256(b1_table).hexdigest(),b1_approval['reviewTableSha256'])
  b1_chars={row['character'] for row in b1_approval['approved']}
  self.assertEqual(len(b1_chars),20);self.assertFalse(expected & b1_chars)
  self.assertEqual({self.resolver.nodes[n]['character'] for n in published_r1['nodes']},expected | b1_chars)
  self.assertEqual(collections.Counter(self.resolver.nodes[n]['jlptLevel'] for n in published_r1['nodes']),{'N5':24,'N4':2})
  for row in b1_approval['approved']:
   item=published_r1['items'][row['id']]
   self.assertEqual(item['revision'],2);self.assertEqual(item['textVi'],row['textVi']);self.assertEqual(item['sourceRefs'],row['sourceRefs'])
   self.assertEqual(item['review']['authority'],'owner');self.assertEqual(item['review']['status'],'approved');self.assertEqual(item['shapeReview']['status'],'accepted')
  # 3) Verify Release #4 (10.5d1-n5-batch4-approved) preserves Releases #0-#1 + adds 59 Batches 2-4 = 85 (83 N5 + 2 N4)
  def read_through_rel4(path):
   if Path(path).name=='mnemonic-publication-history.json':return {'schemaVersion':1,'releases':copy.deepcopy(full_h['releases'][:5])}
   if Path(path).name=='mnemonic-publication-seal.json':return {'schemaVersion':1,'releaseHashes':copy.deepcopy(full_s['releaseHashes'][:5])}
   return original_read(path)
  n5_b14=[m.read(ROOT/f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json') for i in (1,2,3,4)]
  with patch.object(m,'read',read_through_rel4):
   r4=m.build_catalog(ROOT,self.bundle,self.legacy,write=False,enrichment=n5_b14,use_registry=False)
  published_r4=r4['published'];self.assertEqual(published_r4['catalogVersion'],'10.5d1-n5-batch4-approved')
  self.assertEqual(len(published_r4['items']),85);self.assertEqual(len(published_r4['nodes']),85);self.assertEqual(published_r4['archive'],{})
  for iid,item in published_r1['items'].items():self.assertEqual(published_r4['items'][iid],item)
  b24_approval=m.read(ROOT/'docs/evidence/phase10.5d1/n5-batches24-approved/approval-record.json')
  for rel_name,exp_sha in b24_approval['reviewTablesSha256'].items():
   tbl=subprocess.check_output(['git','show',b24_approval['reviewedCommit']+':docs/research/phase10.5d1/'+rel_name],cwd=ROOT)
   self.assertEqual(hashlib.sha256(tbl).hexdigest(),exp_sha)
  b24_chars={row['character'] for row in b24_approval['approved']}
  self.assertEqual(len(b24_chars),59);self.assertFalse((expected | b1_chars) & b24_chars)
  self.assertEqual({self.resolver.nodes[n]['character'] for n in published_r4['nodes']},expected | b1_chars | b24_chars)
  self.assertEqual(collections.Counter(self.resolver.nodes[n]['jlptLevel'] for n in published_r4['nodes']),{'N5':83,'N4':2})
  self.assertNotIn('kanji-7121',published_r4['nodes'])
  for old_id in b24_approval['excludedSupersededCandidateIds']:self.assertNotIn(old_id,published_r4['items'])
  for row in b24_approval['approved']:
   item=published_r4['items'][row['id']]
   self.assertEqual(item['revision'],2);self.assertEqual(item['textVi'],row['textVi']);self.assertEqual(item['sourceRefs'],row['sourceRefs'])
   self.assertEqual(item['review']['authority'],'owner');self.assertEqual(item['review']['status'],'approved');self.assertEqual(item['shapeReview']['status'],'accepted')
   self.assertIn('n5-batches24-approved/OWNER_APPROVAL.md',item['review']['decisionRef'])
   self.assertNotIn('chưa được owner phê duyệt',item['limitationsVi']);self.assertNotIn('owner chưa duyệt',item['limitationsVi'])
   self.assertTrue(m.primary_eligible(item,row['character'],self.resolver,True))

  # 4) Verify Release #9 (10.5d2-n4-batch5-approved) preserves Releases #0-#4 + adds 164 N4 Batches 1-5 = 249 (83 N5 + 166 N4)
  def read_through_rel9(path):
   if Path(path).name=='mnemonic-publication-history.json':return {'schemaVersion':1,'releases':copy.deepcopy(full_h['releases'][:10])}
   if Path(path).name=='mnemonic-publication-seal.json':return {'schemaVersion':1,'releaseHashes':copy.deepcopy(full_s['releaseHashes'][:10])}
   return original_read(path)
  n4_b15=n5_b14+[m.read(ROOT/f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json') for i in (1,2,3,4,5)]
  with patch.object(m,'read',read_through_rel9):
   r=m.build_catalog(ROOT,self.bundle,self.legacy,write=False,enrichment=n4_b15,use_registry=False)
  published_r9=r['published'];self.assertEqual(published_r9['catalogVersion'],'10.5d2-n4-batch5-approved')
  self.assertEqual(len(published_r9['items']),249);self.assertEqual(len(published_r9['nodes']),249);self.assertEqual(published_r9['archive'],{})
  for iid,item in published_r4['items'].items():self.assertEqual(published_r9['items'][iid],item)
  n4_approval=m.read(ROOT/'docs/evidence/phase10.5d2/n4-batches15-approved/approval-record.json')
  for rel_name,exp_sha in n4_approval['reviewTablesSha256'].items():
   tbl=subprocess.check_output(['git','show',n4_approval['reviewedCommit']+':docs/research/phase10.5d2/'+rel_name],cwd=ROOT)
   self.assertEqual(hashlib.sha256(tbl).hexdigest(),exp_sha)
  n4_chars={row['character'] for row in n4_approval['approved']}
  self.assertEqual(len(n4_chars),164);self.assertFalse((expected | b1_chars | b24_chars) & n4_chars)
  self.assertEqual({self.resolver.nodes[n]['character'] for n in published_r9['nodes']},expected | b1_chars | b24_chars | n4_chars)
  self.assertEqual(collections.Counter(self.resolver.nodes[n]['jlptLevel'] for n in published_r9['nodes']),{'N5':83,'N4':166})
  for ch in ('飲','飯','鳥','無'):self.assertNotIn(f'kanji-{ord(ch):X}',published_r9['nodes'])
  for old_id in n4_approval['excludedSupersededCandidateIds']:self.assertNotIn(old_id,published_r9['items'])
  for row in n4_approval['approved']:
   item=published_r9['items'][row['id']]
   self.assertEqual(item['revision'],2);self.assertEqual(item['textVi'],row['textVi']);self.assertEqual(item['sourceRefs'],row['sourceRefs'])
   self.assertEqual(item['review']['authority'],'owner');self.assertEqual(item['review']['status'],'approved');self.assertEqual(item['shapeReview']['status'],'accepted')
   self.assertIn('n4-batches15-approved/OWNER_APPROVAL.md',item['review']['decisionRef'])
   self.assertNotIn('chưa được owner phê duyệt',item['limitationsVi']);self.assertNotIn('owner chưa duyệt',item['limitationsVi'])
   self.assertTrue(m.primary_eligible(item,row['character'],self.resolver,True))

  # 5) Verify live release #17 (10.5d3-n3-batch8-approved) preserves Releases #0-#9 + adds 381 N3 Batches 1-8 = 630 (83 N5 + 166 N4 + 381 N3)
  r_live=m.build_catalog(ROOT,self.bundle,self.legacy,write=False)
  published=r_live['published'];self.assertEqual(published['catalogVersion'],'10.5d3-n3-batch8-approved')
  self.assertEqual(len(published['items']),630);self.assertEqual(len(published['nodes']),630);self.assertEqual(published['archive'],{})
  for iid,item in published_r9['items'].items():self.assertEqual(published['items'][iid],item)
  n3_approval=m.read(ROOT/'docs/evidence/phase10.5d3/n3-batches18-approved/approval-record.json')
  for rel_name,exp_sha in n3_approval['reviewTablesSha256'].items():
   tbl=subprocess.check_output(['git','show',n3_approval['reviewedCommit']+':'+rel_name],cwd=ROOT)
   self.assertEqual(hashlib.sha256(tbl).hexdigest(),exp_sha)
  n3_chars={row['character'] for row in n3_approval['approved']}
  self.assertEqual(len(n3_chars),381);self.assertFalse((expected | b1_chars | b24_chars | n4_chars) & n3_chars)
  self.assertEqual({self.resolver.nodes[n]['character'] for n in published['nodes']},expected | b1_chars | b24_chars | n4_chars | n3_chars)
  self.assertEqual(collections.Counter(self.resolver.nodes[n]['jlptLevel'] for n in published['nodes']),{'N5':83,'N4':166,'N3':381})
  for ch in ('飲','飯','鳥','無','表','飛','馬','師','舞','僅'):self.assertNotIn(f'kanji-{ord(ch):X}',published['nodes'])
  for old_id in n3_approval['excludedSupersededCandidateIds']:self.assertNotIn(old_id,published['items'])
  for row in n3_approval['approved']:
   item=published['items'][row['id']]
   self.assertEqual(item['revision'],2);self.assertEqual(item['textVi'],row['textVi']);self.assertEqual(item['sourceRefs'],row['sourceRefs'])
   self.assertEqual(item['review']['authority'],'owner');self.assertEqual(item['review']['status'],'approved');self.assertEqual(item['shapeReview']['status'],'accepted')
   self.assertIn('n3-batches18-approved/OWNER_APPROVAL.md',item['review']['decisionRef'])
   self.assertNotIn('chưa được owner phê duyệt',item['limitationsVi']);self.assertNotIn('owner chưa duyệt',item['limitationsVi'])
   self.assertTrue(m.primary_eligible(item,row['character'],self.resolver,True))
  history=m.read(ROOT/'data/mnemonic-publication-history.json');seal=m.read(ROOT/'data/mnemonic-publication-seal.json')
  self.assertEqual(len(history['releases']),18);self.assertEqual(set(pub.validate(history,seal)),set(published['items']))
  self.assertEqual(approval['publicationReleaseHash'],seal['releaseHashes'][0])
  self.assertEqual(b1_approval['publicationReleaseHash'],seal['releaseHashes'][1])
  self.assertEqual(b24_approval['releaseHashes']['release2_10_5d1_n5_batch2_approved'],seal['releaseHashes'][2])
  self.assertEqual(b24_approval['releaseHashes']['release3_10_5d1_n5_batch3_approved'],seal['releaseHashes'][3])
  self.assertEqual(b24_approval['releaseHashes']['release4_10_5d1_n5_batch4_approved'],seal['releaseHashes'][4])
  for idx in range(1,6):
   self.assertEqual(n4_approval['releaseHashes'][f'release{4+idx}_10_5d2_n4_batch{idx}_approved'],seal['releaseHashes'][4+idx])
  for idx in range(1,9):
   self.assertEqual(n3_approval['releaseHashes'][f'release{9+idx}']['releaseHash'],seal['releaseHashes'][9+idx])
 def test_publication_a_to_b_preserves_exact_x_snapshot_and_attribution(self):
  f=publication_fixture.fixtures();x=f['x'];y=f['y'];a=f['a'];b=f['b']
  self.assertEqual(a['nodes'][x['nodeId']]['preferredPrimaryId'],x['id']);self.assertEqual(b['nodes'][x['nodeId']]['preferredPrimaryId'],y['id'])
  self.assertNotIn(x['id'],b['items']);self.assertNotIn(x['id'],b['nodes'][x['nodeId']]['optionalHintIds'])
  self.assertEqual(b['archive'][x['id']],a['items'][x['id']]);self.assertEqual(b['sourceSnapshots'][x['id']],a['sourceSnapshots'][x['id']])
  self.assertEqual(f['historyB']['releases'][:1],f['historyA']['releases']);self.assertEqual(f['sealB']['releaseHashes'][:1],f['sealA']['releaseHashes'])
  self.assertEqual(b['firstPublishedVersion'][x['id']],'SYNTHETIC-A')
 def test_history_deletion_or_mutation_fails_and_active_id_cannot_skip_recording(self):
  f=publication_fixture.fixtures();history=copy.deepcopy(f['historyB']);history['releases'][0]['records'][f['x']['id']]['item']['textVi']='CHANGED'
  with self.assertRaisesRegex(ValueError,'snapshot changed'):pub.validate(history,f['sealB'])
  history=copy.deepcopy(f['historyB']);history['releases'].pop(0)
  with self.assertRaisesRegex(ValueError,'deletion'):pub.validate(history,f['sealB'])
  p,item=self.approved()
  with self.assertRaisesRegex(ValueError,'must first be recorded'):self.build(p,history={'schemaVersion':1,'releases':[]},seal={'schemaVersion':1,'releaseHashes':[]})
  p=copy.deepcopy(f['packB']);p['preferences']={}
  with self.assertRaisesRegex(ValueError,'explicit new publication'):self.build(p,history=f['historyB'],seal=f['sealB'])
  pub.verify_append_only(f['historyA'],f['sealA'],f['historyB'],f['sealB'])
  with self.assertRaisesRegex(ValueError,'prefix changed'):pub.verify_append_only(f['historyA'],f['sealA'],{'schemaVersion':1,'releases':[]},{'schemaVersion':1,'releaseHashes':[]})
 def test_committed_publications_are_an_append_only_prefix(self):
  history=m.read(ROOT/'data/mnemonic-publication-history.json');seal=m.read(ROOT/'data/mnemonic-publication-seal.json')
  names=['data/mnemonic-publication-history.json','data/mnemonic-publication-seal.json'];prior=[]
  for name in names:
   p=subprocess.run(['git','show','HEAD:'+name],cwd=ROOT,capture_output=True)
   if p.returncode:
    self.assertFalse(subprocess.check_output(['git','ls-tree','--name-only','HEAD','--',name],cwd=ROOT).strip());prior.append({'schemaVersion':1,'releases':[]} if 'history' in name else {'schemaVersion':1,'releaseHashes':[]})
   else:prior.append(json.loads(p.stdout))
  pub.verify_append_only(prior[0],prior[1],history,seal)
 def test_primary_needs_real_formatted_target_and_owner_confirmed_useful_shape(self):
  p,item=self.approved();self.assertTrue(m.primary_eligible(item,'休',self.resolver,True))
  for change in [lambda i:i.update(anchorSpans=[a for a in i['anchorSpans'] if a['referenceKind']!='target']),
                 lambda i:i['shapeReview'].update(usefulAnchorOccurrenceIds=[]),lambda i:i['shapeReview'].update(coverage='limited'),
                 lambda i:i['shapeReview'].update(status='candidate'),lambda i:next(a for a in i['anchorSpans'] if a['referenceKind']=='target').update(conceptVi='休')]:
   bad=copy.deepcopy(item);change(bad);self.assertFalse(m.primary_eligible(bad,'休',self.resolver,True))
  image=copy.deepcopy(next(i for i in self.pack['items'] if i['nodeId']=='kanji-65E5'));image['shapeReview'].update(status='accepted',authority='owner',decisionRef='SYNTHETIC IMAGE REVIEW')
  self.assertTrue(m.primary_eligible(image,'日',self.resolver,True));image['shapeReview']['featureStrokeIds']=[];self.assertFalse(m.primary_eligible(image,'日',self.resolver,True))
 def test_release_preparation_is_explicit_read_only_and_cannot_create_owner_approval(self):
  p,item=self.approved();original=m.read;history_before=original(ROOT/'data/mnemonic-publication-history.json')
  def read(path):
   if Path(path).name=='mnemonic-engine-curated.json':return copy.deepcopy(p)
   if Path(path).name=='mnemonic-publication-history.json':return {'schemaVersion':1,'releases':[]}
   if Path(path).name=='mnemonic-publication-seal.json':return {'schemaVersion':1,'releaseHashes':[]}
   return original(path)
  with patch.object(m,'read',read):
   r=m.build_catalog(ROOT,self.bundle,self.legacy,False,publication_decision='SYNTHETIC RELEASE PREPARATION')
   self.assertEqual(len(r['publicationPreparation']['history']['releases']),1)
   self.assertEqual(original(ROOT/'data/mnemonic-publication-history.json'),history_before)
   with self.assertRaisesRegex(ValueError,'read-only'):m.build_catalog(ROOT,self.bundle,self.legacy,True,publication_decision='SYNTHETIC')
  p=copy.deepcopy(self.pack);i=next(i for i in p['items'] if i['nodeId']=='kanji-4F11');p['preferences']={i['nodeId']:{'preferredPrimaryId':i['id'],'optionalHintIds':[]}}
  with patch.object(m,'read',read):
   with self.assertRaisesRegex(ValueError,'Unapproved'):m.build_catalog(ROOT,self.bundle,self.legacy,False,publication_decision='Cannot approve a candidate')
 def test_modified_licensed_text_requires_a_separate_attributed_derivative(self):
  r=self.build();item=copy.deepcopy(next(i for i in self.pack['items'] if i['origin']=='licensed-external'));original=item['textVi'];ref=copy.deepcopy(item['sourceRefs'][0])
  prefix='SYNTHETIC: ';item['textVi']=prefix+original;item['id']=m.candidate_id(item['nodeId'],item['textVi']);item['origin']='assistant-editorial'
  for a in item['anchorSpans']:a['startCodepoint']+=len(prefix);a['endCodepoint']+=len(prefix)
  with self.assertRaises(ValueError):m.validate_item(item,self.resolver,r['catalog']['sources'],{})
  item['derivation']={'sourceRef':ref,'originalTextSha256':m.digest(original.encode('utf8')),'modificationsVi':'Synthetic test-only prefix.'}
  m.validate_item(item,self.resolver,r['catalog']['sources'],{})
  self.assertEqual(r['catalog']['sources'][ref['sourceId']]['exactTexts'][ref['locator']]['textVi'],original)
 def test_owner_decision_can_publish_one_primary_without_three_variants(self):
  p,item=self.approved();r=self.build(p)
  self.assertEqual(list(r['published']['items']),[item['id']]);self.assertEqual(r['published']['nodes'][item['nodeId']]['optionalHintIds'],[])
  self.assertTrue(all('exactTexts' not in s for s in r['published']['sources'].values()))
  self.assertEqual(len(r['catalog']['nodes'][item['nodeId']]['legacyOrder']),3)
 def test_candidate_assistant_approval_and_unresolved_preferences_are_rejected(self):
  p,item=self.approved();item['review']['authority']='assistant-screening'
  with self.assertRaisesRegex(ValueError,'owner'):self.build(p)
  p,item=self.approved();item['review']['status']='candidate'
  with self.assertRaisesRegex(ValueError,'Unapproved'):self.build(p)
 def test_meaning_hint_cannot_be_primary_even_with_explicit_approval(self):
  p=copy.deepcopy(self.pack);i=next(i for i in p['items'] if i['classification']=='meaning-hint')
  i['review'].update(status='approved',authority='owner',decisionRef='synthetic-fixture');p['preferences'][i['nodeId']]={'preferredPrimaryId':i['id'],'optionalHintIds':[]}
  with self.assertRaisesRegex(ValueError,'Meaning hint'):self.build(p)
 def test_append_revision_preserves_original_and_content_change_needs_new_id(self):
  p,item=self.approved();item['review']['status']='candidate';p['preferences']={};new=copy.deepcopy(item);new['revision']=2;p['items'].append(new)
  self.assertEqual(len(self.build(p)['catalog']['items'][item['id']]),2)
  new['textVi']+=' changed'
  with self.assertRaises(ValueError):self.build(p)
 def test_legacy_text_order_and_unknown_schema_fields_fail_closed(self):
  legacy=copy.deepcopy(self.legacy);next(iter(legacy['records'].values()))['variants'].reverse()
  with self.assertRaisesRegex(ValueError,'Frozen legacy'):self.build(legacy=legacy)
  p=copy.deepcopy(self.pack);p['invented']=True
  with self.assertRaisesRegex(ValueError,'Unsupported fields'):self.build(p)
  p=copy.deepcopy(self.pack);p['items'][0]['invented']=True
  with self.assertRaisesRegex(ValueError,'Unsupported fields'):self.build(p)
 def test_license_locator_and_japanese_scope_gates(self):
  p=copy.deepcopy(self.pack);p['sources']['licensed-kai']['license']='UNKNOWN'
  with self.assertRaisesRegex(ValueError,'source registry'):self.build(p)
  p=copy.deepcopy(self.pack);i=next(i for i in p['items'] if i['origin']=='licensed-external');i['sourceRefs'][0]['locator']='data/characters.json#/wrong'
  with self.assertRaisesRegex(ValueError,'locator'):self.build(p)
  p=copy.deepcopy(self.pack);i=next(i for i in p['items'] if i['origin']=='licensed-external');i['japaneseCompatibility']['sourceMeaningTransferAllowed']=True
  with self.assertRaisesRegex(ValueError,'Chinese meaning'):self.build(p)
 def test_no_n3_n1_curation_or_more_than_thirty_pilot(self):
  p=copy.deepcopy(self.pack);p['items'][0]['nodeId']='kanji-68EE'
  with self.assertRaises(ValueError):self.build(p)
  p=copy.deepcopy(self.pack);p['pilotNodeIds']+=['kanji-68EE','kanji-690D']
  with self.assertRaisesRegex(ValueError,'exceeds 30'):self.build(p)
 def test_stable_canonical_data_research_goldens_progress_and_fsrs_sources_are_unchanged(self):
  changed=subprocess.check_output(['git','diff','--name-only',m.BASELINE,'--','data'],cwd=ROOT,text=True).splitlines()
  allowed={'data/mnemonic-'+n+'.json' for n in ['engine-curated','legacy-lock','catalog','published','review-queue','pilot','publication-history','publication-seal','enrichment-registry']} | {f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json' for i in (1,2,3,4)} | {f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json' for i in (1,2,3,4,5)} | {f'data/mnemonic-enrichment-batches/10.5d3-n3-batch{i}.json' for i in range(1,9)}
  self.assertFalse(set(changed)-allowed)
  self.assertFalse(subprocess.check_output(['git','diff','--name-only',m.BASELINE,'--','scripts/research','docs/research/phase10.5a','docs/research/post105a'],cwd=ROOT).strip())
  for name in ['practice-engine.js','practice-store.js','personal-learning.js','personal-integrity.js','personal-files.js','history-archive.js','graph-engine.js','graph-ui.js','workspace-shell.js']:
   old=subprocess.check_output(['git','show',m.BASELINE+':scripts/'+name],cwd=ROOT)
   self.assertEqual((ROOT/'scripts'/name).read_bytes().replace(b'\r\n',b'\n'),old.replace(b'\r\n',b'\n'))
 def test_context_recursive_repeated_variant_partial_and_supplementary(self):
  forest=self.resolver.dossier('kanji-68EE');wood=[o for o in forest['components'] if o['character']=='木']
  self.assertEqual(len(wood),3);self.assertEqual(len({o['occurrenceId'] for o in wood}),3);self.assertTrue(any(not o['direct'] for o in wood))
  rest=self.resolver.dossier('kanji-4F11');self.assertEqual(next(o for o in rest['components'] if o['character']=='亻')['matchKind'],'variant')
  self.assertEqual(self.resolver.dossier('kanji-20B9F')['character'],'𠮟')
  partial=next(o for o in self.resolver.occurrences.values() if o.get('partial') or o.get('incompleteParts') or o.get('selfElementSubset'))
  contextual=self.resolver.dossier(partial['id']);self.assertTrue(contextual['targetPartial']);self.assertEqual(contextual['meaningVi'],[]);self.assertEqual(contextual['contextOccurrenceId'],partial['id'])
  self.assertEqual(contextual['glyphId'],partial['contextId'])
 def test_false_roles_and_cross_context_anchor_citations_are_rejected(self):
  r=self.build();o=self.resolver.dossier('kanji-4F11')['components'][0]
  relation={'type':'semantic-relationship','subject':'kanji-4F11','object':o['character'],'glyphId':o['glyphId'],'occurrenceId':o['occurrenceId'],'sourceGroupIds':o['sourceGroupIds'],'partial':o['partial'],'variant':o['variant'],'evidenceRefs':[{'sourceId':'kanjivg','locator':o['evidenceLocator']}],'explicitClaim':'co-occurs','locale':'Japanese','status':'source-claim','targetReadings':[],'componentReadings':[]}
  with self.assertRaisesRegex(ValueError,'not cleared'):m.validate_relationship(relation,self.resolver,r['catalog']['sources'])
  p=copy.deepcopy(self.pack);a=next(a for i in p['items'] for a in i['anchorSpans'] if a['occurrenceIds']);a['evidenceRefs'][0]['locator']='other-glyph.svg#fake'
  with self.assertRaisesRegex(ValueError,'citation'):self.build(p)
 def test_reused_phonetic_source_claims_require_pinned_readings_and_context(self):
  r=self.build();claims=r['catalog']['relationships'];self.assertEqual(len(claims),6)
  self.assertTrue(all(c['type']=='phonetic-relationship' and c['status']=='source-claim' for c in claims))
  bad=copy.deepcopy(claims[0]);bad['targetReadings']=['UNLISTED']
  with self.assertRaisesRegex(ValueError,'Unlisted target'):m.validate_relationship(bad,self.resolver,r['catalog']['sources'])
  bad=copy.deepcopy(claims[0]);bad['type']='semantic-relationship'
  with self.assertRaisesRegex(ValueError,'not cleared'):m.validate_relationship(bad,self.resolver,r['catalog']['sources'])
  bad=copy.deepcopy(claims[0]);bad['glyphId']='wrong-context'
  with self.assertRaisesRegex(ValueError,'context'):m.validate_relationship(bad,self.resolver,r['catalog']['sources'])
 def test_partial_and_source_original_variant_labels_cannot_be_whole_anchors(self):
  r=self.build()
  for target,ch,text in [('kanji-6D77','毋','Nhóm (毋) biển (海)'),('kanji-4F11','人','Người (人) nghỉ (休)')]:
   item=copy.deepcopy(next(i for i in self.pack['items'] if i['nodeId']==target));item.update(textVi=text,id=m.candidate_id(target,text),revision=1,origin='assistant-editorial',transformation=None,shapeReview=None,sourceRefs=[{'sourceId':'project-legacy','locator':'synthetic fixture only'}])
   o=next(o for o in self.resolver.dossier(target)['components'] if o['partial']) if ch=='毋' else next(o for o in self.resolver.dossier(target)['components'] if o['character']=='亻')
   concept='Nhóm' if ch=='毋' else 'Người';item['anchorSpans']=[{'startCodepoint':0,'endCodepoint':len(concept+' ('+ch+')'),'conceptVi':concept,'character':ch,'referenceKind':'mnemonic-association','evidenceRefs':[{'sourceId':'kanjivg','locator':o['evidenceLocator']}],'occurrenceIds':[o['occurrenceId']]}]
   with self.assertRaisesRegex(ValueError,'Partial, variant-label'):m.validate_item(item,self.resolver,r['catalog']['sources'],{})
 def test_supplementary_anchor_offsets_are_codepoints_not_utf16(self):
  # Synthetic scope override only for this schema fixture; no production N1 curation.
  bundle=copy.deepcopy(self.bundle);next(n for n in bundle['records'] if n['id']=='kanji-20B9F')['jlptLevel']='N4';resolver=m.Resolver(bundle)
  text='miệng (口) chữ (𠮟)';item=copy.deepcopy(next(i for i in self.pack['items'] if i['nodeId']=='kanji-4F11'))
  item.update(nodeId='kanji-20B9F',textVi=text,id=m.candidate_id('kanji-20B9F',text),revision=1,origin='assistant-editorial',shapeReview=None,sourceRefs=[{'sourceId':'project-legacy','locator':'synthetic-test'}])
  o=next(o for o in resolver.dossier('kanji-20B9F')['components'] if o['character']=='口')
  item['anchorSpans']=[{'startCodepoint':0,'endCodepoint':len('miệng (口)'),'conceptVi':'miệng','character':'口','referenceKind':'mnemonic-association','evidenceRefs':[{'sourceId':'kanjivg','locator':o['evidenceLocator']}],'occurrenceIds':[o['occurrenceId']]},{'startCodepoint':text.index('chữ'),'endCodepoint':len(text),'conceptVi':'chữ','character':'𠮟','referenceKind':'target','evidenceRefs':[{'sourceId':'kanjidic2','locator':'𠮟'}],'occurrenceIds':[]}]
  sources=self.build()['catalog']['sources'];m.validate_item(item,resolver,sources,{})
  item['anchorSpans'][-1]['endCodepoint']+=1
  with self.assertRaisesRegex(ValueError,'codepoint'):m.validate_item(item,resolver,sources,{})
 def test_ordered_selection_never_approves_or_promotes_target_only_hint(self):
  r=self.build();rest=next(row for row in r['queue']['rows'] if row['character']=='休')
  self.assertEqual(rest['selectionPipeline']['stage'],'retain');self.assertFalse(rest['published'])
  trip=next(row for row in r['queue']['rows'] if row['character']=='旅');self.assertNotEqual(trip['selectionPipeline']['candidateId'],trip['assessment']['candidateId'])
 def test_formatting_is_idempotent_and_never_inserts_glyphs_or_meaning(self):
  s='  cây 木\n𠮟・叱 神  ';v=m.format_preview(s);self.assertEqual(m.format_preview(v),v);self.assertEqual(v,'cây 木 𠮟・叱 神')
  self.assertNotIn('(木)',v)
 def test_deterministic_outputs_with_hash_seeds_and_sockets_denied(self):
  code="import socket,sys,json,re,pathlib,hashlib; socket.socket=lambda *a,**k: (_ for _ in ()).throw(RuntimeError('Network forbidden')); sys.path.insert(0,'scripts'); import mnemonic_catalog as m; p=pathlib.Path('.'); b=m.read(p/'data/kanji.json'); s=(p/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf8'); l=json.loads(re.search(r'<script type=\"application/json\" id=\"mnemonicVariantsDataset\">(.*?)</script>',s,re.S)[1]); r=m.build_catalog(p,b,l,False); print(json.dumps({k:m.digest(m.encoded(v)) for k,v in r.items()},sort_keys=True))"
  outputs=[]
  for seed in ['1','77']:
   p=subprocess.run([sys.executable,'-c',code],cwd=ROOT,env={**os.environ,'PYTHONHASHSEED':seed,'PYTHONIOENCODING':'utf-8'},capture_output=True,text=True,encoding='utf8')
   self.assertEqual(p.returncode,0,p.stderr);outputs.append(p.stdout)
  self.assertEqual(outputs[0],outputs[1])
if __name__=='__main__':unittest.main(verbosity=2)
