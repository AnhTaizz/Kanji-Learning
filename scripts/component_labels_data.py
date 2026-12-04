"""Exact, manually reviewed labels; never transfer readings, strokes or graph identities."""
import copy,hashlib,json
def digest(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def apply_component_labels(root,bundle):
    path=root/'data/component-labels-curated.json'
    if not path.exists():return
    m=json.loads(path.read_text(encoding='utf8'))
    if set(m)!={'version','reviewStatus','sha256','records','unresolved'} or m['version']!=1 or m['reviewStatus']!='llm-source-review-human-review-pending' or digest(m['records'])!=m['sha256']:raise ValueError('Invalid component label review/checksum')
    nodes={n['id']:n for n in bundle['componentNodes']};radicals={r['number']:r for r in bundle['radicals']};seen=set()
    for row in m['records']:
        if set(row)!={'nodeId','character','meaningVi','meaningRole','evidence','identity','scopeVi'}:raise ValueError('Unsupported component label fields')
        n=nodes.get(row['nodeId'])
        if not n or n.get('kind')!='component' or n['character']!=row['character'] or n.get('shortMeaningVi') or n['id'] in seen:raise ValueError('Invalid/nonempty/context component label target')
        if not all(isinstance(row[k],str) and row[k].strip() for k in ['meaningVi','scopeVi']) or not row['evidence']:raise ValueError('Missing component label evidence')
        for ref in row['evidence']:
            if set(ref)!={'url','title','locator','version','rights','checkedFactVi'} or not ref['url'].startswith('https://') or not all(isinstance(v,str) and v.strip() for v in ref.values()):raise ValueError('Invalid component bibliography')
        identity=row['identity']
        if row['meaningRole']=='dictionary-character-meaning':
            if identity!={'kind':'exact-literal','literal':n['character']}:raise ValueError('Dictionary label must name exact literal')
        elif row['meaningRole']=='encoded-radical-reference':
            if set(identity)!={'kind','literal','radicalNumber','unicodeVersion','namesListSha256','annotation','definitionInput','definitionSha256'} or identity['kind']!='unicode-radical-variant' or identity['literal']!=n['character'] or identity['unicodeVersion']!='17.0.0' or identity['namesListSha256']!='0dcedcb47ab03d71bdd6864dd6224508c5722c9556786b1c65c8d7296cad3af4':raise ValueError('Invalid manually reviewed Unicode identity')
            r=radicals.get(identity['radicalNumber']);expected={k:r[k] for k in ['id','character','meaningVi']} if r else None
            if expected!=identity['definitionInput'] or digest(expected)!=identity['definitionSha256'] or not identity['annotation'] or not row['meaningVi'].startswith('Dạng bộ '):raise ValueError('Radical definition drift or unqualified label')
            # The selected NamesList annotations are input evidence, not a general
            # parser, normalization rule, glyph equivalence or graph substitution.
            if n['character']=='⺕':raise ValueError('Ambiguous hand/snout identity must remain a gap')
        else:raise ValueError('Unknown meaning role')
        seen.add(n['id']);previous={'shortMeaningVi':copy.deepcopy(n['shortMeaningVi'])};n['shortMeaningVi']=row['meaningVi']
        n['externalLabelEditorial']={'sourceId':'component-label-editorial','path':'data/component-labels-curated.json#'+n['id'],'input':copy.deepcopy(row),'previousFields':previous,'reviewStatus':m['reviewStatus'],'sha256':m['sha256']}
    for gap in m['unresolved']:
        if set(gap)!={'nodeId','character','reasonVi','evidence'} or gap['nodeId'] in seen or gap['nodeId'] not in nodes or nodes[gap['nodeId']].get('kind')!='component' or nodes[gap['nodeId']].get('shortMeaningVi') or nodes[gap['nodeId']]['character']!=gap['character'] or not gap['reasonVi']:raise ValueError('Invalid explicit component gap')
        seen.add(gap['nodeId'])
    bundle['sources']['component-label-editorial']={'url':'data/component-labels-curated.json','version':m['sha256'],'license':'Vietnamese project paraphrases CC-BY-SA-4.0; Unicode identity facts Unicode-3.0; external dictionary text not redistributed','attribution':'Manually checked exact Japanese dictionary entries / Unicode 17 NamesList radical annotations. Labels describe a dictionary character or encoded radical, never occurrence semantics, phonetic roles or historical etymology. Independent human review pending.'}
