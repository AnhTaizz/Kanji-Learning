"""Deterministic Phase 10.5D.2 N4 audit, dependency order, phonetic families, and 5-batch enrichment generator."""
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

GENERATED_DATE = '2026-12-06'
HISTORICAL_BUNDLE_COMMIT = 'c201e2e67a572abd860f5282b0674abccb982f88'
HISTORICAL_BUNDLE_SHA256 = '9f880a4bed18b9229e062a88d4e7ccb29946cc2286c9ed9ea546fae80ded5459'
AUDIT_CLASSIFICATIONS = (
    'retain',
    'format',
    'licensed-reuse',
    'editorial-rework',
    'shape-image',
    'needs-evidence',
)


def _release4_reader(root):
    root = Path(root)
    orig_read = mc.read
    full_h = orig_read(root / 'data/mnemonic-publication-history.json')
    full_s = orig_read(root / 'data/mnemonic-publication-seal.json')

    def _read(path):
        name = Path(path).name
        if name == 'mnemonic-publication-history.json':
            return {'schemaVersion': 1, 'releases': copy.deepcopy(full_h['releases'][:5])}
        if name == 'mnemonic-publication-seal.json':
            return {'schemaVersion': 1, 'releaseHashes': copy.deepcopy(full_s['releaseHashes'][:5])}
        return orig_read(path)

    return _read


