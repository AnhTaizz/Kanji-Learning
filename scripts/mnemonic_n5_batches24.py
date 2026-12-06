"""Deterministic Phase 10.5D.1 N5 Batches 2-4 enrichment manifest and review generator."""
import argparse
import collections
import copy
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import mnemonic_catalog as mc
import mnemonic_n5_audit as na
from mnemonic_data import load_mnemonic_variants

GENERATED_DATE = '2026-12-06'


def build_batch_sources(root, inputs, specs, batch_tag):
    """Build checksum-pinned source registries isolated per batch manifest."""
    root = Path(root)
    bundle = inputs['bundle']
    curated = inputs['curated']
    catalog = inputs['catalog']
    extracts = inputs['extracts']
    by_nid = {r['id']: r for r in bundle['records']}

    legacy_exact = {}
    kai_exact = {}
    for spec in specs:
        dsrc = spec['derivationSource']
        nid = spec['nodeId']
        ch = by_nid[nid]['character']
        loc = dsrc['locator']
        if dsrc['sourceId'] == 'legacy-curated':
            leg0_id = catalog['nodes'][nid]['legacyOrder'][0]
            legacy_exact[loc] = {'character': ch, 'textVi': catalog['items'][leg0_id][0]['textVi']}
        elif dsrc['sourceId'] == 'licensed-kai':
            kai_row = extracts['licensedKai'][ch]
            mc.require(kai_row['locator'] == loc, f'Kai locator mismatch for {ch}')
            kai_exact[loc] = {'character': ch, 'textVi': kai_row['textVi']}
        else:
            mc.require(False, f'Unsupported derivationSource {dsrc["sourceId"]} for {ch}')

    sources = {}
    if legacy_exact:
        mnemonics_sha = mc.file_hash(root / 'data/mnemonics-curated.json')
        sources[f'project-legacy-n5-{batch_tag}'] = {
            'url': 'data/mnemonics-curated.json',
            'revision': mnemonics_sha,
            'license': 'CC-BY-SA-4.0',
            'attribution': (
                bundle['sources']['phase10.4-editorial']['attribution']
                + f' Scoped N5 {batch_tag.upper()} legacy excerpts pinned in docs/research/phase10.5d1/.'
            ),
            'scope': 'project-association',
            'permittedRoles': ['mnemonic-association', 'hanviet-association'],
            'redistributable': True,
            'exactTexts': legacy_exact,
            'files': {'data/mnemonics-curated.json': mnemonics_sha},
        }
    if kai_exact:
        kai_meta = copy.deepcopy(curated['sources']['licensed-kai'])
        kai_meta['exactTexts'] = kai_exact
        sources[f'licensed-kai-n5-{batch_tag}'] = kai_meta
    return sources


def compile_anchor_span(text_vi, spec, occ_map, char):
    """Compile exact UTF-16/codepoint anchor span, supporting single or multi-occurrence groups."""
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

    oids = spec.get('occurrenceIds') or ([spec['occurrenceId']] if spec.get('occurrenceId') else [])
    mc.require(bool(oids), f'Component anchor missing occurrenceIds in {char}')
    refs = []
    seen_refs = set()
    for oid in oids:
        mc.require(oid in occ_map, f'Unknown occurrenceId {oid} for {char}')
        occ = occ_map[oid]
        mc.require(not occ['partial'] and occ['character'] == spec['character'], f'Invalid partial/char {oid} for {char}')
        key = (occ['sourceId'], occ['evidenceLocator'])
        if key not in seen_refs:
            seen_refs.add(key)
            refs.append({'sourceId': occ['sourceId'], 'locator': occ['evidenceLocator']})
    return {
        'startCodepoint': start,
        'endCodepoint': end,
        'conceptVi': spec['conceptVi'],
        'character': spec['character'],
        'referenceKind': spec['referenceKind'],
        'evidenceRefs': refs,
        'occurrenceIds': list(oids),
    }


