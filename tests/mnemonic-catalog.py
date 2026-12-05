"""Shape-first schema/evidence/publication gates. Synthetic approvals never modify production inputs."""
import copy,hashlib,json,os,re,subprocess,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import mnemonic_catalog as m

class CatalogTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.bundle=m.read(ROOT/'data/kanji.json');cls.pack=m.read(ROOT/'data/mnemonic-engine-curated.json');cls.lock=m.read(ROOT/'data/mnemonic-legacy-lock.json')
  cls.legacy=json.loads(re.search(r'<script type="application/json" id="mnemonicVariantsDataset">(.*?)</script>',(ROOT/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf8'),re.S)[1])
  cls.resolver=m.Resolver(cls.bundle)
 def build(self,pack=None,legacy=None,lock=None):
  original=m.read
  def read(path):
   if Path(path).name=='mnemonic-engine-curated.json':return copy.deepcopy(pack or self.pack)
   if Path(path).name=='mnemonic-legacy-lock.json':return copy.deepcopy(lock or self.lock)
   return original(path)
  with patch.object(m,'read',read):return m.build_catalog(ROOT,self.bundle,legacy or self.legacy,write=False)
 def approved(self):
  p=copy.deepcopy(self.pack);item=next(i for i in p['items'] if i['nodeId']=='kanji-4F11')
  item['review'].update(status='approved',authority='owner',reviewer='SYNTHETIC OWNER FIXTURE',decisionRef='test-only, never production')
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
  with self.assertRaisesRegex(ValueError,'new content-derived ID'):self.build(p)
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
  allowed={'data/mnemonic-'+n+'.json' for n in ['engine-curated','legacy-lock','catalog','published','review-queue','pilot']}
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
   item=copy.deepcopy(next(i for i in self.pack['items'] if i['nodeId']==target));item.update(textVi=text,id=m.candidate_id(target,text),revision=1,origin='assistant-editorial',transformation=None)
   o=next(o for o in self.resolver.dossier(target)['components'] if o['partial']) if ch=='毋' else next(o for o in self.resolver.dossier(target)['components'] if o['character']=='亻')
   concept='Nhóm' if ch=='毋' else 'Người';item['anchorSpans']=[{'startCodepoint':0,'endCodepoint':len(concept+' ('+ch+')'),'conceptVi':concept,'character':ch,'referenceKind':'mnemonic-association','evidenceRefs':[{'sourceId':'kanjivg','locator':o['evidenceLocator']}],'occurrenceIds':[o['occurrenceId']]}]
   with self.assertRaisesRegex(ValueError,'Partial, variant-label'):m.validate_item(item,self.resolver,r['catalog']['sources'],{})
 def test_supplementary_anchor_offsets_are_codepoints_not_utf16(self):
  # Synthetic scope override only for this schema fixture; no production N1 curation.
  bundle=copy.deepcopy(self.bundle);next(n for n in bundle['records'] if n['id']=='kanji-20B9F')['jlptLevel']='N4';resolver=m.Resolver(bundle)
  text='miệng (口) chữ (𠮟)';item=copy.deepcopy(next(i for i in self.pack['items'] if i['nodeId']=='kanji-4F11'))
  item.update(nodeId='kanji-20B9F',textVi=text,id=m.candidate_id('kanji-20B9F',text),revision=1,origin='assistant-editorial',sourceRefs=[{'sourceId':'project-legacy','locator':'synthetic-test'}])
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
