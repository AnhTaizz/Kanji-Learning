'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),cp=require('child_process'),crypto=require('crypto'),L=require('../scripts/lexical-engine'),P=require('../scripts/practice-engine'),S=require('../scripts/practice-store'),b=require('../data/kanji.json');
const results=[],dir=process.env.KANJI_EVIDENCE||'docs/evidence/phase10.4';
function test(name,fn){try{fn();results.push({name,status:'PASS'});console.log('PASS '+name)}catch(e){results.push({name,status:'FAIL',error:e.stack});console.error('FAIL '+name+': '+e.message);process.exitCode=1}}
const engine=L.create(b),manifest=require('../data/enrichment-manifest.json'),curation=require('../data/hanviet-curated.json');
const exact=(word,kana)=>engine.search({query:word,limit:100}).rows.find(r=>r.form.spelling===word&&(!kana||r.form.reading===kana));
test('Contextual Hán Việt selections are canonical, evidence-backed and propagated without changing physical identities',()=>{
 for(const r of b.records.filter(r=>curation.records[r.character])){const patch=curation.records[r.character];assert.equal(r.hanViet,patch.primary,r.character);assert.deepEqual(r.hanVietSelection.evidence,patch.evidence);assert(patch.evidence.some(e=>e.sourceId==='kanjidic2'&&e.version===b.sources.kanjidic2.sha256Xml));}
 assert.equal(b.records.find(r=>r.character==='会').hanViet,'Hội');assert(b.records.find(r=>r.character==='会').hanVietAlternatives.includes('Cối'));
 for(const [ch,hv] of [['着','Trước'],['戦','Chiến'],['伝','Truyền'],['払','Phất'],['鶏','Kê'],['容','Dung']])assert.equal(b.records.find(r=>r.character===ch).hanViet,hv);
 for(const [ch,hv] of [['侖','Luân'],['聶','Nhiếp'],['劦','Hiệp'],['并','Tịnh'],['卅','Tạp']])assert.equal(b.componentNodes.find(r=>r.character===ch&&r.kind==='component').hanViet,hv);
 assert(!b.records.find(r=>r.character==='着').hanVietAlternatives.includes('Khán'));
 for(const ch of ['畑','込','枠']){const r=b.records.find(r=>r.character===ch);assert.equal(r.hanViet,null);assert.deepEqual(r.hanVietAlternatives,[]);assert(r.hanVietSelection.previousPrimary);assert(r.validationStatus.missingFields.includes('hanViet'));}
 for(const [word,hv] of [['会員','Hội viên'],['会議','Hội nghị'],['会社','Hội xã'],['社会','Xã hội'],['宴会','Yến hội'],['銀行','Ngân hàng'],['音楽','Âm nhạc']]){assert(exact(word),word);assert.equal(engine.wordLearning(exact(word).form.id).hanViet,hv,word);}
 assert(exact('会社').meaningVi.includes('Công ty'));assert(engine.search({query:'hội xã',limit:100}).rows.some(r=>r.form.spelling==='会社'));
 for(const [word,kana] of [['今日','きょう'],['大人','おとな'],['明日','あした']])assert(engine.wordLearning(exact(word,kana).form.id).parts.every(p=>p.dictionaryReading===null));
});
test('Authored batch checksums, IDs and generated coverage agree with actual Vietnamese senses',()=>{
 let count=0;const seen=new Set();for(const batch of manifest.batches){const raw=fs.readFileSync(batch.path,'utf8').replace(/\r\n/g,'\n');assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),batch.sha256);const lines=raw.trimEnd().split('\n');assert.equal(lines.length-1,batch.rows);if(batch.kind==='vocabulary')for(const line of lines.slice(1)){const [id,meaning]=line.split('\t');assert(!seen.has(id));seen.add(id);const sense=b.lexicon.entries.flatMap(e=>e.senses).find(s=>s.id===id);assert.deepEqual(sense.meaningVi,[meaning]);assert.equal(sense.reviewStatus,'llm-editorial-review-human-review-pending');count++;}}
 const coverage=require('../data/enrichment-coverage.json'),senses=b.lexicon.entries.flatMap(e=>e.senses);assert.equal(coverage.vocabulary.newAuthored,count);assert.equal(coverage.vocabulary.withVietnamese,senses.filter(s=>s.meaningVi.length).length);assert.deepEqual(coverage.vocabulary.missingVietnamese,senses.filter(s=>!s.meaningVi.length).map(s=>s.id));assert.equal(coverage.independentHumanLinguisticReview,false);
 const audit=require('../data/hanviet-audit.json');assert.equal(audit.rows.length,2383+214+b.componentNodes.length);assert.equal(new Set(b.radicals.map(r=>r.number)).size,214);
});
test('All shipped mnemonic variants have stable unique IDs; legacy review retains old prose and all 273 identities',()=>{
 const html=fs.readFileSync('Kanji_N5-N1_Workspace.html','utf8'),m=JSON.parse(html.match(/<script type="application\/json" id="mnemonicVariantsDataset">([^]*?)<\/script>/)[1]);const ids=[];
 for(const [id,r] of Object.entries(m.records)){assert.equal(r.variants.length,3);assert.equal(r.historicalEtymology,false);assert.equal(new Set(r.variants.map(v=>v.textVi)).size,3);for(const v of r.variants){assert.equal(v.id,id+':mnemonic:'+v.kind);ids.push(v.id)}}assert.equal(new Set(ids).size,ids.length);
 const coverage=require('../data/enrichment-coverage.json');assert.equal(ids.length,coverage.mnemonics.variants);assert.equal(Object.keys(m.records).length,coverage.mnemonics.coveredKanji);
 const review=require('../data/mnemonics-legacy-review.json');assert.equal(review.reviewedVariants.length,273);assert(review.changes.every(c=>c.previousTextVi&&c.textVi&&c.previousTextVi!==c.textVi));assert.equal(review.independentHumanReview,false);
 const revisions=require('../data/enrichment-revisions.json');assert.equal(revisions.independentHumanReview,false);for(const r of revisions.revisions){const batch=manifest.batches.find(b=>b.id===r.batchId);assert(batch);assert.equal(r.sha256,batch.sha256);assert.notEqual(r.previousSha256,r.sha256);assert(r.previousTextVi&&r.previousTextVi!==r.textVi&&r.reasonVi);const lines=fs.readFileSync(batch.path,'utf8').trimEnd().split(/\r?\n/).map(l=>l.split('\t')),column=lines[0].indexOf(r.field),row=lines.find(l=>l[0]===(r.character||r.nodeId));assert.equal(row[column],r.textVi);}
});
test('Radical/component labels keep exact dictionary input, exclude fragments and match authored checkpoints',()=>{
 const nodes=new Map([...b.radicals,...b.componentNodes].map(n=>[n.id,n]));let count=0;
 for(const batch of manifest.batches.filter(b=>b.kind==='labels'))for(const line of fs.readFileSync(batch.path,'utf8').trimEnd().split(/\r?\n/).slice(1)){
  const [id,text]=line.split('\t'),n=nodes.get(id);assert(n.number||n.kind==='component');assert.equal(n[n.number?'meaningVi':'shortMeaningVi'],text);assert.equal(n.labelEditorial.input.sourceVersion,b.sources.kanjidic2.sha256Xml);assert.equal(n.labelEditorial.input.locator,'KANJIDIC2#'+n.character);count++;
 }assert.equal([...nodes.values()].filter(n=>n.labelEditorial).length,count);assert([...nodes.values()].filter(n=>['fragment','variant'].includes(n.kind)).every(n=>!n.labelEditorial));
});
test('Authored topics use existing taxonomy, preserve earlier memberships and retain source-grounded editorial reasons',()=>{
 const groups=new Set(b.classificationGroups.filter(g=>g.dimension==='topic').map(g=>g.id));
 for(const batch of manifest.batches.filter(b=>b.kind==='topics'))for(const line of fs.readFileSync(batch.path,'utf8').trimEnd().split(/\r?\n/).slice(1)){
  const [ch,ids,reason]=line.split('\t'),r=b.records.find(r=>r.character===ch);assert(r);assert.equal(r.topicEditorial.reasonVi,reason);assert.deepEqual(r.topicEditorial.topics,ids.split(';'));assert(ids.split(';').every(id=>groups.has(id)&&r.topics.includes(id)));assert(r.topicEditorial.previousFields.topics.every(id=>r.topics.includes(id)));
 }const coverage=require('../data/enrichment-coverage.json');for(const level of Object.keys(coverage.topics))assert.equal(coverage.topics[level].withTopic,b.records.filter(r=>r.jlptLevel===level&&r.topics.length).length);
});
test('Corrected Hán Việt retires the affected schedule; unchanged tracing retains its exact key and stored history',()=>{
 const old=JSON.parse(cp.execFileSync('git',['show',manifest.baseline+':data/kanji.json'],{maxBuffer:50e6})),curated=require('../data/practice-curated.json'),before=P.create(old,curated),after=P.create(b,curated);
 for(const type of ['builder-copy','stroke-order','guided-trace'])for(const c of before.ready().cards.filter(c=>c.type===type)){const next=after.get(c.id);assert(next);assert.equal(next.key,c.key,c.id);assert.deepEqual(after.prompt(next),before.prompt(c));assert.deepEqual(next.answers,c.answers);assert.deepEqual(next.evidence,c.evidence);}
 for(const type of ['kanji-hanviet','guided-trace']){const id='practice:'+type+':kanji-4F1A',card=before.get(id);assert(card);let memory;const store=S.create({catalog:before,read:()=>memory,write:v=>memory=v,id:()=> 'phase104-fixture',clock:()=>Date.UTC(2026,11,2)});store.start({cardIds:new Set([id])},true);store.draft({revealed:true});store.rate(3,store.token());const next=S.create({catalog:after,read:()=>memory,write:()=>{throw Error('No implicit write')}});assert.deepEqual(next.state().cards,memory.cards);assert.deepEqual(next.state().events,memory.events);assert.equal(next.statistics().retired,type==='kanji-hanviet'?1:0);if(type==='kanji-hanviet')assert.notEqual(after.get(id).key,card.key);}
});
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/phase10-4-data.json',JSON.stringify({results,reviewScope:'Structural and source preservation checks; no independent human linguistic review'},null,2)+'\n');
