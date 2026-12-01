"""Normalize pinned sources. No network; never reads or writes learner progress."""
import csv
import gzip
import hashlib
import json
from pathlib import Path
import unicodedata
import xml.etree.ElementTree as ET
from package_html import main as package_html
from source_snapshot import load_snapshot
from curation import apply_curated, load_curated
from classification_data import validate_classification, classification_coverage
from kanjivg_data import import_kanjivg,validate_graph,graph_coverage

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.work'
LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1']
SNAPSHOT = {}

def read(name):
    return json.loads(SNAPSHOT[name].decode('utf-8'))

def main():
    global SNAPSHOT
    manifest,SNAPSHOT=load_snapshot(ROOT)
    versions={f['sourceId']:f['version'] for f in manifest['files']}
    xml = gzip.decompress(SNAPSHOT['kanjidic2.xml.gz'])
    kanjidic_sha=hashlib.sha256(xml).hexdigest()
    kd = ET.fromstring(xml)
    dictionary = {x.findtext('literal'): x for x in kd.findall('character')}
    translations = {r['character']: r for r in csv.DictReader((ROOT / 'data/n5-vi.tsv').open(encoding='utf-8'), delimiter='\t')}
    review=json.loads((ROOT/'data/n5-review.json').read_text(encoding='utf-8'))
    hsk = {x['hanzi']: x for x in read('hsk-characters.json')}
    baseline = [dict(x, level=l) for l in LEVELS for x in read('openjlpt-' + l.lower() + '.json')]
    before, records, duplicate_levels = {}, {}, []
    for l in LEVELS:
        a = [x for x in baseline if x['level'] == l]
        before[l] = {
            'total': len(a), 'hanViet': sum(bool(hsk.get(x['character'], {}).get('sinoViet')) for x in a),
            'meaningVi': sum(bool(hsk.get(x['character'], {}).get('meaningVi')) for x in a),
            'readings': sum(bool(x.get('onyomi') or x.get('kunyomi')) for x in a),
            'radical': sum(bool(x.get('radical') and x.get('radical_number')) for x in a),
            'strokeCount': sum(bool(x.get('strokes')) for x in a),
            'components': sum(bool(hsk.get(x['character'], {}).get('radicals')) and not hsk.get(x['character'], {}).get('monolithic') for x in a),
            'mnemonicVi': sum(bool(hsk.get(x['character'], {}).get('mnemonic')) for x in a),
            'vocabulary': sum(bool(x.get('words')) for x in a),
            'missingRequired': sum(not hsk.get(x['character'], {}).get('sinoViet') or not hsk.get(x['character'], {}).get('meaningVi') or not x.get('strokes') or not x.get('radical') or not (x.get('onyomi') or x.get('kunyomi')) for x in a),
        }
    for old in baseline:
        ch, l = old['character'], old['level']
        if ch in records:
            duplicate_levels.append({'character': ch, 'kept': records[ch]['jlptLevel'], 'alsoListed': l})
            records[ch]['legacyReference'].setdefault('additionalLevels', []).append(old)
            continue
        src = dictionary.get(ch)
        def readings(kind):
            return list(dict.fromkeys(unicodedata.normalize('NFC', e.text) for e in src.findall('.//reading') if e.get('r_type') == kind)) if src is not None else []
        hv = readings('vietnam')
        vi = translations.get(ch, {})
        primary = vi.get('hanViet') or (hv[0] if hv else None)
        assert not vi or primary in hv, f'Editorial Han Viet selection not in KANJIDIC2: {ch}'
        source_on, source_kun = readings('ja_on'), readings('ja_kun')
        # Source occasionally writes metric-unit Kun readings in Katakana (e.g. 粉).
        # Normalize script only; keep spelling, punctuation, and exact originals.
        on = [''.join(chr(ord(c)+0x60) if '\u3041'<=c<='\u3096' else c for c in value) for value in source_on]
        kun = [''.join(chr(ord(c)-0x60) if '\u30a1'<=c<='\u30f6' else c for c in value) for value in source_kun]
        stroke = int(src.findtext('misc/stroke_count')) if src is not None else old.get('strokes')
        number = next((int(e.text) for e in src.findall('radical/rad_value') if e.get('rad_type') == 'classical'), None) if src is not None else old.get('radical_number')
        # OpenJLPT supplies the ordinary glyph; a differing source number must be reviewed.
        assert number == old.get('radical_number'), f'Radical disagreement: {ch}'
        missing = [name for name, value in {'hanViet': primary, 'meaningVi': vi.get('meaningVi'), 'shortMeaningVi': vi.get('shortMeaningVi'), 'strokeCount': stroke, 'radical': number}.items() if not value]
        if not on and not kun:
            missing.append('readings')
        records[ch] = {
            'id': f'kanji-{ord(ch):X}', 'character': ch, 'jlptLevel': l,
            'hanViet': primary, 'hanVietAlternatives': [v for v in hv if v != primary],
            'meaningVi': [v.strip().rstrip('.') for v in vi.get('meaningVi', '').split(';') if v.strip()],
            'meaningEn': old.get('meanings', []), 'shortMeaningVi': vi.get('shortMeaningVi') or None,
            'onyomi': on, 'kunyomi': kun,
            'nanori': [x.text for x in src.findall('reading_meaning/nanori')] if src is not None else old.get('nanori', []),
            'readingAvailability': {'onyomi': 'listed' if on else 'not-listed-in-source', 'kunyomi': 'listed' if kun else 'not-listed-in-source'},
            'readingTransformations': [{'field':field, 'original':original, 'normalized':normalized, 'rule':'kana-script-only'} for field, originals, normalized_values in [('onyomi',source_on,on),('kunyomi',source_kun,kun)] for original,normalized in zip(originals,normalized_values) if original!=normalized],
            'strokeCount': stroke, 'frequency': old.get('freq'), 'grade': old.get('grade'),
            'radical': {'id': f'radical-{number}', 'number': number, 'character': old.get('radical')},
            'components': [], 'structure': None, 'topics': [], 'families': [], 'mnemonicVi': None,
            'vocabulary': [{'text': w, 'reading': None, 'meaningVi': None, 'sourceId': 'openjlpt'} for w in old.get('words', [])],
            'similarCharacters': [], 'variants': [], 'relations': [],
            'sources': [
                {'sourceId': 'openjlpt', 'locator': f'data/json/kanji/{l.lower()}.json#{ch}', 'fields': ['jlptLevel','meaningEn','frequency','grade','radical.character','vocabulary','legacyReference.openJlpt']},
                {'sourceId': 'kanjidic2', 'locator': ch, 'fields': ['hanViet','hanVietAlternatives','onyomi','kunyomi','nanori','strokeCount','radical.number','readingAvailability']},
            ] + ([{'sourceId': 'n5-editorial-vi', 'locator': ch, 'fields': ['shortMeaningVi','meaningVi']}] if vi else []) + ([{'sourceId':'hsk-reference','locator':ch,'fields':['legacyReference.hsk']}] if ch in hsk else []),
            'validationStatus': {'status': 'source-backed-editorial-review-pending' if vi else 'incomplete', 'missingFields': missing, 'meaningVi': 'project-translation-review-pending' if vi else 'missing', 'hanViet': 'source-exact-match' if hv else 'missing', 'decomposition': 'not-validated'},
            # Retain existing knowledge as evidence, never promote HSK meanings/components.
            'legacyReference': {'openJlpt': old, 'hsk': hsk.get(ch)},
        }
    assert set(translations) == {k for k, v in records.items() if v['jlptLevel'] == 'N5'}
    source_manifest = {
        'openjlpt': {'url':'https://github.com/evanclan/OpenJLPT', 'version': versions['openjlpt'], 'license':'CC-BY-SA-4.0', 'attribution':'OpenJLPT contributors; Jonathan Waller JLPT lists; EDRDG JMdict/KANJIDIC2; see docs/licenses/OpenJLPT-NOTICE.md'},
        'kanjidic2': {'url':'https://www.edrdg.org/kanjidic/kanjidic2.xml.gz', 'version':kd.findtext('header/database_version'), 'date':kd.findtext('header/date_of_creation'), 'sha256Xml':kanjidic_sha, 'license':'CC-BY-SA-4.0', 'attribution':'James William BREEN and the Electronic Dictionary Research and Development Group'},
        'hsk-reference': {'url':'https://github.com/binhbuithithanh/hanzi-sino-vietnamese', 'version':versions['hsk-reference'], 'license':'CC-BY-4.0', 'attribution':'binhbuithithanh/hanzi-sino-vietnamese contributors', 'use':'legacy supplementary reference only; exact character match'},
        'n5-editorial-vi': {'url':'data/n5-vi.tsv', 'version':'phase-1-v1', 'license':'CC-BY-SA-4.0', 'attribution':'Kanji-Learning project translations of Japanese senses from OpenJLPT/KANJIDIC2; independent Vietnamese review pending'},
    }
    bundle = {'schemaVersion':1, 'sources':source_manifest, 'classificationGroups':[], 'componentNodes':[], 'referenceRadicalsSourceId':'hsk-reference', 'referenceRadicals':read('hsk-radicals.json'), 'records':list(records.values())}
    bundle['sources']['n5-self-review']={'url':'data/n5-review.json','version':'hardening-v1','license':'CC-BY-SA-4.0','attribution':'Kanji-Learning agent self-review; not independent linguistic validation'}
    bundle['sources']['kanjipedia-reference']={'url':'https://www.kanjipedia.jp/kanji/0006175200','version':'consulted-2026-11-30','license':'reference-only-no-dataset-copied','attribution':'日本漢字能力検定協会 漢字ペディア; consulted for 分; no definitions redistributed'}
    assert set(review['records'])==set(translations), 'Review must cover exactly the source N5 list'
    for ch,notes in review['records'].items():
        row=records[ch]
        row['meaningNotes']={**notes,'reviewType':review['reviewType'],'independentReview':False}
        row['meaningVi']=notes['commonVi']+notes['extendedVi']+notes['rareVi']
        row['hanVietNotes']=notes['hanVietNotes']
        row['sources'].append({'sourceId':'n5-self-review','locator':ch,'fields':['meaningVi','meaningNotes','hanVietNotes']})
    bundle=import_kanjivg(bundle,ROOT,kd)
    bundle=apply_curated(bundle,load_curated(ROOT))
    from learning_data import apply_learning
    bundle=apply_learning(ROOT,bundle,kd)
    from knowledge_data import apply_knowledge
    bundle=apply_knowledge(ROOT,bundle,kd)
    from learning_data import learning_coverage
    validate_graph(bundle)
    validate_classification(bundle)
    records={row['character']:row for row in bundle['records']}
    after = {}
    for l in LEVELS:
        a = [r for r in records.values() if r['jlptLevel'] == l]
        after[l] = {'total':len(a), **{f:sum(bool(r[f]) for r in a) for f in ['hanViet','meaningVi','shortMeaningVi','radical','strokeCount','components','mnemonicVi','vocabulary']}, 'readings':sum(bool(r['onyomi'] or r['kunyomi']) for r in a), 'missingRequired':sum(bool(r['validationStatus']['missingFields']) for r in a), 'independentlyReviewedVi':0}
    report = {'baselineCommit':'8682eabf7eed476729a0de04ef2f78ab5c98ef13', 'baselineNote':'Computed by replaying baseline exact-match joins against the pinned upstream snapshots, not a historical browser cache. Baseline Vietnamese meanings/components/mnemonics are HSK Chinese references, not validated Japanese knowledge.', 'before':before, 'after':after, 'duplicatesAcrossLevels':duplicate_levels, 'missingRequired':{r['character']:r['validationStatus']['missingFields'] for r in records.values() if r['validationStatus']['missingFields']}, 'noOnReading':[r['character'] for r in records.values() if not r['onyomi']], 'noKunReading':[r['character'] for r in records.values() if not r['kunyomi']], 'sourceHashes':{name:hashlib.sha256(content).hexdigest() for name,content in sorted(SNAPSHOT.items()) if name.endswith('.json')}}
    (ROOT/'data/kanji.json').write_text(json.dumps(bundle, ensure_ascii=False, separators=(',',':'))+'\n', encoding='utf-8')
    (ROOT/'data/coverage.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    (ROOT/'data/learning-coverage.json').write_text(json.dumps(learning_coverage(bundle),ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    (ROOT/'data/classification-coverage.json').write_text(json.dumps(classification_coverage(bundle),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (ROOT/'data/graph-coverage.json').write_text(json.dumps(graph_coverage(bundle),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (ROOT/'data/graph-issues.json').write_text(json.dumps([{'character':g['character'],'filename':g['filename'],'issues':g['issues']} for g in bundle['graph']['glyphs'] if g['issues']],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    by_character={g['character']:g for g in bundle['graph']['glyphs']}
    n5_review=[]
    for row in bundle['records']:
        if row['jlptLevel']!='N5':continue
        glyph=by_character.get(row['character'])
        n5_review.append({'character':row['character'],'reviewType':'agent-source-tree-review-not-independent','sourceId':'kanjivg','locator':glyph['filename'] if glyph else None,'dictionaryStrokes':row['strokeCount'],'vectorStrokes':len(glyph['strokes']) if glyph else None,'structure':row['structure'],'directGroups':[{'element':o['element'],'position':o['position'],'partial':o['partial'],'split':o['split']} for o in glyph['occurrences'] if o['parentId']==glyph['rootOccurrenceId']] if glyph else [],'noteVi':'Đối chiếu nhóm trực tiếp và số nét; không tự thêm thành phần, không diễn giải hình dạng thành từ nguyên.'})
    (ROOT/'data/n5-decomposition-review.json').write_text(json.dumps(n5_review,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    package_html()
    print(json.dumps({'before':before,'after':after,'duplicates':duplicate_levels}, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    main()
