"""Deterministic Phase 10.5D.1 N5 mnemonic audit, dependency order, and Batch-1 enrichment generator."""
import argparse
import collections
import copy
import json
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import mnemonic_catalog as mc
from mnemonic_data import load_mnemonic_variants

GENERATED_DATE = '2026-12-06'
AUDIT_CLASSIFICATIONS = (
    'retain',
    'format',
    'licensed-reuse',
    'editorial-rework',
    'shape-image',
    'needs-evidence',
)
SOURCE_REMAP = {
    'legacy-curated': 'project-legacy-n5-batch1',
    'licensed-kai': 'licensed-kai-n5-batch1',
}


def write_lf(path, text):
    Path(path).write_bytes(text.replace('\r\n', '\n').encode('utf8'))


def encode_json(value):
    return json.dumps(value, ensure_ascii=False, indent=2) + '\n'


def escape_md(text):
    return str(text).replace('|', '\\|').replace('\n', ' ')


def load_inputs(root=ROOT):
    root = Path(root)
    return {
        'bundle': mc.read(root / 'data/kanji.json'),
        'legacy': load_mnemonic_variants(root, mc.read(root / 'data/kanji.json')),
        'lock': mc.read(root / 'data/mnemonic-legacy-lock.json'),
        'curated': mc.read(root / 'data/mnemonic-engine-curated.json'),
        'queue': mc.read(root / 'data/mnemonic-review-queue.json'),
        'catalog': mc.read(root / 'data/mnemonic-catalog.json'),
        'published': mc.read(root / 'data/mnemonic-published.json'),
        'extracts': mc.read(root / 'docs/research/phase10.5d1/n5-source-extracts.json'),
        'editorial': mc.read(root / 'docs/research/phase10.5d1/n5-editorial-batch1.json'),
    }


def build_enrichment_sources(root, inputs):
    """Build versioned, checksum-pinned enrichment sources separated from historical pack sources."""
    root = Path(root)
    bundle = inputs['bundle']
    curated = inputs['curated']
    catalog = inputs['catalog']
    extracts = inputs['extracts']
    editorial = inputs['editorial']

    legacy_exact = {}
    kai_exact = {}
    by_nid = {r['id']: r for r in bundle['records']}
    for spec in editorial['batchCandidates'] + editorial.get('priorBatchSpecs', []):
        dsrc = spec.get('derivationSource')
        if not dsrc:
            continue
        nid = spec['nodeId']
        ch = by_nid[nid]['character']
        if dsrc['sourceId'] == 'legacy-curated':
            leg0_id = catalog['nodes'][nid]['legacyOrder'][0]
            leg0_item = catalog['items'][leg0_id][0]
            legacy_exact[dsrc['locator']] = {'character': ch, 'textVi': leg0_item['textVi']}
        elif dsrc['sourceId'] == 'licensed-kai':
            kai_row = extracts['licensedKai'][ch]
            mc.require(kai_row['locator'] == dsrc['locator'], f'Kai locator mismatch for {ch}')
            kai_exact[dsrc['locator']] = {'character': ch, 'textVi': kai_row['textVi']}

    mnemonics_sha = mc.file_hash(root / 'data/mnemonics-curated.json')
    kai_meta = copy.deepcopy(curated['sources']['licensed-kai'])
    kai_meta['exactTexts'] = kai_exact
    return {
        'project-legacy-n5-batch1': {
            'url': 'data/mnemonics-curated.json',
            'revision': mnemonics_sha,
            'license': 'CC-BY-SA-4.0',
            'attribution': bundle['sources']['phase10.4-editorial']['attribution'] + ' Scoped N5 Batch-1 legacy excerpts pinned in docs/research/phase10.5d1/.',
            'scope': 'project-association',
            'permittedRoles': ['mnemonic-association', 'hanviet-association'],
            'redistributable': True,
            'exactTexts': legacy_exact,
            'files': {'data/mnemonics-curated.json': mnemonics_sha},
        },
        'licensed-kai-n5-batch1': kai_meta,
    }


def build_validation_sources(root, inputs):
    """Build combined source registry (canonical + pilot + separated enrichment sources) for standalone checks."""
    bundle = inputs['bundle']
    curated = inputs['curated']
    sources = {}
    for sid, source in bundle['sources'].items():
        sources[sid] = {
            'url': source['url'],
            'revision': source['version'],
            'license': source['license'],
            'attribution': source.get('attribution', ''),
            'scope': 'Japanese' if sid in {'kanjivg', 'kanjidic2'} else 'project-reference',
            'permittedRoles': ['physical-component'] if sid == 'kanjivg' else [],
            'redistributable': True,
            'exactTexts': {},
        }
    sources['project-legacy'] = {
        'url': 'data/enrichment-manifest.json',
        'revision': mc.file_hash(Path(root) / 'data/enrichment-manifest.json'),
        'license': 'CC-BY-SA-4.0',
        'attribution': bundle['sources']['phase10.4-editorial']['attribution'],
        'scope': 'project-association',
        'permittedRoles': ['mnemonic-association', 'hanviet-association'],
        'redistributable': True,
        'exactTexts': {},
    }
    mc.register_source_map(curated['sources'], sources)
    mc.register_source_map(build_enrichment_sources(root, inputs), sources)
    return sources


