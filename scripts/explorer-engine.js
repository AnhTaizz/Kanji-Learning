'use strict';
const KanjiExplorer=(()=>{
 const normalize=value=>String(value??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 function createEngine(bundle,graph,classification,statusOf=()=> 'new'){
  const canonical=new Map(bundle.records.map(row=>[row.id,row])),members=new Map(),entries=new Map();
  for(const glyph of graph.glyphs.values()){
   if(!canonical.has(glyph.rootNodeId))continue;
   const occurrences=glyph.occurrences.filter(o=>o.id!==glyph.rootOccurrenceId);
   entries.set(glyph.rootNodeId,occurrences);
   for(const o of occurrences)for(const id of new Set([o.nodeId,o.physicalNodeId].filter(Boolean))){if(!members.has(id))members.set(id,new Set());members.get(id).add(glyph.rootNodeId)}
  }
  function kind(node){return node.number?'radical':node.jlptLevel?'canonical':node.kind||'component'}
  function metadata(value){
   const node=graph.findNode(value);if(!node)return null;
   const c=graph.resolve(node.id),physical=graph.findNode(node.physicalNodeId),radical=node.number?node:bundle.radicals.find(r=>r.character===node.character);
   return {node,kind:kind(node),contextId:c?.glyph?.id,occurrenceId:c?.occurrence?.id,strokeCount:node.number?node.strokeCount:c?.occurrence?.strokeIds.length??null,
    hanViet:node.hanViet||physical?.hanViet||null,meaningVi:node.shortMeaningVi||node.meaningVi||null,
    containingCount:members.get(node.number?(graph.findNode(node.character)?.id||node.id):node.id)?.size||0,canDecompose:Boolean(c?.occurrence?.children.length),state:graph.state(node.id),
    sourceId:node.number?'kanjidic2':'kanjivg',searchText:normalize([node.character,node.hanViet,physical?.hanViet,radical?.hanViet,radical?.meaningVi,node.number].filter(Boolean).join(' '))};
  }
  let libraryCache=null;
  function library({query='',kind:category='',strokeMin=null,strokeMax=null,offset=0,limit=60}={}){
   if(!libraryCache)libraryCache=[...graph.nodes.values()].map(n=>metadata(n.id));
   const terms=normalize(query).split(/\s+/).filter(Boolean);
   const rows=libraryCache.filter(m=>(!category||m.kind===category)&&terms.every(term=>m.searchText.includes(term))&&(strokeMin==null||m.strokeCount!=null&&m.strokeCount>=strokeMin)&&(strokeMax==null||m.strokeCount!=null&&m.strokeCount<=strokeMax));
   rows.sort((a,b)=>b.containingCount-a.containingCount||(a.node.number??999)-(b.node.number??999)||a.node.id.localeCompare(b.node.id));
   return {rows:rows.slice(offset,offset+limit),total:rows.length};
  }
  function matches(node,o){
   if(node.kind==='fragment'||node.kind==='variant')return node.id===o.nodeId;
   if(node.number)return o.element===node.character;
   return (o.physicalNodeId||o.nodeId)===node.id;
  }
  function distinct(occurrences){
   // Disjoint stroke sets prevent coextensive wrappers/nested subsets inflating minimum counts.
   const sorted=occurrences.slice().sort((a,b)=>a.strokeIds.length-b.strokeIds.length||a.id.localeCompare(b.id));let best=[];
   function choose(index,used,result){
    if(result.length+sorted.length-index<=best.length)return;
    if(index===sorted.length){best=result;return}
    const o=sorted[index];if(!o.strokeIds.some(id=>used.has(id)))choose(index+1,new Set([...used,...o.strokeIds]),[...result,o]);
    choose(index+1,used,result);
   }
   choose(0,new Set(),[]);return best;
  }
  function search(criteria,{operator='AND',recursive=true,includePartial=false,independentBranches=false,filters={},allowedIds=null,limit=200}={}){
   if(!['AND','OR'].includes(operator))throw Error('Invalid component operator');
   const selections=criteria.map(c=>({node:graph.findNode(c.nodeId),min:Number(c.minOccurrences??1),position:c.position||null}));
   if(!selections.length)return {rows:[],total:0};
   if(selections.some(c=>!c.node||!Number.isInteger(c.min)||c.min<1||c.min>10))throw Error('Invalid component criterion');
   const allowed=new Set(classification.query(filters).map(row=>row.id)),rows=[];
   for(const row of bundle.records){
    if(!allowed.has(row.id)||allowedIds&&!allowedIds.has(row.id))continue;
    const context=graph.resolve(row.id),root=context?.occurrence,all=entries.get(row.id)||[];
    const candidates=recursive?all:all.filter(o=>o.parentId===root?.id);
    const matchesForCriteria=selections.map(c=>candidates.filter(o=>matches(c.node,o)&&(includePartial||!o.partial&&!o.incompleteParts&&!o.selfElementSubset)&&(!c.position||o.positions.includes(c.position))));
    const evidence=selections.map((c,i)=>({nodeId:c.node.id,minOccurrences:c.min,occurrences:distinct(matchesForCriteria[i])}));
    const accepted=evidence.map(e=>e.occurrences.length>=e.minOccurrences);
    if(operator==='AND'?!accepted.every(Boolean):!accepted.some(Boolean))continue;
    let nested=false,overlapping=false;
    for(let i=0;i<evidence.length;i++)for(let j=i+1;j<evidence.length;j++)for(const a of evidence[i].occurrences)for(const b of evidence[j].occurrences){
     if(a.strokeIds.some(id=>b.strokeIds.includes(id)))overlapping=true;
     let p=graph.occurrences.get(b.parentId);while(p){if(p.id===a.id)nested=true;p=graph.occurrences.get(p.parentId)}
     p=graph.occurrences.get(a.parentId);while(p){if(p.id===b.id)nested=true;p=graph.occurrences.get(p.parentId)}
    }
    if(independentBranches&&operator==='AND'){
     // Backtracking finds one disjoint witness set, rather than rejecting rows with extra nested matches.
     const groups=evidence.map((e,i)=>({items:matchesForCriteria[i],need:e.minOccurrences})),witness=[];
     function choose(groupIndex,used){if(groupIndex===groups.length)return true;const group=groups[groupIndex];
      function pick(start,left,taken,chosen){if(!left){witness[groupIndex]=chosen;return choose(groupIndex+1,taken)}for(let i=start;i<=group.items.length-left;i++){const o=group.items[i];if(o.strokeIds.some(id=>taken.has(id)))continue;if(pick(i+1,left-1,new Set([...taken,...o.strokeIds]),[...chosen,o]))return true}return false}
      return pick(0,group.need,used,[]);
     }
     if(!choose(0,new Set()))continue;
     evidence.forEach((e,i)=>{e.availableIndependentCount=e.occurrences.length;e.occurrences=witness[i]});nested=false;overlapping=false;
    }
    rows.push({record:row,evidence,nested,overlapping,status:statusOf(row.character)});
   }
   return {rows:rows.slice(0,limit),total:rows.length};
  }
  function family(nodeId,options={}){
   const result=search([{nodeId}],{recursive:true,...options});
   for(const match of result.rows){
    const matched=new Set(match.evidence.flatMap(e=>e.occurrences.flatMap(o=>o.strokeIds)));
    match.remaining=graph.componentsOf(match.record.id).map(o=>({...o,remainingStrokeIds:o.strokeIds.filter(id=>!matched.has(id))})).filter(o=>o.remainingStrokeIds.length);
   }
   result.progress={new:0,learning:0,mastered:0};
   // Progress is calculated across the full filtered family, not only displayed page.
   const full=result.total>result.rows.length?search([{nodeId}],{recursive:true,...options,limit:Infinity}).rows:result.rows;
   for(const match of full)result.progress[statusOf(match.record.character)]++;
   return result;
  }
  function radical(number,{shape=false,filters={}}={}){
   const node=bundle.radicals.find(r=>r.number===Number(number));if(!node)return {rows:[],total:0};
   if(shape)return search([{nodeId:node.id}],{filters,recursive:true,limit:Infinity});
   const rows=classification.query({...filters,radicalNumber:node.number}).map(record=>({record,evidence:[{sourceId:'kanjidic2',locator:record.character+'#radical/classical'}],status:statusOf(record.character)}));
   return {rows,total:rows.length};
  }
  return {library,metadata,search,family,radical,kind};
 }
 return {createEngine};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiExplorer;
