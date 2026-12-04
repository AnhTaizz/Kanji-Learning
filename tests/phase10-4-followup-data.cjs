'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),Graph=require('../scripts/graph-engine'),Explorer=require('../scripts/explorer-engine'),Classification=require('../scripts/classification');
const bundle=require('../data/kanji.json'),graph=Graph.createEngine(bundle),explorer=Explorer.createEngine(bundle,graph,Classification.createIndex(bundle));
const results=[],rows=[],before=JSON.stringify(bundle);
function test(name,run){try{run();results.push({name,status:'PASS'});console.log('PASS '+name)}catch(e){results.push({name,status:'FAIL',error:e.stack});console.error(e);process.exitCode=1}}
test('Every canonical, radical, component and variant resolves without mutating physical evidence',()=>{
 for(const n of graph.nodes.values()){
  const k=graph.knowledge(n.id);assert.equal(k.nodeId,n.id);assert.equal(explorer.metadata(n.id).meaningVi,k.meaningVi);
  if(n.kind==='fragment'||n.partial||n.incompleteParts||n.selfElementSubset)assert.equal(k.meaningVi,null,n.id);
  if(k.identity==='sourced-radical-variant')assert(graph.dictionaryEdges.some(e=>e.type==='RADICAL_VARIANT'&&e.source===k.physicalNodeId&&e.target===k.radicalId));
  if(k.identity==='exact-unicode')assert.equal(graph.findNode(k.radicalId).character,graph.findNode(k.physicalNodeId).character);
  rows.push({nodeId:n.id,character:n.character,kind:n.jlptLevel?'canonical':n.number?'radical':n.kind,...k});
 }
 assert.equal(JSON.stringify(bundle),before);
});
test('禾, 米, 艸, 竹 and 厶 distinguish radical meaning, independent meaning and shape descriptions',()=>{
 for(const ch of ['禾','米','艸','竹','厶']){
  const radical=bundle.radicals.find(r=>r.character===ch),physical=graph.findNode(ch),k=graph.knowledge(physical.id);
  assert.equal(k.radicalMeaningVi,radical.meaningVi,ch);
  assert.equal(k.meaningVi,physical.jlptLevel?physical.shortMeaningVi:radical.meaningVi,ch);
  assert.equal(explorer.metadata(physical.id).meaningVi,k.meaningVi);
 }
 assert.equal(graph.knowledge('component-79BE').meaningVi,'Lúa');assert.equal(bundle.componentNodes.find(n=>n.id==='component-79BE').shortMeaningVi,'Lúa');
 assert.match(bundle.componentNodes.find(n=>n.id==='component-79BE').labelEditorial.input.sourceGlossesEn[0],/two-branch/);
});
test('Polyphonic primary readings remain contextual; resolver never substitutes a radical homophone',()=>{
 for(const [ch,hv] of [['会','Hội'],['処','Xử'],['易','Dị'],['住','Trụ'],['楽','Lạc'],['悪','Ác']]){
  assert.equal(graph.knowledge(ch).hanViet,hv,ch);
  assert.equal(explorer.metadata(ch).hanViet,hv,ch);
 }
 for(const ch of ['畑','込','枠'])assert.equal(graph.knowledge(ch).hanViet,null);
});
test('Both old-form radical labels have exact source packets and checksums; glyph facts remain absent',()=>{
 const m=require('../data/radical-variant-labels.json');
 const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(sort(m.records))).digest('hex'),m.sha256);
 for(const row of m.records){const n=graph.findNode(row.nodeId);assert.deepEqual(n.variantLabelEditorial.input,row);assert.equal(n.meaningVi,row.meaningVi);assert.equal(n.character,row.character);assert.equal(n.strokeCount,null);assert(n.missingFields.includes('strokeCount'));assert.equal(row.sourceVersion,bundle.sources.kanjidic2.sha256Xml);assert(row.identityReference.startsWith('https://'));}
 assert.equal(bundle.radicals.filter(n=>n.meaningVi).length,214);
});
const dir=path.resolve(process.env.KANJI_EVIDENCE||'.work/phase104/followup');fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'knowledge-identity-audit.json'),JSON.stringify({review:'Structural identity audit; LLM-authored labels remain independently unreviewed',rows},null,2)+'\n');
fs.writeFileSync(path.join(dir,'phase10-4-followup-data.json'),JSON.stringify({results,summary:{pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length}},null,2)+'\n');