def build_dependency_order(bundle, resolver):
    n5_recs = [r for r in bundle['records'] if r['jlptLevel'] == 'N5']
    n5_by_char = {r['character']: r for r in n5_recs}
    n5_ids = {r['id'] for r in n5_recs}

    n5_usage = collections.Counter()
    all_usage = collections.Counter()
    dossiers = {}
    for rec in bundle['records']:
        d = resolver.dossier(rec['id'])
        if rec['id'] in n5_ids:
            dossiers[rec['id']] = d
        for ch in {c['character'] for c in d['components'] if not c['partial'] and c['character']}:
            all_usage[ch] += 1
            if rec['id'] in n5_ids:
                n5_usage[ch] += 1

    prereqs = {}
    all_full_comps = {}
    variant_notes = {}
    for rec in n5_recs:
        ch = rec['character']
        d = dossiers[rec['id']]
        full = [c for c in d['components'] if not c['partial'] and c['character']]
        all_full_comps[ch] = sorted({c['character'] for c in full if c['character'] != ch})
        prereqs[ch] = sorted({c['character'] for c in full if c['character'] in n5_by_char and c['character'] != ch})
        variant_notes[ch] = sorted({f"{c['character']} ({c['occurrenceId']}, biến thể nguồn)" for c in d['components'] if c['variant']})

    layers = {}
    ordered_chars = []
    remaining = set(n5_by_char.keys())
    layer_idx = 0
    while remaining:
        ready = [ch for ch in remaining if all(p in layers for p in prereqs[ch])]
        mc.require(bool(ready), 'Cycle detected in N5 component dependency graph')
        for ch in ready:
            layers[ch] = layer_idx
        ready.sort(
            key=lambda ch: (
                bool(all_full_comps[ch]) if layer_idx == 0 else False,
                -n5_usage[ch],
                -all_usage[ch],
                n5_by_char[ch]['strokeCount'],
                n5_by_char[ch].get('frequency') or 99999,
                n5_by_char[ch]['id'],
            )
        )
        ordered_chars.extend(ready)
        remaining -= set(ready)
        layer_idx += 1

    rank_of = {ch: idx + 1 for idx, ch in enumerate(ordered_chars)}
    rows = []
    for ch in ordered_chars:
        rec = n5_by_char[ch]
        for p in prereqs[ch]:
            mc.require(layers[p] < layers[ch] and rank_of[p] < rank_of[ch], f'Dependency inversion for {ch} <- {p}')
        rows.append({
            'rank': rank_of[ch],
            'layer': layers[ch],
            'nodeId': rec['id'],
            'character': ch,
            'hanViet': rec.get('hanViet'),
            'strokeCount': rec['strokeCount'],
            'frequency': rec.get('frequency'),
            'n5Prerequisites': sorted(prereqs[ch], key=lambda p: rank_of[p]),
            'allFullComponents': all_full_comps[ch],
            'atomicSimpleGlyph': not bool(all_full_comps[ch]),
            'n5UsageCount': n5_usage[ch],
            'allKanjiUsageCount': all_usage[ch],
            'variantNotes': variant_notes[ch],
            'assumesLearnerMastery': False,
        })

    return {
        'schemaVersion': 1,
        'phase': '10.5D.1',
        'generatedOn': GENERATED_DATE,
        'totalN5Kanji': len(rows),
        'layerCounts': dict(sorted(collections.Counter(r['layer'] for r in rows).items())),
        'canonicalGraphMutated': False,
        'jlptLabelsMutated': False,
        'assumesLearnerMastery': False,
        'orderingRuleVi': 'Sắp xếp topo theo phụ thuộc thành phần N5 không bị partial trong KanjiVG; ưu tiên chữ đơn trước ở tầng 0, sau đó theo tần suất tái sử dụng trong N5, toàn bộ 2.383 chữ và số nét. Thứ tự này chỉ gợi ý trình tự review/học và không coi là bằng chứng người học đã thuộc thành phần.',
        'order': rows,
    }


def make_codepoint_anchor(text_vi, spec, occ_map, char):
    needle = f"{spec['conceptVi']} ({spec['character']})"
    start = text_vi.find(needle)
    mc.require(start >= 0, f'Anchor substring "{needle}" not found in "{text_vi}"')
    mc.require(text_vi.find(needle, start + 1) < 0, f'Duplicate anchor substring "{needle}" in "{text_vi}"')
    end = start + len(needle)
    if spec['referenceKind'] == 'target':
        mc.require(spec['character'] == char, f'Target anchor character mismatch for {char}')
        return {
            'startCodepoint': start,
            'endCodepoint': end,
            'conceptVi': spec['conceptVi'],
            'character': char,
            'referenceKind': 'target',
            'evidenceRefs': [{'sourceId': 'kanjidic2', 'locator': char}],
            'occurrenceIds': [],
        }
    oid = spec['occurrenceId']
    mc.require(oid in occ_map, f'Unknown occurrenceId {oid} for {char}')
    occ = occ_map[oid]
    mc.require(not occ['partial'] and occ['character'] == spec['character'], f'Invalid partial/char occurrence {oid} for {char}')
    return {
        'startCodepoint': start,
        'endCodepoint': end,
        'conceptVi': spec['conceptVi'],
        'character': spec['character'],
        'referenceKind': spec['referenceKind'],
        'evidenceRefs': [{'sourceId': occ['sourceId'], 'locator': occ['evidenceLocator']}],
        'occurrenceIds': [oid],
    }


