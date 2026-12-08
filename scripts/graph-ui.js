'use strict';
window.KanjiGraphUI = (() => {
  const engine = window.KanjiLearning?.graph, NS = 'http://www.w3.org/2000/svg';
  const palette = ['#2563a6', '#17845c', '#ad621c', '#8b4bb3', '#ba3e62', '#247c86'];
  const positionVi = { left: 'Trái', right: 'Phải', top: 'Trên', bottom: 'Dưới', middle: 'Giữa', nyo: 'Trái-dưới', nyoc: 'Đối ứng', tare: 'Trái-trên', tarec: 'Đối ứng', kamae: 'Bao quanh', kamaec: 'Đối ứng', unspecified: 'Chưa rõ' };
  const stateVi = {
    'source-leaf': 'Chữ đơn, không tách thêm thành phần.',
    'decomposed': 'Cấu tạo theo nét nguồn.',
    'context-only': 'Thành phần trong ngữ cảnh chữ cha.',
    'context-leaf': 'Không tách thêm trong ngữ cảnh này.',
    'context-decomposed': 'Cấu tạo trong ngữ cảnh chữ cha.',
    'missing-source': 'Chưa có dữ liệu phân rã đứng riêng.',
  };

  let active = false, center = null, initial = null, librarySelection = null;
  let history = [], historyIndex = -1, mode = 'decomposition';
  let expanded = new Set(), collapsed = new Set(), view = { x: 0, y: 0, scale: 1 };
  let visible = [], currentGlyph = null, scene = null, cameraReady = false, cameraMode = 'free';
  let vectorCollapsed = matchMedia('(max-width:650px)').matches, vectorUserChoice = false, dnaNeedsCenter = true, dnaScale = 1, dnaCameraMode = 'center-top';
  let dnaSize={width:0,height:0};
  const metrics = { renders: [], navigations: [], expansions: [] };

  const name = node => [...(node?.character||'')].length===1 ? node.character : 'Nhóm nét';
  const kind = node => node?.jlptLevel ? 'Kanji' : node?.number ? 'Bộ thủ' : node?.kind === 'variant' ? 'Biến thể' : node?.kind === 'fragment' ? 'Nhóm nét' : 'Thành phần';
  const hv = node => (node?.jlptLevel && !node.hanViet && typeof hanVietLabel === 'function') ? hanVietLabel(node) : (engine.knowledge(node)?.hanViet || 'Chưa có Hán Việt');
  const meaning = node => engine.knowledge(node)?.meaningVi || (node?.kind === 'fragment' ? 'Nhóm nét' : 'Chưa có nghĩa Việt');

  function svg(tag, attrs = {}, text) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function context() { return engine?.resolve(center); }
  function isComponent() { return Boolean(active && context()?.node && !context().node.jlptLevel); }
  function viewport() {
    const r = $('graphSvg').getBoundingClientRect();
    return { width: Math.max(1, r.width), height: Math.max(1, r.height) };
  }

  function applyZoomVisibility() {
    $('graphSvg').classList.toggle('graph-zoom-compact', view.scale < 0.72);
  }

  function applyView() {
    const group = $('graphTransform');
    if (group) group.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.scale})`);
    applyZoomVisibility();
  }

  function resetView() {
    if(mode==='dna'){dnaCameraMode='center';dnaScale=1;applyDnaScale();centerDna();return;}
    const v = viewport();
    const rx = scene?.root.x || 0, ry = scene?.root.y || 0;
    view = { x: v.width / 2 - rx, y: v.height / 2 - ry, scale: 1 };
    cameraReady = true;
    cameraMode = 'center';
    applyView();
  }

  function fitAll() {
    if(mode==='dna'){
      const panel=$('graphDna'),tree=panel.firstElementChild;if(!tree)return;
      if(!tree.matches('ul'))return;
      const style=getComputedStyle(panel);
      dnaCameraMode='fit';
      // Removing free-camera space can remove native scrollbars. Measure again
      // after layout so Fit uses the final available width and height.
      tree.style.margin='0';
      for(let pass=0;pass<3;pass++){
        const width=panel.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),height=panel.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
        dnaScale=Math.max(.12,Math.min(1.25,width/tree.offsetWidth,height/tree.offsetHeight));applyDnaScale();
      }
      panel.scrollLeft=0;panel.scrollTop=0;return;
    }
    if (!scene) return;
    const v = viewport(), b = scene.bounds;
    const pad = 28;
    const scale = Math.min(1.25, Math.max(0.12, Math.min((v.width - pad * 2) / Math.max(1, b.width), (v.height - pad * 2) / Math.max(1, b.height))));
    view = { x: v.width / 2 - (b.x + b.width / 2) * scale, y: v.height / 2 - (b.y + b.height / 2) * scale, scale };
    cameraReady = true;
    cameraMode = 'fit';
    applyView();
  }

  function canvasPoint(event) {
    const ctm = $('graphSvg').getScreenCTM();
    return ctm ? new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
  }

  function zoom(factor, point) {
    if(mode==='dna'){zoomDna(factor,point);return;}
    const v = viewport(), p = point || { x: v.width / 2, y: v.height / 2 };
    const scale = Math.min(3.5, Math.max(0.12, view.scale * factor));
    const wx = (p.x - view.x) / view.scale, wy = (p.y - view.y) / view.scale;
    view = { x: p.x - wx * scale, y: p.y - wy * scale, scale };
    cameraMode = 'free';
    applyView();
  }

  function navigate(value, { remember = true, openInspector = false, workspaceHistory = true } = {}) {
    const started = performance.now(), resolved = engine?.resolve(value);
    if (!resolved) { toast('Không tìm thấy chữ hoặc thành phần.'); return; }
    if (workspaceHistory && remember && center && center !== value && window.KanjiWorkspace?.mode === 'graph') window.KanjiWorkspace.checkpoint();
    center = value;
    dnaScale = 1;
    dnaCameraMode = 'center-top';
    dnaNeedsCenter = true;
    expanded = new Set();
    collapsed = new Set();
    view = { x: 0, y: 0, scale: 1 };
    cameraReady = false;
    cameraMode = 'free';
    if (remember) {
      history = history.slice(0, historyIndex + 1);
      if (history.at(-1) !== value) history.push(value);
      historyIndex = history.length - 1;
    }
    selected = resolved.node.jlptLevel ? resolved.node : null;
    renderDetail();
    render();
    $('detailScroll').scrollTop = 0;
    if (openInspector) window.KanjiWorkspace?.setGraphDrawer?.(true);
    metrics.navigations.push(performance.now() - started);
    requestAnimationFrame(() => {
      if (mode === 'dna') $('graphDna').querySelector('[data-dna-occurrence]')?.focus({ preventScroll: true });
      else $('graphSvg').querySelector('.graph-node')?.focus({ preventScroll: true });
    });
  }

  function open(value = selected?.id, { fromShell = false } = {}) {
    if (!engine) { toast('Chưa đọc được dữ liệu đồ thị.'); return; }
    if (!fromShell && active && value !== center && window.KanjiWorkspace?.mode === 'graph') window.KanjiWorkspace.checkpoint();
    if (!fromShell) window.KanjiWorkspace?.go('graph', { fromEngine: true });
    window.KanjiWorkspace?.setGraphDrawer?.(false);
    if (!active || fromShell) { librarySelection = selected; initial = value || null; history = []; historyIndex = -1; mode = 'decomposition'; }
    active = true;
    $('graphPanel').classList.remove('hidden');
    $('workspace').classList.add('graph-open');
    $('graphToggle').setAttribute('aria-pressed', 'true');
    if (value) navigate(value, { workspaceHistory: false });
    else { center = null; render(); }
  }

  function close() {
    active = false;
    $('graphPanel').classList.add('hidden');
    $('workspace').classList.remove('graph-open');
    $('graphToggle').setAttribute('aria-pressed', 'false');
    const list = currentList();
    selected = list.includes(librarySelection) ? librarySelection : list[0] || null;
    refresh();
    window.KanjiWorkspace?.go('library');
    $('graphToggle').focus();
  }

  function resume() {
    if (!center) { open(); return; }
    active = true;
    const c = context();
    selected = c?.node.jlptLevel ? c.node : null;
    renderDetail();
    render();
  }

  function moveHistory(delta) {
    const next = historyIndex + delta;
    if (next < 0 || next >= history.length) return;
    historyIndex = next;
    navigate(history[next], { remember: false });
  }

  function showEvidence(occurrence) {
    const c = context(), o = occurrence || c?.occurrence;
    $('graphEvidence').textContent = o?.partial ? 'Đây là một phần của chữ.' : o?.variant ? 'Biến thể trong chữ này có thể khác dạng đứng riêng.' : 'Chọn thành phần để xem nét tương ứng.';
  }

  function highlight(id) {
    const o = engine?.occurrences.get(id);
    const ids = o && o.contextId === currentGlyph?.id ? new Set(o.strokeIds) : null;
    $('graphVector').querySelectorAll('.glyph-stroke').forEach(path => {
      path.classList.toggle('dimmed', Boolean(ids && !ids.has(path.dataset.stroke)));
      path.classList.toggle('highlighted', Boolean(ids?.has(path.dataset.stroke)));
    });
    if (o) showEvidence(o);
  }

  function highlightOccurrences(values) {
    const matches = values.map(id => engine.occurrences.get(id)).filter(o => o?.contextId === currentGlyph?.id);
    if (!matches.length) return;
    const ids = new Set(matches.flatMap(o => o.strokeIds));
    $('graphVector').querySelectorAll('.glyph-stroke').forEach(path => {
      path.classList.toggle('dimmed', !ids.has(path.dataset.stroke));
      path.classList.toggle('highlighted', ids.has(path.dataset.stroke));
    });
    showEvidence(matches[0]);
  }

  function drawVector(c) {
    $('graphVector').replaceChildren();
    $('graphLegend').replaceChildren();
    currentGlyph = c?.glyph || null;
    if (!currentGlyph) { $('graphVectorNote').textContent = 'Chưa có nét đứng riêng.'; return; }
    const drawing = svg('svg', { viewBox: currentGlyph.viewBox, role: 'img', 'aria-label': `Nét của ${currentGlyph.character}` });
    const root = engine.occurrences.get(currentGlyph.rootOccurrenceId);
    const parts = root.children.map(id => engine.occurrences.get(id));
    const colors = new Map();
    parts.forEach((o, i) => o.strokeIds.forEach(id => { if (!colors.has(id)) colors.set(id, palette[i % palette.length]); }));
    for (const stroke of currentGlyph.strokes) {
      const path = svg('path', { d: stroke.d, class: 'glyph-stroke', 'data-stroke': stroke.id, 'data-order': stroke.order });
      if (colors.has(stroke.id)) path.style.stroke = colors.get(stroke.id);
      if (stroke.transforms) path.setAttribute('transform', stroke.transforms.join(' '));
      drawing.appendChild(path);
    }
    $('graphVector').appendChild(drawing);
    parts.forEach((o, i) => {
      const button = document.createElement('button');
      button.className = 'legend-button';
      button.dataset.highlight = o.id;
      button.innerHTML = `<span class="legend-swatch" style="background:${palette[i % palette.length]}">${i + 1}</span><span>${esc(o.element || 'Nét')} · ${esc(positionVi[o.position] || 'Nét')}</span>`;
      button.addEventListener('pointerenter', () => highlight(o.id));
      button.addEventListener('focus', () => highlight(o.id));
      button.addEventListener('click', () => highlight(o.id));
      $('graphLegend').appendChild(button);
    });
    $('graphVectorNote').textContent = `${currentGlyph.strokes.length} nét`;
    if (c.occurrence?.id !== root.id) highlight(c.occurrence.id);
  }

  function renderComponentDetail() {
    const c = context();
    if (!c) return;
    const n = c.node, o = c.occurrence;
    $('detailActions').classList.add('hidden');
    $('detailScroll').innerHTML = `<div class="graph-component-head"><span class="badge">${esc(kind(n))} · ngoài bản ghi Kanji học tập</span><h2 lang="ja">${esc(name(n))}</h2><div class="hanviet">${esc(hv(n))}</div><p>${esc(meaning(n))}</p><p>${esc(stateVi[engine.state(center)])}</p>${o?.partial ? '<p>Một phần ký tự; không trình bày như chữ hoàn chỉnh.</p>' : ''}${o?.incompleteParts ? '<p>Thành phần chưa đầy đủ trong chữ này.</p>' : ''}<p>Trong chữ: ${esc(c.glyph?.character || 'Chưa có dạng đứng riêng')} · ${o?.children.length || 0} nhánh con.</p></div>`;
  }

  function renderHistory() {
    $('graphBack').disabled = historyIndex <= 0;
    $('graphForward').disabled = historyIndex >= history.length - 1;
    $('graphHome').disabled = !initial;
    $('graphBreadcrumb').replaceChildren();
    history.slice(Math.max(0, historyIndex - 6), historyIndex + 1).forEach((value, index) => {
      const button = document.createElement('button');
      button.textContent = name(engine.findNode(value));
      const target = Math.max(0, historyIndex - 6) + index;
      button.setAttribute('aria-label', 'Quay lại ' + button.textContent);
      button.addEventListener('click', () => { historyIndex = target; navigate(history[target], { remember: false }); });
      $('graphBreadcrumb').appendChild(button);
    });
  }

  function toggleBranch(id) {
    const started = performance.now(), entry = visible.find(e => e.id === id);
    const depth = Number($('graphDepth').value);
    const isOpen = !collapsed.has(id) && ((entry?.depth ?? 0) < depth || expanded.has(id));
    if (isOpen) { collapsed.add(id); expanded.delete(id); }
    else { collapsed.delete(id); expanded.add(id); }
    render();
    metrics.expansions.push(performance.now() - started);
    requestAnimationFrame(() => [...document.querySelectorAll('[data-expand],[data-dna-toggle]')].find(el => el.dataset.expand === id || el.dataset.dnaToggle === id)?.focus({ preventScroll: true }));
  }

  function nodeEvents(element, value, occurrence) {
    element.addEventListener('click', () => navigate(value, { openInspector: true }));
    element.addEventListener('keydown', event => { if (event.key === 'Enter' || event.code === 'Space') { event.preventDefault(); event.stopPropagation(); navigate(value, { openInspector: true }); } });
    if (occurrence) {
      element.addEventListener('pointerenter', () => highlight(occurrence.id));
      element.addEventListener('focus', () => highlight(occurrence.id));
    }
  }

  function layoutTree(items, edges) {
    const positions = new Map();
    const childrenOf = new Map();
    const hasParent = new Set();
    for (const e of edges) {
      if (!childrenOf.has(e.source)) childrenOf.set(e.source, []);
      childrenOf.get(e.source).push(e.target);
      hasParent.add(e.target);
    }
    const itemById = new Map(items.map(it => [it.id, it]));
    const rootId = items[0]?.id;
    const widths = new Map();
    const visited = new Set();
    function measure(id) {
      if (visited.has(id)) return 1;
      visited.add(id);
      const kids = (childrenOf.get(id) || []).filter(k => itemById.has(k));
      if (!kids.length) { widths.set(id, 1); return 1; }
      const total = kids.reduce((s, k) => s + measure(k), 0);
      widths.set(id, Math.max(1, total));
      return widths.get(id);
    }
    if (rootId) measure(rootId);
    const stepX = 224, stepY = 176;
    const placed = new Set();
    function place(id, leftUnits, depth) {
      if (placed.has(id)) return;
      placed.add(id);
      const span = widths.get(id) || 1;
      positions.set(id, { x: (leftUnits + span / 2) * stepX, y: 96 + depth * stepY });
      let cursor = leftUnits;
      for (const k of (childrenOf.get(id) || []).filter(k => itemById.has(k))) {
        place(k, cursor, depth + 1);
        cursor += widths.get(k) || 1;
      }
    }
    if (rootId) place(rootId, 0, 0);
    // Any unattached items placed neatly below
    let extra = 0;
    for (const it of items) {
      if (!positions.has(it.id)) {
        positions.set(it.id, { x: (extra % 5) * stepX, y: 96 + (it.depth + 1) * stepY + Math.floor(extra / 5) * stepY });
        extra++;
      }
    }
    return positions;
  }

  function layoutPeerGrid(items) {
    // Center node at top, peers in a clean multi-column grid below (no fake multi-tier hierarchy!)
    const positions = new Map();
    const centerItem = items[0];
    const peers = items.slice(1);
    const cols = Math.min(6, Math.max(1, Math.min(peers.length, Math.ceil(Math.sqrt(peers.length * 1.4)))));
    const stepX = 220, stepY = 160;
    const gridWidth = (cols - 1) * stepX;
    const centerX = gridWidth / 2;
    if (centerItem) positions.set(centerItem.id, { x: centerX, y: 96 });
    peers.forEach((item, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const rowCount = Math.min(cols, peers.length - row * cols);
      const rowOffset = (cols - rowCount) * stepX / 2;
      positions.set(item.id, { x: rowOffset + col * stepX, y: 280 + row * stepY });
    });
    return positions;
  }

  function drawGraph(items, edges, { relation = 'HAS_COMPONENT' } = {}) {
    const isPeerLayout = mode === 'reverse' || mode === 'related';
    const positions = isPeerLayout ? layoutPeerGrid(items) : layoutTree(items, edges);
    const canvas = $('graphSvg'), v = viewport(), oldBox = canvas.viewBox.baseVal;
    if (cameraReady && oldBox.width > 0) {
      view.x += (v.width - oldBox.width) / 2;
      view.y += (v.height - oldBox.height) / 2;
    }
    canvas.setAttribute('viewBox', `0 0 ${v.width} ${v.height}`);
    const container = svg('g', { id: 'graphTransform' });

    const points = [...positions.values()];
    const root = positions.get(items[0]?.id) || { x: 0, y: 96 };
    const minX = (points.length ? Math.min(...points.map(p => p.x)) : 0) - 116;
    const maxX = (points.length ? Math.max(...points.map(p => p.x)) : 0) + 124;
    const minY = (points.length ? Math.min(...points.map(p => p.y)) : 0) - 82;
    const maxY = (points.length ? Math.max(...points.map(p => p.y)) : 0) + 80;
    scene = { root, bounds: { x: minX, y: minY, width: Math.max(240, maxX - minX), height: Math.max(170, maxY - minY) } };

    if (!cameraReady) {
      // Keep center node safely below top edge, never clipped
      view = { x: v.width / 2 - root.x, y: Math.max(108, v.height * 0.24) - root.y, scale: 1 };
      cameraReady = true;
    }

    // In peer grid modes (reverse/related), omit confusing structural connectors unless radical relation
    const drawEdges = !isPeerLayout || relation === 'HAS_RADICAL';
    if (drawEdges) {
      for (const edge of edges) {
        const a = positions.get(edge.source), b = positions.get(edge.target);
        if (!a || !b) continue;
        const dir = b.y >= a.y ? 1 : -1;
        const path = svg('path', {
          d: `M${a.x},${a.y + 64 * dir} C${a.x},${a.y + 98 * dir} ${b.x},${b.y - 98 * dir} ${b.x},${b.y - 64 * dir}`,
          class: 'graph-edge' + (isPeerLayout ? ' graph-edge-subtle' : ''),
          'data-relation': edge.type || relation,
          'data-source': edge.source,
          'data-target': edge.target,
        });
        container.appendChild(path);
      }
    }

    for (const item of items) {
      const n = engine.findNode(item.nodeId), p = positions.get(item.id);
      const isCenter = item.depth === 0;
      const g = svg('g', {
        class: 'graph-node' + (isCenter ? ' center' : ''),
        transform: `translate(${p.x} ${p.y})`,
        role: 'button',
        tabindex: 0,
        'data-value': item.value || item.id,
        'data-node': item.nodeId,
        'aria-label': `${name(n)} — ${hv(n)} — ${meaning(n)}`,
      });
      const hasTag = Boolean(item.sharedTag);
      g.appendChild(svg('rect', { x: -96, y: hasTag ? -68 : -62, width: 192, height: hasTag ? 138 : 128, rx: 12 }));
      if (hasTag) g.appendChild(svg('text', { y: -48, class: 'node-tag' }, item.sharedTag.slice(0, 24)));
      g.appendChild(svg('text', { y: hasTag ? -4 : -10, class: 'node-char' }, [...(n?.character || '')].length === 1 ? n.character : '◇'));
      g.appendChild(svg('text', { y: hasTag ? 24 : 18, class: 'node-hv' }, hv(n).slice(0, 22)));
      g.appendChild(svg('text', { y: hasTag ? 46 : 40, class: 'node-meaning' }, meaning(n).slice(0, 24)));
      nodeEvents(g, item.value || item.id, item.occurrence);
      container.appendChild(g);

      if (item.occurrence?.children.length && mode === 'decomposition') {
        const depthLimit = Number($('graphDepth').value);
        const opened = !collapsed.has(item.id) && (item.depth < depthLimit || expanded.has(item.id));
        const expand = svg('g', {
          class: 'graph-expand',
          transform: `translate(${p.x + 96} ${p.y - 54})`,
          role: 'button',
          tabindex: 0,
          'data-expand': item.id,
          'aria-label': `${opened ? 'Thu' : 'Mở'} nhánh ${name(n)}`,
          'aria-expanded': opened,
        });
        expand.appendChild(svg('circle', { r: 16 }));
        expand.appendChild(svg('text', { y: 5 }, opened ? '−' : '+'));
        expand.addEventListener('click', () => toggleBranch(item.id));
        expand.addEventListener('keydown', event => { if (event.key === 'Enter' || event.code === 'Space') { event.preventDefault(); toggleBranch(item.id); } });
        container.appendChild(expand);
      }
    }

    canvas.replaceChildren(container);
    if (cameraMode === 'fit') fitAll();
    else applyView();
  }

  function drawDna() {
    const panel=$('graphDna'),previousRoot=panel.querySelector('.dna-node-btn');
    const previousCamera=previousRoot&&panel.getClientRects().length?{
      root:previousRoot.getBoundingClientRect(),left:panel.scrollLeft,top:panel.scrollTop
    }:null;
    const tree = engine.occurrenceTree(center, { maxDepth: 12, maxNodes: 100 });
    $('graphDna').replaceChildren();
    if (!tree) {const gap=document.createElement('p');gap.className='lexical-gap';gap.textContent=`${name(context()?.node)} · ${hv(context()?.node)} · ${meaning(context()?.node)}. Chưa có cây cấu tạo đứng riêng trong nguồn.`;$('graphDna').appendChild(gap);return;}
    function visit(o, depth) {
      const li = document.createElement('li'), row = document.createElement('div');
      row.className = 'dna-row';
      const n = engine.findNode(o.nodeId);
      const opened=!collapsed.has(o.id)&&(depth<Number($('graphDepth').value)||expanded.has(o.id));
      if (o.children.length) {
        const toggle = document.createElement('button');
        toggle.className = 'btn';
        toggle.dataset.dnaToggle = o.id;
        toggle.textContent = opened ? '−' : '+';
        toggle.setAttribute('aria-expanded',String(opened));
        toggle.setAttribute('aria-label', 'Mở hoặc thu nhánh ' + name(n));
        toggle.addEventListener('click', () => toggleBranch(o.id));
        row.appendChild(toggle);
      }
      const button = document.createElement('button');
      button.className = 'btn dna-node-btn';
      button.dataset.dnaOccurrence = o.id;
      const posLabel = o.position && o.position !== 'unspecified' && positionVi[o.position] ? ` · ${positionVi[o.position]}` : '';
      for(const [cls,text] of [['dna-glyph',name(n)],['dna-hanviet',hv(n)],['dna-meaning',meaning(n)]]) {
        const span=document.createElement('span');span.className=cls;span.textContent=text;button.appendChild(span);
      }
      if(posLabel){const small=document.createElement('small');small.textContent=posLabel.replace(/^ · /,'');button.appendChild(small);}
      nodeEvents(button, o.id, o);
      row.appendChild(button);
      li.appendChild(row);
      visible.push({ id: o.id, depth, occurrence: o, nodeId: o.nodeId });
      if (o.children.length && opened) {
        const ul = document.createElement('ul');
        o.children.forEach(child => ul.appendChild(visit(child, depth + 1)));
        li.appendChild(ul);
      }
      return li;
    }
    const ul = document.createElement('ul');
    ul.appendChild(visit(tree, 0));
    $('graphDna').appendChild(ul);
    dnaSize={width:$('graphDna').clientWidth,height:$('graphDna').clientHeight};
    applyDnaScale();
    if(dnaCameraMode==='fit')fitAll();
    if (dnaNeedsCenter) {
      centerDna(true);
      dnaNeedsCenter = false;
    } else if(previousCamera&&dnaCameraMode!=='fit') {
      // Replacing the tree briefly removes its scrollable extent. Restore the
      // camera, then keep the root anchored when a depth/branch change widens it.
      panel.scrollLeft=previousCamera.left;panel.scrollTop=previousCamera.top;
      const root=panel.querySelector('.dna-node-btn').getBoundingClientRect(),prior=previousCamera.root;
      panel.scrollLeft+=root.left+root.width/2-prior.left-prior.width/2;
      panel.scrollTop+=root.top+root.height/2-prior.top-prior.height/2;
    }
    return tree.truncated||visible.some(i=>i.occurrence.children.length&&!visible.some(c=>c.occurrence.parentId===i.id));
  }

  function applyDnaScale(){
    const p=$('graphDna'),tree=p.firstElementChild;if(!tree?.matches('ul'))return;
    // A viewport of empty space around a free camera permits centering and cursor
    // anchoring even when the tree is smaller than the viewport. Fit removes it.
    tree.style.zoom=String(dnaScale);
    const style=getComputedStyle(p),width=p.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),height=p.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    const x=dnaCameraMode==='fit'?Math.max(0,(width/dnaScale-tree.offsetWidth)/2):p.clientWidth/dnaScale,y=dnaCameraMode==='fit'?Math.max(0,(height/dnaScale-tree.offsetHeight)/2):p.clientHeight/dnaScale;
    tree.style.margin=`${y}px ${x}px`;
  }
  function centerDna(top=false){const panel=$('graphDna'),root=panel.querySelector('.dna-node-btn');if(!root)return;const b=panel.getBoundingClientRect(),n=root.getBoundingClientRect();panel.scrollLeft+=n.left+n.width/2-b.left-panel.clientWidth/2;panel.scrollTop+=top?n.top-b.top-20:n.top+n.height/2-b.top-panel.clientHeight/2;}
  function zoomDna(factor,point){
    const p=$('graphDna'),tree=p.firstElementChild;if(!tree?.matches('ul'))return;
    const bounds=p.getBoundingClientRect(),anchor=point||{x:p.clientWidth/2,y:p.clientHeight/2},screen={x:bounds.left+anchor.x,y:bounds.top+anchor.y},old=tree.getBoundingClientRect(),world={x:(screen.x-old.left)/dnaScale,y:(screen.y-old.top)/dnaScale};
    dnaCameraMode='free';dnaScale=Math.max(.12,Math.min(3.5,dnaScale*factor));applyDnaScale();const next=tree.getBoundingClientRect();p.scrollLeft+=next.left+world.x*dnaScale-screen.x;p.scrollTop+=next.top+world.y*dnaScale-screen.y;
  }

  function render() {
    if (!active) return;
    const started = performance.now(), c = context();
    visible = [];
    renderHistory();
    document.querySelectorAll('[data-graph-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.graphMode === mode)));
    $('graphDepthLabel').hidden = !['decomposition', 'dna'].includes(mode);
    $('graphDepth').disabled=mode==='dna'&&!c?.occurrence;
    for(const id of ['graphZoomIn','graphZoomOut','graphZoomReset','graphFitAll'])$(id).disabled=mode==='dna'&&!c?.occurrence;
    $('graphRecursiveLabel').hidden = mode !== 'reverse';
    $('graphRelatedLabel').hidden = mode !== 'related';
    $('graphScopeLabel').hidden = !['reverse', 'related'].includes(mode);
    $('graphSvg').classList.toggle('hidden', mode === 'dna');
    $('graphDna').classList.toggle('hidden', mode !== 'dna');
    $('graphEmpty').classList.add('hidden');
    $('graphVectorPanel').classList.toggle('vector-collapsed', vectorCollapsed);
    $('graphVectorToggle').setAttribute('aria-expanded', String(!vectorCollapsed));
    $('graphVectorToggle').textContent = vectorCollapsed ? '+' : '−';

    if (!c) {
      $('graphContext').textContent = 'Chọn một Kanji để bắt đầu.';
      $('graphSvg').replaceChildren();
      $('graphDna').replaceChildren();
      $('graphCount').textContent = '0 chữ';
      drawVector(null);
      return;
    }

    const outside = Boolean(c.node.jlptLevel && !currentList().includes(c.node));
    $('graphContext').classList.toggle('outside', outside);
    $('graphContext').textContent = `${outside ? 'Đang xem ngoài bộ lọc hiện tại · ' : ''}${stateVi[engine.state(center)]}${c.glyph ? ' (' + c.glyph.character + ')' : ''}`;
    const independent = engine.resolve(c.node.physicalNodeId || c.node.id);
    $('graphStandalone').disabled = !independent?.glyph || independent.occurrence?.id === c.occurrence?.id;
    drawVector(c);
    showEvidence(c.occurrence);

    let total = 0, truncated = false, relation = 'HAS_COMPONENT', directLabels = [];
    if (mode === 'dna') {
      truncated = Boolean(drawDna());
      total = visible.length;
    } else if (mode === 'decomposition') {
      const subgraph = engine.localSubgraph(center, { maxDepth: Number($('graphDepth').value), maxNodes: 28, expanded, collapsed });
      visible = subgraph.nodes;
      total = visible.length;
      truncated = subgraph.truncated;
      drawGraph(visible, subgraph.edges);
    } else {
      const levels = $('graphUseLevels').checked ? levelScope : [];
      let rows = [], sharedByRow = new Map();
      if (mode === 'reverse') {
        const result = engine.lookup(c.node.id, { recursive: $('graphRecursive').checked, levels, limit: 24 });
        rows = result.rows; total = result.total; relation = 'HAS_COMPONENT';
      } else if ($('graphRelatedKind').value === 'radical') {
        rows = engine.sameRadical(c.node.id).filter(r => r.id !== c.node.id && (!levels.length || levels.includes(r.jlptLevel)));
        total = rows.length; rows = rows.slice(0, 24); relation = 'HAS_RADICAL';
      } else {
        // Use direct meaningful components (e.g. 試 -> 言, 式) instead of deep 1-stroke primitives (口, 丶, 工)
        const seenParts = new Map();
        for (const o of engine.componentsOf(c.occurrence?.id || c.node.id, false)) {
          if (!o.element || o.partial || o.incompleteParts || o.selfElementSubset) continue;
          const key = o.physicalNodeId || o.nodeId;
          if (!seenParts.has(key)) seenParts.set(key, o.element);
        }
        directLabels = [...seenParts.values()];
        const partTotals = new Map();
        const rowMap = new Map();
        for (const [key, label] of seenParts.entries()) {
          const found = engine.lookup(key, { recursive: true, levels }).rows.filter(r => r.id !== c.node.id);
          partTotals.set(label, found.length);
          for (const row of found) {
            rowMap.set(row.id, row);
            if (!sharedByRow.has(row.id)) sharedByRow.set(row.id, []);
            sharedByRow.get(row.id).push(label);
          }
        }
        const allMatches = [...rowMap.values()].sort((a, b) => {
          const la = sharedByRow.get(a.id), lb = sharedByRow.get(b.id);
          if (lb.length !== la.length) return lb.length - la.length;
          const minA = Math.min(...la.map(x => partTotals.get(x) || 9999));
          const minB = Math.min(...lb.map(x => partTotals.get(x) || 9999));
          if (minA !== minB) return minA - minB;
          return (a.frequency ?? 99999) - (b.frequency ?? 99999);
        });
        total = allMatches.length;
        rows = allMatches.slice(0, 24);
        relation = 'SHARED_COMPONENT';
      }
      if (relation === 'HAS_RADICAL') {
        const physical = engine.findNode(c.node.physicalNodeId) || c.node;
        const radicalId = physical.number ? physical.id : physical.radical?.id;
        visible = [{ id: 'center', nodeId: c.node.id, value: center, depth: 0 }];
        const edges = [];
        const groupId = physical.number ? 'center' : 'radical-group';
        if (radicalId && !physical.number) { visible.push({ id: groupId, nodeId: radicalId, value: radicalId, depth: 1 }); edges.push({ source: 'center', target: groupId, type: 'HAS_RADICAL' }); }
        for (const row of rows) { visible.push({ id: 'peer:' + row.id, nodeId: row.id, value: row.id, depth: 2 }); edges.push({ source: 'peer:' + row.id, target: groupId, type: 'HAS_RADICAL' }); }
        for (const edge of engine.dictionaryEdges.filter(e => e.type === 'RADICAL_VARIANT' && e.target === radicalId)) { visible.push({ id: 'variant:' + edge.source, nodeId: edge.source, value: edge.source, depth: 1 }); edges.push({ source: 'variant:' + edge.source, target: groupId, type: 'RADICAL_VARIANT' }); }
        drawGraph(visible, edges, { relation });
      } else {
        visible = [
          { id: 'center', nodeId: c.node.id, value: center, depth: 0 },
          ...rows.map(r => {
            const labels = sharedByRow.get(r.id);
            return { id: 'peer:' + r.id, nodeId: r.id, value: r.id, depth: 1, sharedTag: labels ? 'Chung ' + labels.join(' · ') : '' };
          }),
        ];
        drawGraph(visible, rows.map(r => ({ source: mode === 'reverse' ? 'peer:' + r.id : 'center', target: mode === 'reverse' ? 'center' : 'peer:' + r.id, type: relation })), { relation });
      }
      truncated = total > rows.length;
      if (!rows.length) {
        $('graphEmpty').classList.remove('hidden');
        $('graphEmpty').textContent = relation === 'SHARED_COMPONENT'
          ? (directLabels.length
            ? `Không có chữ nào trong cấp đang chọn chung thành phần trực tiếp (${directLabels.join(', ')}).${levels.length ? ' Thử bỏ chọn "Theo cấp" để xem toàn bộ N5–N1.' : ''}`
            : 'Chữ này là thành phần đơn (không tách thêm bộ phận trực tiếp). Chuyển sang "Truy ngược" để xem các chữ chứa nó.')
          : 'Không có chữ phù hợp với cấp đang chọn.';
      }
    }

    $('graphCount').textContent = mode === 'decomposition' || mode === 'dna'
      ? `${visible.length} thành phần${truncated ? ' · còn nhánh chưa mở' : ''}`
      : `${total} chữ · hiện ${Math.min(24, total)} · ${relation === 'HAS_RADICAL' ? 'cùng bộ thủ' : relation === 'SHARED_COMPONENT' ? `chung nhãn hình dạng${directLabels.length ? ' (' + directLabels.join(', ') + ')' : ''}` : 'chứa thành phần này'}`;
    if (isComponent()) renderComponentDetail();
    window.KanjiWorkspace?.detail();
    metrics.renders.push(performance.now() - started);
  }

  $('graphToggle').addEventListener('click', () => { if (!window.KanjiWorkspace) active ? close() : open(); });
  $('graphClose').addEventListener('click', close);
  $('graphBack').addEventListener('click', () => moveHistory(-1));
  $('graphForward').addEventListener('click', () => moveHistory(1));
  $('graphHome').addEventListener('click', () => { mode = 'decomposition'; if (initial) navigate(initial); });
  $('graphVectorToggle').addEventListener('click', () => { vectorUserChoice = true; vectorCollapsed = !vectorCollapsed; render(); });
  matchMedia('(max-width:650px)').addEventListener('change',e=>{if(!vectorUserChoice){vectorCollapsed=e.matches;if(active)render();}});
  $('graphModes').addEventListener('click', e => { const b = e.target.closest('[data-graph-mode]'); if (b) { mode = b.dataset.graphMode; if(mode==='dna')dnaCameraMode='center-top'; dnaNeedsCenter = true; cameraReady = false; cameraMode = 'free'; render(); } });
  for (const id of ['graphDepth', 'graphRecursive', 'graphRelatedKind', 'graphUseLevels']) $(id).addEventListener('change', () => { cameraReady = false; cameraMode = 'free'; render(); });
  $('graphStandalone').addEventListener('click', () => { const n = context()?.node; if (n) navigate(n.physicalNodeId || n.id); });
  $('graphZoomIn').addEventListener('click', () => zoom(1.2));
  $('graphZoomOut').addEventListener('click', () => zoom(1 / 1.2));
  $('graphZoomReset').addEventListener('click', resetView);
  $('graphFitAll').addEventListener('click', fitAll);
  $('graphSvg').addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-180, Math.min(180, e.deltaY)) * 0.0025), canvasPoint(e)); }, { passive: false });
  $('graphDna').addEventListener('wheel',e=>{e.preventDefault();const b=$('graphDna').getBoundingClientRect();zoomDna(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.0025),{x:e.clientX-b.left,y:e.clientY-b.top});},{passive:false});
  let dnaDrag=null;
  $('graphDna').addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const p=$('graphDna'),tree=p.firstElementChild;if(!tree?.matches('ul'))return;const old=tree.getBoundingClientRect();dnaCameraMode='free';applyDnaScale();const next=tree.getBoundingClientRect();p.scrollLeft+=next.left-old.left;p.scrollTop+=next.top-old.top;dnaDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:p.scrollLeft,top:p.scrollTop};p.setPointerCapture(e.pointerId)});
  $('graphDna').addEventListener('pointermove',e=>{if(dnaDrag?.id!==e.pointerId)return;const p=$('graphDna');p.scrollLeft=dnaDrag.left+dnaDrag.x-e.clientX;p.scrollTop=dnaDrag.top+dnaDrag.y-e.clientY});
  for(const type of ['pointerup','pointercancel'])$('graphDna').addEventListener(type,()=>{dnaDrag=null});
  new ResizeObserver(()=>{
    const p=$('graphDna');if(!active||mode!=='dna'||!p.getClientRects().length)return;
    if(dnaSize.width===p.clientWidth&&dnaSize.height===p.clientHeight)return;
    const prior=dnaSize;dnaSize={width:p.clientWidth,height:p.clientHeight};
    if(dnaCameraMode==='fit')fitAll();
    else if(dnaCameraMode.startsWith('center')){applyDnaScale();centerDna(dnaCameraMode==='center-top');}
    else {const tree=p.firstElementChild;if(!tree?.matches('ul'))return;const old=tree.getBoundingClientRect();applyDnaScale();const next=tree.getBoundingClientRect();p.scrollLeft+=next.left-old.left-(dnaSize.width-prior.width)/2;p.scrollTop+=next.top-old.top-(dnaSize.height-prior.height)/2;}
  }).observe($('graphDna'));

  // Pan + 2-finger pinch zoom
  const pointers = new Map();
  let drag = null, pinchDist = null;
  $('graphSvg').addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('[role="button"]')) return;
    const p = canvasPoint(e);
    pointers.set(e.pointerId, p);
    $('graphSvg').setPointerCapture(e.pointerId);
    if (pointers.size === 1) { drag = { id: e.pointerId, x: p.x, y: p.y, baseX: view.x, baseY: view.y }; cameraMode = 'free'; pinchDist = null; }
    else if (pointers.size === 2) {
      drag = null;
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  $('graphSvg').addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const p = canvasPoint(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2 && pinchDist) {
      const [a, b] = [...pointers.values()];
      const nextDist = Math.hypot(a.x - b.x, a.y - b.y);
      if (nextDist > 4) {
        zoom(nextDist / pinchDist, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        pinchDist = nextDist;
      }
      return;
    }
    if (drag && e.pointerId === drag.id) {
      view.x = drag.baseX + p.x - drag.x;
      view.y = drag.baseY + p.y - drag.y;
      applyView();
    }
  });
  for (const type of ['pointerup', 'pointercancel']) $('graphSvg').addEventListener(type, e => {
    pointers.delete(e.pointerId);
    if (drag?.id === e.pointerId) drag = null;
    if (pointers.size < 2) pinchDist = null;
  });

  new ResizeObserver(() => {
    if (!active || !$('graphSvg').getClientRects().length) return;
    const v = viewport(), old = $('graphSvg').viewBox.baseVal;
    if (Math.abs(v.width - old.width) < 0.5 && Math.abs(v.height - old.height) < 0.5) return;
    view.x += (v.width - old.width) / 2;
    view.y += (v.height - old.height) / 2;
    $('graphSvg').setAttribute('viewBox', `0 0 ${v.width} ${v.height}`);
    if (cameraMode === 'fit') fitAll();
    else if (cameraMode === 'center') resetView();
    else applyView();
  }).observe($('graphSvg'));

  $('graphSvg').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const targets = [...$('graphSvg').querySelectorAll('.graph-node')], current = targets.indexOf(document.activeElement);
    if (current >= 0) { e.preventDefault(); targets[(current + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1) + targets.length) % targets.length].focus({ preventScroll: true }); }
  });
  document.addEventListener('keydown', e => { if (!window.KanjiWorkspace && active && !e.isComposing && e.key === 'Escape' && !$('flashModal').classList.contains('open')) close(); });

  return {
    get active() { return active && (!window.KanjiWorkspace || KanjiWorkspace.mode === 'graph'); },
    get center() { return center; },
    get mode() { return mode; },
    open, close, resume, navigate, render, isComponent, renderComponentDetail, highlightOccurrences, metrics,
    snapshot: () => ({center,initial,history:history.slice(),historyIndex,mode,expanded:[...expanded],collapsed:[...collapsed],view:{...view},cameraMode,vectorCollapsed,dnaScale,dnaCameraMode,dnaViewport:{width:$('graphDna').clientWidth,height:$('graphDna').clientHeight,paddingLeft:parseFloat(getComputedStyle($('graphDna')).paddingLeft),paddingTop:parseFloat(getComputedStyle($('graphDna')).paddingTop)},dnaScroll:{left:$('graphDna').scrollLeft,top:$('graphDna').scrollTop},controls:Object.fromEntries(['graphDepth','graphRelatedKind'].map(id=>[id,$(id).value])),recursive:$('graphRecursive').checked,useLevels:$('graphUseLevels').checked}),
    restore(s) {if(!s)return;center=s.center;initial=s.initial;history=s.history.slice();historyIndex=s.historyIndex;mode=s.mode;expanded=new Set(s.expanded);collapsed=new Set(s.collapsed);vectorCollapsed=s.vectorCollapsed;
      for(const [id,value] of Object.entries(s.controls))$(id).value=value;$('graphRecursive').checked=s.recursive;$('graphUseLevels').checked=s.useLevels;
      active=true;cameraReady=false;dnaNeedsCenter=false;dnaScale=s.dnaScale||1;dnaCameraMode=s.dnaCameraMode||'free';render();view={...s.view};cameraMode=s.cameraMode;cameraReady=true;applyView();
      const p=$('graphDna'),changed=s.dnaViewport&&(p.clientWidth!==s.dnaViewport.width||p.clientHeight!==s.dnaViewport.height);
      if(changed&&dnaCameraMode==='fit')fitAll();
      else if(changed&&dnaCameraMode.startsWith('center'))centerDna(dnaCameraMode==='center-top');
      else {p.scrollLeft=(s.dnaScroll?.left||0)+(changed?(p.clientWidth-s.dnaViewport.width)/2+parseFloat(getComputedStyle(p).paddingLeft)-(s.dnaViewport.paddingLeft??parseFloat(getComputedStyle(p).paddingLeft)):0);p.scrollTop=(s.dnaScroll?.top||0)+(changed?(p.clientHeight-s.dnaViewport.height)/2+parseFloat(getComputedStyle(p).paddingTop)-(s.dnaViewport.paddingTop??parseFloat(getComputedStyle(p).paddingTop)):0);}},
    getHistory: () => ({ values: history.slice(), index: historyIndex }),
  };
})();
