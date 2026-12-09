'use strict';
window.KanjiLearningUI=(()=>{
 const graph=KanjiLearning.graph,engine=KanjiLearningEngine.create(dataset,graph),dialog=$('comparisonDialog');
 let ids=[],current=null,groupId=null,tab='compare',request=0,returnFocus=null,returnSource=null;const cache=new Map();
 const display=value=>engine.node(value),name=n=>n?.character||'Nhóm nét',meaning=n=>n?.shortMeaningVi||'Chưa có nghĩa Việt biên soạn';
 function setMessage(text){$('comparisonMessage').textContent=text}
 function open(values=[selected?.id],options={}){
  const list=(Array.isArray(values)?values:[values]).map(v=>graph.occurrences.has(v)?v:graph.findNode(v)?.id).filter(Boolean);if(!list.length){toast('Chưa có dữ liệu cho chữ cần so sánh.');return}
  ids=[...new Set(list)].slice(0,4);current=ids[0];tab=options.tab||'compare';groupId=options.groupId||null;returnFocus=document.activeElement;returnSource=options.returnTo||null;
  if(ids.length===1&&tab==='compare'&&!graph.occurrences.has(current)){const group=engine.curated(current)[0];if(group){groupId=group.id;ids=[...new Set([current,...group.nodeIds])].slice(0,4)}}
  window.KanjiWorkspace?.go('compare',{fromEngine:true});dialog.hidden=false;$('comparisonReturnSource').classList.toggle('hidden',!returnSource);$('comparisonSearch').value='';$('comparisonSearchResults').replaceChildren();render();
 }
 function close({navigate=true}={}){request++;dialog.hidden=true;if(navigate)window.KanjiWorkspace?.back();renderDetail();if(returnFocus?.isConnected&&returnFocus.getClientRects().length)returnFocus.focus()}
 function resume(){if(!ids.length){open();return}dialog.hidden=false;render()}
 function add(value){const node=graph.findNode(value);if(!node){setMessage('Chưa có node cho ký tự này; không thay bằng chữ khác.');return}if(ids.includes(node.id)){current=node.id;render();return}if(ids.length>=4){setMessage('Tối đa bốn chữ; hãy bỏ một chữ trước khi thêm.');return}ids.push(node.id);current=node.id;groupId=null;render()}
 function showGroup(id){const group=engine.groups.get(id);if(!group)return;ids=group.nodeIds.slice();current=ids[0];groupId=id;tab='compare';$('comparisonColor').value='focus';render()}
 function glyphHtml(id,highlight){
  const c=graph.resolve(id);if(!c?.glyph)return '<p class="missing">Chưa có glyph nguồn.</p>';
  const scope=c.occurrence&&c.occurrence.id!==c.glyph.rootOccurrenceId?new Set(c.occurrence.strokeIds):null;
  return `<svg class="comparison-glyph" viewBox="${esc(c.glyph.viewBox)}" role="img" aria-label="Glyph nguồn của ${esc(name(c.node))}">${c.glyph.strokes.filter(s=>!scope||scope.has(s.id)).map(s=>`<path data-compare-stroke="${esc(s.id)}" class="${highlight?.has(s.id)?'comparison-highlight':highlight?.size?'comparison-dim':''}" d="${esc(s.d)}"${s.transforms?` transform="${esc(s.transforms.join(' '))}"`:''}/>`).join('')}</svg>`;
 }
 const variantData = (() => { try { return JSON.parse($('mnemonicVariantsDataset')?.textContent || '{"records":{}}').records || {}; } catch { return {}; } })();
 const mnemonicCatalog=KanjiMnemonicEngine.create({legacy:{records:variantData},published:JSON.parse($('mnemonicCatalogDataset').textContent),bundle:dataset,graph});
 function variantState(id) {
  const entry = variantData[id];
  if (!entry?.variants?.length) return null;
  const n = display(id);
  const personal = n?.jlptLevel ? record(n.character) : {};
  const variants=mnemonicCatalog.choices(id,personal),choice=mnemonicCatalog.project(id,personal);
  const idx=variants.findIndex(v=>v.id===choice.current.id);
  let warningVi=choice.warningVi||'';
  const prevHv=n?.hanVietSelection?.previousPrimary;
  if(choice.current.kind==='hanviet-vocab'&&n?.hanViet&&n?.hanVietSelection&&n.character!=='画'){
   const headWord=(choice.current.textVi||'').trim().split(/[\s,;:.()（）：]+/)[0]||'';
   if(headWord&&headWord.toLowerCase()!==n.hanViet.toLowerCase()){
    const knownOld=[prevHv,...(n.hanVietAlternatives||[])].filter(Boolean);
    const oldHv=knownOld.find(v=>v.toLowerCase()===headWord.toLowerCase());
    if(oldHv){
     const isValidAlt=(n.hanVietAlternatives||[]).some(a=>a.toLowerCase()===oldHv.toLowerCase());
     const note=isValidAlt
      ?`Lưu ý: Bản mẹo cũ này dùng âm phụ / âm trước đây (${oldHv}); âm Hán Việt khuyến nghị hiện tại theo ngữ cảnh tiếng Nhật là ${n.hanViet}.`
      :`Lưu ý: Bản mẹo cũ này dùng nhãn nguồn cũ (${oldHv}); âm Hán Việt khuyến nghị hiện tại là ${n.hanViet}${n.hanVietAlternatives?.length?` (âm phụ: ${n.hanVietAlternatives.join(', ')})`:''}.`;
     warningVi=warningVi?`${warningVi} ${note}`:note;
    }
   }
  }
  return { entry:{...entry,variants}, idx, current:choice.current, total:variants.length, warningVi };
 }
 function selectMnemonicVariant(id, nextIdx) {
  const entry = variantData[id];
  const n = display(id);
  if (!entry?.variants?.length || !n?.jlptLevel) return;
  progress[n.character] = mnemonicCatalog.choose(id,nextIdx,record(n.character));
  saveProgress();
  renderDetail();
  render();
 }
 function compactMnemonicHtml(id) {
  const vs = variantState(id);
  const n = display(id);
  const personal = n?.jlptLevel ? (record(n.character).personalMnemonicVi || '').trim() : '';
  if (personal) return `<div class="mnemonic-compact"><div class="section-head"><h3>Mẹo nhớ (cá nhân)</h3><button class="btn" data-open-mnemonic-tab>Sửa mẹo</button></div><blockquote>${esc(personal)}</blockquote></div>`;
  if (vs) return `<div class="mnemonic-compact"><div class="section-head"><h3>Mẹo nhớ · ${esc(vs.current.labelVi)}</h3><button class="btn" data-mnemonic-cycle="${esc(id)}" data-mnemonic-next="${(vs.idx + 1) % vs.total}">Đổi mẹo (${vs.idx + 1}/${vs.total})</button></div><blockquote>${esc(vs.current.textVi)}</blockquote>${vs.warningVi?`<p class="hint">${esc(vs.warningVi)}</p>`:''}</div>`;
  const m = engine.mnemonic(id);
  return m ? `<div class="mnemonic-compact"><div class="section-head"><h3>Mẹo nhớ</h3></div><blockquote>${esc(m.textVi)}</blockquote></div>` : '';
 }
 function projectMnemonicHtml(id){
  const vs = variantState(id);
  if (vs) {
   const pills = vs.entry.variants.map((v, i) => `<button class="btn${i === vs.idx ? ' active' : ''}" data-mnemonic-pick="${esc(id)}" data-mnemonic-index="${i}" aria-pressed="${i === vs.idx}">${esc(v.labelVi)}${v.previouslyPublished?' · Bản đã chọn trước đây':''}</button>`).join('');
   const citations=mnemonicCatalog.provenance(vs.current.id);
   const notice=`<details class="mnemonic-source-notice"><summary>Nguồn, giới hạn &amp; chi tiết kỹ thuật</summary><p>Liên tưởng gợi nhớ học tập (không phải từ nguyên lịch sử hay vai trò nghĩa/âm chính thức).</p>${vs.current.sourceChangeVi?`<p>${esc(vs.current.sourceChangeVi)}</p>`:''}${citations.map(s=>`<p>${esc(s.attribution)} · ${esc(s.license)}<br>${/^https?:\/\//.test(s.url)?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Nguồn gốc</a>`:esc(s.url)} · ${esc(s.locator)}</p>`).join('')}${vs.current.limitationsVi?`<p>${esc(vs.current.limitationsVi)}</p>`:''}</details>`;
   return `<div class="mnemonic-variant-bar">${pills}<button class="btn" data-mnemonic-cycle="${esc(id)}" data-mnemonic-next="${(vs.idx + 1) % vs.total}">Đổi mẹo (${vs.idx + 1}/${vs.total})</button></div><blockquote>${esc(vs.current.textVi)}</blockquote>${vs.warningVi?`<p class="hint">${esc(vs.warningVi)}</p>`:''}<div class="mnemonic-studio" data-mnemonic-studio="${esc(id)}"></div>${notice}`;
  }
  const m=engine.mnemonic(id);
  return m?`<blockquote>${esc(m.textVi)}</blockquote><div class="mnemonic-studio" data-mnemonic-studio="${esc(id)}"></div><details class="mnemonic-source-notice"><summary>Nguồn &amp; giới hạn</summary><p>Liên tưởng gợi nhớ học tập (không phải từ nguyên lịch sử).</p></details>`:'<p class="hint">Chưa có mẹo gợi ý; bạn có thể tự viết mẹo cá nhân bên dưới.</p>';
 }
 function personalHtml(id){const n=display(id);if(!n?.jlptLevel)return '<p class="hint">Thành phần ngoài canonical chưa có ô tiến độ/mẹo cá nhân riêng.</p>';const r=record(n.character);return `<label>Mẹo cá nhân — tách riêng bản dự án<textarea class="note-box mnemonic-personal-main" data-personal-mnemonic="${esc(n.character)}" maxlength="4000" aria-label="Mẹo nhớ cá nhân">${esc(r.personalMnemonicVi||'')}</textarea></label><div class="learning-chips"><button class="btn" data-mnemonic-clear="${esc(n.character)}">Xóa mẹo cá nhân</button><button class="btn" data-mnemonic-restore="${esc(n.character)}"${r.mnemonicHistoryVi?.length?'':' disabled'}>Khôi phục bản trước</button></div>`}
 function componentLessonsHtml(id){
  const d=mnemonicCatalog.resolver.dossier(id),order=new Map(d.learningOrder.map((oid,i)=>[oid,i]));
  const rows=d.components.slice().sort((a,b)=>order.get(a.occurrenceId)-order.get(b.occurrenceId));
  return `<details class="mnemonic-component-lessons"><summary>Danh sách thành phần theo nguồn</summary><p class="hint">Giữ ngữ cảnh nét của chữ này. Nhóm hình thể không tự chứng minh vai trò nghĩa, âm hay từ nguyên; chưa suy ra bạn đã biết thành phần.</p>${rows.length?'<ul>'+rows.map(o=>`<li><button class="btn" data-open-graph="${esc(o.occurrenceId)}" data-mnemonic-component="${esc(o.occurrenceId)}"><span lang="ja">${esc(o.character||'Nhóm nét')}</span> · ${o.partial?'Một phần':o.variant?'Biến thể':'Đầy đủ'} · ${o.direct?'trực tiếp':'lồng nhau'}</button><p>${esc(o.meaningVi.join('; ')||'Chưa có nghĩa Việt cho nhóm nét này.')}${o.hanViet?' · Hán Việt: '+esc(o.hanViet):''}</p><p class="hint">On: ${esc(o.onyomi.join('・')||'Chưa có cách đọc nguồn')} · Kun: ${esc(o.kunyomi.join('・')||'Chưa có cách đọc nguồn')}</p><small>${esc(o.evidenceLocator)}</small></li>`).join('')+'</ul>':`<p class="hint">${esc(d.gapsVi.join(' '))}</p>`}</details>`;
 }
 function mnemonicDetailHtml(id){return `<div class="learning-mnemonic">${projectMnemonicHtml(id)}${componentLessonsHtml(id)}<details class="personal-mnemonic-editor"><summary>Viết hoặc sửa mẹo cá nhân</summary>${personalHtml(id)}</details></div>`}
 function bridgeHtml(id){
  const rows=engine.bridges(id);return `<p class="learning-bridge-warning">Âm Hán Việt không phải cách đọc tiếng Nhật. Kana và nghĩa dưới đây tra theo nguyên từ trong JMdict; liên tưởng Việt chỉ là hỗ trợ nhớ.</p>${rows.length?'<div class="bridge-grid">'+rows.map(b=>`<article class="bridge-card"><h3 lang="ja">${esc(b.text)} <small>${esc(b.reading)}</small></h3>${b.lexicalRef?`<button class="btn" data-open-lexical="${esc(b.lexicalRef.combinationId)}">Tra từ và ví dụ</button>`:''}<p><b>Nghĩa Nhật thường dùng:</b> ${esc(b.meaningVi)}</p><p>Hán Việt từng chữ: ${esc(b.hanVietLiteral)}. Liên tưởng Việt: ${esc(b.familiarVi.join('; '))}.</p><p><b>${{'bridge':'Liên hệ học tập','false-friend':'Bẫy liên tưởng đã biên soạn','literal-reading-trap':'Bẫy ghép âm từng chữ','semantic-range':'Khác phạm vi nghĩa','context-trap':'Cần xem ngữ cảnh','usage-difference':'Khác cách dùng'}[b.kind]}:</b> ${esc(b.noteVi)}</p></article>`).join('')+'</div>':'<p>Chưa có mục Bridge đã biên soạn cho chữ này. Không tự ghép cách đọc hoặc nghĩa từ âm Hán Việt.</p>'}`;
 }
 function render(){
  if(dialog.hidden)return;request++;document.querySelectorAll('[data-learning-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.learningTab===tab)));$('comparisonView').hidden=tab!=='compare';$('mnemonicView').hidden=tab!=='mnemonic';$('bridgeView').hidden=tab!=='bridge';$('comparisonColorLabel').hidden=tab!=='compare';
  $('comparisonCurrent').innerHTML=ids.map(id=>{const dNode=display(id),hv=(dNode?.jlptLevel&&!dNode.hanViet&&typeof hanVietLabel==='function')?hanVietLabel(dNode,{compact:true}):dNode.hanViet||'Thiếu âm Hán Việt';return `<option value="${esc(id)}"${id===current?' selected':''}>${esc(name(dNode))} · ${esc(hv)}</option>`}).join('');
  const shared=engine.shared(ids),mode=$('comparisonColor').value;
  $('comparisonBoard').style.setProperty('--compare-count',Math.max(2,ids.length));
  $('comparisonBoard').innerHTML=ids.map(id=>{
   const n=display(id),c=graph.resolve(id),focus=engine.focus(id,groupId),common=shared.get(id)||[];let highlighted=null;
   if(mode==='shared')highlighted=new Set(common.flatMap(o=>o.strokeIds));if(mode==='focus')highlighted=new Set(focus?.strokeIds||[]);
   const hv=(n?.jlptLevel&&!n.hanViet&&typeof hanVietLabel==='function')?hanVietLabel(n):n.hanViet||'Thiếu âm Hán Việt';
   const gStrokes=c?.glyph?.strokes?.length||null,strokeLabel=n.jlptLevel?(gStrokes&&gStrokes!==n.strokeCount?`${n.strokeCount} nét theo từ điển · ${gStrokes} nét KanjiVG`:`${n.strokeCount} nét từ điển`):`${c?.occurrence?.strokeIds.length??'Chưa rõ'} nét nguồn`;
   return `<article class="comparison-column" data-comparison-node="${esc(id)}"><button class="btn comparison-remove" data-compare-remove="${esc(id)}" aria-label="Bỏ ${esc(name(n))}"${ids.length===1?' disabled':''}>×</button><h3 lang="ja">${esc(name(n))}</h3>${glyphHtml(id,highlighted)}<strong>${esc(hv)}</strong><p>${esc(meaning(n))}</p><p>${n.jlptLevel||'Thành phần'} · ${esc(strokeLabel)}${n.jlptLevel?' · '+STATUS_LABELS[statusOf(n.character)]:''}</p><p class="hint">Ngữ cảnh nét: ${esc(c?.glyph?.character||'chưa có')}${c?.occurrence?.id!==c?.glyph?.rootOccurrenceId?' · thành phần trong chữ này':' · chữ đứng riêng'}</p><p>On: ${n.onyomi?readHtml(n.onyomi):'Chưa nhập cách đọc của thành phần'}<br>Kun: ${n.kunyomi?readHtml(n.kunyomi):'Chưa nhập cách đọc của thành phần'}</p><p>Cấu tạo trực tiếp: ${esc(graph.componentsOf(id).map(o=>name(display(o.nodeId))).join(' + ')||'Nguồn không tách thêm / chưa có dữ liệu')}.</p><p>${mode==='focus'?(focus?esc(focus.noteVi):'Chưa có ánh xạ nét khác biệt được biên soạn cho lựa chọn này.'):mode==='shared'?'Nhóm nét chung có nhãn nguồn: '+esc([...new Set(common.map(o=>o.element||'nhóm nét'))].join(', ')||'không có nhãn chung ở mọi chữ'):'Nét chữ.'}</p><div class="comparison-node-meta"><button class="btn" data-compare-graph="${esc(id)}">Mở đồ thị</button><button class="btn" data-learning-node="${esc(id)}" data-learning-view="mnemonic">Mẹo nhớ</button><button class="btn" data-learning-node="${esc(id)}" data-learning-view="bridge">Hán Việt</button></div></article>`;
  }).join('');
  const groups=engine.curated(current);$('comparisonGroups').innerHTML=groups.map(g=>`<button class="btn" data-compare-group="${esc(g.id)}">${g.nodeIds.map(id=>esc(name(display(id)))).join(' / ')}</button>`).join('')||'<p class="hint">Chưa có nhóm biên soạn cho chữ đang xem.</p>';
  $('comparisonDifference').textContent=engine.groups.get(groupId)?.explanationVi||'Chọn nhóm biên soạn để xem evidence nét đối chiếu. Gợi ý thuật toán chỉ có khoảng cách tổng.';
  $('mnemonicView').innerHTML=mnemonicDetailHtml(current);window.KanjiMnemonicUI?.mountComparison?.(current);$('bridgeView').innerHTML=bridgeHtml(current);
  $('personalConfusionList').innerHTML=getPersonalConfusions().map(pair=>`<p>${esc(pair.expected)} → ${esc(pair.actual)} · ${pair.count||1} lượt tự ghi nhận <button class="btn" data-personal-pair="${esc(pair.expected+'|'+pair.actual)}">So sánh</button></p>`).join('')||'<p class="hint">Chưa có cặp bạn chủ động ghi nhận.</p>';
  $('comparisonSuggestions').innerHTML=cache.get(current)||'<p class="hint">Bấm tính gợi ý để tạo index dùng chung với nhận diện; không tạo mọi cặp chữ.</p>';
  setMessage(ids.length<2?'Thêm một chữ để so sánh song song từ hai đến bốn chữ.':'Đang xem '+ids.map(id=>name(display(id))).join(' / ')+'; bộ lọc và nơi mở vẫn được giữ.');
 }
 async function suggest(){const value=current,token=++request,started=performance.now();setMessage('Đang chuẩn bị gợi ý hình dạng…');try{const recognizer=await KanjiRecognitionSource.ready();if(token!==request||dialog.hidden)return;const rows=engine.suggest(recognizer,value);const hvTxt=id=>{const d=display(id);return (d?.jlptLevel&&!d.hanViet&&typeof hanVietLabel==='function')?hanVietLabel(d,{compact:true}):(d?.hanViet||'Thiếu âm Hán Việt')};const html=rows.map(r=>`<button class="btn" data-compare-add="${esc(r.id)}">${esc(r.character)} · ${esc(hvTxt(r.id))}<span class="learning-chip-info">Khoảng cách ${r.distance.toFixed(4)} · lệch ${r.strokeDifference} nét · ${r.sharedComponents.length} occurrence nhãn chung${r.sameStructure?' · cùng cấu trúc':''}${r.sameOn.length?' · có âm On trùng (quan hệ riêng)':''}</span></button>`).join('')||'<p class="hint">Chưa có mẫu glyph độc lập để sinh gợi ý; vẫn có thể tự thêm chữ.</p>';cache.set(value,html);if(cache.size>32)cache.delete(cache.keys().next().value);$('comparisonSuggestions').innerHTML=html;setMessage(`Gợi ý hình dạng ${(performance.now()-started).toFixed(1)} ms, không phải xác suất người học nhầm.`)}catch(e){setMessage('Chưa tạo được gợi ý: '+e.message)}}
 $('comparisonClose').addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});$('comparisonSuggest').addEventListener('click',suggest);
 $('learningTabs').addEventListener('click',e=>{const b=e.target.closest('[data-learning-tab]');if(b){tab=b.dataset.learningTab;render()}});$('comparisonCurrent').addEventListener('change',e=>{current=e.target.value;render()});$('comparisonColor').addEventListener('change',render);$('comparisonReturnSource').addEventListener('click',()=>{const callback=returnSource;close();callback?.()});
 $('comparisonSearch').addEventListener('input',e=>{const query=norm(e.target.value.trim());$('comparisonSearchResults').innerHTML=query?[...graph.nodes.values()].filter(n=>n.jlptLevel||n.kind==='component').filter(n=>norm(name(n)+' '+(n.hanViet||'')).includes(query)).slice(0,20).map(n=>{const hv=(n?.jlptLevel&&!n.hanViet&&typeof hanVietLabel==='function')?hanVietLabel(n,{compact:true}):(n.hanViet||'Thiếu âm Hán Việt');return `<button class="btn" data-compare-add="${esc(n.id)}">${esc(name(n))} · ${esc(hv)}</button>`}).join('')||'<span>Không có node khớp; không thay bằng chữ khác.</span>':''});
 dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.compareAdd)add(b.dataset.compareAdd);if(b.dataset.compareRemove){ids=ids.filter(id=>id!==b.dataset.compareRemove);current=ids[0];groupId=null;render()}if(b.dataset.compareGroup)showGroup(b.dataset.compareGroup);if(b.dataset.learningNode){current=b.dataset.learningNode;tab=b.dataset.learningView;render()}if(b.dataset.compareGraph){const saved=ids.slice(),options={groupId,tab};close({navigate:false});KanjiGraphUI.open(b.dataset.compareGraph);$('comparisonReturn').classList.remove('hidden');$('comparisonReturn').onclick=()=>{open(saved,options);$('comparisonReturn').classList.add('hidden')}}if(b.dataset.personalPair)open(b.dataset.personalPair.split('|'))});
 document.addEventListener('click',e=>{
  const component=e.target.closest('[data-mnemonic-component]');if(component&&dialog.contains(component)){const oid=component.dataset.mnemonicComponent;close({navigate:false});KanjiGraphUI.open(oid);return}
  const cyc=e.target.closest('[data-mnemonic-cycle]');if(cyc){selectMnemonicVariant(cyc.dataset.mnemonicCycle,Number(cyc.dataset.mnemonicNext));return}
  const pick=e.target.closest('[data-mnemonic-pick]');if(pick){selectMnemonicVariant(pick.dataset.mnemonicPick,Number(pick.dataset.mnemonicIndex));return}
  if(e.target.closest('[data-open-mnemonic-tab]')){window.KanjiWorkspace?.tab('mnemonic');return}
  const b=e.target.closest('[data-compare-node],[data-learning-open],[data-compare-current]');if(!b)return;const value=b.dataset.compareNode||b.dataset.learningOpen||KanjiGraphUI.center;open([value],{tab:b.dataset.learningView||'compare'})
 });
 renderDetail();
 return {engine,mnemonicCatalog,variantState,open,close,resume,add,suggest,render,mnemonicDetailHtml,compactMnemonicHtml,bridgeHtml,selectMnemonicVariant,get active(){return !dialog.hidden},get ids(){return ids.slice()},get current(){return current}};
})();