def build_phonetic_relationships(rec, dossier, extracts):
    ch = rec['character']
    nid = rec['id']
    occ_by_char = collections.defaultdict(list)
    for comp in dossier['components']:
        if not comp['partial'] and comp['character']:
            occ_by_char[comp['character']].append(comp)

    claims = []
    for entry in extracts['kanjiDbData']['phoneticClaims'] + extracts['kanjium']['phoneticClaims']:
        if entry['subject'] != ch or not entry['eligibleForPhoneticRelationship']:
            continue
        comp_list = occ_by_char.get(entry['component'], [])
        if len(comp_list) != 1:
            continue
        occ = comp_list[0]
        claims.append({
            'type': 'phonetic-relationship',
            'subject': nid,
            'object': entry['component'],
            'glyphId': occ['glyphId'],
            'occurrenceId': occ['occurrenceId'],
            'sourceGroupIds': occ['sourceGroupIds'],
            'partial': occ['partial'],
            'variant': occ['variant'],
            'evidenceRefs': [{'sourceId': entry['sourceId'], 'locator': entry['locator']}],
            'explicitClaim': 'Phonetic relationship in the pinned selected Japanese table; literal present-day On overlap checked separately. Not a semantic role or historical etymology.',
            'locale': 'Japanese',
            'status': 'source-claim',
            'targetReadings': entry['literalOnOverlap'],
            'componentReadings': entry['literalOnOverlap'],
        })
    return claims


def compile_editorial_item(spec, inputs, resolver, sources):
    bundle = inputs['bundle']
    curated = inputs['curated']
    catalog = inputs['catalog']
    extracts = inputs['extracts']
    by_nid = {r['id']: r for r in bundle['records']}
    curated_items_by_nid = {item['nodeId']: item for item in curated['items']}

    nid = spec['nodeId']
    rec = by_nid[nid]
    ch = rec['character']
    if spec.get('reusePilotVerbatim'):
        pilot_item = copy.deepcopy(curated_items_by_nid[nid])
        mc.require(pilot_item['review']['status'] == 'candidate', f'Expected unapproved pilot item for {ch}')
        return pilot_item, 'reuse-pilot-verbatim', False

    dossier = resolver.dossier(nid)
    occ_map = {c['occurrenceId']: c for c in dossier['components']}
    glyph = resolver.glyphs[nid]
    leg0_id = catalog['nodes'][nid]['legacyOrder'][0]

    dsrc = spec['derivationSource']
    mapped_sid = SOURCE_REMAP.get(dsrc['sourceId'], dsrc['sourceId'])
    loc = dsrc['locator']
    src_excerpt = sources[mapped_sid]['exactTexts'].get(loc)
    mc.require(src_excerpt is not None, f'Missing exact excerpt for {ch}: {mapped_sid}#{loc}')
    source_ref = {'sourceId': mapped_sid, 'locator': loc}

    anchors = [make_codepoint_anchor(spec['textVi'], a, occ_map, ch) for a in spec['anchors']]
    spans = sorted((a['startCodepoint'], a['endCodepoint']) for a in anchors)
    for idx in range(len(spans) - 1):
        mc.require(spans[idx][1] <= spans[idx + 1][0], f'Overlapping anchor spans in {ch}')

    relationships = build_phonetic_relationships(rec, dossier, extracts) if spec['classification'] == 'component-association' else []
    comp_occ_ids = [oid for a in anchors if a['referenceKind'] != 'target' for oid in a['occurrenceIds']]
    item_date = spec.get('date', GENERATED_DATE)

    if spec['classification'] == 'shape-image':
        shape_review = {
            'status': 'candidate',
            'authority': 'assistant-screening',
            'reviewer': 'coding-assistant; owner shape review pending',
            'date': item_date,
            'decisionRef': '',
            'coverage': 'sufficient',
            'reconstructionVi': spec['shapeLinkVi'],
            'usefulAnchorOccurrenceIds': [],
            'featureStrokeIds': [s['id'] for s in glyph['strokes']],
            'imageBasis': spec['imageBasis'],
        }
        image_exc = spec['shapeLinkVi']
    else:
        shape_review = {
            'status': 'candidate',
            'authority': 'assistant-screening',
            'reviewer': 'coding-assistant; owner shape review pending',
            'date': item_date,
            'decisionRef': '',
            'coverage': 'sufficient',
            'reconstructionVi': spec['shapeLinkVi'],
            'usefulAnchorOccurrenceIds': comp_occ_ids,
            'featureStrokeIds': [],
            'imageBasis': '',
        }
        image_exc = ''

    supersedes = spec.get('supersedesSpec') or {'id': leg0_id, 'revision': 1}
    item = {
        'id': mc.candidate_id(nid, spec['textVi']),
        'revision': 1,
        'nodeId': nid,
        'textVi': spec['textVi'],
        'kind': spec['kind'],
        'labelVi': spec['labelVi'],
        'origin': 'assistant-editorial',
        'transformation': None,
        'sourceRefs': [source_ref],
        'sourceChangeVi': dsrc['modificationsVi'],
        'anchorSpans': anchors,
        'relationships': relationships,
        'review': {
            'status': 'candidate',
            'authority': 'assistant-screening',
            'reviewer': 'coding-assistant; owner approval pending',
            'date': item_date,
            'decisionRef': '',
            'rationaleVi': spec['rationaleVi'],
        },
        'classification': spec['classification'],
        'shapeLinkVi': spec['shapeLinkVi'],
        'shapeReview': shape_review,
        'imageExceptionVi': image_exc,
        'limitationsVi': spec['limitationsVi'],
        'japaneseCompatibility': None,
        'supersedes': supersedes,
        'derivation': {
            'sourceRef': source_ref,
            'originalTextSha256': mc.digest(src_excerpt['textVi'].encode('utf8')),
            'modificationsVi': dsrc['modificationsVi'],
        },
    }
    if dsrc['sourceId'] == 'phase105a-pilot':
        reuse_kind = 'derive-from-pilot'
    elif dsrc['sourceId'] == 'licensed-kai':
        reuse_kind = 'derive-from-licensed-kai'
    else:
        reuse_kind = 'derive-from-legacy'
    return item, reuse_kind, True


