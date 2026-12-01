'use strict';
window.KanjiExplorerUI=(()=>{
 const graph=KanjiLearning.graph,engine=KanjiExplorer.createEngine(dataset,graph,classificationIndex,statusOf);
 let active=false,tab='components',criteria=[],pageSize=60,familyNode=null,radicalNode=null,radicalShapeNode=null,lastResult=null;
 const kindVi={canonical:'Kanji trong dữ liệu học',component:'Thành phần đầy đủ ngoài JLPT',radical:'Bộ thủ từ điển',variant:'Biến thể trong ngữ cảnh',fragment:'Fragment / một phần trong ngữ cảnh'};
 const positions={left:'Trái',right:'Phải',top:'Trên',bottom:'Dưới',middle:'Giữa',nyo:'Trái và dưới',tare:'Trái và trên'};
 const label=node=>node?.character||'Nhóm nét';
 const hv=node=>engine.metadata(node.id)?.hanViet||'Thiếu âm Hán Việt';
 const meaning=node=>node.shortMeaningVi||(typeof node.meaningVi==='string'?node.meaningVi:'Thiếu nghĩa Việt');
 function preview(node){
  const c=graph.resolve(node.id);if(!['fragment','variant'].includes(node.kind))return `<span lang="ja">${esc(label(node))}</span>`;
  if(!c?.occurrence||!c.glyph)return '◇';const ids=new Set(c.occurrence.strokeIds);
  return `<svg viewBox="${esc(c.glyph.viewBox)}" aria-label="Nhóm nét trong ${esc(c.glyph.character)}">${c.glyph.strokes.filter(s=>ids.has(s.id)).map(s=>`<path d="${esc(s.d)}"${s.transforms?` transform="${esc(s.transforms.join(' '))}"`:''}/>`).join('')}</svg>`;
 }
 function open(nextTab=tab){window.KanjiWorkspace?.go('explorer',{fromEngine:true});active=true;tab=nextTab;$('explorerPanel').classList.remove('hidden');$('explorerToggle').setAttribute('aria-pressed','true');$('explorerReturn').classList.add('hidden');render();$('componentQuery').focus()}
 function close({navigate=true}={}){active=false;$('explorerPanel').classList.add('hidden');document.querySelector('.app').classList.remove('explorer-open');$('explorerToggle').setAttribute('aria-pressed','false');if(navigate)window.KanjiWorkspace?.go('library');$('explorerToggle').focus()}
 function add(nodeId){const node=graph.findNode(nodeId);if(!node)return;const c=criteria.find(c=>c.nodeId===node.id);if(c)c.minOccurrences=Math.min(10,c.minOccurrences+1);else criteria.push({nodeId:node.id,minOccurrences:1,position:''});if(node.partial||node.kind==='fragment')$('componentPartial').checked=true;tab='components';open(tab)}
 function showFamily(nodeId){familyNode=nodeId;open('families')}
 function filters(){const f={levels:$('explorerLevel').value?[$('explorerLevel').value]:[],status:$('explorerStatus').value};if($('explorerFrequency').value)f.frequencyId=$('explorerFrequency').value;return f}
 function options(){return {filters:filters(),allowedIds:$('explorerUseFilters').checked?new Set(currentList().map(r=>r.id)):null,limit:120}}
 function showGraph(match){
  close({navigate:false});KanjiGraphUI.open(match.record.id);$('explorerReturn').classList.remove('hidden');
  const occurrences=match.evidence.flatMap(e=>e.occurrences||[]);requestAnimationFrame(()=>KanjiGraphUI.highlightOccurrences(occurrences.map(o=>o.id)));
 }
 function renderLibrary(){
  const query=$('componentQuery').value,category=tab==='radicals'?'radical':$('componentKind').value;
  let result=engine.library({query,kind:category,strokeMin:$('componentStrokeMin').value?Number($('componentStrokeMin').value):null,strokeMax:$('componentStrokeMax').value?Number($('componentStrokeMax').value):null,limit:tab==='radicals'?Infinity:pageSize});
  if(tab==='radicals'){result.rows.sort((a,b)=>$('radicalSort').value==='strokes'?(a.strokeCount??99)-(b.strokeCount??99)||a.node.number-b.node.number:a.node.number-b.node.number);result.rows=result.rows.slice(0,pageSize)}
  $('componentLibraryCount').textContent=`${result.total} mục · hiện ${result.rows.length}. Variant/fragment giữ ngữ cảnh, không phải Kanji độc lập.`;
  $('componentMore').hidden=result.total<=result.rows.length;
  $('componentLibrary').innerHTML=result.rows.map(m=>`<article class="component-card"><div class="component-preview">${preview(m.node)}</div><div><strong>${esc(hv(m.node))}</strong><p class="hint">${esc(meaning(m.node))}</p><p class="hint">${esc(kindVi[m.kind])}${m.node.number?' #'+m.node.number:''}</p><p class="hint">${m.strokeCount??'Chưa rõ'} nét · ${m.containingCount} chữ có occurrence · ${m.canDecompose?'Tách tiếp được':'Không có nhánh thêm'}</p><p class="hint">${m.sourceId==='kanjidic2'?'KANJIDIC2 / Unicode':'KanjiVG'}${m.contextId?' · '+esc(graph.glyphs.get(m.contextId)?.character||''):''}</p></div><div class="component-card-actions"><button class="btn primary" data-component-add="${esc(m.node.id)}">${tab==='radicals'?'Chọn bộ':tab==='families'?'Mở họ':'Thêm'}</button><button class="btn" data-component-family="${esc(m.node.id)}">Họ hình dạng</button><button class="btn" data-component-graph="${esc(m.node.id)}">Đồ thị</button><button class="btn" data-compare-node="${esc(m.node.id)}">So sánh</button></div></article>`).join('')||'<p class="explorer-empty">Không tìm thấy thành phần phù hợp.</p>';
 }
 function renderSelections(){
  $('componentSelections').innerHTML=criteria.map((c,i)=>`<div class="component-selection"><b lang="ja">${esc(label(graph.findNode(c.nodeId)))}</b><label>Ít nhất<input type="number" min="1" max="10" value="${c.minOccurrences}" data-component-count="${i}"></label><label>Vị trí<select data-component-position="${i}"><option value="">Mọi vị trí</option>${Object.entries(positions).map(([p,text])=>`<option value="${p}"${c.position===p?' selected':''}>${text}</option>`).join('')}</select></label><button class="btn" data-component-remove="${i}" aria-label="Bỏ ${esc(label(graph.findNode(c.nodeId)))}">×</button></div>`).join('')||'<p class="hint">Chọn hoặc vẽ một thành phần ở thư viện để bắt đầu.</p>';
 }
 function renderResults(){
  const opts=options();let result={rows:[],total:0};
  try{
   if(tab==='components')result=engine.search(criteria,{...opts,operator:$('componentOperator').value,recursive:$('componentRecursive').value==='all',includePartial:$('componentPartial').checked,independentBranches:$('componentIndependent').checked});
   if(tab==='families'&&familyNode){result=engine.family(familyNode,opts);$('familyTitle').textContent=`Họ hình dạng ${label(graph.findNode(familyNode))} · ${hv(graph.findNode(familyNode))}`;$('familyProgress').textContent=`${result.progress.mastered} đã thuộc · ${result.progress.learning} đang học · ${result.progress.new} chưa học. Không khẳng định quan hệ biểu âm/từ nguyên.`}
   if(tab==='radicals'&&radicalNode){
    const node=graph.findNode(radicalNode),shape=$('radicalRelation').value==='shape';$('radicalTitle').textContent=`Bộ #${node.number} ${node.character} · ${hv(node)}`;
    result=shape?engine.search([{nodeId:radicalShapeNode||node.id}],{...opts,limit:Infinity}):engine.radical(node.number,{filters:opts.filters});
    if(opts.allowedIds)result.rows=result.rows.filter(m=>opts.allowedIds.has(m.record.id));
    result.total=result.rows.length;result.rows=result.rows.slice(0,120);
    $('radicalVariants').innerHTML=`<button class="btn" data-radical-shape="${esc(node.id)}">Hình ${esc(node.character)}</button>`+node.variants.map(v=>`<button class="btn" data-radical-shape="${esc(v.character)}">Biến thể ${esc(v.character)} · ${esc(v.sourceId)}</button>`).join('')+`<p class="hint">Đang xem: ${shape?'hình dạng '+esc(label(graph.findNode(radicalShapeNode||node.id))):'bộ thủ từ điển'}. Nguồn: ${esc(node.sources.map(s=>s.sourceId+' '+s.locator).join('; '))}</p>`;
   }
  }catch(error){$('explorerResultCount').textContent=error.message;return}
  lastResult=result;$('explorerResultCount').textContent=`${result.total} chữ phù hợp · hiện ${result.rows.length}${$('explorerUseFilters').checked?' · có áp dụng bộ lọc thư viện':' · tra cứu trên mọi cấp khi chưa chọn JLPT riêng'}`;
  $('explorerResults').innerHTML=result.rows.map((m,index)=>{
   const r=m.record,matched=m.evidence.filter(e=>e.occurrences?.length).map(e=>`${label(graph.findNode(e.nodeId))} ×${e.occurrences.length} (${[...new Set(e.occurrences.flatMap(o=>o.positions))].map(p=>positions[p]||'Vị trí khác theo nguồn').join(', ')||'chưa rõ vị trí'})`).join(' · ');
   const remaining=m.remaining?.map(o=>`<button class="btn" data-component-family="${esc(o.nodeId)}">${esc(label(graph.findNode(o.nodeId)))}${o.remainingStrokeIds.length!==o.strokeIds.length?' (phần nét còn lại)':''}</button>`).join('');
   return `<article class="explorer-result"><div class="explorer-result-head"><button class="result-char" lang="ja" data-explorer-result="${index}" aria-label="Mở ${esc(r.character)} và nét khớp">${esc(r.character)}</button><div><strong>${esc(hv(r))}</strong><p>${esc(meaning(r))}</p><p>${r.jlptLevel} · ${r.strokeCount} nét từ điển · ${STATUS_LABELS[statusOf(r.character)]}</p></div></div><p>${esc(matched||'Cùng bộ thủ từ điển')}${m.nested?' · Có nhãn lồng nhau':''}${m.overlapping?' · Có nét dùng chung':''}</p>${tab==='families'?`<p>On: ${readHtml(r.onyomi)} · Kun: ${readHtml(r.kunyomi)}</p><p>Phần còn lại:</p><div class="component-selections">${remaining||'<span class="hint">Không có nhóm nét còn lại.</span>'}</div>`:''}<button class="btn" data-explorer-result="${index}">Mở chi tiết và đồ thị nét khớp</button><details><summary>Bằng chứng khớp</summary><div class="explorer-evidence">${m.evidence.map(e=>e.occurrences?e.occurrences.map(o=>`<p>${esc(o.sourceId)} · ${esc(o.evidenceLocator)} · ${esc(o.strokeIds.join(', '))}${o.partial?' · một phần':''}${o.incompleteParts?' · part chưa đủ':''}</p>`).join(''):`<p>${esc(e.sourceId)} · ${esc(e.locator)}</p>`).join('')}</div></details></article>`;
  }).join('')||'<p class="explorer-empty">Chưa có kết quả. Chọn thành phần hoặc nới điều kiện tìm kiếm; bộ lọc thư viện vẫn được giữ.</p>';
 }
 function render(){if(!active)return;document.querySelectorAll('[data-explorer-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.explorerTab===tab)));$('componentSearchControls').hidden=tab!=='components';$('radicalControls').hidden=tab!=='radicals';$('familyControls').hidden=tab!=='families';$('radicalSortLabel').hidden=tab!=='radicals';$('componentKindLabel').hidden=tab==='radicals';renderSelections();renderLibrary();renderResults()}
 $('explorerToggle').addEventListener('click',()=>{if(!window.KanjiWorkspace)active?close():open()});$('explorerClose').addEventListener('click',close);$('explorerReturn').addEventListener('click',()=>open(tab));
 $('explorerTabs').addEventListener('click',e=>{const b=e.target.closest('[data-explorer-tab]');if(b){tab=b.dataset.explorerTab;pageSize=60;render()}});
 $('explorerPanel').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.componentAdd){if(tab==='radicals'){radicalNode=b.dataset.componentAdd;radicalShapeNode=null;renderResults()}else if(tab==='families')showFamily(b.dataset.componentAdd);else add(b.dataset.componentAdd)}
  if(b.dataset.componentFamily)showFamily(b.dataset.componentFamily);
  if(b.dataset.componentGraph){close({navigate:false});KanjiGraphUI.open(b.dataset.componentGraph);$('explorerReturn').classList.remove('hidden')}
  if(b.dataset.componentRemove!==undefined){criteria.splice(Number(b.dataset.componentRemove),1);renderSelections();renderResults()}
  if(b.dataset.explorerResult!==undefined)showGraph(lastResult.rows[Number(b.dataset.explorerResult)]);
  if(b.dataset.radicalShape){radicalShapeNode=b.dataset.radicalShape;$('radicalRelation').value='shape';renderResults()}
 });
 $('componentSelections').addEventListener('change',e=>{if(e.target.dataset.componentCount!==undefined)criteria[Number(e.target.dataset.componentCount)].minOccurrences=Number(e.target.value);if(e.target.dataset.componentPosition!==undefined)criteria[Number(e.target.dataset.componentPosition)].position=e.target.value;renderResults()});
 for(const id of ['componentQuery','componentStrokeMin','componentStrokeMax'])$(id).addEventListener('input',()=>{pageSize=60;renderLibrary()});
 for(const id of ['componentKind','radicalSort'])$(id).addEventListener('change',()=>{pageSize=60;renderLibrary()});
 for(const id of ['componentOperator','componentRecursive','componentPartial','componentIndependent','explorerUseFilters','explorerLevel','explorerFrequency','explorerStatus','radicalRelation'])$(id).addEventListener('change',renderResults);
 $('componentMore').addEventListener('click',()=>{pageSize+=60;renderLibrary()});$('componentClear').addEventListener('click',()=>{criteria=[];renderSelections();renderResults()});$('drawComponent').addEventListener('click',()=>window.KanjiHandwritingUI?.open('component'));
 return {engine,open,close,add,showFamily,render,get active(){return active&&(!window.KanjiWorkspace||KanjiWorkspace.mode==='explorer')},get criteria(){return criteria.map(c=>({...c}))},get tab(){return tab}};
})();
