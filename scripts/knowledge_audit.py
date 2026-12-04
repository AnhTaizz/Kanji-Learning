"""Measure knowledge coverage, not linguistic correctness or independent review."""
import json
from pathlib import Path

LEVELS=['N5','N4','N3','N2','N1']
def coverage(bundle):
    lex=bundle.get('lexicon',{});entries=lex.get('entries',[]);sentences=lex.get('sentences',[])
    combos=[(e,c) for e in entries for c in e['combinations']]
    notes=bundle.get('learning',{}).get('nodeNotes',{})
    bridge=bundle.get('learning',{}).get('bridge',[])
    examples={a['kanjiId']+'|'+a['dictionaryReading'] for _,c in combos for a in c.get('assignments',[])}
    result={'levels':{},'missing':{},'lexicalEntries':len(entries),'combinations':len(combos),'sentences':len(sentences),'independentLinguisticReviews':0}
    for level in LEVELS:
        rows=[r for r in bundle['records'] if r['jlptLevel']==level];counts={'total':len(rows),'listedReadings':sum(len(r['onyomi'])+len(r['kunyomi']) for r in rows),'readingsWithExamples':sum(r['id']+'|'+reading in examples for r in rows for reading in r['onyomi']+r['kunyomi'])};missing={}
        for r in rows:
            related=[(e,c) for e,c in combos if r['character'] in c['spelling']]
            bridge_rows=[w for w in bridge if r['id'] in w['nodeIds']]
            flags={'hanViet':bool(r['hanViet']),'canonicalMeaningVi':bool(r['meaningVi']),'nodeNoteVi':r['id'] in notes,'commonVi':bool(r.get('meaningNotes',{}).get('commonVi')),'extendedVi':bool(r.get('meaningNotes',{}).get('extendedVi')),'rareVi':bool(r.get('meaningNotes',{}).get('rareVi')),'on':bool(r['onyomi']),'kun':bool(r['kunyomi']),'topics':bool(r['topics']),'mnemonic':bool(r['mnemonicVi']),'legacyWordSpelling':any(r['character'] in w['text'] for w in r['vocabulary']),'verifiedVocabularyKana':bool(related),'vocabularyVi':any(any(s.get('meaningVi') and s['id'] in c['senseIds'] for s in e['senses']) for e,c in related),'vocabularySenseEvidence':any(c['senseIds'] for _,c in related),'readingExample':any(r['id']+'|'+reading in examples for reading in r['onyomi']+r['kunyomi']),'sentences':any(r['id'] in s['kanjiIds'] for s in sentences)}
            for key,has in flags.items():
                counts[key]=counts.get(key,0)+int(has)
                missing.setdefault(key,[])
                if not has:missing.setdefault(key,[]).append(r['character'])
            counts['bridgeVerifiedKana']=counts.get('bridgeVerifiedKana',0)+int(bool(bridge_rows))
        result['levels'][level]=counts;result['missing'][level]=missing
    result['unresolvedAlignment']=[c['id'] for _,c in combos if c['alignmentStatus']=='unresolved']
    result['alignmentFormsByStatus']={status:sum(c['alignmentStatus']==status for _,c in combos) for status in sorted({c['alignmentStatus'] for _,c in combos})}
    result['sentenceCoverageMethod']='sentences counts canonical character presence in editorial text; sentencesWithLexicalTarget requires the character inside an exact linked target span. Neither is independent linguistic review.'
    for level in LEVELS:
        rows=[r for r in bundle['records'] if r['jlptLevel']==level]
        linked={r['character']:any(any(r['character'] in t['surface'] for t in s['targets']) for s in sentences) for r in rows}
        result['levels'][level]['sentencesWithLexicalTarget']=sum(linked.values())
        result['missing'][level]['sentencesWithLexicalTarget']=[ch for ch,has in linked.items() if not has]
    return result

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--input',default='data/kanji.json');p.add_argument('--output',required=True);a=p.parse_args()
    report=coverage(json.loads(Path(a.input).read_text(encoding='utf8')));target=Path(a.output);target.parent.mkdir(parents=True,exist_ok=True);target.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report['levels'],ensure_ascii=False))
