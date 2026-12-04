"""Phase 5 structural/editorial concordance tests, not independent linguistic review."""
import copy,gzip,json,subprocess,sys,unicodedata,xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from learning_data import validate_learning,learning_coverage,apply_learning
from source_snapshot import load_snapshot
from hanviet_preservation import project_node,project_nodes
b=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));validate_learning(b)
assert learning_coverage(b)==json.loads((ROOT/'data/learning-coverage.json').read_text(encoding='utf8'))
d=b['learning'];n5={r['id'] for r in b['records'] if r['jlptLevel']=='N5'}
assert n5<={m['nodeId'] for m in d['mnemonics']};assert len(d['mnemonics'])>=88;assert len(d['confusionGroups'])==34;assert len(d['bridge'])==18
assert sum(w['kind']=='false-friend' for w in d['bridge'])==2
assert next(w for w in d['bridge'] if w['text']=='情報')['kind']=='semantic-range'
assert next(w for w in d['bridge'] if w['text']=='先生')['kind']=='usage-difference'
assert next(w for w in d['bridge'] if w['text']=='大丈夫')['reading']=='だいじょうぶ'
manifest,contents=load_snapshot(ROOT);kd=ET.fromstring(gzip.decompress(next(v for k,v in contents.items() if k.endswith('.xml.gz'))));by_char={e.findtext('literal'):e for e in kd.findall('character')}
nodes={r['id']:r for r in b['records']+b['componentNodes']}
for node_id,note in d['nodeNotes'].items():assert note['sourceGlossesEn']==[m.text for m in by_char[nodes[node_id]['character']].findall('reading_meaning/rmgroup/meaning') if 'm_lang' not in m.attrib]
for w in d['bridge']:
 for ch,hv in zip(w['text'],w['hanVietLiteral'].split()):assert hv.lower() in [unicodedata.normalize('NFC',r.text).lower() for r in by_char[ch].findall('reading_meaning/rmgroup/reading') if r.get('r_type')=='vietnam'],(ch,hv)
 assert len(w['text'])==len(w['hanVietLiteral'].split())
def reject(change):
 bad={**b,'learning':copy.deepcopy(d)};change(bad['learning'])
 try:validate_learning(bad)
 except (ValueError,KeyError):return
 raise AssertionError('Invalid learning evidence accepted')
reject(lambda d:d['confusionGroups'][0]['nodeIds'].append('absent'))
reject(lambda d:d['confusionGroups'][0]['differences'][0]['strokeIds'].append('invented-stroke'))
reject(lambda d:d['mnemonics'][0].update(historicalEtymology=True))
reject(lambda d:d['mnemonics'][0]['componentIds'].append('invented-component'))
reject(lambda d:d['bridge'][0].update(sourceId='missing-source'))
baseline=json.loads(subprocess.check_output(['git','show','c166787f2d74314937f7a14090ae0313a50a97d9:data/kanji.json'],cwd=ROOT))
for field in ['graph','componentNodes','radicals','classificationGroups','referenceRadicals']:assert (project_nodes(b[field],baseline[field]) if field in ['componentNodes','radicals'] else b[field])==baseline[field],field
for old,new in zip(baseline['records'],b['records']):
 new=project_node(new,old)
 for key,value in old.items():
  if key not in ['mnemonicVi','sources','shortMeaningVi','meaningVi','meaningNotes','validationStatus','topics','classificationEvidence']:assert new[key]==value,(old['character'],key)
  if key in ['shortMeaningVi','meaningVi','meaningNotes','validationStatus'] and new[key]!=value:assert new['meaningNotes']['previousTranslation'][key]==value
  if key=='topics':assert set(value)<=set(new[key])
  if key=='classificationEvidence':
   for evidence_key,evidence in value.items():
    if evidence_key=='topics':assert all(x in new[key][evidence_key] for x in evidence)
    else:assert new[key][evidence_key]==evidence
 assert new['sources'][:len(old['sources'])]==old['sources']
print('PASS: original comparison/mnemonic/Bridge/source checks and mutations; Phase 7 editorial changes retain previous translations and topic evidence, graph fields preserved.')
