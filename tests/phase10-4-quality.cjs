'use strict';
// Data/source preservation regressions. These checks do not accredit linguistic review.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const L=require('../scripts/lexical-engine'),G=require('../scripts/graph-engine'),P=require('../scripts/practice-engine'),S=require('../scripts/practice-store');
const b=require('../data/kanji.json'),corrections=require('../data/editorial-corrections.json'),labels=require('../data/component-labels-curated.json');
const results=[],dir=process.env.KANJI_EVIDENCE||'docs/evidence/phase10.4';
function test(name,fn){try{fn();results.push({name,status:'PASS'});console.log('PASS '+name)}catch(e){results.push({name,status:'FAIL',error:e.stack});console.error('FAIL '+name+': '+e.message);process.exitCode=1}}
function read(file){return JSON.parse(fs.readFileSync(file,'utf8'))}
function stable(v){if(Array.isArray(v))return v.map(stable);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])]));return v}
function digest(v){return crypto.createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')}
function index(rows){return new Map(rows.map(r=>[r.id,r]))}
let original;function baseline(){return original||(original=JSON.parse(cp.execFileSync('git',['show','fa0f365:data/kanji.json'],{maxBuffer:80e6})))}
const senses=b.lexicon.entries.flatMap(e=>e.senses),senseById=index(senses),nodeById=index(b.records),lex=L.create(b);
function exact(word,kana){const row=lex.search({query:word,limit:100}).rows.find(r=>r.form.spelling===word&&(!kana||r.form.reading===kana));assert(row,'Missing exact form '+word+'/'+(kana||''));return row}

test('Semantic corrections bind exact before/after values and retain recoverable prior interpretations',()=>{
 assert.equal(corrections.independentHumanReview,false);assert.equal(corrections.reviewStatus,'llm-source-review-human-review-pending');
 assert.equal(corrections.sha256,digest({kanji:corrections.kanji,senses:corrections.senses}));assert.equal(corrections.kanji.length,5);assert.equal(corrections.senses.length,5);
 const oldNodes=index(baseline().records),oldSenses=index(baseline().lexicon.entries.flatMap(e=>e.senses)),seen=new Set();
 for(const [kind,rows,now,old] of [['kanji',corrections.kanji,nodeById,oldNodes],['sense',corrections.senses,senseById,oldSenses]])for(const row of rows){
  assert(!seen.has(row.id));seen.add(row.id);const n=now.get(row.id),previous=old.get(row.id);assert(n&&previous,row.id);const meta=n.semanticCorrection;assert(meta,row.id);
  assert.deepEqual(meta.input,row);assert.equal(meta.path,'data/editorial-corrections.json#'+row.id);assert.equal(meta.sha256,corrections.sha256);assert.equal(meta.reviewStatus,corrections.reviewStatus);
  assert(row.reasonVi&&row.evidence.length);assert(row.evidence.every(e=>e.url.startsWith('https://')&&e.locator&&e.version&&e.rights&&e.checkedFactVi));
  for(const [key,value] of Object.entries(row.before)){assert.deepEqual(previous[key],value,row.id+' prior '+key);assert.deepEqual(meta.previousFields[key],value)}
  for(const [key,value] of Object.entries(row.after))assert.deepEqual(n[key],value,row.id+' revised '+key);
  if(kind==='kanji'){
   assert.deepEqual(meta.previousFields.meaningNotes,previous.meaningNotes);assert.deepEqual(n.meaningEn,previous.meaningEn);
   const notes={...n.meaningNotes};delete notes.additionalCorrectionEvidence;
   for(const key of ['commonVi','extendedVi','rareVi'])notes[key]=meta.previousFields.meaningNotes[key];
   assert.deepEqual(notes,previous.meaningNotes);assert.deepEqual(n.meaningNotes.additionalCorrectionEvidence,row.evidence);
  }else{const recover={...n,...meta.previousFields};delete recover.semanticCorrection;assert.deepEqual(recover,previous)}
 }
 assert.equal(b.records.filter(n=>n.semanticCorrection).length,5);assert.equal(senses.filter(n=>n.semanticCorrection).length,5);
});

test('Pinned Japanese glosses, whole-word forms and canonical glyph occurrences survive the quality pass',()=>{
 const old=baseline(),current=index(b.lexicon.entries);assert.equal(b.sources.kanjidic2.sha256Xml,old.sources.kanjidic2.sha256Xml);
 assert.deepEqual(b.graph,old.graph);assert.equal(b.records.length,old.records.length);
 for(const r of old.records){const n=nodeById.get(r.id);for(const key of ['character','glyphId','components','structure','onyomi','kunyomi','nanori','readingTransformations','meaningEn'])assert.deepEqual(n[key],r[key],r.id+' '+key)}
 for(const e of old.lexicon.entries){const n=current.get(e.id);assert(n,e.id);assert.equal(n.sourceVersion,e.sourceVersion);assert.deepEqual(n.combinations.map(f=>f.id),e.combinations.map(f=>f.id));
  for(const f of e.combinations){const next=n.combinations.find(c=>c.id===f.id);assert.deepEqual(Object.keys(next).filter(k=>k!=='hanVietContext').sort(),Object.keys(f).filter(k=>k!=='hanVietContext').sort());for(const [key,value] of Object.entries(f))if(key!=='hanVietContext')assert.deepEqual(next[key],value,f.id+' '+key);
   if(f.hanVietContext){assert(next.hanVietContext);for(const [key,value] of Object.entries(f.hanVietContext))if(!['evidence','noteVi'].includes(key))assert.deepEqual(next.hanVietContext[key],value,f.id+' retained context '+key);assert(f.hanVietContext.evidence.every(ref=>next.hanVietContext.evidence.some(now=>JSON.stringify(now)===JSON.stringify(ref))))}
  }
  for(const s of e.senses){const now=senseById.get(s.id);for(const [key,value] of Object.entries(s))if(!['meaningVi','reviewStatus','editorialSource','semanticCorrection'].includes(key))assert.deepEqual(now[key],value,s.id+' '+key)}
 }
});

test('All 70 previously empty components have exact reviewed labels or explicit evidence gaps',()=>{
 const old=index(baseline().componentNodes),current=index(b.componentNodes),expected=baseline().componentNodes.filter(n=>n.kind==='component'&&!n.shortMeaningVi).map(n=>n.id).sort();
 assert.equal(expected.length,70);assert.equal(labels.records.length,48);assert.equal(labels.unresolved.length,22);assert.equal(labels.sha256,digest(labels.records));
 assert.deepEqual([...labels.records,...labels.unresolved].map(r=>r.nodeId).sort(),expected);
 assert.equal(labels.records.filter(r=>r.meaningRole==='dictionary-character-meaning').length,37);assert.equal(labels.records.filter(r=>r.meaningRole==='encoded-radical-reference').length,11);
 const graph=G.createEngine(b);let radicalReferences=0;
 for(const row of labels.records){
  const n=current.get(row.nodeId),prior=old.get(row.nodeId);assert.equal(n.kind,'component');assert.equal(n.character,row.character);assert.equal(n.shortMeaningVi,row.meaningVi);assert(row.scopeVi&&row.evidence.length);
  const meta=n.externalLabelEditorial;assert(meta);assert.deepEqual(meta.input,row);assert.deepEqual(meta.previousFields,{shortMeaningVi:null});assert.equal(meta.sha256,labels.sha256);assert.equal(meta.path,'data/component-labels-curated.json#'+n.id);
  const restored={...n,shortMeaningVi:meta.previousFields.shortMeaningVi};delete restored.externalLabelEditorial;
  // Han Viet has a separate audit and may change; labels cannot transfer any physical facts.
  for(const key of Object.keys(prior).filter(k=>!['hanViet','hanVietAlternatives','hanVietSelection','validationStatus'].includes(k)))assert.deepEqual(restored[key],prior[key],n.id+' '+key);
  if(row.meaningRole==='dictionary-character-meaning')assert.deepEqual(row.identity,{kind:'exact-literal',literal:n.character});
  else{assert.equal(row.identity.literal,n.character);assert.equal(row.identity.unicodeVersion,'17.0.0');assert.equal(row.identity.definitionSha256,digest(row.identity.definitionInput));assert(row.meaningVi.startsWith('Dạng bộ '));const knowledge=graph.knowledge(n.id);if(knowledge.meaningRole==='radical-reference'){assert.equal(knowledge.meaningVi,row.meaningVi);radicalReferences++}else assert.equal(knowledge.meaningRole,'radical')}
 }
 assert(radicalReferences>0,'Encoded references without a sourced graph radical edge must remain qualified');
 for(const gap of labels.unresolved){const n=current.get(gap.nodeId);assert.equal(n.shortMeaningVi,null);assert(!n.externalLabelEditorial);assert.equal(n.character,gap.character);assert(gap.reasonVi&&gap.evidence.length)}
 for(const n of b.componentNodes.filter(n=>['fragment','variant'].includes(n.kind))){assert(!n.externalLabelEditorial,n.id);if(n.kind==='fragment')assert.equal(graph.knowledge(n.id).meaningVi,null,n.id)}
 assert(!labels.records.some(r=>r.character==='⺕'),'Ambiguous hand/snout identity stays a gap');
});

test('Completion counts reflect actual Vietnamese senses, authored tips and populated topic memberships',()=>{
 const coverage=read('data/enrichment-coverage.json');assert.equal(senses.length,6892);assert(senses.every(s=>s.meaningVi.length&&s.meaningVi.every(v=>typeof v==='string'&&v.trim()&&!v.includes('\ufffd'))));
 assert.equal(coverage.vocabulary.withVietnamese,6892);assert.deepEqual(coverage.vocabulary.missingVietnamese,[]);assert.equal(b.records.length,2383);assert(b.records.every(r=>r.meaningVi.length&&r.shortMeaningVi&&r.topics.length));
 const html=fs.readFileSync('Kanji_N5-N1_Workspace.html','utf8'),match=html.match(/<script type="application\/json" id="mnemonicVariantsDataset">([^]*?)<\/script>/);assert(match,'Actual offline artifact contains authored mnemonic dataset');const m=JSON.parse(match[1]),ids=new Set();
 assert.equal(Object.keys(m.records).length,2383);for(const n of b.records){const r=m.records[n.id];assert(r,n.id);assert.equal(r.historicalEtymology,false);assert.equal(r.variants.length,3);for(const v of r.variants){assert(v.textVi.trim());assert(!ids.has(v.id));ids.add(v.id)}}assert.equal(ids.size,7149);
 assert.equal(coverage.mnemonics.coveredKanji,2383);assert.equal(coverage.mnemonics.variants,7149);assert.deepEqual(coverage.mnemonics.missingKanji,[]);
 for(const level of ['N5','N4','N3','N2','N1']){const rows=b.records.filter(r=>r.jlptLevel===level);assert.equal(coverage.topics[level].withTopic,rows.length);assert(rows.every(r=>r.topics.length),level)}
 assert.equal(coverage.independentHumanLinguisticReview,false);
});

test('Han Viet corrections respect Japanese contexts and preserve unsplit irregular readings',()=>{
 for(const patch of Object.values(read('data/hanviet-curated.json').records))for(const ref of patch.evidence.filter(e=>e.sourceId==='kanjidic2'&&e.sourceReadings)){
  assert.deepEqual(ref.sourceReadings,[...new Set(ref.sourceReadings.map(v=>v.normalize('NFC')))]);
  if(ref.sourceReadingsOriginal){assert.deepEqual(ref.sourceReadings,[...new Set(ref.sourceReadingsOriginal.map(v=>v.normalize('NFC')))]);assert(ref.sourceReadingsTransformation)}
 }
 for(const [character,hv] of [['予','Dự'],['剖','Phẫu'],['陥','Hãm'],['巣','Sào'],['剝','Bác'],['𠮟','Sất']]){const n=b.records.find(r=>r.character===character);assert(n,character);assert.equal(n.hanViet,hv);assert(n.hanVietSelection?.evidence.length,character)}
 for(const [word,hv] of [['校長','Hiệu trưởng'],['重複','Trùng phức'],['楽器','Nhạc khí'],['首相','Thủ tướng'],['判断','Phán đoán'],['比率','Tỉ suất']])assert.equal(lex.wordLearning(exact(word).form.id).hanViet,hv,word);
 for(const [word,kana] of [['今日','きょう'],['大人','おとな'],['明日','あした']]){const model=lex.wordLearning(exact(word,kana).form.id);assert.equal(model.row.form.reading,kana);assert(model.parts.every(p=>p.dictionaryReading===null&&p.surfaceReading===null),word)}
 assert.deepEqual(lex.wordLearning(exact('動物園','どうぶつえん').form.id).row.meaningVi,['Vườn thú']);
});

test('Separate LLM review reports enumerate the complete old and new knowledge scope without claiming human review',()=>{
 const folder='data/reviews/phase104/',global=read(folder+'global-review.json'),inherited=read(folder+'vocab-even-cross-review.json'),lexical=read(folder+'quality-lexical-review.json');
 for(const report of [global,inherited,lexical])assert.equal(report.independentHumanReview,false);
 assert.equal(global.canonicalPrimaryScreening.count,2383);assert.deepEqual(global.canonicalPrimaryScreening.ids.slice().sort(),b.records.map(n=>n.id).sort());
 assert.deepEqual(inherited.canonicalReviewed.map(r=>r.id).sort(),b.records.map(n=>n.id).sort());
 const reviewedSenses=[...inherited.lexicalReviewed,...lexical.reviewed].map(r=>r.id);assert.equal(new Set(reviewedSenses).size,6892);assert.equal(reviewedSenses.length,6892);assert.deepEqual(reviewedSenses.sort(),senses.map(s=>s.id).sort());
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(folder+lexical.inheritedReport)).digest('hex'),lexical.inheritedReportSha256);
 const risks=['hanviet-risk-0-review.json','hanviet-risk-1-review.json'].map(file=>read(folder+file)),riskIds=risks.flatMap(r=>r.records.map(n=>n.id));assert.equal(riskIds.length,356);assert.equal(new Set(riskIds).size,356);assert.equal(global.polyphonicDetailedReviews,356);assert(riskIds.every(id=>nodeById.has(id)));
 const formIds=new Set(b.lexicon.entries.flatMap(e=>e.combinations.map(f=>f.id)));assert.equal(global.polyphonicWordForms.complete,true);assert.equal(global.polyphonicWordForms.count,2247);assert.equal(global.polyphonicWordForms.reviewedFormIds.length,2247);assert.equal(new Set(global.polyphonicWordForms.reviewedFormIds).size,2247);assert(global.polyphonicWordForms.reviewedFormIds.every(id=>formIds.has(id)));
 const wordReports=['hanviet-word-root-review.json','hanviet-word-odd-review.json','hanviet-word-even-review.json','hanviet-word-extra-review.json'].map(file=>read(folder+file));assert(wordReports.every(r=>r.independentHumanReview===false));assert.deepEqual([...new Set(wordReports.flatMap(r=>r.reviewedFormIds))].sort(),global.polyphonicWordForms.reviewedFormIds.slice().sort());
 for(const ref of global.wordReviewReports)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(ref.path)).digest('hex'),ref.sha256);
 const oldTips=read(folder+'mnemonic-baseline-cross-review.json'),newTips=read(folder+'mnemonic-cross-review.json'),legacy=read('data/mnemonics-legacy-review.json');
 assert.equal(oldTips.reviewedBatches.length,10);assert.equal(oldTips.reviewedCharacters.length,500);assert.equal(oldTips.summary.reviewedTips,1500);assert.equal(oldTips.flags.length,13);
 assert.equal(newTips.reviewedPackets.length,45);assert.equal(newTips.reviewedCharacters.length,1792);assert.equal(newTips.summary.reviewedTips,5376);assert.equal(newTips.flags.length,68);assert.equal(legacy.reviewedVariants.length,273);
 assert([oldTips,newTips,legacy].every(r=>r.independentHumanReview===false));
 const reviewedCharacters=[...oldTips.reviewedCharacters,...newTips.reviewedCharacters].map(r=>r.character),legacyCharacters=[...new Set(legacy.reviewedVariants.map(v=>v.character))];
 assert.equal(legacyCharacters.length,91);assert.deepEqual([...reviewedCharacters,...legacyCharacters].sort(),b.records.map(r=>r.character).sort());
 const componentReport=read(folder+'component-final-review.json');assert.equal(componentReport.independentHumanReview,false);assert.equal(componentReport.records.length,58);assert.equal(componentReport.records.filter(r=>r.status==='dictionary-backed-candidate').length,37);
});

