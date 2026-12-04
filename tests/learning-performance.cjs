const {chromium}=require('../.work/node_modules/playwright'),fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),results=[];
 for(const filename of ['.work/phase4-baseline.html','Kanji_N5-N1_Workspace.html']){
  const samples=[];for(let i=0;i<3;i++){
   const context=await browser.newContext({offline:true,viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[],http=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
   const start=Date.now();await page.goto(pathToFileURL(path.resolve(filename)).href);await page.locator('.tile').first().waitFor();const readyMs=Date.now()-start;
   const initial=await page.evaluate(()=>KanjiLearning.metrics);let learning=null;
   if(filename==='Kanji_N5-N1_Workspace.html')learning=await page.evaluate(async()=>{
    const open=[];for(const ch of ['未','日','土','木','問']){const t=performance.now();KanjiLearningUI.open([ch]);open.push(performance.now()-t)}
    const t=performance.now();await KanjiLearningUI.suggest();const firstSuggestionMs=performance.now()-t;
    const suggestions=[];for(const ch of ['未','土','日','語','木']){KanjiLearningUI.open([ch]);const t=performance.now();await KanjiLearningUI.suggest();suggestions.push(performance.now()-t)}
    return {openMs:open,firstSuggestionMs,indexInitializationMs:KanjiRecognitionSource.metrics.initializationMs,suggestionMs:suggestions,renderedColumns:document.querySelectorAll('.comparison-column').length,suggestionButtons:document.querySelectorAll('#comparisonSuggestions [data-compare-add]').length};
   });
   const session=await context.newCDPSession(page);await session.send('Performance.enable');await session.send('HeapProfiler.collectGarbage');const metrics=await session.send('Performance.getMetrics');
   samples.push({readyMs,initial,learning,heapAfterGCBytes:metrics.metrics.find(m=>m.name==='JSHeapUsedSize')?.value,errors,http});await context.close();
  }results.push({filename,bytes:(await fs.stat(filename)).size,samples});
 }
 const report={browser:await browser.version(),platform:process.platform,viewport:'1440x1000',results,note:'Three fresh offline Chrome contexts/file; warm OS cache possible. JS+DOM elapsed times, not complete paint latency. Phase 5 heap includes initialized recognition/shared similarity index; Phase 4 startup heap has no recognition index, so they represent different feature states.'};
 await fs.writeFile('docs/evidence/phase5/performance.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));await browser.close();if(results.some(r=>r.samples.some(s=>s.errors.length||s.http.length)))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
