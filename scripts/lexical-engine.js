'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KanjiLexicon=api})(typeof window!=='undefined'?window:globalThis,()=>{
 const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 function create(bundle){
  let index=null;const data=bundle.lexicon||{entries:[],sentences:[]},metrics={initialized:false,indexMs:null};
  function ready(){if(index)return index;const start=performance.now(),entries=new Map(),forms=new Map(),byKanji=new Map(),sentences=new Map(data.sentences.map(s=>[s.id,s]));
   for(const e of data.entries){entries.set(e.id,e);for(const c of e.combinations){const senses=e.senses.filter(s=>c.senseIds.includes(s.id)),vi=senses.flatMap(s=>s.meaningVi),sp=e.spellings.find(s=>s.text===c.spelling);const joint=c.priority.reading.filter(t=>c.priority.spelling.includes(t));const row={entry:e,form:c,senses,meaningVi:[...new Set(vi)],search:norm(c.spelling+' '+c.reading+' '+vi.join(' ')),rank:[vi.length?0:1,sp?.labels.some(t=>/search-only|rarely/.test(t))?1:0,joint.length?0:1,c.spelling.length,c.id]};forms.set(c.id,row);for(const id of new Set(c.kanjiOccurrences.map(o=>o.kanjiId))){if(!byKanji.has(id))byKanji.set(id,[]);byKanji.get(id).push(row)}}}
   index={entries,forms,byKanji,sentences};metrics.initialized=true;metrics.indexMs=performance.now()-start;return index;
  }
  function compare(a,b){for(let i=0;i<a.rank.length;i++){const x=a.rank[i],y=b.rank[i];if(x!==y)return typeof x==='number'?x-y:x<y?-1:1}return 0}
  function search({kanjiId=null,query='',translatedOnly=false,offset=0,limit=12}={}){const i=ready(),q=norm(query.trim());const rows=(kanjiId?i.byKanji.get(kanjiId)||[]:[...i.forms.values()]).filter(r=>(!q||r.search.includes(q))&&(!translatedOnly||r.meaningVi.length)).sort(compare);return {total:rows.length,rows:rows.slice(Math.max(0,offset),Math.max(0,offset)+Math.max(1,Math.min(100,limit)))}}
  function form(id){return ready().forms.get(id)||null}
  function entry(id){return ready().entries.get(id)||null}
  function readingMap(kanjiId){const kanji=bundle.records.find(k=>k.id===kanjiId);if(!kanji)return null;const rows=ready().byKanji.get(kanjiId)||[];
   return {kanjiId,readings:[...kanji.onyomi.map(reading=>({reading,kind:'On'})),...kanji.kunyomi.map(reading=>({reading,kind:'Kun'}))].map(r=>({...r,examples:rows.flatMap(row=>row.form.assignments.filter(a=>a.kanjiId===kanjiId&&a.dictionaryReading===r.reading).map(a=>({entryId:row.entry.id,combinationId:row.form.id,spelling:row.form.spelling,reading:row.form.reading,...a})))})),unresolved:rows.filter(row=>!row.form.assignments.some(a=>a.kanjiId===kanjiId)).map(row=>({entryId:row.entry.id,combinationId:row.form.id,spelling:row.form.spelling,reading:row.form.reading,status:'unresolved'}))};
  }
  function sentences({kanjiId=null,combinationId=null,query=''}={}){return [...ready().sentences.values()].filter(s=>(!kanjiId||s.kanjiIds.includes(kanjiId))&&(!combinationId||s.targets.some(t=>t.combinationId===combinationId))&&(!query||norm(s.text+' '+s.meaningVi).includes(norm(query))))}
  function practiceReferences({kanjiId=null,combinationId=null,sentenceId=null}={}){
   const refs=[];if(kanjiId){if(!bundle.records.some(k=>k.id===kanjiId))return refs;for(const kind of ['kanji-meaning','kanji-hanviet','kanji-reading','component-build'])refs.push({id:'practice:'+kind+':'+kanjiId,kind,targetId:kanjiId});for(const g of bundle.learning.confusionGroups.filter(g=>g.nodeIds.includes(kanjiId)))refs.push({id:'practice:confusion:'+g.id,kind:'confusion',targetId:g.id})}
   if(combinationId&&form(combinationId))for(const kind of ['word-meaning','word-kana'])refs.push({id:'practice:'+kind+':'+combinationId,kind,targetId:combinationId});
   if(sentenceId){const s=ready().sentences.get(sentenceId);for(const t of s?.targets||[])refs.push({id:'practice:cloze:'+sentenceId+':'+t.start+':'+t.combinationId,kind:'sentence-cloze',targetId:sentenceId,span:{start:t.start,end:t.end},combinationId:t.combinationId,senseId:t.senseId})}
   return refs;
  }
  return {ready,search,form,entry,readingMap,sentences,practiceReferences,metrics};
 }
 return {create};
});
