"""Deterministic Phase 10.5D.3 N3 audit, dependency order, phonetic families, confusable separation, and 8-batch enrichment generator."""
import argparse
import collections
import copy
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from unittest.mock import patch

SCRIPTS_DIR = Path(__file__).resolve().parent
ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import mnemonic_catalog as mc
import mnemonic_n5_audit as na
import mnemonic_n5_batches24 as nb

GENERATED_DATE = '2026-12-07'
HISTORICAL_BUNDLE_COMMIT = '4711e43fb8426a143001c5491f0288f8c62ce453'
HISTORICAL_BUNDLE_SHA256 = '9f880a4bed18b9229e062a88d4e7ccb29946cc2286c9ed9ea546fae80ded5459'
BATCH_KEYS = tuple(f'batch{i}' for i in range(1, 9))
AUDIT_CLASSIFICATIONS = (
    'retain',
    'format',
    'licensed-reuse',
    'editorial-rework',
    'shape-image',
    'needs-evidence',
)

TAXONOMY_DISTINCTION = {
    'physical-component': 'Thành phần vật lý có nodeId & strokeIds xác định trực tiếp trong KanjiVG (không partial).',
    'mnemonic-association': 'Nhãn hình ảnh học tập để ghi nhớ nét/bộ, không mặc định là nghĩa từ điển hay từ nguyên.',
    'semantic-relationship': 'Quan hệ gợi nghĩa khi và chỉ khi có nguồn Nhật kiểm định cho phép vai trò semantic-relationship.',
    'phonetic-relationship': 'Quan hệ biểu âm có nguồn (kanji-db-data / kanjium CC BY-SA 4.0) kèm trùng âm On hiện đại KANJIDIC2 và đúng 1 full KanjiVG occurrence.',
    'historical-etymology': 'Lịch sử cấu tạo chữ Hán cổ — ngoài phạm vi suy diễn nếu thiếu nguồn Nhật chuẩn.',
}


def _release9_reader(root):
    root = Path(root)
    orig_read = mc.read
    full_h = orig_read(root / 'data/mnemonic-publication-history.json')
    full_s = orig_read(root / 'data/mnemonic-publication-seal.json')

    def _read(path):
        name = Path(path).name
        if name == 'mnemonic-publication-history.json':
            return {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:10])}
        if name == 'mnemonic-publication-seal.json':
            return {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:10])}
        return orig_read(path)

    return _read


