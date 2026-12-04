"""Checks for the deterministic derived templates, separate from handwriting quality."""
import base64,hashlib,json,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from recognition_data import generate,sample_path,resample
bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'))
templates=json.loads((ROOT/'data/recognition-templates.json').read_text(encoding='utf8'))
assert generate(bundle)==templates
html=(ROOT/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf8')
assert json.loads(re.search(r'id="recognitionDataset">(.*?)</script>',html,re.S).group(1))==templates
glyphs={g['id']:g for g in bundle['graph']['glyphs']};assert len(templates['templates'])==2650
assert len({t['id'] for t in templates['templates']})==2650
for t in templates['templates']:
 raw=base64.b64decode(t['points'],validate=True)
 assert hashlib.sha256(raw).hexdigest()==t['sha256']
 assert t['strokeCount']==len(glyphs[t['glyphId']]['strokes'])
 assert len(raw)==t['strokeCount']*12*2
assert sample_path('M0,0 c0,0 10,0 10,0')[-1]==(10,0)
assert sample_path('M0 0 C0 0 10 0 10 0 s10 0 10 0')[-1]==(20,0)
assert len(resample([(0,0),(10,0)]))==12
try:sample_path('M0 0 A1 1 0 0 0 1 1')
except ValueError:pass
else:raise AssertionError('Unreviewed SVG command must fail instead of silent approximation')
print('PASS: 2,650 deterministic derived glyph templates, byte counts/hash/source identity, cubic/smooth sampling; not a handwriting accuracy test.')
