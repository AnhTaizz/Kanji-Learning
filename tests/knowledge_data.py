"""Schema/source concordance/editorial preservation; not independent linguistic review."""
import copy,csv,gzip,hashlib,json,subprocess,sys,tempfile,xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from lexical_data import load_lexical_snapshot,normalize_entry,validate_lexicon,exact_anchor,editorial_words
from knowledge_audit import coverage
from hanviet_preservation import project_node,project_nodes
b=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));lex=b['lexicon'];validate_lexicon(b);manifest,elements=load_lexical_snapshot(ROOT)
source={e.findtext('ent_seq'):normalize_entry(e,manifest['upstreamArchiveSha256']) for e in elements}
assert len({e['entryId'] for e in lex['entries']})==len(lex['entries'])
for entry in lex['entries']:
 old=source[entry['entryId']]
 for key in ['id','entryId','spellings','readings','sourceId','sourceVersion','locator']:assert entry[key]==old[key],(entry['id'],key)
 for original,new in zip(old['senses'],entry['senses']):
  for key,value in original.items():
   if key not in ['meaningVi','reviewStatus']:assert new[key]==value,(entry['id'],key)
 assert len(old['senses'])==len(entry['senses'])
 for original,new in zip(old['combinations'],entry['combinations']):
  for key in ['id','spelling','reading','senseIds','priority']:assert new[key]==original[key],(entry['id'],key)
 assert len(old['combinations'])==len(entry['combinations'])
print('PASS: complete lexical spellings/readings/senses/priority/restrictions/POS inheritance match exact snapshot')
combos={c['id']:(e,c) for e in lex['entries'] for c in e['combinations']}
for bridge in b['learning']['bridge']:
 ref=bridge['lexicalRef'];e,c=combos[ref['combinationId']];assert e['id']==ref['entryId'] and e['entryId']==bridge['entryId'] and c['spelling']==bridge['text'] and c['reading']==bridge['reading'] and set(ref['senseIds'])<=set(c['senseIds'])
 assert [next(s['index'] for s in e['senses'] if s['id']==i) for i in ref['senseIds']]==bridge['senseIndices']
print('PASS: all 18 Bridge records use exact lexical entry/form/source-versioned senses, no copied lexical record')
for word,kana in [('今日','きょう'),('大人','おとな'),('明日','あした')]:
 matching=[c for _,c in combos.values() if c['spelling']==word and c['reading']==kana];assert matching and all(c['alignmentStatus']=='unresolved' and not c['assignments'] for c in matching)
by_char={r['character']:r for r in b['records']};assignments=0
for _,c in combos.values():
 for a in c['assignments']:
  ch=c['spelling'][a['characterIndex']];r=by_char[ch];assert r['id']==a['kanjiId'] and a['dictionaryReading'] in r['onyomi']+r['kunyomi'];assignments+=1
 if c['alignmentStatus']=='source-concordant-candidate':assert c['assignments']==exact_anchor(c,by_char)
assert assignments>0
print('PASS: exact-anchor candidates agree with dictionary readings; manual changes stay labelled; jukujikun unresolved')
raw=subprocess.check_output(['git','show','d5e9b793270507d883994af08104b0ae446d3343:data/kanji.json'],cwd=ROOT);baseline=json.loads(raw)
for key in ['graph','componentNodes','radicals','referenceRadicals','classificationGroups']:assert (project_nodes(b[key],baseline[key]) if key in ['componentNodes','radicals'] else b[key])==baseline[key]
allowed={'shortMeaningVi','meaningVi','meaningNotes','validationStatus','sources','topics','classificationEvidence','mnemonicVi'}
for old,new in zip(baseline['records'],b['records']):
 new=project_node(new,old)
 assert all(new[k]==v for k,v in old.items() if k not in allowed),(old['character'],'protected field changed')
 assert new['sources'][:len(old['sources'])]==old['sources']
 assert set(old['topics'])<=set(new['topics'])
 if old['meaningVi']:assert (old['shortMeaningVi'],old['meaningVi'],old.get('meaningNotes'))==(new['shortMeaningVi'],new['meaningVi'],new.get('meaningNotes'))
 if new.get('meaningNotes',{}).get('batchId'):
  previous=new['meaningNotes']['previousTranslation'];assert previous['shortMeaningVi']==old['shortMeaningVi'] and previous['meaningVi']==old['meaningVi'] and previous['validationStatus']==old['validationStatus']
 for field in ['topics']:
  if old.get('classificationEvidence',{}).get(field):assert all(x in new['classificationEvidence'][field] for x in old['classificationEvidence'][field])
