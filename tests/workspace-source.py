"""Phase 6 is a UI integration: protect all canonical fields and unchanged data engines."""
import json
from pathlib import Path
import subprocess

ROOT=Path(__file__).resolve().parents[1]
BASE='bf23c7b495502e36de67fa82d69b6372114cec39'
def baseline(name):return subprocess.check_output(['git','show',BASE+':'+name],cwd=ROOT).decode('utf8').replace('\r\n','\n')
for name in ['data/kanji.json','data/recognition-templates.json','data/curated.json','data/learning-curated.json','data/bridge-curated.json']:
    assert json.loads(baseline(name))==json.loads((ROOT/name).read_text(encoding='utf8')),name+' changed'
for name in ['graph-engine.js','explorer-engine.js','recognition-engine.js','recognition-source.js','learning-engine.js','classification.js','personal-learning.js','recognition_data.py']:
    assert baseline('scripts/'+name)==(ROOT/'scripts'/name).read_text(encoding='utf8'),name+' changed'
shell=(ROOT/'scripts/app-shell.html').read_text(encoding='utf8')
assert 'kanjiDataset' not in shell and '{{KNOWLEDGE}}' in shell
assert '{{STYLES}}' in shell and '{{RUNTIME}}' in shell
print('PASS: canonical knowledge, recognition templates, editorial inputs and all data/recognition engines deeply match Phase 5; source shell contains no generated dataset.')
