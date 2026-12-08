'use strict';
const {navigate:navTo}=require('./ui.cjs');
const {chromium}=require('../.work/node_modules/playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

const dir=process.env.KANJI_EVIDENCE||'docs/evidence/phase10.6a';
const url=pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href;
const results=[];

async function run(){
 await fs.mkdir(dir,{recursive:true});
 const browser=await chromium.launch({
  headless:true,
  executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'
 });

 async function newIsolatedPage(initFn,initArg){
  const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:900}});
  const errors=[],http=[];
  if(initFn)await ctx.addInitScript(initFn,initArg);
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
  await page.goto(url);
  await page.locator('.tile').first().waitFor();
  return {ctx,page,errors,http};
 }

 async function check(name,fn){
  try{
   await fn();
   results.push({name,status:'PASS'});
   console.log('PASS '+name);
  }catch(e){
   results.push({name,status:'FAIL',error:e.message});
   console.error('FAIL '+name+': '+e.message);
  }
 }

 async function exportAndRead(page){
  await navTo(page,'practice');
  await page.click('[data-learn-view="storage"]');
  await page.locator('#learnerExport').waitFor();
  const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#learnerExport')]);
  return await fs.readFile(await dl.path(),'utf8');
 }

 async function verifyBackupText(page,raw){
  await page.evaluate(()=>{$('practiceNotice').textContent=''});
  await page.setInputFiles('#learnerVerifyBackup',{
   name:'backup.json',
   mimeType:'application/json',
   buffer:Buffer.from(raw)
  });
  await page.waitForFunction(()=>$('learnerBody').textContent.includes('Đã đọc lại file')||$('practiceNotice').textContent.length>0);
  return await page.evaluate(()=>({
   body:$('learnerBody').textContent,
   notice:$('practiceNotice').textContent
  }));
 }

 // ===== F-11: Backup Verification Consistency & saveProgress / recordPersonalConfusion =====
 await check('F-11.1 Cold-start export and untouched verify passes',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   const raw=await exportAndRead(page);
   const res=await verifyBackupText(page,raw);
   assert(res.body.includes('Đã đọc lại file và đối chiếu toàn bộ nội dung hiện tại'),res.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.2 Status edit -> export -> verify passes',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.locator('.status-btn[data-status="learning"]').click();
   const raw=await exportAndRead(page);
   const res=await verifyBackupText(page,raw);
   assert(res.body.includes('Đã đọc lại file'),res.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.3 Note edit -> export -> verify passes',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.click('[data-detail-tab="notes"]');
   await page.fill('#personalNote','Synthetic note for verify');
   const raw=await exportAndRead(page);
   const res=await verifyBackupText(page,raw);
   assert(res.body.includes('Đã đọc lại file'),res.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.4 Personal mnemonic edit -> export -> verify passes',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.evaluate(()=>setPersonalMnemonic('一','Mẹo thử nghiệm F11'));
   const raw=await exportAndRead(page);
   const res=await verifyBackupText(page,raw);
   assert(res.body.includes('Đã đọc lại file'),res.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.5 Personal confusion edit -> export -> verify passes',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.evaluate(()=>recordPersonalConfusion('未','末'));
   const raw=await exportAndRead(page);
   const res=await verifyBackupText(page,raw);
   assert(res.body.includes('Đã đọc lại file'),res.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.6 SRS practice review -> export -> verify passes',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await navTo(page,'practice');
   await page.click('#learnerStart');
   await page.click('#practiceReveal');
   await page.click('[data-srs-grade="3"]');
   await page.click('#practiceHome');
   const raw=await exportAndRead(page);
   const res=await verifyBackupText(page,raw);
   assert(res.body.includes('Đã đọc lại file'),res.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.7 Post-reload export -> verify passes and preserves unknown fields',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.evaluate(()=>{
    progress['木']={status:'learning',note:'Before reload',customTag:77};
    recordPersonalConfusion('未','末');
    saveProgress();
   });
   await page.reload();
   await page.locator('.tile').first().waitFor();
   const raw=await exportAndRead(page);
   const res=await verifyBackupText(page,raw);
   assert(res.body.includes('Đã đọc lại file'),res.notice);
   assert.equal(await page.evaluate(()=>progress['木'].customTag),77);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.8 Post-verification state change invalidates proof UI and rejects stale backup',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.evaluate(()=>setStatus('一','learning'));
   const raw=await exportAndRead(page);
   const firstVerify=await verifyBackupText(page,raw);
   assert(firstVerify.body.includes('Đã đọc lại file'),firstVerify.notice);
   // Mutate state while Storage tab is visible -> proof UI must invalidate (F-15 sync)
   await page.evaluate(()=>setStatus('一','mastered'));
   const bodyAfter=await page.locator('#learnerBody').innerText();
   assert(bodyAfter.includes('Chưa đối chiếu'),'Expected backup proof badge to invalidate after saveProgress');
   // Re-verifying stale backup must reject
   const secondVerify=await verifyBackupText(page,raw);
   assert(!secondVerify.body.includes('Đã đọc lại file'));
   assert(secondVerify.notice.includes('chưa khớp')||secondVerify.notice.includes('Chưa khớp')||secondVerify.notice.includes('Backup'),secondVerify.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.9 Tampered backup rejected and quota failure leaves savedEnvelope/localStorage unchanged',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.evaluate(()=>{setStatus('一','learning');recordPersonalConfusion('未','末')});
   const raw=await exportAndRead(page);
   const parsed=JSON.parse(raw);
   const tamperedVariants=[
    {...parsed,version:99},
    {...parsed,progress:{...parsed.progress,'一':{...parsed.progress['一'],status:'mastered'}}},
    {...parsed,progress:{...parsed.progress,'一':{...parsed.progress['一'],note:'tampered'}}},
    {...parsed,progress:{...parsed.progress,'一':{...parsed.progress['一'],personalMnemonicVi:'tampered'}}},
    {...parsed,personalConfusions:[{expected:'大',actual:'太',count:1}]},
    {...parsed,extraMeta:'tamper'}
   ];
   for(const bad of tamperedVariants){
    const res=await verifyBackupText(page,JSON.stringify(bad));
    assert(!res.body.includes('Đã đọc lại file'),'Tampered variant must be rejected');
   }
   // Quota failure atomicity on recordPersonalConfusion + saveProgress
   const snap=await page.evaluate(()=>{
    const beforeLS=localStorage.getItem(STORE);
    const beforeEnv=JSON.stringify(savedEnvelope);
    const beforeLast=lastStoredProgress;
    const origSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(){throw new DOMException('Quota exceeded','QuotaExceededError')};
    try{recordPersonalConfusion('大','太')}finally{Storage.prototype.setItem=origSet}
    return {
     beforeLS,
     afterLS:localStorage.getItem(STORE),
     beforeEnv,
     afterEnv:JSON.stringify(savedEnvelope),
     beforeLast,
     afterLast:lastStoredProgress
    };
   });
   assert.equal(snap.afterLS,snap.beforeLS);
   assert.equal(snap.afterEnv,snap.beforeEnv);
   assert.equal(snap.afterLast,snap.beforeLast);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 // ===== F-12: Invalid Storage & Recovery Isolation =====
 const invalidPayloads=[
  ['F-12.1 Valid JSON invalid personalConfusions string',JSON.stringify({version:1,progress:{'木':{status:'mastered'}},personalConfusions:'NOT_AN_ARRAY'})],
  ['F-12.3 Valid JSON invalid personalConfusions item',JSON.stringify({version:1,progress:{},personalConfusions:[{expected:'未',actual:'未',count:1}]})],
  ['F-12.4 Valid JSON invalid practice version',JSON.stringify({version:1,progress:{},practice:{version:99}})],
  ['F-12.5a Valid JSON invalid progress status',JSON.stringify({version:1,progress:{'木':{status:'bogus'}}})],
  ['F-12.5b Valid JSON invalid progress field type',JSON.stringify({version:1,progress:{'木':{personalMnemonicVi:42}}})],
  ['F-12.6 Valid JSON unsupported version 99',JSON.stringify({version:99,progress:{}})],
  ['F-12.7 Syntactically broken JSON','{broken']
 ];

 for(const [label,payload] of invalidPayloads){
  await check(label+' is isolated without polluting savedEnvelope or crashing',async()=>{
   const {ctx,page,errors,http}=await newIsolatedPage(({k,v})=>{
    if(localStorage.getItem(k)===null)localStorage.setItem(k,v);
   },{k:'kanji-n5n1-workspace-v1',v:payload});
   try{
    const state=await page.evaluate(()=>({
     blocked:persistenceBlocked,
     env:savedEnvelope,
     progKeys:Object.keys(progress),
     ls:localStorage.getItem(STORE)
    }));
    assert.equal(state.blocked,true);
    assert.deepEqual(state.env,{});
    assert.deepEqual(state.progKeys,[]);
    assert.equal(state.ls,payload);
    assert(await page.locator('#storageWarning').isVisible());
    // Must open Detail (related, mnemonic, bridge), Compare, Graph, Practice without errors
    await page.click('[data-detail-tab="related"]');
    await page.click('[data-detail-tab="mnemonic"]');
    await page.click('[data-detail-tab="bridge"]');
    await page.evaluate(()=>KanjiLearningUI.open(['未','末']));
    await page.locator('.comparison-column').first().waitFor();
    await page.click('#comparisonClose');
    await navTo(page,'graph');
    await navTo(page,'practice');
    await page.locator('#learnerBody').waitFor();
    for(const view of ['today','path','map','weakness','analytics','storage']){
     await page.click(`[data-learn-view="${view}"]`);
     await page.locator('#learnerBody').waitFor();
    }
    assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),payload);
    assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
   }finally{await ctx.close()}
  });
 }

 await check('F-12.2 & F-12.8 & F-12.9 Recovery export stays clean, mutations do not overwrite corrupted storage, invalid import rejected',async()=>{
  const payload=JSON.stringify({version:1,progress:{'木':{status:'mastered'}},personalConfusions:'NOT_AN_ARRAY',practice:{version:99}});
  const {ctx,page,errors,http}=await newIsolatedPage(({k,v})=>{
   if(localStorage.getItem(k)===null)localStorage.setItem(k,v);
  },{k:'kanji-n5n1-workspace-v1',v:payload});
  try{
   // Mutations while blocked must NOT overwrite localStorage or pollute savedEnvelope
   await page.evaluate(()=>{
    setStatus('一','learning');
    setPersonalMnemonic('一','blocked note');
    recordPersonalConfusion('未','末');
   });
   assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),payload);
   assert.equal(await page.evaluate(()=>savedEnvelope.personalConfusions),undefined);
   assert.equal(await page.evaluate(()=>savedEnvelope.practice),undefined);

   // Recovery export must have clean top-level structure + exact originalStoredValue
   await navTo(page,'practice');
   await page.click('[data-learn-view="storage"]');
   const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#learnerExport')]);
   const exported=JSON.parse(await fs.readFile(await dl.path(),'utf8'));
   assert.equal(exported.originalStoredValue,payload);
   assert.equal(exported.personalConfusions,undefined);
   assert.equal(exported.practice,undefined);

   // Importing invalid recovery file must reject atomically
   await page.setInputFiles('#importFile',{
    name:'bad-recovery.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:1,progress:{'一':{status:'invalid'}}}))
   });
   await page.waitForFunction(()=>$('toast').textContent.startsWith('Không nhập được:'));
   assert.equal(await page.evaluate(()=>persistenceBlocked),true);
   assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),payload);
   assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.includes(':recovery:'))),false);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-12.11 Failed storage write during recovery import is atomic (preserves original bytes)',async()=>{
  const payload=JSON.stringify({version:1,progress:{},personalConfusions:'NOT_AN_ARRAY'});
  const validRecovery=JSON.stringify({version:1,progress:{'木':{status:'mastered',note:'Recovered note'}}});
  const {ctx,page,errors,http}=await newIsolatedPage(({k,v})=>{
   if(localStorage.getItem(k)===null)localStorage.setItem(k,v);
  },{k:'kanji-n5n1-workspace-v1',v:payload});
  try{
   // Case A: fail writing :recovery: key
   await page.evaluate(()=>{
    window._origSetItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
     if(String(k).includes(':recovery:'))throw new DOMException('Quota on recovery','QuotaExceededError');
     return window._origSetItem.call(this,k,v);
    };
   });
   await page.setInputFiles('#importFile',{name:'rec.json',mimeType:'application/json',buffer:Buffer.from(validRecovery)});
   await page.waitForFunction(()=>$('toast').textContent.startsWith('Không nhập được:'));
   assert.equal(await page.evaluate(()=>persistenceBlocked),true);
   assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),payload);

   // Case B: fail writing STORE key
   await page.evaluate(()=>{
    Storage.prototype.setItem=function(k,v){
     if(k===STORE)throw new DOMException('Quota on store','QuotaExceededError');
     return window._origSetItem.call(this,k,v);
    };
   });
   await page.setInputFiles('#importFile',{name:'rec2.json',mimeType:'application/json',buffer:Buffer.from(validRecovery)});
   await page.waitForFunction(()=>$('toast').textContent.startsWith('Không nhập được:'));
   assert.equal(await page.evaluate(()=>persistenceBlocked),true);
   assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),payload);
   await page.evaluate(()=>{Storage.prototype.setItem=window._origSetItem});
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-12.12 & F-15 Valid recovery import clears block, archives original, refreshes Compare (including resume), and verifies backup',async()=>{
  const payload=JSON.stringify({version:1,progress:{},personalConfusions:'NOT_AN_ARRAY'});
  const {ctx,page,errors,http}=await newIsolatedPage(({k,v})=>{
   if(localStorage.getItem(k)===null)localStorage.setItem(k,v);
  },{k:'kanji-n5n1-workspace-v1',v:payload});
  try{
   // Open Compare dialog first while blocked, inspect empty confusions, leave Compare open
   await page.evaluate(()=>KanjiLearningUI.open(['未','末'],{tab:'compare'}));
   assert((await page.locator('#personalConfusionList').textContent()).includes('Chưa có cặp'));
   const validRecovery={
    version:1,
    progress:{'未':{status:'learning',note:'Recovered note',personalMnemonicVi:'Mẹo phục hồi'}},
    personalConfusions:[{expected:'未',actual:'末',count:4,kind:'learner-reported'}],
    unknownMeta:{preserved:true}
   };
   await page.setInputFiles('#importFile',{name:'valid-recovery.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(validRecovery))});
   await page.waitForFunction(()=>$('toast').textContent.startsWith('Đã nhập'));
   assert.equal(await page.evaluate(()=>persistenceBlocked),false);
   assert(!(await page.locator('#storageWarning').isVisible()));
   assert(await page.evaluate(raw=>Object.keys(localStorage).some(k=>k.startsWith(STORE+':recovery:')&&localStorage.getItem(k)===raw),payload));
   // Directly related F-15: Compare immediately displays recovered pair without manual close/reopen
   assert((await page.locator('#personalConfusionList').textContent()).includes('4 lượt'));
   // Check resume() after mutation re-renders fresh state too
   await page.click('#comparisonClose');
   await page.evaluate(()=>recordPersonalConfusion('未','末'));
   await page.evaluate(()=>KanjiLearningUI.resume());
   assert((await page.locator('#personalConfusionList').textContent()).includes('5 lượt'));
   await page.click('#comparisonClose');
   // Subsequent export + verify must PASS
   const raw=await exportAndRead(page);
   const ver=await verifyBackupText(page,raw);
   assert(ver.body.includes('Đã đọc lại file'),ver.notice);
   assert.equal(await page.evaluate(()=>savedEnvelope.unknownMeta.preserved),true);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 // ===== F-08 / F-09 / F-15 Live Browser Smoke =====
 await check('F-12.13 Live browser planned session + Again refreshDue + Undo deduplication + clean UI completion',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage(()=>{
   window.fixtureNow=Date.UTC(2026,11,8,9,0,0);
   Date.now=()=>window.fixtureNow;
  });
  try{
   await navTo(page,'practice');
   // Pick a high-index card outside default first N5 plan to seed as due
   const outsideId=await page.evaluate(()=>{
    const cards=KanjiPracticeUI.engine.list({types:['kanji-meaning'],levels:['N5']});
    return cards.at(-1).id;
   });
   const planIds=await page.evaluate(()=>KanjiLearnerUI.engine.plan(KanjiPracticeUI.store.state(),{progress,settings:KanjiLearner.config(KanjiPracticeUI.store.state().settings.learning)}).rows.map(x=>x.cardId));
   assert(!planIds.includes(outsideId));
   // Seed outsideId with an upcoming short-term due time (not due yet at plan start)
   const outsideDue=await page.evaluate(oid=>{
    const s=KanjiPracticeUI.store;
    s.start({cardIds:new Set([oid])},true);
    s.draft({revealed:true});
    s.rate(1,s.token());
    const key=Object.keys(s.state().cards)[0];
    const due=Date.parse(s.state().cards[key].schedule.due);
    s.replace({...s.state(),session:null});
    window.fixtureNow+=1000;
    return due;
   },outsideId);
   // Navigate back to Today and start planned session before outsideDue elapses
   await page.click('[data-learn-view="today"]');
   await page.click('#learnerStart');
   await page.locator('#practiceQuestionArea').waitFor();
   const q0=await page.evaluate(()=>[...KanjiPracticeUI.store.state().session.queue]);
   assert(!q0.some(k=>k.startsWith(outsideId+'@')),'Outside-plan card should not be in starting planned queue');
   // Rate card 0 Again -> advance fake clock past BOTH card 0 due AND outsideDue -> renderSession (refreshDue)
   await page.click('#practiceReveal');
   await page.click('[data-srs-grade="1"]');
   const firstKey=q0[0];
   await page.evaluate(({k,od})=>{
    const due=Date.parse(KanjiPracticeUI.store.state().cards[k].schedule.due);
    window.fixtureNow=Math.max(window.fixtureNow,due+1000,od+1000);
    KanjiPracticeUI.openSession();
   },{k:firstKey,od:outsideDue});
   const qAfterDue=await page.evaluate(()=>[...KanjiPracticeUI.store.state().session.queue]);
   assert.equal(qAfterDue.length,q0.length+1,'Expected planned Again card reinserted');
   assert(!qAfterDue.some(k=>k.startsWith(outsideId+'@')),'Outside-plan due card leaked on refreshDue');
   await page.click('#practiceUndo');
   const qAfterUndo=await page.evaluate(()=>[...KanjiPracticeUI.store.state().session.queue]);
   assert.equal(qAfterUndo.length,q0.length,'Undo must remove reinserted duplicate copy');
   assert.equal(await page.evaluate(()=>KanjiPracticeUI.store.state().session.index),0);
   await page.click('[data-srs-grade="3"]');
   assert.equal(await page.evaluate(()=>KanjiPracticeUI.store.state().session.index),1);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.10 Version semantics: legacy versionless load verifies as v1 export; v2, "1", null, and omitted incoming reject',async()=>{
  const legacyNoVer=JSON.stringify({progress:{'木':{status:'learning',note:'legacy no version'}},extraLegacy:'ok'});
  const {ctx,page,errors,http}=await newIsolatedPage(({k,v})=>{
   if(localStorage.getItem(k)===null)localStorage.setItem(k,v);
  },{k:'kanji-n5n1-workspace-v1',v:legacyNoVer});
  try{
   assert.equal(await page.evaluate(()=>persistenceBlocked),false);
   assert.equal(await page.evaluate(()=>savedEnvelope.version),undefined);
   const raw=await exportAndRead(page);
   const exported=JSON.parse(raw);
   assert.equal(exported.version,1);
   const noVer={...exported};delete noVer.version;
   for(const bad of [{...exported,version:2},{...exported,version:'1'},{...exported,version:null},noVer]){
    const res=await verifyBackupText(page,JSON.stringify(bad));
    assert(!res.body.includes('Đã đọc lại file'),'Rejected version unexpectedly verified: '+JSON.stringify(bad.version));
   }
   const okRes=await verifyBackupText(page,raw);
   assert(okRes.body.includes('Đã đọc lại file'),okRes.notice);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-11.11 Quota failure on status/note leaves savedEnvelope.progress detached and invalidates verified backup UI; cross-tab conflict blocks write cleanly',async()=>{
  const {ctx,page,errors,http}=await newIsolatedPage();
  try{
   await page.evaluate(()=>setStatus('木','learning'));
   const raw=await exportAndRead(page);
   const v1=await verifyBackupText(page,raw);
   assert(v1.body.includes('Đã đọc lại file'),v1.notice);
   // Quota failure on setStatus must not mutate savedEnvelope.progress in place and must invalidate visible proof UI
   const qSnap=await page.evaluate(()=>{
    const beforeLS=localStorage.getItem(STORE);
    const beforeEnvProg=JSON.stringify(savedEnvelope.progress);
    const origSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(){throw new DOMException('Quota','QuotaExceededError')};
    try{setStatus('木','mastered')}finally{Storage.prototype.setItem=origSet}
    return {
     lsSame:localStorage.getItem(STORE)===beforeLS,
     envProgSame:JSON.stringify(savedEnvelope.progress)===beforeEnvProg,
     storageOK,
     body:$('learnerBody').textContent
    };
   });
   assert.equal(qSnap.lsSame,true);
   assert.equal(qSnap.envProgSame,true,'savedEnvelope.progress must stay detached from failed in-memory mutation');
   assert.equal(qSnap.storageOK,false);
   assert(!qSnap.body.includes('Đã đọc lại file'),'Failed quota save must invalidate visible verified backup status');

   // Cross-tab conflict rejection on saveProgress
   const cSnap=await page.evaluate(()=>{
    storageOK=true;
    const otherTab=JSON.stringify({version:1,updatedAt:'2026-12-08T10:00:00.000Z',progress:{'日':{status:'mastered',note:'from other tab'}}});
    const prevEnv=JSON.stringify(savedEnvelope);
    const prevLast=lastStoredProgress;
    localStorage.setItem(STORE,otherTab);
    const ok=saveProgress();
    return {
     ok,
     blocked:persistenceBlocked,
     lsPreserved:localStorage.getItem(STORE)===otherTab,
     envUnchanged:JSON.stringify(savedEnvelope)===prevEnv,
     lastUnchanged:lastStoredProgress===prevLast
    };
   });
   assert.equal(cSnap.ok,false);
   assert.equal(cSnap.blocked,true);
   assert.equal(cSnap.lsPreserved,true);
   assert.equal(cSnap.envUnchanged,true);
   assert.equal(cSnap.lastUnchanged,true);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await check('F-12.14 Recovery export preserves originalStoredValue and cannot falsely pass normal backup verify while blocked',async()=>{
  const bad=JSON.stringify({version:1,progress:{},personalConfusions:'NOT_AN_ARRAY'});
  const {ctx,page,errors,http}=await newIsolatedPage(({k,v})=>{
   if(localStorage.getItem(k)===null)localStorage.setItem(k,v);
  },{k:'kanji-n5n1-workspace-v1',v:bad});
  try{
   await navTo(page,'practice');
   await page.click('[data-learn-view="storage"]');
   const recRaw=await exportAndRead(page);
   assert.equal(JSON.parse(recRaw).originalStoredValue,bad);
   const ver=await verifyBackupText(page,recRaw);
   assert(!ver.body.includes('Đã đọc lại file'),'Recovery export must not verify as normal backup while persistenceBlocked');
   assert.equal(await page.evaluate(()=>localStorage.getItem(STORE)),bad);
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  }finally{await ctx.close()}
 });

 await fs.writeFile(dir+'/browser-reliability-results.json',JSON.stringify({
  results,
  summary:{pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length}
 },null,2)+'\n');
 await browser.close();
 if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
}

run().catch(e=>{console.error(e);process.exitCode=1});
