"""Import pinned SVG groups as glyph-local occurrence trees, never global substitution."""
from collections import Counter,defaultdict
import hashlib
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

KVG='{http://kanjivg.tagaini.net}'
SVG='{http://www.w3.org/2000/svg}'
SOURCE='kanjivg'

def parse_glyph(content,filename):
    svg=ET.fromstring(content)
    paths_group=next((g for g in svg.iter(SVG+'g') if g.get('id','').startswith('kvg:StrokePaths_')),None)
    if paths_group is None:raise ValueError('Missing StrokePaths group: '+filename)
    roots=[e for e in paths_group if e.tag==SVG+'g']
    if len(roots)!=1:raise ValueError('Expected one glyph root: '+filename)
    groups=[];strokes=[];ids=set();issues=[]
    def walk(element,parent,path,transforms):
        group_id=element.get('id') or 'anonymous@'+path
        if group_id in ids:raise ValueError('Duplicate SVG group id')
        ids.add(group_id)
        attrs={k[len(KVG):]:v for k,v in element.attrib.items() if k.startswith(KVG)}
        transform=element.get('transform')
        if transform:transforms=transforms+[transform]
        group={'id':group_id,'parentId':parent,'path':path,'attributes':attrs,'strokeIds':[]}
        groups.append(group)
        for index,child in enumerate(element):
            if child.tag==SVG+'g':group['strokeIds'].extend(walk(child,group_id,path+'/'+str(index),transforms))
            elif child.tag==SVG+'path':
                stroke_id=child.get('id')
                if not stroke_id or stroke_id in ids:raise ValueError('Duplicate/missing stroke id')
                ids.add(stroke_id)
                d=child.get('d','')
                if not d or not re.fullmatch(r'[MmLlCcSsQqTtHhVvAaZz0-9eE+.,\s-]+',d):raise ValueError('Unsupported SVG path data')
                order=int(re.search(r'-s(\d+)$',stroke_id).group(1))
                item={'id':stroke_id,'d':d,'order':order,'type':child.get(KVG+'type')}
                if transforms or child.get('transform'):item['transforms']=transforms+([child.get('transform')] if child.get('transform') else [])
                strokes.append(item);group['strokeIds'].append(stroke_id)
        return group['strokeIds']
    walk(roots[0],None,'0',[])
    if [s['order'] for s in strokes]!=list(range(1,len(strokes)+1)):raise ValueError('Nonconsecutive stroke order')
    by_id={g['id']:g for g in groups};order={g['id']:i for i,g in enumerate(groups)}
    parents={g['id']:g['id'] for g in groups}
    def find(gid):
        while parents[gid]!=gid:gid=parents[gid]
        return gid
    def union(a,b):
        a,b=find(a),find(b)
        if a!=b:parents[b]=a
    split=defaultdict(list)
    for g in groups:
        a=g['attributes']
        if a.get('part'):
            if not a.get('element'):issues.append({'type':'part-without-element','groupId':g['id']});continue
            split[(a['element'],a.get('number'),a.get('original'))].append(g)
    unresolved=set()
    for (element,number,original),segments in split.items():
        sequences=[]
        for group in segments:
            # Unnumbered repeated units (e.g. two 可 in 哥) start a new part sequence.
            if not sequences or not number and int(group['attributes']['part'])<=int(sequences[-1][-1]['attributes']['part']):sequences.append([])
            sequences[-1].append(group)
        for sequence in sequences:
            parts=[g['attributes']['part'] for g in sequence]
            if len(parts)!=len(set(parts)) or len(sequence)<2:
                issues.append({'type':'unresolved-split-parts','element':element,'number':number,'groupIds':[g['id'] for g in sequence]})
                unresolved.update(g['id'] for g in sequence)
            for g in sequence[1:]:union(sequence[0]['id'],g['id'])
    # Same-element, same-stroke wrappers are alternate annotations of one occurrence.
    for g in groups[1:]:
        parent=by_id[g['parentId']]
        if g['attributes'].get('element') and g['attributes'].get('element')==parent['attributes'].get('element') and g['strokeIds']==parent['strokeIds']:
            union(parent['id'],g['id']);issues.append({'type':'coextensive-wrapper','groupId':g['id'],'parentId':parent['id']})
    clusters=defaultdict(list)
    for g in groups:clusters[find(g['id'])].append(g)
    root_rep=find(groups[0]['id'])
    glyph_id='glyph-'+filename.removesuffix('.svg')
    occurrence_ids={rep:glyph_id+(':root' if rep==root_rep else ':o'+str(min(order[g['id']] for g in gs))) for rep,gs in clusters.items()}
    def ancestors(gid):
        result=[]
        while gid is not None:result.append(gid);gid=by_id[gid]['parentId']
        return result
    occurrences=[]
    for rep,gs in sorted(clusters.items(),key=lambda item:min(order[g['id']] for g in item[1])):
        chains=[ancestors(g['id']) for g in gs]
        lca=next(gid for gid in chains[0] if all(gid in chain for chain in chains))
        while lca is not None and find(lca)==rep:lca=by_id[lca]['parentId']
        parent_id=occurrence_ids[find(lca)] if lca is not None else None
        if rep==root_rep:parent_id=None
        elements=list(dict.fromkeys(g['attributes'].get('element') for g in gs if g['attributes'].get('element')))
        if len(elements)>1:raise ValueError('Merged different elements')
        positions=list(dict.fromkeys(g['attributes']['position'] for g in gs if g['attributes'].get('position')))
        stroke_ids={sid for g in gs for sid in g['strokeIds']}
        occurrences.append({'id':occurrence_ids[rep],'contextId':glyph_id,'parentId':parent_id,'element':elements[0] if elements else None,'position':positions[0] if len(positions)==1 else None,'positions':positions,'sourceGroupIds':[g['id'] for g in gs],'sourcePaths':[g['path'] for g in gs],'segments':[{'groupId':g['id'],'attributes':g['attributes']} for g in gs],'strokeIds':[s['id'] for s in strokes if s['id'] in stroke_ids],'partial':any(g['attributes'].get('partial')=='true' for g in gs),'incompleteParts':any(g['id'] in unresolved for g in gs),'variant':any(g['attributes'].get('variant')=='true' for g in gs),'split':len([g for g in gs if g['attributes'].get('part')])>1,'children':[],'sourceId':SOURCE,'evidenceLocator':filename+'#'+','.join(g['id'] for g in gs)})
    by_occ={o['id']:o for o in occurrences}
    for o in occurrences:
        if o['parentId']:
            if o['parentId']==o['id'] or o['parentId'] not in by_occ:raise ValueError('Invalid occurrence parent')
            by_occ[o['parentId']]['children'].append(o['id'])
    for o in occurrences:
        counts=Counter(sid for child in o['children'] for sid in by_occ[child]['strokeIds'])
        if any(count>1 for count in counts.values()):issues.append({'type':'overlapping-sibling-strokes','occurrenceId':o['id']})
    glyph={'id':glyph_id,'character':groups[0]['attributes'].get('element'),'rootOccurrenceId':occurrence_ids[root_rep],'viewBox':svg.get('viewBox','0 0 109 109'),'strokes':strokes,'groups':groups,'occurrences':occurrences,'issues':issues,'filename':filename}
    return glyph

