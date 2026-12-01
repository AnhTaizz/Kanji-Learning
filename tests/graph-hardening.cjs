const assert=require('node:assert/strict'),fs=require('node:fs');
const bundle=JSON.parse(fs.readFileSync('data/kanji.json','utf8'));
const graph=require('../scripts/graph-engine.js').createEngine(bundle);
const count=t=>t?1+t.children.reduce((n,c)=>n+count(c),0):0;
for(const maxNodes of [1,2,3,4]){
 const tree=graph.occurrenceTree('森',{maxNodes});
 assert(count(tree)<=maxNodes);assert(tree.truncated);assert(tree.omittedChildren||tree.children.some(c=>c.truncated));
}
assert(!graph.occurrenceTree('森').truncated);
assert(graph.occurrenceTree('森',{maxDepth:0}).truncated);
assert.equal(graph.occurrenceTree('森',{maxNodes:0}),null);
assert.equal(graph.occurrenceTree('absent'),null);
console.log('PASS: occurrenceTree reports node/depth truncation including omitted descendant branches.');
