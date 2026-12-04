// Optional, development-only comparison. Upstream files must stay in ignored .work, never packaged.
const {chromium}=require('../.work/node_modules/playwright');
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const dir=path.resolve('.work/kanjicanvas-research'),evaluationPath='docs/evidence/phase4/kanjicanvas-evaluation.json';
 const metadata=JSON.parse(await fs.readFile(evaluationPath,'utf8')),crypto=require('node:crypto');
 for(const [name,info] of Object.entries(metadata.files)){const data=await fs.readFile(path.join(dir,path.basename(name)));if(crypto.createHash('sha256').update(data).digest('hex')!==info.sha256)throw Error('Unreviewed upstream file: '+name)}
 const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),context=await browser.newContext({offline:true}),page=await context.newPage();
 await page.goto(pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href);await page.locator('.tile').first().waitFor();
 await page.addScriptTag({content:await fs.readFile(path.join(dir,'kanji-canvas.js'),'utf8')});await page.addScriptTag({content:await fs.readFile(path.join(dir,'ref-patterns.js'),'utf8')});
 const result=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.id='researchCan';canvas.width=256;canvas.height=256;document.body.appendChild(canvas);KanjiCanvas.init('researchCan');
  const supported=new Set(KanjiCanvas.refPatterns.map(p=>p[0])),trials=[];
  for(const character of '日月木森語言青寺明口未末請精議'){
   const glyph=KanjiLearning.graph.resolve(character)?.glyph;if(!glyph)continue;
   const source=KanjiRecognitionSource.sampleGlyph(glyph).map(line=>line.map(([x,y])=>[x/109*230+13,y/109*230+13]));
   for(const kind of ['source-svg-input','synthetic-reordered','synthetic-missing-stroke']){
    const input=kind==='synthetic-reordered'?source.slice().reverse():kind==='synthetic-missing-stroke'?source.slice(0,-1):source;
    KanjiCanvas.recordedPattern_researchCan=input;const started=performance.now();
    try{const output=KanjiCanvas.recognize('researchCan').trim().split(/\s+/),index=output.indexOf(character);trials.push({character,kind,rank:index<0?null:index+1,latencyMs:performance.now()-started})}catch(error){trials.push({character,kind,error:error.message})}
   }
  }
  const summarize=items=>{const time=items.filter(t=>t.latencyMs!=null).map(t=>t.latencyMs).sort((a,b)=>a-b),n=items.length;return {samples:n,top1:items.filter(t=>t.rank===1).length/n,top5:items.filter(t=>t.rank&&t.rank<=5).length/n,top10:items.filter(t=>t.rank&&t.rank<=10).length/n,medianMs:time[Math.floor(time.length/2)],p95Ms:time[Math.min(time.length-1,Math.ceil(.95*time.length)-1)],errors:items.filter(t=>t.error).length}};
  return {patternCount:KanjiCanvas.refPatterns.length,distinctCharacters:supported.size,canonicalCoverage:KanjiLearning.bundle.records.filter(r=>supported.has(r.character)).length,canonicalTotal:2383,groups:Object.fromEntries([...new Set(trials.map(t=>t.kind))].map(kind=>[kind,summarize(trials.filter(t=>t.kind===kind))])),trials,notes:'Small preliminary alternative evaluation on source SVG / synthetic inputs, NOT real handwriting. No patterns or code redistributed. The datasets and sample set differ from the product benchmark; do not interpret as a general accuracy contest.'};
 });
 await fs.writeFile(evaluationPath,JSON.stringify({...metadata,evaluation:result,browser:await browser.version()},null,2)+'\n');console.log(JSON.stringify(result,null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
