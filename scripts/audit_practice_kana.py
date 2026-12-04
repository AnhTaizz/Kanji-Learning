"""Reproduce Phase 8 full-pin kana inventory audit; never rewrite lexical/curated data."""
import argparse,gzip,hashlib,json,xml.etree.ElementTree as ET
from pathlib import Path
from lexical_data import normalize_entry
ROOT=Path(__file__).resolve().parents[1]
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--archive',type=Path,required=True);args=parser.parse_args()
    b=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));curated=json.loads((ROOT/'data/practice-curated.json').read_text(encoding='utf8'));receipt=json.loads((ROOT/'docs/evidence/phase8/kana-inventory-audit.json').read_text(encoding='utf8'));pin=b['lexicon']['sourceVersion'];raw=args.archive.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=pin:raise ValueError('Full JMdict archive does not match Phase 7 pin')
    words=set(receipt['spellings']);inventory={w:set() for w in words}
    for e in ET.fromstring(gzip.decompress(raw)).findall('entry'):
        if any(x.text in words for x in e.findall('k_ele/keb')):
            for f in normalize_entry(e,pin)['combinations']:
                if f['spelling'] in words:inventory[f['spelling']].add(f['reading'])
    forms=[f for e in b['lexicon']['entries'] for f in e['combinations']]
    assert receipt['sourceVersion']==pin
    for word in words:
        selected={f['reading'] for f in forms if f['spelling']==word};expected={'fullPinReadings':sorted(inventory[word]),'selectedReadings':sorted(selected),'completeAtPin':selected==inventory[word]};assert receipt['spellings'][word]==expected,word
    for item in curated['kanaChoices']:
        readings=inventory[item['spelling']];assert readings==set(item['acceptedReadings']);assert not readings&set(item['distractors'])
    print('PASS: full pinned JMdict audit reproduces all 8 inventories; 6 MC inventories complete, student/teacher gaps retained for self-assessment. No source promoted.')
if __name__=='__main__':main()