def derive_structure(glyph):
    by_id={o['id']:o for o in glyph['occurrences']};root=by_id[glyph['rootOccurrenceId']]
    children=[by_id[c] for c in root['children']]
    positions=[o['position'] for o in children]
    # A position classification requires an exact, disjoint partition of the glyph.
    strokes=[sid for o in children for sid in o['strokeIds']]
    if not children or len(strokes)!=len(set(strokes)) or set(strokes)!=set(root['strokeIds']):return None,'no-complete-position-partition'
    patterns={frozenset(['left','right']):'left-right',frozenset(['top','bottom']):'top-bottom',frozenset(['left','middle','right']):'left-middle-right',frozenset(['top','middle','bottom']):'top-middle-bottom',frozenset(['nyo','nyoc']):'part-enclosed',frozenset(['tare','tarec']):'part-enclosed'}
    if len(set(positions))==len(positions) and frozenset(positions) in patterns:return 'structure:'+patterns[frozenset(positions)],'explicit-source-positions'
    return None,'ambiguous-or-unspecified-source-positions'

def import_kanjivg(bundle,root,kd):
    manifest=json.loads((root/'data/upstream/kanjivg-manifest.json').read_text(encoding='utf8'))
    archive=(root/'data/upstream/kanjivg.zip').read_bytes()
    if hashlib.sha256(archive).hexdigest()!=manifest['archiveSha256']:raise ValueError('KanjiVG archive hash mismatch')
    with zipfile.ZipFile(root/'data/upstream/kanjivg.zip') as zipped:
        contents={name:zipped.read(name) for name in sorted(manifest['fileHashes'])}
    for name,content in contents.items():
        if hashlib.sha256(content).hexdigest()!=manifest['fileHashes'][name]:raise ValueError('KanjiVG SVG hash mismatch: '+name)
    dictionary={x.findtext('literal'):x for x in kd.findall('character')}
    canonical={r['character']:r for r in bundle['records']};extra={};glyphs=[];quarantined=[]
    def identity(character):
        if character in canonical:return canonical[character]['id']
        token='-'.join(f'{ord(c):X}' for c in character)
        node_id='component-'+token
        if node_id not in extra:
            source=dictionary.get(character);hv=[unicodedata.normalize('NFC',r.text) for r in source.findall('.//reading') if r.get('r_type')=='vietnam'] if source is not None else []
            extra[node_id]={'id':node_id,'character':character,'kind':'component','hanViet':hv[0] if hv else None,'hanVietAlternatives':hv[1:],'shortMeaningVi':None,'components':[],'sourceId':SOURCE,'metadataSourceId':'kanjidic2' if source is not None else None}
        return node_id
    for filename,content in contents.items():
        try:
            glyph=parse_glyph(content,filename)
            expected=chr(int(filename[:-4],16))
            if glyph['character']!=expected:raise ValueError('Filename/root literal mismatch')
            glyph['rootNodeId']=identity(expected)
            by_occ={o['id']:o for o in glyph['occurrences']}
            for occurrence in glyph['occurrences']:
                element=occurrence['element'];physical_id=identity(element) if element else None
                occurrence['physicalNodeId']=physical_id
                if occurrence['id']==glyph['rootOccurrenceId']:occurrence['nodeId']=glyph['rootNodeId'];continue
                parent=by_occ.get(occurrence['parentId'])
                ancestor=parent;self_subset=False
                while ancestor:
                    if element and ancestor['element']==element:self_subset=True
                    ancestor=by_occ.get(ancestor['parentId'])
                occurrence['selfElementSubset']=self_subset
                restricted=not element or occurrence['partial'] or occurrence['incompleteParts'] or occurrence['variant'] or self_subset
                if restricted:
                    kind='variant' if occurrence['variant'] and not occurrence['partial'] else 'fragment'
                    node_id=kind+'-'+occurrence['id']
                    original=list(dict.fromkeys(s['attributes']['original'] for s in occurrence['segments'] if s['attributes'].get('original')))
                    extra[node_id]={'id':node_id,'kind':kind,'character':element,'components':[],'sourceId':SOURCE,'contextId':glyph['id'],'occurrenceId':occurrence['id'],'physicalNodeId':physical_id,'original':original,'partial':occurrence['partial'],'hanViet':(canonical.get(element) or extra.get(physical_id) or {}).get('hanViet'),'shortMeaningVi':None}
                    occurrence['nodeId']=node_id
                    if self_subset:glyph['issues'].append({'type':'self-element-subset-contextualized','occurrenceId':occurrence['id']})
                else:occurrence['nodeId']=physical_id
            glyph['structure'],glyph['structureReason']=derive_structure(glyph)
            glyph['state']='source-leaf' if not by_occ[glyph['rootOccurrenceId']]['children'] else 'decomposed'
            glyphs.append(glyph)
        except (ValueError,ET.ParseError,AttributeError) as error:
            quarantined.append({'filename':filename,'error':str(error),'rawRetainedInSnapshot':True})
    bundle['componentNodes'].extend(extra.values())
    by_char={g['character']:g for g in glyphs}
    for row in bundle['records']:
        glyph=by_char.get(row['character'])
        if not glyph:row['decompositionStatus']='missing-source';continue
        by_occ={o['id']:o for o in glyph['occurrences']};parent=by_occ[glyph['rootOccurrenceId']]
        row['glyphId']=glyph['id'];row['decompositionStatus']=glyph['state']
        row['components']=[{'nodeId':by_occ[oid]['nodeId'],'occurrence':i,'occurrenceId':oid,'contextId':glyph['id'],'position':by_occ[oid]['position'] or 'unspecified','sourceId':SOURCE,'evidenceLocator':by_occ[oid]['evidenceLocator']} for i,oid in enumerate(parent['children'])]
        row['structure']=glyph['structure']
        row['validationStatus']['decomposition']='source-shape-only'
        row['sources'].append({'sourceId':SOURCE,'locator':glyph['filename'],'fields':['glyphId','components','structure','decompositionStatus']})
    bundle['sources'][SOURCE]={'url':'https://github.com/KanjiVG/kanjivg','version':manifest['commit'],'archiveSha256':manifest['archiveSha256'],'license':'CC-BY-SA-3.0; project adaptations CC-BY-SA-4.0','licenseUrl':'https://creativecommons.org/licenses/by-sa/3.0/','attribution':'KanjiVG © Ulrich Apel and contributors. SVG groups/paths adapted into contextual occurrence trees by Kanji-Learning; not etymological or phonetic validation.'}
    bundle['graph']={'schemaVersion':1,'sourceId':SOURCE,'glyphs':glyphs,'quarantined':quarantined}
    return bundle

