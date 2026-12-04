"""Validate project taxonomy and compute coverage without inventing missing assignments."""
from collections import Counter

def validate_classification(bundle):
    groups=bundle['classificationGroups'];by_group={g['id']:g for g in groups}
    if len(by_group)!=len(groups):raise ValueError('Duplicate group id')
    for group in groups:
        if not group.get('nameVi') or group['sourceId'] not in bundle['sources']:raise ValueError('Group missing Vietnamese label or source')
        visited={group['id']};parent=group.get('parentId')
        while parent:
            if parent not in by_group or by_group[parent]['dimension']!=group['dimension']:raise ValueError('Invalid group parent')
            if parent in visited:raise ValueError('Taxonomy cycle')
            visited.add(parent);parent=by_group[parent].get('parentId')
    nodes=bundle['records']+bundle['componentNodes'];by_node={n['id']:n for n in nodes}
    if len(by_node)!=len(nodes):raise ValueError('Duplicate component/kanji node id')
    for row in bundle['records']:
        for field,dimension in [('topics','topic'),('families','family')]:
            if len(row.get(field,[]))!=len(set(row.get(field,[]))):raise ValueError('Duplicate group membership')
            for group_id in row.get(field,[]):
                if group_id not in by_group or by_group[group_id]['dimension']!=dimension:raise ValueError('Dangling '+field+' group: '+group_id)
        if row.get('structure') and (row['structure'] not in by_group or by_group[row['structure']]['dimension']!='structure'):raise ValueError('Invalid structure assignment')
        topic_evidence=row.get('classificationEvidence',{}).get('topics',[])
        if row['topics'] and {e['groupId'] for e in topic_evidence}!=set(row['topics']):raise ValueError('Missing topic evidence')
        for evidence in topic_evidence:
            if evidence['groupId'] not in row['topics'] or not evidence.get('reasonVi') or not evidence.get('locator') or not evidence['sourceIds'] or not all(s in bundle['sources'] for s in evidence['sourceIds']):raise ValueError('Invalid topic evidence')
        if row['jlptLevel']=='N5' and not row['topics']:raise ValueError('N5 topic evidence is required')
    for node in nodes:
        occurrences=[]
        for part in node.get('components',[]):
            if part['nodeId'] not in by_node or part['sourceId'] not in bundle['sources'] or not part.get('position'):raise ValueError('Dangling/unproven component')
            occurrences.append(part['occurrence'])
        if len(occurrences)!=len(set(occurrences)):raise ValueError('Repeated occurrence id')
    visited=set()
    def visit(node_id,stack):
        if node_id in stack:raise ValueError('Component cycle')
        if node_id in visited:return
        for part in by_node[node_id].get('components',[]):
            # KanjiVG trees belong to glyph contexts, not to independent character definitions.
            if not part.get('contextId'):visit(part['nodeId'],stack|{node_id})
        visited.add(node_id)
    for node_id in by_node:visit(node_id,set())
    radicals=bundle.get('radicals',[])
    if len(radicals)!=214 or {r['number'] for r in radicals}!=set(range(1,215)):raise ValueError('Expected 214 unique radicals')
    for radical in radicals:
        if radical['id']!='radical-'+str(radical['number']) or not radical['character']:raise ValueError('Invalid radical metadata')
        if radical['strokeCount'] is not None and (type(radical['strokeCount']) is not int or not 1<=radical['strokeCount']<=64):raise ValueError('Invalid radical stroke count')
        expected=[field for field in ['hanViet','meaningVi','strokeCount'] if not radical[field]]
        if radical.get('missingFields')!=expected:raise ValueError('Unreported radical metadata gap')
        if not all(s['sourceId'] in bundle['sources'] for s in radical['sources']):raise ValueError('Radical source missing')
        for variant in radical['variants']:
            if variant['sourceId'] not in bundle['sources'] or not variant['locator']:raise ValueError('Variant source missing')
    return True

def classification_coverage(bundle):
    rows=bundle['records'];groups={g['id']:g for g in bundle['classificationGroups']}
    levels={}
    for level in ['N5','N4','N3','N2','N1']:
        current=[r for r in rows if r['jlptLevel']==level]
        dimensions={'topic':lambda r:bool(r['topics']),'structure':lambda r:bool(r['structure']),'radical':lambda r:bool(r['radical']),'strokes':lambda r:bool(r['strokeCount']),'frequency':lambda r:r['frequency'] is not None,'grade':lambda r:r['grade'] is not None,'components':lambda r:bool(r['components']),'families':lambda r:bool(r['families']),'similarCharacters':lambda r:bool(r['similarCharacters']),'phoneticComponents':lambda r:bool(r.get('phoneticComponents')),'semanticComponents':lambda r:bool(r.get('semanticComponents'))}
        levels[level]={'total':len(current),'sourceJlpt':len(current),**{name:sum(test(row) for row in current) for name,test in dimensions.items()}}
    counts=[]
    for group in groups.values():
        members=set();direct=set()
        for row in rows:
            assigned=row['topics'] if group['dimension']=='topic' else [row['structure']] if row['structure'] else []
            if group['id'] in assigned:direct.add(row['character'])
            for group_id in assigned:
                while group_id:
                    if group_id==group['id']:members.add(row['character'])
                    group_id=groups[group_id].get('parentId')
        counts.append({'id':group['id'],'nameVi':group['nameVi'],'dimension':group['dimension'],'direct':len(direct),'inclusive':len(members)})
    radicals=bundle['radicals']
    return {'levels':levels,'taxonomyGroupCount':len(groups),'topicRootCount':sum(g['dimension']=='topic' and not g['parentId'] for g in groups.values()),'groups':counts,'unclassified':{level:{dimension:v['total']-v[dimension] for dimension in ['topic','structure','frequency','grade']} for level,v in levels.items()},'radicals':{'total':len(radicals),'hanViet':sum(bool(r['hanViet']) for r in radicals),'meaningVi':sum(bool(r['meaningVi']) for r in radicals),'strokeCount':sum(bool(r['strokeCount']) for r in radicals),'withVariants':sum(bool(r['variants']) for r in radicals)},'emptyGroups':[g['id'] for g in counts if not g['inclusive']]}
