"""Versioned shape-learning catalog. Canonical facts, editorial decisions and publication stay separate."""
import collections, copy, csv, hashlib, json, re, unicodedata
from pathlib import Path
import mnemonic_publication as publication

BASELINE = '791d3eec339726b7773190df06a68d4efd7295ce'
STATUSES = {'candidate', 'approved', 'rejected', 'needs-evidence'}
ROLES = {'physical-component', 'mnemonic-association', 'hanviet-association',
         'semantic-relationship', 'phonetic-relationship', 'historical-etymology'}
LICENSES = {'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC-BY-SA-3.0'}
ROUTES = {'retain', 'format', 'licensed-reuse', 'structured-hint', 'editorial', 'needs-evidence'}

def require(ok, message):
    if not ok: raise ValueError(message)

def exact(value, keys, name):
    require(isinstance(value, dict) and set(value) == set(keys.split()), 'Unsupported fields: '+name)

def read(path): return json.loads(Path(path).read_text(encoding='utf8'))
def digest(raw): return hashlib.sha256(raw).hexdigest()
def encoded(value): return json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode('utf8')
def file_hash(path): return digest(Path(path).read_bytes().replace(b'\r\n', b'\n'))
def legacy_identity(legacy):
    return digest(encoded([[nid, [[v['id'], v['kind'], v['labelVi'], v['textVi']] for v in r['variants']]]
                           for nid, r in legacy['records'].items()]))
def candidate_id(node_id, text): return node_id+':mnemonic:10.5b:'+digest(text.encode('utf8'))[:16]

def format_preview(text):
    """NFC for non-Han prose and whitespace only; preserve physical CJK identity.

    NFC itself folds some CJK compatibility ideographs. Those literals, radicals
    and supplementary Han ranges must remain byte-for-byte unchanged.
    """
    value=re.sub(r'[^\u2e80-\u2fff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\U00020000-\U0003ffff]+',lambda match:unicodedata.normalize('NFC',match[0]),text)
    return ' '.join(value.split())

class Resolver:
    def __init__(self, bundle):
        self.bundle = bundle
        self.nodes = {r['id']: r for r in bundle['records']+bundle['componentNodes']+bundle['radicals']}
        self.glyphs = {g['rootNodeId']: g for g in bundle['graph']['glyphs']}
        self.glyph_ids = {g['id']:g for g in bundle['graph']['glyphs']}
        self.occurrences = {o['id']: o for g in bundle['graph']['glyphs'] for o in g['occurrences']}

    def dossier(self, node_id, known_ids=()):
        contextual=self.occurrences.get(node_id)
        node = self.nodes.get(contextual['nodeId'] if contextual else node_id); require(node is not None, 'Unknown dossier node')
        glyph = self.glyph_ids[contextual['contextId']] if contextual else self.glyphs.get(node_id)
        root_id=contextual['id'] if contextual else glyph['rootOccurrenceId'] if glyph else None
        root_partial=bool(contextual and (contextual.get('partial') or contextual.get('incompleteParts') or contextual.get('selfElementSubset')))
        rows = []; known = set(known_ids)
        if glyph:
            local = {o['id']: o for o in glyph['occurrences']}
            def visit(oid, depth, ancestors):
                require(oid not in ancestors, 'Occurrence cycle')
                o = local[oid]
                if depth:
                    partial = bool(o.get('partial') or o.get('incompleteParts') or o.get('selfElementSubset'))
                    original = sorted({s['attributes']['original'] for s in o.get('segments', []) if s.get('attributes', {}).get('original')})
                    physical = self.nodes[o.get('physicalNodeId') or o['nodeId']]
                    # Never substitute the standalone subtree or transfer a variant's lexical meaning silently.
                    meaning = [] if partial else physical.get('meaningVi') or ([physical['shortMeaningVi']] if physical.get('shortMeaningVi') else [])
                    rows.append({'type':'physical-component', 'glyphId':glyph['id'], 'occurrenceId':oid,
                        'parentId':o['parentId'], 'depth':depth, 'direct':depth==1, 'nodeId':o['nodeId'],
                        'physicalNodeId':physical['id'], 'character':o.get('element'), 'originalLabels':original,
                        'matchKind':'partial' if partial else 'variant' if o.get('variant') else 'exact',
                        'partial':partial, 'variant':bool(o.get('variant')), 'sourceGroupIds':o['sourceGroupIds'],
                        'evidenceLocator':o['evidenceLocator'], 'sourceId':o['sourceId'], 'sourceVersion':self.bundle['sources'][o['sourceId']]['version'],
                        'strokeIds':o['strokeIds'], 'meaningVi':meaning, 'hanViet':None if partial else physical.get('hanViet'),
                        'onyomi':[] if partial else physical.get('onyomi', []), 'kunyomi':[] if partial else physical.get('kunyomi', []),
                        'metadataRefs':physical.get('sources', []) or [physical.get('externalLabelEditorial') or {'sourceId':physical.get('metadataSourceId')}],
                        'familiarity':'learner-reported' if physical['id'] in known else 'unknown',
                        'lexicalIdentity':'partial-no-whole-lexeme' if partial else 'exact-physical-node',
                        'semanticRole':None, 'phoneticRole':None, 'etymology':None})
                for child in o['children']: visit(child, depth+1, ancestors|{oid})
            visit(root_id, 0, set())
        order = sorted(rows, key=lambda r:(r['partial'], not bool(r['meaningVi']), r['familiarity']!='learner-reported', r['depth'], r['occurrenceId']))
        return {'nodeId':node['id'], 'character':node['character'], 'glyphId':glyph['id'] if glyph else None,
            'contextOccurrenceId':root_id,'targetPartial':root_partial,
            'meaningVi':[] if root_partial else node.get('meaningVi', []), 'hanViet':None if root_partial else node.get('hanViet'), 'onyomi':[] if root_partial else node.get('onyomi', []), 'kunyomi':[] if root_partial else node.get('kunyomi', []),
            'components':rows, 'learningOrder':[r['occurrenceId'] for r in order],
            'semanticRelationships':[], 'phoneticRelationships':[], 'historicalEtymologies':[],
            'gapsVi':[] if any(r['meaningVi'] and not r['partial'] for r in rows) else ['Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét.']}

