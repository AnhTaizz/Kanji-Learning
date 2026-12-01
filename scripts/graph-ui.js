'use strict';
window.KanjiGraphUI=(()=>{
 const engine=window.KanjiLearning?.graph,NS='http://www.w3.org/2000/svg';
 const palette=['#2563a6','#17845c','#ad621c','#8b4bb3','#ba3e62','#247c86'];
 const positionVi={left:'Trái',right:'Phải',top:'Trên',bottom:'Dưới',middle:'Giữa',nyo:'Trái và dưới',nyoc:'Phần đối ứng',tare:'Trái và trên',tarec:'Phần đối ứng',kamae:'Bao quanh (nhãn nguồn chưa thống nhất)',kamaec:'Phần đối ứng',unspecified:'Chưa rõ vị trí'};
 const stateVi={'source-leaf':'Nguồn không tách thêm nhóm nét; không khẳng định độc thể về lịch sử.','decomposed':'Có cây nhóm nét theo KanjiVG.','context-only':'Nhóm nét hoặc biến thể trong ngữ cảnh chữ cha.','context-leaf':'Không tách thêm trong ngữ cảnh này; dạng đứng riêng có thể khác.','context-decomposed':'Đang giữ cây phân rã tại vị trí trong chữ cha.','missing-source':'Chưa có dữ liệu phân rã đứng riêng.'};
 let active=false,center=null,initial=null,librarySelection=null,history=[],historyIndex=-1,mode='decomposition',expanded=new Set(),collapsed=new Set(),view={x:0,y:0,scale:1},visible=[],currentGlyph=null;
 const metrics={renders:[],navigations:[],expansions:[]};
 const name=node=>node?.character||'Nhóm nét';
 const kind=node=>node?.jlptLevel?'Kanji':node?.number?'Bộ thủ':node?.kind==='variant'?'Biến thể ngữ cảnh':node?.kind==='fragment'?'Nhóm nét ngữ cảnh':'Thành phần';
 const hv=node=>node?.hanViet||engine?.findNode(node?.physicalNodeId)?.hanViet||'Thiếu âm Hán Việt';
 const meaning=node=>node?.shortMeaningVi||(node?.kind==='fragment'?'Nhóm nét theo nguồn':'Thiếu nghĩa Việt');
 function svg(tag,attrs={},text){const element=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))element.setAttribute(key,String(value));if(text!==undefined)element.textContent=text;return element}
 function context(){return engine?.resolve(center)}
 function isComponent(){return Boolean(active&&context()?.node&&!context().node.jlptLevel)}
 function resetView(){view={x:0,y:0,scale:1};applyView()}
 function applyView(){const group=$('graphTransform');if(group)group.setAttribute('transform',`translate(${view.x} ${view.y}) scale(${view.scale})`)}
 function navigate(value,{remember=true}={}){
  const started=performance.now(),resolved=engine?.resolve(value);if(!resolved){toast('Không tìm thấy node hoặc dữ liệu nguồn.');return}
  center=value;expanded=new Set();collapsed=new Set();view={x:0,y:0,scale:1};
  if(remember){history=history.slice(0,historyIndex+1);if(history.at(-1)!==value)history.push(value);historyIndex=history.length-1}
  selected=resolved.node.jlptLevel?resolved.node:null;renderDetail();render();metrics.navigations.push(performance.now()-started);requestAnimationFrame(()=>{if(mode==='dna')$('graphDna').querySelector('[data-dna-occurrence]')?.focus();else $('graphSvg').querySelector('.graph-node')?.focus()});
 }
 function open(value=selected?.id){
  if(!engine){toast('Chưa đọc được dữ liệu đồ thị.');return}
  window.KanjiWorkspace?.go('graph',{fromEngine:true});
  if(!active){librarySelection=selected;initial=value||null;history=[];historyIndex=-1;mode='decomposition'}
  active=true;$('graphPanel').classList.remove('hidden');$('workspace').classList.add('graph-open');$('graphToggle').setAttribute('aria-pressed','true');
  if(value)navigate(value);else{center=null;render()}
 }
 function close(){active=false;$('graphPanel').classList.add('hidden');$('workspace').classList.remove('graph-open');$('graphToggle').setAttribute('aria-pressed','false');const list=currentList();selected=list.includes(librarySelection)?librarySelection:list[0]||null;refresh();window.KanjiWorkspace?.go('library');$('graphToggle').focus()}
 function resume(){if(!center){open();return}active=true;const c=context();selected=c?.node.jlptLevel?c.node:null;renderDetail();render()}
 function moveHistory(delta){const next=historyIndex+delta;if(next<0||next>=history.length)return;historyIndex=next;navigate(history[next],{remember:false})}
 function showEvidence(occurrence){
  const c=context(),glyph=occurrence?engine.glyphs.get(occurrence.contextId):c?.glyph;
  if(c?.node.number&&!occurrence){$('graphEvidence').innerHTML=`<p>Bộ số ${c.node.number}: KANJIDIC2 và ánh xạ Unicode. Đây là phân loại từ điển, không phải phân rã hình dạng.</p><p>${esc(c.node.sources.map(s=>s.sourceId+' · '+s.locator).join('; '))}</p>`;return}
  if(!glyph){$('graphEvidence').textContent='Không có bằng chứng glyph cho node này.';return}
  const o=occurrence||c.occurrence;
  const attrs=o?.segments.map(s=>Object.entries(s.attributes).map(([k,v])=>`${k}=${v}`).join('; ')).join(' | ')||'';
  const hasPhon=o?.segments.some(s=>s.attributes.phon);
  $('graphEvidence').innerHTML=`<p>KanjiVG © Ulrich Apel và cộng tác viên · CC BY-SA 3.0 · <a target="_blank" rel="noopener" href="https://github.com/KanjiVG/kanjivg/blob/${esc(dataset.sources.kanjivg.version)}/kanji/${esc(glyph.filename)}">${esc(glyph.filename)}</a></p><p>Nhóm nguồn: ${esc(o?.sourceGroupIds.join(', ')||'—')} · đường dẫn ${esc(o?.sourcePaths.join(', ')||'—')}</p><p>Nét: ${esc(o?.strokeIds.join(', ')||'—')}</p><p>Thuộc tính nguyên gốc: ${esc(attrs||'Không có nhãn bổ sung')}</p>${hasPhon?'<p>Nhãn phon được giữ làm metadata nguồn; chưa đủ căn cứ để tạo cạnh biểu âm.</p>':''}${glyph.issues.length?`<p>Lưu ý nguồn: ${glyph.issues.length} trường hợp nhóm/part/vị trí cần chú ý; xem báo cáo dữ liệu.</p>`:''}`;
 }
 function highlight(id){const o=engine?.occurrences.get(id);const ids=o&&o.contextId===currentGlyph?.id?new Set(o.strokeIds):null;$('graphVector').querySelectorAll('.glyph-stroke').forEach(path=>{path.classList.toggle('dimmed',Boolean(ids&&!ids.has(path.dataset.stroke)));path.classList.toggle('highlighted',Boolean(ids?.has(path.dataset.stroke)))});if(o)showEvidence(o)}
 function highlightOccurrences(values){const matches=values.map(id=>engine.occurrences.get(id)).filter(o=>o?.contextId===currentGlyph?.id);if(!matches.length)return;const ids=new Set(matches.flatMap(o=>o.strokeIds));$('graphVector').querySelectorAll('.glyph-stroke').forEach(path=>{path.classList.toggle('dimmed',!ids.has(path.dataset.stroke));path.classList.toggle('highlighted',ids.has(path.dataset.stroke))});showEvidence(matches[0]);const p=document.createElement('p');p.textContent='Các occurrence khớp: '+matches.map(o=>o.evidenceLocator).join('; ');$('graphEvidence').appendChild(p)}
 function drawVector(c){
  $('graphVector').replaceChildren();$('graphLegend').replaceChildren();currentGlyph=c?.glyph||null;
  if(!currentGlyph){$('graphVectorNote').textContent='Không có nét vector đứng riêng trong snapshot.';return}
  const drawing=svg('svg',{viewBox:currentGlyph.viewBox,role:'img','aria-label':`Nét nguồn của ${currentGlyph.character}`});
  const root=engine.occurrences.get(currentGlyph.rootOccurrenceId),parts=root.children.map(id=>engine.occurrences.get(id)),colors=new Map();
  parts.forEach((o,i)=>o.strokeIds.forEach(id=>{if(!colors.has(id))colors.set(id,palette[i%palette.length])}));
  for(const stroke of currentGlyph.strokes){const path=svg('path',{d:stroke.d,class:'glyph-stroke','data-stroke':stroke.id,'data-order':stroke.order});if(colors.has(stroke.id))path.style.stroke=colors.get(stroke.id);if(stroke.transforms)path.setAttribute('transform',stroke.transforms.join(' '));drawing.appendChild(path)}
  $('graphVector').appendChild(drawing);
  parts.forEach((o,i)=>{const button=document.createElement('button');button.className='legend-button';button.dataset.highlight=o.id;button.innerHTML=`<span class="legend-swatch" style="background:${palette[i%palette.length]}">${i+1}</span><span>${esc(o.element||'Nhóm nét')} · ${esc(positionVi[o.position]||'Chưa rõ vị trí')}${o.partial?' · một phần':''}${o.split?' · nét tách rời':''}</span>`;button.addEventListener('pointerenter',()=>highlight(o.id));button.addEventListener('focus',()=>highlight(o.id));button.addEventListener('click',()=>highlight(o.id));$('graphLegend').appendChild(button)});
  const dictionaryRecord=allKanji.find(row=>row.character===currentGlyph.character);
  $('graphVectorNote').textContent=`Nét thật theo thứ tự nguồn. Số và nhãn đi cùng màu.${dictionaryRecord&&dictionaryRecord.strokeCount!==currentGlyph.strokes.length?` KanjiVG có ${currentGlyph.strokes.length} nét, từ điển có ${dictionaryRecord.strokeCount}; hai nguồn được giữ riêng.`:''}${currentGlyph.issues.some(i=>i.type==='overlapping-sibling-strokes')?' Có nhóm dùng chung nét; tô màu chỉ chọn lớp đầu, chọn node để xem chính xác.':''}`;
  if(c.occurrence?.id!==root.id)highlight(c.occurrence.id);
 }
 function renderComponentDetail(){
  const c=context();if(!c)return;
  const n=c.node,o=c.occurrence;
  $('detailActions').classList.add('hidden');
  $('detailScroll').innerHTML=`<div class="graph-component-head"><span class="badge">${esc(kind(n))} · ngoài bản ghi Kanji học tập</span><h2 lang="ja">${esc(name(n))}</h2><div class="hanviet">${esc(hv(n))}</div><p>${esc(meaning(n))}</p><p>${esc(stateVi[engine.state(center)])}</p>${o?.partial?'<p>Một phần ký tự theo nhãn partial; không trình bày như chữ hoàn chỉnh.</p>':''}${o?.incompleteParts?'<p>Nguồn chỉ có một phần dãy part; chưa xác nhận thành phần trọn vẹn.</p>':''}<p>Ngữ cảnh: ${esc(c.glyph?.character||'Chưa có glyph đứng riêng')}. Thành phần ở chữ cha có thể khác dạng đứng độc lập.</p><p>${o?.children.length||0} nhánh con theo nguồn. Có thể chuyển sang Truy ngược để tiếp tục khám phá.</p></div><section class="section"><h3>Bằng chứng</h3><p class="hint">${esc(o?.evidenceLocator||'Không có locator glyph đứng riêng')} · KanjiVG</p></section>`;
 }
 function renderHistory(){
  $('graphBack').disabled=historyIndex<=0;$('graphForward').disabled=historyIndex>=history.length-1;$('graphHome').disabled=!initial;
  $('graphBreadcrumb').replaceChildren();history.slice(Math.max(0,historyIndex-6),historyIndex+1).forEach((value,index)=>{const button=document.createElement('button');button.textContent=name(engine.findNode(value));const target=Math.max(0,historyIndex-6)+index;button.setAttribute('aria-label','Quay lại '+button.textContent);button.addEventListener('click',()=>{historyIndex=target;navigate(history[target],{remember:false})});$('graphBreadcrumb').appendChild(button)});
 }
 function toggleBranch(id){const started=performance.now(),entry=visible.find(e=>e.id===id);const depth=mode==='dna'?8:Number($('graphDepth').value);const isOpen=!collapsed.has(id)&&((entry?.depth??0)<depth||expanded.has(id));if(isOpen){collapsed.add(id);expanded.delete(id)}else{collapsed.delete(id);expanded.add(id)}render();metrics.expansions.push(performance.now()-started);requestAnimationFrame(()=>[...document.querySelectorAll('[data-expand],[data-dna-toggle]')].find(el=>el.dataset.expand===id||el.dataset.dnaToggle===id)?.focus())}
 function nodeEvents(element,value,occurrence){element.addEventListener('click',()=>navigate(value));element.addEventListener('keydown',event=>{if(event.key==='Enter'||event.code==='Space'){event.preventDefault();event.stopPropagation();navigate(value)}});if(occurrence){element.addEventListener('pointerenter',()=>highlight(occurrence.id));element.addEventListener('focus',()=>highlight(occurrence.id))}}
 function drawGraph(items,edges,{relation='HAS_COMPONENT'}={}){
  const levels=new Map();for(const item of items){if(!levels.has(item.depth))levels.set(item.depth,[]);levels.get(item.depth).push(item)}
  const width=Math.max(500,...[...levels.values()].map(a=>Math.min(5,a.length)*142)),positions=new Map();let nextY=55;
  for(const [depth,row] of levels){for(let start=0;start<row.length;start+=5){const chunk=row.slice(start,start+5);chunk.forEach((item,i)=>positions.set(item.id,{x:(i+1)*width/(chunk.length+1),y:nextY}));nextY+=120}}
  const height=Math.max(300,nextY-20);
  const canvas=$('graphSvg');canvas.setAttribute('viewBox',`0 0 ${width} ${height}`);const container=svg('g',{id:'graphTransform'});
  for(const edge of edges){const a=positions.get(edge.source),b=positions.get(edge.target);if(!a||!b)continue;const direction=b.y>=a.y?1:-1;const path=svg('path',{d:`M${a.x},${a.y+42*direction} C${a.x},${a.y+75*direction} ${b.x},${b.y-75*direction} ${b.x},${b.y-42*direction}`,class:'graph-edge','data-relation':edge.type||relation,'data-source':edge.source,'data-target':edge.target});path.appendChild(svg('title',{},edge.type==='HAS_RADICAL'?'Có bộ thủ từ điển':edge.type==='RADICAL_VARIANT'?'Dạng cùng số bộ có nguồn':edge.type==='SHARED_COMPONENT'?'Chung nhãn hình dạng (tính động)':'Có thành phần hình dạng'));container.appendChild(path);}
  for(const item of items){
   const n=engine.findNode(item.nodeId),p=positions.get(item.id),g=svg('g',{class:'graph-node'+(item.depth===0?' center':''),transform:`translate(${p.x} ${p.y})`,role:'button',tabindex:0,'data-value':item.value||item.id,'data-node':item.nodeId,'aria-label':`${name(n)} — ${hv(n)} — ${meaning(n)} — ${kind(n)}`});
   g.appendChild(svg('rect',{x:-61,y:-43,width:122,height:89,rx:9}));g.appendChild(svg('text',{y:-12,class:'node-char'},[...(n?.character||'')].length===1?n.character:'◇'));g.appendChild(svg('text',{y:6,class:'node-hv'},hv(n).slice(0,22)));g.appendChild(svg('text',{y:21,class:'node-meaning'},meaning(n).slice(0,24)));g.appendChild(svg('text',{y:34,class:'node-meta'},item.occurrence?.partial?'Một phần ký tự':item.occurrence?.incompleteParts?'Nhãn part chưa đủ':item.occurrence?.variant?'Biến thể · ngữ cảnh':n?.jlptLevel?`${n.jlptLevel} · ${STATUS_LABELS[statusOf(n.character)]}`:kind(n)));
   const title=svg('title',{},`${name(n)} · ${item.occurrence?.partial?'Một phần · ':''}${item.occurrence?.variant?'Biến thể · ':''}${positionVi[item.occurrence?.position]||'Vị trí chưa rõ'} · KanjiVG`);g.appendChild(title);nodeEvents(g,item.value||item.id,item.occurrence);container.appendChild(g);
   if(item.occurrence?.children.length&&(mode==='decomposition')){const depthLimit=Number($('graphDepth').value),opened=!collapsed.has(item.id)&&(item.depth<depthLimit||expanded.has(item.id));const expand=svg('g',{class:'graph-expand',transform:`translate(${p.x+61} ${p.y-35})`,role:'button',tabindex:0,'data-expand':item.id,'aria-label':`${opened?'Thu':'Mở'} nhánh ${name(n)}`,'aria-expanded':opened});expand.appendChild(svg('circle',{r:10}));expand.appendChild(svg('text',{y:5},opened?'−':'+'));expand.addEventListener('click',()=>toggleBranch(item.id));expand.addEventListener('keydown',event=>{if(event.key==='Enter'||event.code==='Space'){event.preventDefault();toggleBranch(item.id)}});container.appendChild(expand)}
  }
  canvas.replaceChildren(container);applyView();
 }
 function drawDna(){
  const tree=engine.occurrenceTree(center,{maxDepth:12,maxNodes:100});$('graphDna').replaceChildren();if(!tree)return;
  function visit(o,depth){const li=document.createElement('li'),row=document.createElement('div');row.className='dna-row';const n=engine.findNode(o.nodeId),toggle=document.createElement('button');toggle.className='btn';toggle.dataset.dnaToggle=o.id;toggle.textContent=collapsed.has(o.id)?'+':'−';toggle.setAttribute('aria-label','Mở hoặc thu nhánh '+name(n));toggle.disabled=!o.children.length;toggle.addEventListener('click',()=>toggleBranch(o.id));row.appendChild(toggle);const button=document.createElement('button');button.className='btn';button.dataset.dnaOccurrence=o.id;button.textContent=`${name(n)} · ${hv(n)} · ${positionVi[o.position]||'Chưa rõ vị trí'}${o.partial?' · một phần':''}${o.split?' · nét không liên tục':''}${o.variant?' · biến thể':''}`;nodeEvents(button,o.id,o);row.appendChild(button);li.appendChild(row);visible.push({id:o.id,depth,occurrence:o,nodeId:o.nodeId});if(!collapsed.has(o.id)){const ul=document.createElement('ul');o.children.forEach(child=>ul.appendChild(visit(child,depth+1)));li.appendChild(ul)}return li}
  const ul=document.createElement('ul');ul.appendChild(visit(tree,0));$('graphDna').appendChild(ul);return tree.truncated;
 }
 function render(){
  if(!active)return;const started=performance.now(),c=context();visible=[];renderHistory();
  document.querySelectorAll('[data-graph-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.graphMode===mode)));
  $('graphDepthLabel').hidden=!['decomposition','dna'].includes(mode);$('graphRecursiveLabel').hidden=mode!=='reverse';$('graphRelatedLabel').hidden=mode!=='related';$('graphScopeLabel').hidden=!['reverse','related'].includes(mode);
  $('graphSvg').classList.toggle('hidden',mode==='dna');$('graphDna').classList.toggle('hidden',mode!=='dna');$('graphEmpty').classList.add('hidden');
  if(!c){$('graphContext').textContent='Chọn một Kanji trong thư viện để bắt đầu.';$('graphSvg').replaceChildren();$('graphDna').replaceChildren();$('graphCount').textContent='0 node';drawVector(null);return}
  const outside=Boolean(c.node.jlptLevel&&!currentList().includes(c.node));$('graphContext').classList.toggle('outside',outside);
  $('graphContext').textContent=`${outside?'Đang khám phá ngoài bộ lọc thư viện; bộ lọc vẫn được giữ. ':''}${stateVi[engine.state(center)]} ${c.glyph?'Ngữ cảnh nét: '+c.glyph.character+'.':''}`;
  const independent=engine.resolve(c.node.physicalNodeId||c.node.id);$('graphStandalone').disabled=!independent?.glyph||independent.occurrence?.id===c.occurrence?.id;
  drawVector(c);showEvidence(c.occurrence);
  let total=0,truncated=false,relation='HAS_COMPONENT';
  if(mode==='dna'){truncated=Boolean(drawDna());total=visible.length}
  else if(mode==='decomposition'){const subgraph=engine.localSubgraph(center,{maxDepth:Number($('graphDepth').value),maxNodes:28,expanded,collapsed});visible=subgraph.nodes;total=visible.length;truncated=subgraph.truncated;drawGraph(visible,subgraph.edges)}
  else{
   const levels=$('graphUseLevels').checked?levelScope:[];let rows=[];
   if(mode==='reverse'){const result=engine.lookup(c.node.id,{recursive:$('graphRecursive').checked,levels,limit:18});rows=result.rows;total=result.total;relation='HAS_COMPONENT'}
   else if($('graphRelatedKind').value==='radical'){rows=engine.sameRadical(c.node.id).filter(r=>r.id!==c.node.id&&(!levels.length||levels.includes(r.jlptLevel)));total=rows.length;rows=rows.slice(0,18);relation='HAS_RADICAL'}
   else{const result=engine.sharedComponents(center,{levels,limit:18});rows=result.rows;total=result.total;relation='SHARED_COMPONENT'}
   if(relation==='HAS_RADICAL'){
    const physical=engine.findNode(c.node.physicalNodeId)||c.node,radicalId=physical.number?physical.id:physical.radical?.id;
    visible=[{id:'center',nodeId:c.node.id,value:center,depth:0}];const edges=[];
    const groupId=physical.number?'center':'radical-group';
    if(radicalId&&!physical.number){visible.push({id:groupId,nodeId:radicalId,value:radicalId,depth:1});edges.push({source:'center',target:groupId,type:'HAS_RADICAL'})}
    for(const row of rows){visible.push({id:'peer:'+row.id,nodeId:row.id,value:row.id,depth:2});edges.push({source:'peer:'+row.id,target:groupId,type:'HAS_RADICAL'})}
    for(const edge of engine.dictionaryEdges.filter(e=>e.type==='RADICAL_VARIANT'&&e.target===radicalId)){visible.push({id:'variant:'+edge.source,nodeId:edge.source,value:edge.source,depth:1});edges.push({source:'variant:'+edge.source,target:groupId,type:'RADICAL_VARIANT'})}
    drawGraph(visible,edges,{relation});$('graphSource').textContent='KANJIDIC2 · Bộ thủ từ điển';
   }else{visible=[{id:'center',nodeId:c.node.id,value:center,depth:0},...rows.map(r=>({id:'peer:'+r.id,nodeId:r.id,value:r.id,depth:1}))];drawGraph(visible,rows.map(r=>({source:mode==='reverse'?'peer:'+r.id:'center',target:mode==='reverse'?'center':'peer:'+r.id,type:relation})),{relation});$('graphSource').textContent='KanjiVG · Nhãn hình dạng';}
   truncated=total>rows.length;
   if(!rows.length){$('graphEmpty').classList.remove('hidden');$('graphEmpty').textContent='Không có chữ phù hợp với quan hệ và cấp đang chọn.'}
  }
  if(mode==='decomposition'||mode==='dna')$('graphSource').textContent='KanjiVG · Phân rã hình dạng';
  $('graphCount').textContent=mode==='decomposition'||mode==='dna'?`${visible.length} nhóm trong ngữ cảnh${truncated?(mode==='dna'?' · đã cắt bớt theo giới hạn 100 nhóm / 12 tầng; chọn nhóm để xem riêng':' · còn nhánh chưa mở'):''}`:`${total} chữ liên quan · hiện tối đa 18 · ${relation==='HAS_RADICAL'?'cùng bộ từ điển':relation==='SHARED_COMPONENT'?'chung nhãn hình dạng':'chứa theo nhãn hình dạng'}`;
  if(isComponent())renderComponentDetail();window.KanjiWorkspace?.detail();metrics.renders.push(performance.now()-started);
 }
 $('graphToggle').addEventListener('click',()=>{if(!window.KanjiWorkspace)active?close():open()});$('graphClose').addEventListener('click',close);$('graphBack').addEventListener('click',()=>moveHistory(-1));$('graphForward').addEventListener('click',()=>moveHistory(1));$('graphHome').addEventListener('click',()=>{mode='decomposition';if(initial)navigate(initial)});
 $('graphModes').addEventListener('click',event=>{const button=event.target.closest('[data-graph-mode]');if(button){mode=button.dataset.graphMode;resetView();render()}});
 for(const id of ['graphDepth','graphRecursive','graphRelatedKind','graphUseLevels'])$(id).addEventListener('change',()=>{resetView();render()});
 $('graphStandalone').addEventListener('click',()=>{const node=context()?.node;if(node)navigate(node.physicalNodeId||node.id)});
 $('graphZoomIn').addEventListener('click',()=>{view.scale=Math.min(3,view.scale*1.2);applyView()});$('graphZoomOut').addEventListener('click',()=>{view.scale=Math.max(.35,view.scale/1.2);applyView()});$('graphZoomReset').addEventListener('click',resetView);
 let drag=null;
 $('graphSvg').addEventListener('pointerdown',event=>{if(event.target.closest('[role="button"]'))return;drag={x:event.clientX,y:event.clientY,baseX:view.x,baseY:view.y};$('graphSvg').setPointerCapture(event.pointerId)});
 $('graphSvg').addEventListener('pointermove',event=>{if(!drag)return;const rect=$('graphSvg').getBoundingClientRect(),box=$('graphSvg').viewBox.baseVal;view.x=drag.baseX+(event.clientX-drag.x)*box.width/rect.width;view.y=drag.baseY+(event.clientY-drag.y)*box.height/rect.height;applyView()});
 for(const type of ['pointerup','pointercancel'])$('graphSvg').addEventListener(type,()=>{drag=null});
 $('graphSvg').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;const targets=[...$('graphSvg').querySelectorAll('.graph-node')],current=targets.indexOf(document.activeElement);if(current>=0){event.preventDefault();targets[(current+(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1)+targets.length)%targets.length].focus()}});
 document.addEventListener('keydown',event=>{if(!window.KanjiWorkspace&&active&&!event.isComposing&&event.key==='Escape'&&!$('flashModal').classList.contains('open'))close()});
 return {get active(){return active&&(!window.KanjiWorkspace||KanjiWorkspace.mode==='graph')},get center(){return center},get mode(){return mode},open,close,resume,navigate,render,isComponent,renderComponentDetail,highlightOccurrences,metrics,getHistory:()=>({values:history.slice(),index:historyIndex})};
})();
