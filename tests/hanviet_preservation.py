"""Allow exact evidence-backed overlays while protecting all canonical source fields."""
import json
from pathlib import Path
CURATION=json.loads((Path(__file__).resolve().parents[1]/'data/hanviet-curated.json').read_text(encoding='utf8'))
def project_node(new,old):
    if new.get('externalLabelEditorial'):
        m=json.loads((Path(__file__).resolve().parents[1]/'data/component-labels-curated.json').read_text(encoding='utf8'));meta=new['externalLabelEditorial'];row=next(r for r in m['records'] if r['nodeId']==new['id'])
        assert new['kind']=='component' and meta['input']==row and meta['sha256']==m['sha256'] and new['shortMeaningVi']==row['meaningVi'] and row['character']==new['character'] and meta['previousFields']=={'shortMeaningVi':None}
        new={**new,**meta['previousFields']};new.pop('externalLabelEditorial')
    if new.get('variantLabelEditorial'):
        m=json.loads((Path(__file__).resolve().parents[1]/'data/radical-variant-labels.json').read_text(encoding='utf8'));meta=new['variantLabelEditorial'];row=next(r for r in m['records'] if r['nodeId']==new['id'])
        assert meta['input']==row and meta['sha256']==m['sha256'] and new['meaningVi']==row['meaningVi'] and row['character']==new['character'] and new.get('number')
        assert new['sources']==meta['previousFields']['sources']+[{'sourceId':'radical-variant-labels','locator':meta['path'],'fields':['meaningVi']}]
        assert new['missingFields']==[f for f in ['hanViet','meaningVi','strokeCount'] if not new[f]]
        assert new['validationStatus']==('incomplete' if new['missingFields'] else 'source-backed-editorial-review-pending')
        new={**new,**meta['previousFields']};new.pop('variantLabelEditorial')
    if new.get('topicEditorial'):
        meta=new['topicEditorial'];root=Path(__file__).resolve().parents[1]
        manifest=json.loads((root/'data/enrichment-manifest.json').read_text(encoding='utf8'))
        batch=next(b for b in manifest['batches'] if b['id']==meta['batchId']);assert batch['kind']=='topics'
        import csv
        with (root/batch['path']).open(encoding='utf8') as stream:row=next(r for r in csv.DictReader(stream,delimiter='\t') if r['character']==new['character'])
        assert meta['topics']==row['topicIds'].split(';') and meta['reasonVi']==row['reasonVi']
        assert new['topics']==meta['previousFields']['topics']+meta['topics']
        assert new['sources']==meta['previousFields']['sources']+[{'sourceId':'phase10.4-editorial','locator':batch['path']+'#'+new['character'],'fields':['topics','classificationEvidence']}]
        prior=meta['previousFields'].get('classificationEvidence',{})
        assert new['classificationEvidence']=={**prior,'topics':prior.get('topics',[])+[{'groupId':g,'sourceIds':['phase10.4-editorial','kanjidic2'],'locator':batch['path']+'#'+new['character'],'reasonVi':row['reasonVi']} for g in meta['topics']]}
        new={**new,**meta['previousFields']};new.pop('topicEditorial')
        if 'classificationEvidence' not in meta['previousFields']:new.pop('classificationEvidence',None)
    if new.get('labelEditorial'):
        meta=new['labelEditorial'];root=Path(__file__).resolve().parents[1]
        manifest=json.loads((root/'data/enrichment-manifest.json').read_text(encoding='utf8'))
        batch=next(b for b in manifest['batches'] if b['id']==meta['batchId']);assert batch['kind']=='labels'
        import csv
        with (root/batch['path']).open(encoding='utf8') as stream:row=next(r for r in csv.DictReader(stream,delimiter='\t') if r['nodeId']==new['id'])
        field='meaningVi' if new.get('number') else 'shortMeaningVi'
        assert new[field]==row['meaningVi'];assert meta['input']['nodeId']==new['id'] and meta['input']['character']==new['character'] and meta['input']['sourceGlossesEn']
        if new.get('number'):
            assert new['missingFields']==[f for f in ['hanViet','meaningVi','strokeCount'] if not new[f]]
            assert new['validationStatus']==('incomplete' if new['missingFields'] else 'source-backed-editorial-review-pending')
        new={**new,**meta['previousFields']};new.pop('labelEditorial')
    patch=CURATION['records'].get(new.get('character'));result=new
    if new.get('hanVietSelection'):
        assert patch,new['id']
        prior=new['hanVietSelection'].get('previousValidation')
        prior_missing=new['hanVietSelection'].get('previousMissingFields')
        compatibility=json.loads((Path(__file__).resolve().parents[1]/'data/hanviet-practice-compatibility.json').read_text(encoding='utf8'))['records'].get(new.get('character')) if new.get('jlptLevel') else None
        assert new['hanVietSelection']==dict(previousPrimary=old.get('hanViet'),previousAlternatives=old.get('hanVietAlternatives',[]),**patch,sourceId='hanviet-editorial',**({'practiceCompatibility':compatibility} if compatibility else {}),**({'previousValidation':prior} if prior else {}),**({'previousMissingFields':prior_missing} if prior_missing is not None else {})),new['id']
        assert new['hanViet']==patch['primary'],new['id']
        aliases=list(dict.fromkeys(patch['sourceAlternatives']))
        assert new['hanVietAlternatives']==[v for v in aliases if v!=patch['primary']],new['id']
        result={**new,'hanViet':old.get('hanViet')};result.pop('hanVietSelection')
        if 'hanVietAlternatives' in old:result['hanVietAlternatives']=old['hanVietAlternatives']
        else:result.pop('hanVietAlternatives',None)
        if prior:
            expected={**prior,'hanViet':'source-context-selection-independent-pending' if patch['primary'] else 'contextual-hanviet-unverified'}
            if patch['primary']:
                expected['missingFields']=[f for f in prior['missingFields'] if f!='hanViet']
                if prior['status']=='incomplete' and not expected['missingFields']:expected['status']='source-backed-editorial-review-pending'
            if patch['primary'] is None:expected.update(status='incomplete',missingFields=list(dict.fromkeys(prior['missingFields']+['hanViet'])))
            assert new['validationStatus']==expected
            result['validationStatus']=prior
        if prior_missing is not None:
            assert new['missingFields']==[f for f in ['hanViet','meaningVi','strokeCount'] if not new[f]]
            result['missingFields']=prior_missing
    elif patch and new.get('kind') in ['fragment','variant'] and old.get('hanViet'):
        assert new['hanViet']==patch['primary'];result={**new,'hanViet':old['hanViet']}
    if result.get('semanticCorrection'):
        meta=result['semanticCorrection'];root=Path(__file__).resolve().parents[1]
        m=json.loads((root/'data/editorial-corrections.json').read_text(encoding='utf8'));row=next(r for r in m['kanji'] if r['id']==result['id'])
        assert meta['input']==row and meta['sha256']==m['sha256'] and m['independentHumanReview'] is False
        assert all(result[k]==v for k,v in row['after'].items()) and all(meta['previousFields'][k]==v for k,v in row['before'].items())
        assert result['meaningNotes']=={**meta['previousFields']['meaningNotes'],'commonVi':row['after']['meaningVi'],'extendedVi':[],'rareVi':[],'additionalCorrectionEvidence':row['evidence']}
        result={**result,**meta['previousFields']};result.pop('semanticCorrection')
    return result
def project_nodes(new,old):
    assert len(new)==len(old)
    assert all(n['id']==o['id'] for n,o in zip(new,old))
    return [project_node(n,o) for n,o in zip(new,old)]
