"""Offline reproducibility and immutable-baseline proof; requires explicit source fetch first."""
import hashlib,json,os,subprocess,sys,tempfile
from pathlib import Path
from mnemonics_105a import ROOT,BASELINE,load_inputs,write

ARTIFACTS=['audit-summary.json','mnemonic-audit.json','review-queue.json','source-inventory.json','source-coverage.json','pilot-comparison.json','PILOT_COMPARISON.md']
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def snapshot():
    names=subprocess.check_output(['git','ls-tree','-r','--name-only',BASELINE],cwd=ROOT,text=True).splitlines()
    return {p:digest(ROOT/p) for p in names if (ROOT/p).is_file()}
def main():
    before=snapshot()
    changed=subprocess.check_output(['git','diff','--name-only',BASELINE,'--','.'],cwd=ROOT,text=True).splitlines()
    assert not set(changed)&set(before),'Baseline tracked content changed'
    wrapper="import socket,runpy,sys; socket.socket=lambda *a,**k: (_ for _ in ()).throw(RuntimeError('NETWORK FORBIDDEN')); p=sys.argv.pop(1); sys.path.insert(0,str(__import__('pathlib').Path(p).parent)); runpy.run_path(p,run_name='__main__')"
    runs=[]
    for seed in ['1','77']:
        with tempfile.TemporaryDirectory(dir=ROOT/'.work',prefix='research-verify-') as tmp:
            out=Path(tmp)/'results';env={**os.environ,'PYTHONHASHSEED':seed,'PYTHONIOENCODING':'utf-8'}
            for name in ['mnemonics_105a.py','phase105a_pilot.py']:
                p=subprocess.run([sys.executable,'-c',wrapper,str(ROOT/'scripts/research'/name),'--out',str(out)],cwd=ROOT,env=env,capture_output=True,text=True,encoding='utf8')
                if p.returncode:raise RuntimeError(p.stderr)
            hashes={name:digest(out/name) for name in ARTIFACTS}
            expected={name:digest(ROOT/'docs/research/phase10.5a/results'/name) for name in ARTIFACTS}
            assert hashes==expected,'Committed research artifacts stale or nondeterministic'
            runs.append(hashes)
    assert runs[0]==runs[1],'Hash-seed-dependent research output'
    assert before==snapshot(),'Baseline input was modified'
    bundle,mnemonics,fp=load_inputs()
    result={'status':'PASS','baseline':BASELINE,'offlineHashSeeds':[1,77],'networkDeniedDuringBothRebuilds':True,'baselineTrackedFilesUnchanged':len(before),'artifacts':runs[0],'inputs':fp,'kanji':len(bundle['records']),'mnemonicVariants':sum(len(r['variants']) for r in mnemonics['records'].values()),'vietnameseLexicalSenses':sum(bool(s['meaningVi']) for e in bundle['lexicon']['entries'] for s in e['senses']),'productionRebuild':'NOT RUN: generated HTML and runtime unchanged; research-only rebuild verified','browserRegression':'NOT RUN: no FE change','fullExisting48Suites':'NOT RUN anew: baseline result supplied by owner; not re-certified by this research test'}
    write(ROOT/'docs/research/phase10.5a/results/validation.json',result);print(json.dumps(result))
if __name__=='__main__':main()
