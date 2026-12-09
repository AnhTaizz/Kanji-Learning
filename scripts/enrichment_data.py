"""Phase 10.4 authored batches. Source inputs and curation are separate from progress."""
import copy,csv,hashlib,json
from pathlib import Path

def digest(raw):return hashlib.sha256(raw).hexdigest()
def source_input(bundle,kind,target,dictionary=None):
    if kind=='topics':
        r=next(r for r in bundle['records'] if r['character']==target)
        words=[]
        for e in bundle['lexicon']['entries']:
            forms=[{'spelling':c['spelling'],'reading':c['reading'],'senseIds':c['senseIds']} for c in e['combinations'] if target in c['spelling']]
            if not forms:continue
            sense_ids={sid for c in forms for sid in c['senseIds']}
            words.append({'entryId':e['id'],'forms':forms,'senses':[{k:s[k] for k in ['id','sourceGlosses','pos','usage','spellingRestrictions','readingRestrictions']} for s in e['senses'] if s['id'] in sense_ids]})
        return {'character':target,'id':r['id'],'meaningVi':r['meaningVi'],'sourceVersion':bundle['sources']['kanjidic2']['sha256Xml'],'sourceGlossesEn':r.get('meaningNotes',{}).get('sourceGlossesEn',r['meaningEn']),'vocabulary':words}
    if kind=='labels':
        n=next(n for n in bundle['radicals']+bundle['componentNodes'] if n['id']==target)
        if not n.get('number') and n.get('kind')!='component':raise ValueError('Context fragments cannot receive dictionary meanings')
        if dictionary is None or n.get('character') not in dictionary:raise ValueError('Missing exact dictionary literal for label: '+target)
        source=dictionary[n['character']]
        glosses=[m.text for m in source.findall('reading_meaning/rmgroup/meaning') if 'm_lang' not in m.attrib]
        if not glosses:raise ValueError('No Japanese dictionary meaning for label: '+target)
        return {'nodeId':n['id'],'character':n['character'],'kind':'radical' if n.get('number') else 'component','sourceVersion':bundle['sources']['kanjidic2']['sha256Xml'],'locator':'KANJIDIC2#'+n['character'],'sourceGlossesEn':glosses}
    if kind=='vocabulary':
        e,s=next((e,s) for e in bundle['lexicon']['entries'] for s in e['senses'] if s['id']==target)
        return {'entryId':e['id'],'sense':{k:v for k,v in s.items() if k not in ['meaningVi','reviewStatus','editorialSource','semanticCorrection']},'forms':[{k:c[k] for k in ['id','spelling','reading','senseIds']} for c in e['combinations'] if target in c['senseIds']],'sourceVersion':e['sourceVersion']}
    r=next(r for r in bundle['records'] if r['character']==target)
    glyph=next((g for g in bundle['graph']['glyphs'] if g['id']==r.get('glyphId')),None)
    return {'character':target,'id':r['id'],'meaningVi':r['meaningVi'],'hanViet':r['hanViet'],'components':r['components'],'glyph':{'id':glyph['id'],'occurrences':[{'element':o['element'],'partial':o['partial'],'variant':o['variant'],'position':o['position'],'id':o['id']} for o in glyph['occurrences']]} if glyph else None,'vocabulary':[{'entryId':e['id'],'forms':[{'spelling':c['spelling'],'reading':c['reading']} for c in e['combinations'] if target in c['spelling']],'senses':[{'id':s['id'],'sourceGlosses':s['sourceGlosses']} for s in e['senses']]} for e in bundle['lexicon']['entries'] if any(target in c['spelling'] for c in e['combinations'])]}

