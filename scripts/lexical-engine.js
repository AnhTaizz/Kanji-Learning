'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KanjiLexicon=api})(typeof window!=='undefined'?window:globalThis,()=>{
 const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 function create(bundle){
  const byChar=new Map(bundle.records.map(k=>[k.character,k]));
  function searchHanViet(c){const overrides=new Map((c.hanVietContext?.readings||[]).map(r=>[r.characterIndex,r.hanViet]));return [...c.spelling].map((ch,i)=>overrides.get(i)||byChar.get(ch)?.hanViet||'').filter(Boolean).join(' ')+' '+(c.hanVietContext?.actualVietnamese||'')}
  let index=null;const data=bundle.lexicon||{entries:[],sentences:[]},metrics={initialized:false,indexMs:null};
  function ready(){if(index)return index;const start=performance.now(),entries=new Map(),forms=new Map(),byKanji=new Map(),sentences=new Map(data.sentences.map(s=>[s.id,s]));
   for(const e of data.entries){entries.set(e.id,e);for(const c of e.combinations){const senses=e.senses.filter(s=>c.senseIds.includes(s.id)),vi=senses.flatMap(s=>s.meaningVi),sp=e.spellings.find(s=>s.text===c.spelling);const joint=c.priority.reading.filter(t=>c.priority.spelling.includes(t));const row={entry:e,form:c,senses,meaningVi:[...new Set(vi)],search:norm(c.spelling+' '+c.reading+' '+vi.join(' ')+' '+searchHanViet(c)),rank:[vi.length?0:1,sp?.labels.some(t=>/search-only|rarely/.test(t))?1:0,joint.length?0:1,c.spelling.length,c.id]};forms.set(c.id,row);for(const id of new Set(c.kanjiOccurrences.map(o=>o.kanjiId))){if(!byKanji.has(id))byKanji.set(id,[]);byKanji.get(id).push(row)}}}
   index={entries,forms,byKanji,sentences};metrics.initialized=true;metrics.indexMs=performance.now()-start;return index;
  }
  function compare(a,b){for(let i=0;i<a.rank.length;i++){const x=a.rank[i],y=b.rank[i];if(x!==y)return typeof x==='number'?x-y:x<y?-1:1}return 0}
  function search({kanjiId=null,query='',translatedOnly=false,offset=0,limit=12}={}){const i=ready(),q=norm(query.trim());const rows=(kanjiId?i.byKanji.get(kanjiId)||[]:[...i.forms.values()]).filter(r=>(!q||r.search.includes(q))&&(!translatedOnly||r.meaningVi.length)).sort(compare);return {total:rows.length,rows:rows.slice(Math.max(0,offset),Math.max(0,offset)+Math.max(1,Math.min(100,limit)))}}
  function form(id){return ready().forms.get(id)||null}
  // Only authored, source-concordant assignments support per-character teaching.
  // Exact-anchor candidates remain available in Reading Map, never promoted here.
  function readingExamples(kanjiId,reading){return (ready().byKanji.get(kanjiId)||[]).filter(r=>r.form.alignmentStatus==='editorial-self-review'&&r.form.assignments.some(a=>a.kanjiId===kanjiId&&a.dictionaryReading===reading&&a.reviewStatus==='editorial-self-review-independent-pending')).sort(compare)}
  function overview(kanjiId,{reading=null,limit=5}={}){
   const mapped=r=>r.form.alignmentStatus==='editorial-self-review'&&r.form.assignments.some(a=>a.kanjiId===kanjiId);
   const rows=reading?readingExamples(kanjiId,reading):(ready().byKanji.get(kanjiId)||[]).slice();
   const priority=r=>r.form.priority.reading.filter(t=>r.form.priority.spelling.includes(t)),common=r=>priority(r).some(t=>['ichi1','news1','spec1','gai1'].includes(t)),frequency=r=>Math.min(99,...priority(r).filter(t=>/^nf\d+$/.test(t)).map(t=>Number(t.slice(2))));
   rows.sort((a,b)=>Number(!a.meaningVi.length)-Number(!b.meaningVi.length)||Number(!mapped(a))-Number(!mapped(b))||Number(!common(a))-Number(!common(b))||frequency(a)-frequency(b)||compare(a,b));
   const max=Math.min(5,Math.max(1,limit)),seen=new Set(),unique=[],picked=[],suffixCount=new Map(),readingUsed=new Set();
   for(const r of rows){if(!seen.has(r.entry.id)){seen.add(r.entry.id);unique.push(r)}}
   // Diversity pass: avoid 5 near-identical words (e.g. 月曜日/火曜日/水曜日/木曜日/金曜日 for 日) and prefer varied readings.
   const suffixOf=s=>s.length>=3?s.slice(-2):'';
   const readingOf=r=>r.form.alignmentStatus==='editorial-self-review'?(r.form.assignments.find(a=>a.kanjiId===kanjiId)?.dictionaryReading||''):'';
   for(const pass of [0,1]){
    for(const r of unique){
     if(picked.length>=max)break;
     if(picked.includes(r))continue;
     const suf=suffixOf(r.form.spelling),rd=readingOf(r);
     if(pass===0&&suf&&(suffixCount.get(suf)||0)>=1)continue;
     if(pass===0&&rd&&readingUsed.has(rd)&&unique.some(u=>!picked.includes(u)&&u.meaningVi.length&&readingOf(u)&&!readingUsed.has(readingOf(u))))continue;
     picked.push(r);if(suf)suffixCount.set(suf,(suffixCount.get(suf)||0)+1);if(rd)readingUsed.add(rd);
    }
   }
   return picked;
  }
  function wordLearning(id){
   const row=form(id);if(!row)return null;
   const contextual=new Map((row.form.hanVietContext?.readings||[]).map(a=>[a.characterIndex,a.hanViet]));
   const parts=[...row.form.spelling].map((character,characterIndex)=>{
    const kanji=byChar.get(character),a=row.form.alignmentStatus==='editorial-self-review'?row.form.assignments.find(a=>a.characterIndex===characterIndex&&a.kanjiId===kanji?.id&&a.reviewStatus==='editorial-self-review-independent-pending'):null;
    return {character,characterIndex,kanjiId:kanji?.id||null,hanViet:contextual.get(characterIndex)||kanji?.hanViet||null,dictionaryReading:a?.dictionaryReading||null,surfaceReading:a?.surfaceReading||null,isKana:/^[ぁ-ゖァ-ヺー]$/.test(character)};
   });
   const complete=parts.every(p=>p.isKana||p.hanViet),kanjiParts=parts.filter(p=>p.kanjiId);
   return {row,parts,hanViet:complete&&kanjiParts.length?kanjiParts.map((p,i)=>i?p.hanViet.toLocaleLowerCase('vi'):p.hanViet).join(' '):null,actualVietnamese:row.form.hanVietContext?.actualVietnamese||null};
  }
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
  return {ready,search,form,entry,readingMap,sentences,practiceReferences,overview,readingExamples,wordLearning,metrics};
 }
 return {create};
});
