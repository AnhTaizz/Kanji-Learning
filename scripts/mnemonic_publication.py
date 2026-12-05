"""Append-only publication snapshots, independent of current defaults/editorial revisions.

No build auto-records a publication. An explicit release preparation supplies
owner-approved records and a decision reference; review the appended ledger and
seal together in Git before building a release. Never regenerate either from a
filtered active list. No learner state is read or written here.
"""
import copy,hashlib,json

def require(ok,message):
    if not ok:raise ValueError(message)
def fingerprint(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode('utf8')).hexdigest()
def source_ids(item):
    refs=list(item['sourceRefs'])
    for anchor in item['anchorSpans']:refs.extend(anchor['evidenceRefs'])
    for relation in item['relationships']:refs.extend(relation['evidenceRefs'])
    return sorted({ref['sourceId'] for ref in refs})
def validate(history,seal):
    require(set(history)=={'schemaVersion','releases'} and history['schemaVersion']==1 and isinstance(history['releases'],list),'Invalid publication ledger')
    require(set(seal)=={'schemaVersion','releaseHashes'} and seal['schemaVersion']==1 and isinstance(seal['releaseHashes'],list),'Invalid publication seal')
    require(len(history['releases'])==len(seal['releaseHashes']),'Publication history deletion/unsealed release')
    records={};versions=set();parent=None
    for release,expected in zip(history['releases'],seal['releaseHashes']):
        require(set(release)=={'catalogVersion','ownerDecisionRef','previousHash','records','preferences'},'Invalid publication release')
        require(isinstance(release['catalogVersion'],str) and release['catalogVersion'] and release['catalogVersion'] not in versions,'Duplicate/invalid publication version')
        require(isinstance(release['ownerDecisionRef'],str) and bool(release['ownerDecisionRef'].strip()),'Publication requires an owner decision reference')
        require(release['previousHash']==parent and fingerprint(release)==expected,'Publication snapshot changed or hash-chain drift')
        require(isinstance(release['records'],dict) and isinstance(release['preferences'],dict),'Invalid publication records/preferences')
        for iid,record in release['records'].items():
            require(set(record)=={'item','sources'},'Invalid immutable publication snapshot')
            item=record['item'];require(item['id']==iid and iid not in records,'Previously published identity cannot be replaced/re-recorded')
            require(item['review']['status']=='approved' and item['review']['authority']=='owner' and item['review']['decisionRef'],'Unapproved publication snapshot')
            require(isinstance(record['sources'],dict) and all(sid in record['sources'] for sid in source_ids(item)),'Publication source snapshot missing')
            records[iid]={**copy.deepcopy(record),'firstPublishedVersion':release['catalogVersion']}
        for nid,p in release['preferences'].items():
            require(set(p)=={'preferredPrimaryId','optionalHintIds'} and isinstance(p['optionalHintIds'],list),'Invalid historical publication preference')
            require(p['preferredPrimaryId'] is None or isinstance(p['preferredPrimaryId'],str),'Invalid historical primary')
            ids=([p['preferredPrimaryId']] if p['preferredPrimaryId'] else [])+p['optionalHintIds']
            require(len(set(ids))==len(ids) and all(i in records and records[i]['item']['nodeId']==nid for i in ids),'Historical publication has dangling/cross-node ID')
        active={iid for p in release['preferences'].values() for iid in ([p['preferredPrimaryId']] if p['preferredPrimaryId'] else [])+p['optionalHintIds']}
        require(set(release['records'])<=active,'A newly recorded publication must actually be a default or optional hint in that release')
        versions.add(release['catalogVersion']);parent=expected
    return records

def append_release(history,seal,catalog_version,owner_decision_ref,records,preferences):
    """Pure explicit release preparation; caller persists/reviews returned inputs.

    Existing snapshots/seals remain exact prefixes. This cannot approve an item
    or infer publication from its candidate score/default selection.
    """
    previous=validate(history,seal);h=copy.deepcopy(history);s=copy.deepcopy(seal)
    for iid,record in records.items():
        if iid in previous:
            require(record=={k:previous[iid][k] for k in ['item','sources']},'Previously published snapshot must remain immutable')
    release={'catalogVersion':catalog_version,'ownerDecisionRef':owner_decision_ref,'previousHash':s['releaseHashes'][-1] if s['releaseHashes'] else None,
        'records':{iid:copy.deepcopy(r) for iid,r in sorted(records.items()) if iid not in previous},'preferences':copy.deepcopy(preferences)}
    h['releases'].append(release);s['releaseHashes'].append(fingerprint(release));validate(h,s)
    return h,s

def verify_append_only(previous_history,previous_seal,history,seal):
    """Compare against a separately retained published baseline (e.g. Git HEAD).

    Offline builds verify the seal/hash chain. Repository regression additionally
    checks the previous committed prefix, so editing BOTH ledger and seal cannot
    erase an earlier publication unnoticed.
    """
    validate(previous_history,previous_seal);validate(history,seal)
    n=len(previous_history['releases'])
    require(history['releases'][:n]==previous_history['releases'] and seal['releaseHashes'][:n]==previous_seal['releaseHashes'],'Previously committed publication prefix changed/deleted')
