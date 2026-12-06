const {navigate:navTo,picker,closePicker,responseMode,studyTools}=require('./ui.cjs');
'use strict';
const {chromium}=require('../.work/node_modules/playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const dir=path.resolve(process.env.KANJI_EVIDENCE||'docs/evidence/phase10.4'),results=[],shots=[];
async function test(name,fn){try{await fn();results.push({name,status:'PASS'});console.log('PASS '+name)}catch(e){results.push({name,status:'FAIL',error:e.stack});console.error('FAIL '+name+': '+e.message);process.exitCode=1}}
(async()=>{fs.mkdirSync(dir,{recursive:true});const browser=await chromium.launch({headless:true,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{
 const context=await browser.newContext({offline:true,viewport:{width:1366,height:768}}),page=await context.newPage(),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await page.goto(pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href);await page.locator('.tile').first().waitFor();
 const form=spelling=>page.evaluate(spelling=>KanjiLexiconUI.engine.search({query:spelling,limit:100}).rows.find(r=>r.form.spelling===spelling)?.form.id,spelling);
 await test('会 → 会社 → 社会 → 社 → Back restores exact word, Kanji, tab and filters',async()=>{
  await page.evaluate(()=>{KanjiWorkspace.openKanji('会');KanjiWorkspace.tab('bridge');$('kanjiWordQuery').value='会';$('kanjiWordQuery').dispatchEvent(new Event('input',{bubbles:true}));});
  const before=await page.evaluate(()=>KanjiWorkspace.state.libraryFilters);
  for(const spelling of ['会社','社会']){await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form(spelling));assert.equal(await page.evaluate(()=>KanjiWorkspace.mode),'word');}
  await page.locator('#wordLearningContent [data-word-part="kanji-793E"]').click();assert.equal(await page.evaluate(()=>selected.character),'社');
  await page.click('#workspaceReturn');assert.equal(await page.locator('#wordLearningContent .word-title').innerText(),'社会');
  await page.click('#workspaceReturn');assert.equal(await page.locator('#wordLearningContent .word-title').innerText(),'会社');
  await page.click('#workspaceReturn');assert.equal(await page.evaluate(()=>selected.character),'会');assert.equal(await page.evaluate(()=>KanjiWorkspace.state.detailTab),'bridge');assert.deepEqual(await page.evaluate(()=>KanjiWorkspace.state.libraryFilters),before);assert.equal(await page.inputValue('#kanjiWordQuery'),'会');
 });
 await test('New word resets scroll; Back restores old content scroll',async()=>{
  await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form('会社'));const top=await page.evaluate(()=>{$('wordLearningContent').scrollTop=160;return $('wordLearningContent').scrollTop});assert(top>0);
  await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form('社会'));assert.equal(await page.evaluate(()=>$('wordLearningContent').scrollTop),0);await page.click('#workspaceReturn');assert.equal(await page.evaluate(()=>$('wordLearningContent').scrollTop),top);
 });
 await test('Graph camera, depth, collapse and occurrence survive word navigation',async()=>{
  await page.evaluate(()=>KanjiGraphUI.open('語'));await page.selectOption('#graphDepth','4');await page.locator('#graphSvg').hover();await page.mouse.wheel(0,-240);
  const before=await page.evaluate(()=>KanjiGraphUI.snapshot());await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form('会社'));await page.click('#workspaceReturn');const after=await page.evaluate(()=>KanjiGraphUI.snapshot());
  for(const key of ['center','mode','controls','expanded','collapsed','view'])assert.deepEqual(after[key],before[key],key);
 });
 await test('Word → Kanji → Graph centers the chosen Kanji and Back has no extra graph entry',async()=>{
  await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form('会社'));
  await page.locator('#wordLearningContent [data-word-part="kanji-793E"]').click();
  await navTo(page,'graph');assert.equal(await page.evaluate(()=>KanjiLearning.graph.resolve(KanjiGraphUI.center).node.character),'社');
  await page.click('#workspaceReturn');assert.equal(await page.evaluate(()=>KanjiWorkspace.mode),'library');assert.equal(await page.evaluate(()=>selected.character),'社');
  await page.click('#workspaceReturn');assert.equal(await page.evaluate(()=>KanjiWorkspace.mode),'word');assert.equal(await page.locator('#wordLearningContent .word-title').innerText(),'会社');
 });
 await test('Zero-result groups hidden; full radical catalog has all 214 without duplicates',async()=>{
  await page.evaluate(()=>{KanjiWorkspace.go('library');KanjiWorkspace.openFilterDrawer();dimensionMode='radical';$('showAllCategories').checked=false;renderClassification();});
  assert(!/0\/0/.test(await page.locator('#groupList').innerText()));const current=await page.locator('#groupList [data-group]').count();assert(current>0&&current<214);
  await page.check('#showAllCategories');assert.equal(await page.locator('#groupList [data-group]').count(),214);const nums=await page.evaluate(()=>KanjiExplorerUI.getUnique214Radicals().map(r=>r.node.number));assert.equal(nums.length,214);assert.equal(new Set(nums).size,214);await page.click('#filterClose');
 });
 await test('Legacy mnemonic index remains readable; choosing a variant stores stable ID and preserves unknown fields',async()=>{
  await page.evaluate(()=>{progress['日']={...record('日'),selectedMnemonicIndex:2,futureFixture:{keep:true},personalMnemonicVi:''};KanjiWorkspace.openKanji('日');KanjiWorkspace.tab('mnemonic');});
  assert.match(await page.locator('[data-detail-section="mnemonic"] blockquote').innerText(),/日本|nhật|Nhật/);
  await page.locator('[data-detail-section="mnemonic"] [data-mnemonic-cycle]').click();const r=await page.evaluate(()=>record('日'));assert.equal(r.selectedMnemonicId,'kanji-65E5:mnemonic:10.5b:f75201d351fd469f');assert.deepEqual(r.futureFixture,{keep:true});assert.equal(await page.locator('.personal-mnemonic-editor').first().getAttribute('open'),null);
  await page.locator('[data-detail-section="mnemonic"] [data-mnemonic-cycle]').click();const r2=await page.evaluate(()=>record('日'));assert.equal(r2.selectedMnemonicId,'kanji-65E5:mnemonic:component-story');assert.deepEqual(r2.futureFixture,{keep:true});
 });
 await test('Mobile DNA opens with its root visible and Back preserves both scroll axes',async()=>{
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>KanjiGraphUI.open('語'));await page.click('[data-graph-mode="dna"]');
  const bounds=await page.locator('#graphDna .dna-node-btn').first().boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=390);
  const before=await page.evaluate(()=>{$('graphDna').scrollLeft=40;$('graphDna').scrollTop=85;return KanjiGraphUI.snapshot().dnaScroll});
  await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form('会社'));await page.click('#workspaceReturn');assert.deepEqual(await page.evaluate(()=>KanjiGraphUI.snapshot().dnaScroll),before);
  await page.setViewportSize({width:1366,height:768});
 });
 await test('Corrected Word views show authored Vietnamese senses and retain whole-word kana',async()=>{
  for(const [spelling,kana,meaning,hv] of [['処理','しょり','Việc xử lý, giải quyết, xử trí hoặc loại bỏ','Xử lý'],['容易','ようい','Dễ, đơn giản','Dung dị']]){
   await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form(spelling));const content=await page.locator('#wordLearningContent').innerText();assert.equal(await page.locator('#wordLearningContent .word-title').innerText(),spelling);assert(content.includes(kana)&&content.includes(meaning)&&content.includes(hv));const parts=await page.evaluate(spelling=>{const row=KanjiLexiconUI.engine.search({query:spelling,limit:100}).rows.find(r=>r.form.spelling===spelling);return KanjiLexiconUI.engine.wordLearning(row.form.id).parts},spelling);assert(parts.every(p=>p.dictionaryReading===null));
  }
 });
 if(!process.argv.includes('--no-screens'))for(const viewport of [{width:1366,height:768},{width:1920,height:1080},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  for(const theme of ['light','dark']){
   await page.evaluate(theme=>{window.theme=theme;document.documentElement.dataset.theme=theme},theme);
   for(const mode of ['library','word','graph','dna','explorer','handwriting','compare','focus','reading','practice']){
    if(mode==='word')await page.evaluate(id=>KanjiLexiconUI.openWord(id),await form('動物園'));
    else if(mode==='graph'||mode==='dna'){await page.evaluate(()=>KanjiGraphUI.open('語'));await page.selectOption('#graphDepth','4');await page.click(`[data-graph-mode="${mode==='dna'?'dna':'decomposition'}"]`);}
    else if(mode==='compare'){await page.evaluate(()=>KanjiLearningUI.open(['未','末'],{groupId:'confusion:672A-672B'}));await page.selectOption('#comparisonColor','focus');}
    else {await page.evaluate(mode=>KanjiWorkspace.go(mode),mode);if(['library','focus'].includes(mode))await page.evaluate(()=>{selectChar('授');KanjiWorkspace.tab('overview');});}
    if(mode==='explorer'){await page.click('#componentClear');await page.evaluate(()=>{KanjiExplorerUI.add('kanji-8A00');KanjiExplorerUI.add('component-543E')});assert((await page.locator('#explorerResults').innerText()).includes('語'));}
    if(mode==='handwriting'){
     await page.click('#handwritingClear');const strokes=await page.evaluate(()=>KanjiRecognitionSource.sampleGlyph(KanjiLearning.graph.resolve('木').glyph)),box=await page.locator('#handwritingCanvas').boundingBox();
     for(const stroke of strokes){const points=stroke.filter((_,i)=>i%4===0||i===31).map(([x,y])=>[box.x+(.08+x/109*.84)*box.width,box.y+(.08+y/109*.84)*box.height]);await page.mouse.move(...points[0]);await page.mouse.down();for(const p of points.slice(1))await page.mouse.move(...p);await page.mouse.up()}
     await page.click('#handwritingRecognize');await page.locator('[data-handwriting-candidate]').first().waitFor({timeout:120000});assert.equal(await page.locator('[data-handwriting-candidate]').count(),10);await page.evaluate(()=>$('handwritingDialog').scrollTop=0);
    }
    if(mode==='practice')await page.evaluate(()=>{const u=KanjiPracticeUI;if(!u.store.state().session){const c=u.engine.list({types:['kanji-hanviet']}).find(c=>c.context.character==='会');u.store.start({cardIds:new Set([c.id])},true)}u.openSession();$('practicePanel').scrollTop=0});
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    const file=`${viewport.width}-${theme}-${mode}.png`;await page.screenshot({path:path.join(dir,file)});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);shots.push({file,viewport,theme,mode,bodyHorizontalOverflow:overflow});assert(!overflow,file);
   }
  }
 }
 await test('Multiple Kanji remain selectable in Focus',async()=>{for(const ch of ['国','会','語','授','生']){await page.evaluate(ch=>{KanjiWorkspace.go('focus');selectChar(ch)},ch);assert.equal(await page.evaluate(()=>selected.character),ch);assert.equal(await page.locator('[data-detail-section="focus"]:visible').count(),1)}});
 await test('No network requests or page errors',async()=>{assert.deepEqual(requests,[]);assert.deepEqual(errors,[])});
 await context.close();
 }finally{await browser.close();fs.writeFileSync(path.join(dir,'phase10-4-browser.json'),JSON.stringify({results,shots,visualSelfReview:'PENDING: image inspection required separately'},null,2)+'\n')}})().catch(e=>{console.error(e);process.exitCode=1});
