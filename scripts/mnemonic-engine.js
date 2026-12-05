'use strict';
const KanjiMnemonicEngine=(()=>{
 const own=(r,k)=>Object.prototype.hasOwnProperty.call(r,k),copy=v=>JSON.parse(JSON.stringify(v));
 const require=(ok,message)=>{if(!ok)throw Error(message)};
 function createResolver(bundle,graph){
  function dossier(nodeId,{knownNodeIds=new Set()}={}){
   const node=graph.findNode(nodeId);require(node,'Unknown dossier node');
   const context=graph.resolve(nodeId),glyph=context?.glyph||null,root=context?.occurrence||null,rootPartial=!!(root&&(root.partial||root.incompleteParts||root.selfElementSubset)),rows=[];
   function visit(oid,depth,ancestors){
    require(!ancestors.has(oid),'Occurrence cycle');const o=graph.occurrences.get(oid);require(o?.contextId===glyph.id,'Cross-glyph occurrence');
    if(depth){
     const partial=!!(o.partial||o.incompleteParts||o.selfElementSubset),physical=graph.nodes.get(o.physicalNodeId||o.nodeId);
     const originals=[...new Set((o.segments||[]).map(s=>s.attributes?.original).filter(Boolean))].sort();
     rows.push({type:'physical-component',glyphId:glyph.id,occurrenceId:oid,parentId:o.parentId,depth,direct:depth===1,nodeId:o.nodeId,
      physicalNodeId:physical.id,character:o.element||null,originalLabels:originals,matchKind:partial?'partial':o.variant?'variant':'exact',
      partial,variant:!!o.variant,sourceGroupIds:copy(o.sourceGroupIds),evidenceLocator:o.evidenceLocator,sourceId:o.sourceId,sourceVersion:bundle.sources[o.sourceId].version,
      strokeIds:copy(o.strokeIds),meaningVi:partial?[]:copy(physical.meaningVi?.length?physical.meaningVi:physical.shortMeaningVi?[physical.shortMeaningVi]:[]),
      hanViet:partial?null:physical.hanViet||null,onyomi:partial?[]:copy(physical.onyomi||[]),kunyomi:partial?[]:copy(physical.kunyomi||[]),
      metadataRefs:copy(physical.sources?.length?physical.sources:[physical.externalLabelEditorial||{sourceId:physical.metadataSourceId||null}]),
      familiarity:knownNodeIds.has(physical.id)?'learner-reported':'unknown',lexicalIdentity:partial?'partial-no-whole-lexeme':'exact-physical-node',semanticRole:null,phoneticRole:null,etymology:null});
    }
    for(const child of o.children)visit(child,depth+1,new Set([...ancestors,oid]));
   }
   if(glyph&&root)visit(root.id,0,new Set());
   const ranked=rows.slice().sort((a,b)=>Number(a.partial)-Number(b.partial)||Number(!a.meaningVi.length)-Number(!b.meaningVi.length)||Number(a.familiarity!=='learner-reported')-Number(b.familiarity!=='learner-reported')||a.depth-b.depth||(a.occurrenceId<b.occurrenceId?-1:a.occurrenceId>b.occurrenceId?1:0));
   return {nodeId:node.id,character:node.character,glyphId:glyph?.id||null,contextOccurrenceId:root?.id||null,targetPartial:rootPartial,meaningVi:rootPartial?[]:copy(node.meaningVi||[]),hanViet:rootPartial?null:node.hanViet||null,onyomi:rootPartial?[]:copy(node.onyomi||[]),kunyomi:rootPartial?[]:copy(node.kunyomi||[]),components:rows,learningOrder:ranked.map(r=>r.occurrenceId),semanticRelationships:[],phoneticRelationships:[],historicalEtymologies:[],gapsVi:rows.some(r=>r.meaningVi.length&&!r.partial)?[]:['Chưa có thành phần đầy đủ với nghĩa Việt; không tự gán nghĩa cho nhóm nét.']};
  }
  return {dossier};
 }
 function create({legacy,published,bundle,graph}){
  require(published?.schemaVersion===1,'Unsupported mnemonic catalog');
  const entries=legacy.records||{},originals=new Map(),approved=new Map(Object.entries(published.items||{}));
  for(const [nodeId,entry] of Object.entries(entries))entry.variants.forEach((v,legacyIndex)=>{
   require(!originals.has(v.id),'Duplicate legacy identity');originals.set(v.id,{...v,nodeId,legacyIndex,revision:1});
  });
  for(const [id,item] of approved){
   require(item.id===id&&item.review?.status==='approved'&&item.review?.authority==='owner'&&item.review?.decisionRef,'Unapproved mnemonic cannot be published');
   require(!originals.has(id)||(originals.get(id).textVi===item.textVi&&originals.get(id).nodeId===item.nodeId),'Legacy original cannot be replaced');
   require(item.sourceRefs?.length&&item.sourceRefs.every(ref=>ref.locator&&published.sources?.[ref.sourceId]?.redistributable===true&&['CC-BY-4.0','CC-BY-SA-4.0','CC-BY-SA-3.0'].includes(published.sources[ref.sourceId].license)),'Uncleared published source');
  }
  for(const [nodeId,n] of Object.entries(published.nodes||{})){
   require(n.nodeId===nodeId&&Array.isArray(n.optionalHintIds)&&new Set(n.optionalHintIds).size===n.optionalHintIds.length,'Invalid mnemonic preference');
   require(JSON.stringify(n.legacyOrder)===JSON.stringify((entries[nodeId]?.variants||[]).map(v=>v.id)),'Frozen legacy order mismatch');
   require(n.preferredPrimaryId===null||typeof n.preferredPrimaryId==='string','At most one preferred primary');
   require(!n.optionalHintIds.includes(n.preferredPrimaryId),'Primary duplicated in hints');
   for(const id of [n.preferredPrimaryId,...n.optionalHintIds].filter(Boolean))require(approved.has(id)&&approved.get(id).nodeId===nodeId,'Unapproved/dangling/cross-node mnemonic');
   const p=approved.get(n.preferredPrimaryId);if(p)require(p.shapeLinkVi&&p.textVi.includes(bundle.records.find(r=>r.id===nodeId)?.character)&&((p.classification==='component-association'&&p.anchorSpans?.some(a=>a.referenceKind!=='target'))||(p.classification==='shape-image'&&p.imageExceptionVi&&p.anchorSpans?.length)),'Invalid shape primary');
  }
  function choices(nodeId){
   const old=(entries[nodeId]?.variants||[]).map(v=>copy(originals.get(v.id))),n=published.nodes?.[nodeId],seen=new Set(old.map(v=>v.id));
   for(const id of [n?.preferredPrimaryId,...(n?.optionalHintIds||[])].filter(Boolean))if(!seen.has(id)){old.push({...copy(approved.get(id)),legacyIndex:null});seen.add(id)}
   return old;
  }
  function missing(reason){return {reason,recoverable:true,current:{id:null,labelVi:'Lựa chọn cần khôi phục',textVi:'Chưa tìm thấy mẹo đã chọn. Dữ liệu lựa chọn vẫn được giữ; bạn có thể chọn lại hoặc nhập bản sao lưu.'}}}
  function project(nodeId,personal={}){
   const order=(entries[nodeId]?.variants||[]).map(v=>v.id),saved=personal.selectedMnemonicId;
   if(typeof saved==='string'&&originals.get(saved)?.nodeId===nodeId)return {reason:'selected-legacy-id',current:copy(originals.get(saved)),recoverable:false};
   if(typeof saved==='string'&&approved.get(saved)?.nodeId===nodeId)return {reason:'selected-approved-id',current:copy(approved.get(saved)),recoverable:false};
   if(Number.isInteger(personal.selectedMnemonicIndex)&&personal.selectedMnemonicIndex>=0&&personal.selectedMnemonicIndex<order.length)return {reason:'frozen-legacy-index',current:copy(originals.get(order[personal.selectedMnemonicIndex])),recoverable:own(personal,'selectedMnemonicId'),warningVi:own(personal,'selectedMnemonicId')?'Không tìm thấy ID đã lưu; đang dùng vị trí legacy cũ. Lựa chọn gốc vẫn được giữ.':''};
   if(own(personal,'selectedMnemonicId')||own(personal,'selectedMnemonicIndex'))return missing('unresolved-explicit-selection');
   const preferred=published.nodes?.[nodeId]?.preferredPrimaryId;
   if(preferred)return {reason:'approved-default',current:copy(approved.get(preferred)),recoverable:false};
   return order.length?{reason:'legacy-default',current:copy(originals.get(order[0])),recoverable:false}:null;
  }
  function resolve(nodeId,personal={}){
   if(typeof personal.personalMnemonicVi==='string'&&personal.personalMnemonicVi.trim())return {reason:'personal',recoverable:false,current:{id:null,labelVi:'Cá nhân',textVi:personal.personalMnemonicVi.trim()}};
   return project(nodeId,personal);
  }
  function choose(nodeId,index,personal={}){
   const list=choices(nodeId);require(Number.isInteger(index)&&list.length,'Invalid mnemonic choice');const item=list[((index%list.length)+list.length)%list.length];
   const next={...personal,selectedMnemonicId:item.id};if(item.legacyIndex!==null)next.selectedMnemonicIndex=item.legacyIndex;
   return next;
  }
  const resolver=createResolver(bundle,graph);
  return {resolve,project,choices,choose,resolver,original:id=>originals.has(id)?copy(originals.get(id)):null,
   provenance:id=>(approved.get(id)?.sourceRefs||[]).map(ref=>({...copy(published.sources[ref.sourceId]),locator:ref.locator})),
   optionalHints:nodeId=>(published.nodes?.[nodeId]?.optionalHintIds||[]).map(id=>copy(approved.get(id))),catalogVersion:published.catalogVersion};
 }
 return {create,createResolver};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiMnemonicEngine;
