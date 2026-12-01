'use strict';
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./vendor/ts-fsrs-5.2.3.js'):root.FSRS,typeof module==='object'&&module.exports?require('./bundle-codec.js'):KanjiBundleCodec);if(typeof module==='object'&&module.exports)module.exports=api;else root.KanjiPracticeStore=api})(typeof window!=='undefined'?window:globalThis,(FSRS,Codec)=>{
 const ALGORITHM='ts-fsrs@5.2.3/FSRS-6',MAX_BYTES=3*1024*1024,copy=x=>JSON.parse(JSON.stringify(x)),plain=x=>x&&typeof x==='object'&&!Array.isArray(x),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const iso=t=>new Date(t).toISOString(),validTime=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&iso(t)===t;
 const dayFormatters=new Map();
 function day(t,timezone){try{if(typeof timezone!=='string'||!timezone)throw Error();if(!dayFormatters.has(timezone)){if(dayFormatters.size>=16)dayFormatters.delete(dayFormatters.keys().next().value);dayFormatters.set(timezone,new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}))}const p=dayFormatters.get(timezone).formatToParts(new Date(t));return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')}catch{throw Error('Múi giờ IANA hoặc thời điểm không hợp lệ. Ví dụ Asia/Bangkok.')}}
 function pack(value){return {version:1,storageEncoding:'object-tuples-strings-v2',payload:Codec.encode(value)}}
 function storageBytes(value){return new TextEncoder().encode(JSON.stringify(pack(value))).length}
 function defaults(){return {version:1,algorithm:ALGORITHM,settings:{newPerDay:10,retention:.9,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'},cards:{},events:[],session:null}}
 function validateCard(c){
  if(!plain(c)||typeof c.cardId!=='string'||typeof c.contentVersion!=='string'||typeof c.signature!=='string'||!plain(c.schedule)||!validTime(c.updatedAt))throw Error('Thẻ SRS không hợp lệ.');
  const s=c.schedule;if(!validTime(s.due)||!validTime(s.last_review)||![1,2,3].includes(s.state))throw Error('Lịch SRS không hợp lệ.');
  for(const k of ['stability','difficulty','elapsed_days','scheduled_days','reps','lapses','learning_steps'])if(!Number.isFinite(s[k])||s[k]<0)throw Error('Thông số SRS không hợp lệ.');
  if(s.reps<1||s.difficulty<1||s.difficulty>10||Date.parse(s.due)<Date.parse(s.last_review)||['reps','lapses','learning_steps'].some(k=>!Number.isSafeInteger(s[k])))throw Error('Thông số thẻ ngoài giới hạn.');
 }
 function validate(value){
  if(plain(value)&&value.storageEncoding!==undefined){if(value.version!==1||value.storageEncoding!=='object-tuples-strings-v2'||Object.keys(value).some(k=>!['version','storageEncoding','payload'].includes(k))||value.payload?.encoding!=='object-tuples-strings-v2')throw Error('Định dạng lưu SRS không hỗ trợ; bản gốc được giữ.');try{value=Codec.decode(value.payload)}catch{throw Error('Dữ liệu mã hóa SRS bị lỗi; giữ bản gốc để khôi phục.')}}
  if(value===undefined)return defaults();if(!plain(value)||value.version!==1||value.algorithm!==ALGORITHM||!plain(value.settings)||!plain(value.cards)||!Array.isArray(value.events)||value.events.length>100000)throw Error('Namespace luyện tập hoặc phiên bản SRS không được hỗ trợ.');
  const x=copy(value),s=x.settings;if(!Number.isInteger(s.newPerDay)||s.newPerDay<0||s.newPerDay>200||!Number.isFinite(s.retention)||s.retention<.7||s.retention>.97)throw Error('Cấu hình ôn tập không hợp lệ.');day(Date.now(),s.timezone);
  const ids=new Set(),history=new Map(),active=[],undone=new Set();let latest=0;
  for(const e of x.events){
   if(!plain(e)||typeof e.id!=='string'||!e.id||ids.has(e.id)||!validTime(e.at)||Date.parse(e.at)<latest)throw Error('Lịch sử bị trùng ID hoặc sai thời gian.');ids.add(e.id);latest=Date.parse(e.at);
   if(e.kind==='review'){
    if(e.algorithm!==ALGORITHM||!Number.isFinite(e.retention)||e.retention<.7||e.retention>.97||typeof e.input!=='string'||e.input.length>8000||typeof e.sessionId!=='string'||!Number.isInteger(e.sessionIndex)||e.sessionIndex<0)throw Error('Metadata sự kiện ôn không hợp lệ.');
    if(typeof e.cardKey!=='string'||!Number.isInteger(e.rating)||e.rating<1||e.rating>4||!['recall','multiple-choice','self','builder','writing'].includes(e.mode)||![null,'correct','incorrect','unknown'].includes(e.outcome)||!Number.isFinite(e.durationMs)||e.durationMs<0||e.durationMs>3600000||typeof e.studyDay!=='string'||e.studyDay!==day(e.at,e.timezone))throw Error('Sự kiện ôn không hợp lệ.');
    validateCard(e.after);if(e.before!==null)validateCard(e.before);if(!equal(history.get(e.cardKey)||null,e.before))throw Error('Các nhánh lịch sử SRS xung đột; cần giữ backup và đối chiếu.');
    if(e.after.cardId!==e.cardId||e.cardKey!==e.after.cardId+'@'+e.after.contentVersion||e.after.updatedAt!==e.at||e.after.schedule.last_review!==e.at||e.after.schedule.reps!==(e.before?.schedule.reps||0)+1)throw Error('Sự kiện và lịch thẻ không khớp.');
    history.set(e.cardKey,e.after);active.push(e);
   }else if(e.kind==='undo'){
    const last=active.at(-1);if(!last||e.targetEventId!==last.id||undone.has(last.id))throw Error('Hoàn tác không hợp lệ.');active.pop();undone.add(last.id);if(last.before===null)history.delete(last.cardKey);else history.set(last.cardKey,last.before);
   }else throw Error('Loại sự kiện SRS không hỗ trợ.');
  }
  if(Object.keys(x.cards).length!==history.size)throw Error('Snapshot SRS không khớp lịch sử.');
  for(const [key,c] of Object.entries(x.cards)){validateCard(c);if(!equal(c,history.get(key)))throw Error('Snapshot thẻ không khớp sự kiện.');}
  if(x.session!==null&&x.session!==undefined){const q=x.session;
   if(!plain(q)||q.version!==1||typeof q.id!=='string'||!Array.isArray(q.queue)||q.queue.length>200||new Set(q.queue).size!==q.queue.length||q.queue.some(k=>typeof k!=='string')||!Number.isInteger(q.index)||q.index<0||q.index>q.queue.length||typeof q.paused!=='boolean'||!plain(q.draft)||!validTime(q.startedAt))throw Error('Phiên luyện tập không hợp lệ.');
   const d=q.draft;if(typeof d.input!=='string'||d.input.length>8000||typeof d.revealed!=='boolean'||typeof d.mode!=='string'||!Number.isFinite(d.activeMs)||d.activeMs<0||d.activeMs>3600000)throw Error('Bản nháp phiên không hợp lệ.');
   if(!['recall','multiple-choice','self','builder','writing'].includes(d.mode)||d.outcome!==null&&d.outcome!==undefined&&!['correct','incorrect','unknown'].includes(d.outcome)||d.builder!==undefined&&(!Array.isArray(d.builder)||![0,2,3].includes(d.builder.length)||d.builder.some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>=d.builder.length))||new Set(d.builder.filter(v=>v!==null)).size!==d.builder.filter(v=>v!==null).length))throw Error('Câu trả lời hoặc vị trí Builder không hợp lệ.');
   if(!Number.isInteger(q.completed)||!Number.isInteger(q.skipped)||q.completed+q.skipped!==q.index)throw Error('Số thẻ đã học/bỏ qua không khớp phiên.');
   for(const k of ['completed','skipped','attempt'])if(q[k]!==undefined&&(!Number.isSafeInteger(q[k])||q[k]<0))throw Error('Bộ đếm phiên không hợp lệ.');
   if(d.responseMode!==undefined&&!['self','input','choice'].includes(d.responseMode)||d.guide!==undefined&&!['full','faint','next','fade','none'].includes(d.guide)||d.animationIndex!==undefined&&(!Number.isInteger(d.animationIndex)||d.animationIndex< -1||d.animationIndex>64))throw Error('Điều khiển phiên không hợp lệ.');
   if(d.strokes!==undefined&&(!Array.isArray(d.strokes)||d.strokes.length>64||d.strokes.some(line=>!Array.isArray(line)||line.length<2||line.length>4096||line.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>1)))))throw Error('Nét phiên không hợp lệ.');
  }
  return x;
 }
 function merge(a,b){
  const left=validate(a);if(b===undefined)return left;const right=validate(b),events=new Map(left.events.map(e=>[e.id,e]));
  for(const e of right.events){if(events.has(e.id)&&!equal(events.get(e.id),e))throw Error('Cùng review ID nhưng khác nội dung.');events.set(e.id,e)}
  const combined=[...events.values()].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id));
  // Preserve causal order for equal timestamps from a single history. Conflicting branches fail, never silently overwrite.
  const order=new Map([...left.events,...right.events].map((e,i)=>[e.id,i]));combined.sort((a,b)=>a.at.localeCompare(b.at)||order.get(a.id)-order.get(b.id));
  const cards={};const active=[];for(const e of combined){if(e.kind==='review'){cards[e.cardKey]=e.after;active.push(e)}else{const last=active.pop();if(!last||last.id!==e.targetEventId)throw Error('Hai backup có lịch sử hoàn tác xung đột.');if(last.before===null)delete cards[last.cardKey];else cards[last.cardKey]=last.before}}
  const chosen=(a===undefined||right.events.length>left.events.length?right:left);return validate({...left,...right,settings:{...left.settings,...right.settings},events:combined,cards,session:chosen.session});
 }
 function effective(s){const active=[];for(const e of s.events)if(e.kind==='review')active.push(e);else active.pop();return active}
 function analytics(events){const modes=['recall','multiple-choice','self','builder','writing'],empty=()=>({reviews:0,correct:0,measured:0,selfRemembered:0}),byMode=Object.fromEntries(modes.map(m=>[m,empty()])),byType=Object.create(null);
  for(const e of events){const type=e.cardId.split(':')[1]||'other';if(!byType[type])byType[type]={reviews:0,modes:Object.fromEntries(modes.map(m=>[m,empty()]))};byType[type].reviews++;
   for(const row of [byMode[e.mode],byType[type].modes[e.mode]]){row.reviews++;if(e.rating>=3)row.selfRemembered++;if(['recall','multiple-choice','builder'].includes(e.mode)&&!e.helped&&['correct','incorrect'].includes(e.outcome)){row.measured++;if(e.outcome==='correct')row.correct++}}
  }return {byMode,byType};
 }
 function create({catalog,read,write,clock=()=>Date.now(),id=()=>globalThis.crypto.randomUUID()}){
  let lastMs=null,cachedJSON,cachedState,cachedPackedBytes=0,cachedRawBytes=0,hasCache=false;function state(){const value=read(),raw=JSON.stringify(value);if(!hasCache||raw!==cachedJSON){cachedState=validate(value);cachedJSON=raw;cachedPackedBytes=value===undefined?0:storageBytes(cachedState);cachedRawBytes=value===undefined?0:new TextEncoder().encode(JSON.stringify(cachedState)).length;hasCache=true}return copy(cachedState)}
  function time(s){const t=Number(clock());if(!Number.isFinite(t))throw Error('Đồng hồ không hợp lệ.');const last=s.events.at(-1);if((last&&t<Date.parse(last.at))||(lastMs!==null&&t<lastMs))throw Error('Đồng hồ đã lùi; hãy sửa giờ trước khi ghi đánh giá.');lastMs=t;return t}
  function commit(s){validate(s);const packed=pack(s),bytes=new TextEncoder().encode(JSON.stringify(packed)).length;if(bytes>MAX_BYTES)throw Error('Dữ liệu SRS vượt ngưỡng 3 MiB sau mã hóa không mất dữ liệu. Lịch sử được giữ; hãy xuất backup để quản lý, ứng dụng không tự xóa.');write(copy(s),packed);cachedJSON=JSON.stringify(s);cachedState=copy(s);cachedPackedBytes=bytes;cachedRawBytes=new TextEncoder().encode(cachedJSON).length;hasCache=true;return copy(s)}
  function current(s=state()){const q=s.session,key=q?.queue[q.index];if(!key)return null;const split=key.lastIndexOf('@'),c=catalog.get(key.slice(0,split));return c?.key===key?c:null}
  function statistics(filters={}){const s=state(),now=Number(clock()),today=day(now,s.settings.timezone),pool=catalog.list(filters),keys=new Set(pool.map(c=>c.key)),allKeys=new Set(catalog.ready().cards.map(c=>c.key)),due=pool.filter(c=>s.cards[c.key]&&Date.parse(s.cards[c.key].schedule.due)<=now),events=effective(s),used=new Set(events.filter(e=>e.before===null&&day(e.at,s.settings.timezone)===today).map(e=>e.cardKey));
   return {total:pool.length,newCards:pool.filter(c=>!s.cards[c.key]).length,due:due.length,overdue:due.filter(c=>day(s.cards[c.key].schedule.due,s.settings.timezone)<today).length,newToday:used.size,newRemaining:Math.max(0,s.settings.newPerDay-used.size),reviews:events.length,todayReviews:events.filter(e=>day(e.at,s.settings.timezone)===today).length,retired:Object.keys(s.cards).filter(k=>!allKeys.has(k)).length,bytes:cachedPackedBytes,rawBytes:cachedRawBytes,...analytics(events),upcoming:pool.filter(c=>s.cards[c.key]).map(c=>({key:c.key,due:s.cards[c.key].schedule.due,state:s.cards[c.key].schedule.state})).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,10),lapses:pool.filter(c=>s.cards[c.key]?.schedule.lapses).sort((a,b)=>s.cards[b.key].schedule.lapses-s.cards[a.key].schedule.lapses).slice(0,8).map(c=>({id:c.id,lapses:s.cards[c.key].schedule.lapses})),scopeKeys:keys.size};
  }
  function newDraft(){return {input:'',revealed:false,mode:'self',outcome:null,activeMs:0,strokes:[],builder:[]}}
  function start(filters={},includeNew=false){const s=state(),now=time(s),stats=statistics(filters),pool=catalog.list(filters),rank=c=>Math.min(...c.kanjiIds.map(id=>['N5','N4','N3','N2','N1'].indexOf(catalog.ready().records.get(id)?.jlptLevel)).filter(x=>x>=0),5),personal=filters.priorityIds||new Set();
   const due=pool.filter(c=>s.cards[c.key]&&Date.parse(s.cards[c.key].schedule.due)<=now).sort((a,b)=>s.cards[a.key].schedule.due.localeCompare(s.cards[b.key].schedule.due));
   const fresh=includeNew?pool.filter(c=>!s.cards[c.key]).sort((a,b)=>Number(b.kanjiIds.some(id=>personal.has(id)))-Number(a.kanjiIds.some(id=>personal.has(id)))||rank(a)-rank(b)||a.id.localeCompare(b.id)).slice(0,stats.newRemaining):[];
   const queue=[...due,...fresh].slice(0,200).map(c=>c.key);if(!queue.length)throw Error('Không có thẻ phù hợp đến hạn hoặc còn trong giới hạn thẻ mới hôm nay.');
   s.session={version:1,id:id(),queue,index:0,paused:false,startedAt:iso(now),draft:newDraft(),skipped:0,completed:0};return commit(s);
  }
  function draft(patch){const s=state();if(!s.session)return s;s.session.draft={...s.session.draft,...copy(patch)};return commit(s)}
  function pause(value=true){const s=state();if(s.session)s.session.paused=value;return commit(s)}
  function configure(settings){const s=state();s.settings={...s.settings,...settings};return commit(s)}
  function preview(){const s=state(),c=current(s);if(!c)return null;const now=time(s),old=s.cards[c.key];if(old&&old.signature!==c.signature)throw Error('Nội dung thẻ thay đổi; lịch cũ được giữ riêng.');const f=FSRS.fsrs({request_retention:s.settings.retention,enable_fuzz:false,enable_short_term:true});return [1,2,3,4].map(r=>({rating:r,due:iso(f.next(old?.schedule||FSRS.createEmptyCard(new Date(now)),new Date(now),r).card.due)}))}
  function rate(rating,token){const s=state(),q=s.session,c=current(s);if(!q||q.paused||!c||!q.draft.revealed)throw Error('Cần xem đáp án trong phiên đang học trước khi đánh giá.');if(token!==q.id+':'+q.index+':'+(q.attempt||0))throw Error('Đánh giá trùng hoặc thẻ đã đổi.');const eventId='review:'+token;if(s.events.some(e=>e.id===eventId))throw Error('Lượt ôn này đã được lưu.');if(![1,2,3,4].includes(rating))throw Error('Mức đánh giá không hợp lệ.');const now=time(s),before=s.cards[c.key]||null;if(before&&before.signature!==c.signature)throw Error('Nội dung thay đổi; cần thẻ mới.');const f=FSRS.fsrs({request_retention:s.settings.retention,enable_fuzz:false,enable_short_term:true}),result=f.next(before?.schedule||FSRS.createEmptyCard(new Date(now)),new Date(now),rating),after={cardId:c.id,contentVersion:c.contentVersion,signature:c.signature,schedule:copy(result.card),updatedAt:iso(now)};
   if(before===null&&statistics().newRemaining===0)throw Error('Đã đủ giới hạn thẻ mới của ngày hiện tại. Lượt này chưa được ghi; có thể tăng giới hạn hoặc tiếp tục ngày sau.');
   const e={id:eventId,kind:'review',cardId:c.id,cardKey:c.key,at:iso(now),timezone:s.settings.timezone,studyDay:day(now,s.settings.timezone),rating,mode:q.draft.mode,outcome:q.draft.outcome||null,durationMs:q.draft.activeMs,before,after,algorithm:ALGORITHM,retention:s.settings.retention,sessionId:q.id,sessionIndex:q.index,input:q.draft.input,writtenStrokes:q.draft.strokes?.length||0,helped:Boolean(q.draft.helped)};s.events.push(e);s.cards[c.key]=after;q.index++;q.completed++;q.draft=newDraft();return commit(s);
  }
  function skip(){const s=state();if(!s.session||s.session.paused)return s;s.session.index=Math.min(s.session.queue.length,s.session.index+1);s.session.skipped++;s.session.draft=newDraft();return commit(s)}
  function undo(){const s=state(),e=effective(s).at(-1),q=s.session;if(!e||!q||e.sessionId!==q.id||e.sessionIndex>=q.index)throw Error('Chỉ hoàn tác lượt đánh giá cuối của phiên hiện tại.');const now=time(s);s.events.push({id:'undo:'+id(),kind:'undo',targetEventId:e.id,at:iso(now)});if(e.before===null)delete s.cards[e.cardKey];else s.cards[e.cardKey]=e.before;q.skipped=Math.max(0,q.skipped-(q.index-e.sessionIndex-1));q.index=e.sessionIndex;q.attempt=(q.attempt||0)+1;q.completed=Math.max(0,q.completed-1);q.paused=false;q.draft={...newDraft(),revealed:true,input:e.input,mode:e.mode,outcome:e.outcome};return commit(s)}
  return {state,current,statistics,start,draft,pause,configure,preview,rate,skip,undo,token:()=>{const q=state().session;return q?q.id+':'+q.index+':'+(q.attempt||0):null}};
 }
 return {ALGORITHM,MAX_BYTES,defaults,validate,merge,effective,day,create,pack,storageBytes};
});
