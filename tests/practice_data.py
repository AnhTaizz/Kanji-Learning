"""Practice curation/source packaging validation, not linguistic accreditation."""
import base64,copy,hashlib,json,subprocess,sys,tarfile,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from practice_data import load_practice
b=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));curated=load_practice(ROOT,b)
assert len(curated['meaningChoices'])==12 and len(curated['kanaChoices'])==6
for name in ['data/recognition-templates.json','data/curated.json','data/learning-curated.json','data/bridge-curated.json']:
    old=subprocess.check_output(['git','show','5e7efbc:'+name],cwd=ROOT)
    assert old.replace(b'\r\n',b'\n')==(ROOT/name).read_bytes().replace(b'\r\n',b'\n'),name+' changed'
for name in ['recognition-engine.js','learning-engine.js']:
    assert subprocess.check_output(['git','show','5e7efbc:scripts/'+name],cwd=ROOT).replace(b'\r\n',b'\n')==(ROOT/'scripts'/name).read_bytes().replace(b'\r\n',b'\n')
graph=(ROOT/'scripts/graph-engine.js').read_text(encoding='utf8')
start=graph.index('  const radicalsByCharacter=');end=graph.index('  function sharedComponents',start)
graph=(graph[:start]+graph[end:]).replace('findNode,resolve,knowledge,state','findNode,resolve,state')
assert graph==subprocess.check_output(['git','show','5e7efbc:scripts/graph-engine.js'],cwd=ROOT).decode('utf8').replace('\r\n','\n')
explorer=(ROOT/'scripts/explorer-engine.js').read_text(encoding='utf8').replace('hanViet:graph.knowledge(node.id).hanViet,meaningVi:graph.knowledge(node.id).meaningVi,','hanViet:node.hanViet||physical?.hanViet||null,meaningVi:node.shortMeaningVi||node.meaningVi||null,')
assert explorer==subprocess.check_output(['git','show','5e7efbc:scripts/explorer-engine.js'],cwd=ROOT).decode('utf8').replace('\r\n','\n')
personal=(ROOT/'scripts/personal-learning.js').read_text(encoding='utf8')
addition=" if('selectedMnemonicId' in value&&(typeof value.selectedMnemonicId!=='string'||value.selectedMnemonicId.length>200))throw Error('Lựa chọn mẹo nhớ không hợp lệ.');\n"
assert personal.count(addition)==1
assert personal.replace(addition,'')==subprocess.check_output(['git','show','5e7efbc:scripts/personal-learning.js'],cwd=ROOT).decode('utf8').replace('\r\n','\n'),'Unexpected progress extension change'
manifest=json.loads((ROOT/'data/upstream/fsrs-manifest.json').read_text(encoding='utf8'));raw=(ROOT/'data/upstream/ts-fsrs-5.2.3.tgz').read_bytes()
assert hashlib.sha256(raw).hexdigest()==manifest['archiveSha256']
assert 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()==manifest['archiveIntegrity']
with tarfile.open(ROOT/'data/upstream/ts-fsrs-5.2.3.tgz','r:gz') as archive:
    for name,item in manifest['files'].items():
        data=(ROOT/name).read_bytes();assert data==archive.extractfile(item['member']).read();assert hashlib.sha256(data).hexdigest()==item['sha256']
assert hashlib.sha256((ROOT/manifest['referenceTests']['path']).read_bytes()).hexdigest()==manifest['referenceTests']['sha256']
receipt=json.loads((ROOT/'docs/evidence/phase8/kana-inventory-audit.json').read_text(encoding='utf8'))
assert receipt['sourceVersion']==b['lexicon']['sourceVersion']
for item in curated['kanaChoices']:
    audit=receipt['spellings'][item['spelling']];assert audit['completeAtPin'];assert item['acceptedReadings']==audit['fullPinReadings'];assert not set(item['distractors'])&set(audit['fullPinReadings'])
for word in ['学生','先生']:assert not receipt['spellings'][word]['completeAtPin'] and word not in [x['spelling'] for x in curated['kanaChoices']]
with tempfile.TemporaryDirectory(prefix='practice-input-',dir=ROOT/'.work') as folder:
    root=Path(folder);(root/'data').mkdir()
    mutations=[lambda x:x.update(unsupported=True),lambda x:x['meaningChoices'][0].update(unsupported=True),lambda x:x['meaningChoices'][0].update(target='missing'),lambda x:x['kanaChoices'][0].update(distractors=x['kanaChoices'][0]['acceptedReadings']),lambda x:x['kanaChoices'][0].update(sourceVersion='unverified'),lambda x:x['kanaChoices'][0].update(acceptedReadings=['invented'])]
    for mutate in mutations:
        x=copy.deepcopy(curated);mutate(x);(root/'data/practice-curated.json').write_text(json.dumps(x,ensure_ascii=False),encoding='utf8')
        try:load_practice(root,b)
        except ValueError:pass
        else:raise AssertionError('Invalid practice curation accepted')
print('PASS: protected canonical/graph/recognition/editorial inputs and engines match Phase 7; lexical additions are source-concordance tested in knowledge_data.py and learner-experience.cjs; practice curation schema/mutations, pinned FSRS archive/SRI/license/browser bytes, audited kana choices.')
