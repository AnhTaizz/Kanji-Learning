'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KanjiPractice=api})(typeof window!=='undefined'?window:globalThis,()=>{
 const VERSION='practice-v1',TYPES={
  'kanji-meaning':'Kanji → nghĩa Việt','kanji-hanviet':'Kanji → Hán Việt','hanviet-kanji':'Hán Việt → Kanji',
  'word-kana':'Từ → kana','kanji-reading':'Reading trong từ','word-meaning':'Từ → nghĩa Việt','meaning-word':'Nghĩa Việt → từ',
  'confusion':'Phân biệt chữ','sentence-cloze':'Điền từ trong câu','word-context':'Chọn từ theo ngữ cảnh',
  'builder-recall':'Ghép từ nghĩa / Hán Việt','builder-copy':'Nhìn chữ, chọn thành phần',
  'stroke-order':'Thứ tự nét','guided-trace':'Viết theo mẫu','free-write':'Tự nhớ và viết'};
 const unique=a=>[...new Set(a)],norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '),vi=s=>norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 const kana=s=>norm(s).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
 // Version fingerprint is paired with an exact signature in personal storage; hash collisions cannot reuse a schedule.
 function fingerprint(s){let a=2166136261,b=2246822519;for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b^s.charCodeAt(i),3266489917)}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
 function legalSenses(e,f){const r=e.readings.find(r=>r.text===f.reading);if(!e.sourceVersion||!e.locator||!r||r.noKanji&&f.spelling!==r.text||r.restrictions.length&&!r.restrictions.includes(f.spelling)||!r.noKanji&&e.spellings.length&&!e.spellings.some(k=>k.text===f.spelling))return [];
  return e.senses.filter(s=>f.senseIds.includes(s.id)&&(!s.spellingRestrictions.length||s.spellingRestrictions.includes(f.spelling))&&(!s.readingRestrictions.length||s.readingRestrictions.includes(f.reading))&&s.sourceGlosses.length);
 }
 function manualAlignment(f,records){if(f.alignmentStatus!=='editorial-self-review'||!f.assignments.length)return false;const chars=[...f.spelling],assigned=new Map();
  for(const a of f.assignments){const r=records.get(a.kanjiId);if(!r||!Number.isInteger(a.characterIndex)||chars[a.characterIndex]!==r.character||![...r.onyomi,...r.kunyomi].includes(a.dictionaryReading)||!a.surfaceReading||!a.method||!a.reviewStatus||assigned.has(a.characterIndex))return false;assigned.set(a.characterIndex,a.surfaceReading)}
  if(chars.every((c,i)=>assigned.has(i)||/^[ぁ-ゖー]$/.test(c))&&kana(chars.map((c,i)=>assigned.get(i)||c).join(''))!==kana(f.reading))return false;return true;
 }
 function partition(bundle,row,glyph,nodeIndex=null){
  if(!glyph||!['structure:left-right','structure:top-bottom','structure:left-middle-right','structure:top-middle-bottom'].includes(row.structure))return null;
  const root=glyph.occurrences.find(o=>o.id===glyph.rootOccurrenceId),parts=root?.children.map(id=>glyph.occurrences.find(o=>o.id===id));
  if(!parts||parts.length<2||parts.length>3)return null;
  const axis=row.structure.includes('left')?'horizontal':'vertical',positions=axis==='horizontal'?(parts.length===2?['left','right']:['left','middle','right']):(parts.length===2?['top','bottom']:['top','middle','bottom']);
  const nodes=nodeIndex||new Map([...bundle.records,...bundle.componentNodes].map(n=>[n.id,n]));let strokes=[];
  for(let i=0;i<parts.length;i++){const p=parts[i],n=nodes.get(p.physicalNodeId||p.nodeId);
   if(p.partial||p.variant||p.incompleteParts||p.selfElementSubset||p.split||p.position!==positions[i]||!p.strokeIds.length||!n||['fragment','variant'].includes(n.kind)||n.character!==p.element||[...p.element].length!==1)return null;
   // Source occurrence remains the exercise target. No standalone subtree is substituted.
   strokes.push(...p.strokeIds);
  }
  if(new Set(strokes).size!==strokes.length||strokes.length!==glyph.strokes.length||glyph.strokes.some(s=>!strokes.includes(s.id)))return null;
  return {glyphId:glyph.id,rootOccurrenceId:root.id,axis,parts:parts.map((p,i)=>({occurrenceId:p.id,nodeId:p.physicalNodeId||p.nodeId,element:p.element,position:positions[i],strokeIds:p.strokeIds,locator:p.evidenceLocator}))};
 }
 function create(bundle,curated={meaningChoices:[],kanaChoices:[]}){
  const meaningChoices=new Map(curated.meaningChoices.map(x=>[x.target,x])),kanaChoices=new Map(curated.kanaChoices.map(x=>[x.spelling,x]));
  let cache=null;const metrics={initialized:false,indexMs:null};
  function ready(){if(cache)return cache;const start=performance.now(),records=new Map(bundle.records.map(r=>[r.id,r])),glyphs=new Map(bundle.graph.glyphs.map(g=>[g.rootNodeId,g])),entries=new Map(),forms=new Map(),sentences=new Map(),groups=new Map(bundle.learning.confusionGroups.map(g=>[g.id,g])),cards=[],byId=new Map(),excluded={meaning:[],builder:[],writing:[],freeRecall:[],readingUnresolved:[]};
   const nodeIndex=new Map([...bundle.records,...bundle.componentNodes].map(n=>[n.id,n]));
   // Editorial notes alone do not change a question. Version the reading values
   // actually used by that task, retaining legacy keys when its content agrees.
   const selectedHVEvidence=(r,values)=>[{sourceId:'hanviet-editorial',locator:'data/hanviet-curated.json#'+r.character,version:fingerprint(JSON.stringify(values))}];
   function readingEvidence(r,withAlternatives){
    const s=r?.hanVietSelection;if(!s)return [];
    const next=withAlternatives?unique([r.hanViet,...r.hanVietAlternatives]):[r.hanViet];
    const saved=s.practiceCompatibility;
    if(saved){const values=withAlternatives?unique([saved.primary,...saved.alternatives]):[saved.primary];if(JSON.stringify(next)===JSON.stringify(values))return [{sourceId:'hanviet-editorial',locator:'data/hanviet-curated.json#'+r.character,version:saved.version}];}
    const prior=withAlternatives?(Array.isArray(s.previousAlternatives)?unique([s.previousPrimary,...s.previousAlternatives]):null):[s.previousPrimary];
    return JSON.stringify(next)===JSON.stringify(prior)?[]:selectedHVEvidence(r,next);
   }
   function membershipEvidence(r,key){
    const s=r.hanVietSelection;if(!s)return [];
    const saved=s.practiceCompatibility;if(saved&&[saved.primary,...saved.alternatives].map(norm).includes(key))return [{sourceId:'hanviet-editorial',locator:'data/hanviet-curated.json#'+r.character,version:saved.version}];
    const prior=Array.isArray(s.previousAlternatives)?[s.previousPrimary,...s.previousAlternatives].map(norm):null;
    return prior?.includes(key)?[]:selectedHVEvidence(r,[key]);
   }
   const hintKey=r=>JSON.stringify([norm(r.hanViet),(r.meaningNotes?.commonVi?.length?r.meaningNotes.commonVi:r.meaningVi).map(norm).sort()]),hintCounts=new Map();for(const r of records.values()){const key=hintKey(r);hintCounts.set(key,(hintCounts.get(key)||0)+1)}
   function add(type,targetId,kanjiIds,answers,context={},evidence=[]){
    answers=answers.filter(x=>typeof x==='string'&&x.trim());if(!type.startsWith('builder-'))answers=unique(answers);if(!answers.length)return;
    // Phase 7.1 added meanings to previously untranslated records. These three
    // tasks neither prompt nor answer with meaning: preserve their legacy context
    // and exact key. Builder recall/free writing still version changed cues normally.
    const row=records.get(targetId),notes=row?.meaningNotes;
    if(['builder-copy','stroke-order','guided-trace'].includes(type)&&notes?.batchId?.startsWith('7.1-')&&Array.isArray(notes.previousTranslation?.meaningVi)&&!notes.previousTranslation.meaningVi.length)context={...context,meaning:[]};
    // These tasks show the glyph and use only canonical paths/parts. Preserve
    // the legacy, non-displayed hint in their signature when a reading is corrected.
    if(['builder-copy','stroke-order','guided-trace'].includes(type)&&row?.hanVietSelection)context={...context,hanViet:row.hanVietSelection.previousPrimary};
    if(['kanji-hanviet','builder-recall','free-write'].includes(type))evidence=[...evidence,...readingEvidence(row,type==='kanji-hanviet')];
    const choice=type==='kanji-meaning'?meaningChoices.get(context.character):type==='word-kana'?kanaChoices.get(context.spelling):null;if(choice)context={...context,choice};
    const id='practice:'+type+':'+targetId,signature=JSON.stringify([VERSION,type,targetId,answers,context,evidence]),contentVersion=fingerprint(signature);
    const card={id,type,targetId,kanjiIds:unique(kanjiIds),answers,context,evidence,contentVersion,signature,key:id+'@'+contentVersion,eligibility:'eligible',reviewStatus:'source-concordant-editorial-review-pending'};
    if(byId.has(id))throw Error('Duplicate exercise ID: '+id);cards.push(card);byId.set(id,card);
   }
   const byHV=new Map();
   for(const r of records.values()){
    const common=r.meaningNotes?.commonVi?.length?r.meaningNotes.commonVi:r.meaningVi,ev=r.sources.filter(s=>s.sourceId==='kanjidic2'||s.sourceId==='knowledge-editorial').map(s=>({...s,version:bundle.sources[s.sourceId]?.version||null}));
    if(common.length)add('kanji-meaning',r.id,[r.id],common,{character:r.character,short:r.shortMeaningVi},ev);else excluded.meaning.push(r.id);
    if(r.hanViet){add('kanji-hanviet',r.id,[r.id],unique([r.hanViet,...r.hanVietAlternatives]),{character:r.character},ev);const k=norm(r.hanViet);if(!byHV.has(k))byHV.set(k,[]);byHV.get(k).push(r)}
    const g=glyphs.get(r.id),p=partition(bundle,r,g,nodeIndex);
    if(p){for(const type of ['builder-copy',...(r.hanViet||common.length?['builder-recall']:[])])add(type,r.id,[r.id],p.parts.map(x=>x.nodeId),{partition:p,character:r.character,hanViet:r.hanViet,meaning:common},p.parts.map(x=>({sourceId:'kanjivg',version:bundle.sources.kanjivg.version,locator:x.locator,occurrenceId:x.occurrenceId,strokeIds:x.strokeIds})))}else excluded.builder.push(r.id);
    if(g?.strokes.length&&g.strokes.every((s,i)=>s.order===i+1&&s.d)){
     const source={glyphId:g.id,version:bundle.sources.kanjivg.version,strokeIds:g.strokes.map(s=>s.id),pathsFingerprint:fingerprint(JSON.stringify(g.strokes.map(s=>[s.id,s.d,s.transforms||[]])))};
     const recall=common.length&&hintCounts.get(hintKey(r))===1;
     for(const type of ['stroke-order','guided-trace',...(recall?['free-write']:[])])add(type,r.id,[r.id],[r.character],{character:r.character,hanViet:r.hanViet,meaning:common,glyphId:g.id},[source]);if(!recall)excluded.freeRecall.push(r.id);
    }else{excluded.writing.push(r.id);excluded.freeRecall.push(r.id)}
   }
   const allByHV=new Map();for(const r of records.values())for(const key of unique([r.hanViet,...r.hanVietAlternatives].filter(Boolean).map(norm))){if(!allByHV.has(key))allByHV.set(key,[]);allByHV.get(key).push(r)}
   for(const [key,primary] of byHV){const rows=allByHV.get(key);add('hanviet-kanji',fingerprint(key),rows.map(r=>r.id),rows.map(r=>r.character),{hanViet:primary[0].hanViet},rows.flatMap(r=>[{sourceId:'kanjidic2',locator:r.character},...membershipEvidence(r,key)]))}
   const spellings=new Map();
   for(const e of bundle.lexicon.entries){entries.set(e.id,e);for(const f of e.combinations){const senses=legalSenses(e,f);if(!senses.length||f.kanjiOccurrences.some(o=>records.get(o.kanjiId)?.character!==[...f.spelling][o.characterIndex]))continue;const ids=unique(f.kanjiOccurrences.map(o=>o.kanjiId));forms.set(f.id,{entry:e,form:f,senses});if(!spellings.has(f.spelling))spellings.set(f.spelling,[]);spellings.get(f.spelling).push(f);
     for(const s of senses.filter(s=>s.meaningVi.length)){
      const ctx={entryId:e.id,formId:f.id,senseId:s.id,spelling:f.spelling,reading:f.reading,pos:s.pos,sourceVersion:e.sourceVersion};
      const ev=[{sourceId:e.sourceId,version:e.sourceVersion,locator:e.locator,senseId:s.id}];
      add('word-meaning',f.id+':'+s.id,ids,s.meaningVi,ctx,ev);add('meaning-word',f.id+':'+s.id,ids,[f.spelling],{...ctx,meaningVi:s.meaningVi},ev);
     }
     if(manualAlignment(f,records))for(const a of f.assignments){add('kanji-reading',f.id+':'+a.characterIndex,[a.kanjiId],[a.surfaceReading],{formId:f.id,spelling:f.spelling,reading:f.reading,characterIndex:a.characterIndex,character:records.get(a.kanjiId).character,assignment:a,sourceVersion:e.sourceVersion},[{sourceId:e.sourceId,version:e.sourceVersion,locator:e.locator},a])}
     else if(f.alignmentStatus==='unresolved')excluded.readingUnresolved.push(f.id);
   }}
   for(const [spelling,fs] of spellings)if(!fs.some(f=>kana(spelling)===kana(f.reading)))add('word-kana',fingerprint(spelling),fs.flatMap(f=>f.kanjiOccurrences.map(o=>o.kanjiId)),fs.map(f=>f.reading),{spelling,formIds:fs.map(f=>f.id)},fs.map(f=>({formId:f.id,senseIds:f.senseIds,version:forms.get(f.id).entry.sourceVersion})));
   for(const s of bundle.lexicon.sentences){sentences.set(s.id,s);const chars=[...s.text];
    for(const t of s.targets){const row=forms.get(t.combinationId),sense=row?.senses.find(x=>x.id===t.senseId);
     if(!row||!sense?.meaningVi.length||!s.sourceId||!s.author||!s.license||!Number.isInteger(t.start)||!Number.isInteger(t.end)||chars.slice(t.start,t.end).join('')!==t.surface||row.form.spelling!==t.surface||row.form.reading!==t.reading||s.targets.some(other=>other!==t&&other.start<t.end&&other.end>t.start))continue;
     const ctx={sentenceId:s.id,formId:t.combinationId,senseId:t.senseId,start:t.start,end:t.end,text:s.text,meaningVi:s.meaningVi,reading:t.reading},ev=[{sourceId:s.sourceId,sentenceId:s.id,author:s.author,license:s.license,reviewStatus:s.reviewStatus},...row.entry.sourceVersion?[{sourceId:row.entry.sourceId,version:row.entry.sourceVersion,locator:row.entry.locator}]:[]];
     for(const type of ['sentence-cloze','word-context'])add(type,s.id+':'+t.start+':'+t.combinationId,row.form.kanjiOccurrences.map(o=>o.kanjiId),[t.surface],ctx,ev);
    }
   }
   for(const g of groups.values())for(const id of g.nodeIds){const r=records.get(id);if(!r?.hanViet||!r.meaningVi.length)continue;const diffs=g.differences;
    if(!diffs.length||diffs.some(d=>!glyphs.get(d.nodeId)||!d.strokeIds.length||d.strokeIds.some(s=>!glyphs.get(d.nodeId).strokes.some(st=>st.id===s))))continue;
    add('confusion',g.id+':'+id,[id],g.nodeIds.filter(n=>{const v=records.get(n);return v&&norm(v.hanViet)===norm(r.hanViet)&&norm(v.shortMeaningVi)===norm(r.shortMeaningVi)}).map(n=>records.get(n).character),{groupId:g.id,character:r.character,hanViet:r.hanViet,meaning:r.shortMeaningVi,explanation:g.explanationVi,differences:diffs},diffs);
   }
   cache={cards,byId,records,glyphs,entries,forms,sentences,groups,excluded};metrics.initialized=true;metrics.indexMs=performance.now()-start;return cache;
  }
  function matches(c,{levels=[],types=[],allowedIds=null,cardIds=null}={}){const i=ready();return (!cardIds||cardIds.has(c.id))&&(!types.length||types.includes(c.type))&&(!levels.length||c.kanjiIds.some(id=>levels.includes(i.records.get(id)?.jlptLevel)))&&(!allowedIds||c.kanjiIds.some(id=>allowedIds.has(id)))}
  function list(filters={}){return ready().cards.filter(c=>matches(c,filters))}
  function get(id){return ready().byId.get(id)||null}
  function choices(card){
   const i=ready();if(card.type==='confusion')return unique(i.groups.get(card.context.groupId).nodeIds.map(id=>i.records.get(id)?.character).filter(Boolean));
   if(card.type==='hanviet-kanji'){const accepted=card.answers.slice(0,2),wrong=[...i.records.values()].filter(r=>r.hanViet&&!card.answers.includes(r.character)).slice(0,4-accepted.length).map(r=>r.character);return [...accepted,...wrong].sort((a,b)=>fingerprint(card.id+a).localeCompare(fingerprint(card.id+b)))}
   if(card.type==='kanji-meaning'){const curated=card.context.choice;if(!curated)return [];return [card.answers[0],...curated.distractors.map(ch=>{const r=[...i.records.values()].find(r=>r.character===ch);return r?.meaningNotes?.commonVi?.[0]||r?.meaningVi[0]}).filter(Boolean)].sort((a,b)=>fingerprint(card.id+a).localeCompare(fingerprint(card.id+b)))}
   if(card.type==='word-kana'){const curated=card.context.choice;if(!curated||JSON.stringify([...curated.acceptedReadings].sort())!==JSON.stringify([...card.answers].sort()))return [];return [card.answers[0],...curated.distractors].sort((a,b)=>fingerprint(card.id+a).localeCompare(fingerprint(card.id+b)))}
   if(card.type==='word-context'){const other=unique([...i.forms.values()].map(r=>r.form.spelling)).filter(s=>!card.answers.includes(s)).slice(0,3);return [card.answers[0],...other].sort((a,b)=>fingerprint(card.id+a).localeCompare(fingerprint(card.id+b)))}
   if(card.type!=='kanji-hanviet')return [];
   const normalize=card.type==='word-kana'?kana:vi,accepted=new Set(card.answers.map(normalize)),blocked=new Set(accepted);
   // Another allowed sense of the same form is never an incorrect distractor.
   if(card.context.formId)for(const s of i.forms.get(card.context.formId)?.senses||[])for(const m of s.meaningVi)blocked.add(vi(m));
   const distractors=[],seen=new Set();for(const c of i.cards){if(c.type!==card.type||c.id===card.id)continue;const candidate=c.answers[0],key=normalize(candidate);if(blocked.has(key)||seen.has(key))continue;seen.add(key);distractors.push(candidate);if(distractors.length===3)break}
   return distractors.length===3?[card.answers[0],...distractors].sort((a,b)=>fingerprint(card.id+a).localeCompare(fingerprint(card.id+b))):[];
  }
  function prompt(c){const x=c.context;switch(c.type){case 'kanji-meaning':return {title:'Nhớ một nghĩa Việt thông dụng',text:x.character};case 'kanji-hanviet':return {title:'Đọc Hán Việt',text:x.character};case 'hanviet-kanji':return {title:'Nêu một Kanji có âm này (chấp nhận mọi chữ được liệt kê)',text:x.hanViet};case 'word-kana':return {title:'Nhập kana nguyên từ · chấp nhận các cách đọc nguồn',text:x.spelling};case 'kanji-reading':return {title:`Trong ${x.spelling}, phần reading của ${x.character} là gì?`,text:x.spelling+' ('+x.reading+')'};case 'word-meaning':return {title:`Nhớ nghĩa đang học · mục ${ready().forms.get(x.formId).senses.find(s=>s.id===x.senseId).index}`,text:x.spelling+'（'+x.reading+'）'};case 'meaning-word':return {title:'Nhớ một từ Nhật phù hợp · tự đánh giá các cách diễn đạt khác',text:x.meaningVi.join('; ')};case 'confusion':return {title:'Chọn chữ phù hợp',text:x.hanViet+' · '+x.meaning};case 'sentence-cloze':case 'word-context':return {title:c.type==='word-context'?'Chọn từ dự án dùng trong ngữ cảnh · tự đánh giá':'Điền đúng dạng trong câu · tự đánh giá nếu có đáp án khác',text:[...x.text].slice(0,x.start).join('')+'［　］'+[...x.text].slice(x.end).join('')};case 'builder-recall':case 'free-write':return {title:c.type==='free-write'?'Tự nhớ và viết Kanji':'Ghép Kanji theo gợi ý',text:[x.hanViet,...x.meaning].filter(Boolean).join(' · ')};case 'builder-copy':return {title:'Chọn các thành phần đúng vị trí nguồn',text:x.character};case 'stroke-order':return {title:'Quan sát thứ tự nét KanjiVG',text:x.character};case 'guided-trace':return {title:'Viết theo mẫu · tự đánh giá',text:x.character};default:return {title:TYPES[c.type],text:x.character||''}}}
  function check(c,input,{multipleChoice=false}={}){
   const normalize=['word-kana','kanji-reading'].includes(c.type)?kana:norm;
   const correct=c.answers.some(a=>normalize(a)===normalize(input));
   if(correct)return {outcome:'correct',message:'Khớp đáp án có nguồn.'};
   if(c.type==='kanji-hanviet'&&/^[a-z\s-]+$/i.test(input))return {outcome:'unknown',message:'Hán Việt cần đúng dấu và thanh. Cách nhập chưa khớp nguồn; hãy đối chiếu và tự đánh giá.'};
   if(c.type==='word-context'||c.type==='sentence-cloze'||c.type==='word-kana'&&!c.context.choice)return {outcome:'unknown',message:'Chưa có trong đáp án đang học; không loại trừ cách đọc hoặc từ khác ngoài tập. Hãy đối chiếu và tự đánh giá.'};
   if(multipleChoice||['word-kana','kanji-reading','hanviet-kanji','kanji-hanviet','confusion'].includes(c.type))return {outcome:'incorrect',message:'Chưa khớp các đáp án nguồn của câu hỏi.'};
   return {outcome:'unknown',message:'Có thể là cách diễn đạt khác. Hãy xem đáp án và tự đánh giá; không tự chấm sai từ đồng nghĩa.'};
  }
  function audit(){const i=ready(),levels={};for(const level of ['N5','N4','N3','N2','N1']){const rows={};for(const type of Object.keys(TYPES))rows[type]=list({levels:[level],types:[type]}).length;levels[level]=rows}return {schemaVersion:1,generator:VERSION,uniqueCards:i.cards.length,levels,byType:Object.fromEntries(Object.keys(TYPES).map(t=>[t,list({types:[t]}).length])),unscopedByType:Object.fromEntries(Object.keys(TYPES).map(t=>[t,list({types:[t]}).filter(c=>!c.kanjiIds.length).length])),excluded:i.excluded,note:'Shared lexical/cards may count in several levels. Unscoped lexical forms have no occurrence of the 2383 canonical characters; they are available with no level restriction, never assigned an invented JLPT level. Eligibility is source/structural readiness, not independent linguistic review; no per-character questions from unresolved/candidate-only alignments. Kana already visible as an accepted answer in the spelling is excluded.'}}
  return {ready,list,get,matches,choices,prompt,check,audit,metrics};
 }
 return {create,partition,legalSenses,manualAlignment,fingerprint,normalizeKana:kana,TYPES,VERSION};
});