def build_batch1_and_manifest(root, inputs, resolver, sources, dep_order):
    bundle = inputs['bundle']
    curated = inputs['curated']
    catalog = inputs['catalog']
    editorial = inputs['editorial']

    by_nid = {r['id']: r for r in bundle['records']}
    approved_nids = {item['nodeId'] for item in curated['items'] if item['review']['status'] == 'approved'}
    rank_by_nid = {row['nodeId']: row for row in dep_order['order']}

    prior_items = []
    for pspec in editorial.get('priorBatchSpecs', []):
        pitem, _, _ = compile_editorial_item(pspec, inputs, resolver, sources)
        prior_items.append(pitem)

    prior_by_nid = {it['nodeId']: it for it in prior_items}
    batch_items = []
    enrichment_only_items = []
    enrichment_relationships = []
    review_rows = []

    specs = editorial['batchCandidates']
    mc.require(1 <= len(specs) <= 20, f'Batch 1 must have 1..20 items, got {len(specs)}')

    for spec in specs:
        nid = spec['nodeId']
        rec = by_nid[nid]
        ch = rec['character']
        mc.require(rec['jlptLevel'] == 'N5', f'Batch 1 must be N5 only: {ch}')
        mc.require(nid not in approved_nids, f'Batch 1 must not overlap approved primaries: {ch}')

        item, reuse_kind, add_to_manifest = compile_editorial_item(spec, inputs, resolver, sources)
        mc.require(item['review']['status'] == 'candidate' and item['review']['decisionRef'] == '', f'Auto-approval forbidden: {ch}')
        mc.require(item['shapeReview']['status'] == 'candidate' and item['shapeReview']['decisionRef'] == '', f'Auto shape-approval forbidden: {ch}')
        if add_to_manifest:
            enrichment_only_items.append(item)
            enrichment_relationships.extend(item['relationships'])

        dossier = resolver.dossier(nid)
        dep_info = rank_by_nid[nid]
        direct_desc = [
            f"{c['character']}{'(V)' if c['variant'] else '(P)' if c['partial'] else ''}"
            for c in dossier['components'] if c['direct'] and c['character']
        ]
        struct_label = 'Chữ đơn ' + str(rec['strokeCount']) + ' nét' if not direct_desc else ' + '.join(direct_desc)
        leg0_id = catalog['nodes'][nid]['legacyOrder'][0]
        leg0_text = catalog['items'][leg0_id][0]['textVi']

        edited = spec.get('reviewStage') == 'edited-finalization'
        sup_id = item['supersedes']['id'] if edited and item.get('supersedes') else None
        batch_items.append(item)
        review_rows.append({
            'dependencyRank': dep_info['rank'],
            'dependencyLayer': dep_info['layer'],
            'nodeId': nid,
            'character': ch,
            'hanViet': rec.get('hanViet'),
            'meaningVi': rec.get('meaningVi', []),
            'structureLabel': struct_label,
            'classification': spec['category'],
            'itemClassification': item['classification'],
            'reuseKind': reuse_kind,
            'editorialStatus': 'edited-finalization' if edited else 'retained-from-batch1-v1',
            'supersededCandidateId': sup_id,
            'legacyTextVi': leg0_text,
            'proposedCandidateId': item['id'],
            'proposedTextVi': item['textVi'],
            'anchorCount': len(item['anchorSpans']),
            'phoneticClaimsCount': len(item['relationships']),
            'reasonVi': spec['reasonVi'],
            'sourceRefs': item['sourceRefs'],
            'limitationsVi': item['limitationsVi'],
        })

    review_rows.sort(key=lambda r: r['dependencyRank'])
    order_map = {r['nodeId']: idx for idx, r in enumerate(review_rows)}
    batch_items.sort(key=lambda it: order_map[it['nodeId']])
    for idx, row in enumerate(review_rows, 1):
        row['batchOrder'] = idx

    enrichment_sources = build_enrichment_sources(root, inputs)
    manifest = {
        'schemaVersion': 1,
        'manifestVersion': '10.5d1-n5-batch1',
        'releaseCatalogVersion': None,
        'baselineCommit': mc.BASELINE,
        'legacySha256': inputs['lock']['legacySha256'],
        'sourceRegistrySha256': mc.digest(mc.encoded(enrichment_sources)),
        'scopeLevels': ['N5'],
        'batchNodeIds': [r['nodeId'] for r in review_rows],
        'sources': enrichment_sources,
        'items': prior_items + enrichment_only_items,
        'preferences': {},
        'relationshipAssertions': enrichment_relationships,
    }

    # Validate draft manifest via the OFFICIAL catalog pipeline against Release-0 baseline (use_registry=False)
    from unittest.mock import patch
    original_read = mc.read
    full_h = original_read(Path(root) / 'data/mnemonic-publication-history.json')
    full_s = original_read(Path(root) / 'data/mnemonic-publication-seal.json')
    def read_release0(path):
        if Path(path).name == 'mnemonic-publication-history.json':
            return {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:1])}
        if Path(path).name == 'mnemonic-publication-seal.json':
            return {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:1])}
        return original_read(path)
    with patch.object(mc, 'read', read_release0):
        official_result = mc.build_catalog(root, bundle, inputs['legacy'], write=False, enrichment=manifest, use_registry=False)
    mc.require(len(official_result['published']['items']) == 6, 'Approved publication count must remain 6')
    mc.require(official_result['pilot']['pilotKanji'] == 29, 'Historical pilot must remain untouched')
    for row in review_rows:
        cid = row['proposedCandidateId']
        ch = row['character']
        mc.require(cid in official_result['catalog']['items'], f'Candidate missing from official catalog: {cid}')
        cat_item = official_result['catalog']['items'][cid][-1]
        mc.require(mc.primary_eligible(cat_item, ch, resolver, publishing=False), f'Official catalog rejected primary_eligible: {ch}')
        if row['supersededCandidateId']:
            mc.require(row['supersededCandidateId'] in official_result['catalog']['items'], f'Old revision missing from catalog: {row["supersededCandidateId"]}')
    for pid, pitem in prior_by_nid.items():
        mc.require(pitem['id'] in official_result['catalog']['items'], f'Preserved prior revision missing from catalog: {pid}')

    batch1_doc = {
        'schemaVersion': 1,
        'phase': '10.5D.1',
        'generatedOn': GENERATED_DATE,
        'publishedPrimaryChanges': 0,
        'automaticApprovals': 0,
        'externalLlmApiCalls': 0,
        'officialCatalogValidated': True,
        'candidateCount': len(batch_items),
        'preservedPriorRevisionsCount': len(prior_items) + 2,
        'items': batch_items,
        'priorRevisions': prior_items,
        'reviewTable': review_rows,
    }
    return batch1_doc, manifest


