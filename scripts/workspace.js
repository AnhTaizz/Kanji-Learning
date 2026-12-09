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
let progress=Object.create(null),savedEnvelope={},theme='light',storageOK=true,persistenceBlocked=false,originalStoredValue=null,lastStoredProgress=null,progressReadFailed=false;
let flashDeck=[],flashIndex=0,flashRevealed=false,flashReturnFocus=null;
let practiceStorageValue=null,practiceStoragePacked=null;
let dataset=null;
let classificationIndex=null,dimensionMode='jlpt',levelScope=['N5'];
let topicId=null,radicalNumber=null,strokeMin=null,strokeMax=null,frequencyFilter=null,gradeFilter=null,structureFilter=null;
const DIMENSION_LABELS={jlpt:'Cấp JLPT',topic:'Chủ đề',radical:'Bộ thủ chính',strokes:'Số nét',frequency:'Tần suất'};
function classificationFilters(){return {levels:levelScope,status:statusFilter,topicId,radicalNumber,strokeMin,strokeMax,frequencyId:frequencyFilter,gradeId:gradeFilter,structureId:structureFilter}}

function getStore(key){try{const value=localStorage.getItem(key);if(key===STORE)progressReadFailed=false;return value}catch{storageOK=false;if(key===STORE)progressReadFailed=true;return null}}
function setStore(key,value){try{localStorage.setItem(key,value);return true}catch{storageOK=false;return false}}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function storageMessage(){
 $('storageWarning').hidden=storageOK&&!persistenceBlocked;
 $('storageWarning').textContent=progressReadFailed?'Không đọc được tiến độ trong trình duyệt; ứng dụng giữ nguyên bản lưu và chặn ghi. Bản xuất từ tab chỉ chứa phần đã đọc được.':persistenceBlocked?'Dữ liệu lưu cũ không hợp lệ hoặc đã đổi ở cửa sổ khác. Bản gốc được giữ; xuất bản sao và tải lại hoặc nhập file hợp lệ để khôi phục.': 'Trình duyệt không cho lưu tiến độ. Hãy xuất tiến độ trước khi đóng trang.';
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
   validatePersonalFields(value);
  }
 }
 if(obj.known!==undefined){
  if(!Array.isArray(obj.known)||obj.known.some(ch=>typeof ch!=='string'||[...ch].length!==1))throw Error('Danh sách đã thuộc không hợp lệ.');
  obj.known.forEach(ch=>{if(!Object.hasOwn(entries,ch))entries[ch]={status:'mastered'}});
 }
 if(obj.progress===undefined&&obj.known===undefined)throw Error('File không chứa tiến độ.');
 validatePersonalConfusions(obj.personalConfusions);
 if(obj.practice!==undefined)KanjiPracticeStore.validate(obj.practice);
 return entries;
}
function progressJSON(value,packedPractice=null){
 if(value.practice===undefined)return JSON.stringify(value);
 if(!packedPractice&&value.practice===practiceStorageValue)packedPractice=practiceStoragePacked;
 if(!packedPractice)packedPractice=KanjiPracticeStore.pack(value.practice);
 practiceStorageValue=value.practice;practiceStoragePacked=packedPractice;
 return JSON.stringify({...value,practice:packedPractice});
}
function loadProgress(){
 originalStoredValue=getStore(STORE);
 lastStoredProgress=originalStoredValue;
 if(originalStoredValue){try{const candidate=JSON.parse(originalStoredValue),validatedProgress=parseProgress(candidate),validatedEnvelope=candidate.practice!==undefined?{...candidate,practice:KanjiPracticeStore.validate(candidate.practice)}:candidate;savedEnvelope=validatedEnvelope;progress=validatedProgress}catch{savedEnvelope={};progress=Object.create(null);persistenceBlocked=true}}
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
 let ok=false;
 if(!persistenceBlocked){
  const stored=getStore(STORE);
  if(!progressReadFailed){
   if(stored!==lastStoredProgress){persistenceBlocked=true;originalStoredValue=stored;toast('Tiến độ đã đổi ở cửa sổ khác. Hãy xuất bản trong tab này rồi tải lại để đối chiếu.');}
   else{const next={...savedEnvelope,version:1,updatedAt:new Date().toISOString(),progress:JSON.parse(JSON.stringify(progress))},raw=progressJSON(next);if(setStore(STORE,raw)){savedEnvelope=next;lastStoredProgress=raw;storageOK=true;ok=true;}}
  }
 }
 storageMessage();updateProgress();
 if(window.KanjiLearnerUI?.view==='storage'&&window.KanjiPracticeUI?.initialized&&window.KanjiWorkspace?.mode==='practice')KanjiLearnerUI.render();
 return ok;
}
function savePractice(value,packedPractice=null){
 KanjiPracticeStore.validate(value);
 if(persistenceBlocked)throw Error('Tiến độ đang ở chế độ khôi phục; hãy xuất bản sao và nhập dữ liệu hợp lệ trước.');
 const stored=getStore(STORE);if(progressReadFailed)throw Error('Không đọc được bản lưu hiện tại; chưa ghi lượt ôn để bảo toàn dữ liệu.');
 if(stored!==lastStoredProgress)throw Error('Tiến độ đã đổi ở tab khác; xuất bản trong tab này rồi tải lại.');
 const next={...savedEnvelope,version:1,progress:JSON.parse(JSON.stringify(progress)),practice:value,updatedAt:new Date().toISOString()},raw=progressJSON(next,packedPractice);
 if(!setStore(STORE,raw)){storageMessage();throw Error('Không lưu được dữ liệu (quyền lưu hoặc quota). Lượt ôn chưa được ghi; hãy xuất backup.');}
 savedEnvelope=next;lastStoredProgress=raw;storageOK=true;storageMessage();
}
function record(ch){return Object.hasOwn(progress,ch)?progress[ch]:{status:'new',note:''}}
function statusOf(ch){return STATUSES.includes(record(ch).status)?record(ch).status:'new'}
function applyTheme(){document.documentElement.dataset.theme=theme;$('themeBtn').textContent=theme==='dark'?'Giao diện sáng':'Giao diện tối';setStore('kanji-n5n1-theme-v1',theme);storageMessage()}
function hanVietLabel(k,{compact=false}={}){
 if(k?.hanViet)return k.hanViet;
 if(k?.hanVietSelection){
  if(k.hanVietSelection.evidence?.some(e=>e.sourceId==='kanjidic2'&&e.sourceMeanings?.includes('(kokuji)')))return compact?(k.character==='塀'?'Quốc tự · chưa chốt HV':'Quốc tự Nhật'):(k.character==='塀'?'Quốc tự Nhật — âm Hán Việt chưa thống nhất':'Quốc tự Nhật — không có âm Hán Việt thông dụng');
  const hist=k.hanVietSelection.evidence?.find(e=>e.sourceId==='kanjidic2')?.sourceReadings||[];
  return compact?'Chưa chọn Hán Việt':(hist.length?`Chưa chọn Hán Việt cho nghĩa Nhật (âm cổ: ${hist.join(', ')})`:'Chưa có âm Hán Việt thông dụng theo nghĩa Nhật');
 }
 return compact?'Thiếu Hán Việt':'Chưa có âm Hán Việt';
}
function strokeCountInfo(k){
 const glyphStrokes=classificationIndex?.graph?.resolve(k.id)?.glyph?.strokes?.length||null;
 const differs=Boolean(glyphStrokes&&glyphStrokes!==k.strokeCount);
 return {dict:k.strokeCount,glyph:glyphStrokes,differs,text:differs?`${k.strokeCount} nét theo từ điển · ${glyphStrokes} nét trong mẫu KanjiVG`:`${k.strokeCount} nét`};
}
function currentList(){
 let list=classificationIndex?classificationIndex.query(classificationFilters()):[];
 list=currentSearch(list);
 const exact=exactKanjiMatch(),hv=hanVietKanjiMatches(),direct=[...(exact?[exact]:[]),...hv.filter(k=>k!==exact)],directIds=new Set(direct.map(k=>k.id)),directOrder=new Map(direct.map((k,i)=>[k.id,i]));
 list=[...direct,...list.filter(k=>!directIds.has(k.id))];
 const frequency=k=>k.frequency??999999;
 const normalOrder=sortMode==='char'?(a,b)=>a.character.localeCompare(b.character,'ja'):sortMode==='strokes'?(a,b)=>a.strokeCount-b.strokeCount||frequency(a)-frequency(b):(a,b)=>frequency(a)-frequency(b);
 return list.sort((a,b)=>(directOrder.get(a.id)??99999)-(directOrder.get(b.id)??99999)||normalOrder(a,b));
}
function exactKanjiMatch(){
 const query=searchQuery.trim();
 if(!query||[...query].length!==1)return null;
 return allKanji.find(k=>k.character===query)||null;
}
function hanVietKanjiMatches(){
 const clean=s=>String(s??'').normalize('NFC').toLowerCase().trim().replace(/\s+/g,' '),query=clean(searchQuery);
 if(!query)return [];
 const unaccented=query===norm(query),score=k=>{
  if(clean(k.hanViet)===query)return 0;
  if(k.hanVietAlternatives.some(v=>clean(v)===query))return 1;
  if(unaccented&&norm(k.hanViet)===query)return 2;
  if(unaccented&&k.hanVietAlternatives.some(v=>norm(v)===query))return 3;
  return Infinity;
 };
 return allKanji.filter(k=>Number.isFinite(score(k))).sort((a,b)=>score(a)-score(b)||(a.frequency??999999)-(b.frequency??999999)||a.id.localeCompare(b.id));
}
function reconcileSelection(){if(window.KanjiGraphUI?.active)return;const list=currentList();if(!list.some(k=>k===selected))selected=list[0]||null}
function updateProgress(){
 if(!allKanji.length)return;
 const mastered=allKanji.filter(k=>statusOf(k.character)==='mastered').length,learning=allKanji.filter(k=>statusOf(k.character)==='learning').length;
 const current=allKanji.filter(k=>!levelScope.length||levelScope.includes(k.jlptLevel)),done=current.filter(k=>statusOf(k.character)==='mastered').length;
 $('levelSummary').textContent=`${mastered}/${allKanji.length} đã thuộc · ${learning} đang học`;
 $('levelProgress').textContent=`${done}/${current.length} đã thuộc`;
 $('subtitle').textContent=`N5–N1 · ${allKanji.length.toLocaleString('vi')} Kanji · ${Math.round(mastered/allKanji.length*100)}% đã thuộc`;
 document.querySelectorAll('[data-level]').forEach(button=>{const items=allKanji.filter(k=>button.dataset.level==='ALL'||k.jlptLevel===button.dataset.level);button.querySelector('small').textContent=`${items.filter(k=>statusOf(k.character)==='mastered').length}/${items.length}`});
}
function renderList(){
 const list=currentList();$('resultCount').textContent=`${list.length.toLocaleString('vi')} chữ`;if($('filterApply'))$('filterApply').textContent=`Xem ${list.length.toLocaleString('vi')} kết quả`;if($('clearSearch'))$('clearSearch').hidden=!searchQuery.trim();document.querySelectorAll('[data-quick-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quickLevel==='ALL'?!levelScope.length:levelScope.length===1&&levelScope[0]===b.dataset.quickLevel)));updateProgress();
 const exact=exactKanjiMatch(),hvDirect=hanVietKanjiMatches(),direct=[...(exact?[exact]:[]),...hvDirect.filter(k=>k!==exact)],directIds=new Set(direct.map(k=>k.id)),scopeIds=new Set(classificationIndex.query(classificationFilters()).map(k=>k.id));
 $('charList').parentElement.classList.toggle('hanviet-lookup',direct.length>0);
 if(exact&&!scopeIds.has(exact.id))$('resultCount').textContent='1 Kanji khớp chính xác · ngoài bộ lọc hiện tại';
 else if(hvDirect.length)$('resultCount').textContent=`${hvDirect.length} Kanji khớp Hán Việt · tra toàn bộ cấp`;
 window.KanjiLexiconUI?.renderQuickSearch?.(searchQuery,list.length);
 if(!list.length){$('charList').innerHTML=`<div class="empty-list">${searchQuery.trim()&&!$('quickWordResults')?.hidden?'Không có Kanji đơn khớp; xem kết quả từ điển phía trên.':'Không có chữ phù hợp với bộ lọc.'}</div>`;return}
 const grid=document.createElement('div');grid.className='char-grid';
 list.forEach(k=>{
  const button=document.createElement('button'),status=statusOf(k.character),hv=hanVietLabel(k,{compact:true}),meaning=k.shortMeaningVi||'Thiếu nghĩa Việt';
  button.type='button';button.className=`tile ${status}`;button.dataset.char=k.character;
  button.setAttribute('aria-pressed',String(selected===k));button.title=`${k.character} — ${hv} — ${meaning} — ${STATUS_LABELS[status]}`;button.setAttribute('aria-label',button.title);
  button.dataset.hanvietMatch=String(directIds.has(k.id));
  const outside=directIds.has(k.id)&&!scopeIds.has(k.id);
  button.innerHTML=`<span class="status-dot" aria-hidden="true"></span><span class="glyph" lang="ja">${esc(k.character)}</span><strong class="tile-hv">${esc(hv)}</strong><small>${esc(meaning)}</small>${outside?`<small class="lookup-outside">${esc(k.jlptLevel)} · ngoài bộ lọc</small>`:''}<span class="tile-status">${STATUS_LABELS[status]}</span>`;grid.appendChild(button);
 });$('charList').replaceChildren(grid);
}
function renderDetail(){
 if(window.KanjiGraphUI?.active&&window.KanjiGraphUI.isComponent()){window.KanjiGraphUI.renderComponentDetail();return}
 $('detailActions').classList.toggle('hidden',!selected);
 if(!selected){$('detailScroll').innerHTML='<div class="empty-list">Chọn một Kanji trong danh sách.</div>';window.KanjiWorkspace?.detail();return}
 if($('detailScroll').dataset.character!==selected.id){$('detailScroll').scrollTop=0;$('detailScroll').dataset.character=selected.id}
 const k=selected,r=record(k.character),hsk=k.legacyReference.hsk;
 const readingBox=(kind,values)=>{
  const sound=value=>`<button class="reading-sound" lang="ja" data-reading-filter="${esc(value)}" data-reading-kind="${kind}">${esc(value)}</button>`;
  const focus=window.KanjiWorkspace?.mode==='focus',ranked=focus?values.map((value,index)=>({value,index,examples:window.KanjiLexiconUI?.engine.readingExamples(k.id,value).length||0})).sort((a,b)=>b.examples-a.examples||a.index-b.index).map(r=>r.value):values;
  const shown=focus?ranked.slice(0,3):ranked,more=focus?ranked.slice(3):[];
  return `<section class="kanji-reading-block ${kind.toLowerCase()}"><h3>${kind}</h3><div>${shown.length?shown.map(sound).join(''):'<span class="hint">—</span>'}${more.length?`<details class="more-readings"><summary>${more.length} âm khác</summary>${more.map(sound).join('')}</details>`:''}</div></section>`;
 };
 const viNotes=k.meaningNotes;
 const groupTags=classificationIndex.groupsForKanji(k.character).filter(g=>['topic','family'].includes(g.dimension)&&!g.id.endsWith(':unclassified')).map(g=>`<button class="classification-chip" data-group="${esc(g.id)}">${esc(g.nameVi)}</button>`).join('');
 const radicalMetadata=dataset.radicals.find(radical=>radical.number===k.radical.number);
 const structureParts=classificationIndex.graph.componentsOf(k.id);
 const structureHtml=structureParts.length?structureParts.map(o=>`<button class="btn" data-open-graph="${esc(o.id)}" aria-label="Mở nhóm ${esc(o.element||'nét')} trong ${esc(k.character)}">${esc(o.element||'Nhóm nét')}${o.partial?' · một phần':''}${o.variant?' · biến thể':''}</button>`).join(''):'<span class="hint">Chữ đơn, không tách thêm thành phần.</span>';
 const meaningHtml=k.meaningVi.length?`${viNotes&&(viNotes.extendedVi.length||viNotes.rareVi.length)?`<details class="meaning-extensions"><summary>Nghĩa mở rộng</summary>${viNotes.extendedVi.length?`<p><b>Mở rộng:</b> ${esc(viNotes.extendedVi.join('; '))}.</p>`:''}${viNotes.rareVi.length?`<p><b>Chuyên biệt:</b> ${esc(viNotes.rareVi.join('; '))}.</p>`:''}</details>`:''}`:'';
 const quickMnemonic=window.KanjiLearningUI?.compactMnemonicHtml?.(k.id)||'';
 const strokeInfo=strokeCountInfo(k);
 const hvAltHtml=k.hanVietAlternatives?.length?` <span class="hanviet-alt">(${esc(k.hanVietAlternatives.join(', '))})</span>`:'';
 $('detailScroll').innerHTML=`
 <div class="detail-head compact-study-header"><div class="big-char" lang="ja">${esc(k.character)}</div><div class="study-head-main"><div class="detail-title"><h2 lang="ja">${esc(k.character)}</h2><div class="hanviet">${esc(hanVietLabel(k))}${hvAltHtml}</div><span class="badge">${k.jlptLevel}</span></div><div class="meaning-vi">${esc(k.shortMeaningVi||'Chưa có nghĩa Việt')}</div>${strokeInfo.differs?`<p class="hint stroke-diff-note">${esc(strokeInfo.text)}.</p>`:''}<div class="kanji-readings primary-readings" aria-label="Cách đọc Kanji">${readingBox('On',k.onyomi)}${readingBox('Kun',k.kunyomi)}</div></div></div>
 <section class="section overview-vocabulary" data-detail-section="overview"><div id="kanjiOverviewWords"></div></section>
 ${quickMnemonic?`<section class="section overview-mnemonic" data-detail-section="overview">${quickMnemonic}</section>`:''}
 ${meaningHtml?`<section class="section" data-detail-section="overview"><div class="overview-meaning">${meaningHtml}</div></section>`:''}
 <section class="section" data-detail-section="overview"><details class="kanji-extra"><summary>Bộ thủ, số nét và phân loại</summary><p>${esc(strokeInfo.text)} · Bộ ${esc(k.radical.character)}${k.frequency?` · Hạng ${k.frequency}`:''}</p>${groupTags?`<div class="classification-tags">${groupTags}</div>`:''}${k.hanVietSelection?.noteVi?`<p class="hint"><b>Ghi chú Hán Việt:</b> ${esc(k.hanVietSelection.noteVi)}</p>`:''}${k.nanori.length?`<p class="hint">Tên riêng: <span lang="ja">${readHtml(k.nanori)}</span></p>`:''}</details></section>
 <section class="section" data-detail-section="structure"><div class="section-head"><h3>Bộ thủ chính</h3></div><div class="radical-row"><div class="radical-glyph" lang="ja">${esc(k.radical.character)}</div><div><strong>${esc(radicalMetadata?.hanViet||'Chưa có tên Hán Việt')} · Bộ #${k.radical.number}</strong><small>${esc(radicalMetadata?.meaningVi||'Chưa có nghĩa Việt của bộ')} · ${radicalMetadata?.strokeCount??'?'} nét${radicalMetadata?.variants.length?` · Biến thể: ${esc(radicalMetadata.variants.map(v=>v.character).join(', '))}`:''}</small></div></div></section>
 <section class="section" data-detail-section="structure"><div class="section-head"><h3>Thành phần cấu tạo</h3></div><div class="component-selections">${structureHtml}</div><button class="btn" data-open-graph="${esc(k.id)}">Mở đồ thị cấu tạo</button></section>
 <section class="section" data-detail-section="related"><div class="section-head"><h3>So sánh và chữ dễ nhầm</h3></div><div class="learning-chips"><button class="btn" data-compare-node="${esc(k.id)}">So sánh chữ</button><button class="btn" data-learning-open="${esc(k.id)}" data-learning-view="compare">Chữ dễ nhầm</button><button class="btn" data-learning-open="${esc(k.id)}" data-learning-view="bridge">Liên hệ Hán Việt</button></div></section>
 <section class="section" data-detail-section="bridge"><div id="kanjiLexicalMount"></div></section>
 <section class="section" data-detail-section="notes"><div class="section-head"><h3>Ghi chú riêng</h3><span>Lưu trên thiết bị</span></div><textarea class="note-box" id="personalNote" aria-label="Ghi chú riêng" placeholder="Ghi liên tưởng, ví dụ hoặc điểm dễ nhầm...">${esc(r.note||'')}</textarea></section>
 <section class="section focus-stage" data-detail-section="focus"><div class="focus-grid"><div class="focus-col-left"><div class="section-head"><h3>Cấu tạo trực quan</h3></div><div class="component-selections">${structureHtml}</div>${quickMnemonic?`<div class="focus-mnemonic-box">${quickMnemonic.replace('mnemonic-compact','focus-mnemonic-card')}</div>`:''}<div class="learning-chips" style="margin-top:8px"><button class="btn" data-open-graph="${esc(k.id)}">Mở đồ thị</button><button class="btn" data-focus-write="${esc(k.character)}">Luyện viết</button></div><details class="focus-personal-toggle"><summary>Mẹo / ghi chú cá nhân</summary><p class="hint">${esc(r.personalMnemonicVi||r.note||'Chưa có ghi chú cá nhân.')}</p><button class="btn" data-open-mnemonic-tab>Mở trình sửa ghi chú</button></details></div><div class="focus-col-right"><div id="focusOverviewWords"></div></div></div></section>
 `;
 $('detailScroll').insertAdjacentHTML('beforeend',`<section class="section" data-detail-section="mnemonic"><h3>Mẹo ghi nhớ</h3>${window.KanjiLearningUI?.mnemonicDetailHtml(k.id)||'<p>Đang chuẩn bị mẹo nhớ…</p>'}</section><section class="section" data-detail-section="bridge"><h3>Liên hệ Hán Việt</h3>${window.KanjiLearningUI?.bridgeHtml(k.id)||'<p>Đang chuẩn bị liên hệ…</p>'}</section>`);
 $('personalNote').addEventListener('input',event=>{progress[k.character]={...record(k.character),note:event.target.value};saveProgress()});
 document.querySelectorAll('.status-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.status===statusOf(k.character))));
 window.KanjiWorkspace?.detail();
 window.KanjiMnemonicUI?.mountDetail?.(k.id);
}
function refresh(){reconcileSelection();renderList();renderDetail();renderClassification();if(window.KanjiGraphUI?.active)window.KanjiGraphUI.render();if(window.KanjiExplorerUI?.active)window.KanjiExplorerUI.render()}
function selectChar(ch){if(selected?.character!==ch)window.KanjiWorkspace?.checkpoint();selected=allKanji.find(k=>k.character===ch)||null;renderList();renderDetail();$('detailScroll').scrollTop=0;window.KanjiWorkspace?.selectedChanged()}
function setStatus(ch,status){if(!STATUSES.includes(status))return;progress[ch]={...record(ch),status};saveProgress();refresh();toast('Đã cập nhật trạng thái.')}
function move(delta){const list=currentList();if(!list.length)return;const index=list.indexOf(selected);selectChar(list[(index+delta+list.length)%list.length].character)}
function setLevel(level){activeLevel=level;levelScope=level==='ALL'?[]:[level];refresh()}
function clearDimension(dimension){if(dimension==='jlpt')levelScope=[];if(dimension==='topic')topicId=null;if(dimension==='radical')radicalNumber=null;if(dimension==='strokes'){strokeMin=null;strokeMax=null}if(dimension==='frequency')frequencyFilter=null;if(dimension==='grade')gradeFilter=null;if(dimension==='structure')structureFilter=null;if(dimension==='status')statusFilter='all';if(dimension==='search'){$('searchInput').value='';searchQuery=''}refresh()}
function applyGroup(id){
 const group=classificationIndex.groups.get(id);if(!group)return;
 if(group.dimension==='jlpt')levelScope=[id.slice(5)];
 if(group.dimension==='topic')topicId=id;
 if(group.dimension==='radical')radicalNumber=group.radical.number;
 if(group.dimension==='strokes')strokeMin=strokeMax=Number(id.slice(8));
 if(group.dimension==='frequency')frequencyFilter=id;
 if(group.dimension==='grade')gradeFilter=id;
 if(group.dimension==='structure')structureFilter=id;
 if(group.dimension==='status')statusFilter=id.slice(7);
 if(DIMENSION_LABELS[group.dimension])dimensionMode=group.dimension;else $('combinedFilters').open=true;
 $('groupSearch').value='';refresh();
}
function resetFilters(){levelScope=[];topicId=null;radicalNumber=null;strokeMin=null;strokeMax=null;frequencyFilter=null;gradeFilter=null;structureFilter=null;statusFilter='all';searchQuery='';$('searchInput').value='';$('groupSearch').value='';refresh()}
function renderClassification(){
 if(!classificationIndex)return;
 $('groupPanel').classList.toggle('hidden',dimensionMode==='jlpt');$('workspace').classList.toggle('with-groups',dimensionMode!=='jlpt');
 $('groupHeading').textContent=DIMENSION_LABELS[dimensionMode];
 document.querySelectorAll('[data-dimension]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dimension===dimensionMode)));
 document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level==='ALL'?!levelScope.length:levelScope.length===1&&levelScope[0]===b.dataset.level)));
 document.querySelectorAll('[data-scope-level]').forEach(b=>{b.checked=!levelScope.length||levelScope.includes(b.dataset.scopeLevel)});
 document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===statusFilter)));
 $('strokeMin').value=strokeMin??'';$('strokeMax').value=strokeMax??'';$('gradeFilter').value=gradeFilter||'';$('structureFilter').value=structureFilter||'';
 const chips=[];
 if(levelScope.length)chips.push(['jlpt',levelScope.join(' + ')]);
 for(const [dimension,id] of [['topic',topicId],['frequency',frequencyFilter],['grade',gradeFilter],['structure',structureFilter]])if(id)chips.push([dimension,classificationIndex.groups.get(id)?.nameVi||'Chưa có nhóm']);
 if(radicalNumber!=null)chips.push(['radical',classificationIndex.groups.get('radical-'+radicalNumber).nameVi]);
 if(strokeMin!=null||strokeMax!=null)chips.push(['strokes',`${strokeMin??1}–${strokeMax??64} nét`]);
 if(statusFilter!=='all')chips.push(['status',STATUS_LABELS[statusFilter]]);
 if(searchQuery.trim())chips.push(['search','Tìm: '+searchQuery.trim()]);
 $('activeFilters').innerHTML=chips.map(([dimension,name])=>`<button class="filter-chip" data-clear-dimension="${dimension}" aria-label="Bỏ lọc ${esc(name)}">${esc(name)} ×</button>`).join('');
 if(dimensionMode==='jlpt')return;
 const filters={...classificationFilters()};
 if(dimensionMode==='topic')delete filters.topicId;
 if(dimensionMode==='radical')delete filters.radicalNumber;
 if(dimensionMode==='strokes'){delete filters.strokeMin;delete filters.strokeMax}
 if(dimensionMode==='frequency')delete filters.frequencyId;
 const query=norm($('groupSearch').value.trim());
 const dimensionGroups=[...classificationIndex.groups.values()].filter(g=>g.dimension===dimensionMode),ordered=[];
 function appendChildren(parentId){for(const group of dimensionGroups.filter(g=>g.parentId===parentId)){ordered.push(group);appendChildren(group.id)}}
 appendChildren(null);
 const grouped=ordered.filter(g=>norm(g.nameVi+' '+(g.radical?.meaningVi||'')+' '+(g.radical?.variants.map(v=>v.character).join(' ')||'')).includes(query));
 const selectedGroup=topicId&&dimensionMode==='topic'?topicId:dimensionMode==='radical'?'radical-'+radicalNumber:dimensionMode==='strokes'&&strokeMin===strokeMax?'strokes:'+strokeMin:dimensionMode==='frequency'?frequencyFilter:null;
 const searchMatches=new Set(currentSearch(classificationIndex.query(filters)).map(k=>k.character));
 const showAll=$('showAllCategories').checked;
 $('categoryCatalogHint').textContent=dimensionMode==='radical'?'· thư viện 214 bộ thủ':'';
 const visibleGroups=grouped.map(g=>({g,rows:classificationIndex.kanjiInGroup(g.id).filter(k=>searchMatches.has(k.character))})).filter(({g,rows})=>showAll||rows.length||selectedGroup===g.id);
 $('groupList').innerHTML=visibleGroups.length?visibleGroups.map(({g,rows})=>{const done=rows.filter(k=>statusOf(k.character)==='mastered').length,learning=rows.filter(k=>statusOf(k.character)==='learning').length;return `<button class="group-button${g.parentId?' child':''}" data-group="${esc(g.id)}" aria-pressed="${selectedGroup===g.id}"><span>${esc(g.nameVi)}</span><small>${rows.length?(done||learning?done+'/'+rows.length+' đã thuộc · '+learning+' đang học':rows.length+' chữ'):'Ngoài phạm vi lọc'}</small></button>`}).join(''):'<div class="empty-list">Không có nhóm phù hợp. Bật toàn bộ danh mục để xem thêm.</div>';
}
function currentSearch(list){const query=norm(searchQuery.trim());return query?list.filter(k=>norm([k.character,k.jlptLevel,k.hanViet,...k.hanVietAlternatives,...k.meaningVi,k.shortMeaningVi,...k.meaningEn,...k.onyomi,...k.kunyomi,...k.nanori,k.radical.character,...k.vocabulary.map(w=>w.text)].join(' ')).includes(query)):list}
function exportProgress(){
 const data={...savedEnvelope,app:'Kanji N5-N1 Workspace',version:1,exportedAt:new Date().toISOString(),progress,...(persistenceBlocked?{originalStoredValue}:{}),...(progressReadFailed?{storageReadFailed:true}:{})};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='kanji-n5-n1-progress.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Đã xuất tiến độ.');
}
async function importProgress(file){
 try{
  const obj=await readPersonalFile(file),incoming=parseProgress(obj);
  const merged=Object.assign(Object.create(null),progress);
  for(const [ch,value] of Object.entries(incoming))merged[ch]={...record(ch),...value};
  const base=persistenceBlocked?{}:savedEnvelope,pairs=mergePersonalConfusions(validatePersonalConfusions(base.personalConfusions),validatePersonalConfusions(obj.personalConfusions));
  const practice=(base.practice!==undefined||obj.practice!==undefined)?KanjiPracticeStore.merge(base.practice,obj.practice):undefined;
  const next={...base,...obj,version:1,...(practice!==undefined?{practice}:{}),...(pairs.length||obj.personalConfusions!==undefined?{personalConfusions:pairs}:{}),progress:JSON.parse(JSON.stringify(merged)),updatedAt:new Date().toISOString()};
  parseProgress(next);if(practice&&KanjiPracticeStore.storageBytes(practice)>KanjiPracticeStore.MAX_BYTES)throw Error('SRS vượt ngưỡng 3 MiB sau mã hóa; chưa nhập.');
  const stored=getStore(STORE);if(progressReadFailed)throw Error('Không đọc được bản lưu hiện tại; chưa nhập để tránh ghi đè dữ liệu chưa sao lưu.');
  if(stored!==lastStoredProgress)throw Error('Tab khác đã đổi tiến độ; hãy tải lại sau khi xuất backup.');
  if(persistenceBlocked&&originalStoredValue!==null&&!setStore(STORE+':recovery:'+Date.now(),originalStoredValue))throw Error('Không thể sao lưu dữ liệu gốc.');
  const raw=progressJSON(next);if(!setStore(STORE,raw))throw Error('Không lưu được file nhập; dữ liệu trước vẫn được giữ.');
  savedEnvelope=next;progress=merged;lastStoredProgress=raw;storageOK=true;persistenceBlocked=false;storageMessage();refresh();window.KanjiPracticeUI?.refresh();window.KanjiLearningUI?.render?.();toast('Đã nhập tiến độ; giữ ghi chú, dữ liệu khác và lịch sử ôn không trùng.');
 }catch(error){toast('Không nhập được: '+error.message)}
}
function closeFlash(){const wasOpen=$('flashModal').classList.contains('open');$('flashModal').classList.remove('open');document.querySelector('.app').inert=false;if(wasOpen)flashReturnFocus?.focus()}
function startFlash(){
 const list=currentList();if(!list.length){toast('Không có chữ trong bộ lọc để ôn tập.');return}
 const remaining=list.filter(k=>statusOf(k.character)!=='mastered');flashDeck=remaining.length?remaining:list;
 flashIndex=0;flashRevealed=false;flashReturnFocus=document.activeElement;$('flashModal').classList.add('open');renderFlash();$('revealBtn').focus();
}
function renderFlash(){
 const k=flashDeck[flashIndex];$('flashGlyph').textContent=k.character;$('flashMeta').textContent=`${k.jlptLevel} · ${flashIndex+1}/${flashDeck.length}`;
 $('flashAnswer').classList.toggle('show',flashRevealed);
 $('flashAnswer').innerHTML=flashRevealed?`<b>${esc(hanVietLabel(k))}</b><p>${esc(k.shortMeaningVi||'Chưa có nghĩa tiếng Việt')}</p><p><b>On:</b> ${readHtml(k.onyomi)}</p><p><b>Kun:</b> ${readHtml(k.kunyomi)}</p>`:'';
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
  const initStarted=performance.now();
  const packed=JSON.parse($('kanjiDataset').textContent),decodedStarted=performance.now();
  dataset=KanjiBundleCodec.decode(packed);allKanji=dataset.records;
  const parsedAt=performance.now();
  if(dataset.schemaVersion!==1||!allKanji.length)throw Error('Sai phiên bản dữ liệu.');
  classificationIndex=KanjiClassification.createIndex(dataset,statusOf);
  $('gradeFilter').innerHTML='<option value="">Tất cả lớp</option>'+[...classificationIndex.groups.values()].filter(g=>g.dimension==='grade').map(g=>`<option value="${esc(g.id)}">${esc(g.nameVi)}</option>`).join('');
  $('structureFilter').innerHTML='<option value="">Tất cả cấu trúc</option>'+[...classificationIndex.groups.values()].filter(g=>g.dimension==='structure').map(g=>`<option value="${esc(g.id)}">${esc(g.nameVi)}</option>`).join('');
  window.KanjiLearning={bundle:dataset,classification:classificationIndex,graph:classificationIndex.graph,getFilters:classificationFilters,metrics:{dataParseMs:parsedAt-initStarted,decodeMs:parsedAt-decodedStarted,indexMs:performance.now()-parsedAt}};
  selected=allKanji.find(k=>k.jlptLevel==='N5')||allKanji[0];refresh();
  const n5=allKanji.filter(k=>k.jlptLevel==='N5'),complete=n5.filter(k=>!k.validationStatus.missingFields.length).length;
  $('dataStatus').textContent=`Dữ liệu ngoại tuyến · Học theo nhịp của bạn`;
  $('loadScreen').style.display='none';
 }catch(error){$('loadError').style.display='block';$('loadError').textContent='Không đọc được dữ liệu đóng gói: '+error.message;$('retryBtn').classList.remove('hidden')}
}
$('levelbar').addEventListener('click',event=>{const b=event.target.closest('[data-level]');if(b)setLevel(b.dataset.level)});
$('quickLevels')?.addEventListener('click',event=>{const b=event.target.closest('[data-quick-level]');if(b)setLevel(b.dataset.quickLevel)});
document.addEventListener('click',e=>{const w=e.target.closest('[data-focus-write]');if(w){window.KanjiHandwritingUI?.open('kanji');}});
$('dimensionModes').addEventListener('click',event=>{const button=event.target.closest('[data-dimension]');if(!button)return;dimensionMode=button.dataset.dimension;$('groupSearch').value='';renderClassification()});
$('groupSearch').addEventListener('input',renderClassification);
$('showAllCategories').addEventListener('change',renderClassification);
$('groupList').addEventListener('click',event=>{const button=event.target.closest('[data-group]');if(button)applyGroup(button.dataset.group)});
$('detailScroll').addEventListener('click',event=>{const button=event.target.closest('[data-group]');if(button)applyGroup(button.dataset.group)});
$('detailScroll').addEventListener('click',event=>{const button=event.target.closest('[data-open-graph]');if(button)window.KanjiGraphUI?.open(button.dataset.openGraph)});
$('clearGroup').addEventListener('click',()=>clearDimension(dimensionMode));
$('resetFilters').addEventListener('click',resetFilters);
$('activeFilters').addEventListener('click',event=>{const button=event.target.closest('[data-clear-dimension]');if(button)clearDimension(button.dataset.clearDimension)});
$('levelScope').addEventListener('change',()=>{const chosen=[...document.querySelectorAll('[data-scope-level]:checked')].map(input=>input.dataset.scopeLevel);levelScope=chosen.length===5?[]:chosen;refresh()});
for(const id of ['strokeMin','strokeMax'])$(id).addEventListener('change',event=>{const raw=event.target.value;const value=raw===''?null:Math.max(1,Math.min(64,Math.trunc(Number(raw))));if(id==='strokeMin')strokeMin=value;else strokeMax=value;refresh()});
$('gradeFilter').addEventListener('change',event=>{gradeFilter=event.target.value||null;refresh()});
$('structureFilter').addEventListener('change',event=>{structureFilter=event.target.value||null;refresh()});
$('statusFilters').addEventListener('click',event=>{const b=event.target.closest('[data-filter]');if(!b)return;statusFilter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));refresh()});
$('charList').addEventListener('click',event=>{const b=event.target.closest('[data-char]');if(b)selectChar(b.dataset.char)});
$('searchInput').addEventListener('input',event=>{searchQuery=event.target.value;const exact=exactKanjiMatch(),direct=exact?[exact]:hanVietKanjiMatches();if(direct.length&&(!window.KanjiWorkspace||KanjiWorkspace.mode==='library'))selected=direct[0];refresh()});
$('searchInput').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing&&!currentList().length){const first=$('quickWordResults')?.querySelector('[data-open-lexical]');if(first){event.preventDefault();first.click()}}});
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
$('fullBtn').addEventListener('click',async()=>{try{if(!document.fullscreenElement){if(!document.documentElement.requestFullscreen){toast('Toàn màn hình chưa được hỗ trợ. Dùng nút Mở rộng hoặc F11.');return}await document.documentElement.requestFullscreen()}else await document.exitFullscreen?.()}catch{toast('Trình duyệt chưa cho phép toàn màn hình. Dùng nút Mở rộng hoặc F11.')}});
$('retryBtn').addEventListener('click',loadData);

document.addEventListener('keydown',event=>{
 if(event.isComposing||event.keyCode===229||event.defaultPrevented)return;
 if($('flashModal').classList.contains('open')){
  if(event.key==='Escape'){event.preventDefault();closeFlash()}
  if(event.key==='Tab'){const buttons=[...$('flashModal').querySelectorAll('button')].filter(b=>b.getClientRects().length);const first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}
  return;
 }
 if(window.KanjiWorkspace)return;
 if(window.KanjiGraphUI?.active||window.KanjiExplorerUI?.active||window.KanjiHandwritingUI?.active||window.KanjiLearningUI?.active)return;
 if(['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName)||event.ctrlKey||event.altKey||event.metaKey)return;
 if(event.key==='/'){event.preventDefault();$('searchInput').focus()}
 else if(event.key==='ArrowLeft'){event.preventDefault();move(-1)}
 else if(event.key==='ArrowRight'){event.preventDefault();move(1)}
 else if(event.code==='Space'&&selected){event.preventDefault();setStatus(selected.character,statusOf(selected.character)==='mastered'?'new':'mastered')}
});
loadProgress();loadData();
