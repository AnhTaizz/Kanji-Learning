const assert=require('node:assert/strict'),fs=require('node:fs');
const bundle=JSON.parse(fs.readFileSync('data/kanji.json','utf8'));
const graph=require('../scripts/graph-engine.js').createEngine(bundle),classification=require('../scripts/classification.js').createIndex(bundle,()=> 'learning');
const explorer=require('../scripts/explorer-engine.js').createEngine(bundle,graph,classification,()=> 'learning');
const results=[],check=(name,fn)=>{fn();results.push({name,status:'PASS'});console.log('PASS '+name)};
const c=(ch,minOccurrences=1,position=null)=>({nodeId:graph.findNode(ch).id,minOccurrences,position});
const contains=(result,ch)=>result.rows.some(m=>m.record.character===ch);
check('AND uses actual source evidence for 日+寺, 言+吾 and 日+月',()=>{
 for(const [a,b,expected] of [['日','寺','時'],['言','吾','語'],['日','月','明']]){const r=explorer.search([c(a),c(b)]);assert(contains(r,expected));assert(r.rows.every(m=>m.evidence.every(e=>e.occurrences.every(o=>o.evidenceLocator&&o.sourceId==='kanjivg'))))}
});
check('OR returns union and differs from AND',()=>{const a=explorer.search([c('日'),c('月')]),o=explorer.search([c('日'),c('月')],{operator:'OR',limit:Infinity});assert(o.total>a.total);assert(contains(o,'明'))});
check('Two and three 木 count disjoint occurrences including physical variants',()=>{assert(contains(explorer.search([c('木',2)]),'林'));assert(!contains(explorer.search([c('木',3)]),'林'));assert(contains(explorer.search([c('木',3)]),'森'))});
check('Direct versus recursive queries follow the context tree',()=>{assert(!contains(explorer.search([c('木',3)],{recursive:false}),'森'));assert(contains(explorer.search([c('木',3)],{recursive:true}),'森'))});
check('Partial fragments are opt-in and do not become complete characters',()=>{const o=[...graph.occurrences.values()].find(o=>o.partial&&o.contextId==='glyph-06bce');assert(o);assert(!contains(explorer.search([{nodeId:o.nodeId}]),'毎'));assert(contains(explorer.search([{nodeId:o.nodeId}],{includePartial:true}),'毎'));assert.equal(explorer.metadata(o.nodeId).kind,'fragment')});
check('Outside-JLPT components and exact Unicode identity remain available',()=>{assert.equal(explorer.metadata('吾').kind,'component');assert(contains(explorer.search([c('吾')]),'語'));assert.equal(explorer.search([{nodeId:'component-543E'}],{allowedIds:new Set()}).total,0)});
check('Position is source-backed rather than guessed',()=>{assert(contains(explorer.search([c('日',1,'left')]),'明'));assert(!contains(explorer.search([c('日',1,'right')]),'明'))});
check('Nested and independent branches have explicit semantics',()=>{const query=[c('吾'),c('五')];const r=explorer.search(query);const word=r.rows.find(m=>m.record.character==='語');assert(word?.nested);assert(!contains(explorer.search(query,{independentBranches:true}),'語'))});
check('Library distinguishes all six node types and stroke/search metadata',()=>{for(const kind of ['canonical','component','radical','variant','fragment'])assert(explorer.library({kind}).total>0);assert(explorer.library({query:'mộc'}).rows.some(m=>m.node.character==='木'));assert(explorer.library({kind:'radical',strokeMin:1,strokeMax:1}).rows.every(m=>m.strokeCount===1));assert.equal(explorer.library({kind:'radical',limit:Infinity}).total,214)});
check('Radical dictionary results are separate from actual shape membership',()=>{const d=explorer.radical(75),s=explorer.radical(75,{shape:true});assert(d.rows.every(m=>m.record.radical.number===75));assert(contains(s,'休'));assert(!contains(d,'休'));assert(s.rows.every(m=>m.evidence[0].occurrences.length))});
check('Dynamic families have source positions, remainder strokes and live progress',()=>{for(const center of ['青','寺','言','木']){const r=explorer.family(graph.findNode(center).id,{limit:Infinity});assert(r.total>0);assert.equal(r.progress.learning,r.total);assert(r.rows.every(m=>m.remaining.every(o=>o.remainingStrokeIds.length>0)))}assert(contains(explorer.family(graph.findNode('寺').id),'時'))});
check('Existing level/stroke/status/frequency filters combine without mutating records',()=>{const r=explorer.search([c('木')],{filters:{levels:['N5'],strokeMax:10,status:'learning'}});assert(r.rows.length);assert(r.rows.every(m=>m.record.jlptLevel==='N5'&&m.record.strokeCount<=10));assert(!contains(explorer.search([c('木')],{filters:{status:'mastered'}}),'林'))});
check('Empty, invalid, and impossible searches are explicit',()=>{assert.equal(explorer.search([]).total,0);assert.throws(()=>explorer.search([{nodeId:'absent'}]));assert.throws(()=>explorer.search([c('木',0)]));assert.throws(()=>explorer.search([c('木')],{operator:'XOR'}));assert.equal(explorer.library({query:'zzzz-no-source'}).total,0)});
check('Overlapping shapes use maximum disjoint counts and an independent witness across criteria',()=>{
 const record={id:'fixture-root',character:'fixture'},root={id:'root',children:['a1','a2','a3','b']};
 const os=[['a1','a',['s1','s2']],['a2','a',['s1','s3']],['a3','a',['s2','s4']],['b','b',['s3','s4']]].map(([id,nodeId,strokeIds])=>({id,nodeId,physicalNodeId:nodeId,element:nodeId,strokeIds,parentId:'root',positions:[],children:[]}));
 const nodes=new Map(['a','b'].map(id=>[id,{id}])),fixtureGraph={glyphs:new Map([['glyph',{rootNodeId:record.id,rootOccurrenceId:'root',occurrences:[root,...os]}]]),occurrences:new Map([root,...os].map(o=>[o.id,o])),findNode:id=>nodes.get(id),resolve:()=>({occurrence:root})};
 const fixture=require('../scripts/explorer-engine.js').createEngine({records:[record],radicals:[]},fixtureGraph,{query:()=>[record]});
 assert.equal(fixture.search([{nodeId:'a',minOccurrences:2}]).total,1);
 const r=fixture.search([{nodeId:'a'},{nodeId:'b'}],{independentBranches:true});assert.equal(r.total,1);assert.equal(r.rows[0].evidence[0].occurrences[0].id,'a1');assert.equal(r.rows[0].overlapping,false);
});
const dir=process.env.KANJI_EVIDENCE||'docs/evidence/phase4';fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/explorer-results.json',JSON.stringify({results,summary:{pass:results.length,fail:0}},null,2)+'\n');