def compile_batch_item(spec, inputs, resolver, sources, batch_tag):
    """Compile a candidate mnemonic item for Batch 2-4 without any auto-approval."""
    bundle = inputs['bundle']
    catalog = inputs['catalog']
    extracts = inputs['extracts']
    by_nid = {r['id']: r for r in bundle['records']}

    nid = spec['nodeId']
    rec = by_nid[nid]
    ch = rec['character']
    mc.require(ch == spec['character'], f'Character mismatch for {nid}: {ch} vs {spec["character"]}')
    dossier = resolver.dossier(nid)
    occ_map = {c['occurrenceId']: c for c in dossier['components']}
    glyph = resolver.glyphs[nid]
    leg0_id = catalog['nodes'][nid]['legacyOrder'][0]

    remap = {
        'legacy-curated': f'project-legacy-n5-{batch_tag}',
        'licensed-kai': f'licensed-kai-n5-{batch_tag}',
    }
    dsrc = spec['derivationSource']
    mapped_sid = remap[dsrc['sourceId']]
    loc = dsrc['locator']
    src_excerpt = sources[mapped_sid]['exactTexts'].get(loc)
    mc.require(src_excerpt is not None, f'Missing exact excerpt for {ch}: {mapped_sid}#{loc}')
    source_ref = {'sourceId': mapped_sid, 'locator': loc}

    anchors = [compile_anchor_span(spec['textVi'], a, occ_map, ch) for a in spec['anchors']]
    spans = sorted((a['startCodepoint'], a['endCodepoint']) for a in anchors)
    for idx in range(len(spans) - 1):
        mc.require(spans[idx][1] <= spans[idx + 1][0], f'Overlapping anchor spans in {ch}')

    if spec['classification'] == 'component-association' and spec.get('includePhoneticClaims', True):
        relationships = na.build_phonetic_relationships(rec, dossier, extracts)
    else:
        relationships = []

    comp_occ_ids = [oid for a in anchors if a['referenceKind'] != 'target' for oid in a['occurrenceIds']]
    if spec['classification'] == 'shape-image':
        shape_review = {
            'status': 'candidate',
            'authority': 'assistant-screening',
            'reviewer': 'coding-assistant; owner shape review pending',
            'date': GENERATED_DATE,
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
            'date': GENERATED_DATE,
            'decisionRef': '',
            'coverage': 'sufficient',
            'reconstructionVi': spec['shapeLinkVi'],
            'usefulAnchorOccurrenceIds': list(dict.fromkeys(comp_occ_ids)),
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
            'date': GENERATED_DATE,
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
    reuse_kind = 'derive-from-licensed-kai' if dsrc['sourceId'] == 'licensed-kai' else 'derive-from-legacy'
    return item, reuse_kind


def build_outputs(root=ROOT):
    root = Path(root)
    inputs = na.load_inputs(root)
    spec_doc = mc.read(root / 'docs/research/phase10.5d1/n5-editorial-batches-2-4.json')
    batch1_manifest = mc.read(root / 'data/mnemonic-enrichment-batches/10.5d1-n5-batch1.json')
    audit_84 = mc.read(root / 'docs/research/phase10.5d1/n5-audit-84.json')
    bundle = inputs['bundle']
    catalog = inputs['catalog']
    published = inputs['published']
    resolver = mc.Resolver(bundle)
    dep_order = na.build_dependency_order(bundle, resolver)

    by_nid = {r['id']: r for r in bundle['records']}
    rank_by_nid = {row['nodeId']: row for row in dep_order['order']}
    from unittest.mock import patch
    original_read = mc.read
    full_h = original_read(root / 'data/mnemonic-publication-history.json')
    full_s = original_read(root / 'data/mnemonic-publication-seal.json')
    rel1_prefs = full_h['releases'][1]['preferences'] if len(full_h['releases']) > 1 else published['nodes']
    published_n5_nids = {nid for nid in rel1_prefs if by_nid[nid]['jlptLevel'] == 'N5'}
    mc.require(len(published_n5_nids) == 24, f'Expected 24 Release-1 N5 primaries, got {len(published_n5_nids)}')

    all_candidate_nids = []
    all_prior_items = []
    manifests = {}
    review_docs = {}
    batch_rows_all = {}

    for batch_key in ('batch2', 'batch3', 'batch4'):
        bcfg = spec_doc['batches'][batch_key]
        specs = bcfg['candidates']
        prior_specs = bcfg.get('priorCandidates', [])
        mc.require(1 <= len(specs) <= 20, f'{batch_key} must contain 1..20 items')
        batch_sources = build_batch_sources(root, inputs, specs + prior_specs, batch_key)

        prior_items = []
        prior_by_nid = {}
        for pspec in prior_specs:
            pnid = pspec['nodeId']
            mc.require(pnid not in prior_by_nid, f'Duplicate prior candidate node {pnid} in {batch_key}')
            pitem, _ = compile_batch_item(pspec, inputs, resolver, batch_sources, batch_key)
            if pspec.get('preservedPriorId'):
                mc.require(pitem['id'] == pspec['preservedPriorId'], f'Prior ID mismatch for {pspec["character"]}')
            mc.require(pitem['review']['status'] == 'candidate' and pitem['review']['decisionRef'] == '', f'Prior auto-approval forbidden: {pspec["character"]}')
            prior_items.append(pitem)
            prior_by_nid[pnid] = pitem
            all_prior_items.append(pitem)

        items = []
        rels = []
        rows = []
        for spec in specs:
            nid = spec['nodeId']
            rec = by_nid[nid]
            ch = rec['character']
            mc.require(rec['jlptLevel'] == 'N5', f'{batch_key} must be N5 only: {ch}')
            mc.require(nid not in rel1_prefs, f'{batch_key} overlaps Release-1 primary: {ch}')
            all_candidate_nids.append(nid)

            item, reuse_kind = compile_batch_item(spec, inputs, resolver, batch_sources, batch_key)
            mc.require(item['review']['status'] == 'candidate' and item['review']['decisionRef'] == '', f'Auto-approval forbidden: {ch}')
            mc.require(item['shapeReview']['status'] == 'candidate' and item['shapeReview']['decisionRef'] == '', f'Auto shape-approval forbidden: {ch}')
            ed_status = spec.get('editorialStatus', 'retained-v1')
            sup_id = None
            if ed_status == 'edited-review':
                mc.require(nid in prior_by_nid, f'Missing preserved prior candidate for edited {ch}')
                sup_id = prior_by_nid[nid]['id']
                mc.require(item['supersedes'] == {'id': sup_id, 'revision': 1} and item['id'] != sup_id, f'Invalid supersedes link on edited {ch}')
            items.append(item)
            rels.extend(item['relationships'])

            dossier = resolver.dossier(nid)
            direct_desc = [
                f"{c['character']}{'(V)' if c['variant'] else '(P)' if c['partial'] else ''}"
                for c in dossier['components'] if c['direct'] and c['character']
            ]
            struct_label = f"Chữ đơn {rec['strokeCount']} nét" if not direct_desc else ' + '.join(direct_desc)
            leg0_id = catalog['nodes'][nid]['legacyOrder'][0]
            rows.append({
                'dependencyRank': rank_by_nid[nid]['rank'],
                'dependencyLayer': rank_by_nid[nid]['layer'],
                'nodeId': nid,
                'character': ch,
                'hanViet': rec.get('hanViet'),
                'meaningVi': rec.get('meaningVi', []),
                'structureLabel': struct_label,
                'auditCategory': spec['category'],
                'itemClassification': item['classification'],
                'imageBasis': spec.get('imageBasis', ''),
                'reuseKind': reuse_kind,
                'editorialStatus': ed_status,
                'supersededCandidateId': sup_id,
                'mnemonicAssociationAnchors': [
                    f"{a['conceptVi']} ({a['character']})"
                    for a in item['anchorSpans']
                    if a['referenceKind'] == 'mnemonic-association'
                ],
                'variantFlagsInAnchors': sorted({
                    c['character']
                    for a in item['anchorSpans']
                    for oid in a['occurrenceIds']
                    for c in dossier['components']
                    if c['occurrenceId'] == oid and c['variant']
                }),
                'legacyTextVi': catalog['items'][leg0_id][0]['textVi'],
                'proposedCandidateId': item['id'],
                'proposedTextVi': item['textVi'],
                'anchorCount': len(item['anchorSpans']),
                'anchoredStrokesCount': len({sid for oid in item['shapeReview']['usefulAnchorOccurrenceIds'] for c in dossier['components'] if c['occurrenceId'] == oid for sid in c['strokeIds']}),
                'totalStrokesCount': rec['strokeCount'],
                'phoneticClaimsCount': len(item['relationships']),
                'reasonVi': spec['reasonVi'],
                'sourceRefs': item['sourceRefs'],
                'limitationsVi': item['limitationsVi'],
            })

        rows.sort(key=lambda r: r['dependencyRank'])
        order_idx = {r['nodeId']: i for i, r in enumerate(rows)}
        items.sort(key=lambda it: order_idx[it['nodeId']])
        prior_items.sort(key=lambda it: order_idx[it['nodeId']])
        for idx, r in enumerate(rows, 1):
            r['batchOrder'] = idx

        manifest = {
            'schemaVersion': 1,
            'manifestVersion': bcfg['manifestVersion'],
            'releaseCatalogVersion': None,
            'baselineCommit': mc.BASELINE,
            'legacySha256': inputs['lock']['legacySha256'],
            'sourceRegistrySha256': mc.digest(mc.encoded(batch_sources)),
            'scopeLevels': ['N5'],
            'batchNodeIds': [r['nodeId'] for r in rows],
            'sources': batch_sources,
            'items': prior_items + items,
            'preferences': {},
            'relationshipAssertions': rels,
        }
        manifests[batch_key] = manifest
        batch_rows_all[batch_key] = rows
        review_docs[batch_key] = {
            'schemaVersion': 1,
            'phase': '10.5D.1',
            'batchKey': batch_key,
            'manifestVersion': bcfg['manifestVersion'],
            'titleVi': bcfg['titleVi'],
            'candidateCount': len(rows),
            'preservedPriorCount': len(prior_items),
            'automaticApprovals': 0,
            'publishedChanges': 0,
            'rows': rows,
        }

    retained = spec_doc['retainedNeedsEvidence']
    retained_nids = [r['nodeId'] for r in retained]
    mc.require(len(all_candidate_nids) == len(set(all_candidate_nids)) == 59, f'Expected 59 distinct candidate nodes, got {len(all_candidate_nids)}')
    mc.require(len(all_prior_items) == 12, f'Expected 12 preserved prior candidate revisions, got {len(all_prior_items)}')
    mc.require(len(retained_nids) == len(set(retained_nids)) == 1, f'Expected 1 retained needs-evidence node, got {len(retained_nids)}')
    mc.require(not (set(all_candidate_nids) & set(retained_nids)), 'Overlap between candidates and retained needs-evidence')
    all_n5_nids = {r['id'] for r in bundle['records'] if r['jlptLevel'] == 'N5'}
    mc.require(published_n5_nids | set(all_candidate_nids) | set(retained_nids) == all_n5_nids, 'Exact 84 N5 partition mismatch')

    # Validate via the OFFICIAL catalog pipeline alongside Release-1 Batch 1 without mutating published data
    def read_rel1(path):
        name = Path(path).name
        if name == 'mnemonic-publication-history.json':
            return {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:2])}
        if name == 'mnemonic-publication-seal.json':
            return {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:2])}
        return original_read(path)
    with patch.object(mc, 'read', read_rel1):
        official_res = mc.build_catalog(
            root,
            bundle,
            inputs['legacy'],
            write=False,
            enrichment=[batch1_manifest, manifests['batch2'], manifests['batch3'], manifests['batch4']],
            use_registry=False,
        )
    mc.require(len(official_res['published']['items']) == 26, 'Release-1 published primaries must stay 26')
    for batch_key, rows in batch_rows_all.items():
        for row in rows:
            cid = row['proposedCandidateId']
            mc.require(cid in official_res['catalog']['items'], f'Candidate missing from catalog: {cid}')
            citem = official_res['catalog']['items'][cid][-1]
            mc.require(mc.primary_eligible(citem, row['character'], resolver, publishing=False), f'primary_eligible failed for {row["character"]}')
            if row['supersededCandidateId']:
                mc.require(row['supersededCandidateId'] in official_res['catalog']['items'], f'Preserved prior revision missing from catalog: {row["supersededCandidateId"]}')
                mc.require(official_res['catalog']['items'][row['supersededCandidateId']][-1]['review']['status'] == 'candidate', 'Prior candidate must stay unapproved')

    # Verify investigation coverage of all 14 audit needs-evidence Kanji
    audit_needs = {d['nodeId'] for d in audit_84['dossiers'] if d['classification'] == 'needs-evidence'}
    inv14 = spec_doc['investigated14Summary']
    mc.require({x['nodeId'] for x in inv14} == audit_needs and len(audit_needs) == 14, 'Expected exact 14 needs-evidence items investigated')
    promoted_ids = {x['nodeId'] for x in inv14 if x['verdict'] == 'promoted-batch4'}
    mc.require(promoted_ids == ({x['nodeId'] for x in batch_rows_all['batch4']} & audit_needs) and len(promoted_ids) == 13, 'Expected 13 promoted in Batch 4')
    mc.require({x['nodeId'] for x in inv14 if x['verdict'] == 'retained-needs-evidence'} == set(retained_nids), 'Expected 1 retained needs-evidence (無)')

    # Workload & source summary
    all_rows_b24 = [r for k in ('batch2', 'batch3', 'batch4') for r in batch_rows_all[k]]
    active_cids = {r['proposedCandidateId'] for r in all_rows_b24}
    all_active_items_b24 = [it for k in ('batch2', 'batch3', 'batch4') for it in manifests[k]['items'] if it['id'] in active_cids]
    summary = {
        'schemaVersion': 1,
        'phase': '10.5D.1-final-review',
        'generatedOn': GENERATED_DATE,
        'publishedBaseline': {'total': 26, 'N5': 24, 'N4': 2},
        'remainingN5': 60,
        'validCandidatesTotal': len(all_active_items_b24),
        'preservedPriorCandidatesTotal': len(all_prior_items),
        'retainedNeedsEvidenceTotal': len(retained),
        'batchCounts': {k: len(batch_rows_all[k]) for k in ('batch2', 'batch3', 'batch4')},
        'editorialStatusCounts': dict(sorted(collections.Counter(r['editorialStatus'] for r in all_rows_b24).items())),
        'classificationCountsB24': dict(sorted(collections.Counter(it['classification'] for it in all_active_items_b24).items())),
        'reuseCountsB24': dict(sorted(collections.Counter(r['reuseKind'] for r in all_rows_b24).items())),
        'mnemonicAssociationAnchorCount': sum(len(r['mnemonicAssociationAnchors']) for r in all_rows_b24),
        'phoneticClaimsAdded': sum(r['phoneticClaimsCount'] for r in all_rows_b24),
        'multiOccurrenceAnchors': sum(1 for it in all_active_items_b24 for a in it['anchorSpans'] if len(a['occurrenceIds']) > 1),
        'needsEvidence14Outcome': {'investigated': 14, 'promotedToBatch4': 13, 'retainedNeedsEvidence': 1, 'retainedCharacters': [r['character'] for r in retained]},
        'officialCatalogValidated': True,
        'externalLlmApiCalls': 0,
        'automaticApprovals': 0,
        'publishedPrimaryChanges': 0,
        'batch2Rows': batch_rows_all['batch2'],
        'batch3Rows': batch_rows_all['batch3'],
        'batch4Rows': batch_rows_all['batch4'],
        'retainedNeedsEvidence': retained,
    }

    outputs = {
        'docs/research/phase10.5d1/n5-batch2-enrichment-manifest.json': na.encode_json(manifests['batch2']),
        'docs/research/phase10.5d1/n5-batch3-enrichment-manifest.json': na.encode_json(manifests['batch3']),
        'docs/research/phase10.5d1/n5-batch4-enrichment-manifest.json': na.encode_json(manifests['batch4']),
        'docs/research/phase10.5d1/n5-batches-2-4-summary.json': na.encode_json(summary),
        'docs/research/phase10.5d1/OWNER_REVIEW_BATCH2.md': render_batch_review_md(review_docs['batch2'], retained=None),
        'docs/research/phase10.5d1/OWNER_REVIEW_BATCH3.md': render_batch_review_md(review_docs['batch3'], retained=None),
        'docs/research/phase10.5d1/OWNER_REVIEW_BATCH4.md': render_batch_review_md(review_docs['batch4'], retained=retained),
        'docs/research/phase10.5d1/NEEDS_EVIDENCE_14_INVESTIGATION.md': render_needs14_md(spec_doc, audit_84, resolver, batch_rows_all['batch4']),
        'docs/research/phase10.5d1/WORKLOAD_AND_SOURCES_BATCHES_2_4.md': render_workload_md(summary, manifests),
    }
    return outputs, summary


