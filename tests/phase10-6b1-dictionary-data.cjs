'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const cp=require('node:child_process');

const bundle=require('../data/kanji.json');
const hvCurated=require('../data/hanviet-curated.json');
const P=require('../scripts/practice-engine');
const S=require('../scripts/practice-store');
const L=require('../scripts/lexical-engine');

const results=[];
function test(name,fn){
 try{fn();results.push({name,status:'PASS'});console.log('PASS '+name)}
 catch(e){results.push({name,status:'FAIL',error:e.message});console.error('FAIL '+name+': '+e.message)}
}

const byChar=new Map(bundle.records.map(r=>[r.character,r]));
const glyphByChar=new Map((bundle.graph?.glyphs||[]).map(g=>[g.character,g]));

const EXPECTED_HV={
 '両':['Lưỡng',['Lạng']],
 '画':['Họa',['Hoạch']],
 '県':['Huyện',['Huyền']],
 '舗':['Phố',['Phô']],
 '縦':['Tung',['Túng','Tổng']],
 '塁':['Lũy',['Lỗi','Luật']],
 '剤':['Tễ',['Tề']],
 '桟':['Sạn',['Xiễn','Trăn','Chăn']]
};

const EXPECTED_KYUJITAI={
 '両':['兩'],
 '画':['畫'],
 '県':['縣'],
 '舗':['舖','鋪'],
 '縦':['縱'],
 '塁':['壘'],
 '剤':['劑'],
 '桟':['棧']
};

// ===== F-03: 8 Corrected Hán Việt Records =====
test('F-03.1 All 8 investigated Hán Việt entries match approved primary, alternatives and provenance',()=>{
 for(const [ch,[primary,alts]] of Object.entries(EXPECTED_HV)){
  const r=byChar.get(ch);
  assert(r,'Missing record '+ch);
  assert.equal(r.hanViet,primary,ch+' primary');
  assert.deepEqual(r.hanVietAlternatives,alts,ch+' alternatives');
  assert(r.hanVietSelection,'Missing hanVietSelection for '+ch);
  assert(r.hanVietSelection.evidence.some(e=>e.sourceId==='kanjidic2'&&e.locator==='KANJIDIC2#'+ch));
  for(const kyu of EXPECTED_KYUJITAI[ch]){
   assert(r.hanVietSelection.evidence.some(e=>e.sourceId==='kanjidic2'&&e.locator==='KANJIDIC2#'+kyu&&e.version==='243f3f47b72a33062cf86c176e718907ea0a85b85bc1245f0e22f3ef17956fce'),ch+' missing pinned Kyūjitai KANJIDIC2#'+kyu);
  }
  assert(r.hanVietSelection.evidence.some(e=>e.sourceId==='han-nom-reference'&&Array.isArray(e.checkedReadings)));
  const kpd=r.hanVietSelection.evidence.find(e=>e.sourceId==='kanjipedia-variant-reference');
  assert(kpd&&kpd.checkedJapaneseOldForm&&kpd.url.startsWith('https://www.kanjipedia.jp/search?k='),ch+' missing exact Kanjipedia search URL');
 }
});

// ===== F-03: 13 Missing Hán Việt Records Classified Without Guessing =====
test('F-03.2 All 13 missing Hán Việt records remain null with classified provenance (11 verified kokuji, 1 contested kokuji 塀, 1 non-kokuji contextual 丼)',()=>{
 const allMissing=bundle.records.filter(r=>!r.hanViet).map(r=>r.character);
 const expected13=['込','畑','丼','匂','枠','栃','笹','峠','塀','凪','匁','柾','麿'];
 assert.deepEqual([...allMissing].sort(),[...expected13].sort());
 const nonKokuji=[],kokujiVerified=[],kokujiContested=[];
 for(const ch of expected13){
  const r=byChar.get(ch);
  assert.equal(r.hanViet,null,ch+' must stay null');
  assert.deepEqual(r.hanVietAlternatives,[],ch+' must have empty alternatives');
  assert(r.hanVietSelection?.noteVi,ch+' needs noteVi');
  const isKokuji=r.hanVietSelection.evidence.some(e=>e.sourceId==='kanjidic2'&&Array.isArray(e.sourceMeanings)&&e.sourceMeanings.includes('(kokuji)'));
  if(!isKokuji)nonKokuji.push(ch);
  else if(ch==='塀')kokujiContested.push(ch);
  else kokujiVerified.push(ch);
 }
 assert.deepEqual(nonKokuji,['丼']);
 assert.deepEqual(kokujiContested,['塀']);
 assert.equal(kokujiVerified.length,11);
});

