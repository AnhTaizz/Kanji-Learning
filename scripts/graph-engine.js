'use strict';
const KanjiGraph=(()=>{
 function createEngine(bundle){
  const nodes=new Map(),byCharacter=new Map(),glyphs=new Map(),occurrences=new Map(),standalone=new Map(),reverse=new Map(),directReverse=new Map(),radicalMembers=new Map();
  const canonical=new Map(bundle.records.map(r=>[r.id,r]));
  for(const node of [...bundle.records,...bundle.componentNodes,...bundle.radicals]){if(nodes.has(node.id))throw Error('Duplicate graph node');nodes.set(node.id,node);if(node.character&&!byCharacter.has(node.character))byCharacter.set(node.character,node)}
  for(const glyph of bundle.graph?.glyphs||[]){
   if(glyphs.has(glyph.id)||!nodes.has(glyph.rootNodeId))throw Error('Invalid glyph root');glyphs.set(glyph.id,glyph);standalone.set(glyph.rootNodeId,glyph.id);
   const local=new Set(glyph.occurrences.map(o=>o.id));
   for(const occurrence of glyph.occurrences){if(occurrences.has(occurrence.id)||!nodes.has(occurrence.nodeId)||!occurrence.children.every(id=>local.has(id)))throw Error('Dangling/duplicate occurrence');occurrences.set(occurrence.id,occurrence)}
   const visited=new Set();
   function visit(id,path){if(path.has(id)||visited.has(id))throw Error('Occurrence cycle/multiple parents');visited.add(id);const o=occurrences.get(id);for(const childId of o.children){const child=occurrences.get(childId);if(child.parentId!==id||child.nodeId===o.nodeId)throw Error('Self-edge or invalid parent');visit(childId,new Set([...path,id]))}}
   visit(glyph.rootOccurrenceId,new Set());if(visited.size!==glyph.occurrences.length)throw Error('Unreachable occurrence');
   if(canonical.has(glyph.rootNodeId))for(const o of glyph.occurrences){
    if(o.id===glyph.rootOccurrenceId||!o.element)continue;
    const key=o.physicalNodeId||o.nodeId;
    if(!reverse.has(key))reverse.set(key,[]);reverse.get(key).push({kanjiId:glyph.rootNodeId,occurrenceId:o.id,partial:o.partial||o.incompleteParts||o.selfElementSubset});
    if(o.parentId===glyph.rootOccurrenceId){if(!directReverse.has(key))directReverse.set(key,[]);directReverse.get(key).push({kanjiId:glyph.rootNodeId,occurrenceId:o.id,partial:o.partial||o.incompleteParts||o.selfElementSubset})}
   }
  }
  for(const row of bundle.records){if(!radicalMembers.has(row.radical.id))radicalMembers.set(row.radical.id,[]);radicalMembers.get(row.radical.id).push(row)}
  function findNode(value){if(typeof value==='object')return value;return nodes.get(value)||byCharacter.get(value)||nodes.get(occurrences.get(value)?.nodeId)||null}
  function resolve(value){if(occurrences.has(value)){const occurrence=occurrences.get(value);return {node:findNode(occurrence.nodeId),occurrence,glyph:glyphs.get(occurrence.contextId)}}const node=findNode(value);if(!node)return null;const glyph=glyphs.get(node.contextId||standalone.get(node.id));const occurrence=node.occurrenceId?occurrences.get(node.occurrenceId):glyph?occurrences.get(glyph.rootOccurrenceId):null;return {node,occurrence,glyph}}
  function occurrenceTree(value,{maxDepth=12,maxNodes=160}={}){
   const context=resolve(value);if(!context?.occurrence||maxNodes<1)return null;
   let count=0;
   function visit(o,depth){
    count++;const children=[];let omittedChildren=0;
    for(const id of o.children){if(depth>=maxDepth||count>=maxNodes){omittedChildren++;continue}children.push(visit(occurrences.get(id),depth+1))}
    return {...o,depth,children,omittedChildren,truncated:omittedChildren>0||children.some(child=>child.truncated)};
   }
   return visit(context.occurrence,0);
  }
  function componentsOf(value,recursive=false){const context=resolve(value);if(!context?.occurrence)return [];const output=[];function visit(parent,path){for(const [index,id] of parent.children.entries()){const o=occurrences.get(id);const item={...o,occurrence:index,path:[...path,index],position:o.position||'unspecified',evidenceLocator:o.evidenceLocator};output.push(item);if(recursive)visit(o,item.path)}}visit(context.occurrence,[]);return output}
  function lookup(value,{recursive=true,includePartial=false,levels=[],limit=Infinity}={}){const node=findNode(value);if(!node)return {rows:[],total:0,occurrences:[]};const key=node.physicalNodeId||node.id;const entries=(recursive?reverse:directReverse).get(key)||[];const accepted=entries.filter(e=>(includePartial||!e.partial)&&(!levels.length||levels.includes(canonical.get(e.kanjiId).jlptLevel)));const ids=new Set(accepted.map(e=>e.kanjiId));const rows=bundle.records.filter(r=>ids.has(r.id));return {rows:rows.slice(0,limit),total:rows.length,occurrences:accepted}}
  function sameRadical(value){let row=findNode(value);if(row?.physicalNodeId)row=findNode(row.physicalNodeId);return row?.radical?radicalMembers.get(row.radical.id)||[]:row?.number?radicalMembers.get(row.id)||[]:[]}
  const dictionaryEdges=bundle.records.map(r=>({source:r.id,target:r.radical.id,type:'HAS_RADICAL',sourceId:'kanjidic2',evidenceLocator:r.character+'#radical/classical'}));
  for(const radical of bundle.radicals)for(const variant of radical.variants){const node=byCharacter.get(variant.character);if(node)dictionaryEdges.push({source:node.id,target:radical.id,type:'RADICAL_VARIANT',sourceId:variant.sourceId,evidenceLocator:variant.locator})}
  const radicalsByCharacter=new Map(bundle.radicals.map(r=>[r.character,r])),variantRadicals=new Map();
  for(const edge of dictionaryEdges)if(edge.type==='RADICAL_VARIANT'&&!variantRadicals.has(edge.source))variantRadicals.set(edge.source,nodes.get(edge.target));
  // Presentation knowledge only: identity never changes graph nodes, edges or occurrences.
  // Exact Unicode identity may reuse radical knowledge; variants require a sourced edge.
  function knowledge(value){
   const node=findNode(value);if(!node)return null;
   const physical=node.physicalNodeId?findNode(node.physicalNodeId):node;
   const fragment=node.kind==='fragment'||node.partial||node.incompleteParts||node.selfElementSubset;
   const radical=!fragment&&(node.number?node:radicalsByCharacter.get(physical?.character)||variantRadicals.get(physical?.id));
   const independent=physical?.jlptLevel?physical:null;
   const encodedRadical=physical?.externalLabelEditorial?.input?.meaningRole==='encoded-radical-reference';
   const meaningVi=fragment?null:node.number?node.meaningVi:independent?.shortMeaningVi||radical?.meaningVi||physical?.shortMeaningVi||null;
   return {nodeId:node.id,physicalNodeId:physical?.id||null,hanViet:node.hanViet||physical?.hanViet||radical?.hanViet||null,
    meaningVi,meaningRole:fragment?'fragment':node.number?'radical':independent?'independent':radical?'radical':encodedRadical?'radical-reference':'dictionary',
    radicalMeaningVi:radical?.meaningVi||null,radicalId:radical?.id||null,
    shapeDescriptionVi:node.shortMeaningVi||null,identity:radical?(node.number||radical.character===physical?.character?'exact-unicode':'sourced-radical-variant'):null};
  }
  function sharedComponents(value,{levels=[],limit=24}={}){const context=resolve(value);if(!context)return {rows:[],total:0};const keys=new Set(componentsOf(context.occurrence?.id||context.node.id,true).filter(o=>o.element&&!o.partial&&!o.incompleteParts&&!o.selfElementSubset).map(o=>o.physicalNodeId||o.nodeId));const matches=new Map();for(const key of keys)for(const row of lookup(key,{levels}).rows){if(row.id===context.node.id)continue;matches.set(row.id,(matches.get(row.id)||0)+1)}const rows=bundle.records.filter(r=>matches.has(r.id)).sort((a,b)=>matches.get(b.id)-matches.get(a.id)||(a.frequency??99999)-(b.frequency??99999));return {rows:rows.slice(0,limit),total:rows.length,sharedCounts:matches}}
  function localSubgraph(value,{maxDepth=2,maxNodes=28,expanded=new Set(),collapsed=new Set()}={}){const context=resolve(value);if(!context)return {nodes:[],edges:[],truncated:false};const result={nodes:[],edges:[],truncated:false};function visit(o,depth,parentId){if(result.nodes.length>=maxNodes){result.truncated=true;return}result.nodes.push({id:o.id,nodeId:o.nodeId,occurrence:o,depth});if(parentId)result.edges.push({source:parentId,target:o.id,type:'HAS_COMPONENT',sourceId:o.sourceId,evidenceLocator:o.evidenceLocator});if(collapsed.has(o.id))return;if(depth>=maxDepth&&!expanded.has(o.id)){if(o.children.length)result.truncated=true;return}for(const id of o.children)visit(occurrences.get(id),depth+1,o.id)}if(context.occurrence)visit(context.occurrence,0,null);else result.nodes.push({id:context.node.id,nodeId:context.node.id,depth:0});return result}
  function state(value){const context=resolve(value);if(!context)return 'missing-source';if(context.node.kind==='fragment'||context.node.kind==='variant')return 'context-only';if(context.occurrence&&context.occurrence.id!==context.glyph?.rootOccurrenceId)return context.occurrence.children.length?'context-decomposed':'context-leaf';return context.glyph?.state||'missing-source'}
  return {nodes,glyphs,occurrences,dictionaryEdges,findNode,resolve,knowledge,state,componentsOf,occurrenceTree,localSubgraph,lookup,kanjiContainingComponent:(value,recursive=false)=>lookup(value,{recursive}).rows,sameRadical,sharedComponents,metadata:value=>resolve(value)};
 }
 return {createEngine};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiGraph;
