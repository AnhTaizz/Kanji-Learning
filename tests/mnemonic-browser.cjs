'use strict';
const {chromium}=require('../.work/node_modules/playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),cp=require('node:child_process'),{pathToFileURL}=require('node:url'),{menuAction}=require('./ui.cjs');
const folder=path.resolve(process.env.KANJI_EVIDENCE||'.work/mnemonic-browser'),file=path.resolve('Kanji_N5-N1_Workspace.html'),results=[];
(async()=>{
 await fs.mkdir(folder,{recursive:true});const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),errors=[],http=[];
 const attach=page=>{page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())})};
 const context=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),page=await context.newPage();attach(page);
 const html=await fs.readFile(file,'utf8'),legacy=JSON.parse(html.match(/<script type="application\/json" id="mnemonicVariantsDataset">(.*?)<\/script>/s)[1]),nid='kanji-4F11',old=legacy.records[nid].variants;
 const seed={version:1,futureMetadata:{fixture:'10.5B synthetic only'},progress:{'休':{status:'learning',selectedMnemonicId:old[2].id,selectedMnemonicIndex:0,personalMnemonicVi:'Mẹo cá nhân cần giữ',mnemonicHistoryVi:['bản trước'],note:'ghi chú cần giữ',unknown:{v:42}},'本':{status:'new',selectedMnemonicIndex:1,unknown:'index only'},'𠮟':{status:'learning',selectedMnemonicId:'unknown-future',selectedMnemonicIndex:999,note:'unknown choice preserved'},'龘':{custom:'unknown record'}},personalConfusions:[{expected:'未',actual:'末',count:2,kind:'learner-reported',future:true}]};
 await page.addInitScript(value=>{if(!localStorage.getItem('kanji-n5n1-workspace-v1'))localStorage.setItem('kanji-n5n1-workspace-v1',JSON.stringify(value))},seed);
 async function check(name,run){await run();results.push({name,status:'PASS'});console.log('PASS '+name)}
 try{
 await page.goto(pathToFileURL(file).href);await page.locator('.tile').first().waitFor();
 await check('Cold display has personal precedence, frozen ID/index lookup and no implicit storage write',async()=>{
  assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),JSON.stringify(seed));
  assert.equal(await page.evaluate(()=>KanjiLearningUI.mnemonicCatalog.resolve('kanji-4F11',record('休')).current.textVi),seed.progress['休'].personalMnemonicVi);
  await page.evaluate(()=>{KanjiWorkspace.openKanji('休');KanjiWorkspace.tab('mnemonic')});assert.equal(await page.locator('#detailScroll .learning-mnemonic > blockquote').innerText(),old[2].textVi);
  assert.equal(await page.evaluate(()=>KanjiLearningUI.mnemonicCatalog.project('kanji-672C',record('本')).current.id),legacy.records['kanji-672C'].variants[1].id);
  assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),JSON.stringify(seed));
 });
 let practiceBefore,archiveBefore,gradedBefore;
 await check('Fixture creates real FSRS schedule, archived history and a graded-content identity before mnemonic actions',async()=>{
  const proof=await page.evaluate(()=>{
   KanjiWorkspace.go('practice');const u=KanjiPracticeUI,s=u.store,card=u.engine.list({types:['kanji-meaning']}).find(c=>c.kanjiIds.includes('kanji-4F11'));
   s.start({cardIds:new Set([card.id])},true);s.draft({revealed:true});s.rate(3,s.token());
   const archive=KanjiHistoryArchive.prepare(s.state());s.replace(KanjiHistoryArchive.compact(s.state(),archive,{confirmed:true}));window.__mnemonicArchiveFixture=archive;
   return {state:s.state(),archive,graded:u.engine.list({types:['kanji-meaning']}).map(c=>({id:c.id,key:c.key,contentVersion:c.contentVersion,answers:c.answers}))};
  });practiceBefore=proof.state;archiveBefore=proof.archive;gradedBefore=proof.graded;
  assert.equal(practiceBefore.checkpoint.reviewCount,1);assert(Object.keys(practiceBefore.cards).length>0);
 });
 await check('User legacy cycling keeps frozen index, personal history, unknown metadata and FSRS/archive unchanged',async()=>{
  await page.evaluate(()=>{KanjiWorkspace.openKanji('休');KanjiWorkspace.tab('mnemonic')});await page.locator('#detailScroll [data-mnemonic-pick][data-mnemonic-index="1"]').click();
  const actual=await page.evaluate(()=>({record:record('休'),state:KanjiPracticeUI.store.state(),archive:__mnemonicArchiveFixture,graded:KanjiPracticeUI.engine.list({types:['kanji-meaning']}).map(c=>({id:c.id,key:c.key,contentVersion:c.contentVersion,answers:c.answers}))}));
  assert.equal(actual.record.selectedMnemonicId,old[1].id);assert.equal(actual.record.selectedMnemonicIndex,1);
  for(const k of ['personalMnemonicVi','mnemonicHistoryVi','note','unknown'])assert.deepEqual(actual.record[k],seed.progress['休'][k]);
  assert.deepEqual(actual.state,practiceBefore);assert.deepEqual(actual.archive,archiveBefore);assert.deepEqual(actual.graded,gradedBefore);
 });
 await check('Source component lesson opens its contextual Graph occurrence, preserves Back and has no horizontal overflow',async()=>{
  const details=page.locator('#detailScroll .mnemonic-component-lessons');await details.locator('summary').click();const button=details.locator('[data-mnemonic-component]').first(),oid=await button.getAttribute('data-mnemonic-component');await button.click();
  assert.equal(await page.evaluate(()=>KanjiWorkspace.mode),'graph');assert.equal(await page.evaluate(()=>KanjiGraphUI.center),oid);await page.click('#workspaceReturn');
  assert.equal(await page.evaluate(()=>KanjiWorkspace.mode),'library');assert.equal(await page.locator('.detail-title h2').innerText(),'休');
  await page.evaluate(()=>KanjiWorkspace.tab('mnemonic'));
  let lesson=page.locator('#detailScroll .mnemonic-component-lessons');if(!(await lesson.evaluate(el=>el.open)))await lesson.locator('summary').click();
  await lesson.scrollIntoViewIfNeeded();assert(await lesson.locator('[data-mnemonic-component]').first().isVisible());await page.screenshot({path:path.join(folder,'desktop-components.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  // A responsive Library return may show its list. Exercise the real tile/tab path before inspecting the lesson.
  if(!(await page.locator('.detail-panel').isVisible()))await page.locator('.tile[data-char="休"]').click();
  await page.locator('[data-detail-tab="mnemonic"]').click();lesson=page.locator('#detailScroll .mnemonic-component-lessons');if(!(await lesson.evaluate(el=>el.open)))await lesson.locator('summary').click();
  await lesson.locator('[data-mnemonic-component]').first().scrollIntoViewIfNeeded();assert(await lesson.locator('[data-mnemonic-component]').first().isVisible());
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(folder,'mobile-components.png'),fullPage:true});
  await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 });
 let exported;
 await check('Export/import round-trip preserves personal selections, supplementary/unknown records, FSRS checkpoint and archive identities',async()=>{
  const download=page.waitForEvent('download');await menuAction(page,'#exportBtn');exported=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
  await page.locator('#importFile').setInputFiles({name:'synthetic-roundtrip.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
  await page.waitForFunction(()=>document.getElementById('toast').textContent.startsWith('Đã nhập'));
  const after=await page.evaluate(()=>({envelope:JSON.parse(localStorage.getItem(STORE)),state:KanjiPracticeUI.store.state()}));assert.deepEqual(after.envelope.progress,exported.progress);assert.deepEqual(after.envelope.futureMetadata,seed.futureMetadata);assert.deepEqual(after.envelope.personalConfusions,seed.personalConfusions);assert.deepEqual(after.state,practiceBefore);
  const before=await page.evaluate(()=>localStorage.getItem(STORE));await page.locator('#importFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,progress:{'休':{selectedMnemonicId:[]}}}))});await page.waitForFunction(()=>document.getElementById('toast').textContent.startsWith('Không nhập'));assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),before);
 });
 await check('Production HTML contains only the 630 owner-approved primaries (83 N5 + 166 N4 + 381 N3) and no unapproved candidates',async()=>{
  const projection=await page.evaluate(()=>JSON.parse(document.getElementById('mnemonicCatalogDataset').textContent));
  const firstSix=new Set(['休','聞','読','明','問','本']);
  const batchOne=new Set(['日','木','人','月','山','火','川','水','中','見','男','名','国','天','分','東','時','間','校','話']);
  const b24=require('../docs/evidence/phase10.5d1/n5-batches24-approved/approval-record.json').approved.map(r=>r.character);
  const n4b15=require('../docs/evidence/phase10.5d2/n4-batches15-approved/approval-record.json').approved.map(r=>r.character);
  const n3b18=require('../docs/evidence/phase10.5d3/n3-batches18-approved/approval-record.json').approved.map(r=>r.character);
  const expected=new Set([...firstSix,...batchOne,...b24,...n4b15,...n3b18]);assert.equal(Object.keys(projection.items).length,630);
  for(const nid of ['kanji-98F2','kanji-98EF','kanji-9CE5','kanji-7121','kanji-8868','kanji-98DB','kanji-99AC','kanji-5E2B','kanji-821E','kanji-50C5'])assert(!(nid in projection.nodes));
  const seen=new Set();
  for(const item of Object.values(projection.items)){const ch=await page.evaluate(id=>KanjiLearning.graph.findNode(id).character,item.nodeId);assert(expected.has(ch));seen.add(ch);assert.equal(item.review.status,'approved');assert.equal(item.review.authority,'owner');assert.equal(item.shapeReview.status,'accepted')}
  assert.equal(seen.size,630);
  assert.equal(await page.evaluate(()=>KanjiLearningUI.mnemonicCatalog.project('kanji-20B9F',record('𠮟')).current.id),null);
  assert((await page.evaluate(()=>KanjiLearningUI.mnemonicCatalog.project('kanji-20B9F',record('𠮟')).current.textVi)).includes('vẫn được giữ'));
 });
 await check('Isolated synthetic owner-approved pack displays a new default and explicit choices without remapping legacy index',async()=>{
  const pack=JSON.parse(await fs.readFile('data/mnemonic-engine-curated.json','utf8')),catalog=JSON.parse(await fs.readFile('data/mnemonic-catalog.json','utf8')),item=pack.items.find(i=>i.nodeId===nid);item.review={...item.review,status:'approved',authority:'owner',decisionRef:'SYNTHETIC TEST ONLY'};
  item.shapeReview={...item.shapeReview,status:'accepted',authority:'owner',decisionRef:'SYNTHETIC SHAPE TEST ONLY'};
  const published={schemaVersion:1,catalogVersion:'test-only',nodes:{[nid]:{nodeId:nid,preferredPrimaryId:item.id,optionalHintIds:[],legacyOrder:old.map(v=>v.id)}},items:{[item.id]:item},sources:Object.fromEntries(item.sourceRefs.map(r=>[r.sourceId,catalog.sources[r.sourceId]]))};
  const synthetic=html.replace(/(<script type="application\/json" id="mnemonicCatalogDataset">).*?(<\/script>)/s,(_,a,z)=>a+JSON.stringify(published).replace(/</g,'\\u003c')+z),target=path.join(folder,'synthetic-approved.html');await fs.writeFile(target,synthetic);
  const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),p=await ctx.newPage();attach(p);
  try{await p.goto(pathToFileURL(target).href);await p.locator('.tile').first().waitFor();await p.evaluate(()=>{KanjiWorkspace.openKanji('休');KanjiWorkspace.tab('mnemonic')});assert.equal(await p.locator('#detailScroll .learning-mnemonic > blockquote').innerText(),item.textVi);
   await p.locator('#detailScroll [data-mnemonic-pick][data-mnemonic-index="1"]').click();assert.equal(await p.evaluate(()=>record('休').selectedMnemonicIndex),1);
   await p.locator('#detailScroll [data-mnemonic-pick][data-mnemonic-index="3"]').click();assert.equal(await p.evaluate(()=>record('休').selectedMnemonicId),item.id);assert.equal(await p.evaluate(()=>record('休').selectedMnemonicIndex),1);
   await p.reload();await p.locator('.tile').first().waitFor();assert.equal(await p.evaluate(()=>KanjiLearningUI.mnemonicCatalog.project('kanji-4F11',record('休')).current.id),item.id);
  }finally{await ctx.close()}
 });
 await check('A to B publication lifecycle keeps selected archived X, import/export, FSRS schedule/history and archive identity',async()=>{
  const f=JSON.parse(cp.execFileSync('python',['tests/mnemonic-publication-fixture.py'],{encoding:'utf8',maxBuffer:8*1024*1024,env:{...process.env,PYTHONIOENCODING:'utf-8'}})),target=path.join(folder,'synthetic-lifecycle.html');
  const writeVersion=async published=>fs.writeFile(target,html.replace(/(<script type="application\/json" id="mnemonicCatalogDataset">).*?(<\/script>)/s,(_,a,z)=>a+JSON.stringify(published).replace(/</g,'\\u003c')+z));
  const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),p=await ctx.newPage();attach(p);
  try{
   await writeVersion(f.a);await p.goto(pathToFileURL(target).href);await p.locator('.tile').first().waitFor();
   await p.evaluate(()=>{KanjiWorkspace.openKanji('休');KanjiWorkspace.tab('mnemonic')});await p.locator('#detailScroll [data-mnemonic-pick][data-mnemonic-index="3"]').click();
   const before=await p.evaluate(()=>{
    progress['休']={...record('休'),note:'lifecycle note',mnemonicHistoryVi:['keep history'],unknown:{lifecycle:true}};saveProgress();
    KanjiWorkspace.go('practice');const u=KanjiPracticeUI,s=u.store,c=u.engine.list({types:['kanji-meaning']}).find(c=>c.kanjiIds.includes('kanji-4F11'));
    s.start({cardIds:new Set([c.id])},true);s.draft({revealed:true});s.rate(3,s.token());
    const archive=KanjiHistoryArchive.prepare(s.state());s.replace(KanjiHistoryArchive.compact(s.state(),archive,{confirmed:true}));
    return {raw:localStorage.getItem(STORE),state:s.state(),archive,selection:record('休'),card:{key:c.key,contentVersion:c.contentVersion,signature:c.signature}};
   });assert.equal(before.selection.selectedMnemonicId,f.x.id);
   const download=p.waitForEvent('download');await menuAction(p,'#exportBtn');const backup=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
   await writeVersion(f.b);await p.reload();await p.locator('.tile').first().waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem(STORE)),before.raw);
   await p.evaluate(()=>{KanjiWorkspace.openKanji('休');KanjiWorkspace.tab('mnemonic')});assert.equal(await p.locator('#detailScroll .learning-mnemonic > blockquote').innerText(),f.x.textVi);
   assert((await p.locator('#detailScroll .mnemonic-variant-bar').innerText()).includes('Bản đã chọn trước đây'));
   assert.equal(await p.evaluate(()=>KanjiLearningUI.mnemonicCatalog.project('kanji-4F11',{}).current.id),f.y.id);
   assert.equal(await p.evaluate(()=>KanjiLearningUI.mnemonicCatalog.project('kanji-4F11',record('休')).reason),'selected-published-archive');
   await p.locator('#importFile').setInputFiles({name:'lifecycle-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});await p.waitForFunction(()=>document.getElementById('toast').textContent.startsWith('Đã nhập'));
   const after=await p.evaluate(archive=>{
    KanjiWorkspace.go('practice');const u=KanjiPracticeUI,c=u.engine.list({types:['kanji-meaning']}).find(c=>c.kanjiIds.includes('kanji-4F11')),state=u.store.state();
    return {state,selection:record('休'),envelope:JSON.parse(localStorage.getItem(STORE)),restored:KanjiHistoryArchive.restore(state,archive),card:{key:c.key,contentVersion:c.contentVersion,signature:c.signature}};
   },before.archive);
   assert.deepEqual(after.selection,before.selection);assert.deepEqual(after.state,before.state);assert.deepEqual(after.card,before.card);assert.deepEqual(after.envelope.progress,backup.progress);
   // Stored practice is losslessly tuple-packed; export is intentionally decoded.
   // Compare through the production validator, keeping every schedule/history field.
   assert.deepEqual(await p.evaluate(v=>KanjiPracticeStore.validate(v),after.envelope.practice),await p.evaluate(v=>KanjiPracticeStore.validate(v),backup.practice));assert.deepEqual(after.restored,before.archive.payload);
   const exported=p.waitForEvent('download');await menuAction(p,'#exportBtn');const bExport=JSON.parse(await fs.readFile(await (await exported).path(),'utf8'));assert.equal(bExport.progress['休'].selectedMnemonicId,f.x.id);assert.deepEqual(bExport.practice,backup.practice);
  }finally{await ctx.close()}
 });
 assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
 await fs.writeFile(path.join(folder,'results.json'),JSON.stringify({results,errors,http,summary:{pass:results.length,fail:0},qualification:'Real product opened offline in isolated contexts; approved new default uses a clearly synthetic HTML fixture, never production.'},null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