def validate_source_ref(ref, sources):
    exact(ref, 'sourceId locator', 'source reference')
    require(ref['sourceId'] in sources and isinstance(ref['locator'], str) and bool(ref['locator']), 'Missing source/locator')

def validate_relationship(relation, resolver, sources):
    exact(relation, 'type subject object glyphId occurrenceId sourceGroupIds partial variant evidenceRefs explicitClaim locale status targetReadings componentReadings', 'relationship')
    require(relation['type'] in ROLES and relation['subject'] in resolver.nodes, 'Unknown relationship type/subject')
    require(relation['status'] in {'source-claim','corroborated','conflicting','unresolved'}, 'Relationship status')
    require(relation['locale'] in {'Japanese','Chinese-reference'} and type(relation['partial']) is bool and type(relation['variant']) is bool,'Invalid relationship locale/flags')
    require(relation['evidenceRefs'], 'Relationship needs exact source evidence')
    for ref in relation['evidenceRefs']: validate_source_ref(ref, sources)
    if relation['type']=='physical-component':
        matches=[r for r in resolver.dossier(relation['subject'])['components'] if r['occurrenceId']==relation['occurrenceId']]
        require(len(matches)==1, 'Physical occurrence outside subject glyph')
        o=matches[0]
        require(all(relation[k]==o[k] for k in ['glyphId','sourceGroupIds','partial','variant']), 'Physical flags/context drift')
        require(relation['object']==o['character'], 'Physical Unicode substitution')
        require({'sourceId':o['sourceId'],'locator':o['evidenceLocator']} in relation['evidenceRefs'],'Physical citation mismatch')
    elif relation['type'] in {'semantic-relationship','phonetic-relationship','historical-etymology'}:
        require(relation['locale']=='Japanese' and relation['explicitClaim'], 'Role requires an explicit Japanese source claim')
        require(all(sources[r['sourceId']]['scope']=='Japanese' and sources[r['sourceId']]['redistributable'] and sources[r['sourceId']]['license'] in LICENSES and relation['type'] in sources[r['sourceId']]['permittedRoles'] for r in relation['evidenceRefs']), 'Source not cleared for this role')
        if relation['type']=='phonetic-relationship':
            require(relation['targetReadings'] and relation['componentReadings'], 'Missing pinned Japanese readings')
            target=resolver.nodes[relation['subject']]
            components=[n for n in resolver.nodes.values() if n.get('character')==relation['object'] and n.get('onyomi')]
            require(all(r in target.get('onyomi',[]) for r in relation['targetReadings']), 'Unlisted target reading')
            require(any(all(r in n['onyomi'] for r in relation['componentReadings']) for n in components), 'Unlisted component reading')
            require(bool(set(relation['targetReadings']) & set(relation['componentReadings'])), 'No literal On overlap')
            matches=[r for r in resolver.dossier(relation['subject'])['components'] if r['occurrenceId']==relation['occurrenceId']]
            require(len(matches)==1 and matches[0]['character']==relation['object'] and not matches[0]['partial'],'Phonetic reference lacks full contextual occurrence')
            require(all(relation[k]==matches[0][k] for k in ['glyphId','sourceGroupIds','partial','variant']),'Phonetic context/flags drift')