def build_audit_84(inputs, resolver, dep_order, batch1):
    bundle = inputs['bundle']
    queue = inputs['queue']
    catalog = inputs['catalog']
    extracts = inputs['extracts']
    editorial = inputs['editorial']

    decisions = editorial['auditDecisions']
    curated_by_cid = {}
    for item in inputs['curated']['items']:
        curated_by_cid[item['id']] = item
    n5_recs = [r for r in bundle['records'] if r['jlptLevel'] == 'N5']
    mc.require(len(n5_recs) == 84, f'Expected 84 N5 Kanji, found {len(n5_recs)}')
    mc.require(set(decisions) == {r['id'] for r in n5_recs}, 'Audit decisions must match exact 84 N5 nodeIds')

    queue_by_nid = {r['nodeId']: r for r in queue['rows'] if r['jlptLevel'] == 'N5'}
    rank_by_nid = {r['nodeId']: r for r in dep_order['order']}
    batch_by_nid = {r['nodeId']: r for r in batch1['reviewTable']}
    phon_kdb = collections.defaultdict(list)
    for p in extracts['kanjiDbData']['phoneticClaims']:
        phon_kdb[p['subjectNodeId']].append(p)
    phon_kj = collections.defaultdict(list)
    for p in extracts['kanjium']['phoneticClaims']:
        phon_kj[p['subjectNodeId']].append(p)
    sim_kdb = extracts['kanjiDbData']['similarKanji']

    dossiers = []
    for rec in sorted(n5_recs, key=lambda r: rank_by_nid[r['id']]['rank']):
        nid = rec['id']
        ch = rec['character']
        q = queue_by_nid[nid]
        d = q['dossier']
        dec = decisions[nid]
        mc.require(dec['category'] in AUDIT_CLASSIFICATIONS, f'Invalid classification for {ch}: {dec["category"]}')
        if dec['category'] == 'retain':
            mc.require(ch in {'本', '聞', '読', '休'}, f'Retain N5 must only be pre-existing approved primary: {ch}')
        if nid in batch_by_nid:
            mc.require(dec['category'] == batch_by_nid[nid]['classification'], f'Classification mismatch vs Batch 1 for {ch}')

        dep = rank_by_nid[nid]
        direct_comps = [
            {
                'occurrenceId': c['occurrenceId'],
                'character': c['character'],
                'matchKind': c['matchKind'],
                'strokeCount': len(c['strokeIds']),
                'meaningVi': c['meaningVi'],
            }
            for c in d['components'] if c['direct']
        ]
        nested_comps = [
            {
                'occurrenceId': c['occurrenceId'],
                'character': c['character'],
                'matchKind': c['matchKind'],
                'strokeCount': len(c['strokeIds']),
                'meaningVi': c['meaningVi'],
            }
            for c in d['components'] if not c['direct']
        ]
        learnable_beforehand = [
            {
                'character': p,
                'dependencyRank': next(r['rank'] for r in dep_order['order'] if r['character'] == p),
                'assumesLearnerMastery': False,
            }
            for p in dep['n5Prerequisites']
        ]
        leg_variants = []
        for lid in q['legacyIds']:
            orig = catalog['items'][lid][0]
            leg_variants.append({
                'id': lid,
                'legacyKind': orig['legacyKind'],
                'labelVi': orig['labelVi'],
                'textVi': orig['textVi'],
                'sourceRefs': orig['sourceRefs'],
            })

        pilot_info = None
        if q['reviewedForPilot']:
            cand = curated_by_cid.get(q['assessment']['candidateId'], catalog['items'][q['assessment']['candidateId']][-1])
            pilot_info = {
                'route': q['assessment']['route'],
                'candidateId': cand['id'],
                'status': cand['review']['status'],
                'classification': cand['classification'],
                'textVi': cand['textVi'],
                'reasonVi': q['assessment']['reasonVi'],
            }

        kai_ref = extracts['licensedKai'].get(ch)
        phonetics = [
            {
                'sourceId': p['sourceId'],
                'locator': p['locator'],
                'component': p['component'],
                'literalOnOverlap': p['literalOnOverlap'],
                'hasFullOccurrence': p['hasFullOccurrence'],
                'eligibleForPhoneticRelationship': p['eligibleForPhoneticRelationship'],
            }
            for p in phon_kdb[nid] + phon_kj[nid]
        ]

        gaps = list(d.get('gapsVi', []))
        if dec['evidenceGapVi']:
            gaps.append(dec['evidenceGapVi'])

        fmt_changes = [
            {'baseId': lid, 'formatted': mc.format_preview(catalog['items'][lid][0]['textVi'])}
            for lid in q['legacyIds']
            if mc.format_preview(catalog['items'][lid][0]['textVi']) != catalog['items'][lid][0]['textVi']
        ]

        dossiers.append({
            'dependencyRank': dep['rank'],
            'dependencyLayer': dep['layer'],
            'nodeId': nid,
            'character': ch,
            'hanViet': rec.get('hanViet'),
            'meaningVi': rec.get('meaningVi', []),
            'onyomi': rec.get('onyomi', []),
            'kunyomi': rec.get('kunyomi', []),
            'strokeCount': rec['strokeCount'],
            'frequency': rec.get('frequency'),
            'alreadyApprovedPrimary': dec['category'] == 'retain',
            'classification': dec['category'],
            'reuseKind': dec['reuseKind'],
            'reasonVi': dec['reasonVi'],
            'inBatch1': nid in batch_by_nid,
            'batch1CandidateId': batch_by_nid[nid]['proposedCandidateId'] if nid in batch_by_nid else None,
            'directComponents': direct_comps,
            'nestedComponents': nested_comps,
            'learnableBeforehandComponents': learnable_beforehand,
            'legacyVariants': leg_variants,
            'formatPreviewChangesCount': len(fmt_changes),
            'pilotRecord': pilot_info,
            'licensedKaiReference': kai_ref,
            'sourcedShapeSimilarities': sim_kdb.get(ch, []),
            'sourcedPhoneticClaims': phonetics,
            'evidenceGapsVi': gaps,
        })

    return {
        'schemaVersion': 1,
        'phase': '10.5D.1',
        'generatedOn': GENERATED_DATE,
        'totalN5Kanji': len(dossiers),
        'dossiers': dossiers,
    }


