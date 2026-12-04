"""Contextual Hán Việt selection, preserving original source inventories and identities."""
import copy,json,hashlib

def apply_hanviet(root,bundle):
    path=root/'data/hanviet-curated.json'
    if not path.exists():return
    data=json.loads(path.read_text(encoding='utf8'))
    compatibility=json.loads((root/'data/hanviet-practice-compatibility.json').read_text(encoding='utf8'))
    if set(compatibility)!={'version','baseline','records'} or compatibility['version']!=1 or compatibility['baseline']!='6a69bfea2903cf12892cd15a19f8990355db8ae1':raise ValueError('Unsupported prior practice checkpoint')
    for ch,entry in compatibility['records'].items():
        if ch not in data['records'] or set(entry)!={'primary','alternatives','version'} or len(entry['version'])!=16 or any(c not in '0123456789abcdef' for c in entry['version']):raise ValueError('Invalid prior practice evidence: '+ch)
    if set(data)!={'version','reviewStatus','sources','records','words'} or data['version']!=1:raise ValueError('Unsupported Han Viet curation')
    nodes=bundle['records']+bundle['componentNodes']+bundle['radicals'];by_char={r['character']:r for r in bundle['componentNodes'] if r.get('kind')=='component'}
    by_char.update({r['character']:r for r in bundle['records']})
    bundle['sources'].update(copy.deepcopy(data['sources']))
    for ch,patch in data['records'].items():
        if set(patch)!={'primary','noteVi','evidence','sourceAlternatives','reviewStatus'} or (patch['primary'] is not None and (not isinstance(patch['primary'],str) or not patch['primary'].strip())) or not patch['evidence']:raise ValueError('Incomplete Han Viet selection: '+ch)
        if patch['primary'] is None and patch['sourceAlternatives']:raise ValueError('Unverified contextual readings must remain references: '+ch)
        matched=[n for n in nodes if n.get('character')==ch and (n.get('jlptLevel') or n.get('kind')=='component' or n.get('number'))]
        if not matched:raise ValueError('Missing Han Viet character: '+ch)
        for n in matched:
            old=n.get('hanViet');previous_aliases=copy.deepcopy(n.get('hanVietAlternatives',[]));aliases=list(dict.fromkeys(patch['sourceAlternatives']))
            n['hanViet']=patch['primary'];n['hanVietAlternatives']=[v for v in aliases if v!=patch['primary']]
            n['hanVietSelection']={'previousPrimary':old,'previousAlternatives':previous_aliases,**copy.deepcopy(patch),'sourceId':'hanviet-editorial'}
            if n.get('jlptLevel') and ch in compatibility['records']:n['hanVietSelection']['practiceCompatibility']=copy.deepcopy(compatibility['records'][ch])
            if n.get('jlptLevel'):
                prior=copy.deepcopy(n['validationStatus']);n['hanVietSelection']['previousValidation']=prior
                n['validationStatus']={**prior,'hanViet':'source-context-selection-independent-pending' if patch['primary'] else 'contextual-hanviet-unverified'}
                if patch['primary']:
                    n['validationStatus']['missingFields']=[f for f in prior['missingFields'] if f!='hanViet']
                    if prior['status']=='incomplete' and not n['validationStatus']['missingFields']:n['validationStatus']['status']='source-backed-editorial-review-pending'
                if patch['primary'] is None:
                    n['validationStatus']['status']='incomplete'
                    n['validationStatus']['missingFields']=list(dict.fromkeys(prior['missingFields']+['hanViet']))
            elif n.get('number'):
                n['hanVietSelection']['previousMissingFields']=copy.deepcopy(n['missingFields'])
                n['missingFields']=[f for f in ['hanViet','meaningVi','strokeCount'] if not n[f]]
    # Context fragments retain their physical label only. Never add a semantic definition.
    for n in bundle['componentNodes']:
        if n.get('kind') in ['variant','fragment']:
            original=by_char.get(n.get('character'))
            if original and n.get('hanViet'):n['hanViet']=original['hanViet']
    forms={c['id']:(e,c) for e in bundle['lexicon']['entries'] for c in e['combinations']}
    for w in data['words']:
        if set(w)!={'formId','readings','actualVietnamese','noteVi','evidence'} or w['formId'] not in forms:raise ValueError('Invalid contextual Han Viet word')
        e,c=forms[w['formId']]
        for a in w['readings']:
            if set(a)!={'characterIndex','hanViet'} or not 0<=a['characterIndex']<len(c['spelling']):raise ValueError('Invalid contextual reading index')
            n=by_char.get(c['spelling'][a['characterIndex']])
            if not n or a['hanViet'] not in [n['hanViet']]+n['hanVietAlternatives']:raise ValueError('Context reading not in source inventory')
        c['hanVietContext']=copy.deepcopy(w)
    report=[]
    for n in nodes:
        report.append({'id':n['id'],'character':n.get('character'),'kind':'kanji' if n.get('jlptLevel') else 'radical' if n.get('number') else n.get('kind'),'primary':n.get('hanViet'),'alternatives':n.get('hanVietAlternatives',[]),'status':'missing-contextual-hanviet-no-guess' if not n.get('hanViet') else 'editorial-context-selection-pending-human-review' if 'hanVietSelection' in n else 'source-inventory-checked-not-independently-reviewed','semanticLabel':False if n.get('kind') in ['fragment','variant'] else None})
    (root/'data/hanviet-audit.json').write_text(json.dumps({'version':1,'kanji':len(bundle['records']),'radicals':len(bundle['radicals']),'components':len(bundle['componentNodes']),'rows':report,'independentHumanReview':False},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