def _release4_baseline(root, bundle, legacy):
    root = Path(root)
    n5_manifests = [mc.read(root / f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json') for i in (1, 2, 3, 4)]
    with patch.object(mc, 'read', _release4_reader(root)):
        return mc.build_catalog(root, bundle, legacy, write=False, enrichment=n5_manifests, use_registry=False)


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


def load_n4_inputs(root=ROOT, bundle_rev=None):
    root = Path(root)
    bundle, legacy = _load_bundle_and_legacy(root, bundle_rev=bundle_rev)
    rel4 = _release4_baseline(root, bundle, legacy)
    return {
        'bundle': bundle,
        'legacy': legacy,
        'lock': mc.read(root / 'data/mnemonic-legacy-lock.json'),
        'curated': mc.read(root / 'data/mnemonic-engine-curated.json'),
        'queue': rel4['queue'],
        'catalog': rel4['catalog'],
        'published': rel4['published'],
        'extracts': mc.read(root / 'docs/research/phase10.5d2/n4-source-extracts.json'),
        'editorial': mc.read(root / 'docs/research/phase10.5d2/n4-editorial-batches.json'),
    }


def build_n4_dependency_order(bundle, resolver, extracts, pub=None):
    """Build acyclic topological dependency order across all 169 N4 Kanji, linking N5-83 and phonetic families."""
    recs = bundle['records']
    by_ch = {r['character']: r for r in recs}
    n4_recs = [r for r in recs if r['jlptLevel'] == 'N4']
    n4_by_ch = {r['character']: r for r in n4_recs}
    n4_ids = {r['id'] for r in n4_recs}

    if pub is None:
        pub = _release4_baseline(ROOT, bundle, nb.load_mnemonic_variants(ROOT, bundle))['published']
    pub_nids = set(pub['nodes'].keys())
    n5_approved = {r['character'] for r in recs if r['jlptLevel'] == 'N5' and r['id'] in pub_nids}

    n4_usage = collections.Counter()
    all_usage = collections.Counter()
    dossiers = {}
    for rec in recs:
        d = resolver.dossier(rec['id'])
        if rec['id'] in n4_ids:
            dossiers[rec['id']] = d
        for ch in {c['character'] for c in d['components'] if not c['partial'] and c['character'] and c['character'] != rec['character']}:
            all_usage[ch] += 1
            if rec['id'] in n4_ids:
                n4_usage[ch] += 1

    phon_by_ch = collections.defaultdict(list)
    for entry in extracts['kanjiDbData']['phoneticClaims'] + extracts['kanjium']['phoneticClaims']:
        if entry['eligibleForPhoneticRelationship']:
            phon_by_ch[entry['subject']].append(entry)

    prereqs = {}
    n5_links = {}
    direct_full_map = {}
    nested_full_map = {}
    variant_map = {}
    partial_map = {}
    for rec in n4_recs:
        ch = rec['character']
        d = dossiers[rec['id']]
        full = [c for c in d['components'] if not c['partial'] and c['character'] and c['character'] != ch]
        prereqs[ch] = sorted({c['character'] for c in full if c['character'] in n4_by_ch})
        n5_links[ch] = sorted({c['character'] for c in full if c['character'] in n5_approved})
        direct_full_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']})" for c in full if c['direct']})
        nested_full_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']})" for c in full if not c['direct']})
        variant_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']}, variant)" for c in d['components'] if c['variant']})
        partial_map[ch] = sorted({f"{c['character']} ({c['occurrenceId']}, partial)" for c in d['components'] if c['partial']})

    layers = {}
    ordered_chars = []
    remaining = set(n4_by_ch.keys())
    layer_idx = 0
    while remaining:
        ready = [ch for ch in remaining if all(p in layers for p in prereqs[ch])]
        mc.require(bool(ready), f'Cycle detected in N4 dependency graph: {sorted(remaining)}')
        for ch in ready:
            layers[ch] = layer_idx
        ready.sort(
            key=lambda ch: (
                bool(direct_full_map[ch]) if layer_idx == 0 else False,
                -(1 if phon_by_ch.get(ch) else 0),
                -n4_usage[ch],
                -all_usage[ch],
                n4_by_ch[ch]['strokeCount'],
                n4_by_ch[ch].get('frequency') or 99999,
                n4_by_ch[ch]['id'],
            )
        )
        ordered_chars.extend(ready)
        remaining -= set(ready)
        layer_idx += 1

    rows = []
    rank_of = {ch: i + 1 for i, ch in enumerate(ordered_chars)}
    for ch in ordered_chars:
        rec = n4_by_ch[ch]
        rows.append({
            'rank': rank_of[ch],
            'layer': layers[ch],
            'nodeId': rec['id'],
            'character': ch,
            'hanViet': rec.get('hanViet', ''),
            'meaningVi': rec.get('meaningVi', []),
            'strokeCount': rec['strokeCount'],
            'n4UsageCount': n4_usage[ch],
            'allUsageCount': all_usage[ch],
            'n4Prereqs': prereqs[ch],
            'n5ApprovedLinks': n5_links[ch],
            'directFullComps': direct_full_map[ch],
            'nestedFullComps': nested_full_map[ch],
            'variantFlags': variant_map[ch],
            'partialFlags': partial_map[ch],
            'hasSourcedPhonetic': bool(phon_by_ch.get(ch)),
            'phoneticComponents': sorted({p['component'] for p in phon_by_ch.get(ch, [])}),
        })
    return {
        'schemaVersion': 1,
        'phase': '10.5D.2',
        'scope': '169-n4-kanji',
        'nonAuthoritativeNotice': 'Thứ tự phụ thuộc chỉ là lộ trình gợi ý học tập có cấu trúc; không phải phê duyệt chất lượng và không suy diễn người học đã thuộc toàn bộ N5.',
        'layerCount': layer_idx,
        'order': rows,
    }


def build_phonetic_family_report(bundle, resolver, extracts, published_n5_nids):
    """Build evidence-backed N4 phonetic family report + ineligible claim log."""
    recs = bundle['records']
    by_ch = {r['character']: r for r in recs}
    n4_recs = [r for r in recs if r['jlptLevel'] == 'N4']
    n5_n4_recs = [r for r in recs if r['jlptLevel'] in {'N5', 'N4'}]
    n5_extracts = mc.read(ROOT / 'docs/research/phase10.5d1/n5-source-extracts.json')

    all_claims_raw = (
        extracts['kanjiDbData']['phoneticClaims']
        + extracts['kanjium']['phoneticClaims']
    )
    n5_eligible = [
        c for c in (n5_extracts['kanjiDbData']['phoneticClaims'] + n5_extracts['kanjium']['phoneticClaims'])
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

    families = collections.defaultdict(lambda: {'n4Members': {}, 'n5Members': {}})
    for c in eligible_claims:
        comp = c['component']
        rec = by_ch[c['subject']]
        m = families[comp]['n4Members'].setdefault(c['subject'], {
            'character': c['subject'],
            'nodeId': c['subjectNodeId'],
            'hanViet': rec.get('hanViet', ''),
            'targetOn': rec.get('onyomi', []),
            'sharedOn': c['literalOnOverlap'],
            'occurrenceId': c['occurrenceId'],
            'sources': [],
        })
        m['sources'].append(f"{c['sourceId']} ({c['locator']})")

    for c in n5_eligible:
        comp = c['component']
        if comp in families or comp in by_ch:
            rec = by_ch[c['subject']]
            if comp in families:
                m = families[comp]['n5Members'].setdefault(c['subject'], {
                    'character': c['subject'],
                    'nodeId': c['subjectNodeId'],
                    'hanViet': rec.get('hanViet', ''),
                    'sharedOn': c['literalOnOverlap'],
                    'publishedN5': c['subjectNodeId'] in published_n5_nids,
                })

    fam_list = []
    for comp in sorted(families.keys()):
        comp_rec = by_ch.get(comp)
        fam_list.append({
            'phoneticComponent': comp,
            'componentNodeId': comp_rec['id'] if comp_rec else None,
            'componentLevel': comp_rec['jlptLevel'] if comp_rec else 'radical-only',
            'componentOn': comp_rec.get('onyomi', []) if comp_rec else [],
            'n4Members': sorted(families[comp]['n4Members'].values(), key=lambda x: x['nodeId']),
            'n5Members': sorted(families[comp]['n5Members'].values(), key=lambda x: x['nodeId']),
        })

    return {
        'schemaVersion': 1,
        'phase': '10.5D.2',
        'taxonomyDistinction': {
            'physical-component': 'Thành phần vật lý có nodeId & strokeIds xác định trực tiếp trong KanjiVG (không partial).',
            'mnemonic-association': 'Nhãn hình ảnh học tập để ghi nhớ nét/bộ, không mặc định là nghĩa từ điển hay từ nguyên.',
            'semantic-relationship': 'Quan hệ gợi nghĩa khi và chỉ khi có nguồn Nhật kiểm định cho phép vai trò semantic-relationship.',
            'phonetic-relationship': 'Quan hệ biểu âm có nguồn (kanji-db-data / kanjium CC BY-SA 4.0) kèm trùng âm On hiện đại KANJIDIC2 và 1 full KanjiVG occurrence.',
            'historical-etymology': 'Lịch sử cấu tạo chữ Hán cổ — ngoài phạm vi suy diễn nếu thiếu nguồn Nhật chuẩn.',
        },
        'rawClaimCount': len(all_claims_raw),
        'eligibleClaimCount': len(eligible_claims),
        'eligibleUniqueN4Chars': sorted({c['subject'] for c in eligible_claims}),
        'ineligibleClaimCount': len(ineligible_claims),
        'families': fam_list,
        'ineligibleClaims': ineligible_claims,
    }


def build_n4_batch_sources(root, inputs, specs, batch_tag):
    """Build checksum-pinned isolated source registries per N4 batch."""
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
        sources[f'project-legacy-n4-{batch_tag}'] = {
            'url': 'data/enrichment-manifest.json',
            'revision': combined_rev,
            'license': 'CC-BY-SA-4.0',
            'attribution': (
                bundle['sources']['phase10.4-editorial']['attribution']
                + f' Scoped N4 {batch_tag.upper()} legacy excerpts pinned in docs/research/phase10.5d2/.'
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
        sources[f'licensed-kai-n4-{batch_tag}'] = kai_meta
    return sources


def compile_n4_item(spec, inputs, resolver, sources, batch_tag):
    """Compile one N4 candidate item cleanly with strict candidate status (zero auto-approval)."""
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
        mapped_sid = f'licensed-kai-n4-{batch_tag}'
    else:
        mapped_sid = f'project-legacy-n4-{batch_tag}'
    loc = dsrc['locator']
    src_excerpt = sources[mapped_sid]['exactTexts'].get(loc)
    mc.require(src_excerpt is not None, f'Missing exact excerpt for {ch}: {mapped_sid}#{loc}')
    source_ref = {'sourceId': mapped_sid, 'locator': loc}

    anchors = [nb.compile_anchor_span(spec['textVi'], a, occ_map, ch) for a in spec['anchors']]
    spans = sorted((a['startCodepoint'], a['endCodepoint']) for a in anchors)
    for idx in range(len(spans) - 1):
        mc.require(spans[idx][1] <= spans[idx + 1][0], f'Overlapping anchor spans in {ch}')

    if spec['classification'] == 'component-association' and spec.get('includePhoneticClaims', True):
        relationships = na.build_phonetic_relationships(rec, dossier, extracts)
        anchored_occ_ids = {oid for a in anchors if a['referenceKind'] != 'target' for oid in a['occurrenceIds']}
        relationships = [rel for rel in relationships if rel['occurrenceId'] in anchored_occ_ids]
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
        'supersedes': spec.get('supersedesSpec') or {'id': leg0_id, 'revision': 1},
        'derivation': {
            'sourceRef': source_ref,
            'originalTextSha256': mc.digest(src_excerpt['textVi'].encode('utf8')),
            'modificationsVi': dsrc['modificationsVi'],
        },
    }
    reuse_kind = 'derive-from-licensed-kai' if orig_sid == 'licensed-kai' else 'derive-from-legacy'
    return item, reuse_kind


def render_audit_markdown(audit_doc):
    c = audit_doc['classificationCounts']
    lines = [
        '# Audit 169 Kanji N4 — Phase 10.5D.2',
        '',
        'Rà soát toàn bộ **169 Kanji N4** từ dữ liệu nguồn đã khóa (`data/kanji.json`, `KanjiVG`, `KANJIDIC2`, `data/mnemonic-catalog.json`, `licensed-kai` CC BY 4.0, `kanji-db-data` CC BY-SA 4.0, `kanjium` CC BY-SA 4.0) kết nối với **83 N5 đã xuất bản** (`10.5d1-n5-batch4-approved`) và `2` N4 đã duyệt (`問`, `明`). Không tự phê duyệt hay xuất bản candidate mới.',
        '',
        '## Thống kê phân loại 169 chữ N4',
        '',
        '| Phân loại | Số lượng | Tỷ lệ | Ý nghĩa |',
        '| --- | ---: | ---: | --- |',
        f"| `retain` | {c['retain']} | {c['retain']*100/169:.1f}% | Giữ nguyên (đã được owner duyệt ở `10.5b-approved-1`: `問`, `明`) |",
        f"| `format` | {c['format']} | {c['format']*100/169:.1f}% | Chỉ chuẩn hóa NFC/khoảng trắng |",
        f"| `licensed-reuse` | {c['licensed-reuse']} | {c['licensed-reuse']*100/169:.1f}% | Tổ hợp tái sử dụng & biên tập từ Kai CC BY 4.0 |",
        f"| `editorial-rework` | {c['editorial-rework']} | {c['editorial-rework']*100/169:.1f}% | Tổ hợp biên tập lại từ legacy project + anchor chuẩn |",
        f"| `shape-image` | {c['shape-image']} | {c['shape-image']*100/169:.1f}% | Chữ đơn (0 thành phần) hoặc <=6 nét trực quan (`simple-glyph`) |",
        f"| `needs-evidence` | {c['needs-evidence']} | {c['needs-evidence']*100/169:.1f}% | Thiếu thành phần full KanjiVG / partial lớn (`飲`, `飯`, `鳥`, `痩`, `験`) |",
        '',
        '## Bảng Dossier 169 Kanji N4 (theo thứ tự phụ thuộc học tập)',
        '',
        '| # | Tầng | Chữ | Hán Việt | Nghĩa Việt | On | Kun | Trực tiếp / Lồng nhau | Liên kết N5-83 | Biểu âm nguồn | Phân loại | Khoảng trống & ghi chú |',
        '| ---: | ---: | :---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ]
    for r in audit_doc['dossiers']:
        on_s = '、'.join(r['onyomi']) or '—'
        kun_s = '、'.join(r['kunyomi']) or '—'
        comp_s = '; '.join(r['directComponents']) or f"Chữ đơn {r['strokeCount']} nét"
        if r['nestedComponents']:
            comp_s += f" (lồng: {', '.join(r['nestedComponents'][:4])}{'...' if len(r['nestedComponents'])>4 else ''})"
        n5_s = '、'.join(r['n5ApprovedLinks']) or '—'
        ph_s = ', '.join(r['phoneticClaims']) or '—'
        note = na.escape_md(r['evidenceGapVi'])
        lines.append(
            f"| {r['dependencyRank']} | {r['dependencyLayer']} | {r['character']} | {na.escape_md(r['hanViet'])} | {na.escape_md(', '.join(r['meaningVi'][:3]))} | {na.escape_md(on_s)} | {na.escape_md(kun_s)} | {na.escape_md(comp_s)} | {na.escape_md(n5_s)} | {na.escape_md(ph_s)} | `{r['classification']}` | {note} |"
        )
    return '\n'.join(lines) + '\n'


def render_dependency_markdown(dep_doc):
    layer_counts = collections.Counter(r['layer'] for r in dep_doc['order'])
    lines = [
        '# Thứ tự phụ thuộc học tập N4 — Phase 10.5D.2',
        '',
        f"> **Lưu ý:** {dep_doc['nonAuthoritativeNotice']}",
        '',
        '## Phân tầng cấu tạo N4 (Topological Layers)',
        '',
        f"- **Tầng 0 (`{layer_counts[0]}` chữ):** Không phụ thuộc chữ N4 khác (chữ đơn gốc, hình thể <=6 nét, và chữ N4 chỉ ghép từ thành phần N5-83 / bộ thủ độc lập).",
        f"- **Tầng 1 (`{layer_counts[1]}` chữ):** Phụ thuộc thành phần thuộc Tầng 0 của N4 (ví dụ `言/自/台/古/音/動/思/品/新/親...`).",
        f"- **Tầng 2 (`{layer_counts[2]}` chữ):** Phụ thuộc thành phần Tầng 1 của N4 (`意 ← 音`, `道 ← 自`, `始 ← 台`, `計/試 ← 言`, `夏 ← 自`).",
        '',
        '## Phân tách 5 loại quan hệ (không suy diễn chéo)',
        '',
        '- `physical-component`: Thành phần KanjiVG trực tiếp/lồng nhau không phải `partial`, giữ nguyên danh tính Unicode và `occurrenceId`.',
        '- `mnemonic-association`: Nhãn liên tưởng hình ảnh học tập, tách khỏi nghĩa từ điển và từ nguyên lịch sử.',
        '- `semantic-relationship`: Chỉ dùng khi có nguồn Nhật được kiểm định cho phép; không tự gán vai trò nghĩa.',
        '- `phonetic-relationship`: Chỉ ghi nhận khi có nguồn `kanji-db-data` hoặc `kanjium` (CC BY-SA 4.0), trùng âm On hiện đại KANJIDIC2, và có đúng 1 full occurrence trong KanjiVG.',
        '- `historical-etymology`: Lịch sử văn tự cổ — không suy đoán.',
        '',
        '## Danh sách 169 Kanji N4 theo thứ tự phụ thuộc',
        '',
        '| # | Tầng | Chữ | Hán Việt | Nét | ĐK N4 trước | Liên kết N5-83 | Dùng trong N4 | Biểu âm nguồn | Cờ Variant / Partial |',
        '| ---: | ---: | :---: | --- | ---: | --- | --- | ---: | --- | --- |',
    ]
    for r in dep_doc['order']:
        pre = '、'.join(r['n4Prereqs']) or '—'
        n5l = '、'.join(r['n5ApprovedLinks']) or '—'
        ph = ', '.join(r['phoneticComponents']) or '—'
        fl = ', '.join(r['variantFlags'] + r['partialFlags']) or '—'
        lines.append(
            f"| {r['rank']} | {r['layer']} | {r['character']} | {na.escape_md(r['hanViet'])} | {r['strokeCount']} | {na.escape_md(pre)} | {na.escape_md(n5l)} | {r['n4UsageCount']} | {na.escape_md(ph)} | {na.escape_md(fl)} |"
        )
    return '\n'.join(lines) + '\n'


def render_phonetic_markdown(phon_doc):
    lines = [
        '# Báo cáo họ biểu âm có nguồn (N4) — Phase 10.5D.2',
        '',
        f"- **Tổng trích xuất thô N4 (`kanji-db-data` + `kanjium`):** `{phon_doc['rawClaimCount']}` mục.",
        f"- **Đủ điều kiện `phonetic-relationship`:** `{phon_doc['eligibleClaimCount']}` claim trên **`{len(phon_doc['eligibleUniqueN4Chars'])}` chữ N4** (`{', '.join(phon_doc['eligibleUniqueN4Chars'])}`).",
        f"- **Bị loại do không thỏa điều kiện nguồn + KanjiVG + On overlap:** `{phon_doc['ineligibleClaimCount']}` mục.",
        '',
        '## Chuẩn 5 phân biệt quan hệ',
        '',
    ]
    for k, v in phon_doc['taxonomyDistinction'].items():
        lines.append(f"- `{k}`: {v}")
    lines += [
        '',
        '## Liên kết họ biểu âm N5–N4 nổi bật (giữ nguyên snapshot 85 primary đã xuất bản)',
        '',
        '- `寺 (ジ)`: **時** (`N5`, đã xuất bản ở `10.5d1-n5-batch1-approved`) ↔ **持** (`N4` Batch 2 candidate mới).',
        '- `門 (モン)`: **聞** (`N5`, đã xuất bản ở `10.5b-approved-1`) ↔ **問** (`N4`, đã xuất bản ở `10.5b-approved-1`).',
        '- `九 (キュウ・ク)`: **九** (`N5`, đã xuất bản ở `10.5d1-n5-batch2-approved`) ↔ **究** (`N4` Batch 2 candidate mới).',
        '- `代 (タイ)`: **代** (`N4` Batch 1 candidate mới) ↔ **貸** (`N4` Batch 2 candidate mới).',
        '- Lưu ý: không tự cập nhật snapshot của 85 primary đã xuất bản để thêm quan hệ mới và không suy diễn âm On chỉ từ thành phần tương tự.',
        '',
        '## Các họ biểu âm hợp lệ trong N4 (kết nối N5 đã xuất bản nếu có)',
        '',
        '| Thành phần biểu âm | Cấp thành phần | Âm On thành phần | Chữ N4 (On trùng · nguồn) | Liên kết N5 liên quan |',
        '| :---: | :---: | --- | --- | --- |',
    ]
    for f in phon_doc['families']:
        n4_str = '; '.join(f"{m['character']} ({'・'.join(m['sharedOn'])} · {', '.join(s.split(' ')[0] for s in m['sources'])})" for m in f['n4Members'])
        n5_str = '; '.join(f"{m['character']} ({'・'.join(m['sharedOn'])}, N5)" for m in f['n5Members']) or '—'
        lines.append(
            f"| {f['phoneticComponent']} | {f['componentLevel']} | {na.escape_md('、'.join(f['componentOn']) or '—')} | {na.escape_md(n4_str)} | {na.escape_md(n5_str)} |"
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
            f"| {c['subject']} | {c['component']} | {c['sourceId']} (`{c['locator']}`) | {'、'.join(c['targetReadings']) or '—'} | {'、'.join(c['componentReadings']) or '—'} | {'、'.join(c['literalOnOverlap']) or '—'} | {'Có' if c['hasFullOccurrence'] else 'Không'} | {why} |"
        )
    return '\n'.join(lines) + '\n'


def render_review_markdown(doc):
    lines = [
        f"# Owner Content & Shape Review — {doc['titleVi']}",
        '',
        f"- **Manifest:** `{doc['manifestVersion']}` (`{len(doc['rows'])}` candidate N4 · `releaseCatalogVersion: null`)",
        '- **Phê duyệt tự động:** `0` (`review.status: candidate`, `shapeReview.status: candidate`, `decisionRef: ""`)',
        '- **Thay đổi bản đã xuất bản:** `0` (giữ nguyên `85` primary: `83 N5 + 2 N4` của gói `10.5d1-n5-batch4-approved`)',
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
        '| # | Kanji (`nodeId`) | Trạng thái | ID candidate mới | Bản v1 được bảo toàn | Nguồn &amp; Giới hạn |',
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
        '# Bảng Before / After — Final N4 Editorial Review (Phase 10.5D.2)',
        '',
        f"- **Tổng candidate chỉnh sửa:** `{len(edits)}` chữ (toàn bộ `33` bản v1 cũ được bảo toàn nguyên văn với ID bất biến trong manifest).",
        f"- **Giải quyết thêm từ `needs-evidence`:** `{len(resolved)}` chữ (`痩`, `験` phủ 100% nét full KanjiVG, `0` partial anchor).",
        f"- **Giữ nguyên không đổi từ v1:** `{summary_doc['retainedUnchangedCount']}` chữ (`retained-v1`).",
        '',
        '## Bảng Before / After cho 33 câu đã chỉnh sửa',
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
        '## 2 chữ được giải quyết từ `needs-evidence` vào Batch 5 (`resolved-needs-evidence`)',
        '',
        '| Chữ | Node ID | Candidate đề xuất (`resolved-needs-evidence`) | Căn cứ KanjiVG (0 partial) |',
        '| :---: | --- | --- | --- |',
    ]
    for r in resolved:
        lines.append(f"| **{r['character']}** | `{r['nodeId']}` | {na.escape_md(r['textVi'])}<br>`{r['id']}` | {na.escape_md(r['reasonVi'])} |")
    return '\n'.join(lines) + '\n'


def render_needs_evidence_markdown(editorial_doc, audit_doc):
    ne = editorial_doc['retainedNeedsEvidence']
    backlog = editorial_doc['n5Backlog']
    lines = [
        '# Khoảng trống chứng cứ N4 (`needs-evidence`) & Backlog N5 — Phase 10.5D.2',
        '',
        f"- **Tổng N4 giữ tại `needs-evidence`:** `{len(ne)}/169` chữ (đã giải quyết `痩`, `験` vào Batch 5; giữ `飲`, `飯`, `鳥` vì thiếu căn cứ full component theo schema).",
        f"- **Backlog N5 (`無`):** Giữ nguyên trạng thái `{backlog['status']}`, không làm chậm tiến độ N4.",
        '',
        f'## {len(ne)} chữ N4 giữ trạng thái `needs-evidence`',
        '',
        '| Chữ | Node ID | Số nét | Định vị KanjiVG | Phân tích khoảng trống cấu trúc / nguồn | Ghi chú biểu âm nguồn |',
        '| :---: | --- | ---: | --- | --- | --- |',
    ]
    by_nid = {r['nodeId']: r for r in audit_doc['dossiers']}
    for item in ne:
        d = by_nid[item['nodeId']]
        ph = '; '.join(item['phoneticNotes']) or '—'
        kvg = item.get('kanjivgEvidence', 'data/upstream/kanjivg.zip')
        lines.append(f"| {item['character']} | `{item['nodeId']}` | {d['strokeCount']} | `{na.escape_md(kvg)}` | {na.escape_md(item['reasonVi'])} | {na.escape_md(ph)} |")
    lines += [
        '',
        '## Backlog N5 (`無`)',
        '',
        f"- **{backlog['character']} (`{backlog['nodeId']}`):** `{backlog.get('kanjivgEvidence', '')}` — {backlog['notesVi']}",
        '',
    ]
    return '\n'.join(lines)


def render_workload_markdown(summary_doc):
    c = summary_doc['classificationCounts169']
    r = summary_doc['sourceReuse']
    lines = [
        '# Thống kê nguồn & Khối lượng biên tập N4 — Phase 10.5D.2',
        '',
        f"- **Phạm vi N4:** `{summary_doc['totalN4']}` chữ (`{summary_doc['retainedPublishedN4']}` đã xuất bản `問・明`, `{summary_doc['candidateCount']}` candidate mới trong 5 batch gồm `{summary_doc['retainedUnchangedCount']}` `retained-v1` + `{summary_doc['editedCount']}` `edited-review` + `{len(summary_doc['resolvedFromNeedsEvidence'])}` `resolved-needs-evidence`, và `{summary_doc['needsEvidenceCount']}` giữ `needs-evidence`).",
        f"- **Bản v1 được bảo toàn bất biến trong manifest:** `{summary_doc['preservedPriorCount']}` revision.",
        f"- **Thay đổi bản đã xuất bản:** `{summary_doc['publishedPrimaryChanges']}` · **Phê duyệt tự động:** `{summary_doc['automaticApprovals']}` · **External LLM API calls:** `{summary_doc['externalLlmApiCalls']}`.",
        f"- **Liên kết kiến thức N5-83:** `{summary_doc['n4WithApprovedN5LinksCount']}/169` chữ N4 sử dụng ít nhất 1 thành phần N5 đã xuất bản.",
        '',
        '## Phân bố theo 5 batch review',
        '',
        '| Batch | Manifest | Số chữ | Trọng tâm |',
        '| --- | --- | ---: | --- |',
    ]
    for k, b in summary_doc['batchCounts'].items():
        lines.append(f"| `{k}` | `{b['manifestVersion']}` | {b['count']} | {na.escape_md(b['titleVi'])} |")
    lines += [
        '',
        f"## Thống kê tái sử dụng nguồn (`{summary_doc['candidateCount']}` candidate mới)",
        '',
        f"- Biên tập tái sử dụng từ legacy project (`data/mnemonics-curated.json` & `data/enrichment-batches/10.4-mnemonics-001..004.tsv`): **`{r['derive-from-legacy']}`** chữ.",
        f"- Biên tập tái sử dụng từ nguồn mở `licensed-kai` (CC BY 4.0, đối chiếu nghĩa Nhật KANJIDIC2 & nét KanjiVG): **`{r['derive-from-licensed-kai']}`** chữ.",
        f"- Tỷ trọng loại candidate: `{summary_doc['candidateCategoryCounts']['component-association']}` `component-association` + `{summary_doc['candidateCategoryCounts']['shape-image']}` `shape-image`.",
        f"- Anchor `mnemonic-association`: `{summary_doc['mnemonicAssociationAnchorCount']}` · Claim biểu âm nguồn N4 (`kanji-db-data` + `kanjium`): `{summary_doc['eligiblePhoneticClaimsInCandidates']}` claim trên `{summary_doc['eligiblePhoneticUniqueCharsInCandidates']}` chữ (loại trừ `問` đã xuất bản và `飯` giữ ở `needs-evidence`).",
        '',
    ]
    return '\n'.join(lines)


def build_outputs(root=ROOT, bundle_rev=None):
    root = Path(root)
    inputs = load_n4_inputs(root, bundle_rev=bundle_rev)
    bundle = inputs['bundle']
    catalog = inputs['catalog']
    published = inputs['published']
    editorial = inputs['editorial']
    extracts = inputs['extracts']
    resolver = mc.Resolver(bundle)

    by_nid = {r['id']: r for r in bundle['records']}
    pub_nids = set(published['nodes'].keys())
    published_n5_nids = {nid for nid in pub_nids if by_nid[nid]['jlptLevel'] == 'N5'}
    mc.require(len(published_n5_nids) == 83, f'Expected 83 published N5 primaries, got {len(published_n5_nids)}')

    dep_doc = build_n4_dependency_order(bundle, resolver, extracts, pub=published)
    rank_by_nid = {row['nodeId']: row for row in dep_doc['order']}
    phon_doc = build_phonetic_family_report(bundle, resolver, extracts, published_n5_nids)

    ne_map = {x['nodeId']: x for x in editorial['retainedNeedsEvidence']}
    all_candidate_specs = []
    all_prior_items = []
    before_after_edits = []
    resolved_rows = []
    batch_rows_all = {}
    manifests = {}
    review_docs = {}
    reuse_counts = collections.Counter()
    cat_counts = collections.Counter()
    cand_by_nid = {}

    for batch_key in ('batch1', 'batch2', 'batch3', 'batch4', 'batch5'):
        bcfg = editorial['batches'][batch_key]
        specs = bcfg['candidates']
        prior_specs = bcfg.get('priorCandidates', [])
        mc.require(25 <= len(specs) <= 35, f'{batch_key} must have ~30-35 candidates (got {len(specs)})')
        batch_sources = build_n4_batch_sources(root, inputs, specs + prior_specs, batch_key)

        prior_items = []
        prior_by_nid = {}
        for pspec in prior_specs:
            pnid = pspec['nodeId']
            mc.require(pnid not in prior_by_nid, f'Duplicate prior candidate node {pnid} in {batch_key}')
            pitem, _ = compile_n4_item(pspec, inputs, resolver, batch_sources, batch_key)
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
            mc.require(rec['jlptLevel'] == 'N4', f'{batch_key} must be N4 only: {ch}')
            mc.require(nid not in pub_nids, f'{batch_key} overlaps published primary: {ch}')
            mc.require(nid not in cand_by_nid, f'Duplicate candidate across batches: {ch}')

            item, reuse_kind = compile_n4_item(spec, inputs, resolver, batch_sources, batch_key)
            mc.require(item['review']['status'] == 'candidate' and item['review']['decisionRef'] == '', f'Auto-approval forbidden: {ch}')
            mc.require(item['shapeReview']['status'] == 'candidate' and item['shapeReview']['decisionRef'] == '', f'Auto shape-approval forbidden: {ch}')
            mc.require(mc.primary_eligible(item, ch, resolver, publishing=False), f'Candidate fails primary_eligible: {ch}')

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
            all_candidate_specs.append(nid)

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
            'scopeLevels': ['N4'],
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

    # Audit 169 dossiers + classification counts
    class_counts = collections.Counter()
    audit_dossiers = []
    n4_with_n5_count = 0
    for dep_row in dep_doc['order']:
        nid = dep_row['nodeId']
        rec = by_nid[nid]
        ch = rec['character']
        if dep_row['n5ApprovedLinks']:
            n4_with_n5_count += 1
        dossier = resolver.dossier(nid)
        if nid in pub_nids:
            cls = 'retain'
            gap_vi = f"Đã được owner phê duyệt và xuất bản ở 10.5b-approved-1 ({catalog['nodes'][nid]['preferredPrimaryId']})."
        elif nid in ne_map:
            cls = 'needs-evidence'
            gap_vi = ne_map[nid]['reasonVi']
        else:
            item, reuse_kind, spec = cand_by_nid[nid]
            if item['classification'] == 'shape-image':
                cls = 'shape-image'
            elif reuse_kind == 'derive-from-licensed-kai':
                cls = 'licensed-reuse'
            else:
                cls = 'editorial-rework'
            gap_vi = item['limitationsVi']
        class_counts[cls] += 1
        ph_strings = [f"{c['component']} ({'/'.join(c['literalOnOverlap'])})" for c in (extracts['kanjiDbData']['phoneticClaims'] + extracts['kanjium']['phoneticClaims']) if c['subjectNodeId'] == nid and c['eligibleForPhoneticRelationship']]
        audit_dossiers.append({
            'dependencyRank': dep_row['rank'],
            'dependencyLayer': dep_row['layer'],
            'nodeId': nid,
            'character': ch,
            'hanViet': rec.get('hanViet', ''),
            'meaningVi': rec.get('meaningVi', []),
            'onyomi': rec.get('onyomi', []),
            'kunyomi': rec.get('kunyomi', []),
            'strokeCount': rec['strokeCount'],
            'directComponents': dep_row['directFullComps'],
            'nestedComponents': dep_row['nestedFullComps'],
            'variantFlags': dep_row['variantFlags'],
            'partialFlags': dep_row['partialFlags'],
            'n5ApprovedLinks': dep_row['n5ApprovedLinks'],
            'n4Prereqs': dep_row['n4Prereqs'],
            'phoneticClaims': sorted(set(ph_strings)),
            'legacyPrimaryId': catalog['nodes'][nid]['legacyOrder'][0],
            'licensedKaiLocator': extracts['licensedKai'][ch]['locator'] if ch in extracts['licensedKai'] else None,
            'classification': cls,
            'evidenceGapVi': gap_vi,
        })

    audit_doc = {
        'schemaVersion': 1,
        'phase': '10.5D.2',
        'scope': '169-n4-kanji',
        'n4Total': len(audit_dossiers),
        'classificationCounts': {k: class_counts[k] for k in AUDIT_CLASSIFICATIONS},
        'dossiers': audit_dossiers,
    }
    mc.require(sum(audit_doc['classificationCounts'].values()) == 169, 'Audit must cover exact 169 N4')

    # Verify official multi-batch catalog pipeline compatibility against Release #4 baseline (4 N5 + 5 draft N4)
    n5_manifests = [mc.read(root / f'data/mnemonic-enrichment-batches/10.5d1-n5-batch{i}.json') for i in (1, 2, 3, 4)]
    all_manifests = n5_manifests + [manifests[f'batch{i}'] for i in (1, 2, 3, 4, 5)]
    with patch.object(mc, 'read', _release4_reader(root)):
        res = mc.build_catalog(root, bundle, inputs['legacy'], write=False, enrichment=all_manifests, use_registry=False)
    catalog_out = res['catalog']
    mc.require(len(res['published']['items']) == 85, 'Official published count drifted from 85')
    mc.require(res['enrichment']['publishedByLevel'] == {'N4': 2, 'N5': 83}, 'Published level distribution drifted')
    mc.require(catalog_out['catalogVersion'] == '10.5d1-n5-batch4-approved', 'Catalog version drifted')

    summary_doc = {
        'schemaVersion': 1,
        'phase': '10.5D.2-final-n4-editorial-review',
        'totalN4': 169,
        'retainedPublishedN4': 2,
        'candidateCount': len(all_candidate_specs),
        'preservedPriorCount': len(all_prior_items),
        'editedCount': len(before_after_edits),
        'retainedUnchangedCount': len(all_candidate_specs) - len(before_after_edits) - len(resolved_rows),
        'needsEvidenceCount': len(ne_map),
        'classificationCounts169': audit_doc['classificationCounts'],
        'candidateCategoryCounts': dict(cat_counts),
        'sourceReuse': dict(reuse_counts),
        'n4WithApprovedN5LinksCount': n4_with_n5_count,
        'mnemonicAssociationAnchorCount': sum(len(r['mnemonicAssociationAnchors']) for rows in batch_rows_all.values() for r in rows),
        'eligiblePhoneticClaimsInCandidates': sum(len(m['relationshipAssertions']) for m in manifests.values()),
        'eligiblePhoneticUniqueCharsInCandidates': sum(1 for rows in batch_rows_all.values() for r in rows if r['phoneticClaimsCount'] > 0),
        'beforeAfterEdits': before_after_edits,
        'resolvedFromNeedsEvidence': resolved_rows,
        'batchCounts': {
            k: {
                'manifestVersion': manifests[k]['manifestVersion'],
                'titleVi': editorial['batches'][k]['titleVi'],
                'count': len(manifests[k]['batchNodeIds']),
                'preservedPriorCount': len(editorial['batches'][k].get('priorCandidates', [])),
            }
            for k in ('batch1', 'batch2', 'batch3', 'batch4', 'batch5')
        },
        'automaticApprovals': 0,
        'publishedPrimaryChanges': 0,
        'externalLlmApiCalls': 0,
        'n5Backlog': editorial['n5Backlog'],
    }

    outputs = {
        'docs/research/phase10.5d2/n4-audit-169.json': na.encode_json(audit_doc),
        'docs/research/phase10.5d2/N4_AUDIT_169.md': render_audit_markdown(audit_doc),
        'docs/research/phase10.5d2/n4-dependency-order.json': na.encode_json(dep_doc),
        'docs/research/phase10.5d2/N4_DEPENDENCY_ORDER.md': render_dependency_markdown(dep_doc),
        'docs/research/phase10.5d2/n4-phonetic-families.json': na.encode_json(phon_doc),
        'docs/research/phase10.5d2/N4_PHONETIC_FAMILIES.md': render_phonetic_markdown(phon_doc),
        'docs/research/phase10.5d2/n4-enrichment-summary.json': na.encode_json(summary_doc),
        'docs/research/phase10.5d2/WORKLOAD_AND_SOURCES_N4.md': render_workload_markdown(summary_doc),
        'docs/research/phase10.5d2/N4_BEFORE_AFTER_EDITS.md': render_before_after_markdown(summary_doc),
        'docs/research/phase10.5d2/N4_NEEDS_EVIDENCE_AND_BACKLOG.md': render_needs_evidence_markdown(editorial, audit_doc),
    }
    for k in ('batch1', 'batch2', 'batch3', 'batch4', 'batch5'):
        num = k.replace('batch', '')
        outputs[f'docs/research/phase10.5d2/n4-batch{num}-enrichment-manifest.json'] = na.encode_json(manifests[k])
        outputs[f'docs/research/phase10.5d2/OWNER_REVIEW_N4_BATCH{num}.md'] = render_review_markdown(review_docs[k])

    return outputs, summary_doc, catalog_out


def check_outputs(root=ROOT, bundle_rev=None, target_root=None):
    root = Path(root)
    out_root = Path(target_root) if target_root is not None else root
    outputs, summary_doc, _ = build_outputs(root, bundle_rev=bundle_rev)
    hint = (
        f' (pass --historical to verify frozen Phase 10.5D.2 artifacts against pinned historical commit {HISTORICAL_BUNDLE_COMMIT})'
        if bundle_rev is None
        else ''
    )
    for rel, expected in outputs.items():
        path = out_root / rel
        mc.require(path.exists(), f'Missing generated N4 file: {rel}')
        actual = path.read_bytes().decode('utf8')
        mc.require(actual == expected, f'Deterministic drift detected in {rel}{hint}')
    return {
        'status': 'PASS',
        'mode': 'check',
        'bundleRev': bundle_rev or 'working-tree',
        'filesChecked': len(outputs),
        'candidateCount': summary_doc['candidateCount'],
        'needsEvidenceCount': summary_doc['needsEvidenceCount'],
        'automaticApprovals': 0,
        'publishedPrimaryChanges': 0,
        'externalLlmApiCalls': 0,
    }


def main():
    parser = argparse.ArgumentParser(description='Deterministic Phase 10.5D.2 N4 enrichment generator & verifier')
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
            'totalN4': summary_doc['totalN4'],
            'candidateCount': summary_doc['candidateCount'],
            'preservedPriorCount': summary_doc['preservedPriorCount'],
            'editedCount': summary_doc['editedCount'],
            'needsEvidenceCount': summary_doc['needsEvidenceCount'],
            'classificationCounts169': summary_doc['classificationCounts169'],
            'sourceReuse': summary_doc['sourceReuse'],
            'publishedPrimaryChanges': 0,
            'automaticApprovals': 0,
            'externalLlmApiCalls': 0,
            'officialPipelineNodesWithB1to5': len(catalog_out['nodes']),
        }, ensure_ascii=False, indent=2))
        return

    print(json.dumps(check_outputs(ROOT, bundle_rev=bundle_rev), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
