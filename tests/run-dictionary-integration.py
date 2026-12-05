"""Run the frozen 48-suite baseline plus dictionary/integration regressions.

Developer-only runner. The learner still opens a standalone HTML offline.
Frozen research/calibration tests run at their pinned Git baselines; see docs.
"""
import argparse,concurrent.futures,json,os,subprocess,sys,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def catalog():
    baseline=json.loads((ROOT/'docs/evidence/consolidation/quality-gates.json').read_text(encoding='utf8'))
    jobs=[{'suite':r['suite'],'group':r['group']} for r in baseline['results']]
    assert len(jobs)==48 and len({r['suite'] for r in jobs})==48
    jobs += [{'suite':s,'group':'dictionary'} for s in ['dictionary-handwriting-browser.cjs','graph-dictionary-hotfix.cjs','hanviet-search.cjs','hanviet-search-browser.cjs','hanviet-kanji-lookup-browser.cjs']]
    return jobs+[{'suite':'dictionary-integration.py','group':'integration'},{'suite':'dictionary-integration-browser.cjs','group':'integration'}]
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--list',action='store_true');p.add_argument('--only',nargs='+');p.add_argument('--workers',type=int,choices=[1,2],default=2);p.add_argument('--out',type=Path,default=ROOT/'.work/dictionary-integration-gates');p.add_argument('--with-mnemonic-engine',action='store_true',help='Add the Phase 10.5B schema/resolver/compatibility/browser suites without changing the frozen 55-suite catalog');a=p.parse_args();jobs=catalog()
    if a.with_mnemonic_engine:jobs += [{'suite':s,'group':'mnemonic-engine'} for s in ['mnemonic-catalog.py','mnemonic-engine.cjs','mnemonic-browser.cjs','mnemonic-approved-pack-browser.cjs']]
    if a.only:
        unknown=set(a.only)-{r['suite'] for r in jobs}
        if unknown:p.error('Unknown suites: '+', '.join(sorted(unknown)))
        jobs=[r for r in jobs if r['suite'] in a.only]
    if a.list:print(json.dumps(jobs,indent=2));return
    folder=a.out.resolve()
    if not any(r.resolve() in folder.parents for r in [ROOT/'.work',ROOT/'docs/evidence/dictionary-integration']):p.error('Output must be in an isolated .work or integration evidence subdirectory')
    folder.mkdir(parents=True,exist_ok=True);results=[]
    def run(job):
        start=time.monotonic();suite=job['suite'];out=folder/suite;out.mkdir(exist_ok=True)
        env={**os.environ,'PYTHONIOENCODING':'utf-8','KANJI_EVIDENCE':str(out)}
        try:
            proc=subprocess.run([sys.executable if suite.endswith('.py') else 'node',str(ROOT/'tests'/suite)],cwd=ROOT,env=env,capture_output=True,text=True,encoding='utf8',errors='replace',timeout=1800)
            result={**job,'status':'PASS' if proc.returncode==0 else 'FAIL','exitCode':proc.returncode,'elapsedMs':round((time.monotonic()-start)*1000),'stdout':proc.stdout,'stderr':proc.stderr}
        except subprocess.TimeoutExpired as e:result={**job,'status':'FAIL','exitCode':None,'elapsedMs':round((time.monotonic()-start)*1000),'stdout':str(e.stdout or ''),'stderr':'TIMEOUT after 1800 seconds: '+str(e.stderr or '')}
        with (out/'process.json').open('w',encoding='utf8',newline='\n') as f:f.write(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        return result
    with concurrent.futures.ThreadPoolExecutor(max_workers=a.workers) as pool:
        for future in concurrent.futures.as_completed([pool.submit(run,r) for r in jobs]):
            result=future.result();results.append(result)
            report={'results':sorted(results,key=lambda r:next(i for i,j in enumerate(jobs) if j['suite']==r['suite'])),'summary':{'pass':sum(r['status']=='PASS' for r in results),'fail':sum(r['status']=='FAIL' for r in results),'pending':len(jobs)-len(results)}}
            with (folder/'quality-gates.json').open('w',encoding='utf8',newline='\n') as f:f.write(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
            print(result['status']+' '+result['suite']+' '+str(result['elapsedMs'])+'ms',flush=True)
            if result['status']=='FAIL':print((result['stderr'] or result['stdout'])[-1800:],flush=True)
    print(json.dumps(report['summary']));sys.exit(bool(report['summary']['fail']))
if __name__=='__main__':main()
