"""Validate the shipped bundle, provenance, coverage and future graph references."""
import json
import gzip
import hashlib
from pathlib import Path
import re
import unicodedata
import xml.etree.ElementTree as ET
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from source_snapshot import load_snapshot
from package_html import runtime_source
from classification_data import validate_classification,classification_coverage
from kanjivg_data import validate_graph

def validate(bundle):
    assert bundle['schemaVersion']==1
    rows=bundle['records']
    assert len({r['character'] for r in rows})==len(rows), 'Duplicate character'
    ids={r['id'] for r in rows}
    assert len(ids)==len(rows), 'Duplicate id'
    component_ids={r['id'] for r in bundle['componentNodes']}
    node_ids=ids|component_ids
    relation_types={'HAS_COMPONENT','HAS_RADICAL','RADICAL_VARIANT','PHONETIC_COMPONENT','SEMANTIC_COMPONENT','SIMILAR_SHAPE','SHARED_COMPONENT','SAME_TOPIC','USED_IN_WORD'}
    mandatory={'id','character','jlptLevel','hanViet','hanVietAlternatives','meaningVi','meaningEn','shortMeaningVi','onyomi','kunyomi','nanori','readingAvailability','strokeCount','frequency','radical','components','structure','topics','mnemonicVi','vocabulary','similarCharacters','variants','sources','validationStatus','relations','legacyReference'}
    for r in rows:
        assert mandatory <= r.keys(), r['id']
        assert len(r['character'])==1 and r['id']==f'kanji-{ord(r["character"]):X}'
        assert r['jlptLevel'] in ['N5','N4','N3','N2','N1']
        assert r['hanViet'] is None or isinstance(r['hanViet'],str) and r['hanViet'].strip()
        assert r['shortMeaningVi'] is None or isinstance(r['shortMeaningVi'],str) and r['shortMeaningVi'].strip()
        for field in ['hanVietAlternatives','meaningVi','meaningEn','onyomi','kunyomi','nanori']:
            assert isinstance(r[field],list) and all(isinstance(v,str) and v.strip() for v in r[field]), (r['character'],field)
        assert type(r['strokeCount']) is int and 1<=r['strokeCount']<=64
        assert type(r['radical']['number']) is int and 1<=r['radical']['number']<=214
        assert r['radical']['id']==f'radical-{r["radical"]["number"]}'
        assert len(r['radical']['character'])==1
        assert r['frequency'] is None or type(r['frequency']) is int and r['frequency']>0
        assert all(re.fullmatch(r'[ァ-ヺー・.\-]+',v) for v in r['onyomi']), (r['character'],'On',r['onyomi'])
        assert all(re.fullmatch(r'[ぁ-ゖー・.\-]+',v) for v in r['kunyomi']), (r['character'],'Kun',r['kunyomi'])
        for field in ['onyomi','kunyomi']:
            assert r['readingAvailability'][field]==('listed' if r[field] else 'not-listed-in-source')
        required={'hanViet':r['hanViet'],'meaningVi':r['meaningVi'],'shortMeaningVi':r['shortMeaningVi'],'strokeCount':r['strokeCount'],'radical':r['radical']}
        missing=[k for k,v in required.items() if not v]
        if not r['onyomi'] and not r['kunyomi']:missing.append('readings')
        assert sorted(missing)==sorted(r['validationStatus']['missingFields'])
        assert all(s['sourceId'] in bundle['sources'] and s['locator'] and s['fields'] for s in r['sources'])
        sourced_fields={f for s in r['sources'] for f in s['fields']}
        assert {'hanViet','onyomi','kunyomi','strokeCount','radical.number','vocabulary'}<=sourced_fields
        if r['meaningVi']:assert 'meaningVi' in sourced_fields and 'shortMeaningVi' in sourced_fields
        assert all(isinstance(w['text'],str) and w['sourceId'] in bundle['sources'] for w in r['vocabulary'])
        assert isinstance(r['topics'],list) and len(r['topics'])==len(set(r['topics']))
        for component in r['components']:
            assert component['nodeId'] in node_ids
            assert isinstance(component['occurrence'],int) and component['occurrence']>=0
            assert component['position'] and component['sourceId'] in bundle['sources']
        for relation in r['relations']:
            assert relation['type'] in relation_types and relation['sourceId'] in bundle['sources']
            assert relation['targetId'] in node_ids or relation['type'] in {'HAS_RADICAL','SAME_TOPIC','USED_IN_WORD'}
        assert not {'status','note','progress'} & r.keys(), 'Learner data mixed with knowledge'
        if r['jlptLevel']=='N5':assert not missing
    return rows

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf-8'))
    rows=validate(bundle)
    validate_classification(bundle)
    validate_graph(bundle)
    from learning_data import validate_learning,learning_coverage
    validate_learning(bundle)
    assert learning_coverage(bundle)==json.loads((ROOT/'data/learning-coverage.json').read_text(encoding='utf8'))
    assert classification_coverage(bundle)==json.loads((ROOT/'data/classification-coverage.json').read_text(encoding='utf-8')), 'Classification coverage stale'
    html=(ROOT/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf-8')
    embedded=re.search(r'<script type="application/json" id="kanjiDataset">(.*?)</script>',html,re.S).group(1)
    from bundle_codec import decode
    assert decode(json.loads(embedded))==bundle, 'HTML bundle is stale or runtime packing lost evidence'
    runtime=re.search(r"<script>\s*('use strict';.*?)</script>",html,re.S).group(1)
    assert runtime.strip()==runtime_source(ROOT).strip(), 'HTML runtime is stale'
    assert 'fetch(' not in runtime, 'Runtime must not fetch dictionary data'
    coverage=json.loads((ROOT/'data/coverage.json').read_text(encoding='utf-8'))
    for level,reported in coverage['after'].items():
        current=[r for r in rows if r['jlptLevel']==level]
        assert reported['total']==len(current)
        for field in ['hanViet','meaningVi','shortMeaningVi','radical','strokeCount','components','mnemonicVi','vocabulary']:
            assert reported[field]==sum(bool(r[field]) for r in current)
        assert reported['readings']==sum(bool(r['onyomi'] or r['kunyomi']) for r in current)
        assert reported['missingRequired']==sum(bool(r['validationStatus']['missingFields']) for r in current)
    assert coverage['missingRequired']=={r['character']:r['validationStatus']['missingFields'] for r in rows if r['validationStatus']['missingFields']}
    assert len(rows)==2383 and not coverage['duplicatesAcrossLevels']
    _,archived=load_snapshot(ROOT)
    if archived:
        xml=gzip.decompress(archived['kanjidic2.xml.gz'])
        assert hashlib.sha256(xml).hexdigest()==bundle['sources']['kanjidic2']['sha256Xml']
        dictionary={x.findtext('literal'):x for x in ET.fromstring(xml).findall('character')}
        for r in rows:
            source=dictionary[r['character']]
            for field,kind in [('onyomi','ja_on'),('kunyomi','ja_kun'),('hanViet','vietnam')]:
                values=list(dict.fromkeys(unicodedata.normalize('NFC',e.text) for e in source.findall('.//reading') if e.get('r_type')==kind))
                if field=='hanViet':
                    patch=r.get('hanVietSelection')
                    actual=set(([r[field]] if r[field] else [])+r['hanVietAlternatives'])
                    if patch:
                        curated=json.loads((ROOT/'data/hanviet-curated.json').read_text(encoding='utf8'))['records'][r['character']]
                        assert {k:v for k,v in patch.items() if k not in ['previousPrimary','previousAlternatives','practiceCompatibility','previousValidation','sourceId']}==curated
                        assert isinstance(patch['previousAlternatives'],list) and len(patch['previousAlternatives'])==len(set(patch['previousAlternatives']))
                        assert set(([patch['previousPrimary']] if patch['previousPrimary'] else [])+patch['previousAlternatives'])==set(values)
                        assert actual==set(curated['sourceAlternatives'])|({curated['primary']} if curated['primary'] else set())
                        assert any(e.get('sourceReadings')==values and e.get('version')==bundle['sources']['kanjidic2']['sha256Xml'] for e in curated['evidence'])
                        assert r[field]==curated['primary']
                        if r[field] and r[field] not in values:assert any(r[field] in e.get('checkedReadings',[]) and e.get('sourceId')=='han-nom-reference' for e in curated['evidence'])
                    else:assert actual==set(values)
                else:
                    originals={t['normalized']:t['original'] for t in r['readingTransformations'] if t['field']==field}
                    assert [originals.get(v,v) for v in r[field]]==values, (r['character'],field,'source mismatch')
            assert r['strokeCount']==int(source.findtext('misc/stroke_count'))
            assert r['radical']['number']==next(int(e.text) for e in source.findall('radical/rad_value') if e.get('rad_type')=='classical')
            old=r['legacyReference']['openJlpt']
            assert r['meaningEn']==old.get('meanings',[])
            assert [w['text'] for w in r['vocabulary']]==old.get('words',[])
        print('PASS: exact KANJIDIC2 source concordance for all readings/Han Viet/strokes/radical numbers; source meanings and vocabulary retained.')
    else:
        print('NOT RUN: exact upstream concordance (development source snapshot absent); shipped-bundle checks still run.')
    # Prove the validator rejects a dangling future component and a duplicated record.
    rows[0]['components'].append({'nodeId':'missing-node','occurrence':0,'position':'left','sourceId':'kanjidic2'})
    try:validate(bundle)
    except AssertionError:pass
    else:raise AssertionError('Dangling component accepted')
    rows[0]['components'].clear()
    rows.append(rows[0])
    try:validate(bundle)
    except AssertionError:pass
    else:raise AssertionError('Duplicate accepted')
    print('PASS: schema, duplicates, Vietnamese gaps, readings, strokes/radicals, references, provenance, coverage, embedded data/runtime, offline runtime; 2,383 unique records, 84 N5 complete fields.')

if __name__=='__main__':main()
