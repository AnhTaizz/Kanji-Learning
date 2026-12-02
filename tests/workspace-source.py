"""Phase 6 is a UI integration: protect all canonical fields and unchanged data engines."""
import json
from pathlib import Path
import subprocess

ROOT=Path(__file__).resolve().parents[1]
BASE='bf23c7b495502e36de67fa82d69b6372114cec39'
def baseline(name):return subprocess.check_output(['git','show',BASE+':'+name],cwd=ROOT).decode('utf8').replace('\r\n','\n')
for name in ['data/recognition-templates.json','data/bridge-curated.json']:
    assert json.loads(baseline(name))==json.loads((ROOT/name).read_text(encoding='utf8')),name+' changed'
for name in ['recognition-engine.js','recognition-source.js','learning-engine.js','classification.js','recognition_data.py']:
    assert baseline('scripts/'+name)==(ROOT/'scripts'/name).read_text(encoding='utf8'),name+' changed'
graph=(ROOT/'scripts/graph-engine.js').read_text(encoding='utf8')
start=graph.index('  const radicalsByCharacter=');end=graph.index('  function sharedComponents',start)
graph=(graph[:start]+graph[end:]).replace('findNode,resolve,knowledge,state','findNode,resolve,state')
assert graph==baseline('scripts/graph-engine.js'),'Physical graph engine changed beyond presentation resolver'
explorer=(ROOT/'scripts/explorer-engine.js').read_text(encoding='utf8').replace('hanViet:graph.knowledge(node.id).hanViet,meaningVi:graph.knowledge(node.id).meaningVi,','hanViet:node.hanViet||physical?.hanViet||null,meaningVi:node.shortMeaningVi||node.meaningVi||null,')
assert explorer==baseline('scripts/explorer-engine.js'),'Explorer matching changed beyond display metadata'
personal=(ROOT/'scripts/personal-learning.js').read_text(encoding='utf8')
addition=" if('selectedMnemonicId' in value&&(typeof value.selectedMnemonicId!=='string'||value.selectedMnemonicId.length>200))throw Error('Lựa chọn mẹo nhớ không hợp lệ.');\n"
assert personal.count(addition)==1
assert personal.replace(addition,'')==baseline('scripts/personal-learning.js'),'Unexpected progress extension change'
shell=(ROOT/'scripts/app-shell.html').read_text(encoding='utf8')
assert 'kanjiDataset' not in shell and '{{KNOWLEDGE}}' in shell
assert '{{STYLES}}' in shell and '{{RUNTIME}}' in shell
# Phase 7 deliberately extends meanings/topics/mnemonics; knowledge_data.py checks
# every original protected field and preservation of previous editorial values.
print('PASS: recognition templates, Bridge editorial input and all data/recognition engines match Phase 5; source shell contains no generated dataset.')
