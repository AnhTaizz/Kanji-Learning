'use strict';
// Exercise the actual owner-approved projection embedded in the production HTML.
// No synthetic publication/approval is injected in this suite.
const {chromium}=require('../.work/node_modules/playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url'),{menuAction}=require('./ui.cjs');
const EXPECTED={
 '休':'Người (亻) tựa vào cây (木) để nghỉ ngơi (休).',
 '聞':'Áp tai (耳) vào cửa (門) để nghe (聞).',
 '読':'Đọc (読) lời (言) rao bán (売) hàng.',
 '明':'Mặt trời (日) và mặt trăng (月) cùng tỏa sáng (明).',
 '問':'Miệng (口) cất tiếng hỏi (問) ngay trong cổng (門).',
 '本':'Chữ cây (木) có thêm một vạch ngang đánh dấu ngay phần gốc rễ (本) bên dưới.'};
const folder=path.resolve(process.env.KANJI_EVIDENCE||'.work/approved-pack-browser'),url=pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href,results=[],errors=[],http=[],screenshots=[];
async function check(name,run){await run();results.push({name,status:'PASS'});console.log('PASS '+name)}
(async()=>{
 await fs.mkdir(folder,{recursive:true});const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const attach=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())})};
 try{
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({offline:true,viewport:{width,height},hasTouch:width===390}),p=await context.newPage();attach(p);
   try{
    await p.goto(url);await p.locator('.tile').first().waitFor();const raw=await p.evaluate(()=>localStorage.getItem(STORE));
    for(const [ch,text] of Object.entries(EXPECTED))await check(`${width}: actual approved ${ch} is the untouched primary with target/source metadata`,async()=>{
     await p.evaluate(ch=>{KanjiWorkspace.openKanji(ch);KanjiWorkspace.tab('mnemonic')},ch);
     assert.equal(await p.locator('#detailScroll .learning-mnemonic > blockquote').innerText(),text);
     assert((await p.evaluate(ch=>KanjiLearningUI.compactMnemonicHtml(allKanji.find(n=>n.character===ch).id),ch)).includes(text),'Overview must use the same actual approved primary');
     const info=await p.evaluate(ch=>{const n=allKanji.find(n=>n.character===ch),c=KanjiLearningUI.mnemonicCatalog,view=c.project(n.id,record(ch)),data=JSON.parse(document.getElementById('mnemonicCatalogDataset').textContent);return {view,node:data.nodes[n.id],item:data.items[view.current.id],provenance:c.provenance(view.current.id),personal:record(ch),store:localStorage.getItem(STORE)}},ch);
     assert.equal(info.view.reason,'approved-default');assert.equal(info.node.preferredPrimaryId,info.item.id);assert.deepEqual(info.node.optionalHintIds,[]);
     assert.equal(info.item.textVi,text);assert.equal(info.item.revision,2);assert.equal(info.item.review.authority,'owner');assert.equal(info.item.shapeReview.status,'accepted');assert(info.item.anchorSpans.some(a=>a.referenceKind==='target'&&a.character===ch));
     assert(info.provenance.length&&info.provenance.every(s=>s.attribution&&s.license));assert.equal(info.store,raw);assert(!Object.prototype.hasOwnProperty.call(info.personal,'selectedMnemonicId'));
     assert(await p.locator('.detail-panel').isVisible());assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     const quote=p.locator('#detailScroll .learning-mnemonic > blockquote');await quote.scrollIntoViewIfNeeded();
     const box=await quote.boundingBox(),panel=await p.locator('#detailScroll').boundingBox();assert(box&&box.y>=panel.y-1&&box.y+box.height<=panel.y+panel.height+1,'Approved mnemonic must be visible in the captured detail viewport');
     const shot=`${width}-primary-${info.item.nodeId}.png`;await p.screenshot({path:path.join(folder,shot),fullPage:true});screenshots.push(shot);
    });
    await check(`${width}: reading six defaults creates no progress or FSRS state`,async()=>{assert.equal(await p.evaluate(()=>localStorage.getItem(STORE)),raw);assert.equal(await p.evaluate(()=>KanjiPracticeUI.initialized),false)});
   }finally{await context.close()}
  }
  await check('Explicit real-primary choices for all six survive reload without initializing FSRS',async()=>{
   const context=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),p=await context.newPage();attach(p);
   try{await p.goto(url);await p.locator('.tile').first().waitFor();const selected={};
    for(const ch of Object.keys(EXPECTED)){
     await p.evaluate(ch=>{KanjiWorkspace.openKanji(ch);KanjiWorkspace.tab('mnemonic')},ch);
     await p.locator('#detailScroll [data-mnemonic-pick][data-mnemonic-index="3"]').click();
     selected[ch]=await p.evaluate(ch=>record(ch).selectedMnemonicId,ch);
     assert.equal(await p.evaluate(ch=>KanjiLearningUI.mnemonicCatalog.project(allKanji.find(n=>n.character===ch).id,record(ch)).current.textVi,ch),EXPECTED[ch]);
    }
    await p.reload();await p.locator('.tile').first().waitFor();assert.equal(await p.evaluate(()=>KanjiPracticeUI.initialized),false);
    for(const ch of Object.keys(EXPECTED)){assert.equal(await p.evaluate(ch=>record(ch).selectedMnemonicId,ch),selected[ch]);assert.equal(await p.evaluate(ch=>KanjiLearningUI.mnemonicCatalog.project(allKanji.find(n=>n.character===ch).id,record(ch)).reason,ch),'selected-approved-id')}
   }finally{await context.close()}
  });
  await check('Actual six-primary pack preserves selected legacy ID/index and personal mnemonic on import/export with nonempty FSRS/archive',async()=>{
   const context=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),p=await context.newPage();attach(p);
   try{
    await p.goto(url);await p.locator('.tile').first().waitFor();
    const fixture=await p.evaluate(()=>{
     KanjiWorkspace.go('practice');const u=KanjiPracticeUI,s=u.store,c=u.engine.list({types:['kanji-meaning']}).find(c=>c.kanjiIds.includes('kanji-4F11'));
     s.start({cardIds:new Set([c.id])},true);s.draft({revealed:true});s.rate(3,s.token());const archive=KanjiHistoryArchive.prepare(s.state());s.replace(KanjiHistoryArchive.compact(s.state(),archive,{confirmed:true}));
     const legacy=JSON.parse(document.getElementById('mnemonicVariantsDataset').textContent),records={};
     for(const ch of ['休','聞','読','明','問','本']){const n=allKanji.find(n=>n.character===ch),old=legacy.records[n.id].variants;records[ch]={status:'learning',selectedMnemonicId:old[2].id,selectedMnemonicIndex:0,personalMnemonicVi:'',mnemonicHistoryVi:['saved old personal'],note:'keep '+ch,unknown:{x:ch}}}
     const n=allKanji.find(n=>n.character==='本');records['本']={...records['本'],selectedMnemonicIndex:1};delete records['本'].selectedMnemonicId;
     records['明'].personalMnemonicVi='Mẹo cá nhân ưu tiên';
     return {archive,state:s.state(),records,legacy,graded:{key:c.key,contentVersion:c.contentVersion,signature:c.signature}};
    });
    const input={version:1,futureMetadata:{packTest:true},progress:fixture.records,practice:fixture.state};
    await p.locator('#importFile').setInputFiles({name:'actual-pack-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(input))});await p.waitForFunction(()=>document.getElementById('toast').textContent.startsWith('Đã nhập'));
    const raw=await p.evaluate(()=>localStorage.getItem(STORE));
    for(const ch of Object.keys(EXPECTED)){
     await p.evaluate(ch=>{KanjiWorkspace.openKanji(ch);KanjiWorkspace.tab('mnemonic')},ch);
     const actual=await p.evaluate(ch=>{const n=allKanji.find(n=>n.character===ch),c=KanjiLearningUI.mnemonicCatalog;return {project:c.project(n.id,record(ch)),resolved:c.resolve(n.id,record(ch)),record:record(ch)}},ch);
     const node=Object.keys(fixture.legacy.records).find(id=>fixture.legacy.records[id].character===ch),expected=fixture.legacy.records[node].variants[ch==='本'?1:2];
     assert.equal(actual.project.current.textVi,expected.textVi);assert.equal(actual.project.current.id,expected.id);assert.deepEqual(actual.record,fixture.records[ch]);
     if(ch==='明'){assert.equal(actual.resolved.reason,'personal');assert.equal(actual.resolved.current.textVi,fixture.records[ch].personalMnemonicVi);assert((await p.evaluate(()=>KanjiLearningUI.compactMnemonicHtml('kanji-660E'))).includes('Mẹo cá nhân ưu tiên'))}
    }
    assert.equal(await p.evaluate(()=>localStorage.getItem(STORE)),raw);
    const download=p.waitForEvent('download');await menuAction(p,'#exportBtn');const exported=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
    assert.deepEqual(exported.progress,input.progress);assert.deepEqual(exported.futureMetadata,input.futureMetadata);
    assert.deepEqual(await p.evaluate(v=>KanjiPracticeStore.validate(v),exported.practice),fixture.state);
    await p.locator('#importFile').setInputFiles({name:'roundtrip.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});await p.waitForFunction(()=>document.getElementById('toast').textContent.startsWith('Đã nhập'));
    const after=await p.evaluate(archive=>{KanjiWorkspace.go('practice');const u=KanjiPracticeUI,c=u.engine.list({types:['kanji-meaning']}).find(c=>c.kanjiIds.includes('kanji-4F11'));return {state:u.store.state(),restored:KanjiHistoryArchive.restore(u.store.state(),archive),graded:{key:c.key,contentVersion:c.contentVersion,signature:c.signature}}},fixture.archive);
    assert.deepEqual(after.state,fixture.state);assert.deepEqual(after.restored,fixture.archive.payload);assert.deepEqual(after.graded,fixture.graded);
    await p.reload();await p.locator('.tile').first().waitFor();for(const ch of Object.keys(EXPECTED))assert.deepEqual(await p.evaluate(ch=>record(ch),ch),fixture.records[ch]);
   }finally{await context.close()}
  });
  assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  await fs.writeFile(path.join(folder,'results.json'),JSON.stringify({results,screenshots,errors,http,summary:{pass:results.length,fail:0},qualification:'Actual owner-approved HTML/projection; no injected publication or synthetic approvals. Progress/FSRS records are isolated test fixtures only.'},null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
