// Same operations, isolated offline contexts, source baseline pinned by the Phase 6 task.
const {chromium}=require('../.work/node_modules/playwright');
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),reports=[];
 const baseline=process.argv.includes('--baseline'),files=baseline?['.work/phase5-baseline.html']:['Kanji_N5-N1_Workspace.html'];
 if(baseline){await fs.mkdir('.work',{recursive:true});try{await fs.access(files[0])}catch{const raw=execFileSync('git',['show','bf23c7b495502e36de67fa82d69b6372114cec39:Kanji_N5-N1_Workspace.html'],{maxBuffer:32*1024*1024});await fs.writeFile(files[0],raw)}}
 await fs.mkdir('docs/evidence/phase6',{recursive:true});
 for(const file of files){const samples=[];
  for(let i=0;i<3;i++){
   const context=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),page=await context.newPage(),errors=[],http=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
   const t=Date.now();await page.goto(pathToFileURL(path.resolve(file)).href);await page.locator('.tile').first().waitFor();const readyMs=Date.now()-t;
   const timings=await page.evaluate(()=>{
    const time=f=>{const t=performance.now();f();return performance.now()-t};
    const selectMs=['木','語','日','土','未'].map(ch=>time(()=>selectChar(ch)));
    const graphMs=time(()=>KanjiGraphUI.open('語'));KanjiGraphUI.close();
    const comparisonMs=time(()=>KanjiLearningUI.open(['未','末']));KanjiLearningUI.close();
    const searchMs=time(()=>{searchQuery='moc';refresh()});searchQuery='';
    const allListMs=time(()=>setLevel('ALL'));
    const scrollMs=time(()=>{$('charList').scrollTop=$('charList').scrollHeight});
    const workspaceMs=window.KanjiWorkspace?['focus','graph','compare','library'].map(mode=>time(()=>KanjiWorkspace.go(mode))):null;
    return {selectMs,graphMs,comparisonMs,searchMs,allListMs,scrollMs,workspaceMs,allCount:currentList().length,tiles:document.querySelectorAll('.tile').length};
   });
   const session=await context.newCDPSession(page);await session.send('Performance.enable');await session.send('HeapProfiler.collectGarbage');const m=await session.send('Performance.getMetrics');
   samples.push({readyMs,...timings,heapAfterGCBytes:m.metrics.find(m=>m.name==='JSHeapUsedSize')?.value,errors,http});
   if(i===0&&baseline){for(const [width,height] of [[1366,768],[1440,900],[1920,1080],[900,1100],[390,844],[844,390]]){await page.setViewportSize({width,height});await page.evaluate(()=>setLevel('N5'));await page.screenshot({path:`docs/evidence/phase6/before-${width}x${height}.png`})}}
   await context.close();
  }reports.push({file,bytes:(await fs.stat(file)).size,samples});
 }
 await fs.writeFile(`docs/evidence/phase6/performance-${baseline?'before':'after'}.json`,JSON.stringify({browser:await browser.version(),viewport:'1366x768',reports,note:'3 fresh offline contexts; warm OS cache possible. Synchronous JS/DOM timings exclude paint; scroll assignment is not a frame-rate measurement. Heap after identical operations and GC. No claim about real handwriting accuracy.'},null,2)+'\n');
 await browser.close();console.log(JSON.stringify(reports));if(reports.some(r=>r.samples.some(s=>s.errors.length||s.http.length)))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