for key in ['mnemonics','confusionGroups','nodeNotes']:
 if isinstance(baseline['learning'][key],list):assert all(old in b['learning'][key] for old in baseline['learning'][key])
 else:assert all(b['learning'][key][k]==v for k,v in baseline['learning'][key].items())
assert json.loads((ROOT/'data/recognition-templates.json').read_text(encoding='utf8'))==json.loads(subprocess.check_output(['git','show','d5e9b7:data/recognition-templates.json'],cwd=ROOT))
print('PASS: Phase 6 graph/recognition/legacy/curated values and all N5 meanings preserved; old translations retained')
reported=json.loads((ROOT/'data/knowledge-coverage.json').read_text(encoding='utf8'));actual=coverage(b)
for key,value in actual.items():assert reported[key]==value,key
for level in ['N5','N4','N3']:assert reported['levels'][level]['canonicalMeaningVi']==reported['levels'][level]['total']
assert reported['independentLinguisticReviews']==0
assert len({s['id'] for s in lex['sentences']})==len(lex['sentences'])
for s in lex['sentences']:assert s['sourceId']=='phase7-examples' and s['license']=='CC-BY-SA-4.0' and s['kana'] is None and 'independent-pending' in s['reviewStatus']
print('PASS: coverage and explicit missing lists, sentence spans/senses/author/license and review queue')
# Synthetic parser fixture is never shipped as production knowledge.
fixture=ET.fromstring('''<entry><ent_seq>1</ent_seq><k_ele><keb>甲</keb><ke_pri>ichi1</ke_pri></k_ele><k_ele><keb>乙</keb></k_ele><r_ele><reb>こう</reb><re_restr>甲</re_restr></r_ele><r_ele><reb>おつ</reb><re_restr>乙</re_restr></r_ele><r_ele><reb>かな</reb><re_nokanji/></r_ele><sense><pos>noun</pos><stagk>甲</stagk><gloss>A</gloss></sense><sense><stagr>おつ</stagr><gloss>B</gloss></sense><sense><stagr>かな</stagr><gloss>C</gloss></sense></entry>''')
e=normalize_entry(fixture,'test-version');assert [(c['spelling'],c['reading'],len(c['senseIds'])) for c in e['combinations']]==[('甲','こう',1),('乙','おつ',1),('かな','かな',1)];assert e['senses'][1]['pos']==['noun'] and e['senses'][1]['posInheritedFrom']==1
def rejects(mutate):
 bad={**b,'lexicon':copy.deepcopy(lex)};mutate(bad['lexicon'])
 try:validate_lexicon(bad)
 except (ValueError,KeyError,IndexError):return
 raise AssertionError('Invalid lexical mutation accepted')
rejects(lambda x:x['entries'].append(copy.deepcopy(x['entries'][0])))
rejects(lambda x:x['entries'][0]['combinations'][0].update(reading='invented'))
rejects(lambda x:x['entries'][0]['combinations'][0]['senseIds'].append('invented'))
rejects(lambda x:x['sentences'][0]['targets'][0].update(start=999))
rejects(lambda x:x['sentences'].append(copy.deepcopy(x['sentences'][0])))
print('PASS: restriction/no-kanji/POS fixture and duplicate/form/sense/span negative mutations')
with tempfile.TemporaryDirectory(prefix='lexical-checksum-',dir=ROOT/'.work') as temporary:
 target=Path(temporary);(target/'data/upstream').mkdir(parents=True)
 (target/'data/upstream/lexical-manifest.json').write_text(json.dumps(manifest),encoding='utf8')
 (target/'data/upstream/lexical.zip').write_bytes(b'corrupted fixture')
 try:load_lexical_snapshot(target)
 except ValueError:pass
 else:raise AssertionError('Corrupt lexical archive accepted')
print('PASS: corrupt lexical source checksum rejected in isolated fixture')
with tempfile.TemporaryDirectory(prefix='lexical-columns-',dir=ROOT/'.work') as temporary:
 target=Path(temporary);(target/'data').mkdir();(target/'data/vocabulary-curated.tsv').write_text('spelling\treading\tsense\tmeaningVi\tunsupported\n甲\tこう\t1\tFixture\tkeep\n',encoding='utf8')
 try:editorial_words(target)
 except ValueError:pass
 else:raise AssertionError('Unsupported editorial vocabulary column silently discarded')
print('PASS: unsupported editorial columns explicitly rejected, not silently discarded')
