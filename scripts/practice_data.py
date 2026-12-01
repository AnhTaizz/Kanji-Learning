"""Validate explicit practice choices without mutating canonical knowledge."""
import json
from pathlib import Path

def load_practice(root,bundle):
    data=json.loads((root/'data/practice-curated.json').read_text(encoding='utf8'))
    if set(data)!={'version','meaningChoices','kanaChoices','reviewStatus'} or data['version']!=1:raise ValueError('Unsupported practice curation schema/field')
    records={r['character']:r for r in bundle['records']};seen=set()
    for item in data['meaningChoices']:
        if set(item)!={'target','distractors','rationaleVi','sourceId','locator','reviewStatus'}:raise ValueError('Unsupported meaning choice field')
        chars=[item['target']]+item['distractors']
        if len(chars)!=4 or len(set(chars))!=4 or item['target'] in seen:raise ValueError('Duplicate/incomplete meaning choices')
        seen.add(item['target'])
        for ch in chars:
            if ch not in records or not records[ch]['meaningVi']:raise ValueError('Meaning choices need canonical Vietnamese meanings')
        if item['sourceId']!='kanjidic2' or item['locator']!=item['target'] or not item['rationaleVi'] or not item['reviewStatus']:raise ValueError('Missing practice evidence/review')
        answers=[(records[ch].get('meaningNotes') or {}).get('commonVi') or records[ch]['meaningVi'] for ch in chars]
        if len({a[0].casefold() for a in answers})!=4:raise ValueError('Identical meaning distractors')
    seen=set();forms=[f for e in bundle['lexicon']['entries'] for f in e['combinations']]
    available={f['reading'] for f in forms}
    for item in data['kanaChoices']:
        if set(item)!={'spelling','acceptedReadings','distractors','sourceId','sourceVersion','locator','rationaleVi','reviewStatus'}:raise ValueError('Unsupported kana choice field')
        if item['spelling'] in seen:raise ValueError('Duplicate kana choice target')
        seen.add(item['spelling']);answers={f['reading'] for f in forms if f['spelling']==item['spelling']}
        if not answers or set(item['acceptedReadings'])!=answers or len(item['acceptedReadings'])!=len(answers):raise ValueError('Practice reading inventory differs from selected source forms')
        distractors=item['distractors']
        if len(distractors)!=3 or len(set(distractors))!=3 or answers.intersection(distractors) or not set(distractors)<=available:raise ValueError('Invalid kana distractors')
        if item['sourceVersion']!=bundle['lexicon']['sourceVersion'] or item['sourceId']!='jmdict-lexical' or not all(item[k] for k in ['locator','rationaleVi','reviewStatus']):raise ValueError('Missing kana choice provenance')
    return data