ITEM_KEYS = 'id revision nodeId textVi kind labelVi origin transformation sourceRefs sourceChangeVi anchorSpans relationships review classification shapeLinkVi shapeReview imageExceptionVi limitationsVi japaneseCompatibility supersedes derivation'
def validate_item(item, resolver, sources, originals, allowed_levels=('N5', 'N4')):
    exact(item, ITEM_KEYS, 'mnemonic revision')
    allowed_set = set(allowed_levels)
    require(item['nodeId'] in resolver.nodes and resolver.nodes[item['nodeId']].get('jlptLevel') in allowed_set, 'Pilot curation is N5/N4 only' if allowed_set <= {'N5', 'N4'} else 'Item outside allowed N5/N4/N3 scope')
    require(type(item['revision']) is int and item['revision']>=1, 'Positive integer revision required')
    require(isinstance(item['textVi'],str) and bool(item['textVi'].strip()), 'Empty mnemonic')
    require(all(isinstance(item[k],str) for k in ['labelVi','shapeLinkVi','imageExceptionVi','limitationsVi','sourceChangeVi']) and bool(item['labelVi'].strip()) and bool(item['sourceChangeVi'].strip()),'Invalid editorial text/change notice fields')
    require(all(isinstance(item[k],list) for k in ['sourceRefs','anchorSpans','relationships']),'Invalid editorial arrays')
    if item['id'] in originals:
        require(item['textVi']==originals[item['id']]['textVi'] and item['nodeId']==originals[item['id']]['nodeId'] and item['revision']>1, 'Legacy original is immutable')
    else: require(item['id']==candidate_id(item['nodeId'],item['textVi']), 'New prose requires a new content-derived ID')
    require(item['kind'] in {'mnemonic-association','visual-association','hanviet-association','structured-learning-hint'}, 'Unknown mnemonic kind')
    require(item['origin'] in {'retained-project','deterministic-format','licensed-external','human-editorial','assistant-editorial'}, 'Unknown origin')
    exact(item['review'], 'status authority reviewer date decisionRef rationaleVi', 'review')
    review=item['review'];require(review['status'] in STATUSES and review['authority'] in {'assistant-screening','owner'}, 'Invalid review disposition')
    require(all(isinstance(review[k],str) for k in ['reviewer','date','decisionRef','rationaleVi']),'Invalid review fields')
    require(review['reviewer'] and re.fullmatch(r'\d{4}-\d{2}-\d{2}',review['date']) and review['rationaleVi'], 'Incomplete review record')
    if review['status']=='approved': require(review['authority']=='owner' and bool(review['decisionRef']), 'Approval requires explicit owner decision, never a heuristic')
    require(item['classification'] in {'component-association','shape-image','meaning-hint'}, 'Classification required')
    require(item['sourceRefs'], 'Missing provenance')
    for ref in item['sourceRefs']: validate_source_ref(ref,sources)
    excerpts=[(ref,sources[ref['sourceId']]['exactTexts'][ref['locator']]) for ref in item['sourceRefs'] if ref['locator'] in sources[ref['sourceId']]['exactTexts']]
    changed=[(ref,excerpt) for ref,excerpt in excerpts if excerpt['textVi']!=item['textVi']]
    if changed or item['derivation'] is not None:
        d=item['derivation'];exact(d,'sourceRef originalTextSha256 modificationsVi','derived association')
        require(d['sourceRef'] in item['sourceRefs'] and isinstance(d['modificationsVi'],str) and bool(d['modificationsVi'].strip()),'Derivative needs unchanged source attribution and modification notice')
        source=sources[d['sourceRef']['sourceId']];excerpt=source['exactTexts'].get(d['sourceRef']['locator'])
        require(excerpt and d['originalTextSha256']==digest(excerpt['textVi'].encode('utf8')) and item['textVi']!=excerpt['textVi'],'Derivative must link exact unchanged source text')
        require(item['id']==candidate_id(item['nodeId'],item['textVi']) and item['origin'] in {'human-editorial','assistant-editorial','deterministic-format'},'Changed source needs a separate derived identity/origin')
        require(all(ref==d['sourceRef'] for ref,_ in changed),'Derivative has unrecorded modified source')
    if item['origin']=='retained-project' and item['id'] not in originals:
        require(any(sources[r['sourceId']]['exactTexts'].get(r['locator'])=={'character':resolver.nodes[item['nodeId']]['character'],'textVi':item['textVi']} for r in item['sourceRefs']),'Retained text differs from its locked project excerpt')
    if item['origin']=='licensed-external':
        require(all(sources[r['sourceId']]['redistributable'] and sources[r['sourceId']]['license'] in LICENSES for r in item['sourceRefs']), 'External license gate')
        require(item['japaneseCompatibility'] and item['limitationsVi'], 'Japanese compatibility and limitations required')
        require(any(sources[r['sourceId']]['exactTexts'].get(r['locator'])=={'character':resolver.nodes[item['nodeId']]['character'],'textVi':item['textVi']} for r in item['sourceRefs']), 'External text/locator/character differs from locked source excerpt')
    if item['transformation'] is not None:
        t=item['transformation'];exact(t,'baseId baseRevision ruleVersion operations','format transform')
        require(t['baseId'] in originals and t['baseRevision']==1 and t['ruleVersion']=='nfc-whitespace-v1', 'Unknown format base/rules')
        require(item['textVi']==format_preview(originals[t['baseId']]['textVi']), 'Formatting changed prose or inserted an anchor')
    dossier=resolver.dossier(item['nodeId']);occ={r['occurrenceId']:r for r in dossier['components']}
    for anchor in item['anchorSpans']:
        exact(anchor,'startCodepoint endCodepoint conceptVi character referenceKind evidenceRefs occurrenceIds','anchor')
        start,end=anchor['startCodepoint'],anchor['endCodepoint'];require(type(start) is int and type(end) is int and 0<=start<end<=len(item['textVi']), 'Invalid Unicode codepoint span')
        require(isinstance(anchor['character'],str) and len(anchor['character'])==1 and isinstance(anchor['conceptVi'],str) and bool(anchor['conceptVi'].strip()),'One physical Unicode character and concept required')
        require(isinstance(anchor['evidenceRefs'],list) and anchor['evidenceRefs'] and isinstance(anchor['occurrenceIds'],list) and len(set(anchor['occurrenceIds']))==len(anchor['occurrenceIds']),'Invalid anchor evidence/occurrences')
        require(item['textVi'][start:end]==anchor['conceptVi']+' ('+anchor['character']+')', 'Reviewed concept/parenthesized anchor mismatch')
        require(anchor['referenceKind'] in {'target','physical-component','mnemonic-association'}, 'Anchor type')
        for ref in anchor['evidenceRefs']: validate_source_ref(ref,sources)
        if anchor['referenceKind']=='target': require(anchor['character']==dossier['character'] and not anchor['occurrenceIds'], 'Target anchor identity')
        else:
            require(anchor['occurrenceIds'] and anchor['evidenceRefs'], 'Component anchor needs contextual evidence')
            for oid in anchor['occurrenceIds']:
                require(oid in occ and not occ[oid]['partial'] and occ[oid]['character']==anchor['character'], 'Partial, variant-label substitution or cross-glyph anchor')
                require({'sourceId':occ[oid]['sourceId'],'locator':occ[oid]['evidenceLocator']} in anchor['evidenceRefs'],'Anchor citation mismatch')
    if item['origin']=='licensed-external':
        c=item['japaneseCompatibility'];exact(c,'nodeId glyphId meaningVi physicalOccurrenceIds sourceMeaningTransferAllowed','Japanese scope check')
        require(c['nodeId']==item['nodeId'] and c['glyphId']==dossier['glyphId'] and c['meaningVi']==dossier['meaningVi'] and c['sourceMeaningTransferAllowed'] is False,'Chinese meaning/identity transfer is forbidden')
        require(c['physicalOccurrenceIds']==[oid for a in item['anchorSpans'] for oid in a['occurrenceIds']],'Japanese physical compatibility drift')
    if item['supersedes'] is not None:
        exact(item['supersedes'],'id revision','supersedes')
        require(type(item['supersedes']['revision']) is int and item['supersedes']['revision']>=1,'Invalid superseded revision')
    if item['shapeReview'] is not None:
        sr=item['shapeReview'];exact(sr,'status authority reviewer date decisionRef coverage reconstructionVi usefulAnchorOccurrenceIds featureStrokeIds imageBasis','shape review')
        require(sr['status'] in {'candidate','accepted','needs-evidence'} and sr['authority'] in {'assistant-screening','owner'} and sr['coverage'] in {'sufficient','limited','unknown'},'Invalid shape review status/coverage')
        require(all(isinstance(sr[k],str) for k in ['reviewer','date','decisionRef','reconstructionVi','imageBasis']) and sr['reviewer'] and re.fullmatch(r'\d{4}-\d{2}-\d{2}',sr['date']),'Incomplete shape review')
        require(all(isinstance(sr[k],list) and len(set(sr[k]))==len(sr[k]) for k in ['usefulAnchorOccurrenceIds','featureStrokeIds']),'Invalid useful shape evidence')
        anchored={oid for a in item['anchorSpans'] if a['referenceKind']!='target' for oid in a['occurrenceIds']}
        require(set(sr['usefulAnchorOccurrenceIds'])<=anchored,'Useful shape anchor must be an explicitly annotated full contextual component')
        glyph=resolver.glyphs.get(item['nodeId']);stroke_ids={s['id'] for s in glyph['strokes']} if glyph else set()
        require(set(sr['featureStrokeIds'])<=stroke_ids,'Shape feature stroke outside selected glyph')
        if sr['status']=='accepted':require(sr['authority']=='owner' and sr['decisionRef'],'Shape usefulness requires an explicit owner decision')
    for relation in item['relationships']: validate_relationship(relation,resolver,sources)
    if review['status']=='approved': require(all(sources[r['sourceId']]['redistributable'] for r in item['sourceRefs']), 'Uncleared source cannot be published')

