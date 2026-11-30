import copy
import hashlib
import json
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from classification_data import validate_classification

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'))
    validate_classification(bundle)
    def rejected(mutate):
        bad=copy.deepcopy(bundle);mutate(bad)
        try:validate_classification(bad)
        except ValueError:return
        raise AssertionError('Invalid taxonomy/reference accepted')
    rejected(lambda b:b['classificationGroups'].append(copy.deepcopy(b['classificationGroups'][0])))
    rejected(lambda b:b['classificationGroups'][0].update(parentId='missing'))
    rejected(lambda b:b['classificationGroups'][0].update(parentId=b['classificationGroups'][0]['id']))
    rejected(lambda b:b['records'][0]['topics'].append('missing'))
    rejected(lambda b:b['records'][0].update(topics=[]))
    rejected(lambda b:b['radicals'].pop())
    unicode_source=(ROOT/'data/upstream/CJKRadicals.txt').read_bytes()
    assert hashlib.sha256(unicode_source).hexdigest()==bundle['sources']['unicode-radicals']['sha256']
    mappings={int(n):chr(int(ch,16)) for line in unicode_source.decode('utf8').splitlines() if line and not line.startswith('#') for n,symbol,ch in [[v.strip() for v in line.split(';')]] if n.isdigit()}
    assert all(r['standardCharacter']==mappings[r['number']] for r in bundle['radicals'])
    assert len(bundle['radicals'])==214
    print('PASS: taxonomy ids/parents/cycles/references, N5 evidence, negative mutations, 214 Unicode radical mappings and source hash.')

if __name__=='__main__':main()