def render_batch_review_md(doc, retained=None):
    lines = [
        f"# Owner Content & Shape Review — {doc['titleVi']}",
        '',
        f"- **Manifest:** `{doc['manifestVersion']}` (`{doc['candidateCount']}` candidate N5 · bảo toàn `{doc.get('preservedPriorCount', 0)}` bản v1 cũ chưa xuất bản)",
        '- **Phê duyệt tự động:** `0` (`review.status: candidate`, `shapeReview.status: candidate`, `decisionRef: ""`)',
        '- **Thay đổi bản đã xuất bản:** `0` (giữ nguyên `26` primary: `24 N5 + 2 N4` của gói `10.5d1-n5-batch1-approved`)',
        '',
        '## Bảng duyệt nhanh (ưu tiên Kanji, Cấu tạo & Mẹo nhớ)',
        '',
        '| # | Kanji (Hán Việt · Nghĩa) | Cấu tạo / Dạng chữ | Mẹo nhớ tiếng Việt đề xuất | Ghi chú duyệt |',
        '| --- | --- | --- | --- | --- |',
    ]
    for r in doc['rows']:
        m = ', '.join(r['meaningVi'][:3])
        kanji_col = f"**{r['character']}**<br>{na.escape_md(r['hanViet'])} · {na.escape_md(m)}"
        kind_badge = '`simple-glyph`' if r['imageBasis'] == 'simple-glyph' else ('`no-useful-decomp`' if r['imageBasis'] else '`component-association`')
        struct_col = f"{na.escape_md(r['structureLabel'])}<br>{kind_badge}"
        notes = []
        if r['editorialStatus'] == 'edited-review':
            notes.append('Đã biên tập lại (bảo toàn v1)')
        elif r['editorialStatus'] == 'resolved-needs-evidence':
            notes.append('Giải quyết từ `needs-evidence`')
        else:
            notes.append('Giữ bản v1')
        if r['mnemonicAssociationAnchors']:
            notes.append('`mnemonic-association`: ' + na.escape_md(', '.join(r['mnemonicAssociationAnchors'])))
        if r['phoneticClaimsCount']:
            notes.append(f"Biểu âm nguồn: `{r['phoneticClaimsCount']}`")
        if r['variantFlagsInAnchors']:
            notes.append('⚠️ variant `' + ','.join(r['variantFlagsInAnchors']) + '`')
        notes.append(na.escape_md(r['reasonVi']))
        lines.append(
            f"| {r['batchOrder']} | {kanji_col} | {struct_col} | {na.escape_md(r['proposedTextVi'])} | {' · '.join(notes)} |"
        )

    lines.extend([
        '',
        '<details>',
        f"<summary>Chi tiết kỹ thuật ({doc['candidateCount']} candidate — ID, bản v1 được bảo toàn, nguồn &amp; giới hạn)</summary>",
        '',
        '| # | Kanji (`nodeId`) | Trạng thái biên tập | ID candidate mới | Bản v1 được bảo toàn (`candidate`) | Nguồn &amp; Giới hạn |',
        '| --- | --- | --- | --- | --- | --- |',
    ])
    for r in doc['rows']:
        sup = f"`{r['supersededCandidateId']}`" if r['supersededCandidateId'] else '—'
        src = r['sourceRefs'][0]['sourceId']
        lines.append(
            f"| {r['batchOrder']} | **{r['character']}** (`{r['nodeId']}`) | `{r['editorialStatus']}` | `{r['proposedCandidateId']}` | {sup} | `{src}` — {na.escape_md(r['limitationsVi'])} |"
        )
    lines.extend(['', '</details>'])

    if retained:
        lines.extend([
            '',
            f"## {len(retained)} Kanji N5 giữ nguyên trạng thái `needs-evidence` (chưa đưa vào manifest Batch 4)",
            '',
            '| Kanji | Lý do chưa đủ cơ sở nguồn | Hướng xử lý tiếp theo |',
            '| --- | --- | --- |',
        ])
        for item in retained:
            lines.append(
                f"| **{item['character']}** (`{item['nodeId']}`) | {na.escape_md(item['gapReasonVi'])} | {na.escape_md(item['nextActionVi'])} |"
            )

    lines.extend([
        '',
        '## Tiêu chí quyết định của Owner',
        '',
        '1. **Mẹo nhớ:** Ngắn, tiếng Việt tự nhiên, liên kết trực tiếp mặt chữ và nghĩa Nhật (không trộn nghĩa HSK hay từ nguyên suy diễn).',
        '2. **Shape review & Anchor role:** Với `shape-image` xác nhận ngoại lệ đơn khối là dễ nhớ; phân biệt rõ anchor `mnemonic-association` (`友: bàn tay kia (又)`, `南: chữ thập (十)`, `左: thước thợ (工)`, `前: khung dọc (月)`) với nghĩa từ điển; lưu ý cờ `variant` ở `前` (`月`, `刂`) và `電` (`雨`).',
        '3. Chỉ những chữ được Owner phê duyệt nguyên văn sau bước review mới được xuất bản ở phase tiếp theo.',
        '',
    ])
    return '\n'.join(lines)


