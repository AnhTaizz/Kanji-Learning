"""Apply project additions after source normalization; fail rather than drop unknown fields."""
import copy
import json

RECORD_FIELDS={'topics','families','components','structure','mnemonicVi','relations','variants','similarCharacters','learningPath','meaningNotes','hanVietNotes','phoneticComponents','semanticComponents','classificationEvidence','sources'}

def apply_curated(bundle,curated):
    if curated.get('version')!=1:
        raise ValueError('Unsupported curation version')
    unknown=set(curated)-{'version','sources','classificationGroups','componentNodes','records','radicals'}
    if unknown:raise ValueError('Unsupported curation sections: '+str(unknown))
    bundle=copy.deepcopy(bundle)
    for key,value in curated.get('sources',{}).items():
        if key in bundle['sources'] and bundle['sources'][key]!=value:raise ValueError('Source id conflict: '+key)
        bundle['sources'][key]=value
    for field in ['classificationGroups','componentNodes','radicals']:
        if field in curated:
            if field=='componentNodes':
                existing={node['id'] for node in bundle[field]}
                if any(node['id'] in existing for node in curated[field]):raise ValueError('Curated/imported component id conflict')
                bundle[field].extend(copy.deepcopy(curated[field]))
            else:bundle[field]=copy.deepcopy(curated[field])
    by_char={r['character']:r for r in bundle['records']}
    for ch,patch in curated.get('records',{}).items():
        if ch not in by_char:raise ValueError('Curated character missing from imported sources: '+ch)
        unknown=set(patch)-RECORD_FIELDS
        if unknown:raise ValueError('Unsupported curated record fields: '+str(unknown))
        row=by_char[ch]
        for field,value in patch.items():
            if field=='sources':row[field].extend(copy.deepcopy(value))
            else:row[field]=copy.deepcopy(value)
    return bundle

def load_curated(root):
    return json.loads((root/'data/curated.json').read_text(encoding='utf-8'))
