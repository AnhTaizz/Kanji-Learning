// Developer-only quality gate runner; records actual exit codes, including failures in middle suites.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(process.env.KANJI_EVIDENCE||'docs/evidence/phase6'),env={...process.env,KANJI_EVIDENCE:dir,PYTHONIOENCODING:'utf-8'},results=[];
fs.mkdirSync(dir,{recursive:true});
const data=['validate_data.py','classification_data.py','graph_data.py','recognition_data.py','learning_data.py','workspace-source.py','rebuild.py'];
const api=['classification.cjs','graph.cjs','graph-hardening.cjs','bundle-codec.cjs','explorer.cjs','recognition.cjs','similarity.cjs','personal-learning.cjs'];
const browser=['browser.cjs','classification-browser.cjs','graph-browser.cjs','explorer-browser.cjs','handwriting-browser.cjs','comparison-browser.cjs','recognition-track-browser.cjs','workspace-browser.cjs','workspace-contrast.cjs','workspace-native.cjs'];
const groups=process.argv.includes('--browser')?{browser}:process.argv.includes('--data')?{data}:process.argv.includes('--api')?{api}:{data,api,browser};
for(const [group,suites] of Object.entries(groups))for(const suite of suites){
 console.log('RUN '+suite);const start=Date.now(),cmd=suite.endsWith('.py')?(env.KANJI_PYTHON||'python'):process.execPath,r=spawnSync(cmd,[path.join('tests',suite)],{env,encoding:'utf8',maxBuffer:4*1024*1024});
 const result={suite,group,status:r.status===0?'PASS':'FAIL',exitCode:r.status,elapsedMs:Date.now()-start,stdout:r.stdout||'',stderr:r.stderr||'',...(r.error?{error:r.error.message}:{})};results.push(result);console.log(result.status+' '+suite);if(r.status!==0)console.error(r.stderr||r.error||r.stdout);
 fs.writeFileSync(path.join(dir,`quality-gates-${Object.keys(groups).join('-')}.json`),JSON.stringify({results,summary:{pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length}},null,2)+'\n');
}
// The API suites predate the evidence environment variable; retain fresh copies with this phase.
if(groups.api)for(const [folder,names] of [['phase3',['classification-results.json','graph-results.json']],['phase4',['explorer-results.json','recognition-api-results.json']],['phase5',['similarity-results.json','personal-results.json']]])for(const name of names)fs.copyFileSync(path.join('docs/evidence',folder,name),path.join(dir,name));
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
