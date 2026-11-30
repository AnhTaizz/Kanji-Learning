'use strict';
const LEVELS=['N5','N4','N3','N2','N1'];
const STORE='kanji-n5n1-workspace-v1';
const STATUSES=['new','learning','mastered'];
const STATUS_LABELS={new:'Chưa học',learning:'Đang học',mastered:'Đã thuộc'};
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const readHtml=a=>a?.length?a.map(esc).join('、'):'Không được liệt kê trong nguồn';
let allKanji=[],selected=null,activeLevel='N5',statusFilter='all',searchQuery='',sortMode='freq';
let progress=Object.create(null),savedEnvelope={},theme='light',storageOK=true,persistenceBlocked=false,originalStoredValue=null;
let flashDeck=[],flashIndex=0,flashRevealed=false,flashReturnFocus=null;
let dataset=null;

function getStore(key){try{return localStorage.getItem(key)}catch{storageOK=false;return null}}
function setStore(key,value){try{localStorage.setItem(key,value);return true}catch{storageOK=false;return false}}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function storageMessage(){
 $('storageWarning').hidden=storageOK&&!persistenceBlocked;
 $('storageWarning').textContent=persistenceBlocked?'Dữ liệu lưu cũ không hợp lệ. Bản gốc được giữ nguyên; hãy xuất bản sao rồi nhập file hợp lệ để khôi phục.': 'Trình duyệt không cho lưu tiến độ. Hãy xuất tiến độ trước khi đóng trang.';
}
function parseProgress(obj){
 if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Sai cấu trúc tiến độ.');
 if(obj.version!==undefined&&obj.version!==1)throw Error('Phiên bản tiến độ chưa được hỗ trợ.');
 const entries=Object.create(null);
 if(obj.progress!==undefined){
  if(!obj.progress||typeof obj.progress!=='object'||Array.isArray(obj.progress))throw Error('Sai danh sách tiến độ.');
  for(const [ch,value] of Object.entries(obj.progress)){
   if(!value||typeof value!=='object'||Array.isArray(value)||('status' in value&&!STATUSES.includes(value.status))||('note' in value&&typeof value.note!=='string'))throw Error('Trạng thái hoặc ghi chú không hợp lệ.');
   entries[ch]={...value};
  }
 }
 if(obj.known!==undefined){
  if(!Array.isArray(obj.known)||obj.known.some(ch=>typeof ch!=='string'||[...ch].length!==1))throw Error('Danh sách đã thuộc không hợp lệ.');
  obj.known.forEach(ch=>{if(!Object.hasOwn(entries,ch))entries[ch]={status:'mastered'}});
 }
 if(obj.progress===undefined&&obj.known===undefined)throw Error('File không chứa tiến độ.');
 return entries;
}
function loadProgress(){
 originalStoredValue=getStore(STORE);
 if(originalStoredValue){try{savedEnvelope=JSON.parse(originalStoredValue);progress=parseProgress(savedEnvelope)}catch{persistenceBlocked=true}}
 if(!persistenceBlocked){
  try{
   const legacy=JSON.parse(getStore('kanji-n5-tai-v1')||'null');
   if(legacy?.known){const old=parseProgress({known:legacy.known});let changed=false;for(const [ch,value] of Object.entries(old)){if(!Object.hasOwn(progress,ch)){progress[ch]={...value,note:''};changed=true}}if(changed)saveProgress()}
  }catch{toast('Dữ liệu N5 cũ chưa đọc được; bản gốc vẫn được giữ nguyên.')}
 }
 const storedTheme=getStore('kanji-n5n1-theme-v1');if(['light','dark'].includes(storedTheme))theme=storedTheme;
 applyTheme();storageMessage();
}
function saveProgress(){
 if(!persistenceBlocked)setStore(STORE,JSON.stringify({...savedEnvelope,version:1,updatedAt:new Date().toISOString(),progress}));
 storageMessage();updateProgress();
}
function record(ch){return Object.hasOwn(progress,ch)?progress[ch]:{status:'new',note:''}}
function statusOf(ch){return STATUSES.includes(record(ch).status)?record(ch).status:'new'}
function applyTheme(){document.documentElement.dataset.theme=theme;$('themeBtn').textContent=theme==='dark'?'Giao diện sáng':'Giao diện tối';setStore('kanji-n5n1-theme-v1',theme);storageMessage()}
function currentList(){
 let list=allKanji.filter(k=>activeLevel==='ALL'||k.jlptLevel===activeLevel);
 if(statusFilter!=='all')list=list.filter(k=>statusOf(k.character)===statusFilter);
 const query=norm(searchQuery.trim());
 if(query)list=list.filter(k=>norm([k.character,k.jlptLevel,k.hanViet,...k.hanVietAlternatives,...k.meaningVi,k.shortMeaningVi,...k.meaningEn,...k.onyomi,...k.kunyomi,...k.nanori,k.radical.character,...k.vocabulary.map(w=>w.text)].join(' ')).includes(query));
 const frequency=k=>k.frequency??999999;
 return list.sort(sortMode==='char'?(a,b)=>a.character.localeCompare(b.character,'ja'):sortMode==='strokes'?(a,b)=>a.strokeCount-b.strokeCount||frequency(a)-frequency(b):(a,b)=>frequency(a)-frequency(b));
}
function reconcileSelection(){const list=currentList();if(!list.some(k=>k===selected))selected=list[0]||null}
function updateProgress(){
 if(!allKanji.length)return;
 const mastered=allKanji.filter(k=>statusOf(k.character)==='mastered').length,learning=allKanji.filter(k=>statusOf(k.character)==='learning').length;
 const current=allKanji.filter(k=>activeLevel==='ALL'||k.jlptLevel===activeLevel),done=current.filter(k=>statusOf(k.character)==='mastered').length;
 $('levelSummary').textContent=`${mastered}/${allKanji.length} đã thuộc · ${learning} đang học`;
 $('levelProgress').textContent=`${done}/${current.length} đã thuộc`;
 $('subtitle').textContent=`N5–N1 · ${allKanji.length.toLocaleString('vi')} Kanji · ${Math.round(mastered/allKanji.length*100)}% đã thuộc`;
 document.querySelectorAll('[data-level]').forEach(button=>{const items=allKanji.filter(k=>button.dataset.level==='ALL'||k.jlptLevel===button.dataset.level);button.querySelector('small').textContent=`${items.filter(k=>statusOf(k.character)==='mastered').length}/${items.length}`});
}
function renderList(){
 const list=currentList();$('resultCount').textContent=`${list.length.toLocaleString('vi')} chữ`;updateProgress();
 if(!list.length){$('charList').innerHTML='<div class="empty-list">Không có chữ phù hợp với bộ lọc.</div>';return}
 const grid=document.createElement('div');grid.className='char-grid';
 list.forEach(k=>{
  const button=document.createElement('button'),status=statusOf(k.character),hv=k.hanViet||'Thiếu Hán Việt',meaning=k.shortMeaningVi||'Thiếu nghĩa Việt';
  button.type='button';button.className=`tile ${status}`;button.dataset.char=k.character;
  button.setAttribute('aria-pressed',String(selected===k));button.title=`${k.character} — ${hv} — ${meaning} — ${STATUS_LABELS[status]}`;button.setAttribute('aria-label',button.title);
  button.innerHTML=`<span class="status-dot" aria-hidden="true"></span><span class="glyph" lang="ja">${esc(k.character)}</span><strong class="tile-hv">${esc(hv)}</strong><small>${esc(meaning)}</small><span class="tile-status">${STATUS_LABELS[status]}</span>`;grid.appendChild(button);
 });$('charList').replaceChildren(grid);
}
function renderDetail(){
 $('detailActions').classList.toggle('hidden',!selected);
 if(!selected){$('detailScroll').innerHTML='<div class="empty-list">Chọn một Kanji trong danh sách.</div>';return}
 const k=selected,r=record(k.character),hsk=k.legacyReference.hsk;
 const words=k.vocabulary.length?k.vocabulary.slice(0,12).map(w=>`<span class="word-chip" lang="ja">${esc(w.text)}</span>`).join(''):'<span class="hint">Nguồn chưa liệt kê từ ghép.</span>';
 const viNotes=k.meaningNotes;
 const meaningHtml=k.meaningVi.length?`<p>${esc((viNotes?.commonVi||k.meaningVi).join('; '))}.</p>${viNotes&&(viNotes.extendedVi.length||viNotes.rareVi.length)?`<details class="meaning-extensions"><summary>Nghĩa mở rộng và cách dùng chuyên biệt</summary>${viNotes.extendedVi.length?`<p><b>Mở rộng:</b> ${esc(viNotes.extendedVi.join('; '))}.</p>`:''}${viNotes.rareVi.length?`<p><b>Hiếm hoặc chuyên biệt:</b> ${esc(viNotes.rareVi.join('; '))}.</p>`:''}</details>`:''}<div class="hint">${viNotes?'Agent đã tự rà soát cách diễn đạt và ưu tiên học; chưa được thẩm định tiếng Việt độc lập.':'Bản dịch của dự án; đang chờ thẩm định tiếng Việt độc lập.'}</div>`:'';
 $('detailScroll').innerHTML=`
 <div class="detail-head"><div class="big-char" lang="ja">${esc(k.character)}</div><div><div class="detail-title"><h2 lang="ja">${esc(k.character)}</h2><span class="badge">${k.jlptLevel}</span></div><div class="hanviet">${esc(k.hanViet||'Chưa có âm Hán Việt')}</div><div class="meaning-vi">${esc(k.shortMeaningVi||'Chưa có nghĩa tiếng Việt được biên soạn')}</div>${meaningHtml}<div class="meta-pills"><span class="meta-pill">${k.strokeCount} nét</span><span class="meta-pill">${esc(k.radical.character)} · Bộ #${k.radical.number}/214</span>${k.frequency?`<span class="meta-pill">Hạng tần suất ${k.frequency}</span>`:''}</div></div></div>
 <section class="section"><div class="section-head"><h3>Cách đọc tiếng Nhật</h3></div><div class="reading-grid"><div class="reading-card"><label>Âm On</label><div lang="ja">${readHtml(k.onyomi)}</div></div><div class="reading-card"><label>Âm Kun</label><div lang="ja">${readHtml(k.kunyomi)}</div></div><div class="reading-card"><label>Cách đọc tên riêng</label><div lang="ja">${readHtml(k.nanori)}</div></div></div><p class="hint">Dấu chấm phân cách okurigana; dấu gạch nối chỉ cách dùng tiền tố/hậu tố. Nguồn: KANJIDIC2.</p></section>
 <section class="section"><div class="section-head"><h3>Bộ thủ chính (Kangxi)</h3></div><div class="radical-row"><div class="radical-glyph" lang="ja">${esc(k.radical.character)}</div><div><strong>Bộ số ${k.radical.number}</strong><small>Phân loại từ điển; không đồng nghĩa với toàn bộ cấu tạo chữ.</small></div></div></section>
 <section class="section"><div class="section-head"><h3>Thành phần cấu tạo</h3></div><p class="hint">Chưa có phân rã được kiểm chứng cho chữ này.</p></section>
 <section class="section"><div class="section-head"><h3>Mẹo ghi nhớ</h3></div><p class="hint">Chưa có mẹo nhớ tiếng Nhật được thẩm định. Bạn có thể viết liên tưởng của mình vào ghi chú.</p></section>
 <section class="section"><div class="section-head"><h3>Từ ghép tiếng Nhật</h3><span>${k.vocabulary.length} từ</span></div><div class="word-list">${words}</div><p class="hint">Danh sách tham khảo OpenJLPT; chưa bổ sung cách đọc và nghĩa Việt cho từng từ.</p></section>
 <section class="section"><div class="section-head"><h3>Ghi chú riêng</h3><span>Lưu trong trình duyệt</span></div><textarea class="note-box" id="personalNote" aria-label="Ghi chú riêng" placeholder="Ghi liên tưởng, ví dụ hoặc điểm dễ nhầm...">${esc(r.note||'')}</textarea></section>
 ${k.learningPath?`<section class="section"><div class="section-head"><h3>Gợi ý lộ trình học</h3></div><p>${esc(k.learningPath.reasonVi)}</p><p class="hint">Giữ cấp nguồn ${esc(k.jlptLevel)}; đây là đề xuất thứ tự học, không phải phân cấp JLPT mới.</p></section>`:''}
 ${k.hanVietNotes?.length?`<details class="section"><summary>Lưu ý về âm Hán Việt khác</summary>${k.hanVietNotes.map(n=>`<p><b>${esc(n.reading)}</b> — ${n.status==='needs-review'?'Cần đối chiếu thêm; chưa ưu tiên học.':'Có trong nguồn; chưa xếp độ phổ biến.'}</p>`).join('')}</details>`:''}
 <details class="section"><summary>Nguồn và dữ liệu tham khảo</summary><p>Hán Việt, On/Kun, số nét, bộ thủ: <a href="https://www.edrdg.org/kanjidic/kanjd2index.html" target="_blank" rel="noopener">KANJIDIC2</a> — James William BREEN và EDRDG, CC BY-SA 4.0. Phân cấp và từ ghép: OpenJLPT.</p><p>Biến âm Hán Việt khác trong nguồn: ${k.hanVietAlternatives.length?esc(k.hanVietAlternatives.join(', ')):'Không được liệt kê'}. Chưa xếp hạng độ phổ biến của các âm này.</p><p>Thiếu trường bắt buộc: ${esc(k.validationStatus.missingFields.join(', ')||'Không thiếu')}. Phân cấp JLPT là danh sách cộng đồng tham khảo.</p><details><summary>Nghĩa tiếng Anh trong nguồn</summary><p lang="en">${esc(k.meaningEn.join('; '))}</p></details>${hsk?`<details><summary>Tham khảo chữ Hán HSK (tiếng Trung)</summary><p class="hint">Khớp đúng ký tự; dữ liệu này chưa được kiểm chứng cho tiếng Nhật. Không dùng làm nghĩa hoặc cấu tạo chuẩn trong ứng dụng.</p><p>Nghĩa tiếng Trung diễn giải bằng tiếng Việt: ${esc(hsk.meaningVi||'Chưa có')}</p><p>Mẹo liên tưởng HSK: ${esc(hsk.mnemonic||'Chưa có')}</p><p>Thành phần ghi nhớ HSK: ${esc((hsk.radicals||[]).join(' + '))}</p><p>Nguồn: binhbuithithanh/hanzi-sino-vietnamese, CC BY 4.0.</p></details>`:''}</details>`;
 $('personalNote').addEventListener('input',event=>{progress[k.character]={...record(k.character),note:event.target.value};saveProgress()});
 document.querySelectorAll('.status-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.status===statusOf(k.character))));
}
function refresh(){reconcileSelection();renderList();renderDetail()}
function selectChar(ch){selected=allKanji.find(k=>k.character===ch)||null;renderList();renderDetail();$('detailScroll').scrollTop=0}
function setStatus(ch,status){if(!STATUSES.includes(status))return;progress[ch]={...record(ch),status};saveProgress();refresh();toast('Đã cập nhật trạng thái.')}
function move(delta){const list=currentList();if(!list.length)return;const index=list.indexOf(selected);selectChar(list[(index+delta+list.length)%list.length].character)}
function setLevel(level){activeLevel=level;document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===level)));refresh()}
function exportProgress(){
 const data={...savedEnvelope,app:'Kanji N5-N1 Workspace',version:1,exportedAt:new Date().toISOString(),progress,...(persistenceBlocked?{originalStoredValue}:{})};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='kanji-n5-n1-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Đã xuất tiến độ.');
}
async function importProgress(file){
 try{
  const obj=JSON.parse(await file.text()),incoming=parseProgress(obj);
  if(persistenceBlocked){if(!setStore(STORE+':recovery:'+Date.now(),originalStoredValue))throw Error('Không thể sao lưu dữ liệu gốc.');persistenceBlocked=false}
  const merged=Object.assign(Object.create(null),progress);
  for(const [ch,value] of Object.entries(incoming))merged[ch]={...record(ch),...value};
  progress=merged;saveProgress();refresh();toast('Đã nhập tiến độ; giữ lại ghi chú và các mục khác.');
 }catch(error){toast('Không nhập được: '+error.message)}
}
function closeFlash(){const wasOpen=$('flashModal').classList.contains('open');$('flashModal').classList.remove('open');if(wasOpen)flashReturnFocus?.focus()}
function startFlash(){
 const list=currentList();if(!list.length){toast('Không có chữ trong bộ lọc để ôn tập.');return}
 const remaining=list.filter(k=>statusOf(k.character)!=='mastered');flashDeck=remaining.length?remaining:list;
 flashIndex=0;flashRevealed=false;flashReturnFocus=document.activeElement;$('flashModal').classList.add('open');renderFlash();$('revealBtn').focus();
}
function renderFlash(){
 const k=flashDeck[flashIndex];$('flashGlyph').textContent=k.character;$('flashMeta').textContent=`${k.jlptLevel} · ${flashIndex+1}/${flashDeck.length}`;
 $('flashAnswer').classList.toggle('show',flashRevealed);
 $('flashAnswer').innerHTML=flashRevealed?`<b>${esc(k.hanViet||'Chưa có âm Hán Việt')}</b><p>${esc(k.shortMeaningVi||'Chưa có nghĩa tiếng Việt')}</p><p><b>On:</b> ${readHtml(k.onyomi)}</p><p><b>Kun:</b> ${readHtml(k.kunyomi)}</p>`:'';
 $('revealBtn').classList.toggle('hidden',flashRevealed);$('flashGrades').classList.toggle('hidden',!flashRevealed);
}
function revealFlash(){flashRevealed=true;renderFlash();$('flashGrades').querySelector('button').focus()}
function gradeFlash(status){
 if(!flashRevealed||!STATUSES.includes(status))return;
 const k=flashDeck[flashIndex];progress[k.character]={...record(k.character),status};saveProgress();refresh();
 flashIndex++;
 if(flashIndex>=flashDeck.length){closeFlash();toast('Đã hoàn thành lượt ôn tập.');return}
 flashRevealed=false;renderFlash();$('revealBtn').focus();
}
function loadData(){
 try{
  dataset=JSON.parse($('kanjiDataset').textContent);allKanji=dataset.records;
  if(dataset.schemaVersion!==1||!allKanji.length)throw Error('Sai phiên bản dữ liệu.');
  selected=allKanji.find(k=>k.jlptLevel==='N5')||allKanji[0];refresh();
  const n5=allKanji.filter(k=>k.jlptLevel==='N5'),complete=n5.filter(k=>!k.validationStatus.missingFields.length).length;
  $('dataStatus').textContent=`Dữ liệu ngoại tuyến · N5: ${complete}/${n5.length} đủ trường · Bản dịch Việt chờ thẩm định`;
  $('loadScreen').style.display='none';
 }catch(error){$('loadError').style.display='block';$('loadError').textContent='Không đọc được dữ liệu đóng gói: '+error.message;$('retryBtn').classList.remove('hidden')}
}
$('levelbar').addEventListener('click',event=>{const b=event.target.closest('[data-level]');if(b)setLevel(b.dataset.level)});
$('statusFilters').addEventListener('click',event=>{const b=event.target.closest('[data-filter]');if(!b)return;statusFilter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));refresh()});
$('charList').addEventListener('click',event=>{const b=event.target.closest('[data-char]');if(b)selectChar(b.dataset.char)});
$('searchInput').addEventListener('input',event=>{searchQuery=event.target.value;refresh()});
$('clearSearch').addEventListener('click',()=>{$('searchInput').value='';searchQuery='';refresh();$('searchInput').focus()});
$('sortSelect').addEventListener('change',event=>{sortMode=event.target.value;renderList()});
document.querySelectorAll('.status-btn').forEach(b=>b.addEventListener('click',()=>{if(selected)setStatus(selected.character,b.dataset.status)}));
$('prevBtn').addEventListener('click',()=>move(-1));$('nextBtn').addEventListener('click',()=>move(1));
$('flashBtn').addEventListener('click',startFlash);$('closeFlash').addEventListener('click',closeFlash);
$('flashModal').addEventListener('click',event=>{if(event.target===$('flashModal'))closeFlash()});
$('revealBtn').addEventListener('click',revealFlash);
document.querySelectorAll('[data-grade]').forEach(b=>b.addEventListener('click',()=>gradeFlash(b.dataset.grade)));
$('exportBtn').addEventListener('click',exportProgress);$('importBtn').addEventListener('click',()=>$('importFile').click());
$('importFile').addEventListener('change',event=>{if(event.target.files[0])importProgress(event.target.files[0]);event.target.value=''});
$('themeBtn').addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';applyTheme()});
$('fullBtn').addEventListener('click',async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen?.();else await document.exitFullscreen?.()}catch{toast('Trình duyệt chưa cho phép toàn màn hình.')}});
$('retryBtn').addEventListener('click',loadData);
$('creditsBtn').addEventListener('click',event=>{event.preventDefault();const body=Object.entries(dataset.sources).map(([id,s])=>`${id}: ${s.attribution}\n${s.license} · ${s.version}\n${s.url}`).join('\n\n');alert(body+'\n\nDữ liệu đã được chuẩn hóa và bổ sung bản dịch Việt. Nguồn HSK chỉ giữ làm tham khảo tiếng Trung. Không có sự bảo trợ của tác giả nguồn.');});
document.addEventListener('keydown',event=>{
 if($('flashModal').classList.contains('open')){
  if(event.key==='Escape'){event.preventDefault();closeFlash()}
  if(event.key==='Tab'){const buttons=[...$('flashModal').querySelectorAll('button')].filter(b=>b.getClientRects().length);const first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}
  return;
 }
 if(['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName)||event.ctrlKey||event.altKey||event.metaKey)return;
 if(event.key==='/'){event.preventDefault();$('searchInput').focus()}
 else if(event.key==='ArrowLeft'){event.preventDefault();move(-1)}
 else if(event.key==='ArrowRight'){event.preventDefault();move(1)}
 else if(event.code==='Space'&&selected){event.preventDefault();setStatus(selected.character,statusOf(selected.character)==='mastered'?'new':'mastered')}
});
loadProgress();loadData();
