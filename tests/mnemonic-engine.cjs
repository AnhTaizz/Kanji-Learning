'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const M=require('../scripts/mnemonic-engine'),G=require('../scripts/graph-engine'),b=require('../data/kanji.json');
const html=fs.readFileSync('Kanji_N5-N1_Workspace.html','utf8'),legacy=JSON.parse(html.match(/<script type="application\/json" id="mnemonicVariantsDataset">(.*?)<\/script>/s)[1]);
const publicData=require('../data/mnemonic-published.json'),catalog=require('../data/mnemonic-catalog.json'),pack=require('../data/mnemonic-engine-curated.json');
const clone=v=>JSON.parse(JSON.stringify(v)),graph=G.createEngine(b),engine=M.create({legacy,published:publicData,bundle:b,graph}),results=[];
function test(name,run){run();results.push({name,status:'PASS'});console.log('PASS '+name)}
function approvedFixture(){
 const item=clone(pack.items.find(i=>i.nodeId==='kanji-4F11'));item.review={...item.review,status:'approved',authority:'owner',reviewer:'SYNTHETIC FIXTURE',decisionRef:'test only'};
 item.shapeReview={...item.shapeReview,status:'accepted',authority:'owner',reviewer:'SYNTHETIC FIXTURE',decisionRef:'shape fixture only'};
 const published={schemaVersion:1,catalogVersion:'test',nodes:{[item.nodeId]:{nodeId:item.nodeId,legacyOrder:legacy.records[item.nodeId].variants.map(v=>v.id),preferredPrimaryId:item.id,optionalHintIds:[]}},items:{[item.id]:item},sources:Object.fromEntries(item.sourceRefs.map(r=>[r.sourceId,catalog.sources[r.sourceId]]))};
 return {item,published,e:M.create({legacy,published,bundle:b,graph})};
}
test('Every one of 7149 legacy IDs and frozen indices resolves its exact original text',()=>{
 let n=0;for(const [nid,row] of Object.entries(legacy.records))row.variants.forEach((v,index)=>{
  assert.equal(engine.resolve(nid,{selectedMnemonicId:v.id,selectedMnemonicIndex:99}).current.textVi,v.textVi);
  assert.equal(engine.resolve(nid,{selectedMnemonicIndex:index}).current.id,v.id);n++;
 });assert.equal(n,7149);
});
test('Actual owner-approved pack defaults all 6 first-pack + 20 N5 B1 + 59 N5 B2-4 + 164 N4 B1-5 + 381 N3 B1-8 primaries (83 N5 + 166 N4 + 381 N3) and preserves legacy/unapproved choices',()=>{
 const firstSix=new Set(['休','聞','読','明','問','本']);
 const batchOne=new Set(['日','木','人','月','山','火','川','水','中','見','男','名','国','天','分','東','時','間','校','話']);
 const b24=require('../docs/evidence/phase10.5d1/n5-batches24-approved/approval-record.json').approved.map(r=>r.character);
 const n4b15=require('../docs/evidence/phase10.5d2/n4-batches15-approved/approval-record.json').approved.map(r=>r.character);
 const n3b18=require('../docs/evidence/phase10.5d3/n3-batches18-approved/approval-record.json').approved.map(r=>r.character);
 const approved=new Set([...firstSix,...batchOne,...b24,...n4b15,...n3b18]);
 assert.equal(approved.size,630);
 assert.equal(publicData.catalogVersion,'10.5d3-n3-batch8-approved');
 assert.equal(Object.keys(publicData.items).length,630);
 assert.equal(Object.keys(publicData.nodes).length,630);
 for(const nid of ['kanji-98F2','kanji-98EF','kanji-9CE5','kanji-7121','kanji-8868','kanji-98DB','kanji-99AC','kanji-5E2B','kanji-821E','kanji-50C5'])assert(!(nid in publicData.nodes));
 const levels={};
 for(const n of b.records){
  const current=engine.project(n.id,{}).current;
  if(approved.has(n.character)){
   levels[n.jlptLevel]=(levels[n.jlptLevel]||0)+1;
   assert.equal(current.id,publicData.nodes[n.id].preferredPrimaryId);assert.equal(current.review.authority,'owner');assert.equal(current.shapeReview.status,'accepted');assert.equal(current.revision,2);assert(engine.provenance(current.id).every(s=>s.attribution&&s.license));
  }
  else assert.equal(current.id,legacy.records[n.id].variants[0].id);
 }
 assert.deepEqual(levels,{N3:381,N4:166,N5:83});
 assert.deepEqual(publicData.archive,{});
});
test('Personal and explicit legacy choices outrank a synthetic approved new default without mutation',()=>{
 const {item,e}=approvedFixture(),nid=item.nodeId,old=legacy.records[nid].variants;
 assert.equal(e.project(nid,{}).current.id,item.id);
 const record={selectedMnemonicId:old[2].id,selectedMnemonicIndex:0,personalMnemonicVi:' Mẹo cá nhân ',mnemonicHistoryVi:['cũ'],note:'note',future:{x:[1,2]},events:[{rating:3}],archive:{future:true}},saved=clone(record);
 assert.equal(e.resolve(nid,record).reason,'personal');assert.equal(e.project(nid,record).current.id,old[2].id);
 assert.equal(e.project(nid,{selectedMnemonicIndex:1}).current.id,old[1].id);assert.deepEqual(record,saved);
 const selected=e.choose(nid,3,record);assert.equal(selected.selectedMnemonicId,item.id);assert.equal(selected.selectedMnemonicIndex,record.selectedMnemonicIndex);
 for(const k of ['personalMnemonicVi','mnemonicHistoryVi','note','future','events','archive'])assert.deepEqual(selected[k],record[k]);
});
test('Unresolved IDs/indices remain recoverable; a known legacy index is never mapped through a new list',()=>{
 const {e,item}=approvedFixture(),nid=item.nodeId,record={selectedMnemonicId:'unknown-future-id',selectedMnemonicIndex:2,future:'untouched'};
 assert.equal(e.project(nid,record).current.id,legacy.records[nid].variants[2].id);assert(e.project(nid,record).recoverable);
 assert.equal(e.project(nid,{selectedMnemonicId:'unknown-future-id'}).reason,'unresolved-explicit-selection');
 assert.equal(e.project(nid,{selectedMnemonicIndex:999}).current.id,null);assert.equal(record.selectedMnemonicId,'unknown-future-id');
});
test('Candidate, reference-only license, changed legacy order and meaning-only primary are rejected',()=>{
 const {published,item}=approvedFixture();
 for(const change of [p=>p.items[item.id].review.status='candidate',p=>p.sources[item.sourceRefs[0].sourceId].redistributable=false,p=>p.nodes[item.nodeId].legacyOrder.reverse(),p=>p.items[item.id].classification='meaning-hint']){
  const p=clone(published);change(p);assert.throws(()=>M.create({legacy,published:p,bundle:b,graph}));
 }
});
test('Resolver preserves repeated source occurrences, partial gaps, variants and supplementary Unicode',()=>{
 const r=engine.resolver,forest=r.dossier('kanji-68EE'),wood=forest.components.filter(o=>o.character==='木');assert.equal(wood.length,3);assert.equal(new Set(wood.map(o=>o.occurrenceId)).size,3);
 const rest=r.dossier('kanji-4F11');assert(rest.components.some(o=>o.character==='亻'&&o.variant));
 assert.equal(r.dossier('kanji-20B9F').character,'𠮟');assert(rest.components.every(o=>o.semanticRole===null&&o.phoneticRole===null&&o.etymology===null));
 const partial=[...graph.occurrences.values()].find(o=>o.partial||o.incompleteParts||o.selfElementSubset),p=r.dossier(partial.id);assert(p.targetPartial);assert.deepEqual(p.meaningVi,[]);assert.equal(p.glyphId,partial.contextId);
 const known=new Set([wood[0].physicalNodeId]);assert(r.dossier('kanji-68EE',{knownNodeIds:known}).components.filter(o=>o.character==='木').every(o=>o.familiarity==='learner-reported'));
 assert(r.dossier('kanji-68EE').components.every(o=>o.familiarity==='unknown'));
});
test('Python build resolver and offline runtime dossiers agree across all 253 scoped glyphs and context fixtures',()=>{
 const ids=b.records.filter(n=>['N5','N4'].includes(n.jlptLevel)).map(n=>n.id);
 ids.push('kanji-68EE','kanji-690D','kanji-20B9F',[...graph.occurrences.values()].find(o=>o.partial||o.incompleteParts||o.selfElementSubset).id);
 const code="import sys,json;sys.path.insert(0,'scripts');from mnemonic_catalog import Resolver; b=json.load(open('data/kanji.json',encoding='utf8'));r=Resolver(b);print(json.dumps([r.dossier(i) for i in json.loads(sys.stdin.read())],ensure_ascii=False))";
 const expected=JSON.parse(cp.execFileSync('python',['-c',code],{cwd:process.cwd(),input:JSON.stringify(ids),encoding:'utf8',maxBuffer:48*1024*1024,env:{...process.env,PYTHONIOENCODING:'utf-8'}}));
 assert.deepEqual(ids.map(n=>engine.resolver.dossier(n)),expected);
});
test('A primary X remains resolvable from the publication archive after B replaces it with Y',()=>{
 const f=JSON.parse(cp.execFileSync('python',['tests/mnemonic-publication-fixture.py'],{encoding:'utf8',maxBuffer:8*1024*1024,env:{...process.env,PYTHONIOENCODING:'utf-8'}}));
 const a=M.create({legacy,published:f.a,bundle:b,graph}),next=M.create({legacy,published:f.b,bundle:b,graph}),nid=f.x.nodeId;
 const original={selectedMnemonicIndex:1,personalMnemonicVi:'',mnemonicHistoryVi:['unchanged'],note:'saved',future:{x:1},practice:{opaque:'engine never migrates progress'}};
 const selected=a.choose(nid,a.choices(nid).findIndex(i=>i.id===f.x.id),original),saved=clone(selected);
 assert.equal(next.project(nid,{}).current.id,f.y.id);assert.equal(next.project(nid,selected).current.id,f.x.id);
 assert.equal(next.project(nid,selected).current.textVi,f.x.textVi);assert.equal(next.project(nid,selected).reason,'selected-published-archive');
 assert.equal(next.optionalHints(nid).length,0);assert(!next.choices(nid).some(i=>i.id===f.x.id));assert(next.choices(nid,selected).some(i=>i.id===f.x.id&&i.previouslyPublished));
 assert.deepEqual(next.provenance(f.x.id),a.provenance(f.x.id));assert.equal(next.archived(nid)[0].id,f.x.id);
 const roundtrip=JSON.parse(JSON.stringify(selected));assert.equal(next.resolve(nid,roundtrip).current.id,f.x.id);assert.deepEqual(selected,saved);
 assert.equal(next.resolve(nid,{...roundtrip,personalMnemonicVi:'personal wins'}).reason,'personal');
 for(const change of [i=>i.anchorSpans=i.anchorSpans.filter(a=>a.referenceKind!=='target'),i=>i.shapeReview.coverage='limited',i=>i.shapeReview.usefulAnchorOccurrenceIds=[]]){
  const bad=clone(f.b);change(bad.items[f.y.id]);assert.throws(()=>M.create({legacy,published:bad,bundle:b,graph}),/shape primary/);
 }
});
const out=path.resolve(process.env.KANJI_EVIDENCE||'.work/mnemonic-engine');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,summary:{pass:results.length,fail:0}},null,2)+'\n');