def primary_eligible(item, character, resolver=None, publishing=False):
    def concept(anchor):
        start,end=anchor.get('startCodepoint'),anchor.get('endCodepoint');value=anchor.get('conceptVi','')
        return (isinstance(value,str) and bool(re.search(r'[A-Za-zÀ-ỹĐđ]',value)) and not re.search(r'[\u2e80-\u2fff\u3400-\u9fff\uf900-\ufaff\U00020000-\U0003ffff()]',value)
                and type(start) is int and type(end) is int and 0<=start<end<=len(item['textVi']) and item['textVi'][start:end]==value+' ('+anchor.get('character','')+')')
    anchors=item['anchorSpans'];sr=item.get('shapeReview')
    if item['classification']=='meaning-hint' or not item['shapeLinkVi'] or not sr:return False
    if not any(a['referenceKind']=='target' and a['character']==character and concept(a) for a in anchors):return False
    if sr['coverage']!='sufficient' or not sr['reconstructionVi'].strip():return False
    if publishing and not (sr['status']=='accepted' and sr['authority']=='owner' and sr['decisionRef']):return False
    if item['classification']=='component-association':
        useful=set(sr['usefulAnchorOccurrenceIds'])
        if not useful:return False
        eligible={oid for a in anchors if a['referenceKind']!='target' and concept(a) for oid in a['occurrenceIds']}
        if not useful<=eligible:return False
        if resolver:
            occurrences={o['occurrenceId']:o for o in resolver.dossier(item['nodeId'])['components']}
            if not all(oid in occurrences and not occurrences[oid]['partial'] and occurrences[oid]['strokeIds'] for oid in useful):return False
        return True
    if item['classification']!='shape-image' or not item['imageExceptionVi'].strip() or not sr['featureStrokeIds']:return False
    if sr['imageBasis'] not in {'simple-glyph','no-useful-decomposition'}:return False
    if resolver:
        d=resolver.dossier(item['nodeId']);glyph=resolver.glyphs.get(item['nodeId'])
        if not glyph:return False
        if sr['imageBasis']=='simple-glyph' and len(glyph['strokes'])>6:return False
        if sr['imageBasis']=='no-useful-decomposition' and any(not o['partial'] and o['meaningVi'] for o in d['components']):return False
    return True

def select_candidate_pipeline(character, revisions, structured_hints):
    """Ordered screening over explicit editorial evidence; never confers approval."""
    ready=[r for r in revisions if r['review']['status'] in {'candidate','approved'} and primary_eligible(r,character)]
    stages=[('retain',[r for r in ready if r['origin']=='retained-project' or any(s['sourceId']=='phase105a-pilot' for s in r['sourceRefs'])]),
            ('format',[r for r in ready if r['origin']=='deterministic-format' and r['transformation']]),
            ('licensed-reuse',[r for r in ready if r['origin']=='licensed-external'])]
    for stage,rows in stages:
        if rows:
            chosen=sorted(rows,key=lambda r:(r['review']['status']!='approved',r['id'],r['revision']))[0]
            return {'stage':stage,'candidateId':chosen['id'],'automaticApproval':False,'publicationRequiresOwnerDecision':True}
    return {'stage':'structured-hint' if structured_hints else 'editorial','candidateId':None,'automaticApproval':False,'publicationRequiresOwnerDecision':True}

def register_source_map(extra_sources, sources):
    """Validate and register source metadata maps without modifying historical entries."""
    for sid, source in extra_sources.items():
        exact(source, 'url revision license attribution scope permittedRoles redistributable exactTexts files', 'editorial source')
        require(all(isinstance(source[k], str) and source[k] for k in ['url', 'revision', 'license', 'attribution', 'scope']) and isinstance(source['exactTexts'], dict) and isinstance(source['files'], dict) and isinstance(source['permittedRoles'], list), 'Invalid source schema')
        require(sid not in sources and bool(source['revision']) and bool(source['attribution']), 'Source identity/attribution collision')
        require(type(source['redistributable']) is bool and set(source['permittedRoles']) <= ROLES, 'Invalid source gates')
        if source['redistributable']:
            require(source['license'] in LICENSES, 'Uncleared redistribution license')
        require(all(re.fullmatch('[0-9a-f]{64}', v) for v in source['files'].values()), 'Source file checksum required')
        require(source['files'], 'Pinned source files required')
        require(all(isinstance(k, str) and k and isinstance(v, dict) and set(v) == {'character', 'textVi'} and isinstance(v['character'], str) and len(v['character']) == 1 and isinstance(v['textVi'], str) for k, v in source['exactTexts'].items()), 'Locked excerpt shape')
        sources[sid] = source