def render_needs14_md(spec_doc, audit_84, resolver, batch4_rows):
    b4_by_nid = {r['nodeId']: r for r in batch4_rows}
    ret_by_nid = {r['nodeId']: r for r in spec_doc['retainedNeedsEvidence']}

    lines = [
        '# Điều tra 14 Kanji N5 thuộc nhóm `needs-evidence` (Cập nhật Final Review)',
        '',
        'Kiểm tra cấu tạo thực tế trên KanjiVG (phân biệt `full component`, `variant`, `partial`, và `fragment / stroke cue`), đối chiếu với KANJIDIC2, `n5-source-extracts.json` và `pilot` lịch sử.',
        '',
        '- **Tổng số điều tra:** `14` chữ',
        '- **Đủ cơ sở đề xuất vào Batch 4 (bao gồm `shape-image` và `stroke cue` hợp chuẩn):** `13` chữ (`行・右・左・円・母・後・七・下・前・毎・先・北・電`)',
        '- **Giữ nguyên `needs-evidence` (không ép đủ 60):** `1` chữ (`無`)',
        '',
        '| Kanji | Full component (KanjiVG) | Variant / Partial | Nhóm nét chưa gán nhãn (fragment) | Kết luận | Giải trình & đề xuất |',
        '| --- | --- | --- | --- | --- | --- |',
    ]
    for item in spec_doc['investigated14Summary']:
        nid = item['nodeId']
        d = resolver.dossier(nid)
        full = [f"{c['character']}({len(c['strokeIds'])}n)" for c in d['components'] if c['direct'] and c['character'] and not c['variant'] and not c['partial']]
        nested_full = [f"{c['character']}(lồng,{len(c['strokeIds'])}n)" for c in d['components'] if not c['direct'] and c['character'] and not c['variant'] and not c['partial']]
        vp = [f"{c['character']}({'P' if c['partial'] else 'V'},{len(c['strokeIds'])}n)" for c in d['components'] if c['character'] and (c['variant'] or c['partial'])]
        frag = [f"{c['occurrenceId'].split(':')[1]}({len(c['strokeIds'])}n)" for c in d['components'] if c['direct'] and not c['character']]
        if nid in b4_by_nid:
            verdict_text = f"**Giải quyết vào Batch 4** (`{b4_by_nid[nid]['itemClassification']}`)"
            detail = f"{item['basisVi']} → Đề xuất: \"{b4_by_nid[nid]['proposedTextVi']}\""
        else:
            verdict_text = '**Giữ `needs-evidence`**'
            detail = ret_by_nid[nid]['gapReasonVi']
        lines.append(
            f"| **{item['character']}** (`{nid}`) | {na.escape_md(', '.join(full + nested_full) or '—')} | {na.escape_md(', '.join(vp) or '—')} | {na.escape_md(', '.join(frag) or '—')} | {verdict_text} | {na.escape_md(detail)} |"
        )
    lines.append('')
    return '\n'.join(lines)


