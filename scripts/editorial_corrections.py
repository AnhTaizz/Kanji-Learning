"""Checked semantic corrections retain the complete previous editorial values."""
import copy,hashlib,json

def digest(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()

def load(root):
    path=root/'data/editorial-corrections.json'
    if not path.exists():return None
    m=json.loads(path.read_text(encoding='utf8'))
    if set(m)!={'version','reviewStatus','independentHumanReview','sha256','kanji','senses'} or m['version']!=1 or m['independentHumanReview'] is not False or m['reviewStatus']!='llm-source-review-human-review-pending' or digest({'kanji':m['kanji'],'senses':m['senses']})!=m['sha256']:raise ValueError('Invalid semantic correction ledger')
    return m

def apply(root,bundle):
    m=load(root)
    if m is None:return
    nodes={r['id']:r for r in bundle['records']};senses={s['id']:s for e in bundle['lexicon']['entries'] for s in e['senses']};seen=set()
    for kind,rows,targets in [('kanji',m['kanji'],nodes),('senses',m['senses'],senses)]:
        for row in rows:
            if set(row)!={'id','before','after','reasonVi','evidence'} or row['id'] in seen or row['id'] not in targets or not row['reasonVi'] or not row['evidence']:raise ValueError('Invalid correction target/evidence')
            fields={'meaningVi','shortMeaningVi'} if kind=='kanji' else {'meaningVi'}
            if set(row['before'])!=fields or set(row['after'])!=fields:raise ValueError('Unsupported semantic correction fields')
            n=targets[row['id']]
            if {k:n[k] for k in fields}!=row['before']:raise ValueError('Semantic correction input drift: '+row['id'])
            if not isinstance(row['after']['meaningVi'],list) or not row['after']['meaningVi'] or any(not isinstance(s,str) or not s.strip() for s in row['after']['meaningVi']):raise ValueError('Invalid corrected meaning')
            if kind=='kanji' and (not isinstance(row['after']['shortMeaningVi'],str) or not row['after']['shortMeaningVi'].strip()):raise ValueError('Missing/non-string corrected summary')
            for ref in row['evidence']:
                if set(ref)!={'url','title','locator','version','rights','checkedFactVi'} or not ref['url'].startswith('https://') or not all(isinstance(v,str) and v.strip() for v in ref.values()):raise ValueError('Invalid correction reference')
            previous_keys=('meaningVi','shortMeaningVi','meaningNotes') if kind=='kanji' else ('meaningVi',)
            previous={k:copy.deepcopy(n[k]) for k in previous_keys}
            n.update(copy.deepcopy(row['after']))
            if kind=='kanji':
                # The previous interpretation and pinned gloss remain visible in
                # metadata; a source correction never rewrites KANJIDIC evidence.
                n['meaningNotes']={**n['meaningNotes'],'commonVi':copy.deepcopy(row['after']['meaningVi']),'extendedVi':[],'rareVi':[],'additionalCorrectionEvidence':copy.deepcopy(row['evidence'])}
            n['semanticCorrection']={'path':'data/editorial-corrections.json#'+row['id'],'input':copy.deepcopy(row),'previousFields':previous,'reviewStatus':m['reviewStatus'],'sha256':m['sha256']};seen.add(row['id'])
    bundle['sources']['semantic-corrections']={'url':'data/editorial-corrections.json','version':m['sha256'],'license':'Project Vietnamese paraphrases CC-BY-SA-4.0; linked dictionary text not redistributed','attribution':'Japanese primary dictionary and botanical source checks; previous project interpretations and canonical source glosses retained; independent human linguistic review pending.'}