def load_enrichment_registry(root):
    """Load versioned multi-batch enrichment manifests pinned in data/mnemonic-enrichment-registry.json."""
    reg_path = Path(root) / 'data/mnemonic-enrichment-registry.json'
    if not reg_path.exists():
        return None, []
    reg = read(reg_path)
    exact(reg, 'schemaVersion baselineCommit activeCatalogVersion manifests', 'enrichment registry')
    require(reg['schemaVersion'] == 1 and reg['baselineCommit'] == BASELINE, 'Invalid enrichment registry schema/baseline')
    require(isinstance(reg['activeCatalogVersion'], str) and bool(re.fullmatch(r'[A-Za-z0-9.-]+', reg['activeCatalogVersion'])), 'Invalid activeCatalogVersion')
    require(isinstance(reg['manifests'], list), 'Invalid enrichment manifests list')
    seen_versions = set(); seen_paths = set(); loaded = []
    for entry in reg['manifests']:
        exact(entry, 'manifestVersion path sha256', 'enrichment registry entry')
        require(isinstance(entry['path'], str) and entry['path'].startswith('data/mnemonic-enrichment-batches/') and entry['path'].endswith('.json'), 'Invalid enrichment manifest path')
        require(entry['manifestVersion'] not in seen_versions and entry['path'] not in seen_paths, 'Duplicate enrichment manifest entry')
        seen_versions.add(entry['manifestVersion']); seen_paths.add(entry['path'])
        mpath = Path(root) / entry['path']
        require(mpath.exists(), 'Missing enrichment manifest: ' + entry['path'])
        require(file_hash(mpath) == entry['sha256'], 'Enrichment manifest checksum drift: ' + entry['manifestVersion'])
        manifest = read(mpath)
        require(manifest.get('manifestVersion') == entry['manifestVersion'], 'Manifest version mismatch: ' + entry['manifestVersion'])
        loaded.append(manifest)
    return reg['activeCatalogVersion'], loaded