def graph_coverage(bundle):
    glyphs=bundle['graph']['glyphs'];by_char={g['character']:g for g in glyphs};levels={}
    for level in ['N5','N4','N3','N2','N1']:
        rows=[r for r in bundle['records'] if r['jlptLevel']==level]
        levels[level]={'total':len(rows),'glyphs':sum(r['character'] in by_char for r in rows),'decomposed':sum(r.get('decompositionStatus')=='decomposed' for r in rows),'sourceLeaves':sum(r.get('decompositionStatus')=='source-leaf' for r in rows),'structures':sum(bool(r['structure']) for r in rows),'strokes':sum(bool(by_char.get(r['character'],{}).get('strokes')) for r in rows)}
    occurrences=[o for g in glyphs for o in g['occurrences']]
    return {'levels':levels,'glyphContexts':len(glyphs),'canonicalNodes':len(bundle['records']),'extraNodes':len(bundle['componentNodes']),'externalNamedComponents':sum(n.get('kind')=='component' for n in bundle['componentNodes']),'radicalNodes':len(bundle['radicals']),'totalNodes':len(bundle['records'])+len(bundle['componentNodes'])+len(bundle['radicals']),'occurrences':len(occurrences),'componentEdges':sum(len(o['children']) for o in occurrences),'radicalEdges':len(bundle['records']),'radicalVariantEdges':sum(len(r['variants']) for r in bundle['radicals']),'partialOccurrences':sum(o['partial'] for o in occurrences),'variantOccurrences':sum(o['variant'] for o in occurrences),'splitOccurrences':sum(o['split'] for o in occurrences),'strokePaths':sum(len(g['strokes']) for g in glyphs),'strokeCountDifferences':[{'character':r['character'],'dictionary':r['strokeCount'],'kanjivg':len(by_char[r['character']]['strokes'])} for r in bundle['records'] if r['character'] in by_char and r['strokeCount']!=len(by_char[r['character']]['strokes'])],'issues':dict(Counter(issue['type'] for g in glyphs for issue in g['issues'])),'quarantined':bundle['graph']['quarantined'],'missing':[r['character'] for r in bundle['records'] if r['character'] not in by_char]}

