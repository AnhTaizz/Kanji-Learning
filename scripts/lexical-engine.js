'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KanjiLexicon=api})(typeof window!=='undefined'?window:globalThis,()=>{
 const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 const accented=s=>String(s??'').normalize('NFC').toLowerCase().trim().replace(/\s+/g,' ');
 const HAS_JA=/[ぁ-ゖァ-ヺ一-龯]/;
 const GODAN_I={い:'う',き:'く',ぎ:'ぐ',し:'す',ち:'つ',に:'ぬ',び:'ぶ',み:'む',り:'る'};
 const GODAN_A={わ:'う',か:'く',が:'ぐ',さ:'す',た:'つ',な:'ぬ',ば:'ぶ',ま:'む',ら:'る'};
 const GODAN_E={え:'う',け:'く',げ:'ぐ',せ:'す',て:'つ',ね:'ぬ',べ:'ぶ',め:'む',れ:'る'};
 const GODAN_O={お:'う',こ:'く',ご:'ぐ',そ:'す',と:'つ',の:'ぬ',ぼ:'ぶ',も:'む',ろ:'る'};
 const TE_RULES=[
  ['って',['う','つ','る']],['った',['う','つ','る']],['んで',['ぬ','ぶ','む']],['んだ',['ぬ','ぶ','む']],
  ['いて',['く']],['いた',['く']],['いで',['ぐ']],['いだ',['ぐ']],['して',['す']],['した',['す']],
 ];
 const DECONJ_SUFFIXES=[
  // Irregulars
  ['しませんでした','する','thể lịch sự quá khứ phủ định',null],['しません','する','thể lịch sự phủ định',null],
  ['しました','する','thể lịch sự quá khứ',null],['します','する','thể lịch sự',null],
  ['している','する','thể đang diễn ra',null],['していた','する','thể đang diễn ra (quá khứ)',null],
  ['してる','する','thể đang diễn ra',null],['してた','する','thể đang diễn ra (quá khứ)',null],
  ['しない','する','thể phủ định',null],['しなかった','する','quá khứ phủ định',null],
  ['して','する','thể て',null],['した','する','thể quá khứ',null],['すれば','する','thể điều kiện',null],
  ['される','する','thể bị động',null],['させる','する','thể sai khiến',null],['できる','する','thể khả năng',null],
  ['きませんでした','くる','thể lịch sự quá khứ phủ định',null],['きません','くる','thể lịch sự phủ định',null],
  ['きました','くる','thể lịch sự quá khứ',null],['きます','くる','thể lịch sự',null],
  ['来ませんでした','来る','thể lịch sự quá khứ phủ định',null],['来ません','来る','thể lịch sự phủ định',null],
  ['来ました','来る','thể lịch sự quá khứ',null],['来ます','来る','thể lịch sự',null],
  ['こない','くる','thể phủ định',null],['こなかった','くる','quá khứ phủ định',null],['こられる','くる','thể bị động/khả năng',null],
  ['来ない','来る','thể phủ định',null],['来なかった','来る','quá khứ phủ định',null],['来られる','来る','thể bị động/khả năng',null],
  ['きて','くる','thể て',null],['きた','くる','thể quá khứ',null],['来て','来る','thể て',null],['来た','来る','thể quá khứ',null],
  ['よかった','いい','quá khứ (tính từ)',null],['よくない','いい','phủ định (tính từ)',null],['よくなかった','いい','quá khứ phủ định',null],
  ['よかった','よい','quá khứ (tính từ)',null],['よくない','よい','phủ định (tính từ)',null],
  // Polite
  ['ませんでした','','thể lịch sự quá khứ phủ định','masu'],['ません','','thể lịch sự phủ định','masu'],
  ['ました','','thể lịch sự quá khứ','masu'],['ます','','thể lịch sự','masu'],
  // Progressive / completion
  ['ていません','','đang không diễn ra','te'],['ていない','','đang không diễn ra','te'],
  ['ていた','','đang diễn ra (quá khứ)','te'],['てた','','đang diễn ra (quá khứ)','te'],
  ['ている','','thể đang diễn ra','te'],['てる','','thể đang diễn ra','te'],
  ['てしまった','','đã hoàn tất/lỡ','te'],['てしまう','','hoàn tất/lỡ','te'],
  ['でいません','','đang không diễn ra','de'],['でいない','','đang không diễn ra','de'],
  ['でいた','','đang diễn ra (quá khứ)','de'],['でいる','','thể đang diễn ra','de'],
  ['でしまった','','đã hoàn tất/lỡ','de'],['でしまう','','hoàn tất/lỡ','de'],
  // Desiderative (たい)
  ['たくなかった','','mong muốn quá khứ phủ định','masu'],['たくない','','mong muốn phủ định','masu'],
  ['たかった','','mong muốn quá khứ','masu'],['たい','','thể mong muốn (〜たい)','masu'],
  // Conditional
  ['たら','','thể điều kiện (〜たら)','ta'],['だら','','thể điều kiện (〜だら)','da'],
  ['れば','','thể điều kiện','eba'],['ば','','thể điều kiện','eba'],
  // i-Adjective (before generic ない/なかった so 高くなかった prioritizes i-adj)
  ['くなかった','','quá khứ phủ định (tính từ い)','iadj'],['くない','','phủ định (tính từ い)','iadj'],
  ['かった','','quá khứ (tính từ い)','iadj'],['くて','','thể て (tính từ い)','iadj'],
  ['く','','dạng phó từ (tính từ い)','iadj'],['さ','','danh từ hóa (tính từ い)','iadj'],
  // Negative / Past negative
  ['なかった','','quá khứ phủ định','nai'],['なくて','','thể phủ định (〜なくて)','nai'],
  ['ない','','thể phủ định','nai'],['ずに','','không làm (〜ずに)','nai'],['ず','','không làm (〜ず)','nai'],
  // Causative / Passive / Potential
  ['させられる','','thể sai khiến bị động','passive'],
  ['させる','','thể sai khiến','causative'],['させた','','thể sai khiến (quá khứ)','causative'],['させない','','thể sai khiến (phủ định)','causative'],
  ['られる','','thể bị động/khả năng','passive'],['られた','','thể bị động/khả năng (quá khứ)','passive'],
  ['られない','','thể bị động/khả năng (phủ định)','passive'],['られます','','thể bị động/khả năng (lịch sự)','passive'],
  ['れて','','thể bị động/khả năng','passive'],['れた','','thể bị động/khả năng (quá khứ)','passive'],
  ['れない','','thể bị động/khả năng (phủ định)','passive'],['れる','','thể bị động/khả năng','passive'],
  ['せる','','thể sai khiến','causative'],
  // Basic te/ta & volitional
  ['て','','thể て','te'],['た','','thể quá khứ','ta'],['で','','thể て','de'],['だ','','thể quá khứ','da'],
  ['よう','','thể ý chí','vol-ichi'],['おう','','thể ý chí','vol-go'],['こう','','thể ý chí','vol-go'],
  ['ごう','','thể ý chí','vol-go'],['そう','','thể ý chí','vol-go'],['とう','','thể ý chí','vol-go'],
  ['のう','','thể ý chí','vol-go'],['ぼう','','thể ý chí','vol-go'],['もう','','thể ý chí','vol-go'],
  ['ろう','','thể ý chí','vol-go'],
 ];
 function deconjugateStep(word){
  const out=[];const add=(base,reason)=>{if(base&&base!==word)out.push({base,reason})};
  if(word==='行って'||word==='行った')add('行く',word==='行って'?'thể て':'thể quá khứ');
  if(word==='いって'||word==='いった')add('いく',word==='いって'?'thể て':'thể quá khứ');
  for(const [suf,fixed,reason,kind] of DECONJ_SUFFIXES){
   if(!word.endsWith(suf))continue;
   const stem=word.slice(0,word.length-suf.length);
   if(kind===null){if(stem.length||word===suf)add(stem+fixed,reason);continue}
   if(!stem.length)continue;
   const last=stem.slice(-1),head=stem.slice(0,-1);
   if(kind==='masu'){
    add(stem+'る',reason);
    if(GODAN_I[last])add(head+GODAN_I[last],reason);
   }else if(kind==='nai'){
    add(stem+'る',reason);
    if(GODAN_A[last])add(head+GODAN_A[last],reason);
    if(stem.endsWith('く')&&stem.length>=2)add(stem.slice(0,-1)+'い',reason);
    if(last==='し')add(head+'する',reason);
    if(last==='こ')add(head+'くる',reason);
    if(last==='来')add(head+'来る',reason);
   }else if(kind==='iadj'){
    add(stem+'い',reason);
   }else if(kind==='te'||kind==='ta'||kind==='de'||kind==='da'){
    if(stem==='行っ'||stem==='いっ')add(stem.slice(0,-1)+'く',reason);
    add(stem+'る',reason);
    const full=stem+(kind==='te'?'て':kind==='ta'?'た':kind==='de'?'で':'だ');
    for(const [tSuf,bases] of TE_RULES){
     if(full.endsWith(tSuf)&&full.length>tSuf.length){const ts=full.slice(0,full.length-tSuf.length);for(const b of bases)add(ts+b,reason)}
    }
   }else if(kind==='passive'||kind==='causative'){
    add(stem+'る',reason);
    if(GODAN_A[last])add(head+GODAN_A[last],reason);
    if(suf==='れる'&&GODAN_E[last])add(head+GODAN_E[last],'thể khả năng');
    if(suf.startsWith('られ')){add(stem+'れる',reason);add(stem+'る',reason)}
   }else if(kind==='eba'){
    if(suf==='れば')add(stem+'る',reason);
    if(GODAN_E[last])add(head+GODAN_E[last],reason);
   }else if(kind==='vol-ichi'){
    add(stem+'る',reason);
   }else if(kind==='vol-go'){
    const mapChar=GODAN_O[suf[0]];if(mapChar)add(stem+mapChar,reason);
   }
  }
  // Potential godan e-row + る (e.g. 書ける -> 書く, 読める -> 読む)
  if(word.length>=3&&word.endsWith('る')){
   const pre=word.slice(-2,-1),head=word.slice(0,-2);
   if(GODAN_E[pre])add(head+GODAN_E[pre],'thể khả năng');
  }
  return out;
 }
 function deconjugate(raw){
  const q=String(raw??'').trim();
  if(!q||!HAS_JA.test(q))return [];
  const results=[],seen=new Set([q]);
  const step1=deconjugateStep(q);
  for(const item of step1){
   if(!seen.has(item.base)){seen.add(item.base);results.push(item)}
  }
  // Chain step 2 for compound inflections (e.g. 食べられなかった -> 食べられる -> 食べる)
  for(const item of step1){
   if(!HAS_JA.test(item.base))continue;
   for(const sub of deconjugateStep(item.base)){
    if(!seen.has(sub.base)){seen.add(sub.base);results.push({base:sub.base,reason:`${item.reason} → ${sub.reason}`})}
   }
  }
  return results;
 }
 function create(bundle){
  const byChar=new Map(bundle.records.map(k=>[k.character,k]));
  function hanVietReading(c){const overrides=new Map((c.hanVietContext?.readings||[]).map(r=>[r.characterIndex,r.hanViet]));return [...c.spelling].map((ch,i)=>overrides.get(i)||byChar.get(ch)?.hanViet||'').filter(Boolean).join(' ')}
  function searchHanViet(c){return hanVietReading(c)+' '+(c.hanVietContext?.actualVietnamese||'')}
  let index=null;const data=bundle.lexicon||{entries:[],sentences:[]},metrics={initialized:false,indexMs:null};
  function ready(){if(index)return index;const start=performance.now(),entries=new Map(),forms=new Map(),byKanji=new Map(),sentences=new Map(data.sentences.map(s=>[s.id,s]));
   for(const e of data.entries){entries.set(e.id,e);for(const c of e.combinations){const senses=e.senses.filter(s=>c.senseIds.includes(s.id)),vi=senses.flatMap(s=>s.meaningVi),sp=e.spellings.find(s=>s.text===c.spelling);const joint=c.priority.reading.filter(t=>c.priority.spelling.includes(t));const row={entry:e,form:c,senses,meaningVi:[...new Set(vi)],hanVietSearch:accented(hanVietReading(c)),search:norm(c.spelling+' '+c.reading+' '+vi.join(' ')+' '+searchHanViet(c)),rank:[vi.length?0:1,sp?.labels.some(t=>/search-only|rarely/.test(t))?1:0,joint.length?0:1,c.spelling.length,c.id]};forms.set(c.id,row);for(const id of new Set(c.kanjiOccurrences.map(o=>o.kanjiId))){if(!byKanji.has(id))byKanji.set(id,[]);byKanji.get(id).push(row)}}}
   index={entries,forms,byKanji,sentences};metrics.initialized=true;metrics.indexMs=performance.now()-start;return index;
  }
  function compare(a,b){for(let i=0;i<a.rank.length;i++){const x=a.rank[i],y=b.rank[i];if(x!==y)return typeof x==='number'?x-y:x<y?-1:1}return 0}
  function search({kanjiId=null,query='',translatedOnly=false,offset=0,limit=12}={}){
   const i=ready(),raw=query.trim(),q=norm(raw);
   const pool=kanjiId?i.byKanji.get(kanjiId)||[]:[...i.forms.values()];
   const exact=accented(raw),phrase=(text,term)=>(' '+text+' ').includes(' '+term+' ');
   // Keep accent-insensitive recall, but don't let Vietnamese gloss mentions
   // or a different tone (bạch) bury an exact Hán Việt reading (bách).
   const relevance=r=>{
    if(accented(r.form.spelling)===exact||accented(r.form.reading)===exact)return 0;
    if(r.hanVietSearch===exact)return 1;
    if(phrase(r.hanVietSearch,exact))return 2;
    const folded=norm(r.hanVietSearch);
    if(folded===q)return 3;
    if(phrase(folded,q))return 4;
    return 5;
   };
   const direct=pool.filter(r=>(!q||r.search.includes(q))&&(!translatedOnly||r.meaningVi.length)).sort((a,b)=>(q?relevance(a)-relevance(b):0)||compare(a,b));
   const seen=new Set(direct.map(r=>r.form.id)),extra=[],deconjugated=[];
   if(raw&&HAS_JA.test(raw)){
    const cands=deconjugate(raw);
    for(const cand of cands){
     const matched=pool.filter(r=>(r.form.spelling===cand.base||r.form.reading===cand.base)&&(!translatedOnly||r.meaningVi.length)&&!seen.has(r.form.id));
     if(matched.length){
      matched.sort(compare);
      for(const m of matched){seen.add(m.form.id);extra.push(m)}
      deconjugated.push({surface:raw,base:cand.base,reason:cand.reason,count:matched.length});
     }
    }
   }
   const rows=[...direct,...extra];
   return {total:rows.length,rows:rows.slice(Math.max(0,offset),Math.max(0,offset)+Math.max(1,Math.min(100,limit))),deconjugated};
  }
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
  return {ready,search,form,entry,readingMap,sentences,practiceReferences,overview,readingExamples,wordLearning,deconjugate,metrics};
 }
 return {create,deconjugate};
});
