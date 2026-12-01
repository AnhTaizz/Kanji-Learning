// Quality groups are deliberately separate: source templates, synthetic transforms, and NOT RUN real handwriting.
const {chromium}=require('../.work/node_modules/playwright');
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const context=await browser.newContext({offline:true,viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[],http=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
 await page.goto(pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href);await page.locator('.tile').first().waitFor();
 await page.evaluate(async()=>{window.benchmarkRecognizer=await KanjiRecognitionSource.ready()});
 const report=await page.evaluate(async()=>{
  const graph=KanjiLearning.graph,bundle=KanjiLearning.bundle,engine=window.benchmarkRecognizer;
  const glyphs=[...graph.glyphs.values()];
  const selected=new Set(bundle.records.filter(r=>r.jlptLevel==='N5').map(r=>r.character));
  for(const level of ['N4','N3','N2','N1']){const rows=bundle.records.filter(r=>r.jlptLevel===level).sort((a,b)=>b.strokeCount-a.strokeCount);for(const row of rows.slice(0,10))selected.add(row.character)}
  for(const character of '青寺言木吾氵忄亻日月目口土士未末本休清晴情請精時持待詩語話計読林森村')if(graph.resolve(character)?.glyph)selected.add(character);
  const samples=glyphs.filter(g=>selected.has(g.character));let seed=7211;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const trials=[];
  function record(kind,glyph,input,mode='kanji'){
   const result=engine.rank(input,{mode,topK:10}),index=result.candidates.findIndex(c=>c.character===glyph.character);
   trials.push({kind,expected:glyph.character,rank:index<0?null:index+1,latencyMs:result.latencyMs,top10:result.candidates.map(c=>c.character),inputStrokeCount:input.length,sourceStrokeCount:glyph.strokes.length});
  }
  for(let i=0;i<samples.length;i++){
   const glyph=samples[i],input=KanjiRecognitionSource.sampleGlyph(glyph),map=fn=>input.map(line=>line.map(fn));
   record('template-sanity',glyph,input);
   record('synthetic-translation',glyph,map(([x,y])=>[x+80,y-47]));
   record('synthetic-small-offcenter',glyph,map(([x,y])=>[x*.23+180,y*.23+120]));
   record('synthetic-noise',glyph,map(([x,y])=>[x+(random()-.5)*5,y+(random()-.5)*5]));
   record('synthetic-reordered',glyph,input.slice().reverse());
   if(input.length>1)record('synthetic-missing-stroke',glyph,input.filter((_,i)=>i!==Math.floor(input.length/2)));
   record('synthetic-extra-stroke',glyph,[...input,[[14,20],[21,27],[25,29]]]);
   record('synthetic-slant',glyph,map(([x,y])=>[x+.14*(55-y),y]));
   if(graph.lookup(glyph.rootNodeId).total>0)record('component-template-sanity',glyph,input,'component');
   if(i%8===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  const percentile=(rows,p)=>rows.slice().sort((a,b)=>a-b)[Math.min(rows.length-1,Math.ceil(rows.length*p)-1)];
  function summarize(items){const n=items.length;return {samples:n,top1:items.filter(t=>t.rank===1).length/n,top5:items.filter(t=>t.rank&&t.rank<=5).length/n,top10:items.filter(t=>t.rank&&t.rank<=10).length/n,mrr:items.reduce((s,t)=>s+(t.rank?1/t.rank:0),0)/n,latencyMedianMs:percentile(items.map(t=>t.latencyMs),.5),latencyP95Ms:percentile(items.map(t=>t.latencyMs),.95)}}
  const groups=Object.fromEntries([...new Set(trials.map(t=>t.kind))].map(kind=>[kind,summarize(trials.filter(t=>t.kind===kind))]));
  const standalone=new Set(glyphs.map(g=>g.rootNodeId)),external=bundle.componentNodes.filter(n=>n.kind==='component');
  return {algorithm:'kanjivg-distance-v1',sourceCommit:bundle.sources.kanjivg.version,coverage:{canonicalSupported:bundle.records.filter(r=>standalone.has(r.id)).length,canonicalTotal:bundle.records.length,standaloneGlyphs:glyphs.length,externalComponentsWithGlyph:external.filter(n=>standalone.has(n.id)).length,externalComponentTotal:external.length,componentRecognitionTemplates:engine.coverage.components,fragmentTemplates:0},initializationMs:KanjiRecognitionSource.metrics.initializationMs,referenceFeatureBytes:engine.referenceBytes,groups,failures:trials.filter(t=>t.rank!==1),trials,realHandwriting:{status:'NOT RUN',samples:0,reason:'No independently licensed real handwriting corpus imported; automated pointer/template inputs are not human handwriting.'},qualityGate:'EXPERIMENTAL — source/synthetic tests cannot establish production handwriting accuracy.',sampleSelection:'All 84 source N5; ten highest dictionary stroke counts per N4–N1; common components and confusing pairs. Deterministic seed 7211; every input derives from source SVG. Component subset selected by reverse membership before ranking, not successful predictions.',limits:{pointsPerStroke:12,coarseCandidates:96,topK:10,maximumStrokes:64}};
 });
 report.browser=await browser.version();report.additionalShippedRecognitionTemplateBytes=(await fs.stat('data/recognition-templates.json')).size;report.device={platform:process.platform,headless:true,viewport:'1440x1000',note:'Development workstation; browser timing, not hardware-independent guarantees.'};report.errors=errors;report.runtimeHTTP=http;
 const folder=path.resolve('docs/evidence/phase4');await fs.mkdir(folder,{recursive:true});await fs.writeFile(path.join(folder,'recognition-benchmark.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({coverage:report.coverage,initializationMs:report.initializationMs,referenceFeatureBytes:report.referenceFeatureBytes,groups:report.groups,realHandwriting:report.realHandwriting,errors,http},null,2));
 await browser.close();if(errors.length||http.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