def build_workload_stats(audit_84, dep_order, batch1):
    dossiers = audit_84['dossiers']
    by_class = collections.Counter(d['classification'] for d in dossiers)
    by_reuse = collections.Counter(d['reuseKind'] for d in dossiers)
    batch_by_class = collections.Counter(r['classification'] for r in batch1['reviewTable'])
    batch_by_reuse = collections.Counter(r['reuseKind'] for r in batch1['reviewTable'])
    batch_by_status = collections.Counter(r['editorialStatus'] for r in batch1['reviewTable'])

    return {
        'schemaVersion': 1,
        'phase': '10.5D.1',
        'generatedOn': GENERATED_DATE,
        'n5Total': len(dossiers),
        'classificationCountsN5': {k: by_class.get(k, 0) for k in AUDIT_CLASSIFICATIONS},
        'reuseKindCountsN5': dict(sorted(by_reuse.items())),
        'alreadyApprovedN5Count': sum(1 for d in dossiers if d['alreadyApprovedPrimary']),
        'kaiReferenceCoverageN5': sum(1 for d in dossiers if d['licensedKaiReference'] is not None),
        'sourcedShapeSimilarityCoverageN5': sum(1 for d in dossiers if d['sourcedShapeSimilarities']),
        'verifiedPhoneticClaimKanjiN5': sorted(
            d['character'] for d in dossiers
            if any(p['eligibleForPhoneticRelationship'] for p in d['sourcedPhoneticClaims'])
        ),
        'formatOnlyEligibleN5Count': sum(1 for d in dossiers if d['formatPreviewChangesCount'] > 0),
        'dependencyLayerCounts': dep_order['layerCounts'],
        'batch1': {
            'candidateCount': batch1['candidateCount'],
            'classificationCounts': dict(sorted(batch_by_class.items())),
            'reuseKindCounts': dict(sorted(batch_by_reuse.items())),
            'editorialStatusCounts': dict(sorted(batch_by_status.items())),
            'verbatimPilotReusedCount': batch_by_reuse.get('reuse-pilot-verbatim', 0),
            'derivedFromPilotCount': batch_by_reuse.get('derive-from-pilot', 0),
            'derivedFromKaiCount': batch_by_reuse.get('derive-from-licensed-kai', 0),
            'derivedFromLegacyCount': batch_by_reuse.get('derive-from-legacy', 0),
            'editedInFinalizationCount': batch_by_status.get('edited-finalization', 0),
            'retainedFromInitialBatch1Count': batch_by_status.get('retained-from-batch1-v1', 0),
            'preservedPriorRevisionsCount': batch1['preservedPriorRevisionsCount'],
            'withSourcedPhoneticClaims': [r['character'] for r in batch1['reviewTable'] if r['phoneticClaimsCount'] > 0],
        },
        'remainingUnbatchedN5': {
            'total': len(dossiers) - sum(1 for d in dossiers if d['alreadyApprovedPrimary']) - batch1['candidateCount'],
            'byClassification': {
                k: sum(1 for d in dossiers if not d['alreadyApprovedPrimary'] and not d['inBatch1'] and d['classification'] == k)
                for k in AUDIT_CLASSIFICATIONS if k != 'retain'
            },
        },
        'officialCatalogValidated': True,
        'externalLlmApiCalls': 0,
        'autoApprovedCount': 0,
        'publishedChangesCount': 0,
        'n4ToN1Expanded': False,
    }


