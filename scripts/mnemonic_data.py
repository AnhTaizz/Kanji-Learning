"""Validate and load curated multi-variant Vietnamese mnemonics (Phase 10.2)."""
import json
import hashlib
from pathlib import Path

ALLOWED_KINDS = {'component-story', 'visual-image', 'hanviet-vocab'}


def validate_mnemonics(curated, bundle):
    if curated.get('version') != 1:
        raise ValueError('Unsupported mnemonics-curated version')
    allowed_top = {'version', 'sourceId', 'reviewStatus', 'records'}
    if set(curated) != allowed_top:
        raise ValueError('Unsupported top-level fields in mnemonics-curated.json')
    by_id = {r['id']: r for r in bundle['records']}
    records = curated['records']
    if not isinstance(records, dict):
        raise ValueError('records must be an object keyed by nodeId')
    for node_id, entry in records.items():
        if node_id not in by_id:
            raise ValueError(f'Unknown Kanji nodeId in mnemonics-curated.json: {node_id}')
        if not isinstance(entry, dict) or set(entry) != {'character', 'variants', 'reviewStatus', 'historicalEtymology'}:
            raise ValueError(f'Invalid mnemonic record shape for {node_id}')
        if entry['character'] != by_id[node_id]['character']:
            raise ValueError(f'Character mismatch for {node_id}')
        if entry['historicalEtymology'] is not False:
            raise ValueError(f'Mnemonic must mark historicalEtymology=false: {node_id}')
        variants = entry['variants']
        if not isinstance(variants, list) or len(variants) != 3:
            raise ValueError(f'Expected 3 distinct mnemonic variants for {node_id}')
        seen_texts = set()
        seen_kinds = set()
        for v in variants:
            if not isinstance(v, dict) or set(v) not in [{'kind', 'labelVi', 'textVi'},{'id','kind', 'labelVi', 'textVi'}]:
                raise ValueError(f'Invalid variant shape for {node_id}')
            if v['kind'] not in ALLOWED_KINDS:
                raise ValueError(f'Unsupported variant kind for {node_id}: {v["kind"]}')
            if 'id' in v and v['id'] != node_id+':mnemonic:'+v['kind']:
                raise ValueError(f'Unstable mnemonic identity for {node_id}')
            text = (v['textVi'] or '').strip()
            if len(text) < 12 or text in seen_texts:
                raise ValueError(f'Duplicate or empty mnemonic variant for {node_id}')
            seen_texts.add(text)
            seen_kinds.add(v['kind'])
        if seen_kinds != ALLOWED_KINDS:
            raise ValueError(f'Variants for {node_id} must be substantively distinct')


def load_mnemonic_variants(root, bundle, manifest_data=None, reviews_data=None):
    path = Path(root) / 'data/mnemonics-curated.json'
    if not path.exists():
        return {'version': 1, 'records': {}}
    curated = json.loads(path.read_text(encoding='utf-8'))
    review_path=Path(root)/'data/mnemonics-legacy-review.json'
    if review_path.exists():
        review=json.loads(review_path.read_text(encoding='utf8'))
        if hashlib.sha256(path.read_bytes().replace(b'\r\n',b'\n')).hexdigest()!=review['afterSha256']:
            raise ValueError('Legacy mnemonic review checksum drift')
        identities=[{'id':v['id'],'character':r['character'],'kind':v['kind']} for r in curated['records'].values() for v in r['variants']]
        if identities!=review['reviewedVariants'] or review['independentHumanReview'] is not False:
            raise ValueError('Legacy mnemonic review identity drift')
    from enrichment_data import apply_mnemonics
    curated=apply_mnemonics(root,bundle,curated,manifest_data=manifest_data,reviews_data=reviews_data)
    validate_mnemonics(curated, bundle)
    return curated


def mnemonic_variant_coverage(curated, bundle):
    records = curated.get('records', {})
    by_level = {}
    for level in ['N5', 'N4', 'N3', 'N2', 'N1']:
        rows = [r for r in bundle['records'] if r['jlptLevel'] == level]
        covered = sum(1 for r in rows if r['id'] in records)
        by_level[level] = {'covered': covered, 'total': len(rows), 'variants': covered * 3}
    total_covered = sum(v['covered'] for v in by_level.values())
    return {
        'totalKanji': len(bundle['records']),
        'coveredKanji': total_covered,
        'totalVariants': total_covered * 3,
        'levels': by_level,
        'reviewStatus': curated.get('reviewStatus', 'agent-editorial-independent-review-pending'),
        'independentLinguisticReview': 'NOT RUN',
    }
