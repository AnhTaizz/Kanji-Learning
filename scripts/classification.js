'use strict';
// Pure knowledge indexes. Learner status is supplied as a callback, never stored here.
const KanjiClassification=(()=>{
 const frequencyId=rank=>rank==null?'frequency:unknown':rank<=100?'frequency:100':rank<=500?'frequency:500':rank<=1000?'frequency:1000':'frequency:rest';
 const gradeLabel=grade=>grade==null?'Chưa có lớp trong nguồn':grade<=6?`Tiểu học lớp ${grade}`:grade===8?'Trung học (mã 8)':grade===9?'Chữ dùng trong tên (mã 9)':grade===10?'Biến thể dùng trong tên (mã 10)':`Mã lớp ${grade}`;
 function createIndex(bundle,getStatus=()=> 'new'){
  const graphFactory=typeof KanjiGraph!=='undefined'?KanjiGraph:typeof require!=='undefined'?require('./graph-engine.js'):null;
  const graphIndex=bundle.graph&&graphFactory?graphFactory.createEngine(bundle):null;
  const records=bundle.records,byCharacter=new Map(),byId=new Map(),groups=new Map(),members=new Map();
  function addGroup(group){if(groups.has(group.id))throw Error('Duplicate group: '+group.id);groups.set(group.id,group);members.set(group.id,new Set())}
  for(const row of records){if(byCharacter.has(row.character)||byId.has(row.id))throw Error('Duplicate canonical record');byCharacter.set(row.character,row);byId.set(row.id,row)}
  for(const group of bundle.classificationGroups||[])addGroup({...group});
  for(const group of groups.values()){
   const seen=new Set([group.id]);let parent=group.parentId;
   while(parent){const ancestor=groups.get(parent);if(!ancestor||ancestor.dimension!==group.dimension)throw Error('Invalid group parent: '+parent);if(seen.has(parent))throw Error('Taxonomy cycle');seen.add(parent);parent=ancestor.parentId}
  }
  for(const level of ['N5','N4','N3','N2','N1'])addGroup({id:'jlpt:'+level,dimension:'jlpt',nameVi:level,parentId:null});
  for(const radical of bundle.radicals||[])addGroup({id:radical.id,dimension:'radical',nameVi:`${radical.character} · ${radical.hanViet||'Chưa có tên Hán Việt'} · Bộ ${radical.number}`,parentId:null,radical});
  for(const count of [...new Set(records.map(r=>r.strokeCount))].sort((a,b)=>a-b))addGroup({id:'strokes:'+count,dimension:'strokes',nameVi:`${count} nét`,parentId:null});
  for(const [id,nameVi] of [['100','Hạng 1–100'],['500','Hạng 101–500'],['1000','Hạng 501–1.000'],['rest','Hạng trên 1.000'],['unknown','Chưa có hạng tần suất']])addGroup({id:'frequency:'+id,dimension:'frequency',nameVi,parentId:null});
  for(const grade of [...new Set(records.map(r=>r.grade??null))].sort((a,b)=>(a??999)-(b??999)))addGroup({id:'grade:'+(grade??'unknown'),dimension:'grade',nameVi:gradeLabel(grade),parentId:null});
  for(const [status,nameVi] of [['new','Chưa học'],['learning','Đang học'],['mastered','Đã thuộc']])addGroup({id:'status:'+status,dimension:'status',nameVi,parentId:null});
  for(const dimension of ['topic','structure'])addGroup({id:dimension+':unclassified',dimension,nameVi:'Chưa phân loại',parentId:null});
  for(const row of records){
   const ids=['jlpt:'+row.jlptLevel,row.radical.id,'strokes:'+row.strokeCount,frequencyId(row.frequency),'grade:'+(row.grade??'unknown'),row.structure||'structure:unclassified',...(row.topics.length?row.topics:['topic:unclassified'])];
   for(const id of ids){let group=groups.get(id);if(!group)throw Error('Unknown group: '+id);while(group){members.get(group.id).add(row.character);group=group.parentId?groups.get(group.parentId):null}}
  }
  function groupMembers(id){if(id?.startsWith('status:'))return records.filter(r=>getStatus(r.character)===id.slice(7));const set=members.get(id);return set?records.filter(r=>set.has(r.character)):[]}
  function query(filters={}){
   const selectedTopics=filters.topicId?members.get(filters.topicId):null;
   const selectedStructures=filters.structureId?members.get(filters.structureId):null;
   return records.filter(row=>{
    if(filters.levels?.length&&!filters.levels.includes(row.jlptLevel))return false;
    if(filters.status&&filters.status!=='all'&&getStatus(row.character)!==filters.status)return false;
    if(filters.topicId&&(!selectedTopics||!selectedTopics.has(row.character)))return false;
    if(filters.radicalNumber!=null&&row.radical.number!==Number(filters.radicalNumber))return false;
    if(filters.strokeMin!=null&&row.strokeCount<filters.strokeMin)return false;
    if(filters.strokeMax!=null&&row.strokeCount>filters.strokeMax)return false;
    if(filters.frequencyId&&frequencyId(row.frequency)!==filters.frequencyId)return false;
    if(filters.gradeId&&'grade:'+(row.grade??'unknown')!==filters.gradeId)return false;
    if(filters.structureId&&(!selectedStructures||!selectedStructures.has(row.character)))return false;
    if(filters.learningStage&&row.learningPath?.suggestedStage!==filters.learningStage)return false;
    return true;
   });
  }
  function groupsForKanji(character){if(!byCharacter.has(character))return [];return [...groups.values()].filter(group=>group.dimension==='status'?group.id==='status:'+getStatus(character):members.get(group.id).has(character))}
  function statistics(id,filters={}){const matched=new Set(query(filters).map(r=>r.character)),rows=groupMembers(id).filter(r=>matched.has(r.character));return {total:rows.length,mastered:rows.filter(r=>getStatus(r.character)==='mastered').length,learning:rows.filter(r=>getStatus(r.character)==='learning').length}}
  const componentNodes=new Map((bundle.componentNodes||[]).map(n=>[n.id,n]));
  const allNodes=new Map([...byId,...componentNodes]),reverseComponents=new Map();
  for(const node of allNodes.values())for(const part of node.components||[]){if(!allNodes.has(part.nodeId))throw Error('Unknown component: '+part.nodeId);if(!reverseComponents.has(part.nodeId))reverseComponents.set(part.nodeId,new Set());reverseComponents.get(part.nodeId).add(node.id)}
  function componentsOf(character,recursive=false){
   if(graphIndex)return graphIndex.componentsOf(character,recursive);
   const root=byCharacter.get(character)||allNodes.get(character);if(!root)return [];
   const result=[];
   function visit(node,path,ancestors){if(ancestors.has(node.id))throw Error('Component cycle');const next=new Set([...ancestors,node.id]);for(const part of node.components||[]){const entry={...part,path:[...path,part.occurrence]};result.push(entry);if(recursive)visit(allNodes.get(part.nodeId),entry.path,next)}}
   visit(root,[],new Set());return result;
  }
  function kanjiContainingComponent(nodeId,recursive=false){
   if(graphIndex)return graphIndex.kanjiContainingComponent(nodeId,recursive);
   const found=new Set(),queue=[nodeId],visited=new Set();
   while(queue.length){const id=queue.shift();if(visited.has(id))continue;visited.add(id);for(const parent of reverseComponents.get(id)||[]){if(byId.has(parent))found.add(parent);if(recursive)queue.push(parent)}}
   return records.filter(r=>found.has(r.id));
  }
  return {groups,query,groupsForKanji,kanjiInGroup:groupMembers,statistics,componentsOf,kanjiContainingComponent,graph:graphIndex,
   sameRadical:character=>{const row=byCharacter.get(character);return row?groupMembers(row.radical.id):[]},
   sharedTopics:character=>{const ids=groupsForKanji(character).filter(g=>g.dimension==='topic'&&g.id!=='topic:unclassified').map(g=>g.id);return records.filter(r=>r.character!==character&&ids.some(id=>members.get(id).has(r.character)))}};
 }
 return {createIndex,frequencyId,gradeLabel};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiClassification;
