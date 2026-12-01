"""Source-backed editorial learning layer; kept distinct from dictionary facts and user data."""
import copy,json,unicodedata

def validate_learning(bundle):
    data=bundle.get('learning')
    if not data:return
    nodes={n['id']:n for n in bundle['records']+bundle['componentNodes']+bundle['radicals']}
    glyphs={g['rootNodeId']:g for g in bundle['graph']['glyphs']}
    seen=set()
    for group in data['confusionGroups']:
        if group['id'] in seen or not 2<=len(group['nodeIds'])<=4 or len(set(group['nodeIds']))!=len(group['nodeIds']):raise ValueError('Duplicate/invalid confusion group')
        seen.add(group['id'])
        if any(n not in nodes for n in group['nodeIds']) or group['type']!='curated-shape-confusion' or not group['explanationVi'] or not group['reviewStatus']:raise ValueError('Unproven confusion group')
        if {d['nodeId'] for d in group['differences']}!=set(group['nodeIds']):raise ValueError('Incomplete comparison evidence')
        for d in group['differences']:
            glyph=glyphs.get(d['nodeId'])
            if not glyph or not d['strokeIds'] or not set(d['strokeIds'])<={s['id'] for s in glyph['strokes']} or d['evidenceLocator']!=glyph['filename'] or d['sourceId']!='kanjivg':raise ValueError('Invalid comparison stroke evidence')
    seen=set()
    for m in data['mnemonics']:
        if m['nodeId'] in seen or m['nodeId'] not in nodes or not m['textVi'] or m['historicalEtymology'] is not False or m['sourceId'] not in bundle['sources']:raise ValueError('Invalid mnemonic')
        seen.add(m['nodeId']);glyph=glyphs[m['nodeId']];occurrence_nodes={o['nodeId'] for o in glyph['occurrences']}
        if not set(m['componentIds'])<=occurrence_nodes or not m['evidenceLocator'].startswith(glyph['filename']+'#'):raise ValueError('Mnemonic has unsourced components')
    for node_id,note in data['nodeNotes'].items():
        if node_id not in nodes or note['sourceId']!='kanjidic2' or not note['sourceGlossesEn'] or not note['shortMeaningVi'] or not note['reviewStatus']:raise ValueError('Invalid Vietnamese note')
    for word in data['bridge']:
        if word['sourceId'] not in bundle['sources'] or any(n not in nodes for n in word['nodeIds']) or not word['sourceSenses'] or not word['reading'] or not word['meaningVi'] or not word['reviewStatus']:raise ValueError('Invalid bridge entry')

def apply_learning(root,bundle,kd):
    curated=json.loads((root/'data/learning-curated.json').read_text(encoding='utf8'))
    if curated['version']!=1 or set(curated)!={'version','sources','confusionGroups','mnemonics','nodeNotes'}:raise ValueError('Unsupported learning curation schema')
    for key,value in curated['sources'].items():
        if key in bundle['sources'] and bundle['sources'][key]!=value:raise ValueError('Learning source conflict')
        bundle['sources'][key]=copy.deepcopy(value)
    data={k:copy.deepcopy(v) for k,v in curated.items() if k not in ['sources','version']};data['schemaVersion']=1
    dictionary={e.findtext('literal'):e for e in kd.findall('character')};nodes={n['id']:n for n in bundle['records']+bundle['componentNodes']}
    for node_id,note in data['nodeNotes'].items():
        ch=nodes[node_id]['character'];source=dictionary[ch]
        if note['sourceGlossesEn']!=[e.text for e in source.findall('reading_meaning/rmgroup/meaning') if 'm_lang' not in e.attrib]:raise ValueError('Vietnamese note source gloss mismatch')
    data['bridge']=[]
    if (root/'data/bridge-curated.json').exists():
        from bridge_data import import_bridge
        import_bridge(root,bundle,data,dictionary)
    bundle['learning']=data
    by_node={r['id']:r for r in bundle['records']}
    for m in data['mnemonics']:
        row=by_node.get(m['nodeId'])
        if row and row.get('mnemonicVi') is None:
            row['mnemonicVi']=m['textVi'];row['sources'].append({'sourceId':'learning-editorial','locator':m['id'],'fields':['mnemonicVi']})
    validate_learning(bundle)
    return bundle

def learning_coverage(bundle):
    data=bundle['learning'];mn={m['nodeId'] for m in data['mnemonics']};bridge={n for b in data['bridge'] for n in b['nodeIds']};notes=set(data['nodeNotes'])
    return {'levels':{level:{'total':len([r for r in bundle['records'] if r['jlptLevel']==level]),'mnemonics':sum(r['id'] in mn for r in bundle['records'] if r['jlptLevel']==level),'bridgeNodes':sum(r['id'] in bridge for r in bundle['records'] if r['jlptLevel']==level),'editorialVietnameseNotes':sum(r['id'] in notes for r in bundle['records'] if r['jlptLevel']==level)} for level in ['N5','N4','N3','N2','N1']},'confusionGroups':len(data['confusionGroups']),'mnemonics':len(mn),'bridgeWords':len(data['bridge']),'bridgeKinds':{kind:sum(b['kind']==kind for b in data['bridge']) for kind in sorted({b['kind'] for b in data['bridge']})},'vietnameseNodeNotes':len(notes),'independentLinguisticReviews':0,'realHandwriting':{'status':'NOT RUN','samples':0}}