def render_workload_md(summary, manifests):
    lines = [
        '# Báo cáo nguồn dữ liệu & Workload — N5 Batches 2–4 (Final Review)',
        '',
        f"- **Baseline đang xuất bản:** `{summary['publishedBaseline']['total']}` primary (`{summary['publishedBaseline']['N5']} N5` + `{summary['publishedBaseline']['N4']} N4`).",
        f"- **Số N5 còn lại đã rà soát:** `{summary['remainingN5']}` chữ (`{summary['validCandidatesTotal']}` candidate hợp lệ + `{summary['preservedPriorCandidatesTotal']}` bản v1 bảo toàn + `{summary['retainedNeedsEvidenceTotal']}` giữ `needs-evidence`: `{'・'.join(summary['needsEvidence14Outcome']['retainedCharacters'])}`).",
        f"- **Phân bổ Batch:** Batch 2 = `{summary['batchCounts']['batch2']}`, Batch 3 = `{summary['batchCounts']['batch3']}`, Batch 4 = `{summary['batchCounts']['batch4']}`.",
        f"- **Trạng thái biên tập:** `{summary['editorialStatusCounts']}`.",
        f"- **Phân loại đề xuất:** `component-association` = `{summary['classificationCountsB24'].get('component-association', 0)}`, `shape-image` = `{summary['classificationCountsB24'].get('shape-image', 0)}`.",
        f"- **Anchor `mnemonic-association` tách khỏi nghĩa từ điển:** `{summary['mnemonicAssociationAnchorCount']}`.",
        f"- **Tái sử dụng nguồn:** `{summary['reuseCountsB24']}` (`0` external LLM API calls, `0` tự phê duyệt, `0` thay đổi bản đã xuất bản).",
        f"- **Quan hệ biểu âm có nguồn bổ sung:** `{summary['phoneticClaimsAdded']}` (`何`: `可/カ` đồng thuận `kanji-db-data` & `kanjium`; `語` & `気` chặn suy diễn).",
        f"- **Anchor đa vị trí (multi-occurrence):** `{summary['multiOccurrenceAnchors']}` (`三` neo đủ 3 occurrence của `一`).",
        '',
        '## Manifest & Checksum nguồn tách biệt (chưa kích hoạt xuất bản)',
        '',
        '| Batch | Manifest Version | Nodes | Items (Prior+Active) | Source IDs | Source Registry SHA-256 |',
        '| --- | --- | ---: | ---: | --- | --- |',
    ]
    for bkey in ('batch2', 'batch3', 'batch4'):
        m = manifests[bkey]
        lines.append(
            f"| {bkey.upper()} | `{m['manifestVersion']}` | {len(m['batchNodeIds'])} | {len(m['items'])} | {', '.join(sorted(m['sources'].keys()))} | `{m['sourceRegistrySha256']}` |"
        )
    lines.append('')
    return '\n'.join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--write', action='store_true')
    group.add_argument('--check', action='store_true')
    args = parser.parse_args()

    outputs, summary = build_outputs(ROOT)
    if args.write:
        for rel, content in outputs.items():
            target = ROOT / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            na.write_lf(target, content)
    else:
        for rel, content in outputs.items():
            target = ROOT / rel
            mc.require(target.exists(), f'Missing generated artifact: {rel}')
            mc.require(target.read_bytes() == content.encode('utf8'), f'Deterministic drift in {rel}')

    print(na.encode_json({
        'status': 'PASS',
        'mode': 'write' if args.write else 'check',
        'validCandidatesTotal': summary['validCandidatesTotal'],
        'retainedNeedsEvidenceTotal': summary['retainedNeedsEvidenceTotal'],
        'batchCounts': summary['batchCounts'],
        'officialCatalogValidated': summary['officialCatalogValidated'],
        'externalLlmApiCalls': 0,
        'automaticApprovals': 0,
        'publishedPrimaryChanges': 0,
    }).strip())


if __name__ == '__main__':
    main()
