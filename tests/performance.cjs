// Run each cold sample with a fresh isolated browser context; no learner data.
const {chromium}=require('../.work/node_modules/playwright');
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const results=[];
 for(const filename of process.argv.slice(2)){
  const samples=[];
  for(let i=0;i<3;i++){
   const context=await browser.newContext({offline:true,viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[],http=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
   const started=Date.now();await page.goto(pathToFileURL(path.resolve(filename)).href);await page.locator('.tile').first().waitFor();
   const readyMs=Date.now()-started;
   await page.evaluate(()=>KanjiGraphUI.open('語'));
   for(const ch of ['明','林','森','語','吾','言','青','寺'])await page.evaluate(ch=>KanjiGraphUI.navigate(ch),ch);
   const session=await context.newCDPSession(page);await session.send('Performance.enable');
   const metrics=await session.send('Performance.getMetrics');
   await session.send('HeapProfiler.collectGarbage');const collected=await session.send('Performance.getMetrics');
   samples.push({readyMs,...await page.evaluate(()=>({initialization:KanjiLearning.metrics,graph:KanjiGraphUI.metrics})),heapBytes:metrics.metrics.find(m=>m.name==='JSHeapUsedSize')?.value,heapAfterGCBytes:collected.metrics.find(m=>m.name==='JSHeapUsedSize')?.value,errors,http});
   await context.close();
  }
  results.push({filename,bytes:(await fs.stat(filename)).size,samples});
 }
 await browser.close();const dir=path.resolve('docs/evidence/phase4');await fs.mkdir(dir,{recursive:true});
 await fs.writeFile(path.join(dir,process.env.KANJI_PERF_NAME||'performance.json'),JSON.stringify({browser:'Chrome installed, headless',results,note:'Three fresh browser contexts per file, warm OS file cache possible. JS/DOM elapsed times; CDP heap after graph navigation, also after explicit GC, not peak RSS.'},null,2)+'\n');
 console.log(JSON.stringify(results.map(r=>({filename:r.filename,bytes:r.bytes,samples:r.samples.map(s=>({readyMs:s.readyMs,initialization:s.initialization,heapAfterGCBytes:s.heapAfterGCBytes,errors:s.errors,http:s.http}))})),null,2));
})();