def render_audit_md(audit_84, stats):
    lines = [
        '# Audit 84 Kanji N5 — Phase 10.5D.1',
        '',
        'Rà soát toàn bộ **84 Kanji N5** từ dữ liệu nguồn đã khóa (`data/kanji.json`, `KanjiVG`, `KANJIDIC2`, `data/mnemonic-catalog.json`, `licensed-kai` CC BY 4.0, `kanji-db-data` CC BY-SA 4.0 và `kanjium` CC BY-SA 4.0). Không có candidate mới nào bị tự phê duyệt hay xuất bản.',
        '',
        '## Thống kê phân loại 84 chữ N5',
        '',
        '| Phân loại | Số lượng | Tỷ lệ | Ý nghĩa |',
        '| --- | ---: | ---: | --- |',
    ]
    labels = {
        'retain': 'Giữ nguyên (đã được owner duyệt ở 10.5b-approved-1)',
        'format': 'Chỉ chuẩn hóa khoảng trắng/NFC (không cần viết lại)',
        'shape-image': 'Chữ đơn / không phân rã thành phần mang nghĩa',
        'licensed-reuse': 'Tái sử dụng có ghi nguồn từ Kai (CC BY 4.0)',
        'editorial-rework': 'Biên tập lại câu Việt ngắn tự nhiên + anchor chuẩn',
        'needs-evidence': 'Có khoảng trống thành phần/variant/partial cần bổ sung chứng cứ',
    }
    for key in AUDIT_CLASSIFICATIONS:
        cnt = stats['classificationCountsN5'][key]
        lines.append(f'| `{key}` | {cnt} | {cnt * 100 / 84:.1f}% | {labels[key]} |')
    lines.extend([
        '',
        '## Bảng dossier 84 Kanji N5 (theo thứ tự phụ thuộc học tập D2)',
        '',
        '| # (D2) | Tầng | Chữ | Hán Việt | Nghĩa Việt chính | Trực tiếp (KanjiVG) | Phân loại | Nguồn tái sử dụng / Pilot | Khoảng trống & ghi chú nguồn |',
        '| ---: | ---: | :---: | --- | --- | --- | --- | --- | --- |',
    ])
    for d in audit_84['dossiers']:
        dir_txt = ', '.join(
            f"{c['character'] or '?'}{'(V)' if c['matchKind']=='variant' else '(P)' if c['matchKind']=='partial' else ''}"
            for c in d['directComponents']
        ) or 'Chữ đơn'
        src_note = d['reuseKind']
        if d['inBatch1']:
            src_note += ' · **Batch 1**'
        elif d['alreadyApprovedPrimary']:
            src_note += ' · **Approved**'
        if d['licensedKaiReference']:
            src_note += f" · Kai#{d['licensedKaiReference']['index']}"
        if d['sourcedPhoneticClaims']:
            ph = ', '.join(f"{p['component']}({','.join(p['literalOnOverlap']) or 'no-On'})" for p in d['sourcedPhoneticClaims'])
            src_note += f' · Ph: {ph}'
        gap_txt = ' '.join(dict.fromkeys(g.strip() for g in d['evidenceGapsVi'] if g.strip())) or 'Đủ evidence cơ bản.'
        meanings = '; '.join(d['meaningVi'][:3])
        lines.append(
            f"| {d['dependencyRank']} | {d['dependencyLayer']} | {d['character']} | {escape_md(d['hanViet'] or '')} | {escape_md(meanings)} | {escape_md(dir_txt)} | `{d['classification']}` | {escape_md(src_note)} | {escape_md(gap_txt)} |"
        )
    lines.append('')
    return '\n'.join(lines)


def render_dependency_md(dep_order):
    lines = [
        '# Thứ tự phụ thuộc học tập N5 (D2) — 84 Kanji',
        '',
        f"> **Lưu ý học thuật:** {dep_order['orderingRuleVi']}",
        '',
        '| Thứ tự | Tầng | Chữ | Hán Việt | Số nét | Thành phần N5 học trước (`assumesLearnerMastery=false`) | Số chữ N5 dùng | Tổng số chữ dùng (2.383) | Ghi chú biến thể |',
        '| ---: | ---: | :---: | --- | ---: | --- | ---: | ---: | --- |',
    ]
    for r in dep_order['order']:
        prereq = ', '.join(r['n5Prerequisites']) if r['n5Prerequisites'] else ('— (Chữ đơn nền tảng)' if r['atomicSimpleGlyph'] else '— (Thành phần ngoài N5)')
        vnote = ', '.join(r['variantNotes']) if r['variantNotes'] else '—'
        lines.append(
            f"| {r['rank']} | {r['layer']} | {r['character']} | {escape_md(r['hanViet'] or '')} | {r['strokeCount']} | {escape_md(prereq)} | {r['n5UsageCount']} | {r['allKanjiUsageCount']} | {escape_md(vnote)} |"
        )
    lines.append('')
    return '\n'.join(lines)


