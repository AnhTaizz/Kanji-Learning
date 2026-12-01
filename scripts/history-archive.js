'use strict';
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./practice-store'):root.KanjiPracticeStore,typeof module==='object'&&module.exports?require('./personal-integrity'):root.KanjiIntegrity);if(typeof module==='object'&&module.exports)module.exports=api;else root.KanjiHistoryArchive=api})(typeof window!=='undefined'?window:globalThis,(S,H)=>{
 const copy=x=>JSON.parse(JSON.stringify(x));
 function prepare(value){const payload=S.validate(value);if(!payload.events.length)throw Error('Chưa có sự kiện mới để archive.');const sha256=H.digest(payload),manifest={id:'archive:'+sha256,sha256,version:1,from:payload.events[0].at,to:payload.events.at(-1).at,eventCount:payload.events.length,parentId:payload.checkpoint?.archives.at(-1)?.id||null};return {kind:'kanji-practice-archive',version:1,manifest,payload};}
 function verify(file){if(file?.kind!=='kanji-practice-archive'||file.version!==1)throw Error('Sai định dạng archive.');const expected=prepare(file.payload);if(H.canonical(expected.manifest)!==H.canonical(file.manifest))throw Error('Checksum hoặc manifest archive không khớp.');return expected;}
 function compact(value,file,{confirmed=false}={}){if(!confirmed)throw Error('Cần xác nhận đã kiểm chứng file archive trước khi compact.');const a=verify(file),s=S.validate(value);if(H.digest(s)!==a.manifest.sha256)throw Error('Dữ liệu đã đổi sau khi tạo archive; hãy xuất và kiểm chứng lại.');
  const events=S.effective(s),introductions=new Map((s.checkpoint?.introductions||[]).map(x=>[x.key,x]));for(const e of events)if(e.before===null)introductions.set(e.cardKey,{key:e.cardKey,at:e.at});
  const checkpoint={version:1,archives:[...(s.checkpoint?.archives||[]),a.manifest],cards:copy(s.cards),cardsDigest:H.digest(s.cards),reviewCount:(s.checkpoint?.reviewCount||0)+events.length,firstAt:s.checkpoint?.firstAt||s.events[0].at,lastAt:s.events.at(-1).at,introductions:[...introductions.values()]};
  return S.validate({...s,checkpoint,events:[]});
 }
 function restore(value,file){const a=verify(file),s=S.validate(value),chain=s.checkpoint?.archives||[],last=chain.at(-1);if(!last){if(H.digest(s)===a.manifest.sha256||a.payload.events.every(e=>s.events.some(x=>H.digest(x)===H.digest(e))))return s;throw Error('Bản hiện tại không yêu cầu archive này.');}if(last.id!==a.manifest.id){if(!chain.some(x=>x.id===a.manifest.id))throw Error('Archive không thuộc manifest hiện tại.');throw Error('Hãy nạp archive mới nhất trước, rồi lần lượt về cũ.');}
  if(H.digest(a.payload.cards)!==s.checkpoint.cardsDigest||H.canonical(chain.slice(0,-1))!==H.canonical(a.payload.checkpoint?.archives||[]))throw Error('Checkpoint không khớp evidence archive.');
  const result={...a.payload,...s,events:[...a.payload.events,...s.events]};if(a.payload.checkpoint)result.checkpoint=a.payload.checkpoint;else delete result.checkpoint;return S.validate(result);
 }
 return {prepare,verify,compact,restore};
});
