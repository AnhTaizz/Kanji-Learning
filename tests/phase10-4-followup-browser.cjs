'use strict';
const {chromium}=require('../.work/node_modules/playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{navigate,responseMode,studyTools}=require('./ui.cjs');
const dir=path.resolve(process.env.KANJI_EVIDENCE||'.work/phase104/followup'),results=[],layouts=[];
(async()=>{fs.mkdirSync(dir,{recursive:true});const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),p=await ctx.newPage(),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await p.addInitScript(()=>{window.uxActions={clicks:0,scrolls:0};document.addEventListener('click',()=>uxActions.clicks++,true);document.addEventListener('scroll',()=>uxActions.scrolls++,true)});
 await p.goto(pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href);await p.locator('.tile').first().waitFor();
 async function test(name,run){try{await run();results.push({name,status:'PASS'});console.log('PASS '+name)}catch(e){results.push({name,status:'FAIL',error:e.stack});console.error('FAIL '+name+' '+e.message);process.exitCode=1;await p.screenshot({path:path.join(dir,'followup-failure-'+results.length+'.png')})}}
 const form=word=>p.evaluate(word=>KanjiLexiconUI.engine.search({query:word,limit:100}).rows.find(r=>r.form.spelling===word).form.id,word);
 async function seed(type='kanji-hanviet'){await navigate(p,'practice');await p.evaluate(type=>{const u=KanjiPracticeUI,s=u.store;if(s.state().session){s.pause(false);while(s.state().session.index<s.state().session.queue.length)s.skip()}s.configure({newPerDay:200});const c=u.engine.list({types:[type]}).find(c=>c.context.character==='会')||u.engine.list({types:[type]})[0];s.start({cardIds:new Set([c.id])},true);$('practicePanel').querySelector('.practice-extra-tools').open=false;u.openSession()},type)}
 async function shot(name,selectors){await p.evaluate(()=>new Promise(requestAnimationFrame));await p.screenshot({path:path.join(dir,name+'.png')});
  const info=await p.evaluate(selectors=>{const area=document.querySelector('.app-body').getBoundingClientRect(),nodes=selectors.flatMap(s=>[...document.querySelectorAll(s)]).filter(e=>e.getClientRects().length),visible=nodes.map(e=>{const b=e.getBoundingClientRect();return {tag:e.tagName,top:b.top,bottom:b.bottom,width:b.width,height:b.height,fullyVisible:b.top>=area.top&&b.bottom<=area.bottom,visibleArea:Math.max(0,Math.min(area.right,b.right)-Math.max(area.left,b.left))*Math.max(0,Math.min(area.bottom,b.bottom)-Math.max(area.top,b.top))}});return {viewport:{width:innerWidth,height:innerHeight},workspaceArea:area.width*area.height,contentBoundingBoxOccupancy:visible.reduce((s,r)=>s+r.visibleArea,0)/(area.width*area.height),visible,bodyOverflow:document.documentElement.scrollWidth>innerWidth,actions:{...uxActions}}},selectors);
  assert(!info.bodyOverflow,name);layouts.push({file:name+'.png',...info});return info;
 }
 await test('All recall tasks default to self-recall; Space flips and 1–4 grade once with FSRS metadata intact',async()=>{
  for(const type of ['kanji-hanviet','word-kana','kanji-reading','hanviet-kanji','confusion']){await seed(type);assert.equal(await p.locator('#practiceInput').count(),0);assert.equal(await p.inputValue('#practiceResponseMode'),'self');assert(!await p.locator('#practiceResponseMode').isVisible());}
  await seed();const count=await p.evaluate(()=>KanjiPracticeUI.store.state().events.length);await p.keyboard.press('Space');assert(await p.locator('#practiceRatings').isVisible());assert.equal(await p.evaluate(()=>KanjiPracticeUI.store.state().events.length),count);await p.keyboard.press('3');
  let s=await p.evaluate(()=>KanjiPracticeUI.store.state());assert.equal(s.events.length,count+1);assert.equal(s.events.at(-1).mode,'self');assert.equal(s.events.at(-1).helped,false);assert.equal(s.events.at(-1).rating,3);
  await p.click('#practiceUndo');s=await p.evaluate(()=>KanjiPracticeUI.store.state());assert.equal(s.session.index,0);assert.equal(s.events.length,count+2);
 });
 await test('Optional input, assisted lookup, session resume and undo remain explicit paths',async()=>{
  await seed('word-kana');await responseMode(p,'input');await p.fill('#practiceInput','かな');const token=await p.evaluate(()=>KanjiPracticeUI.store.current().key);await studyTools(p);await p.click('#practiceGraph');await p.click('#workspaceReturn');
  assert.equal(await p.inputValue('#practiceInput'),'かな');assert.equal(await p.evaluate(()=>KanjiPracticeUI.store.current().key),token);assert.equal(await p.evaluate(()=>KanjiPracticeUI.store.state().session.draft.helped),true);
 });
 await test('Whole word cards open exact lexical forms; Kanji clicks and Back restore selected content',async()=>{
  await p.evaluate(()=>{KanjiWorkspace.openKanji('語');KanjiWorkspace.tab('overview')});const card=p.locator('#kanjiOverviewWords [data-lexical-form]').first(),id=await card.getAttribute('data-lexical-form');await card.click({position:{x:5,y:5}});assert.equal(await p.evaluate(()=>KanjiWorkspace.mode),'word');assert.equal(await p.evaluate(()=>KanjiLexiconUI.snapshot().wordId),id);
  const part=p.locator('#wordLearningContent [data-word-part]').first(),expected=await part.getAttribute('data-word-part');await part.click();assert.equal(await p.evaluate(()=>selected.id),expected);await p.click('#workspaceReturn');assert.equal(await p.evaluate(()=>KanjiLexiconUI.snapshot().wordId),id);
  await p.evaluate(id=>KanjiLexiconUI.openWord(id),await form('動物園'));assert.equal(await p.locator('#wordLearningContent .sense small').innerText(),'Danh từ');assert(!await p.locator('#wordLearningBack').isVisible());
 });
 await test('DNA depth, expansion, zoom, pointer anchor, Fit and Back operate on the visible tree',async()=>{
  await p.evaluate(()=>KanjiGraphUI.open('語'));await p.click('[data-graph-mode="dna"]');await p.selectOption('#graphDepth','1');const shallow=await p.locator('[data-dna-occurrence]').count();await p.selectOption('#graphDepth','4');assert((await p.locator('[data-dna-occurrence]').count())>shallow);
  const toggle=p.locator('[data-dna-toggle]').first();await toggle.click();const collapsed=await p.locator('[data-dna-occurrence]').count();await toggle.click();assert((await p.locator('[data-dna-occurrence]').count())>collapsed);
  await p.click('#graphZoomIn');assert((await p.evaluate(()=>KanjiGraphUI.snapshot().dnaScale))>1);await p.click('#graphFitAll');const fit=await p.evaluate(()=>KanjiGraphUI.snapshot());assert(fit.dnaScale<1);await p.click('#graphZoomReset');assert.equal(await p.evaluate(()=>KanjiGraphUI.snapshot().dnaScale),1);
  const root=await p.locator('.dna-node-btn').first().boundingBox();await p.mouse.move(root.x+root.width/2,root.y+root.height/2);await p.mouse.wheel(0,-120);assert((await p.evaluate(()=>KanjiGraphUI.snapshot().dnaScale))>1);
  const before=await p.evaluate(()=>KanjiGraphUI.snapshot());await p.evaluate(id=>KanjiLexiconUI.openWord(id),await form('動物園'));await p.click('#workspaceReturn');const after=await p.evaluate(()=>KanjiGraphUI.snapshot());for(const k of ['center','controls','expanded','collapsed','dnaScale','dnaScroll'])assert.deepEqual(after[k],before[k],k);
 });
 await test('Explorer begins with results, has separate pickers and all 214 unique radicals with consistent 禾',async()=>{
  await navigate(p,'explorer');assert(!await p.locator('#componentPicker').isVisible());assert((await p.locator('#explorerResults [data-explorer-result]').count())>0);await p.click('#openRadicalPicker');assert.equal(await p.locator('[data-modal-radical]').count(),214);const ids=await p.locator('[data-modal-radical]').evaluateAll(es=>es.map(e=>e.dataset.modalRadical));assert.equal(new Set(ids).size,214);
  await p.fill('#radicalModalQuery','禾');assert((await p.locator('#radicalModalGrid').innerText()).includes('Lúa'));await p.click('#radicalModalClose');await p.click('#openComponentPicker');await p.fill('#componentQuery','禾');assert((await p.locator('#componentLibrary').innerText()).includes('Lúa'));await p.click('#componentPickerClose');
  await p.evaluate(()=>KanjiGraphUI.open('component-79BE'));await p.click('[data-graph-mode="decomposition"]');assert((await p.locator('#graphSvg').textContent()).includes('Lúa'));
 });
 await test('DNA Fit contains every node on desktop/mobile and refits on resize; missing source disables irrelevant controls',async()=>{
  await p.evaluate(()=>KanjiGraphUI.open('語'));await p.click('[data-graph-mode="dna"]');await p.selectOption('#graphDepth','4');
  for(const [width,height] of [[1366,768],[390,844],[1920,1080]]){
   await p.setViewportSize({width,height});await p.click('#graphFitAll');await p.evaluate(()=>new Promise(requestAnimationFrame));
   const fits=await p.evaluate(()=>{const panel=$('graphDna').getBoundingClientRect();return [...$('graphDna').querySelectorAll('.dna-node-btn')].every(n=>{const b=n.getBoundingClientRect();return b.left>=panel.left-1&&b.right<=panel.right+1&&b.top>=panel.top-1&&b.bottom<=panel.bottom+1})});assert(fits,'Fit clipped at '+width);
  }
  await p.setViewportSize({width:1366,height:768});await p.evaluate(()=>{const g=KanjiLearning.graph,n=[...g.nodes.values()].find(n=>n.kind==='component'&&!g.resolve(n.id)?.occurrence);KanjiGraphUI.open(n.id)});await p.click('[data-graph-mode="dna"]');assert((await p.locator('#graphDna').innerText()).includes('Chưa có cây cấu tạo'));assert(await p.locator('#graphFitAll').isDisabled());
 });
 if(!process.argv.includes('--no-screens'))await test('Learning hierarchy stays visible across desktop/mobile themes, including representative N2/N1',async()=>{for(const [width,height] of [[1366,768],[1920,1080],[390,844]])for(const theme of ['light','dark']){
  await p.setViewportSize({width,height});await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);const prefix=`followup-${width}-${theme}`;
  await seed();await shot(prefix+'-recall',['#practicePrompt','#practiceReveal']);await p.keyboard.press('Space');await shot(prefix+'-answer',['#practicePrompt','#practiceAnswer','#practiceRatings']);
  await p.evaluate(id=>KanjiLexiconUI.openWord(id),await form('動物園'));await shot(prefix+'-word',['.word-main','.word-related']);
  await navigate(p,'explorer');await shot(prefix+'-explorer',['#componentSelections','#explorerResults']);await p.click('#openRadicalPicker');await p.fill('#radicalModalQuery','');await shot(prefix+'-radicals',['#radicalPickerModal']);await p.click('#radicalModalClose');await p.click('#openComponentPicker');await p.fill('#componentQuery','');await shot(prefix+'-components',['#componentPicker']);await p.click('#componentPickerClose');
  await p.evaluate(()=>KanjiGraphUI.open('語'));await p.click('[data-graph-mode="dna"]');await p.selectOption('#graphDepth','4');await p.click('#graphZoomReset');await shot(prefix+'-dna',['#graphDna']);if(width===390)assert.equal(await p.locator('#graphVectorPanel').getAttribute('class').then(c=>c.includes('vector-collapsed')),true);await p.click('#graphFitAll');await shot(prefix+'-dna-fit',['#graphDna']);
  const focusChars=['日','国','会','生','語','授','静','舞','臓','律','殿','率'];
  for(const ch of focusChars){await p.evaluate(ch=>{KanjiWorkspace.openKanji(ch);KanjiWorkspace.go('focus');$('detailScroll').scrollTop=0},ch);const info=await shot(prefix+'-focus-'+ch,['.compact-study-header','.focus-mnemonic-card','.focus-col-right']);
   const text=await p.locator('.focus-mnemonic-card blockquote').boundingBox(),panel=await p.locator('#detailScroll').boundingBox();assert(text&&text.y<panel.y+panel.height,prefix+' '+ch+' mnemonic not visible');assert(text.y+text.height<=panel.y+panel.height+1,prefix+' '+ch+' mnemonic clipped');
  }
 }
 });
 await test('Offline activity has no HTTP requests or uncaught browser errors',async()=>{assert.deepEqual(errors,[]);assert.deepEqual(requests,[])});
}finally{await browser.close();fs.writeFileSync(path.join(dir,'phase10-4-followup-browser.json'),JSON.stringify({results,layouts,metricDefinition:'Bounding-box occupancy of non-overlapping learning regions, clipped to workspace. It is a layout proxy, not learning effectiveness. Click/scroll events are actual synthetic-context events; setup and previous steps are cumulative.',visualReview:'PENDING separate image inspection',summary:{pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length}},null,2)+'\n')}})().catch(e=>{console.error(e);process.exitCode=1});