def build_catalog(root, bundle, legacy, write=True, publication_decision=None, enrichment=None, use_registry=True):
    require(publication_decision is None or (write is False and isinstance(publication_decision,str) and bool(publication_decision.strip())),'Release preparation is explicit and read-only; an owner decision reference is required')
    root=Path(root);pack=read(root/'data/mnemonic-engine-curated.json');lock=read(root/'data/mnemonic-legacy-lock.json')
    exact(pack,'version catalogVersion baselineCommit seed samplePerLevel pilotNodeIds sources items preferences assessments relationshipAssertions','engine input')
    require(pack['version']==1 and pack['baselineCommit']==BASELINE, 'Unsupported catalog input/baseline')
    require(isinstance(pack['catalogVersion'],str) and re.fullmatch(r'[A-Za-z0-9.-]+',pack['catalogVersion']),'Invalid catalog version')
    require(all(isinstance(pack[k],dict) for k in ['sources','preferences','assessments']) and all(isinstance(pack[k],list) for k in ['items','pilotNodeIds','relationshipAssertions']),'Invalid input collections')
    require(lock=={'version':1,'baselineCommit':BASELINE,'kanji':2383,'variants':7149,'legacySha256':legacy_identity(legacy),'sourceRegistrySha256':digest(encoded(pack['sources']))}, 'Frozen legacy ID/order/text or pinned source registry drift')
    if enrichment is not None:
        registry_version = None
        manifests = enrichment if isinstance(enrichment, list) else [enrichment]
    elif use_registry:
        registry_version, manifests = load_enrichment_registry(root)
    else:
        registry_version, manifests = None, []
    seen_manifest_versions = set()
    for m in manifests:
        exact(m,'schemaVersion manifestVersion releaseCatalogVersion baselineCommit legacySha256 sourceRegistrySha256 scopeLevels batchNodeIds sources items preferences relationshipAssertions','enrichment manifest')
        require(m['schemaVersion']==1 and isinstance(m['manifestVersion'],str) and bool(re.fullmatch(r'[A-Za-z0-9.-]+',m['manifestVersion'])),'Invalid enrichment manifest version')
        require(m['manifestVersion'] not in seen_manifest_versions,'Duplicate enrichment manifest version')
        seen_manifest_versions.add(m['manifestVersion'])
        require(m['releaseCatalogVersion'] is None or (isinstance(m['releaseCatalogVersion'],str) and bool(re.fullmatch(r'[A-Za-z0-9.-]+',m['releaseCatalogVersion']))),'Invalid enrichment release version')
        require(m['baselineCommit']==BASELINE and m['legacySha256']==lock['legacySha256'],'Unsupported enrichment baseline/legacy')
        require(isinstance(m['sources'],dict) and m['sourceRegistrySha256']==digest(encoded(m['sources'])),'Enrichment source registry drift')
        require(isinstance(m['scopeLevels'],list) and m['scopeLevels'] and set(m['scopeLevels'])<={'N5','N4','N3'},'Enrichment scope must stay within N5/N4/N3')
        require(isinstance(m['batchNodeIds'],list) and len(set(m['batchNodeIds']))==len(m['batchNodeIds']),'Duplicate enrichment node')
        require(all(isinstance(m[k],list) for k in ['items','relationshipAssertions']) and isinstance(m['preferences'],dict),'Invalid enrichment collections')
    resolver=Resolver(bundle);sources={}
    for sid,source in bundle['sources'].items():
        sources[sid]={'url':source['url'],'revision':source['version'],'license':source['license'],'attribution':source.get('attribution',''), 'scope':'Japanese' if sid in {'kanjivg','kanjidic2'} else 'project-reference', 'permittedRoles':['physical-component'] if sid=='kanjivg' else [],'redistributable':True,'exactTexts':{}}
    sources['project-legacy']={'url':'data/enrichment-manifest.json','revision':file_hash(root/'data/enrichment-manifest.json'),'license':'CC-BY-SA-4.0','attribution':bundle['sources']['phase10.4-editorial']['attribution'],'scope':'project-association','permittedRoles':['mnemonic-association','hanviet-association'],'redistributable':True,'exactTexts':{}}
    register_source_map(pack['sources'], sources)
    nodes={};items={};originals={}
    base_curated=read(root/'data/mnemonics-curated.json')['records'];providers={}
    sources['legacy-curated']={**sources['project-legacy'],'url':'data/mnemonics-curated.json','revision':file_hash(root/'data/mnemonics-curated.json')}
    for batch in read(root/'data/enrichment-manifest.json')['batches']:
        if batch['kind']!='mnemonics':continue
        sid='legacy:'+batch['id'];sources[sid]={**sources['project-legacy'],'url':batch['path'],'revision':file_hash(root/batch['path'])}
        with (root/batch['path']).open(encoding='utf8',newline='') as stream:
            for line,row in enumerate(csv.DictReader(stream,delimiter='\t'),2):
                providers[row['character']]=(sid,line,row)
    for m in manifests:
        register_source_map(m['sources'], sources)
    for nid,entry in legacy['records'].items():
        nodes[nid]={'nodeId':nid,'preferredPrimaryId':None,'optionalHintIds':[],'legacyOrder':[v['id'] for v in entry['variants']]}
        for index,v in enumerate(entry['variants']):
            require(v['id'] not in originals,'Duplicate legacy ID')
            if nid in base_curated:
                require(base_curated[nid]['variants'][index]['textVi']==v['textVi'],'Legacy curated locator mismatch')
                provenance={'sourceId':'legacy-curated','locator':'records/'+nid+'/variants/'+str(index)}
            else:
                sid,line,row=providers[entry['character']];column={'component-story':'componentStory','visual-image':'visualImage','hanviet-vocab':'hanvietVocab'}[v['kind']]
                require(row[column]==v['textVi'],'Legacy batch locator mismatch')
                provenance={'sourceId':sid,'locator':'line '+str(line)+' / '+entry['character']+' / '+column}
            item={'id':v['id'],'revision':1,'nodeId':nid,'textVi':v['textVi'],'kind':{'component-story':'mnemonic-association','visual-image':'visual-association','hanviet-vocab':'hanviet-association'}[v['kind']],'labelVi':v['labelVi'],'origin':'retained-project','legacyIndex':index,'legacyKind':v['kind'],'sourceRefs':[provenance],
                'transformation':None,'sourceChangeVi':'Giữ nguyên văn bản legacy.','anchorSpans':[],'relationships':[],'classification':None,'shapeLinkVi':'','shapeReview':None,'imageExceptionVi':'','limitationsVi':'Bản legacy được bảo toàn; chưa được phê duyệt là primary shape-first.','japaneseCompatibility':None,'supersedes':None,'derivation':None,
                'review':{'status':'candidate','authority':'legacy-preservation','reviewer':'legacy-preservation, not quality approval','date':'2026-12-05','decisionRef':'','rationaleVi':'Giữ nguyên bản cũ, chưa phải phê duyệt chất lượng shape-first.'}}
            originals[v['id']]=item;items[v['id']]=[item]
    population=[r for r in bundle['records'] if r['jlptLevel'] in {'N5','N4'}]
    require(collections.Counter(r['jlptLevel'] for r in population)=={'N5':84,'N4':169},'Pilot population drift')
    require(type(pack['samplePerLevel']) is int and 1<=pack['samplePerLevel']<=15 and isinstance(pack['seed'],str) and pack['seed'],'Invalid stratified sample')
    sample=[r['id'] for level in ['N5','N4'] for r in sorted([r for r in population if r['jlptLevel']==level], key=lambda r:digest((pack['seed']+'\0'+r['id']).encode('utf8')))[:pack['samplePerLevel']]]
    pilot=pack['pilotNodeIds'];require(len(set(pilot))==len(pilot)<=30 and set(sample)<=set(pilot),'Pilot exceeds 30 or omits the fixed random sample')
    require(set(pilot)<={r['id'] for r in population},'Pilot outside N5/N4')
    require(set(pack['assessments'])==set(pilot),'Every pilot case needs an explicit editorial assessment')
    for nid,assessment in pack['assessments'].items():
        exact(assessment,'route candidateId reasonVi priorCalibration','pilot assessment')
        require(assessment['route'] in ROUTES and assessment['reasonVi'],'Pilot route/rationale')
    for item in pack['items']:
        require(item['nodeId'] in pilot,'Editorial item outside bounded pilot')
        validate_item(item,resolver,sources,originals)
        revisions=items.setdefault(item['id'],[])
        require(item['revision']==len(revisions)+1,'Revision must append without gaps/overwriting')
        if revisions:require(item['textVi']==revisions[0]['textVi'] and item['nodeId']==revisions[0]['nodeId'],'ID cannot be reassigned to new prose/node')
        revisions.append(item)
    enrichment_batch=set()
    for m in manifests:
        m_levels=set(m['scopeLevels'])
        allowed_m={r['id'] for r in bundle['records'] if r['jlptLevel'] in m_levels}
        mbatch=set(m['batchNodeIds'])
        require(mbatch<=allowed_m,'Enrichment node outside allowed scope')
        enrichment_batch|=mbatch
        for item in m['items']:
            require(item['nodeId'] in mbatch,'Enrichment item outside declared batch')
            validate_item(item,resolver,sources,originals,allowed_levels=m_levels)
            revisions=items.setdefault(item['id'],[])
            require(item['revision']==len(revisions)+1,'Revision must append without gaps/overwriting')
            if revisions:require(item['textVi']==revisions[0]['textVi'] and item['nodeId']==revisions[0]['nodeId'],'ID cannot be reassigned to new prose/node')
            revisions.append(item)
    all_relationships=list(pack['relationshipAssertions'])
    for relation in pack['relationshipAssertions']:
        require(relation['subject'] in {r['id'] for r in population},'Relationship rollout outside N5/N4')
        validate_relationship(relation,resolver,sources)
    for m in manifests:
        mbatch=set(m['batchNodeIds'])
        for relation in m['relationshipAssertions']:
            require(relation['subject'] in mbatch,'Enrichment relationship outside declared batch')
            validate_relationship(relation,resolver,sources)
        all_relationships.extend(m['relationshipAssertions'])
    for revisions in items.values():
        for item in revisions:
            if item['supersedes'] is not None and item['supersedes']['id'] in items:
                s=item['supersedes'];require(s['id'] in items and any(r['revision']==s['revision'] and r['nodeId']==item['nodeId'] for r in items[s['id']]),'Unknown/cross-node superseded original')
    approved={iid:rs[-1] for iid,rs in items.items() if rs[-1]['review']['status']=='approved'}
    by_node=collections.defaultdict(list)
    for revisions in items.values():by_node[revisions[-1]['nodeId']].append(revisions[-1])
    effective_preferences=copy.deepcopy(pack['preferences'])
    for m in manifests:
        mbatch=set(m['batchNodeIds'])
        for nid,pref in m['preferences'].items():
            require(nid in mbatch,'Enrichment preference outside declared batch')
            if nid in effective_preferences and effective_preferences[nid].get('preferredPrimaryId'):
                old_id=effective_preferences[nid]['preferredPrimaryId'];new_id=pref.get('preferredPrimaryId')
                require(new_id and new_id in items and items[new_id][-1]['supersedes'] is not None and items[new_id][-1]['supersedes']['id']==old_id,'Overwriting active pack preference requires explicit supersedes')
            effective_preferences[nid]=copy.deepcopy(pref)
    for nid,pref in effective_preferences.items():
        require(nid in pilot or nid in enrichment_batch,'Preference outside pilot or enrichment batch')
        exact(pref,'preferredPrimaryId optionalHintIds','publication preference')
        require(isinstance(pref['optionalHintIds'],list) and len(set(pref['optionalHintIds']))==len(pref['optionalHintIds']),'Duplicate optional hint')
        for iid in ([pref['preferredPrimaryId']] if pref['preferredPrimaryId'] else [])+pref['optionalHintIds']:
            require(iid in approved and approved[iid]['nodeId']==nid,'Unapproved/dangling/cross-node publication')
        if pref['preferredPrimaryId']:require(primary_eligible(approved[pref['preferredPrimaryId']],resolver.nodes[nid]['character'],resolver,True),'Meaning hint/insufficient shape evidence or target anchor cannot be primary')
        require(pref['preferredPrimaryId'] not in pref['optionalHintIds'],'Primary duplicated in optional hints')
        nodes[nid].update(pref)
    explicit_versions=[m['releaseCatalogVersion'] for m in manifests if m['releaseCatalogVersion']]
    effective_catalog_version=(explicit_versions[-1] if explicit_versions else (registry_version or pack['catalogVersion']))
    queue=[]
    for node in population:
        nid=node['id'];dossier=resolver.dossier(nid);assessment=pack['assessments'].get(nid)
        if assessment:require(assessment['candidateId'] in items and items[assessment['candidateId']][-1]['nodeId']==nid,'Assessment needs resolvable candidate')
        full=[o for o in dossier['components'] if not o['partial'] and o['meaningVi']]
        structured=[{'kind':'physical-component-hint','textVi':'Trong 「'+node['character']+'」 có nhóm 「'+o['character']+'」 — '+ '; '.join(o['meaningVi'])+'.','occurrenceId':o['occurrenceId'],'sourceId':o['sourceId'],'evidenceLocator':o['evidenceLocator'],'historicalEtymology':False} for o in full if o['character']]
        claims=[r for r in all_relationships if r['subject']==nid]
        for relation in claims:
            if relation['type']=='phonetic-relationship' and relation['status'] in {'source-claim','corroborated'}:
                structured.append({'kind':'phonetic-source-claim-hint','textVi':'Gợi âm theo nguồn: 「'+relation['object']+'」 và 「'+node['character']+'」 cùng có On '+ '・'.join(relation['targetReadings'])+'.','relationship':relation,'historicalEtymology':False,'semanticRoleInferred':False})
        queue.append({'nodeId':nid,'character':node['character'],'jlptLevel':node['jlptLevel'],'legacyIds':nodes[nid]['legacyOrder'],'reviewStatus':items[assessment['candidateId']][-1]['review']['status'] if assessment else 'candidate','reviewedForPilot':bool(assessment),'assessment':assessment,'proposedRoute':assessment['route'] if assessment else 'structured-hint' if structured else 'editorial','selectionPipeline':select_candidate_pipeline(node['character'],by_node[nid],structured),'formatPreviews':[{'baseId':iid,'textVi':format_preview(originals[iid]['textVi'])} for iid in nodes[nid]['legacyOrder'] if format_preview(originals[iid]['textVi'])!=originals[iid]['textVi']],'structuredHintCandidates':structured,'sourceClaimRelationships':claims,'dossier':dossier,'published':bool(nodes[nid]['preferredPrimaryId'] or nodes[nid]['optionalHintIds']),'automaticApproval':False})
    sample_rows=[r for r in queue if r['nodeId'] in sample]
    published_ids={iid for n in nodes.values() for iid in ([n['preferredPrimaryId']] if n['preferredPrimaryId'] else [])+n['optionalHintIds']}
    history=read(root/'data/mnemonic-publication-history.json');seal=read(root/'data/mnemonic-publication-seal.json');historical=publication.validate(history,seal)
    if publication_decision is not None:
        records={iid:{'item':approved[iid],'sources':{sid:sources[sid] for sid in publication.source_ids(approved[iid])}} for iid in sorted(published_ids-set(historical))}
        history,seal=publication.append_release(history,seal,effective_catalog_version,publication_decision,records,effective_preferences)
        historical=publication.validate(history,seal)
    if history['releases']:
        require(history['releases'][-1]['catalogVersion']==effective_catalog_version and history['releases'][-1]['preferences']==effective_preferences,'Defaults/hints change requires an explicit new publication release')
    for iid,record in historical.items():
        archived=record['item'];validate_item(archived,resolver,record['sources'],originals,allowed_levels=('N5','N4','N3'))
        require(iid not in originals or archived['textVi']==originals[iid]['textVi'],'Published legacy content changed')
        if iid in items:require(all(r['textVi']==archived['textVi'] and r['nodeId']==archived['nodeId'] for r in items[iid]),'Previously published identity changed')
    for revisions in items.values():
        for item in revisions:
            if item['supersedes'] is not None and item['supersedes']['id'] not in items:
                s=item['supersedes'];require(s['id'] in historical and historical[s['id']]['item']['revision']==s['revision'] and historical[s['id']]['item']['nodeId']==item['nodeId'],'Unknown historical superseded original')
    for iid in published_ids:
        require(iid in historical,'Active ID must first be recorded in explicit append-only publication history')
        require(historical[iid]['item']['textVi']==approved[iid]['textVi'] and historical[iid]['item']['nodeId']==approved[iid]['nodeId'],'Active publication identity changed')
    for nid,n in nodes.items():
        iid=n['preferredPrimaryId']
        if iid:require(primary_eligible(historical[iid]['item'],resolver.nodes[nid]['character'],resolver,True),'Archived primary snapshot lacks current shape/target gate')
    public={'schemaVersion':2,'catalogVersion':effective_catalog_version,'legacySha256':lock['legacySha256'],
        'nodes':{nid:n for nid,n in nodes.items() if n['preferredPrimaryId'] or n['optionalHintIds']},
        'items':{iid:historical[iid]['item'] for iid in sorted(published_ids)},
        'archive':{iid:historical[iid]['item'] for iid in sorted(set(historical)-published_ids)},
        'sourceSnapshots':{iid:{sid:{k:v for k,v in s.items() if k!='exactTexts'} for sid,s in historical[iid]['sources'].items()} for iid in sorted(historical)},
        'firstPublishedVersion':{iid:historical[iid]['firstPublishedVersion'] for iid in sorted(historical)},'sources':{}}
    catalog={'schemaVersion':1,'catalogVersion':effective_catalog_version,'legacySha256':lock['legacySha256'],'baselineCommit':BASELINE,'nodes':nodes,'items':items,'sources':sources,'relationships':all_relationships,'previouslyPublishedIds':sorted(historical)}
    report={'schemaVersion':1,'seed':pack['seed'],'samplingMethod':'Lowest SHA256(seed + NUL + nodeId), separately within each canonical level; fixed before editorial screening','samplePerLevel':pack['samplePerLevel'],'sampleNodeIds':sample,'pilotNodeIds':pilot,'pilotKanji':len(pilot),'population':{'N5':84,'N4':169},'sampleRoutingCounts':{k:sum(r['proposedRoute']==k for r in sample_rows) for k in sorted(ROUTES)},'pilotRoutingCounts':{k:sum(pack['assessments'][nid]['route']==k for nid in pilot) for k in sorted(ROUTES)},'reviewDispositionCounts':dict(sorted(collections.Counter(items[pack['assessments'][nid]['candidateId']][-1]['review']['status'] for nid in pilot).items())),'publishedPrimaryCount':sum(bool(pack['preferences'].get(nid,{}).get('preferredPrimaryId')) for nid in nodes),'externalLlmApiCalls':0,'newAssistantNarrativeProse':0,'populationTokenSavingsEstimate':None,'qualification':'Routing is assistant screening, not owner approval or measured learning quality. No extrapolation from this small sample. Existing research prose is reused with attribution; no mass prose generation.'}
    result={'catalog':catalog,'published':public,'queue':{'schemaVersion':1,'catalogVersion':effective_catalog_version,'legacySha256':lock['legacySha256'],'rows':queue},'pilot':report}
    if manifests:
        published_by_level=dict(sorted(collections.Counter(resolver.nodes[nid]['jlptLevel'] for nid,n in nodes.items() if n['preferredPrimaryId']).items()))
        enrichment_published=sum(bool(nodes[nid]['preferredPrimaryId']) for nid in enrichment_batch)
        result['enrichment']={'schemaVersion':1,'manifestVersions':[m['manifestVersion'] for m in manifests],'manifestVersion':manifests[-1]['manifestVersion'],'releaseCatalogVersion':effective_catalog_version,'activeCatalogVersion':effective_catalog_version,'scopeLevels':sorted({lvl for m in manifests for lvl in m['scopeLevels']}),'batchNodeCount':len(enrichment_batch),'itemCount':sum(len(m['items']) for m in manifests),'relationshipCount':sum(len(m['relationshipAssertions']) for m in manifests),'sourceRegistrySha256':[m['sourceRegistrySha256'] for m in manifests] if len(manifests)>1 else manifests[0]['sourceRegistrySha256'],'publishedPrimaryCount':enrichment_published,'enrichmentPublishedPrimaryCount':enrichment_published,'totalPublishedPrimaryCount':len(published_ids),'publishedByLevel':published_by_level}
    if publication_decision is not None:result['publicationPreparation']={'history':history,'seal':seal,'status':'PROPOSED INPUTS ONLY; owner must review and persist before release'}
    if write:
        for key,name in [('catalog','mnemonic-catalog'),('published','mnemonic-published'),('queue','mnemonic-review-queue'),('pilot','mnemonic-pilot')]:
            (root/'data'/ (name+'.json')).write_bytes(encoded(result[key])+b'\n')
    return result

