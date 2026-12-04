"""Apply controlled Vietnamese batches after upstream and legacy curation, never learner data."""
import copy,csv,hashlib,json
from pathlib import Path
from knowledge_audit import coverage
from lexical_data import import_lexicon

FIELDS={'character','shortMeaningVi','commonVi','extendedVi','rareVi'}
def apply_knowledge(root,bundle,kd):
    completion=root/'data/completion-manifest.json'
    if completion.exists():
        cm=json.loads(completion.read_text(encoding='utf8'))
        if set(cm)!={'version','baseline','reviewStatus','sources','inputs','counts','issues'} or cm['version']!=1 or cm['reviewStatus']!='editorial-self-review-independent-pending':raise ValueError('Unsupported completion manifest')
        if set(cm['inputs'])!={'data/vocabulary-curated.tsv','data/reading-curated.json','data/sentences-curated.json','data/knowledge-completion-review.json'}:raise ValueError('Unsupported completion input')
        for name,expected in cm['inputs'].items():
            if hashlib.sha256((root/name).read_bytes().replace(b'\r\n',b'\n')).hexdigest()!=expected:raise ValueError('Completion curation checksum mismatch: '+name)
    manifest=json.loads((root/'data/knowledge-manifest.json').read_text(encoding='utf8'))
    if set(manifest)!={'version','baseline','n5Preservation','batches'} or manifest['version']!=1:raise ValueError('Unsupported knowledge manifest')
    records={r['character']:r for r in bundle['records']};dictionary={e.findtext('literal'):e for e in kd.findall('character')};seen=set();reports=[]
    bundle['sources']['phase7-editorial']={'url':'data/knowledge-manifest.json','version':'phase7-v1','license':'CC-BY-SA-4.0','attribution':'Kanji-Learning project Vietnamese paraphrases of KANJIDIC2 Japanese knowledge; editorial self-review; independent linguistic review pending'}
    for batch in manifest['batches']:
        if set(batch)!={'id','phase','level','path','sha256','count','reason','reviewStatus'} or batch['reviewStatus']!='editorial-self-review-independent-pending' or not batch['reason']:raise ValueError('Unsupported/unreviewed batch manifest')
        path=(root/batch['path']).resolve()
        if path.parent!=(root/'data/knowledge-batches').resolve():raise ValueError('Batch path outside editorial input directory')
        raw=path.read_bytes().replace(b'\r\n',b'\n')
        if hashlib.sha256(raw).hexdigest()!=batch['sha256']:raise ValueError('Editorial batch checksum changed without manifest review: '+batch['id'])
        rows=list(csv.DictReader(raw.decode('utf8').splitlines(),delimiter='\t'))
        if len(rows)!=batch['count']:raise ValueError('Editorial batch count mismatch')
        changed=[]
        for patch in rows:
            if set(patch)!=FIELDS or not patch['shortMeaningVi'] or not patch['commonVi']:raise ValueError('Unsupported or incomplete editorial fields')
            ch=patch['character']
            if ch in seen or ch not in records or records[ch]['jlptLevel']!=batch['level']:raise ValueError('Duplicate/missing/wrong-level batch character: '+ch)
            seen.add(ch);row=records[ch];source=dictionary[ch];glosses=[e.text for e in source.findall('reading_meaning/rmgroup/meaning') if 'm_lang' not in e.attrib]
            if not glosses:raise ValueError('Missing Japanese dictionary gloss source: '+ch)
            previous={'shortMeaningVi':row['shortMeaningVi'],'meaningVi':copy.deepcopy(row['meaningVi']),'meaningNotes':copy.deepcopy(row.get('meaningNotes')),'validationStatus':copy.deepcopy(row['validationStatus'])}
            layers={field:[v.strip() for v in patch[field].split(';') if v.strip()] for field in ['commonVi','extendedVi','rareVi']}
            row['shortMeaningVi']=patch['shortMeaningVi'];row['meaningVi']=sum(layers.values(),[])
            row['meaningNotes']={**layers,'previousTranslation':previous,'sourceId':'kanjidic2','sourceVersion':bundle['sources']['kanjidic2']['sha256Xml'],'sourceGlossesEn':glosses,'evidenceLocator':'KANJIDIC2#'+ch,'batchId':batch['id'],'reviewType':'editorial-self-review','reviewStatus':batch['reviewStatus'],'independentReview':False,'scopeVi':'Diễn giải nghĩa học trước do dự án chọn; không khẳng định đã bao phủ mọi nghĩa hoặc xếp hạng tần suất nghĩa.'}
            row['validationStatus']={**row['validationStatus'],'status':'source-backed-editorial-review-pending','meaningVi':'project-translation-review-pending','missingFields':[f for f in row['validationStatus']['missingFields'] if f not in ['meaningVi','shortMeaningVi']]}
            row['sources'].append({'sourceId':'phase7-editorial','locator':batch['path']+'#'+ch,'fields':['shortMeaningVi','meaningVi','meaningNotes','validationStatus.meaningVi']});changed.append(ch)
        reports.append({**batch,'characters':changed,'missingInLevel':[r['character'] for r in records.values() if r['jlptLevel']==batch['level'] and not r['meaningVi']]})
    review_path=root/'data/knowledge-completion-review.json'
    if review_path.exists():
        review=json.loads(review_path.read_text(encoding='utf8'))
        if set(review)!={'version','reviewStatus','references','issues'} or review['version']!=1 or review['reviewStatus']!='editorial-self-review-independent-pending':raise ValueError('Unsupported completion review')
        for ref in review['references']:
            if set(ref)!={'character','url','title','version','transformation','rights'} or ref['character'] not in records or not ref['url'].startswith('https://www.kanjipedia.jp/') or not all(ref.values()):raise ValueError('Invalid supplementary reference')
            records[ref['character']]['meaningNotes'].setdefault('additionalEvidence',[]).append(copy.deepcopy(ref))
        for issue in review['issues']:
            if set(issue)!={'characters','status','noteVi'} or any(ch not in records for ch in issue['characters']):raise ValueError('Invalid completion issue')
        bundle['sources']['knowledge-completion-review']={'version':hashlib.sha256(review_path.read_bytes().replace(b'\r\n',b'\n')).hexdigest(),'url':'data/knowledge-completion-review.json','license':'Project notes CC-BY-SA-4.0; linked reference text not redistributed','attribution':'Kanji-Learning editorial checks; supplementary bibliographic references to Kanji Pedia (Japan Kanji Aptitude Testing Foundation); independent review pending'}
    import_lexicon(root,bundle)
    from editorial_corrections import apply as apply_semantic_corrections
    apply_semantic_corrections(root,bundle)
    from hanviet_data import apply_hanviet
    from enrichment_data import apply_labels,apply_topics
    apply_hanviet(root,bundle)
    apply_labels(root,bundle,kd)
    from component_labels_data import apply_component_labels
    apply_component_labels(root,bundle)
    apply_topics(root,bundle)
    report=coverage(bundle);report['batches']=reports;report['n5Preservation']=manifest['n5Preservation']
    (root/'data/knowledge-coverage.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    queue={'version':1,'reviewStatus':'independent-linguistic-review-pending','kanji':[{'id':r['id'],'character':r['character'],'batchId':r.get('meaningNotes',{}).get('batchId'),'shortMeaningVi':r['shortMeaningVi'],'sourceGlosses':r.get('meaningNotes',{}).get('sourceGlossesEn',r['meaningEn']),'sourceLocator':r['character']} for r in bundle['records'] if r['meaningVi']],'vocabulary':[{'entryId':e['id'],'senseId':s['id'],'meaningVi':s['meaningVi'],'sourceGlosses':s['sourceGlosses']} for e in bundle['lexicon']['entries'] for s in e['senses'] if s['meaningVi']],'sentences':copy.deepcopy(bundle['lexicon']['sentences'])}
    (root/'data/linguistic-review-queue.json').write_text(json.dumps(queue,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    return bundle