def load_batches(root,bundle,kind,dictionary=None,manifest_data=None,reviews_data=None):
    root=Path(root)
    path=root/'data/enrichment-manifest.json'
    if manifest_data is None and not path.exists():return []
    m=manifest_data if manifest_data is not None else json.loads(path.read_text(encoding='utf8'))
    if set(m)!={'version','baseline','reviewStatus','batches'} or m['version']!=1:raise ValueError('Unsupported enrichment manifest')
    result=[];seen=set()
    for batch in m['batches']:
        if set(batch)!={'id','kind','path','sha256','rows','inputSha256','reviewStatus','reviewPass'} or batch['kind'] not in ['vocabulary','mnemonics','labels','topics']:raise ValueError('Unsupported enrichment batch')
        if batch['kind']!=kind:continue
        if not batch['path'].startswith('data/enrichment-batches/') or '..' in batch['path']:raise ValueError('Invalid enrichment path')
        raw=(root/batch['path']).read_bytes().replace(b'\r\n',b'\n')
        if digest(raw)!=batch['sha256']:raise ValueError('Enrichment checksum mismatch: '+batch['id'])
        rows=list(csv.DictReader(raw.decode('utf8').splitlines(),delimiter='\t'))
        fields={'senseId','meaningVi'} if kind=='vocabulary' else {'nodeId','meaningVi'} if kind=='labels' else {'character','topicIds','reasonVi'} if kind=='topics' else {'character','componentStory','visualImage','hanvietVocab'}
        if len(rows)!=batch['rows'] or any(set(r)!=fields or any(not isinstance(v,str) or not v.strip() for v in r.values()) for r in rows):raise ValueError('Malformed enrichment rows')
        key='senseId' if kind=='vocabulary' else 'nodeId' if kind=='labels' else 'character'
        for r in rows:
            if r[key] in seen:raise ValueError('Duplicate enrichment target: '+r[key])
            seen.add(r[key])
        inputs=[source_input(bundle,kind,r[key],dictionary) for r in rows]
        if digest(json.dumps(inputs,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode())!=batch['inputSha256']:raise ValueError('Enrichment input drift: '+batch['id'])
        revision_path=root/'data/enrichment-source-reviews.json'
        if reviews_data is not None or revision_path.exists():
            revisions=reviews_data if reviews_data is not None else json.loads(revision_path.read_text(encoding='utf8'))
            if set(revisions)!={'version','independentHumanReview','baseline','reviews'} or revisions['version']!=1 or revisions['independentHumanReview'] is not False:raise ValueError('Invalid source revision ledger')
            matching=[r for r in revisions['reviews'] if r['batchId']==batch['id']]
            if len(matching)>1:raise ValueError('Duplicate source revision review')
            if matching:
                revision=matching[0];before=copy.deepcopy(inputs);positions={r[key]:i for i,r in enumerate(rows)};affected=set()
                if set(revision)!={'batchId','kind','previousInputSha256','inputSha256','affectedRows','reviewStatus','reviewedOn','independentHumanReview','reasonVi','references'}:raise ValueError('Unsupported source revision fields')
                if revision['kind']!=kind or revision['inputSha256']!=batch['inputSha256'] or revision['independentHumanReview'] is not False or not revision['affectedRows']:raise ValueError('Source revision binding mismatch')
                for change in revision['affectedRows']:
                    if set(change)!={'target','before','after','changedFields'} or set(change['before'])!=set(change['after']):raise ValueError('Unsupported/missing source revision fields')
                    target=change['target'];position=positions.get(target)
                    if position is None or target in affected or change['after']!=inputs[position]:raise ValueError('Invalid reviewed source revision target')
                    changed={k for k in change['before'] if change['before'][k]!=change['after'][k]}
                    if not changed or changed!=set(change['changedFields']) or not changed<={'meaningVi','hanViet'}:raise ValueError('Protected source field changed in revision')
                    before[position]=change['before'];affected.add(target)
                if digest(json.dumps(before,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode())!=revision['previousInputSha256']:raise ValueError('Previous source packet not recoverable')
        result.extend((r,batch) for r in rows)
    return result

def apply_vocabulary(root,bundle):
    root=Path(root)
    senses={s['id']:(e,s) for e in bundle['lexicon']['entries'] for s in e['senses']}
    for row,batch in load_batches(root,bundle,'vocabulary'):
        e,s=senses[row['senseId']]
        if s['meaningVi']:raise ValueError('Batch cannot overwrite existing Vietnamese: '+s['id'])
        s['meaningVi']=[row['meaningVi']];s['reviewStatus']='llm-editorial-review-human-review-pending';s['editorialSource']=batch['path']+'#'+s['id']
    if (root/'data/enrichment-manifest.json').exists():
        bundle['sources']['phase10.4-editorial']={'url':'data/enrichment-manifest.json','version':digest((root/'data/enrichment-manifest.json').read_bytes().replace(b'\r\n',b'\n')),'license':'CC-BY-SA-4.0','attribution':'Kanji-Learning LLM-authored Vietnamese sense paraphrases and learning associations; separate LLM review, no independent human linguistic accreditation'}

def apply_mnemonics(root,bundle,curated,manifest_data=None,reviews_data=None):
    for row,batch in load_batches(root,bundle,'mnemonics',manifest_data=manifest_data,reviews_data=reviews_data):
        node_id=next(r['id'] for r in bundle['records'] if r['character']==row['character'])
        if node_id in curated['records']:raise ValueError('Batch cannot overwrite existing mnemonic: '+node_id)
        curated['records'][node_id]={'character':row['character'],'reviewStatus':batch['reviewStatus'],'historicalEtymology':False,'variants':[{'id':node_id+':mnemonic:'+kind,'kind':kind,'labelVi':label,'textVi':row[field]} for field,kind,label in [('componentStory','component-story','Theo nét và thành phần'),('visualImage','visual-image','Liên tưởng hình ảnh'),('hanvietVocab','hanviet-vocab','Hán Việt và từ quen')]]}
    for node_id,record in curated['records'].items():
        for v in record['variants']:v.setdefault('id',node_id+':mnemonic:'+v['kind'])
    return curated

def apply_labels(root,bundle,kd):
    dictionary={e.findtext('literal'):e for e in kd.findall('character')}
    nodes={n['id']:n for n in bundle['radicals']+bundle['componentNodes']}
    for row,batch in load_batches(root,bundle,'labels',dictionary):
        n=nodes[row['nodeId']];field='meaningVi' if n.get('number') else 'shortMeaningVi'
        if n.get(field):raise ValueError('Label batch cannot overwrite existing curation: '+n['id'])
        previous={key:copy.deepcopy(n[key]) for key in [field,'missingFields','validationStatus'] if key in n}
        n[field]=row['meaningVi']
        n['labelEditorial']={'sourceId':'phase10.4-editorial','batchId':batch['id'],'path':batch['path']+'#'+n['id'],'input':source_input(bundle,'labels',n['id'],dictionary),'previousFields':previous,'reviewStatus':batch['reviewStatus']}
        if n.get('number'):
            n['missingFields']=[f for f in ['hanViet','meaningVi','strokeCount'] if not n[f]]
            n['validationStatus']='incomplete' if n['missingFields'] else 'source-backed-editorial-review-pending'
    # Explicitly reviewed old/new Japanese forms. Never relax the exact-literal
    # rule for ordinary batches or infer a glyph/occurrence equivalence.
    path=Path(root)/'data/radical-variant-labels.json'
    if path.exists():
        m=json.loads(path.read_text(encoding='utf8'))
        if set(m)!={'version','reviewStatus','sha256','records'} or m['version']!=1 or m['reviewStatus']!='llm-source-review-human-review-pending':raise ValueError('Invalid radical variant labels')
        if digest(json.dumps(m['records'],ensure_ascii=False,sort_keys=True,separators=(',',':')).encode())!=m['sha256']:raise ValueError('Radical variant label checksum mismatch')
        seen=set()
        for row in m['records']:
            if set(row)!={'nodeId','character','dictionaryLiteral','sourceVersion','sourceGlossesEn','meaningVi','identityReference','meaningReference','version','transformation','rights'}:raise ValueError('Unsupported variant-label fields')
            n=nodes.get(row['nodeId']);literal=row['dictionaryLiteral'];source=dictionary.get(literal)
            if not n or not n.get('number') or n['character']!=row['character'] or n['meaningVi'] or n['character'] in dictionary or source is None or n['id'] in seen:raise ValueError('Invalid radical variant target')
            if row['sourceVersion']!=bundle['sources']['kanjidic2']['sha256Xml'] or row['sourceGlossesEn']!=[v.text for v in source.findall('reading_meaning/rmgroup/meaning') if 'm_lang' not in v.attrib]:raise ValueError('Variant dictionary source drift')
            if not all(isinstance(row[k],str) and row[k].strip() for k in ['meaningVi','version','transformation','rights']) or not all(row[k].startswith('https://') for k in ['identityReference','meaningReference']):raise ValueError('Missing variant-label evidence')
            seen.add(n['id']);previous={k:copy.deepcopy(n[k]) for k in ['meaningVi','missingFields','validationStatus','sources']}
            n['meaningVi']=row['meaningVi'];n['missingFields']=[f for f in ['hanViet','meaningVi','strokeCount'] if not n[f]]
            n['validationStatus']='incomplete' if n['missingFields'] else 'source-backed-editorial-review-pending'
            locator='data/radical-variant-labels.json#'+n['id']
            n['sources'].append({'sourceId':'radical-variant-labels','locator':locator,'fields':['meaningVi']})
            n['variantLabelEditorial']={'sourceId':'radical-variant-labels','path':locator,'input':copy.deepcopy(row),'previousFields':previous,'reviewStatus':m['reviewStatus'],'sha256':m['sha256']}
        bundle['sources']['radical-variant-labels']={'url':'data/radical-variant-labels.json','version':m['sha256'],'license':'Project paraphrases CC-BY-SA-4.0; external definitions not redistributed','attribution':'Japanese old/new form identity: Kanjipedia / National Diet Library Reference Cooperative Database; linked facts only, independent human review pending'}

def apply_topics(root,bundle):
    nodes={r['character']:r for r in bundle['records']};groups={g['id'] for g in bundle['classificationGroups'] if g['dimension']=='topic'}
    for row,batch in load_batches(root,bundle,'topics'):
        n=nodes[row['character']];topics=row['topicIds'].split(';')
        if len(topics)!=len(set(topics)) or not set(topics)<=groups or any(t in n['topics'] for t in topics):raise ValueError('Unknown or duplicated editorial topic: '+n['id'])
        previous={key:copy.deepcopy(n[key]) for key in ['topics','classificationEvidence','sources'] if key in n}
        n['topics'].extend(topics);evidence=n.setdefault('classificationEvidence',{}).setdefault('topics',[])
        for topic in topics:evidence.append({'groupId':topic,'sourceIds':['phase10.4-editorial','kanjidic2'],'locator':batch['path']+'#'+n['character'],'reasonVi':row['reasonVi']})
        n['sources'].append({'sourceId':'phase10.4-editorial','locator':batch['path']+'#'+n['character'],'fields':['topics','classificationEvidence']})
        n['topicEditorial']={'batchId':batch['id'],'reasonVi':row['reasonVi'],'topics':topics,'previousFields':previous,'reviewStatus':batch['reviewStatus']}

def write_coverage(root,bundle,curated):
    senses=[s for e in bundle['lexicon']['entries'] for s in e['senses']]
    report={'version':1,'baseline':'0f56f68c55d1cc6c083788c0b931e3c91f71db26',
        'vocabulary':{'senses':len(senses),'withVietnamese':sum(bool(s['meaningVi']) for s in senses),'missingVietnamese':[s['id'] for s in senses if not s['meaningVi']],
            'newAuthored':sum(s.get('reviewStatus')=='llm-editorial-review-human-review-pending' for s in senses)},
        'mnemonics':{'targetKanji':len(bundle['records']),'coveredKanji':len(curated['records']),'variants':sum(len(r['variants']) for r in curated['records'].values()),
            'missingKanji':[r['id'] for r in bundle['records'] if r['id'] not in curated['records']]},
        'topics':{level:{'total':sum(r['jlptLevel']==level for r in bundle['records']),'withTopic':sum(r['jlptLevel']==level and bool(r['topics']) for r in bundle['records'])} for level in ['N5','N4','N3','N2','N1']},
        'labels':{'radicalsWithVietnamese':sum(bool(n['meaningVi']) for n in bundle['radicals']),'radicals':len(bundle['radicals']),'namedComponents':sum(n.get('kind')=='component' for n in bundle['componentNodes']),'namedComponentsWithVietnamese':sum(n.get('kind')=='component' and bool(n.get('shortMeaningVi')) for n in bundle['componentNodes'])},
        'independentHumanLinguisticReview':False,'status':'IN PROGRESS'}
    if not report['vocabulary']['missingVietnamese'] and not report['mnemonics']['missingKanji'] and report['mnemonics']['variants']==3*len(bundle['records']) and all(v['total']==v['withTopic'] for v in report['topics'].values()):
        report['status']='AUTHORING COMPLETE; SOURCE GAPS DOCUMENTED; HUMAN REVIEW PENDING'
    (Path(root)/'data/enrichment-coverage.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
