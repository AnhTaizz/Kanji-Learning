"""SYNTHETIC A/B owner decisions only. Never writes editorial/publication inputs."""
import copy,json,re,sys
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
import mnemonic_catalog as m
import mnemonic_publication as pub

def unpublished_pack(pack):
    """A fresh, clearly synthetic editorial branch, independent of real releases."""
    p=copy.deepcopy(pack);p['preferences']={};p['catalogVersion']='SYNTHETIC-UNPUBLISHED'
    # Keep the earliest candidate revision per ID; actual owner-approved later
    # revisions/publication history remain untouched on disk and tested separately.
    first={}
    for item in p['items']:first.setdefault(item['id'],item)
    p['items']=list(first.values())
    return p

def fixtures():
    bundle=m.read(ROOT/'data/kanji.json');pack=unpublished_pack(m.read(ROOT/'data/mnemonic-engine-curated.json'))
    text=(ROOT/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf8')
    legacy=json.loads(re.search(r'<script type="application/json" id="mnemonicVariantsDataset">(.*?)</script>',text,re.S)[1])
    original_read=m.read;empty={'schemaVersion':1,'releases':[]};empty_seal={'schemaVersion':1,'releaseHashes':[]}
    def build(p,h=empty,s=empty_seal):
        values={'mnemonic-engine-curated.json':p,'mnemonic-publication-history.json':h,'mnemonic-publication-seal.json':s}
        def read(path):return copy.deepcopy(values[Path(path).name]) if Path(path).name in values else original_read(path)
        with patch.object(m,'read',read):return m.build_catalog(ROOT,bundle,legacy,write=False,use_registry=False)
    nid='kanji-4F11';a=copy.deepcopy(pack);a['catalogVersion']='SYNTHETIC-A'
    x=next(i for i in a['items'] if i['nodeId']==nid)
    x['review'].update(status='approved',authority='owner',decisionRef='SYNTHETIC OWNER FIXTURE ONLY')
    x['shapeReview'].update(status='accepted',authority='owner',decisionRef='SYNTHETIC SHAPE FIXTURE ONLY')
    sources=build(a)['catalog']['sources'];source=lambda item:{sid:sources[sid] for sid in pub.source_ids(item)}
    a['preferences']={nid:{'preferredPrimaryId':x['id'],'optionalHintIds':[]}}
    ha,sa=pub.append_release(empty,empty_seal,a['catalogVersion'],'SYNTHETIC RELEASE A',{x['id']:{'item':x,'sources':source(x)}},a['preferences'])
    result_a=build(a,ha,sa)
    b=copy.deepcopy(a);b['catalogVersion']='SYNTHETIC-B';y=copy.deepcopy(x)
    prefix='SYNTHETIC TEST: ';y['textVi']=prefix+x['textVi'];y['id']=m.candidate_id(nid,y['textVi']);y['origin']='assistant-editorial'
    for anchor in y['anchorSpans']:
        anchor['startCodepoint']+=len(prefix);anchor['endCodepoint']+=len(prefix)
    y['derivation']={'sourceRef':copy.deepcopy(x['sourceRefs'][0]),'originalTextSha256':m.digest(x['textVi'].encode('utf8')),'modificationsVi':'Synthetic test prefix only; not learner prose or an actual approval.'}
    y['sourceChangeVi']='Synthetic separate derivative; original X and attribution retained.'
    y['supersedes']={'id':x['id'],'revision':x['revision']}
    b['items']=[i for i in b['items'] if i['id']!=x['id']]+[y]
    b['assessments'][nid]['candidateId']=y['id'];b['preferences'][nid]['preferredPrimaryId']=y['id']
    hb,sb=pub.append_release(ha,sa,b['catalogVersion'],'SYNTHETIC RELEASE B',{y['id']:{'item':y,'sources':source(y)}},b['preferences'])
    result_b=build(b,hb,sb)
    return {'a':result_a['published'],'b':result_b['published'],'x':x,'y':y,'historyA':ha,'sealA':sa,'historyB':hb,'sealB':sb,'packB':b}

if __name__=='__main__':print(json.dumps(fixtures(),ensure_ascii=False))
