'use strict';
const KanjiLearningEngine=(()=>{
 function create(bundle,graph){
  const data=bundle.learning||{confusionGroups:[],mnemonics:[],bridge:[],nodeNotes:{}},groups=new Map(data.confusionGroups.map(g=>[g.id,g])),byNode=new Map(),mnemonics=new Map(data.mnemonics.map(m=>[m.nodeId,m]));
  for(const group of groups.values())for(const id of group.nodeIds){if(!byNode.has(id))byNode.set(id,[]);byNode.get(id).push(group)}
  function node(value){const original=graph.findNode(value);return original?{...original,...data.nodeNotes[original.id]}:null}
  function curated(value){return byNode.get(graph.findNode(value)?.id)||[]}
  function shared(nodeIds){
   const sets=nodeIds.map(id=>new Set(graph.componentsOf(id,true).filter(o=>o.element&&!o.partial&&!o.incompleteParts).map(o=>o.physicalNodeId||o.nodeId)));
   const ids=sets.length?new Set([...sets[0]].filter(id=>sets.every(set=>set.has(id)))):new Set();
   return new Map(nodeIds.map(id=>[id,graph.componentsOf(id,true).filter(o=>ids.has(o.physicalNodeId||o.nodeId))]));
  }
  function focus(nodeId,groupId){return groups.get(groupId)?.differences.find(d=>d.nodeId===nodeId)||null}
  function bridges(value){const n=graph.findNode(value);return n?data.bridge.filter(b=>b.nodeIds.includes(n.id)):[]}
  function relations(a,b){const first=graph.findNode(a),second=graph.findNode(b);if(!first||!second)return null;const common=shared([first.id,second.id]);return {sharedComponents:common.get(first.id)||[],sameStructure:Boolean(first.structure&&first.structure===second.structure),sameOn:(first.onyomi||[]).filter(r=>(second.onyomi||[]).includes(r)),curatedGroups:curated(first.id).filter(g=>g.nodeIds.includes(second.id))}}
  function suggest(recognizer,value,{limit=8}={}){const n=graph.findNode(value),context=graph.resolve(value);if(!n||['fragment','variant'].includes(n.kind)||context?.occurrence&&context.occurrence.id!==context.glyph.rootOccurrenceId)return [];return recognizer.similar(n.id,{topK:limit}).map(row=>({...row,...relations(n.id,row.id)}))}
  return {node,curated,shared,focus,bridges,relations,suggest,groups,mnemonic:value=>mnemonics.get(graph.findNode(value)?.id)||null,data};
 }
 return {create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiLearningEngine;