test('Reviewed source revisions preserve protected facts and bind changed inputs to accepted checkpoint histories',()=>{
 const ledger=read('data/enrichment-source-reviews.json'),manifest=read('data/enrichment-manifest.json'),checkpoints=read('data/enrichment-checkpoints.json');
 assert.equal(ledger.independentHumanReview,false);assert(ledger.reviews.length>0);const seen=new Set();
 for(const review of ledger.reviews){
  assert(!seen.has(review.batchId));seen.add(review.batchId);const batch=manifest.batches.find(r=>r.id===review.batchId);assert(batch,review.batchId);assert.equal(review.kind,batch.kind);assert.equal(review.inputSha256,batch.inputSha256);assert.notEqual(review.previousInputSha256,review.inputSha256);assert.equal(review.independentHumanReview,false);assert(review.reasonVi&&review.references.length&&review.affectedRows.length);
  const targets=new Set();for(const change of review.affectedRows){assert(!targets.has(change.target));targets.add(change.target);const keys=new Set([...Object.keys(change.before),...Object.keys(change.after)]),changed=[...keys].filter(k=>JSON.stringify(change.before[k])!==JSON.stringify(change.after[k]));assert.deepEqual(changed.sort(),change.changedFields.slice().sort());assert(changed.length&&changed.every(k=>['meaningVi','hanViet'].includes(k)));for(const key of keys)if(!changed.includes(key))assert.deepEqual(change.before[key],change.after[key]);}
  const checkpoint=checkpoints.checkpoints.find(r=>r.batchId===review.batchId);if(checkpoint){assert.equal(checkpoint.canonicalSourceInputSha256,review.inputSha256);assert.equal(checkpoint.previousCanonicalSourceInputSha256,review.previousInputSha256);assert(checkpoint.sourceRevisionReview.includes(review.batchId))}
 }
});