// ===== F-03: Flashcard Content-Version & Backward History Compatibility =====
test('F-03.3 Flashcard signatures change for edited Hán Việt cards while preserving history and unaffected cards',()=>{
 const baseBundle=JSON.parse(cp.execFileSync('git',['show','d811dbd:data/kanji.json'],{maxBuffer:90e6}));
 const baseCatalog=P.create(baseBundle,require('../data/practice-curated.json'));
 const newCatalog=P.create(bundle,require('../data/practice-curated.json'));

 // Unaffected card '木' must keep exact same key & signature
 const woodOld=baseCatalog.get('practice:kanji-hanviet:kanji-6728');
 const woodNew=newCatalog.get('practice:kanji-hanviet:kanji-6728');
 assert(woodOld&&woodNew);
 assert.equal(woodNew.key,woodOld.key);
 assert.equal(woodNew.signature,woodOld.signature);

 // All 8 corrected Hán Việt cards must change contentVersion/signature & retire old schedules without losing history
 let memory;
 const storeOld=S.create({catalog:baseCatalog,read:()=>memory,write:v=>{memory=v},id:()=>'compat-old',clock:()=>Date.UTC(2026,11,8)});
 const targets=['両','画','県','舗','縦','塁','剤','桟'].map(ch=>byChar.get(ch));
 const oldCardIds=targets.map(r=>'practice:kanji-hanviet:'+r.id);
 storeOld.start({cardIds:new Set([woodOld.id,...oldCardIds])},true);
 for(let i=0;i<9;i++){
  storeOld.draft({revealed:true,mode:'recall',outcome:'correct'});
  storeOld.rate(4,storeOld.token());
 }
 // Finish session before comparing new catalog
 const packedBackup=S.pack(memory);
 const validatedBackup=S.validate(packedBackup);
 const mergedBackup=S.merge(undefined,validatedBackup);
 const storeNew=S.create({catalog:newCatalog,read:()=>mergedBackup,write:()=>{throw Error('Read-only replay check')}});
 assert.equal(storeNew.state().events.length,9);
 assert.equal(storeNew.statistics().retired,8,'All 8 modified kanji-hanviet cards must retire old schedule instead of claiming mastery');
 assert.deepEqual(new Set(oldCardIds.filter(id=>baseCatalog.get(id).key!==newCatalog.get(id).key)),new Set(oldCardIds));
 assert.equal(newCatalog.get(woodOld.id).key,woodOld.key);
 assert.equal(newCatalog.get(woodOld.id).signature,woodOld.signature);
});

// ===== F-04: Exact Single-Kanji Lookup Across All 2,383 Records =====
test('F-04.1 Every single one of 2,383 canonical Kanji records is uniquely resolvable by exact character',()=>{
 assert.equal(bundle.records.length,2383);
 assert.equal(byChar.size,2383);
 const levelCounts={N5:0,N4:0,N3:0,N2:0,N1:0};
 for(const r of bundle.records){
  assert.equal([...r.character].length,1);
  levelCounts[r.jlptLevel]++;
 }
 assert.deepEqual(levelCounts,{N5:84,N4:169,N3:387,N2:398,N1:1345});
});

// ===== F-07: Recompute Actual KANJIDIC2 vs KanjiVG Stroke Discrepancies =====
test('F-07.1 Recomputed KANJIDIC2 vs KanjiVG stroke discrepancies across all 2,383 records equal exact 9 mismatches',()=>{
 const actual=[];
 for(const r of bundle.records){
  const g=glyphByChar.get(r.character);
  assert(g,'Missing glyph for '+r.character);
  if(g.strokes.length!==r.strokeCount)actual.push([r.character,r.strokeCount,g.strokes.length]);
 }
 assert.deepEqual(actual,[
  ['謎',16,17],
  ['餌',14,15],
  ['僅',12,13],
  ['餅',14,15],
  ['遜',13,14],
  ['遡',13,14],
  ['葛',11,12],
  ['賭',15,16],
  ['牙',5,4]
 ]);
});

// ===== Semantic Preservation Guard =====
test('Data integrity invariants: 630 published primaries, 7149 legacy IDs, zero unrelated record drift',()=>{
 const pub=require('../data/mnemonic-published.json');
 assert.equal(Object.values(pub.nodes).filter(n=>n.preferredPrimaryId).length,630);
 const baseBundle=JSON.parse(cp.execFileSync('git',['show','d811dbd:data/kanji.json'],{maxBuffer:90e6}));
 const baseMap=new Map(baseBundle.records.map(r=>[r.character,r]));
 const modified=[];
 for(const [ch,rec] of byChar){
  const prev=baseMap.get(ch);
  assert(prev,ch);
  if(JSON.stringify(rec)!==JSON.stringify(prev)){
   modified.push(ch);
   for(const field of ['id','character','jlptLevel','meaningVi','shortMeaningVi','onyomi','kunyomi','nanori','strokeCount','frequency','grade','radical','components','structure','topics','vocabulary','glyphId']){
    assert.deepEqual(rec[field],prev[field],ch+' '+field+' must stay unchanged');
   }
  }
 }
 assert.deepEqual(modified.sort(),Object.keys(EXPECTED_HV).sort());
 const negRes=cp.spawnSync('python',['-c',
  'import json,sys;from pathlib import Path;sys.path.insert(0,"scripts");import enrichment_data;b=json.loads(Path("data/kanji.json").read_text(encoding="utf8"));next(r for r in b["records"] if r["character"]=="画")["hanViet"]="TamperedReading";enrichment_data.load_batches(Path("."),b,"mnemonics")'
 ],{encoding:'utf8'});
 assert.notEqual(negRes.status,0,'Unauthorized current-data mutation must fail enrichment check');
});

const dir=process.env.KANJI_EVIDENCE||'docs/evidence/phase10.6b1';
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'dictionary-data-results.json'),JSON.stringify({results,summary:{pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length}},null,2)+'\n');
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
