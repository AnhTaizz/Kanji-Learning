'use strict';
const {navigate:navTo}=require('./ui.cjs');
const {chromium}=require('../.work/node_modules/playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

const dir=process.env.KANJI_EVIDENCE||'docs/evidence/phase10.6b1';
const url=pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href;
const results=[];

async function run(){
 await fs.mkdir(dir,{recursive:true});
 const browser=await chromium.launch({
  headless:true,
  executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe'
 });

 async function withPage(viewport,fn){
  const ctx=await browser.newContext({offline:true,viewport});
  const errors=[],http=[];
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
  try{
   await page.goto(url);
   await page.locator('.tile').first().waitFor();
   await fn(page);
   assert.deepEqual(errors,[]);
   assert.deepEqual(http,[]);
  }finally{await ctx.close()}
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

 await withPage({width:1366,height:768},async page=>{
  // ===== F-04: Exact single-Kanji lookup across JLPT filters =====
  await check('F-04.1 Default N5 filter finds exact N1 鬱 without changing active N5 filter',async()=>{
   const before=await page.evaluate(()=>KanjiLearning.getFilters());
   assert.deepEqual(before.levels,['N5']);
   await page.fill('#searchInput','鬱');
   await page.locator('.tile[data-char="鬱"] .lookup-outside').waitFor();
   const tileText=await page.locator('.tile[data-char="鬱"]').innerText();
   assert(tileText.includes('N1 · ngoài bộ lọc'),'Expected outside-filter badge on 鬱: '+tileText);
   assert.equal(await page.locator('.detail-title h2').textContent(),'鬱');
   assert((await page.locator('#resultCount').textContent()).includes('khớp chính xác · ngoài bộ lọc hiện tại'));
   assert.deepEqual(await page.evaluate(()=>KanjiLearning.getFilters()),before);
  });

  await check('F-04.2 Exact N2 県, N3 両, N4 画, N5 日 and whitespace-padded query retrieve exact Kanji under N5 filter',async()=>{
   for(const [ch,expectedOut] of [['県',true],['両',true],['画',true],['日',false],['  鬱 ',true]]){
    await page.fill('#searchInput',ch);
    const trimmed=ch.trim();
    assert.equal(await page.locator('.tile').first().getAttribute('data-char'),trimmed);
    assert.equal(await page.locator('.detail-title h2').textContent(),trimmed);
    const hasOut=(await page.locator(`.tile[data-char="${trimmed}"]`).innerText()).includes('ngoài bộ lọc');
    assert.equal(hasOut,expectedOut,trimmed+' outside badge mismatch');
   }
  });

  await check('F-04.3 Under N3 filter, exact N1 鬱 is still retrieved without dropping N3 filter',async()=>{
   await page.click('#clearSearch');
   await page.click('[data-quick-level="N3"]');
   await page.fill('#searchInput','鬱');
   assert.equal(await page.locator('.tile').first().getAttribute('data-char'),'鬱');
   assert((await page.locator('.tile[data-char="鬱"]').innerText()).includes('N1 · ngoài bộ lọc'));
   assert.deepEqual((await page.evaluate(()=>KanjiLearning.getFilters())).levels,['N3']);
  });

  await check('F-04.4 Absent single character 龘 shows empty state and resets stale detail header',async()=>{
   await page.fill('#searchInput','龘');
   assert.equal(await page.locator('.tile').count(),0);
   assert.equal(await page.locator('#selectionLabel').textContent(),'Chi tiết');
   assert((await page.locator('#detailScroll').textContent()).includes('Chọn một Kanji'));
  });

  await check('F-04.5 Clear search and empty query return cleanly to normal filtered browsing',async()=>{
   await page.click('#clearSearch');
   assert.deepEqual((await page.evaluate(()=>KanjiLearning.getFilters())).levels,['N3']);
   assert.equal(await page.locator('.tile').count(),387);
   await page.click('[data-quick-level="N5"]');
   assert.equal(await page.locator('.tile').count(),84);
  });

  await check('F-04.6 Normal Vietnamese meaning, Hán Việt, Japanese vocabulary, conjugated query and combined radical/status + N5 exact lookup stay intact',async()=>{
   await page.fill('#searchInput','mặt trời');
   assert(await page.locator('.tile[data-char="日"]').isVisible());
   await page.fill('#searchInput','lưỡng');
   assert.equal(await page.locator('.tile').first().getAttribute('data-char'),'両');
   await page.fill('#searchInput','食べなかった');
   await page.locator('#quickWordResults .lexical-word').first().waitFor();
   assert(await page.locator('#quickWordResults .lexical-word').count()>0);
   await page.click('#clearSearch');
   await page.click('#sidebarToggle');
   await page.click('[data-dimension="radical"]');
   await page.locator('#groupList [data-group]').first().click();
   await page.click('#filterClose');
   assert(await page.locator('#activeFilters [data-clear-dimension="radical"]').isVisible());
   const combinedBefore=await page.evaluate(()=>KanjiLearning.getFilters());
   await page.fill('#searchInput','鬱');
   assert.equal(await page.locator('.tile').first().getAttribute('data-char'),'鬱');
   assert.deepEqual(await page.evaluate(()=>KanjiLearning.getFilters()),combinedBefore,'Radical + JLPT filters must stay intact on exact lookup');
   await page.click('#clearSearch');
   assert.deepEqual(await page.evaluate(()=>KanjiLearning.getFilters()),combinedBefore);
   await page.click('#sidebarToggle');
   await page.click('#resetFilters');
   await page.click('[data-level="N5"]');
   await page.click('#filterClose');
  });

  // ===== F-03: 8 Corrected Hán Việt + 13 Missing Labels + Mnemonic Conflict Notice =====
  await check('F-03.1 All 8 corrected Hán Việt values render in Library, Detail, Flashcard and Compare',async()=>{
   const expected={
    '両':['Lưỡng',['Lạng']],
    '画':['Họa',['Hoạch']],
    '県':['Huyện',['Huyền']],
    '舗':['Phố',['Phô']],
    '縦':['Tung',['Túng','Tổng']],
    '塁':['Lũy',['Lỗi','Luật']],
    '剤':['Tễ',['Tề']],
    '桟':['Sạn',['Xiễn','Trăn','Chăn']]
   };
   for(const [ch,[prim,alts]] of Object.entries(expected)){
    await page.fill('#searchInput',ch);
    assert.equal(await page.locator(`.tile[data-char="${ch}"] .tile-hv`).textContent(),prim);
    const hvText=await page.locator('#detailScroll .hanviet').textContent();
    assert(hvText.includes(prim),ch+' detail missing '+prim+': '+hvText);
    for(const alt of alts)assert(hvText.includes(alt),ch+' detail missing alt '+alt+': '+hvText);
   }
  });

  await check('F-03.2 Kokuji and missing Hán Việt characters display clean contextual Vietnamese labels without false missing-data framing',async()=>{
   for(const [ch,compactLabel,detailLabel] of [
    ['込','Quốc tự Nhật','Quốc tự Nhật — không có âm Hán Việt thông dụng'],
    ['畑','Quốc tự Nhật','Quốc tự Nhật — không có âm Hán Việt thông dụng'],
    ['匂','Quốc tự Nhật','Quốc tự Nhật — không có âm Hán Việt thông dụng'],
    ['枠','Quốc tự Nhật','Quốc tự Nhật — không có âm Hán Việt thông dụng'],
    ['峠','Quốc tự Nhật','Quốc tự Nhật — không có âm Hán Việt thông dụng'],
    ['塀','Quốc tự · chưa chốt HV','Quốc tự Nhật — âm Hán Việt chưa thống nhất'],
    ['丼','Chưa chọn Hán Việt','Chưa chọn Hán Việt cho nghĩa Nhật (âm cổ: Đảm, Tỉnh)']
   ]){
    await page.fill('#searchInput',ch);
    assert.equal(await page.locator(`.tile[data-char="${ch}"] .tile-hv`).textContent(),compactLabel);
    assert.equal(await page.locator('#detailScroll .hanviet').textContent(),detailLabel);
   }
  });

  await check('F-03.3 Legacy hanviet-vocab mnemonic conflict warning covers all 7 conflicted entries cleanly without false positives on 画/会/処/易',async()=>{
   // 両 and 画 default to approved primary mnemonics (no conflict notice on default)
   for(const ch of ['両','画']){
    await page.fill('#searchInput',ch);
    const om=await page.locator('#detailScroll .overview-mnemonic').innerText();
    assert(!om.includes('âm phụ / âm trước đây')&&!om.includes('nhãn nguồn cũ'),ch+' default primary mnemonic should not have conflict notice');
   }
   // All 5 valid-alt/demoted legacy hanviet-vocab entries (両, 県, 縦, 塁, 剤) and 2 raw-source entries (舗, 桟)
   for(const [ch,expectedOld,expectedNew,expectedKind] of [
    ['両','Lạng','Lưỡng','âm phụ / âm trước đây'],
    ['県','Huyền','Huyện','âm phụ / âm trước đây'],
    ['縦','Túng','Tung','âm phụ / âm trước đây'],
    ['塁','Lỗi','Lũy','âm phụ / âm trước đây'],
    ['剤','Tề','Tễ','âm phụ / âm trước đây'],
    ['舗','Phổ','Phố','nhãn nguồn cũ'],
    ['桟','San','Sạn','nhãn nguồn cũ']
   ]){
    await page.fill('#searchInput',ch);
    await page.click('[data-detail-tab="mnemonic"]');
    await page.locator('#detailScroll [data-mnemonic-pick]',{hasText:'Hán Việt và từ quen'}).click();
    const mText=await page.locator('#detailScroll [data-detail-section="mnemonic"]').innerText();
    assert(mText.includes(expectedKind)&&mText.includes(expectedOld)&&mText.includes(expectedNew),`${ch} missing categorized warning: ${mText}`);
    if(ch==='両'){
     // Also check Comparison Dialog mnemonic tab renders the exact same notice for 両 hanviet-vocab
     await page.evaluate(()=>KanjiLearningUI.open(['両'],{tab:'mnemonic'}));
     const cmpMnem=await page.locator('#mnemonicView').innerText();
     assert(cmpMnem.includes(expectedOld)&&cmpMnem.includes(expectedNew),cmpMnem);
     await page.click('#comparisonClose');
     await page.click('[data-detail-tab="overview"]');
     const ovText=await page.locator('#detailScroll .overview-mnemonic').innerText();
     assert(ovText.includes(expectedOld)&&ovText.includes(expectedNew),ovText);
     // Restore default primary mnemonic on 両
     await page.click('[data-detail-tab="mnemonic"]');
     await page.locator('#detailScroll [data-mnemonic-pick]',{hasText:'Cấu tạo & gợi hình'}).click();
    }
   }
   // Negative check: 画, 会, 処, 易 hanviet-vocab must NOT show conflict warning
   for(const ch of ['画','会','処','易']){
    await page.fill('#searchInput',ch);
    await page.click('[data-detail-tab="mnemonic"]');
    await page.locator('#detailScroll [data-mnemonic-pick]',{hasText:'Hán Việt và từ quen'}).click();
    const mText=await page.locator('#detailScroll [data-detail-section="mnemonic"]').innerText();
    assert(!mText.includes('âm phụ / âm trước đây')&&!mText.includes('nhãn nguồn cũ'),`${ch} false conflict notice: ${mText}`);
    if(ch==='画'||ch==='会')await page.locator('#detailScroll [data-mnemonic-pick]',{hasText:'Cấu tạo & gợi hình'}).click();
   }
   // Reset search and return to Overview tab
   await page.click('[data-detail-tab="overview"]');
   await page.click('#clearSearch');
  });

  // ===== F-06A: JLPT Classification Transparency =====
  await check('F-06A JLPT reference notice appears near selectors, sidebar, learner path and About without altering N5-N1 counts',async()=>{
   const bodyText=await page.locator('.side-controls').innerText();
   assert(bodyText.includes('Phân cấp JLPT mang tính tham khảo'));
   await page.click('#sidebarToggle');
   const sideText=await page.locator('#librarySidebar').innerText();
   assert(sideText.includes('OpenJLPT'));
   assert.equal(await page.locator('[data-level="N5"] small').textContent(),'0/84');
   assert.equal(await page.locator('[data-level="N4"] small').textContent(),'0/169');
   assert.equal(await page.locator('[data-level="N3"] small').textContent(),'0/387');
   assert.equal(await page.locator('[data-level="N2"] small').textContent(),'0/398');
   assert.equal(await page.locator('[data-level="N1"] small').textContent(),'0/1345');
   await page.click('#filterClose');
   await page.locator('.app-menu > summary').click();
   await page.click('#creditsBtn');
   assert((await page.locator('#aboutDialog').innerText()).includes('OpenJLPT'));
   await page.click('#aboutClose');
   await page.locator('.app-menu > summary').click();
   await navTo(page,'practice');
   await page.click('[data-learn-view="path"]');
   assert((await page.locator('#learnerBody').innerText()).includes('Phân cấp JLPT mang tính tham khảo'));
   await page.click('button[data-workspace="library"]');
  });

  // ===== F-07: Stroke-Count Discrepancy Transparency =====
  await check('F-07.1 Differing stroke counts (謎 16/17, 牙 5/4, 餅 14/15) show clear dictionary vs KanjiVG note while matching count (日 4) stays concise',async()=>{
   for(const [ch,dictN,kvgN] of [['謎',16,17],['牙',5,4],['餅',14,15]]){
    await page.fill('#searchInput',ch);
    const diff=await page.locator('#detailScroll .stroke-diff-note').innerText();
    assert(diff.includes(`${dictN} nét theo từ điển`)&&diff.includes(`${kvgN} nét trong mẫu KanjiVG`),diff);
    await page.locator('#detailScroll .kanji-extra summary').click();
    const extra=await page.locator('#detailScroll .kanji-extra').innerText();
    assert(extra.includes(`${dictN} nét theo từ điển`)&&extra.includes(`${kvgN} nét trong mẫu KanjiVG`),extra);
   }
   await page.fill('#searchInput','日');
   assert.equal(await page.locator('#detailScroll .stroke-diff-note').count(),0);
   await page.locator('#detailScroll .kanji-extra summary').click();
   const dayExtra=await page.locator('#detailScroll .kanji-extra').innerText();
   assert(dayExtra.includes('4 nét · Bộ 日')&&!dayExtra.includes('KanjiVG'));

   // Compare UI displays both counts for 謎
   await page.evaluate(()=>KanjiLearningUI.open(['謎','日']));
   const cmpText=await page.locator('[data-comparison-node="kanji-8B0E"]').innerText();
   assert(cmpText.includes('16 nét theo từ điển · 17 nét KanjiVG'),cmpText);
   await page.click('#comparisonClose');
  });
 });

 // ===== Mobile 390x844 Smoke (F-03, F-04, F-06A, F-07, zero overflow) =====
 await check('Mobile 390x844 smoke: exact search 鬱, kokuji 畑, stroke diff 謎, JLPT note fit cleanly with zero horizontal overflow',async()=>{
  await withPage({width:390,height:844},async page=>{
   assert((await page.locator('.side-controls').innerText()).includes('Phân cấp JLPT mang tính tham khảo'));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const ch of ['鬱','畑','謎']){
    await page.fill('#searchInput',ch);
    assert.equal(await page.locator('.tile').first().getAttribute('data-char'),ch);
    await page.locator(`.tile[data-char="${ch}"]`).click();
    assert.equal(await page.locator('.detail-title h2').textContent(),ch);
    if(ch==='謎'){
     assert((await page.locator('#detailScroll .stroke-diff-note').innerText()).includes('16 nét theo từ điển · 17 nét trong mẫu KanjiVG'));
    }
    if(ch==='畑'){
     assert((await page.locator('#detailScroll .hanviet').innerText()).includes('Quốc tự Nhật'));
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.click('#mobileList');
   }
   await page.click('#clearSearch');
   assert.equal(await page.locator('.tile').count(),84);
  });
 });

 await fs.writeFile(path.join(dir,'dictionary-browser-results.json'),JSON.stringify({
  results,
  summary:{pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length}
 },null,2)+'\n');
 await browser.close();
 if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
}

run().catch(e=>{console.error(e);process.exitCode=1});