test('Changed semantic answers retire only the old card schedule and preserve exact recoverable FSRS history',()=>{
 const prior=structuredClone(b),row=corrections.senses[0],oldSense=prior.lexicon.entries.flatMap(e=>e.senses).find(s=>s.id===row.id);assert(oldSense);oldSense.meaningVi=structuredClone(row.before.meaningVi);delete oldSense.semanticCorrection;
 const curated=require('../data/practice-curated.json'),before=P.create(prior,curated),after=P.create(b,curated),card=before.ready().cards.find(c=>c.type==='word-meaning'&&c.context.senseId===row.id);assert(card);assert.notEqual(after.get(card.id).key,card.key);assert.deepEqual(after.get(card.id).answers,row.after.meaningVi);
 const stable=before.ready().cards.find(c=>c.type==='guided-trace');assert(stable);assert.equal(after.get(stable.id).key,stable.key);
 for(const [selected,retired] of [[card,1],[stable,0]]){
  let memory;const store=S.create({catalog:before,read:()=>memory,write:v=>memory=v,id:()=> 'quality-fixture',clock:()=>Date.UTC(2026,11,4)});store.start({cardIds:new Set([selected.id])},true);store.draft({revealed:true});store.rate(3,store.token());
  const snapshot=structuredClone(memory),restored=S.create({catalog:after,read:()=>memory,write:()=>{throw Error('Restoration must not implicitly rewrite progress')}});assert.equal(restored.statistics().retired,retired);assert.deepEqual(restored.state().cards,snapshot.cards);assert.deepEqual(restored.state().events,snapshot.events);assert.deepEqual(memory,snapshot);
 }
});

test('Editorial loaders reject malformed summaries, unsupported fields and protected-key drift',()=>{
 const result=cp.spawnSync(process.env.KANJI_PYTHON||'python',['tests/phase10-4-validator.py'],{encoding:'utf8',env:{...process.env,PYTHONIOENCODING:'utf-8'}});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);assert(result.stdout.includes('PASS: Phase 10.4 synthetic validator regressions'));
});

fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'quality-data.json'),JSON.stringify({results,reviewScope:'Automated source binding, coverage and preservation regressions; independent human linguistic review is not claimed'},null,2)+'\n');