if __name__=='__main__':
    import argparse
    from mnemonic_data import load_mnemonic_variants
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--check',action='store_true');parser.add_argument('--review',metavar='CHARACTER');parser.add_argument('--enrichment',metavar='PATH',action='append');args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    if args.review:
        require(len(args.review)==1,'Review one exact Unicode character, without variant substitution')
        catalog=read(root/'data/mnemonic-catalog.json');queue=read(root/'data/mnemonic-review-queue.json')
        rows=[r for r in queue['rows'] if r['character']==args.review];require(len(rows)==1,'No N5/N4 review row for this exact literal')
        row=rows[0];ids=list(dict.fromkeys(row['legacyIds']+([row['assessment']['candidateId']] if row['assessment'] else [])))
        print(json.dumps({'queueRow':row,'revisions':{i:catalog['items'][i] for i in ids}},ensure_ascii=False,indent=2));raise SystemExit(0)
    if args.enrichment:
        require(args.check,'--enrichment validation requires --check (read-only)')
    bundle=read(root/'data/kanji.json');legacy=load_mnemonic_variants(root,bundle)
    enrichment=[read(p) for p in args.enrichment] if args.enrichment else None
    result=build_catalog(root,bundle,legacy,write=not args.check,enrichment=enrichment,use_registry=(enrichment is None))
    if args.check and enrichment is None:
        for key,name in [('catalog','mnemonic-catalog'),('published','mnemonic-published'),('queue','mnemonic-review-queue'),('pilot','mnemonic-pilot')]:
            require((root/'data'/(name+'.json')).read_bytes()==encoded(result[key])+b'\n','Generated catalog drift: '+name)
    out={'status':'PASS','legacyIds':7149,'queue':253,'pilot':result['pilot']['pilotKanji'],'publishedPrimary':len(result['published']['items']),'pilotPublishedPrimary':result['pilot']['publishedPrimaryCount'],'catalogVersion':result['published']['catalogVersion']}
    if result.get('enrichment'):
        e=result['enrichment']
        out.update({'enrichmentManifest':e['manifestVersion'],'enrichmentManifests':e['manifestVersions'],'enrichmentNodes':e['batchNodeCount'],'enrichmentItems':e['itemCount'],'enrichmentPublishedPrimary':e['publishedPrimaryCount'],'publishedByLevel':e['publishedByLevel']})
    print(json.dumps(out,ensure_ascii=False))