def validate_graph(bundle):
    if 'graph' not in bundle:return
    nodes=bundle['records']+bundle['componentNodes']+bundle['radicals'];node_ids={n['id'] for n in nodes}
    if len(node_ids)!=len(nodes):raise ValueError('Duplicate graph node id')
    occurrence_ids=set();glyph_ids=set()
    for glyph in bundle['graph']['glyphs']:
        if glyph['id'] in glyph_ids:raise ValueError('Duplicate glyph context')
        glyph_ids.add(glyph['id'])
        strokes={s['id'] for s in glyph['strokes']};groups={g['id'] for g in glyph['groups']};by_id={o['id']:o for o in glyph['occurrences']}
        if len(by_id)!=len(glyph['occurrences']):raise ValueError('Duplicate occurrence')
        if glyph['rootNodeId'] not in node_ids or glyph['rootOccurrenceId'] not in by_id:raise ValueError('Dangling glyph root')
        for o in by_id.values():
            if o['id'] in occurrence_ids:raise ValueError('Duplicate global occurrence')
            occurrence_ids.add(o['id'])
            if o['nodeId'] not in node_ids or o['sourceId'] not in bundle['sources'] or o['contextId']!=glyph['id'] or not o['evidenceLocator']:raise ValueError('Dangling/unproven occurrence')
            if not set(o['strokeIds'])<=strokes or not set(o['sourceGroupIds'])<=groups:raise ValueError('Invalid stroke/group reference')
            for child_id in o['children']:
                if child_id not in by_id:raise ValueError('Dangling occurrence child')
                child=by_id[child_id]
                if child['parentId']!=o['id'] or child['nodeId']==o['nodeId']:raise ValueError('Self-edge or wrong occurrence parent')
        visited=set()
        def walk(oid,path):
            if oid in path:raise ValueError('Occurrence cycle')
            if oid in visited:raise ValueError('Occurrence has multiple parents')
            visited.add(oid)
            for child in by_id[oid]['children']:walk(child,path|{oid})
        walk(glyph['rootOccurrenceId'],set())
        if visited!=set(by_id):raise ValueError('Unreachable occurrence')
