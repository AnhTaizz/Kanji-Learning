'use strict';
window.KanjiHandwritingUI=(()=>{
 const dialog=$('handwritingDialog'),canvas=$('handwritingCanvas'),ctx=canvas.getContext('2d');
 let strokes=[],redo=[],pendingStroke=null,pointerId=null,requestId=0,lastResult=null,lastInput=null,returnFocus=null,pointerTypes=new Set(),lab=[];
 const copy=value=>JSON.parse(JSON.stringify(value));
 function message(text){$('handwritingMessage').textContent=text}
 function invalidate(){requestId++;lastResult=null;lastInput=null;$('handwritingRecognize').removeAttribute('aria-busy');$('handwritingCandidates').innerHTML='<p class="hint">Nét đã thay đổi. Bấm Tìm ứng viên để cập nhật.</p>'}
 function modeHint(mode){
  return mode==='component'?'Gợi ý thành phần; chọn hình phù hợp để tìm chữ chứa nó.':mode==='word'?'Chế độ ghép nhiều chữ: vẽ từng chữ rồi bấm Ghép vào từ.':'Gợi ý theo hình dạng; chọn chữ để xem hoặc bấm + Ghép để tạo từ.';
 }
 function draw(){
  const rect=canvas.getBoundingClientRect();if(!rect.width)return;const ratio=window.devicePixelRatio||1,width=rect.width,height=rect.height;
  if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);const style=getComputedStyle(document.documentElement);ctx.strokeStyle=style.getPropertyValue('--line');ctx.lineWidth=1;ctx.setLineDash([5,5]);
  for(const [a,b,c,d] of [[0,.5,1,.5],[.5,0,.5,1],[0,0,1,1],[0,1,1,0]]){ctx.beginPath();ctx.moveTo(a*width,b*height);ctx.lineTo(c*width,d*height);ctx.stroke()}
  ctx.setLineDash([]);ctx.strokeStyle=style.getPropertyValue('--ink');ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
  for(const line of [...strokes,...(pendingStroke?[pendingStroke]:[])]){ctx.beginPath();line.forEach(([x,y],i)=>i?ctx.lineTo(x*width,y*height):ctx.moveTo(x*width,y*height));ctx.stroke()}
  $('handwritingStrokeCount').textContent=`${strokes.length} nét${pendingStroke?' · đang viết':''}`;$('handwritingUndo').disabled=!strokes.length||Boolean(pendingStroke);$('handwritingRedo').disabled=!redo.length||Boolean(pendingStroke);
 }
 function point(event){const r=canvas.getBoundingClientRect();return [Math.min(1,Math.max(0,(event.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(event.clientY-r.top)/r.height))]}
 function cancelPending(){pendingStroke=null;pointerId=null;draw()}
 function open(mode='kanji',{preserveResult=false}={}){
  returnFocus=document.activeElement;const changed=$('handwritingMode').value!==mode;$('handwritingMode').value=mode;window.KanjiWorkspace?.go('handwriting',{fromEngine:true});dialog.hidden=false;if(changed){invalidate();$('handwritingPool').textContent=modeHint(mode);message('Đã đổi tập ứng viên. Bấm Tìm ứng viên để tra lại.')}draw();if($('handwritingWordInput')?.value.trim())renderWordMatches();requestAnimationFrame(()=>{draw();canvas.focus({preventScroll:true})});
 }
 function close({navigate=true}={}){requestId++;cancelPending();dialog.hidden=true;if(navigate)window.KanjiWorkspace?.back();if(returnFocus?.getClientRects().length)returnFocus.focus()}
 function renderWordMatches(){
  const host=$('handwritingWordMatches'),results=$('handwritingWordResults'),count=$('handwritingWordCount');
  if(!host||!results)return;
  const query=$('handwritingWordInput').value.trim();
  if(!query){host.hidden=true;results.replaceChildren();if(count)count.textContent='';return;}
  host.hidden=false;
  const lex=window.KanjiLexiconUI?.engine;
  const res=lex?lex.search({query,limit:8}):{total:0,rows:[],deconjugated:[]};
  if(count)count.textContent=res.total?`${res.total} từ`:'0 từ';
  let html='';
  if(res.deconjugated?.length){
   const d=res.deconjugated[0];
   html+=`<p class="deconjugation-note">Tách thể chia: 「${esc(d.surface)}」 → <b lang="ja">${esc(d.base)}</b> (${esc(d.reason)})</p>`;
  }
  if(res.rows.length){
   html+=res.rows.map(r=>{
    const wl=lex.wordLearning(r.form.id),hvText=wl?.hanViet||'';
    const vi=r.meaningVi.slice(0,2).join('; ')||'Chưa có nghĩa Việt';
    return `<button type="button" class="handwriting-word-card" data-hw-open-word="${esc(r.form.id)}"><div class="handwriting-word-top"><strong lang="ja">${esc(r.form.spelling)}</strong><span class="kana" lang="ja">${esc(r.form.reading)}</span>${hvText?`<span class="lexical-hanviet">${esc(hvText)}</span>`:''}</div><span class="handwriting-word-vi">${esc(vi)}</span></button>`;
   }).join('');
  }else{
   const kanjis=[...new Set([...query].map(ch=>allKanji.find(k=>k.character===ch)).filter(Boolean))];
   html+=`<p class="hint">Chưa có từ ghép khớp trong kho 3.293 mục từ.${kanjis.length?' Bấm vào từng chữ bên dưới để xem chi tiết:':''}</p>`;
   if(kanjis.length){
    html+=`<div class="learning-chips">${kanjis.map(k=>{const hv=!k.hanViet&&typeof hanVietLabel==='function'?hanVietLabel(k,{compact:true}):(k.hanViet||'—');return `<button type="button" class="btn" data-hw-open-kanji="${esc(k.id)}"><span lang="ja">${esc(k.character)}</span> · ${esc(hv)}</button>`}).join('')}</div>`;
   }
  }
  results.innerHTML=html;
 }
 function appendWordChar(ch){
  const input=$('handwritingWordInput');if(!input)return;
  input.value+=ch;
  strokes=[];redo=[];cancelPending();invalidate();draw();
  message(`Đã ghép 「${ch}」. Vẽ chữ tiếp theo hoặc chọn từ bên dưới.`);
  renderWordMatches();
 }
 function renderCandidates(result){
  const mode=$('handwritingMode').value;
  const primaryLabel=mode==='component'?'Chọn phần':mode==='word'?'Ghép vào từ':'Chọn chữ';
  $('handwritingCandidates').innerHTML=result.candidates.map((c,i)=>{const n=KanjiLearning.graph.findNode(c.id),hv=n.jlptLevel&&!n.hanViet&&typeof hanVietLabel==='function'?hanVietLabel(n,{compact:true}):(n.hanViet||'Thiếu âm Hán Việt');return `<article class="handwriting-candidate"><div class="handwriting-candidate-head"><span lang="ja">${esc(c.character)}</span><strong>${i+1}. ${esc(hv)}</strong></div><p>${esc(n.shortMeaningVi||'Thiếu nghĩa Việt')}</p><p>${n.jlptLevel||'Ngoài danh sách JLPT học tập'} · ${c.strokeCount} nét</p>${!n.jlptLevel?'<p class="hint">Có glyph tra cứu; metadata học tập còn hạn chế.</p>':''}<div class="handwriting-candidate-actions"><button class="btn" data-handwriting-candidate="${i}">${primaryLabel}</button>${mode==='kanji'?`<button class="btn" data-handwriting-append="${i}" aria-label="Ghép ${esc(c.character)} vào từ">+ Ghép</button>`:''}<button class="btn" data-recognition-compare="${i}" aria-label="So sánh ứng viên">So sánh</button></div></article>`}).join('')||'<p class="hint">Không có mẫu phù hợp trong tập hỗ trợ. Có thể tìm bằng Component Explorer.</p>';
 }
 async function recognize(){
  if(pendingStroke){message('Hoàn tất hoặc hủy nét đang viết trước khi tra.');return}
  if(!strokes.length){message('Ô viết đang trống. Hãy viết ít nhất một nét.');$('handwritingCandidates').innerHTML='<p class="hint">Chưa có nét để nhận diện.</p>';return}
  const id=++requestId,input=copy(strokes),mode=$('handwritingMode').value;$('handwritingRecognize').setAttribute('aria-busy','true');message('Đang chuẩn bị index nhận diện cục bộ…');
  try{
   const engine=await KanjiRecognitionSource.ready(progress=>{if(id===requestId&&!dialog.hidden)message(`Đang tạo index nét: ${Math.round(progress*100)}%. Bạn vẫn có thể sửa hoặc xóa.`)});
   await new Promise(resolve=>setTimeout(resolve,0));if(id!==requestId||dialog.hidden)return;
   const result=engine.rank(input,{mode,topK:10});if(id!==requestId)return;lastResult=result;lastInput=input;renderCandidates(result);
   $('handwritingPool').textContent=modeHint(mode);
   message(mode==='word'?'Bấm "Ghép vào từ" để thêm chữ và tự xóa bảng viết cho chữ tiếp theo.':'Chọn chữ phù hợp. Kết quả còn thử nghiệm và có thể nhầm.');
  }catch(error){if(id===requestId)message('Chưa nhận diện được: '+error.message)}finally{if(id===requestId)$('handwritingRecognize').removeAttribute('aria-busy')}
 }
 canvas.addEventListener('pointerdown',event=>{
  if(pointerId!==null||event.button!==0)return;if(strokes.length>=64){message('Đã đạt giới hạn 64 nét. Hãy xóa hoặc hoàn tác.');return}
  event.preventDefault();pointerId=event.pointerId;pendingStroke=[point(event)];pointerTypes.add(event.pointerType||'unknown');canvas.setPointerCapture(event.pointerId);invalidate();draw();
 });
 canvas.addEventListener('pointermove',event=>{if(event.pointerId!==pointerId||!pendingStroke)return;event.preventDefault();const p=point(event),last=pendingStroke.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])>.002&&pendingStroke.length<4095)pendingStroke.push(p);draw()});
 canvas.addEventListener('pointerup',event=>{
  if(event.pointerId!==pointerId||!pendingStroke)return;event.preventDefault();pendingStroke.push(point(event));let length=0;for(let i=1;i<pendingStroke.length;i++)length+=Math.hypot(pendingStroke[i][0]-pendingStroke[i-1][0],pendingStroke[i][1]-pendingStroke[i-1][1]);
  if(length>=.009){strokes.push(pendingStroke);redo=[];message('Đã ghi nét. Có thể viết tiếp hoặc tìm ứng viên.')}else message('Nét quá ngắn; chưa ghi lại. Hãy viết lại nét đó.');cancelPending();
 });
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>{if(event.pointerId===pointerId){cancelPending();message('Nét đang viết đã bị hủy và không được ghi lại.')}});
 $('handwritingUndo').addEventListener('click',()=>{if(strokes.length){redo.push(strokes.pop());invalidate();draw()}});$('handwritingRedo').addEventListener('click',()=>{if(redo.length){strokes.push(redo.pop());invalidate();draw()}});
 $('handwritingClear').addEventListener('click',()=>{strokes=[];redo=[];cancelPending();invalidate();message('Đã xóa nét. Ô viết đang trống.');draw()});
 $('handwritingRecognize').addEventListener('click',recognize);$('handwritingClose').addEventListener('click',close);$('handwritingBtn').addEventListener('click',()=>open());$('handwritingMode').addEventListener('change',()=>{invalidate();$('handwritingPool').textContent=modeHint($('handwritingMode').value);message('Đã đổi tập ứng viên. Bấm Tìm ứng viên để tra lại.')});
 $('handwritingCandidates').addEventListener('click',event=>{
  const appendBtn=event.target.closest('[data-handwriting-append]');
  if(appendBtn&&lastResult){appendWordChar(lastResult.candidates[Number(appendBtn.dataset.handwritingAppend)].character);return}
  const b=event.target.closest('[data-handwriting-candidate]');
  if(!b||!lastResult)return;
  const candidate=lastResult.candidates[Number(b.dataset.handwritingCandidate)],mode=$('handwritingMode').value;
  if(mode==='word'){appendWordChar(candidate.character);return}
  close({navigate:false});
  if(mode==='component')KanjiExplorerUI.add(candidate.id);
  else{if(KanjiExplorerUI.active)KanjiExplorerUI.close();KanjiGraphUI.open(candidate.id)}
 });
 $('handwritingWordInput')?.addEventListener('input',renderWordMatches);
 $('handwritingWordInput')?.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();$('handwritingWordLookup')?.click()}});
 $('handwritingWordBackspace')?.addEventListener('click',()=>{const el=$('handwritingWordInput'),chars=[...el.value];if(!chars.length)return;chars.pop();el.value=chars.join('');renderWordMatches()});
 $('handwritingWordClear')?.addEventListener('click',()=>{$('handwritingWordInput').value='';renderWordMatches();$('handwritingWordInput').focus()});
 $('handwritingWordLookup')?.addEventListener('click',()=>{const q=$('handwritingWordInput').value.trim();if(!q){message('Hãy ghép hoặc nhập từ trước khi tra.');$('handwritingWordInput').focus();return}close({navigate:false});KanjiLexiconUI.openSearch(q)});
 $('handwritingWordResults')?.addEventListener('click',event=>{
  const wordBtn=event.target.closest('[data-hw-open-word]');
  if(wordBtn){close({navigate:false});KanjiLexiconUI.openWord(wordBtn.dataset.hwOpenWord);return}
  const kanjiBtn=event.target.closest('[data-hw-open-kanji]');
  if(kanjiBtn){close({navigate:false});KanjiWorkspace.openKanji(kanjiBtn.dataset.hwOpenKanji)}
 });
 dialog.addEventListener('cancel',event=>{event.preventDefault();close()});new ResizeObserver(()=>{if(!dialog.hidden)draw()}).observe(canvas);new MutationObserver(()=>{if(!dialog.hidden)draw()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();if(event.target===canvas&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();$(event.shiftKey?'handwritingRedo':'handwritingUndo').click()}});
 $('handwritingCandidates').addEventListener('click',event=>{const button=event.target.closest('[data-recognition-compare]');if(!button||!lastResult)return;const choice=lastResult.candidates[Number(button.dataset.recognitionCompare)],first=lastResult.candidates[0],mode=$('handwritingMode').value;close({navigate:false});KanjiLearningUI.open([...new Set([first.id,choice.id])],{returnTo:()=>open(mode,{preserveResult:true})})});
 $('recognitionMissing').addEventListener('click',()=>{$('recognitionLab').open=true;message('Chữ đúng có thể ở ngoài Top 10 hoặc ngoài tập hỗ trợ. Hãy nhập nhãn đúng để ghi lượt thất bại, viết lại hoặc dùng tra cứu cấu tạo; không tự chọn ứng viên gần nhất.');$('recognitionExpected').focus()});
 $('recognitionSaveConfusion').addEventListener('click',()=>{try{recordPersonalConfusion($('recognitionExpected').value.trim(),$('recognitionConfusedWith').value.trim());message('Đã lưu cặp bạn tự ghi nhận; được xuất cùng tiến độ, không dùng làm dữ liệu huấn luyện.')}catch(error){message(error.message)}});
 // Lab actions are deliberately local and separate from learner progress.
 function labSummary(){const n=lab.length;if(!n){$('recognitionLabSummary').textContent='0 lượt có nhãn; chưa có đánh giá chữ viết tay thật.';return}const accuracy=k=>(100*lab.filter(t=>t.rank&&t.rank<=k).length/n).toFixed(1);$('recognitionLabSummary').textContent=`${n} lượt tự gắn nhãn, chưa thẩm định: Top-1 ${accuracy(1)}% · Top-5 ${accuracy(5)}% · Top-10 ${accuracy(10)}% · MRR ${(lab.reduce((s,t)=>s+(t.rank?1/t.rank:0),0)/n).toFixed(3)}. Không đại diện cho độ chính xác chung.`}
 $('recognitionRecord').addEventListener('click',()=>{const expected=$('recognitionExpected').value.trim();if([...expected].length!==1||!lastResult||!lastInput){message('Cần một ký tự nhãn đúng và kết quả nhận diện của nét hiện tại.');return}const index=lastResult.candidates.findIndex(c=>c.character===expected);lab.push({expected,rank:index<0?null:index+1,strokes:copy(lastInput),mode:$('handwritingMode').value,candidates:copy(lastResult.candidates),latencyMs:lastResult.latencyMs,pointerTypes:[...pointerTypes],provenance:'user-labelled-local-session-unverified',sourceVersion:dataset.sources.kanjivg.version});labSummary();message('Đã lưu lượt Lab trong bộ nhớ tab.')});
 $('recognitionReset').addEventListener('click',()=>{lab=[];labSummary()});$('recognitionExport').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({schemaVersion:1,algorithm:'kanjivg-distance-v1',note:'User-labelled local sessions; not independently verified real handwriting.',trials:lab},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kanji-recognition-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 return {open,close,recognize,get active(){return !dialog.hidden},get strokes(){return copy(strokes)},get result(){return lastResult},get lab(){return copy(lab)},get word(){return $('handwritingWordInput')?.value||''}};
})();
