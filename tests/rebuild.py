"""Run rebuild in a fresh checkout-shaped directory with sockets disabled."""
import copy
import hashlib
import json
from pathlib import Path
import os
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from curation import apply_curated
from source_snapshot import load_snapshot,write_snapshot,load_archive

def main():
    (ROOT/'.work').mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='rebuild-',dir=ROOT/'.work') as temporary:
        target=Path(temporary).resolve()
        assert target.parent==(ROOT/'.work').resolve(), 'Cleanup must remain inside workspace cache'
        for directory in ['data','scripts']:
            shutil.copytree(ROOT/directory,target/directory,ignore=shutil.ignore_patterns('__pycache__'))
        # Offline About ships the repository's license texts as build inputs.
        (target/'docs').mkdir()
        shutil.copytree(ROOT/'docs/licenses',target/'docs/licenses')
        # Phase 6 packager starts from source templates, with no generated HTML seed.
        assert not (target/'Kanji_N5-N1_Workspace.html').exists()
        (target/'sitecustomize.py').write_text('import socket\ndef denied(*a,**k):\n raise RuntimeError("Network forbidden in fresh rebuild test")\nclass OfflineSocket(socket.socket):\n connect=denied\n connect_ex=denied\nsocket.socket=OfflineSocket\nsocket.create_connection=denied\n',encoding='utf-8')
        env={**os.environ,'PYTHONPATH':str(target),'PYTHONIOENCODING':'utf-8'}
        def run(script,*args,ok=True):
            result=subprocess.run([sys.executable,str(target/'scripts'/script),*args],cwd=target,env=env,capture_output=True,text=True,encoding='utf-8')
            if ok:assert result.returncode==0,result.stderr
            else:assert result.returncode!=0,'Invalid input unexpectedly accepted'
        run('build_data.py')
        for name in ['data/kanji.json','data/coverage.json','data/classification-coverage.json','data/graph-coverage.json','data/graph-issues.json','data/n5-decomposition-review.json','data/recognition-templates.json','data/learning-coverage.json','data/knowledge-coverage.json','data/linguistic-review-queue.json','data/hanviet-audit.json','data/enrichment-coverage.json','data/mnemonic-catalog.json','data/mnemonic-published.json','data/mnemonic-review-queue.json','data/mnemonic-pilot.json','Kanji_N5-N1_Workspace.html']:
            assert (target/name).read_bytes()==(ROOT/name).read_bytes(), 'Fresh rebuild differs: '+name
        run('package_html.py')
        assert (target/'Kanji_N5-N1_Workspace.html').read_bytes()==(ROOT/'Kanji_N5-N1_Workspace.html').read_bytes()
        # Synthetic future additions exist only in this isolated fixture, never production data.
        curated_path=target/'data/curated.json'
        curated=json.loads(curated_path.read_text(encoding='utf-8'))
        fixture={'topics':['fixture-topic'],'families':['fixture-family'],'components':[{'nodeId':'fixture-node','occurrence':0,'position':'test','sourceId':'fixture-source'}],'structure':'fixture-structure','mnemonicVi':'Ghi nhớ thử nghiệm','relations':[{'type':'HAS_COMPONENT','targetId':'fixture-node','sourceId':'fixture-source'}]}
        curated['records'].setdefault('木',{}).update(copy.deepcopy(fixture))
        curated['records']['木']['classificationEvidence']={'topics':[{'groupId':'fixture-topic','sourceIds':['fixture-source'],'locator':'test','reasonVi':'Fixture only'}]}
        curated['componentNodes'].append({'id':'fixture-node','character':'木','sourceId':'fixture-source'})
        curated['classificationGroups'].append({'id':'fixture-topic','dimension':'topic','nameVi':'Nhóm kiểm thử','parentId':None,'sourceId':'fixture-source'})
        curated['classificationGroups'].append({'id':'fixture-family','dimension':'family','nameVi':'Họ chữ kiểm thử','parentId':None,'sourceId':'fixture-source'})
        curated['classificationGroups'].append({'id':'fixture-structure','dimension':'structure','nameVi':'Cấu trúc kiểm thử','parentId':None,'sourceId':'fixture-source'})
        curated['sources']['fixture-source']={'url':'test-fixture','version':'test','license':'test','attribution':'synthetic test only'}
        curated_path.write_text(json.dumps(curated,ensure_ascii=False),encoding='utf-8')
        learning_path=target/'data/learning-curated.json';learning=json.loads(learning_path.read_text(encoding='utf8'));learning['mnemonics'][0]['textVi']='Synthetic future mnemonic edit, isolated fixture';learning_path.write_text(json.dumps(learning),encoding='utf8')
        bridge_path=target/'data/bridge-curated.json';bridge=json.loads(bridge_path.read_text(encoding='utf8'));bridge['records'][0]['noteVi']='Synthetic future bridge editorial edit';bridge_path.write_text(json.dumps(bridge),encoding='utf8')
        sentence_path=target/'data/sentences-curated.json';sentences=json.loads(sentence_path.read_text(encoding='utf8'));sentences['records'][0]['meaningVi']='Synthetic future translation, isolated fixture';sentence_path.write_text(json.dumps(sentences),encoding='utf8')
        completion_path=target/'data/completion-manifest.json'
        if completion_path.exists():
            completion=json.loads(completion_path.read_text(encoding='utf8'))
            # Reviewed input changes require updating their checksum, never silently bypass it.
            run('build_data.py',ok=False)
            completion['inputs']['data/sentences-curated.json']=hashlib.sha256(sentence_path.read_bytes().replace(b'\r\n',b'\n')).hexdigest()
            completion_path.write_text(json.dumps(completion),encoding='utf8')
        run('build_data.py');run('build_data.py')
        produced=json.loads((target/'data/kanji.json').read_text(encoding='utf-8'))
        row=next(r for r in produced['records'] if r['character']=='木')
        assert all(row[k]==v for k,v in fixture.items())
        assert produced['classificationGroups']==curated['classificationGroups']
        assert produced['learning']['mnemonics'][0]['textVi']==learning['mnemonics'][0]['textVi']
        assert produced['learning']['bridge'][0]['noteVi']==bridge['records'][0]['noteVi']
        assert produced['lexicon']['sentences'][0]['meaningVi']==sentences['records'][0]['meaningVi']
        assert json.loads(sentence_path.read_text(encoding='utf8'))==sentences
        assert json.loads(learning_path.read_text(encoding='utf8'))==learning and json.loads(bridge_path.read_text(encoding='utf8'))==bridge
        # Unknown curation keys/characters fail before output writes; no silently discarded edits.
        before=(target/'data/kanji.json').read_bytes()
        curated['records']['木']['unsupportedFutureField']='must not disappear'
        curated_path.write_text(json.dumps(curated),encoding='utf-8');run('build_data.py',ok=False)
        assert (target/'data/kanji.json').read_bytes()==before
        # Verified extraction/promotion is tested on the temporary repo, without network.
        run('download_sources.py','--destination',str(target/'cache'))
        manifest,contents=load_snapshot(target)
        candidate=target/'candidate'
        write_snapshot(candidate,contents,{s['name']:{k:v for k,v in s.items() if k not in {'name','sha256'}} for s in manifest['files']})
        run('download_sources.py','--promote',str(candidate),ok=False)
        run('download_sources.py','--promote',str(candidate),'--reason','Synthetic promotion regression')
        history=json.loads((target/'data/upstream/update-history.json').read_text(encoding='utf-8'))
        assert history[-1]['reason']=='Synthetic promotion regression'
        assert curated_path.read_text(encoding='utf-8')==json.dumps(curated)
        (candidate/'sources.zip').write_bytes(b'corrupt')
        run('download_sources.py','--promote',str(candidate),'--reason','Reject corrupt archive',ok=False)
    print('PASS: fresh rebuild and packaging without network/cache; deterministic output; curation survives repeated normalization; unsupported fields rejected; snapshot extraction/promotion/history/hash protection.')

if __name__=='__main__':main()