def _release9_baseline(root, bundle, legacy):
    root = Path(root)
    prior_manifests = (
        [mc.read(root / f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json') for i in (1, 2, 3, 4)]
        + [mc.read(root / f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json') for i in (1, 2, 3, 4, 5)]
    )
    with patch.object(mc, 'read', _release9_reader(root)):
        return mc.build_catalog(root, bundle, legacy, write=False, enrichment=prior_manifests, use_registry=False)


def _git_json(root, rev, rel):
    raw = subprocess.check_output(['git', 'show', f'{rev}:{rel}'], cwd=root)
    return raw, json.loads(raw.decode('utf8'))


def _load_bundle_and_legacy(root, bundle_rev=None):
    root = Path(root)
    if bundle_rev is None:
        bundle = mc.read(root / 'data/kanji.json')
        return bundle, nb.load_mnemonic_variants(root, bundle)
    raw, bundle = _git_json(root, bundle_rev, 'data/kanji.json')
    if bundle_rev == HISTORICAL_BUNDLE_COMMIT:
        mc.require(
            hashlib.sha256(raw).hexdigest() == HISTORICAL_BUNDLE_SHA256,
            f'Pinned historical data/kanji.json SHA-256 mismatch at {bundle_rev}',
        )
    _, manifest_data = _git_json(root, bundle_rev, 'data/enrichment-manifest.json')
    _, reviews_data = _git_json(root, bundle_rev, 'data/enrichment-source-reviews.json')
    legacy = nb.load_mnemonic_variants(root, bundle, manifest_data=manifest_data, reviews_data=reviews_data)
    return bundle, legacy


def load_n3_inputs(root=ROOT, bundle_rev=None):
    root = Path(root)
    bundle, legacy = _load_bundle_and_legacy(root, bundle_rev=bundle_rev)
    rel9 = _release9_baseline(root, bundle, legacy)
    return {
        'bundle': bundle,
        'legacy': legacy,
        'lock': mc.read(root / 'data/mnemonic-legacy-lock.json'),
        'curated': mc.read(root / 'data/mnemonic-engine-curated.json'),
        'learningCurated': mc.read(root / 'data/learning-curated.json'),
        'registry': mc.read(root / 'data/mnemonic-enrichment-registry.json'),
        'queue': rel9['queue'],
        'catalog': rel9['catalog'],
        'published': rel9['published'],
        'enrichmentMeta': rel9['enrichment'],
        'extracts': mc.read(root / 'docs/research/phase10.5d3/n3-source-extracts.json'),
        'editorial': mc.read(root / 'docs/research/phase10.5d3/n3-editorial-batches.json'),
    }


def build_n3_dependency_order(bundle, resolver, extracts, published, editorial):
    """Build acyclic topological dependency order across all 387 N3 Kanji, linking published N5-83 and N4-166."""
    recs = bundle['records']
    n3_recs = [r for r in recs if r['jlptLevel'] == 'N3']
    n3_by_ch = {r['character']: r for r in n3_recs}
    n3_ids = {r['id'] for r in n3_recs}

    pub_nids = set(published['nodes'].keys())
    n5_approved = {r['character'] for r in recs if r['jlptLevel'] == 'N5' and r['id'] in pub_nids}
    n4_approved = {r['character'] for r in recs if r['jlptLevel'] == 'N4' and r['id'] in pub_nids}

    batch_of = {}
    for bk in BATCH_KEYS:
        for spec in editorial['batches'][bk]['candidates']:
            batch_of[spec['character']] = bk
    for ne in editorial['retainedNeedsEvidence']:
        batch_of[ne['character']] = 'needs-evidence'

    n3_usage = collections.Counter()
    all_usage = collections.Counter()
    dossiers = {}
    for rec in recs:
        d = resolver.dossier(rec['id'])
        if rec['id'] in n3_ids:
            dossiers[rec['id']] = d
        for ch in {c['character'] for c in d['components'] if not c['partial'] and c['character'] and c['character'] != rec['character']}:
            all_usage[ch] += 1
            if rec['id'] in n3_ids:
                n3_usage[ch] += 1

    phon_by_ch = collections.defaultdict(list)
    for entry in extracts['kanjiDbData']['phoneticClaims'] + extracts['kanjium']['phoneticClaims']:
        if entry['eligibleForPhoneticRelationship']:
            phon_by_ch[entry['subject']].append(entry)

    prereqs = {}
    n5_links = {}
    n4_links = {}
    direct_full_map = {}
    nested_full_map = {}
    variant_map = {}
    partial_map = {}
    for rec in n3_recs:
        ch = rec['character']
        d = dossiers[rec['id']]
        full = [c for c in d['components'] if not c['partial'] and c['character'] and c['character'] != ch]
        prereqs[ch] = sorted({c['character'] for c in full if c['character'] in n3_by_ch})
        n5_links[ch] = sorted({c['character'] for c in full if c['character'] in n5_approved})
        n4_links[ch] = sorted({c['character'] for c in full if c['character'] in n4_approved})
        direct_full_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']})" for c in full if c['direct']})
        nested_full_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']})" for c in full if not c['direct']})
        variant_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']}, variant)" for c in d['components'] if c['variant']})
        partial_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']}, partial)" for c in d['components'] if c['partial']})

    layers = {}
    ordered_chars = []
    remaining = set(n3_by_ch.keys())
    layer_idx = 0
    while remaining:
        ready = [ch for ch in remaining if all(p in layers for p in prereqs[ch])]
        mc.require(bool(ready), f'Cycle detected in N3 dependency graph: {sorted(remaining)}')
        for ch in ready:
            layers[ch] = layer_idx
        ready.sort(
            key=lambda ch: (
                bool(direct_full_map[ch]) if layer_idx == 0 else False,
                -(1 if phon_by_ch.get(ch) else 0),
                -n3_usage[ch],
                -all_usage[ch],
                n3_by_ch[ch]['strokeCount'],
                n3_by_ch[ch].get('frequency') or 99999,
                n3_by_ch[ch]['id'],
            )
        )
        ordered_chars.extend(ready)
        remaining -= set(ready)
        layer_idx += 1

    # Verify strict cross-batch DAG order across all 374 candidates.
    for bk_idx, bk in enumerate(BATCH_KEYS, 1):
        for spec in editorial['batches'][bk]['candidates']:
            ch = spec['character']
            for dep in prereqs[ch]:
                dep_bk = batch_of[dep]
                mc.require(dep_bk.startswith('batch'), f'Candidate {ch} depends on needs-evidence N3 {dep}')
                dep_idx = int(dep_bk.replace('batch', ''))
                mc.require(dep_idx < bk_idx, f'Cross-batch DAG order violated: {ch} ({bk}) <- {dep} ({dep_bk})')

    rows = []
    rank_of = {ch: i + 1 for i, ch in enumerate(ordered_chars)}
    for ch in ordered_chars:
        rec = n3_by_ch[ch]
        rows.append({
            'rank': rank_of[ch],
            'layer': layers[ch],
            'batchKey': batch_of[ch],
            'nodeId': rec['id'],
            'character': ch,
            'hanViet': rec.get('hanViet', ''),
            'meaningVi': rec.get('meaningVi', []),
            'strokeCount': rec['strokeCount'],
            'n3UsageCount': n3_usage[ch],
            'allUsageCount': all_usage[ch],
            'n3Prereqs': prereqs[ch],
            'n5ApprovedLinks': n5_links[ch],
            'n4ApprovedLinks': n4_links[ch],
            'directFullComps': direct_full_map[ch],
            'nestedFullComps': nested_full_map[ch],
            'variantFlags': variant_map[ch],
            'partialFlags': partial_map[ch],
            'hasSourcedPhonetic': bool(phon_by_ch.get(ch)),
            'phoneticComponents': sorted({p['component'] for p in phon_by_ch.get(ch, [])}),
        })
    return {
        'schemaVersion': 1,
        'phase': '10.5D.3',
        'scope': '387-n3-kanji',
        'nonAuthoritativeNotice': (
            'Thứ tự phụ thuộc chỉ là lộ trình gợi ý học tập có cấu trúc; không phải phê duyệt chất lượng '
            'và không suy diễn người học đã thuộc toàn bộ N5–N4.'
        ),
        'layerCount': layer_idx,
        'order': rows,
    }


def build_phonetic_family_report(bundle, resolver, extracts, published_nids, candidate_nids, ne_nids):
    """Build evidence-backed N3 phonetic family report cross-linked with N5–N4 plus ineligible claim log."""
    recs = bundle['records']
    by_ch = {r['character']: r for r in recs}
    n5_extracts = mc.read(ROOT / 'docs/research/phase10.5d1/n5-source-extracts.json')
    n4_extracts = mc.read(ROOT / 'docs/research/phase10.5d2/n4-source-extracts.json')

    all_claims_raw = extracts['kanjiDbData']['phoneticClaims'] + extracts['kanjium']['phoneticClaims']
    n5_eligible = [
        c for c in (n5_extracts['kanjiDbData']['phoneticClaims'] + n5_extracts['kanjium']['phoneticClaims'])
        if c['eligibleForPhoneticRelationship']
    ]
    n4_eligible = [
        c for c in (n4_extracts['kanjiDbData']['phoneticClaims'] + n4_extracts['kanjium']['phoneticClaims'])
        if c['eligibleForPhoneticRelationship']
    ]

    eligible_claims = [c for c in all_claims_raw if c['eligibleForPhoneticRelationship']]
    ineligible_claims = []
    for raw_c in all_claims_raw:
        if raw_c['eligibleForPhoneticRelationship']:
            continue
        c = dict(raw_c)
        occ_cnt = sum(1 for x in resolver.dossier(c['subjectNodeId'])['components'] if not x['partial'] and x['character'] == c['component'])
        if occ_cnt > 1:
            c['rejectionReasonVi'] = f'Có {occ_cnt} vị trí lặp (không phải 1 occurrence đơn)'
        elif occ_cnt == 0:
            c['rejectionReasonVi'] = 'Thiếu full occurrence đơn'
        else:
            c['rejectionReasonVi'] = 'Không trùng âm On KANJIDIC2 hiện đại'
        ineligible_claims.append(c)

    families = collections.defaultdict(lambda: {'n3Members': {}, 'n4Members': {}, 'n5Members': {}})
    for c in eligible_claims:
        comp = c['component']
        rec = by_ch[c['subject']]
        nid = c['subjectNodeId']
        status = 'candidate' if nid in candidate_nids else ('needs-evidence' if nid in ne_nids else 'unassigned')
        m = families[comp]['n3Members'].setdefault(c['subject'], {
            'character': c['subject'],
            'nodeId': nid,
            'hanViet': rec.get('hanViet', ''),
            'targetOn': rec.get('onyomi', []),
            'sharedOn': c['literalOnOverlap'],
            'occurrenceId': c['occurrenceId'],
            'status': status,
            'sources': [],
        })
        m['sources'].append(f"{c['sourceId']} ({c['locator']})")

    for c in n4_eligible:
        comp = c['component']
        if comp in families:
            rec = by_ch[c['subject']]
            families[comp]['n4Members'].setdefault(c['subject'], {
                'character': c['subject'],
                'nodeId': c['subjectNodeId'],
                'hanViet': rec.get('hanViet', ''),
                'sharedOn': c['literalOnOverlap'],
                'publishedN4': c['subjectNodeId'] in published_nids,
            })

    for c in n5_eligible:
        comp = c['component']
        if comp in families:
            rec = by_ch[c['subject']]
            families[comp]['n5Members'].setdefault(c['subject'], {
                'character': c['subject'],
                'nodeId': c['subjectNodeId'],
                'hanViet': rec.get('hanViet', ''),
                'sharedOn': c['literalOnOverlap'],
                'publishedN5': c['subjectNodeId'] in published_nids,
            })

    fam_list = []
    for comp in sorted(families.keys()):
        comp_rec = by_ch.get(comp)
        fam_list.append({
            'phoneticComponent': comp,
            'componentNodeId': comp_rec['id'] if comp_rec else None,
            'componentLevel': comp_rec['jlptLevel'] if comp_rec else 'radical-only',
            'componentOn': comp_rec.get('onyomi', []) if comp_rec else [],
            'n3Members': sorted(families[comp]['n3Members'].values(), key=lambda x: x['nodeId']),
            'n4Members': sorted(families[comp]['n4Members'].values(), key=lambda x: x['nodeId']),
            'n5Members': sorted(families[comp]['n5Members'].values(), key=lambda x: x['nodeId']),
        })

    return {
        'schemaVersion': 1,
        'phase': '10.5D.3',
        'taxonomyDistinction': TAXONOMY_DISTINCTION,
        'rawClaimCount': len(all_claims_raw),
        'eligibleClaimCount': len(eligible_claims),
        'eligibleUniqueN3Chars': sorted({c['subject'] for c in eligible_claims}),
        'eligibleInCandidatesClaimCount': sum(1 for c in eligible_claims if c['subjectNodeId'] in candidate_nids),
        'eligibleInCandidatesUniqueChars': sorted({c['subject'] for c in eligible_claims if c['subjectNodeId'] in candidate_nids}),
        'eligibleInNeedsEvidenceChars': sorted({c['subject'] for c in eligible_claims if c['subjectNodeId'] in ne_nids}),
        'ineligibleClaimCount': len(ineligible_claims),
        'families': fam_list,
        'ineligibleClaims': ineligible_claims,
    }


def build_structural_and_confusable_report(bundle, resolver, extracts, learning_curated, phon_doc):
    """Build strict-separation report for curated confusion groups, kanji-db-data similar-kanji, and N3 structural families."""
    by_nid = {r['id']: r for r in bundle['records']}
    n3_recs = [r for r in bundle['records'] if r['jlptLevel'] == 'N3']
    n3_ids = {r['id'] for r in n3_recs}

    curated_groups = []
    for grp in learning_curated.get('confusionGroups', []):
        if not (set(grp['nodeIds']) & n3_ids):
            continue
        curated_groups.append({
            'id': grp['id'],
            'type': grp['type'],
            'members': [
                {
                    'nodeId': nid,
                    'character': by_nid[nid]['character'],
                    'jlptLevel': by_nid[nid]['jlptLevel'],
                    'hanViet': by_nid[nid].get('hanViet', ''),
                }
                for nid in grp['nodeIds']
            ],
            'explanationVi': grp['explanationVi'],
            'reviewStatus': grp.get('reviewStatus', ''),
        })

    similar_raw = extracts['kanjiDbData']['similarTopByN3']
    algo_similar = [
        {
            'character': ch,
            'nodeId': next(r['id'] for r in n3_recs if r['character'] == ch),
            'sourceId': 'kanji-db-data',
            'locator': 'data/similar-kanji.tsv',
            'peers': peers,
        }
        for ch, peers in sorted(similar_raw.items())
    ]

    comp_families = collections.defaultdict(list)
    for rec in n3_recs:
        d = resolver.dossier(rec['id'])
        seen_comp = set()
        for c in d['components']:
            comp_ch = c['character']
            if not c['partial'] and comp_ch and comp_ch != rec['character'] and comp_ch not in seen_comp:
                seen_comp.add(comp_ch)
                comp_families[comp_ch].append({
                    'character': rec['character'],
                    'nodeId': rec['id'],
                    'direct': c['direct'],
                    'variant': c['variant'],
                })

    top_structural = []
    for comp_ch, members in comp_families.items():
        if len(members) >= 4:
            comp_rec = next((r for r in bundle['records'] if r['character'] == comp_ch), None)
            top_structural.append({
                'component': comp_ch,
                'componentLevel': comp_rec['jlptLevel'] if comp_rec else 'radical-only',
                'n3MemberCount': len(members),
                'members': sorted(members, key=lambda m: (not m['direct'], m['nodeId'])),
            })
    top_structural.sort(key=lambda x: (-x['n3MemberCount'], x['component']))

    return {
        'schemaVersion': 1,
        'phase': '10.5D.3',
        'separationNotice': (
            'Nhóm dễ nhầm biên tập (curated confusion groups), độ tương đồng hình dáng ngoài nguồn (kanji-db-data similar-kanji.tsv), '
            'họ thành phần cấu tạo KanjiVG, và họ biểu âm có nguồn được tách hoàn toàn độc lập; tuyệt đối không đánh đồng tương đồng mặt chữ '
            'với quan hệ biểu âm hay từ nguyên.'
        ),
        'curatedConfusionGroupCount': len(curated_groups),
        'curatedConfusionGroups': curated_groups,
        'algorithmicSimilarCharCount': len(algo_similar),
        'algorithmicSimilarPairCount': extracts['kanjiDbData']['similarKanjiCount'],
        'algorithmicSimilarPairs': algo_similar,
        'majorStructuralFamilyCount': len(top_structural),
        'majorStructuralFamilies': top_structural,
        'sourcedPhoneticFamilyCount': len(phon_doc['families']),
    }


def build_n3_batch_sources(root, inputs, specs, batch_tag):
    """Build checksum-pinned isolated source registries per N3 batch."""
    root = Path(root)
    bundle = inputs['bundle']
    curated = inputs['curated']
    catalog = inputs['catalog']
    extracts = inputs['extracts']
    by_nid = {r['id']: r for r in bundle['records']}

    legacy_exact = {}
    legacy_files = {}
    kai_exact = {}
    for spec in specs:
        dsrc = spec['derivationSource']
        nid = spec['nodeId']
        ch = by_nid[nid]['character']
        loc = dsrc['locator']
        sid = dsrc['sourceId']
        if sid == 'legacy-curated' or sid.startswith('legacy:'):
            leg0_id = catalog['nodes'][nid]['legacyOrder'][0]
            leg0_item = catalog['items'][leg0_id][0]
            mc.require(leg0_item['sourceRefs'][0]['locator'] == loc, f'Legacy locator mismatch for {ch}')
            legacy_exact[loc] = {'character': ch, 'textVi': leg0_item['textVi']}
            if sid == 'legacy-curated':
                rel = 'data/mnemonics-curated.json'
            else:
                batch_name = sid.split(':', 1)[1]
                rel = f'data/enrichment-batches/{batch_name}.tsv'
            legacy_files[rel] = mc.file_hash(root / rel)
        elif sid == 'licensed-kai':
            kai_row = extracts['licensedKai'][ch]
            mc.require(kai_row['locator'] == loc, f'Kai locator mismatch for {ch}')
            kai_exact[loc] = {'character': ch, 'textVi': kai_row['textVi']}
        else:
            mc.require(False, f'Unsupported derivationSource {sid} for {ch}')

    sources = {}
    if legacy_exact:
        combined_rev = mc.digest(mc.encoded(legacy_files))
        sources[f'project-legacy-n3-{batch_tag}'] = {
            'url': 'data/enrichment-manifest.json',
            'revision': combined_rev,
            'license': 'CC-BY-SA-4.0',
            'attribution': (
                bundle['sources']['phase10.4-editorial']['attribution']
                + f' Scoped N3 {batch_tag.upper()} legacy excerpts pinned in docs/research/phase10.5d3/.'
            ),
            'scope': 'project-association',
            'permittedRoles': ['mnemonic-association', 'hanviet-association'],
            'redistributable': True,
            'exactTexts': legacy_exact,
            'files': legacy_files,
        }
    if kai_exact:
        kai_meta = copy.deepcopy(curated['sources']['licensed-kai'])
        kai_meta['exactTexts'] = kai_exact
        sources[f'licensed-kai-n3-{batch_tag}'] = kai_meta
    return sources


def compile_n3_item(spec, inputs, resolver, sources, batch_tag):
    """Compile one N3 candidate item cleanly with strict candidate status (zero auto-approval)."""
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

    dsrc = spec['derivationSource']
    orig_sid = dsrc['sourceId']
    if orig_sid == 'licensed-kai':
        mapped_sid = f'licensed-kai-n3-{batch_tag}'
        mod_vi = (
            'Biên tập tiếng Việt có kiểm chứng KanjiVG và nghĩa tiếng Nhật KANJIDIC2 từ bản gốc Kai (CC BY 4.0); '
            + spec['reasonVi']
        )
    else:
        mapped_sid = f'project-legacy-n3-{batch_tag}'
        mod_vi = (
            'Biên tập lại câu mẹo tiếng Việt từ bản ghi dự án (CC BY-SA 4.0), đối chiếu cấu trúc KanjiVG và nghĩa KANJIDIC2; '
            + spec['reasonVi']
        )

    loc = dsrc['locator']
    src_excerpt = sources[mapped_sid]['exactTexts'].get(loc)
    mc.require(src_excerpt is not None, f'Missing exact excerpt for {ch}: {mapped_sid}#{loc}')
    source_ref = {'sourceId': mapped_sid, 'locator': loc}

    anchors = [nb.compile_anchor_span(spec['textVi'], a, occ_map, ch) for a in spec['anchors']]
    spans = sorted((a['startCodepoint'], a['endCodepoint']) for a in anchors)
    for idx in range(len(spans) - 1):
        mc.require(spans[idx][1] <= spans[idx + 1][0], f'Overlapping anchor spans in {ch}')

    if spec['classification'] == 'component-association':
        relationships = na.build_phonetic_relationships(rec, dossier, extracts)
        anchored_occ_ids = {oid for a in anchors if a['referenceKind'] != 'target' for oid in a['occurrenceIds']}
        relationships = [rel for rel in relationships if rel['occurrenceId'] in anchored_occ_ids]
        kind_val = 'mnemonic-association'
        label_vi = 'Cấu tạo & gợi hình'
    else:
        relationships = []
        kind_val = 'visual-association'
        label_vi = 'Gợi hình'

    comp_occ_ids = [oid for a in anchors if a['referenceKind'] != 'target' for oid in a['occurrenceIds']]
    recon_vi = spec.get('reconstructionVi') or spec['shapeLinkVi']
    if spec['classification'] == 'shape-image':
        shape_review = {
            'status': 'candidate',
            'authority': 'assistant-screening',
            'reviewer': 'coding-assistant; owner shape review pending',
            'date': GENERATED_DATE,
            'decisionRef': '',
            'coverage': 'sufficient',
            'reconstructionVi': recon_vi,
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
            'reconstructionVi': recon_vi,
            'usefulAnchorOccurrenceIds': list(dict.fromkeys(comp_occ_ids)),
            'featureStrokeIds': [],
            'imageBasis': '',
        }
        image_exc = ''

    item = {
        'id': mc.candidate_id(nid, spec['textVi']),
        'revision': 1,
        'nodeId': nid,
        'textVi': spec['textVi'],
        'kind': kind_val,
        'labelVi': label_vi,
        'origin': 'assistant-editorial',
        'transformation': None,
        'sourceRefs': [source_ref],
        'sourceChangeVi': mod_vi,
        'anchorSpans': anchors,
        'relationships': relationships,
        'review': {
            'status': 'candidate',
            'authority': 'assistant-screening',
            'reviewer': 'coding-assistant; owner approval pending',
            'date': GENERATED_DATE,
            'decisionRef': '',
            'rationaleVi': spec['reasonVi'],
        },
        'classification': spec['classification'],
        'shapeLinkVi': spec['shapeLinkVi'],
        'shapeReview': shape_review,
        'imageExceptionVi': image_exc,
        'limitationsVi': spec['limitationsVi'],
        'japaneseCompatibility': None,
        'supersedes': spec.get('supersedesSpec') or {'id': leg0_id, 'revision': 1},
        'derivation': {
            'sourceRef': source_ref,
            'originalTextSha256': mc.digest(src_excerpt['textVi'].encode('utf8')),
            'modificationsVi': mod_vi,
        },
    }
    reuse_kind = 'derive-from-licensed-kai' if orig_sid == 'licensed-kai' else 'derive-from-legacy'
    return item, reuse_kind


def render_audit_markdown(audit_doc):
    c = audit_doc['classificationCounts']
    lines = [
        '# Audit 387 Kanji N3 — Phase 10.5D.3',
        '',
        'Rà soát toàn bộ **387 Kanji N3** từ dữ liệu nguồn đã khóa (`data/kanji.json`, `KanjiVG`, `KANJIDIC2`, `data/mnemonic-catalog.json`, `licensed-kai` CC BY 4.0, `kanji-db-data` CC BY-SA 4.0, `kanjium` CC BY-SA 4.0) kết nối với **249 primary đã xuất bản** (`83 N5 + 166 N4` ở `10.5d2-n4-batch5-approved`). Không tự phê duyệt hay xuất bản candidate mới.',
        '',
        '## Thống kê phân loại 387 chữ N3',
        '',
        '| Phân loại | Số lượng | Tỷ lệ | Ý nghĩa |',
        '| --- | ---: | ---: | --- |',
        f"| `retain` | {c['retain']} | {c['retain']*100/387:.1f}% | Giữ nguyên (chưa có N3 nào được xuất bản trước đó) |",
        f"| `format` | {c['format']} | {c['format']*100/387:.1f}% | Chỉ chuẩn hóa NFC/khoảng trắng |",
        f"| `licensed-reuse` | {c['licensed-reuse']} | {c['licensed-reuse']*100/387:.1f}% | Tổ hợp tái sử dụng & biên tập từ Kai CC BY 4.0 |",
        f"| `editorial-rework` | {c['editorial-rework']} | {c['editorial-rework']*100/387:.1f}% | Tổ hợp biên tập lại từ legacy project + anchor chuẩn |",
        f"| `shape-image` | {c['shape-image']} | {c['shape-image']*100/387:.1f}% | Chữ đơn 0 thành phần có nghĩa (`3`) hoặc `<=6` nét trực quan `simple-glyph` (`19`) |",
        f"| `needs-evidence` | {c['needs-evidence']} | {c['needs-evidence']*100/387:.1f}% | Giữ nguyên trạng thái thiếu chứng cứ cấu trúc đầy đủ trong KanjiVG (`表・現・球・望・様・声・段・飛・馬・師・舞・僅・散`) |",
        '',
        '## Bảng Dossier 387 Kanji N3 (theo thứ tự phụ thuộc học tập)',
        '',
        '| # | Tầng | Batch | Chữ | Hán Việt | Nghĩa Việt | On | Kun | Trực tiếp / Lồng nhau | Liên kết N5–N4 | Biểu âm nguồn | Phân loại | Khoảng trống & ghi chú |',
        '| ---: | ---: | --- | :---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ]
    for r in audit_doc['dossiers']:
        on_s = '、'.join(r['onyomi']) or '—'
        kun_s = '、'.join(r['kunyomi']) or '—'
        comp_s = '; '.join(r['directComponents']) or f"Chữ đơn {r['strokeCount']} nét"
        if r['nestedComponents']:
            comp_s += f" | Lồng: {'; '.join(r['nestedComponents'])}"
        links = ', '.join(r['n5ApprovedLinks'] + r['n4ApprovedLinks']) or '—'
        ph_s = '; '.join(r['phoneticClaims']) or '—'
        lines.append(
            f"| {r['dependencyRank']} | {r['dependencyLayer']} | `{r['batchKey']}` | {r['character']} | {na.escape_md(r['hanViet'])} | "
            f"{na.escape_md(', '.join(r['meaningVi'][:3]))} | {na.escape_md(on_s)} | {na.escape_md(kun_s)} | "
            f"{na.escape_md(comp_s)} | {na.escape_md(links)} | {na.escape_md(ph_s)} | `{r['classification']}` | {na.escape_md(r['evidenceGapVi'])} |"
        )
    return '\n'.join(lines) + '\n'


def render_dependency_markdown(dep_doc):
    layer_counts = collections.Counter(r['layer'] for r in dep_doc['order'])
    top_l1_prereqs = collections.Counter(p for r in dep_doc['order'] if r['layer'] == 1 for p in r['n3Prereqs'])
    l1_examples = '/'.join(ch for ch, _ in top_l1_prereqs.most_common(12))
    l2_examples = ', '.join(
        f"`{r['character']} ← {'・'.join(r['n3Prereqs'])}` (`{r['batchKey']}`)"
        for r in dep_doc['order']
        if r['layer'] == 2
    )
    lines = [
        '# Thứ tự phụ thuộc học tập N3 — Phase 10.5D.3',
        '',
        f"> **Lưu ý:** {dep_doc['nonAuthoritativeNotice']}",
        '',
        '## Phân tầng cấu tạo N3 (Topological Layers)',
        '',
        f"- **Tầng 0 (`{layer_counts[0]}` chữ):** Không phụ thuộc chữ N3 khác (chữ đơn gốc, hình thể <=6 nét, chữ N3 chỉ ghép từ thành phần N5–N4 đã duyệt hoặc bộ thủ độc lập). `Batch 1–2` thuộc hoàn toàn Tầng 0.",
        f"- **Tầng 1 (`{layer_counts[1]}` chữ):** Phụ thuộc thành phần N3 ở Tầng 0 (tiêu biểu từ `{l1_examples}`).",
        f"- **Tầng 2 (`{layer_counts[2]}` chữ):** Phụ thuộc thành phần N3 ở Tầng 1 ({l2_examples}).",
        '- **Tuân thủ DAG liên batch:** Mọi candidate trong `Batch k` (`k = 2..8`) chỉ phụ thuộc thành phần N3 đã nằm ở `Batch < k` (`0` chu trình, `0` phụ thuộc vào 13 chữ `needs-evidence`).',
        '',
        '## Phân tách 5 loại quan hệ (không suy diễn chéo)',
        '',
    ]
    for k, v in TAXONOMY_DISTINCTION.items():
        lines.append(f"- `{k}`: {v}")
    lines += [
        '',
        '## Danh sách 387 Kanji N3 theo thứ tự phụ thuộc',
        '',
        '| # | Tầng | Batch | Chữ | Hán Việt | Nét | ĐK N3 trước | Liên kết N5–N4 | Dùng trong N3 | Biểu âm nguồn | Cờ Variant / Partial |',
        '| ---: | ---: | --- | :---: | --- | ---: | --- | --- | ---: | --- | --- |',
    ]
    for r in dep_doc['order']:
        pre = '、'.join(r['n3Prereqs']) or '—'
        links = '、'.join(r['n5ApprovedLinks'] + r['n4ApprovedLinks']) or '—'
        ph = ', '.join(r['phoneticComponents']) or '—'
        fl = ', '.join(r['variantFlags'] + r['partialFlags']) or '—'
        lines.append(
            f"| {r['rank']} | {r['layer']} | `{r['batchKey']}` | {r['character']} | {na.escape_md(r['hanViet'])} | {r['strokeCount']} | "
            f"{na.escape_md(pre)} | {na.escape_md(links)} | {r['n3UsageCount']} | {na.escape_md(ph)} | {na.escape_md(fl)} |"
        )
    return '\n'.join(lines) + '\n'


def render_phonetic_markdown(phon_doc):
    ne_ph = '、'.join(phon_doc['eligibleInNeedsEvidenceChars'])
    ne_note = f" + `{phon_doc['eligibleClaimCount'] - phon_doc['eligibleInCandidatesClaimCount']}` claim trên `{len(phon_doc['eligibleInNeedsEvidenceChars'])}` chữ giữ ở `needs-evidence`: `{ne_ph}`" if ne_ph else ' (`0` claim bị giữ ở `needs-evidence`)'
    lines = [
        '# Báo cáo họ biểu âm có nguồn (N3) — Phase 10.5D.3',
        '',
        f"- **Tổng trích xuất thô N3 (`kanji-db-data` + `kanjium`):** `{phon_doc['rawClaimCount']}` mục.",
        f"- **Đủ điều kiện `phonetic-relationship`:** `{phon_doc['eligibleClaimCount']}` claim trên **`{len(phon_doc['eligibleUniqueN3Chars'])}` chữ N3** (`{phon_doc['eligibleInCandidatesClaimCount']}` claim trên `{len(phon_doc['eligibleInCandidatesUniqueChars'])}` chữ thuộc 8 batch candidate{ne_note}).",
        f"- **Bị loại do không thỏa điều kiện nguồn + KanjiVG + On overlap:** `{phon_doc['ineligibleClaimCount']}` mục.",
        '',
        '## Chuẩn 5 phân biệt quan hệ',
        '',
    ]
    for k, v in phon_doc['taxonomyDistinction'].items():
        lines.append(f"- `{k}`: {v}")
    cross_phon_lines = []
    for f in phon_doc['families']:
        if f['n5Members'] or f['n4Members']:
            prev_parts = [f"**{m['character']}** (`N5`)" for m in f['n5Members']] + [f"**{m['character']}** (`N4`)" for m in f['n4Members']]
            n3_parts = [f"**{m['character']}** (`N3`, {m['status']})" for m in f['n3Members']]
            on_s = '・'.join(sorted({o for m in f['n3Members'] for o in m['sharedOn']}))
            cross_phon_lines.append(f"- `{f['phoneticComponent']} ({on_s})`: {'・'.join(prev_parts)} ↔ {'・'.join(n3_parts)}.")
    comp_lvl_lines = []
    for f in phon_doc['families']:
        if f['componentLevel'] in ('N5', 'N4'):
            n3_parts = '・'.join(f"**{m['character']}** ([{'・'.join(m['sharedOn'])}], {m['status']})" for m in f['n3Members'])
            comp_lvl_lines.append(f"- Thành phần `{f['phoneticComponent']}` (`{f['componentLevel']}`) → {n3_parts}.")
    lines += [
        '',
        '## Liên kết họ biểu âm giữa N5–N4 và N3 (trích xuất trực tiếp từ dữ liệu)',
        '',
        *cross_phon_lines,
        '',
        '### Họ biểu âm có thành phần gốc thuộc N5–N4',
        '',
        *comp_lvl_lines,
        '- Lưu ý: không sửa snapshot của 249 primary đã xuất bản và không suy diễn âm On chỉ từ thành phần tương tự.',
        '',
        '## Các họ biểu âm hợp lệ trong N3 (kết nối N5–N4 liên quan)',
        '',
        '| Thành phần biểu âm | Cấp | Âm On TP | Chữ N3 (On trùng · nguồn · trạng thái) | Liên kết N5–N4 |',
        '| :---: | :---: | --- | --- | --- |',
    ]
    for f in phon_doc['families']:
        n3_str = '; '.join(
            f"{m['character']} ({'・'.join(m['sharedOn'])} · {', '.join(s.split(' ')[0] for s in m['sources'])}, {m['status']})"
            for m in f['n3Members']
        )
        prev = [
            *(f"{m['character']} ({'・'.join(m['sharedOn'])}, N5)" for m in f['n5Members']),
            *(f"{m['character']} ({'・'.join(m['sharedOn'])}, N4)" for m in f['n4Members']),
        ]
        prev_str = '; '.join(prev) or '—'
        lines.append(
            f"| {f['phoneticComponent']} | {f['componentLevel']} | {na.escape_md('、'.join(f['componentOn']) or '—')} | "
            f"{na.escape_md(n3_str)} | {na.escape_md(prev_str)} |"
        )
    lines += [
        '',
        '## Các mục nguồn thô không đủ điều kiện (không tự suy diễn biểu âm)',
        '',
        '| Chữ | Thành phần nguồn | Nguồn (Locator) | On mục tiêu | On thành phần | Trùng On | Full Occ | Lý do loại |',
        '| :---: | :---: | --- | --- | --- | --- | :---: | --- |',
    ]
    for c in phon_doc['ineligibleClaims']:
        why = c.get('rejectionReasonVi') or 'Không đủ điều kiện'
        lines.append(
            f"| {c['subject']} | {c['component']} | {c['sourceId']} (`{c['locator']}`) | "
            f"{'、'.join(c['targetReadings']) or '—'} | {'、'.join(c['componentReadings']) or '—'} | "
            f"{'、'.join(c['literalOnOverlap']) or '—'} | {'Có' if c['hasFullOccurrence'] else 'Không'} | {why} |"
        )
    return '\n'.join(lines) + '\n'


def render_structural_confusable_markdown(sc_doc):
    lines = [
        '# Nhóm cấu tạo, cặp dễ nhầm & Tương đồng hình dáng N3 — Phase 10.5D.3',
        '',
        f"> **Nguyên tắc tách lớp dữ liệu:** {sc_doc['separationNotice']}",
        '',
        f"## 1. Nhóm dễ nhầm được biên tập sẵn (`data/learning-curated.json`: `{sc_doc['curatedConfusionGroupCount']}` nhóm chạm N3)",
        '',
        '| ID nhóm | Loại | Thành viên | Giải thích đối chiếu | Trạng thái duyệt |',
        '| --- | --- | --- | --- | --- |',
    ]
    for g in sc_doc['curatedConfusionGroups']:
        mems = ' · '.join(f"{m['character']} ({m['jlptLevel']})" for m in g['members'])
        lines.append(f"| `{g['id']}` | `{g['type']}` | {mems} | {na.escape_md(g['explanationVi'])} | `{g['reviewStatus']}` |")

    lines += [
        '',
        f"## 2. Độ tương đồng hình dáng từ nguồn ngoài (`kanji-db-data/data/similar-kanji.tsv`: `{sc_doc['algorithmicSimilarCharCount']}` chữ N3 / `{sc_doc['algorithmicSimilarPairCount']}` cặp)",
        '',
        '- Ghi chú: đây là độ tương đồng thuật toán/kho ngoài (`one-part` / `two-parts`), **không** phải nhóm lỗi biên tập và **không** phải quan hệ biểu âm/từ nguyên.',
        '',
        '| Chữ N3 | Top chữ tương đồng theo `kanji-db-data` (cấp · loại khớp) |',
        '| :---: | --- |',
    ]
    for row in sc_doc['algorithmicSimilarPairs']:
        peers = ', '.join(f"{p['character']} ({p['level'] or '?'}, {p['score']})" for p in row['peers'])
        lines.append(f"| {row['character']} | {na.escape_md(peers)} |")

    lines += [
        '',
        f"## 3. Họ thành phần cấu tạo chung trong N3 (`{sc_doc['majorStructuralFamilyCount']}` họ từ 4 chữ N3 trở lên)",
        '',
        '| Thành phần KanjiVG | Cấp | Số chữ N3 | Danh sách chữ N3 (trực tiếp / lồng nhau) |',
        '| :---: | :---: | ---: | --- |',
    ]
    for f in sc_doc['majorStructuralFamilies']:
        mems = ' '.join(f"{m['character']}{'' if m['direct'] else '*'}" for m in f['members'])
        lines.append(f"| {f['component']} | {f['componentLevel']} | {f['n3MemberCount']} | {na.escape_md(mems)} |")
    lines += [
        '',
        '## 4. Kiểm tra khả năng đối chiếu qua Comparison hiện có (không phát triển UI mới)',
        '',
        '- **9 nhóm dễ nhầm biên tập (`data/learning-curated.json`):** Toàn bộ chữ N3 trong các nhóm này (`未・末`, `王`, `石`, `太`, `由・申`, `全`, `晴・情`, `打`) đều mang mẹo gợi nhớ hoặc đối chiếu đặc điểm nét phân biệt rõ ràng khi mở song song trong Comparison (`未` ngang trên ngắn vs `末` ngang trên dài; `石` ngang trên đầu nét phẩy vs `右` ngang cắt nét phẩy; `太` chấm giữa dưới vs `大` không chấm & `犬` chấm trên phải; `全` dưới mái `人` không có 2 chấm như `金`; `由` sổ nhô đỉnh vs `申` sổ xuyên 2 đầu).',
        '- **205 cặp tương đồng từ `kanji-db-data/data/similar-kanji.tsv`:** Giữ hoàn toàn trong lớp dữ liệu `similar-kanji` (`one-part` / `two-parts`), không tự động biến thành quan hệ `phonetic-relationship` hay `semantic-relationship`.',
        '',
        '*Ghi chú:* Dấu `*` biểu thị thành phần xuất hiện ở mức lồng nhau (`direct: false`), giữ nguyên phân biệt với quan hệ biểu âm (`n3-phonetic-families.json`).',
        '',
    ]
    return '\n'.join(lines)


def compute_union_stroke_coverage(item, rec, resolver):
    """Compute exact union stroke coverage vs occurrence sum so shared-junction strokes are never double-counted."""
    nid = item['nodeId']
    dos = resolver.dossier(nid)
    occ_map = {o['occurrenceId']: o for o in dos['components']}
    glyph = resolver.glyphs[nid]
    all_strokes = {s['id'] for s in glyph['strokes']}
    union_s = set()
    sum_s = 0
    comp_sets = []
    overlap_details = []
    for a in item['anchorSpans']:
        if a['referenceKind'] == 'target':
            continue
        ss = set().union(*(set(occ_map[oid]['strokeIds']) for oid in a['occurrenceIds']))
        for prev_ch, prev_ss in comp_sets:
            inter = ss & prev_ss
            if inter:
                mc.require(not (ss <= prev_ss) and not (prev_ss <= ss), f'Nested subset anchor overlap in {rec["character"]}: {prev_ch} vs {a["character"]}')
                overlap_details.append({'components': [prev_ch, a['character']], 'sharedStrokeIds': sorted(inter)})
        comp_sets.append((a['character'], ss))
        sum_s += len(ss)
        union_s |= ss
    return {
        'glyphStrokeCount': len(all_strokes),
        'kanjidicStrokeCount': rec['strokeCount'],
        'unionStrokeCount': len(union_s),
        'sumOccurrenceStrokeCount': sum_s,
        'overlapStrokeCount': sum_s - len(union_s),
        'uncoveredStrokeCount': len(all_strokes) - len(union_s),
        'overlapPairs': overlap_details,
    }


def render_review_markdown(doc):
    lines = [
        f"# Owner Content & Shape Review — {doc['titleVi']}",
        '',
        f"- **Manifest:** `{doc['manifestVersion']}` (`{len(doc['rows'])}` candidate N3 · `releaseCatalogVersion: null`)",
        '- **Phê duyệt tự động:** `0` (`review.status: candidate`, `shapeReview.status: candidate`, `decisionRef: ""`)',
        '- **Thay đổi bản đã xuất bản:** `0` (giữ nguyên `249` primary: `83 N5 + 166 N4` của gói `10.5d2-n4-batch5-approved`)',
        '',
        '## Bảng duyệt nhanh (ưu tiên Kanji, Cấu tạo & Mẹo nhớ)',
        '',
        '| # | Kanji (Hán Việt · Nghĩa) | Cấu tạo / Dạng chữ | Mẹo nhớ tiếng Việt đề xuất | Ghi chú duyệt |',
        '| --- | --- | --- | --- | --- |',
    ]
    for idx, r in enumerate(doc['rows'], 1):
        ch_cell = f"**{r['character']}**<br>{na.escape_md(r['hanViet'])} · {na.escape_md(', '.join(r['meaningVi'][:3]))}"
        tag = f"`{r['imageBasis']}`" if r['imageBasis'] else '`component-association`'
        struct_cell = f"{na.escape_md(r['structureLabel'])}<br>{tag}"
        notes = []
        if r['phoneticClaimsCount']:
            notes.append(f"Biểu âm nguồn ({r['phoneticClaimsCount']})")
        if r['mnemonicAssociationAnchors']:
            notes.append('`mnemonic-association`: ' + ', '.join(r['mnemonicAssociationAnchors']))
        if r['variantFlagsInAnchors']:
            notes.append('`variant`: ' + ', '.join(r['variantFlagsInAnchors']))
        notes.append(r['reasonVi'])
        lines.append(f"| {idx} | {ch_cell} | {struct_cell} | {na.escape_md(r['proposedTextVi'])} | {na.escape_md(' · '.join(notes))} |")

    lines += [
        '',
        f"<details><summary>Chi tiết kỹ thuật ({len(doc['rows'])} candidate — ID, bản v1 bảo toàn, nguồn &amp; giới hạn)</summary>",
        '',
        '| # | Kanji (`nodeId`) | Trạng thái | ID candidate | Bản v1 được bảo toàn | Nguồn &amp; Giới hạn |',
        '| --- | --- | --- | --- | --- | --- |',
    ]
    for idx, r in enumerate(doc['rows'], 1):
        srcs = ', '.join(f"`{s['sourceId']}` (`{s['locator']}`)" for s in r['sourceRefs'])
        prior_id = f"`{r['supersededCandidateId']}`" if r.get('supersededCandidateId') else '—'
        lines.append(f"| {idx} | **{r['character']}** (`{r['nodeId']}`) | `{r['editorialStatus']}` | `{r['proposedCandidateId']}` | {prior_id} | {srcs} — {na.escape_md(r['limitationsVi'])} |")
    lines += ['', '</details>', '']
    return '\n'.join(lines)


def render_before_after_markdown(summary_doc):
    edits = summary_doc['beforeAfterEdits']
    resolved = summary_doc['resolvedFromNeedsEvidence']
    lines = [
        '# Bảng Before / After — Final N3 Editorial Review (Phase 10.5D.3)',
        '',
        f"- **Tổng candidate chỉnh sửa (`edited-review`):** `{len(edits)}` chữ (toàn bộ `26` bản v1 cũ được bảo toàn nguyên văn với ID bất biến trong `priorCandidates` và nối `supersedes`).",
        f"- **Giải quyết thêm từ `needs-evidence` (`resolved-needs-evidence`):** `{len(resolved)}` chữ (`望・様・声・散・段・現・球`, `0` partial anchor; trong đó `望・様・球` đối chiếu tiền lệ đã xuất bản `理` còn `現` đối xứng trực tiếp `理`).",
        f"- **Giữ nguyên không đổi từ v1 (`retained-v1`):** `{summary_doc['retainedUnchangedCount']}` chữ.",
        f"- **Giữ tại `needs-evidence`:** `{summary_doc['needsEvidenceCount']}` chữ (`表・飛・馬・師・舞・僅`).",
        '',
        f'## 1. Bảng Before / After cho {len(edits)} câu đã chỉnh sửa',
        '',
        '| # | Batch | Chữ | Before (v1 được bảo toàn + ID) | After (v2 biên tập lại + ID mới) | Lý do chỉnh sửa |',
        '| ---: | --- | :---: | --- | --- | --- |',
    ]
    for i, e in enumerate(edits, 1):
        lines.append(
            f"| {i} | `{e['batchKey']}` | **{e['character']}** | {na.escape_md(e['beforeTextVi'])}<br>`{e['beforeId']}` | {na.escape_md(e['afterTextVi'])}<br>`{e['afterId']}` | {na.escape_md(e['reasonVi'])} |"
        )
    lines += [
        '',
        f'## 2. {len(resolved)} chữ được giải quyết từ `needs-evidence` (`resolved-needs-evidence`)',
        '',
        '| # | Batch | Chữ | Node ID | Candidate đề xuất (`resolved-needs-evidence`) | Căn cứ KanjiVG & biểu âm nguồn (0 partial) |',
        '| ---: | --- | :---: | --- | --- | --- |',
    ]
    for i, r in enumerate(resolved, 1):
        lines.append(f"| {i} | `{r['batchKey']}` | **{r['character']}** | `{r['nodeId']}` | {na.escape_md(r['textVi'])}<br>`{r['id']}` | {na.escape_md(r['reasonVi'])} |")
    lines.append('')
    return '\n'.join(lines)


def render_needs_evidence_markdown(editorial_doc, audit_doc, extracts, resolver):
    ne = editorial_doc['retainedNeedsEvidence']
    by_nid = {r['nodeId']: r for r in audit_doc['dossiers']}
    resolved_chars = ['望', '様', '声', '散', '段', '現', '球']
    lines = [
        '# Khoảng trống chứng cứ N3 (`needs-evidence`) & Backlog N5–N4 (`無・飲・飯・鳥`) — Phase 10.5D.3',
        '',
        f"- **Kết quả rà soát Final Editorial Review:** Đã giải quyết thành công **`7/13`** chữ sang candidate `component-association` hợp lệ không dùng partial anchor (`望・様・声・散・段・現・球`), đưa số chữ N3 giữ lại `needs-evidence` xuống còn **`{len(ne)}/387`** chữ (`表・飛・馬・師・舞・僅`).",
        '- **Không nới lỏng tiêu chuẩn:** Không giả lập full occurrence từ `kvg:partial="true"`, không nới lỏng `primary_eligible`, và vẫn giữ `無・飲・飯・鳥` ở `needs-evidence`.',
        '',
        '## 1. 7 chữ N3 vừa được giải quyết (`resolved-needs-evidence`, `0` partial anchor)',
        '',
        "- **Đối chiếu tiền lệ đã xuất bản `理` (`kanji-7406`, `10.5d2-n4-batch2-approved`, Release #6):** `理` đạt `7/11` nét full (`里`, `63.6%`) + mô tả trực quan 4 nét ngọc bên trái (`partial 王` không gắn anchor) và giữ biểu âm nguồn `里 (リ)`.",
        '- Trên cùng nguyên tắc không gắn partial anchor:',
        '  - **現** (`11s`): `見` full `7/11` nét (`63.6%`) + mô tả 4 nét ngọc bên trái (đối xứng trực tiếp `理`).',
        '  - **球** (`11s`): `求` full `7/11` nét (`63.6%`) + mô tả 4 nét ngọc bên trái + giữ 2 biểu âm nguồn `求 [キュウ]`.',
        '  - **望** (`11s`): `亡 + 月` full `7/11` nét (`63.6%`) + mô tả 4 nét bậc vương bên dưới + giữ biểu âm nguồn `亡 [ボウ・モウ]`.',
        '  - **様** (`14s`): `木 + 羊` full `10/14` nét (`71.4%`) + mô tả 4 nét nước tỏa góc dưới phải (`partial 氺` không gắn anchor) + giữ biểu âm nguồn `羊 [ヨウ]`.',
        '  - **散** (`12s`): `月 + 攵` full `8/12` nét (`66.7%`) + mô tả 4 nét giàn cỏ góc trên trái (`s1..s4`).',
        '  - **声** (`7s`): `士` full `3/7` nét (`42.9%`) + mô tả chính xác 4 nét khung hộp phía dưới (`s4..s7`).',
        '  - **段** (`9s`): `殳` full `4/9` nét (`44.4%`) + mô tả chính xác 5 nét xếp bậc thang bên trái (`s1..s5`).',
        '',
        f'## 2. {len(ne)} chữ N3 giữ trạng thái `needs-evidence`',
        '',
        '| Chữ | Node ID | KANJIDIC2 / KanjiVG SVG | Full Union | Định vị KanjiVG | Phân tích khoảng trống cấu trúc & ghi chú |',
        '| :---: | --- | :---: | :---: | --- | --- |',
    ]
    for item in ne:
        nid = item['nodeId']
        d = by_nid[nid]
        g = resolver.glyphs[nid]
        dos = resolver.dossier(nid)
        all_s = {s['id'] for s in g['strokes']}
        full_s = set().union(*(set(c['strokeIds']) for c in dos['components'] if not c['partial'] and c['character']))
        kvg = f"data/upstream/kanjivg.zip#kanji/{g['filename']}"
        stroke_col = f"{d['strokeCount']} / {len(all_s)}"
        union_col = f"{len(full_s)}/{len(all_s)} ({len(full_s)*100/len(all_s):.1f}%)"
        lines.append(f"| {item['character']} | `{nid}` | {stroke_col} | {union_col} | `{na.escape_md(kvg)}` | {na.escape_md(item['reasonVi'])} |")

    lines += [
        '',
        '- **Lưu ý riêng cho `僅` (`kanji-50C5`):** Tồn tại sai lệch độ đếm nét giữa `data/kanji.json` (`12` nét theo KANJIDIC2) và `kanjivg.zip#kanji/050c5.svg` (`13` nét `s1..s13`, trong đó hợp các thành phần full chỉ phủ `8/13` nét = `61.5%`, bỏ trống cụm 5 nét `s6..s10`). Cần giữ `needs-evidence` để bảo toàn tính trung thực dữ liệu.',
        '',
        '## 3. Kết quả nghiên cứu bổ sung cho Backlog N5–N4 từ tập N3 (không nới lỏng kiểm định)',
        '',
        '| Chữ (Cấp) | Node ID | Khoảng trống hiện tại | Bằng chứng đối chiếu mới ghi nhận trong N3 & tiền lệ `理` | Kết luận xử lý |',
        '| :---: | --- | --- | --- | --- |',
        '| **無** (N5) | `kanji-7121` | `kvg:07121-g1` (8/12 nét) không mang nhãn thành phần; bên dưới có `灬` (`var=True`, 4s). | Chữ N3 **舞** (`kanji-821E`, 15s) dùng đúng cụm 6 nét trên không nhãn tương tự (`kvg:0821e-g1`); còn **馬・点・然・熱** dùng `灬` full không partial. | Giữ cả `無` và `舞` tại `needs-evidence`. |',
        '| **飲** (N4) | `kanji-98F2` | `飠` bên trái (`kvg:098f2-g1`, 8/12 nét = 66.7%) mang cờ `kvg:partial="true"`, phần full chỉ có `欠` (`4/12` = 33.3%). | Tập N3 có 5 chữ dùng `欠` (4s) full (`次・欲・資・盗・吹`). Khác với `理/現/球/望` (chỉ 4/11 nét `王` partial, còn >=63.6% full), ở `飲` có tới 8/12 nét bên trái là partial. | Giữ `飲` ở `needs-evidence` để tránh biến 8 nét phức tạp thành stroke cue phỏng đoán. |',
        '| **飯** (N4) | `kanji-98EF` | `飠` (`8/12` nét = 66.7%) mang `kvg:partial="true"`, phần full chỉ có `反` (`4/12` = 33.3%) dù `反` có biểu âm `[ハン]`. | Chữ N3 **返** (`kanji-8FD4`, 7s) dùng `反` (4s) hoàn chỉnh, xác nhận vướng mắc duy nhất của `飯` là khối `飠` partial 8 nét chiếm 2/3 chữ. | Giữ `飯` ở `needs-evidence`. |',
        '| **鳥** (N4) | `kanji-9CE5` | 7 nét thân chim không có node thành phần KanjiVG; chỉ có `灬` (`4/11` = 36.4%) ở đáy. | Chữ N3 **鳴** (`kanji-9CF4`, 14s) chứa nguyên khối **鳥** full không partial (`glyph-09cf4:o2`, 11/11 nét) cạnh `口` (3s). | `鳥` dùng được làm thành phần trong `鳴`, nhưng bản thân `鳥` thiếu phân rã KanjiVG nên giữ `needs-evidence`. |',
        '',
    ]
    return '\n'.join(lines)


def render_workload_markdown(summary_doc):
    c = summary_doc['classificationCounts387']
    r = summary_doc['sourceReuse']
    sc = summary_doc['strokeCoverageStats']
    lines = [
        '# Thống kê nguồn & Khối lượng biên tập N3 — Phase 10.5D.3 (Final Editorial Review)',
        '',
        f"- **Phạm vi N3:** `{summary_doc['totalN3']}` chữ (`{summary_doc['candidateCount']}` candidate active trong 8 batch DAG gồm `{summary_doc['retainedUnchangedCount']}` `retained-v1` + `{summary_doc['editedCount']}` `edited-review` + `{len(summary_doc['resolvedFromNeedsEvidence'])}` `resolved-needs-evidence`, cùng `{summary_doc['needsEvidenceCount']}` giữ `needs-evidence`).",
        f"- **Bản v1 được bảo toàn bất biến trong `priorCandidates`:** `{summary_doc['preservedPriorCount']}` revision.",
        f"- **Thay đổi bản đã xuất bản:** `{summary_doc['publishedPrimaryChanges']}` · **Phê duyệt tự động:** `{summary_doc['automaticApprovals']}` · **External LLM API calls:** `{summary_doc['externalLlmApiCalls']}`.",
        f"- **Liên kết kiến thức N5–N4 đã duyệt:** `{summary_doc['n3WithApprovedN5N4LinksCount']}/387` chữ N3 sử dụng ít nhất 1 thành phần N5-83 hoặc N4-166 đã xuất bản.",
        '',
        '## Phân bố 8 batch review (`<= 50` chữ / batch)',
        '',
        '| Batch | Manifest | Candidate active (+ v1 bảo toàn) | Trọng tâm |',
        '| --- | --- | ---: | --- |',
    ]
    for k in BATCH_KEYS:
        b = summary_doc['batchCounts'][k]
        lines.append(f"| `{k}` | `{b['manifestVersion']}` | {b['count']} (+{b['preservedPriorCount']}) | {na.escape_md(b['titleVi'])} |")
    lines += [
        '',
        f"## Thống kê tái sử dụng nguồn & Phủ nét hợp nhất (`{summary_doc['candidateCount']}` candidate active)",
        '',
        f"- Biên tập tái sử dụng từ legacy project (`data/mnemonics-curated.json` & `data/enrichment-batches/10.4-mnemonics-*.tsv`): **`{r['derive-from-legacy']}`** chữ.",
        f"- Biên tập tái sử dụng từ nguồn mở `licensed-kai` (CC BY 4.0, đối chiếu nghĩa Nhật KANJIDIC2 & nét KanjiVG): **`{r['derive-from-licensed-kai']}`** chữ.",
        f"- Tỷ trọng loại candidate: `{summary_doc['candidateCategoryCounts']['component-association']}` `component-association` + `{summary_doc['candidateCategoryCounts']['shape-image']}` `shape-image` (`19` `simple-glyph`, `3` `no-useful-decomposition`).",
        f"- Anchor `mnemonic-association`: `{summary_doc['mnemonicAssociationAnchorCount']}` · Claim biểu âm nguồn N3 (`kanji-db-data` + `kanjium`): **`{summary_doc['eligiblePhoneticClaimsInCandidates']}/132`** claim trên trọn vẹn **`{summary_doc['eligiblePhoneticUniqueCharsInCandidates']}/73`** chữ N3 (`0` claim bị kẹt ở `needs-evidence`).",
        f"- **Kiểm soát phủ nét hợp nhất (`component-association`):** `{sc['componentAssociationCount']}` chữ có tổng hợp nét rời `{sc['totalUnionStrokes']}/{sc['totalGlyphStrokes']}` (`overlapPairsCount: {sc['overlappingCandidatesCount']}` chữ giao đúng 1 nét nối khớp tại ranh giới bộ thủ; `0` chữ lồng tập con).",
        f"- Phân loại audit 387 chữ: `retain: {c['retain']}`, `format: {c['format']}`, `licensed-reuse: {c['licensed-reuse']}`, `editorial-rework: {c['editorial-rework']}`, `shape-image: {c['shape-image']}`, `needs-evidence: {c['needs-evidence']}`.",
        '',
    ]
    return '\n'.join(lines)


def build_outputs(root=ROOT, bundle_rev=None):
    root = Path(root)
    inputs = load_n3_inputs(root, bundle_rev=bundle_rev)
    bundle = inputs['bundle']
    catalog = inputs['catalog']
    published = inputs['published']
    editorial = inputs['editorial']
    extracts = inputs['extracts']
    resolver = mc.Resolver(bundle)

    by_nid = {r['id']: r for r in bundle['records']}
    pub_nids = set(published['nodes'].keys())
    published_by_level = collections.Counter(by_nid[nid]['jlptLevel'] for nid in pub_nids)
    mc.require(published_by_level == {'N5': 83, 'N4': 166}, f'Unexpected baseline published counts: {dict(published_by_level)}')

    dep_doc = build_n3_dependency_order(bundle, resolver, extracts, published, editorial)
    rank_by_nid = {row['nodeId']: row for row in dep_doc['order']}

    ne_map = {x['nodeId']: x for x in editorial['retainedNeedsEvidence']}
    all_candidate_nids = {
        spec['nodeId']
        for bk in BATCH_KEYS
        for spec in editorial['batches'][bk]['candidates']
    }
    phon_doc = build_phonetic_family_report(bundle, resolver, extracts, pub_nids, all_candidate_nids, set(ne_map.keys()))
    sc_doc = build_structural_and_confusable_report(bundle, resolver, extracts, inputs['learningCurated'], phon_doc)

    all_prior_items = []
    before_after_edits = []
    resolved_rows = []
    batch_rows_all = {}
    manifests = {}
    review_docs = {}
    reuse_counts = collections.Counter()
    cat_counts = collections.Counter()
    cand_by_nid = {}
    stroke_cov_by_nid = {}

    for batch_key in BATCH_KEYS:
        bcfg = editorial['batches'][batch_key]
        specs = bcfg['candidates']
        prior_specs = bcfg.get('priorCandidates', [])
        mc.require(1 <= len(specs) <= 50, f'{batch_key} must have 1..50 candidates (got {len(specs)})')
        batch_sources = build_n3_batch_sources(root, inputs, specs + prior_specs, batch_key)

        prior_items = []
        prior_by_nid = {}
        for pspec in prior_specs:
            pnid = pspec['nodeId']
            mc.require(pnid not in prior_by_nid, f'Duplicate prior candidate node {pnid} in {batch_key}')
            pitem, _ = compile_n3_item(pspec, inputs, resolver, batch_sources, batch_key)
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
            mc.require(rec['jlptLevel'] == 'N3', f'{batch_key} must be N3 only: {ch}')
            mc.require(nid not in pub_nids, f'{batch_key} overlaps published primary: {ch}')
            mc.require(nid not in cand_by_nid, f'Duplicate candidate across batches: {ch}')

            item, reuse_kind = compile_n3_item(spec, inputs, resolver, batch_sources, batch_key)
            mc.require(item['review']['status'] == 'candidate' and item['review']['decisionRef'] == '', f'Auto-approval forbidden: {ch}')
            mc.require(item['shapeReview']['status'] == 'candidate' and item['shapeReview']['decisionRef'] == '', f'Auto shape-approval forbidden: {ch}')
            mc.require(mc.primary_eligible(item, ch, resolver, publishing=False), f'Candidate fails primary_eligible: {ch}')

            cov = compute_union_stroke_coverage(item, rec, resolver)
            stroke_cov_by_nid[nid] = cov

            ed_status = spec.get('editorialStatus', 'retained-v1')
            sup_id = None
            if ed_status == 'edited-review':
                mc.require(nid in prior_by_nid, f'Missing preserved prior v1 for edited {ch}')
                sup_id = prior_by_nid[nid]['id']
                mc.require(item['supersedes'] == {'id': sup_id, 'revision': 1} and item['id'] != sup_id, f'Invalid supersedes on edited {ch}')
                before_after_edits.append({
                    'batchKey': batch_key,
                    'nodeId': nid,
                    'character': ch,
                    'beforeId': sup_id,
                    'beforeTextVi': prior_by_nid[nid]['textVi'],
                    'afterId': item['id'],
                    'afterTextVi': item['textVi'],
                    'reasonVi': spec['reasonVi'],
                })
            elif ed_status == 'resolved-needs-evidence':
                resolved_rows.append({
                    'batchKey': batch_key,
                    'nodeId': nid,
                    'character': ch,
                    'id': item['id'],
                    'textVi': item['textVi'],
                    'reasonVi': spec['reasonVi'],
                })

            cand_by_nid[nid] = (item, reuse_kind, spec)
            reuse_counts[reuse_kind] += 1
            cat_counts[item['classification']] += 1
            items.append(item)
            rels.extend(item['relationships'])

            dossier = resolver.dossier(nid)
            direct_desc = [
                f"{c['character']}{''.join([p for p in ['(' + ','.join([k for k, v in (('V', c['variant']), ('P', c['partial'])) if v]) + ')'] if p != '()'])}"
                for c in dossier['components'] if c['direct'] and c['character']
            ]
            struct_label = f"Chữ đơn {rec['strokeCount']} nét" if not direct_desc else ' + '.join(direct_desc)
            rows.append({
                'dependencyRank': rank_by_nid[nid]['rank'],
                'dependencyLayer': rank_by_nid[nid]['layer'],
                'nodeId': nid,
                'character': ch,
                'hanViet': rec.get('hanViet', ''),
                'meaningVi': rec.get('meaningVi', []),
                'structureLabel': struct_label,
                'auditCategory': spec['category'],
                'itemClassification': item['classification'],
                'imageBasis': spec.get('imageBasis', ''),
                'reuseKind': reuse_kind,
                'editorialStatus': ed_status,
                'supersededCandidateId': sup_id,
                'unionStrokeCoverage': cov,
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
                'proposedCandidateId': item['id'],
                'proposedTextVi': item['textVi'],
                'phoneticClaimsCount': len(item['relationships']),
                'reasonVi': spec['reasonVi'],
                'sourceRefs': item['sourceRefs'],
                'limitationsVi': item['limitationsVi'],
            })

        rows.sort(key=lambda r: r['dependencyRank'])
        order_idx = {r['nodeId']: i for i, r in enumerate(rows)}
        items.sort(key=lambda it: order_idx[it['nodeId']])
        prior_items.sort(key=lambda it: order_idx[it['nodeId']])

        manifest = {
            'schemaVersion': 1,
            'manifestVersion': bcfg['manifestVersion'],
            'releaseCatalogVersion': None,
            'baselineCommit': mc.BASELINE,
            'legacySha256': inputs['lock']['legacySha256'],
            'sourceRegistrySha256': mc.digest(mc.encoded(batch_sources)),
            'scopeLevels': ['N3'],
            'batchNodeIds': [r['nodeId'] for r in rows],
            'sources': batch_sources,
            'items': prior_items + items,
            'preferences': {},
            'relationshipAssertions': rels,
        }
        manifests[batch_key] = manifest
        batch_rows_all[batch_key] = rows
        review_docs[batch_key] = {
            'batchKey': batch_key,
            'manifestVersion': bcfg['manifestVersion'],
            'titleVi': bcfg['titleVi'],
            'rows': rows,
        }

    # Audit 387 dossiers + classification counts
    class_counts = collections.Counter()
    audit_dossiers = []
    n3_with_prev_links = 0
    for dep_row in dep_doc['order']:
        nid = dep_row['nodeId']
        rec = by_nid[nid]
        ch = rec['character']
        if dep_row['n5ApprovedLinks'] or dep_row['n4ApprovedLinks']:
            n3_with_prev_links += 1
        if nid in ne_map:
            cls = 'needs-evidence'
            gap_vi = ne_map[nid]['reasonVi']
        else:
            item, reuse_kind, _spec = cand_by_nid[nid]
            if item['classification'] == 'shape-image':
                cls = 'shape-image'
            elif reuse_kind == 'derive-from-licensed-kai':
                cls = 'licensed-reuse'
            else:
                cls = 'editorial-rework'
            gap_vi = item['limitationsVi']
        class_counts[cls] += 1
        ph_strings = [
            f"{c['component']} ({'/'.join(c['literalOnOverlap'])})"
            for c in (extracts['kanjiDbData']['phoneticClaims'] + extracts['kanjium']['phoneticClaims'])
            if c['subjectNodeId'] == nid and c['eligibleForPhoneticRelationship']
        ]
        audit_dossiers.append({
            'dependencyRank': dep_row['rank'],
            'dependencyLayer': dep_row['layer'],
            'batchKey': dep_row['batchKey'],
            'nodeId': nid,
            'character': ch,
            'hanViet': rec.get('hanViet', ''),
            'meaningVi': rec.get('meaningVi', []),
            'onyomi': rec.get('onyomi', []),
            'kunyomi': rec.get('kunyomi', []),
            'strokeCount': rec['strokeCount'],
            'glyphStrokeCount': len(resolver.glyphs[nid]['strokes']),
            'unionStrokeCoverage': stroke_cov_by_nid.get(nid),
            'directComponents': dep_row['directFullComps'],
            'nestedComponents': dep_row['nestedFullComps'],
            'variantFlags': dep_row['variantFlags'],
            'partialFlags': dep_row['partialFlags'],
            'n5ApprovedLinks': dep_row['n5ApprovedLinks'],
            'n4ApprovedLinks': dep_row['n4ApprovedLinks'],
            'n3Prereqs': dep_row['n3Prereqs'],
            'phoneticClaims': sorted(set(ph_strings)),
            'legacyPrimaryId': catalog['nodes'][nid]['legacyOrder'][0],
            'licensedKaiLocator': extracts['licensedKai'][ch]['locator'] if ch in extracts['licensedKai'] else None,
            'classification': cls,
            'evidenceGapVi': gap_vi,
        })

    audit_doc = {
        'schemaVersion': 1,
        'phase': '10.5D.3',
        'scope': '387-n3-kanji',
        'n3Total': len(audit_dossiers),
        'classificationCounts': {k: class_counts[k] for k in AUDIT_CLASSIFICATIONS},
        'dossiers': audit_dossiers,
    }
    mc.require(sum(audit_doc['classificationCounts'].values()) == 387, 'Audit must cover exact 387 N3')
    mc.require(len(cand_by_nid) == 381 and len(ne_map) == 6, 'Expected 381 active candidates + 6 needs-evidence')

    # Verify official multi-batch catalog pipeline compatibility against Release #9 historical baseline (9 N5/N4 + 8 draft N3)
    published_manifests = (
        [mc.read(root / f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json') for i in (1, 2, 3, 4)]
        + [mc.read(root / f'data/mnemonic-enrichment-batches/10.5d2-n4-batch{i}.json') for i in (1, 2, 3, 4, 5)]
    )
    all_manifests = published_manifests + [manifests[bk] for bk in BATCH_KEYS]
    with patch.object(mc, 'read', _release9_reader(root)):
        res = mc.build_catalog(root, bundle, inputs['legacy'], write=False, enrichment=all_manifests, use_registry=False)
    catalog_out = res['catalog']
    mc.require(len(res['published']['items']) == 249, 'Official published count drifted from 249')
    mc.require(res['enrichment']['publishedByLevel'] == {'N4': 166, 'N5': 83}, 'Published level distribution drifted')
    mc.require(catalog_out['catalogVersion'] == '10.5d2-n4-batch5-approved', 'Catalog version drifted')

    comp_assoc_covs = [
        stroke_cov_by_nid[nid]
        for nid, (it, _, _) in cand_by_nid.items()
        if it['classification'] == 'component-association'
    ]
    stroke_cov_stats = {
        'componentAssociationCount': len(comp_assoc_covs),
        'totalUnionStrokes': sum(c['unionStrokeCount'] for c in comp_assoc_covs),
        'totalSumOccurrenceStrokes': sum(c['sumOccurrenceStrokeCount'] for c in comp_assoc_covs),
        'totalGlyphStrokes': sum(c['glyphStrokeCount'] for c in comp_assoc_covs),
        'overlappingCandidatesCount': sum(1 for c in comp_assoc_covs if c['overlapStrokeCount'] > 0),
    }

    summary_doc = {
        'schemaVersion': 1,
        'phase': '10.5D.3-final-n3-editorial-review',
        'totalN3': 387,
        'candidateCount': len(cand_by_nid),
        'preservedPriorCount': len(all_prior_items),
        'editedCount': len(before_after_edits),
        'retainedUnchangedCount': len(cand_by_nid) - len(before_after_edits) - len(resolved_rows),
        'needsEvidenceCount': len(ne_map),
        'classificationCounts387': audit_doc['classificationCounts'],
        'candidateCategoryCounts': dict(cat_counts),
        'sourceReuse': dict(reuse_counts),
        'n3WithApprovedN5N4LinksCount': n3_with_prev_links,
        'mnemonicAssociationAnchorCount': sum(len(r['mnemonicAssociationAnchors']) for rows in batch_rows_all.values() for r in rows),
        'eligiblePhoneticClaimsInCandidates': sum(len(m['relationshipAssertions']) for m in manifests.values()),
        'eligiblePhoneticUniqueCharsInCandidates': sum(1 for rows in batch_rows_all.values() for r in rows if r['phoneticClaimsCount'] > 0),
        'curatedConfusionGroupsTouchingN3': sc_doc['curatedConfusionGroupCount'],
        'algorithmicSimilarCharsInN3': sc_doc['algorithmicSimilarCharCount'],
        'strokeCoverageStats': stroke_cov_stats,
        'beforeAfterEdits': before_after_edits,
        'resolvedFromNeedsEvidence': resolved_rows,
        'batchCounts': {
            k: {
                'manifestVersion': manifests[k]['manifestVersion'],
                'titleVi': editorial['batches'][k]['titleVi'],
                'count': len(manifests[k]['batchNodeIds']),
                'preservedPriorCount': len(editorial['batches'][k].get('priorCandidates', [])),
            }
            for k in BATCH_KEYS
        },
        'automaticApprovals': 0,
        'publishedPrimaryChanges': 0,
        'externalLlmApiCalls': 0,
    }

    outputs = {
        'docs/research/phase10.5d3/n3-audit-387.json': na.encode_json(audit_doc),
        'docs/research/phase10.5d3/N3_AUDIT_387.md': render_audit_markdown(audit_doc),
        'docs/research/phase10.5d3/n3-dependency-order.json': na.encode_json(dep_doc),
        'docs/research/phase10.5d3/N3_DEPENDENCY_ORDER.md': render_dependency_markdown(dep_doc),
        'docs/research/phase10.5d3/n3-phonetic-families.json': na.encode_json(phon_doc),
        'docs/research/phase10.5d3/N3_PHONETIC_FAMILIES.md': render_phonetic_markdown(phon_doc),
        'docs/research/phase10.5d3/n3-structural-confusable-groups.json': na.encode_json(sc_doc),
        'docs/research/phase10.5d3/N3_STRUCTURAL_AND_CONFUSABLE_GROUPS.md': render_structural_confusable_markdown(sc_doc),
        'docs/research/phase10.5d3/n3-enrichment-summary.json': na.encode_json(summary_doc),
        'docs/research/phase10.5d3/WORKLOAD_AND_SOURCES_N3.md': render_workload_markdown(summary_doc),
        'docs/research/phase10.5d3/N3_BEFORE_AFTER_EDITS.md': render_before_after_markdown(summary_doc),
        'docs/research/phase10.5d3/N3_NEEDS_EVIDENCE_AND_BACKLOG.md': render_needs_evidence_markdown(editorial, audit_doc, extracts, resolver),
    }
    for k in BATCH_KEYS:
        num = k.replace('batch', '')
        outputs[f'docs/research/phase10.5d3/n3-batch{num}-enrichment-manifest.json'] = na.encode_json(manifests[k])
        outputs[f'docs/research/phase10.5d3/OWNER_REVIEW_N3_BATCH{num}.md'] = render_review_markdown(review_docs[k])

    return outputs, summary_doc, catalog_out


def check_outputs(root=ROOT, bundle_rev=None, target_root=None):
    root = Path(root)
    out_root = Path(target_root) if target_root is not None else root
    outputs, summary_doc, _ = build_outputs(root, bundle_rev=bundle_rev)
    hint = (
        f' (pass --historical to verify frozen Phase 10.5D.3 artifacts against pinned historical commit {HISTORICAL_BUNDLE_COMMIT})'
        if bundle_rev is None
        else ''
    )
    for rel, expected in outputs.items():
        path = out_root / rel
        mc.require(path.exists(), f'Missing generated N3 file: {rel}')
        actual = path.read_bytes().decode('utf8')
        mc.require(actual == expected, f'Deterministic drift detected in {rel}{hint}')
    return {
        'status': 'PASS',
        'mode': 'check',
        'bundleRev': bundle_rev or 'working-tree',
        'filesChecked': len(outputs),
        'candidateCount': summary_doc['candidateCount'],
        'preservedPriorCount': summary_doc['preservedPriorCount'],
        'editedCount': summary_doc['editedCount'],
        'resolvedNeedsEvidenceCount': len(summary_doc['resolvedFromNeedsEvidence']),
        'needsEvidenceCount': summary_doc['needsEvidenceCount'],
        'automaticApprovals': 0,
        'publishedPrimaryChanges': 0,
        'externalLlmApiCalls': 0,
    }


def main():
    parser = argparse.ArgumentParser(description='Deterministic Phase 10.5D.3 N3 enrichment generator & verifier')
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    rev_group = parser.add_mutually_exclusive_group()
    rev_group.add_argument('--historical', action='store_true', help=f'Verify frozen historical artifacts against pinned data/kanji.json@{HISTORICAL_BUNDLE_COMMIT[:8]}')
    rev_group.add_argument('--bundle-rev', default=None, help='Git revision of data/kanji.json to verify against')
    args = parser.parse_args()

    bundle_rev = HISTORICAL_BUNDLE_COMMIT if args.historical else args.bundle_rev
    if args.write and bundle_rev is not None:
        parser.error('--write cannot be combined with --historical or --bundle-rev; historical snapshots are read-only')

    if args.write:
        outputs, summary_doc, catalog_out = build_outputs(ROOT)
        for rel, content in outputs.items():
            path = ROOT / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            na.write_lf(path, content)
        print(json.dumps({
            'status': 'PASS',
            'mode': 'write',
            'filesWritten': len(outputs),
            'totalN3': summary_doc['totalN3'],
            'candidateCount': summary_doc['candidateCount'],
            'preservedPriorCount': summary_doc['preservedPriorCount'],
            'editedCount': summary_doc['editedCount'],
            'resolvedNeedsEvidenceCount': len(summary_doc['resolvedFromNeedsEvidence']),
            'needsEvidenceCount': summary_doc['needsEvidenceCount'],
            'classificationCounts387': summary_doc['classificationCounts387'],
            'sourceReuse': summary_doc['sourceReuse'],
            'publishedPrimaryChanges': 0,
            'automaticApprovals': 0,
            'externalLlmApiCalls': 0,
            'officialPipelineNodesWithB1to8': len(catalog_out['nodes']),
        }, ensure_ascii=False, indent=2))
        return

    print(json.dumps(check_outputs(ROOT, bundle_rev=bundle_rev), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