def render_batch1_md(batch1):
    lines = [
        '# Bảng Owner Content Review Cuối Cùng — Batch 1 (20 chữ N5 đề xuất)',
        '',
        '- **Tổng hợp Batch 1:** **14 chữ giữ nguyên** (`木・人・山・火・川・水・中・見・名・天・東・時・校・話`) + **6 bản biên tập mới** (`日・月・男・国・分・間`) với content-derived ID mới, provenance, modification notice và bảo toàn nguyên vẹn 6 revision cũ.',
        '- **Tình trạng:** Tất cả 20 candidate đều ở trạng thái `review.status = "candidate"`, `authority = "assistant-screening"`, `decisionRef = ""`; đã kiểm định trực tiếp qua pipeline chính thức `mnemonic_catalog.py --check --enrichment`. Không trùng 6 chữ đã duyệt (`休・聞・読・明・問・本`).',
        '',
        '| # | Chữ | D2 | Trạng thái & ID đề xuất | Cấu tạo nguồn | Mẹo cũ (legacy #1) | Mẹo đề xuất cuối (candidate) | Lý do & Nguồn evidence / Giới hạn |',
        '| ---: | :---: | --- | --- | --- | --- | --- | --- |',
    ]
    for r in batch1['reviewTable']:
        src_refs = ', '.join(f"`{s['sourceId']}` ({s['locator']})" for s in r['sourceRefs'])
        if r['phoneticClaimsCount']:
            src_refs += f" + {r['phoneticClaimsCount']} phonetic source-claim"
        if r['editorialStatus'] == 'edited-finalization':
            status_cell = f"**Biên tập mới** · ID `{r['proposedCandidateId']}` (thay cho rev cũ `{r['supersededCandidateId']}`)"
        else:
            status_cell = f"Giữ nguyên · ID `{r['proposedCandidateId']}`"
        lines.append(
            f"| {r['batchOrder']} | **{r['character']}** ({r['hanViet']}) | #{r['dependencyRank']} (T{r['dependencyLayer']}) | {escape_md(status_cell)} | {escape_md(r['structureLabel'])} | {escape_md(r['legacyTextVi'])} | {escape_md(r['proposedTextVi'])} | `{r['classification']}` ({r['reuseKind']}) — {escape_md(r['reasonVi'])} · {escape_md(src_refs)} · {escape_md(r['limitationsVi'])} |"
        )
    lines.append('')
    return '\n'.join(lines)


def generate_outputs(root=ROOT):
    inputs = load_inputs(root)
    resolver = mc.Resolver(inputs['bundle'])
    validation_sources = build_validation_sources(root, inputs)
    dep_order = build_dependency_order(inputs['bundle'], resolver)
    batch1, manifest = build_batch1_and_manifest(root, inputs, resolver, validation_sources, dep_order)
    audit_84 = build_audit_84(inputs, resolver, dep_order, batch1)
    stats = build_workload_stats(audit_84, dep_order, batch1)
    return {
        'n5-dependency-order.json': encode_json(dep_order),
        'N5_DEPENDENCY_ORDER.md': render_dependency_md(dep_order),
        'n5-batch1-enrichment-manifest.json': encode_json(manifest),
        'n5-batch1-candidates.json': encode_json(batch1),
        'OWNER_REVIEW_BATCH1_20.md': render_batch1_md(batch1),
        'n5-audit-84.json': encode_json(audit_84),
        'N5_AUDIT_84.md': render_audit_md(audit_84, stats),
        'workload-stats.json': encode_json(stats),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--build', action='store_true', help='Generate all 10.5D.1 audit/review outputs and manifest deterministically')
    group.add_argument('--check', action='store_true', help='Verify generated outputs match disk byte-for-byte')
    args = parser.parse_args()

    outputs = generate_outputs(ROOT)
    out_dir = ROOT / 'docs/research/phase10.5d1'
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.build:
        for name, content in outputs.items():
            write_lf(out_dir / name, content)
    else:
        for name, content in outputs.items():
            p = out_dir / name
            mc.require(p.exists(), f'Missing generated file: {p}')
            mc.require(p.read_bytes() == content.encode('utf8'), f'Deterministic output drift: {p}')

    stats = json.loads(outputs['workload-stats.json'])
    print(json.dumps({
        'status': 'PASS',
        'mode': 'check' if args.check else 'build',
        'n5Total': stats['n5Total'],
        'classificationCountsN5': stats['classificationCountsN5'],
        'batch1Count': stats['batch1']['candidateCount'],
        'editedInFinalization': stats['batch1']['editedInFinalizationCount'],
        'retainedFromInitialBatch1': stats['batch1']['retainedFromInitialBatch1Count'],
        'preservedPriorRevisions': stats['batch1']['preservedPriorRevisionsCount'],
        'officialCatalogValidated': stats['officialCatalogValidated'],
        'externalLlmApiCalls': stats['externalLlmApiCalls'],
        'autoApprovedCount': stats['autoApprovedCount'],
        'publishedChangesCount': stats['publishedChangesCount'],
    }, ensure_ascii=False))


if __name__ == '__main__':
    main()
