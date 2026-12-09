'use strict';
window.KanjiExplorerUI = (() => {
  const graph = KanjiLearning.graph;
  const engine = KanjiExplorer.createEngine(dataset, graph, classificationIndex, statusOf);
  let active = false, tab = 'components', criteria = [], pageSize = 96;
  let familyNode = null, radicalNode = null, radicalShapeNode = null, lastResult = null;
  let contextNodeId = null, detailView = false;
  const recentIds = [];
  const positions = { left: 'Trái', right: 'Phải', top: 'Trên', bottom: 'Dưới', middle: 'Giữa', nyo: 'Trái-dưới', tare: 'Trái-trên' };
  const label = node => [...(node?.character||'')].length===1 ? node.character : '◇';
  const hv = node => (node?.jlptLevel && !node.hanViet && typeof hanVietLabel === 'function') ? hanVietLabel(node, { compact: true }) : (engine.metadata(node.id)?.hanViet || '');
  const meaning = node => graph.knowledge(node)?.meaningVi || '';
  let componentReturnFocus=null;
  function closeComponentPicker(){ $('componentPicker').hidden=true;$('componentPickerBackdrop').hidden=true;componentReturnFocus?.focus({preventScroll:true});}
  function openComponentPicker(){componentReturnFocus=document.activeElement;$('componentPicker').hidden=false;$('componentPickerBackdrop').hidden=false;$('componentQuery').focus();}

  // Precompute unique corpus Kanji sets per radical number and per physical character (no double counting!)
  const radicalKanjiSet = new Map();
  for (const r of allKanji) {
    const num = r.radical?.number;
    if (!num) continue;
    if (!radicalKanjiSet.has(num)) radicalKanjiSet.set(num, new Set());
    radicalKanjiSet.get(num).add(r.id);
  }
  const activeLevelScore = ids => {
    const scope = levelScope.length ? new Set(levelScope) : null;
    let total = 0, inScope = 0;
    for (const id of ids) {
      total++;
      if (scope) {
        const k = allKanji.find(r => r.id === id);
        if (k && scope.has(k.jlptLevel)) inScope++;
      }
    }
    return inScope * 10000 + total;
  };

  function preview(node) {
    const c = graph.resolve(node.id);
    if (!['fragment', 'variant'].includes(node.kind)) return `<span lang="ja">${esc(label(node))}</span>`;
    if (!c?.occurrence || !c.glyph) return '◇';
    const ids = new Set(c.occurrence.strokeIds);
    return `<svg viewBox="${esc(c.glyph.viewBox)}" aria-label="Nhóm nét trong ${esc(c.glyph.character)}">${c.glyph.strokes.filter(s => ids.has(s.id)).map(s => `<path d="${esc(s.d)}"${s.transforms ? ` transform="${esc(s.transforms.join(' '))}"` : ''}/>`).join('')}</svg>`;
  }

  function rememberRecent(nodeId) {
    if (!nodeId) return;
    const idx = recentIds.indexOf(nodeId);
    if (idx >= 0) recentIds.splice(idx, 1);
    recentIds.unshift(nodeId);
    if (recentIds.length > 8) recentIds.length = 8;
  }

  // Deduplicate basic component rows by physical character BEFORE sorting, pagination & rendering.
  // Never deduplicate by Han Viet alone; never mutate underlying graph nodes or occurrences.
  function deduplicateComponents(rows) {
    const priority = { canonical: 0, radical: 1, component: 2, variant: 3, fragment: 4 };
    const byChar = new Map();
    const passthrough = [];
    for (const m of rows) {
      const ch = m.node.character;
      if (!ch || [...ch].length !== 1) { passthrough.push(m); continue; }
      const existing = byChar.get(ch);
      if (!existing) {
        byChar.set(ch, { ...m, mergedIds: new Set([m.node.id]) });
      } else {
        existing.mergedIds.add(m.node.id);
        const keepNew = (priority[m.kind] ?? 9) < (priority[existing.kind] ?? 9) ||
          ((priority[m.kind] ?? 9) === (priority[existing.kind] ?? 9) && m.containingCount > existing.containingCount);
        if (keepNew) {
          const ids = existing.mergedIds;
          byChar.set(ch, { ...m, containingCount: Math.max(m.containingCount, existing.containingCount), mergedIds: ids });
        } else {
          existing.containingCount = Math.max(existing.containingCount, m.containingCount);
        }
      }
    }
    return [...byChar.values(), ...passthrough];
  }

  function getUnique214Radicals({ query = '', strokeMin = null, strokeMax = null, sort = 'popular' } = {}) {
    const raw = engine.library({ query, kind: 'radical', strokeMin, strokeMax, limit: Infinity }).rows;
    const byNum = new Map();
    for (const m of raw) {
      if (m.node.number && !byNum.has(m.node.number)) {
        const kset = radicalKanjiSet.get(m.node.number) || new Set();
        byNum.set(m.node.number, { ...m, uniqueKanjiCount: kset.size, popularityScore: activeLevelScore(kset) });
      }
    }
    const rows = [...byNum.values()];
    if (sort === 'popular') {
      rows.sort((a, b) => b.popularityScore - a.popularityScore || b.uniqueKanjiCount - a.uniqueKanjiCount || a.node.number - b.node.number);
    } else if (sort === 'strokes') {
      rows.sort((a, b) => (a.strokeCount ?? 99) - (b.strokeCount ?? 99) || a.node.number - b.node.number);
    } else {
      rows.sort((a, b) => a.node.number - b.node.number);
    }
    return rows;
  }

  function open(nextTab = tab) {
    window.KanjiWorkspace?.go('explorer', { fromEngine: true });
    active = true;
    tab = nextTab;
    $('explorerPanel').classList.remove('hidden');
    $('explorerToggle').setAttribute('aria-pressed', 'true');
    $('explorerReturn').classList.add('hidden');
    render();
    $('openRadicalPicker').focus();
  }

  function close({ navigate = true } = {}) {
    closeRadicalModal();closeComponentPicker();
    active = false;
    $('explorerPanel').classList.add('hidden');
    document.querySelector('.app').classList.remove('explorer-open');
    $('explorerToggle').setAttribute('aria-pressed', 'false');
    if (navigate) window.KanjiWorkspace?.go('library');
    $('explorerToggle').focus();
  }

  function add(nodeId) {
    const node = graph.findNode(nodeId);
    if (!node) return;
    contextNodeId = node.id;
    rememberRecent(node.id);
    const existing = criteria.find(c => c.nodeId === node.id);
    if (existing) existing.minOccurrences = Math.min(10, existing.minOccurrences + 1);
    else criteria.push({ nodeId: node.id, minOccurrences: 1, position: '' });
    if (node.partial || node.kind === 'fragment') $('componentPartial').checked = true;
    tab = 'components';
    open(tab);
  }

  function showFamily(nodeId) {
    familyNode = nodeId;
    contextNodeId = nodeId;
    rememberRecent(nodeId);
    open('families');
  }

  function filters() {
    const f = { levels: $('explorerLevel').value ? [$('explorerLevel').value] : [], status: $('explorerStatus').value };
    if ($('explorerFrequency').value) f.frequencyId = $('explorerFrequency').value;
    return f;
  }

  function options() {
    return {
      filters: filters(),
      allowedIds: $('explorerUseFilters').checked ? new Set(currentList().map(r => r.id)) : null,
      limit: 120,
    };
  }

  function showGraph(match) {
    close({ navigate: false });
    KanjiGraphUI.open(match.record.id);
    $('explorerReturn').classList.remove('hidden');
    const occurrences = match.evidence.flatMap(e => e.occurrences || []);
    requestAnimationFrame(() => KanjiGraphUI.highlightOccurrences(occurrences.map(o => o.id)));
  }

  function computeCompatibleSet() {
    if (tab !== 'components' || !criteria.length || $('componentOperator').value !== 'AND') return null;
    const baseOpts = {
      ...options(),
      operator: 'AND',
      recursive: $('componentRecursive').value === 'all',
      includePartial: $('componentPartial').checked,
      independentBranches: $('componentIndependent').checked,
      limit: Infinity,
    };
    const currentMatches = engine.search(criteria, baseOpts).rows;
    if (!currentMatches.length) return new Set();
    const compatible = new Set(criteria.map(c => c.nodeId));
    const includePartial = $('componentPartial').checked;
    const recursive = $('componentRecursive').value === 'all';
    for (const m of currentMatches) {
      const glyph = graph.glyphs.get(m.record.id);
      if (!glyph) continue;
      for (const o of glyph.occurrences) {
        if (!includePartial && o.partial) continue;
        if (!recursive && o.parentId !== glyph.rootOccurrenceId) continue;
        compatible.add(o.nodeId);
        const node = graph.findNode(o.nodeId);
        if (node?.physicalNodeId) compatible.add(node.physicalNodeId);
        if (node?.character) compatible.add('char:' + node.character);
      }
      if (m.record.radical?.id) compatible.add(m.record.radical.id);
    }
    return compatible;
  }

  function renderRecent() {
    const el = $('componentRecent');
    if (!recentIds.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<span class="hint">Gần đây:</span>' + recentIds.map(id => {
      const n = graph.findNode(id);
      return n ? `<button class="btn recent-chip" data-component-add="${esc(id)}" lang="ja" title="${esc(hv(n) || label(n))}">${esc(label(n))}</button>` : '';
    }).join('');
  }

  function renderContextBar() {
    const bar = $('componentContextBar');
    const n = contextNodeId && graph.findNode(contextNodeId);
    if (!n) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML = `<div class="context-bar-info"><strong lang="ja">${esc(label(n))}</strong><span>${esc(hv(n) || 'Thành phần')}${meaning(n) ? ' · ' + esc(meaning(n)) : ''}</span></div><div class="context-bar-actions"><button class="btn" data-component-family="${esc(n.id)}">Họ chữ</button><button class="btn" data-component-graph="${esc(n.id)}">Đồ thị</button><button class="btn" data-compare-node="${esc(n.id)}">So sánh</button></div>`;
  }

  function tileHtml(m, selectedIds, compatible, attrName = 'data-component-add') {
    const isSelected = selectedIds.has(m.node.id);
    const isDimmed = Boolean(compatible && !isSelected && !compatible.has(m.node.id) && !compatible.has(m.node.physicalNodeId) && !(m.node.character && compatible.has('char:' + m.node.character)));
    const variantsHint = m.node.variants?.length ? ` (${m.node.variants.map(v => v.character).join(', ')})` : '';
    const title = [label(m.node) + variantsHint, hv(m.node), meaning(m.node), m.strokeCount ? m.strokeCount + ' nét' : ''].filter(Boolean).join(' · ');
    return `<button class="glyph-tile${isSelected ? ' selected' : ''}${isDimmed ? ' dimmed' : ''}" ${attrName}="${esc(m.node.id)}" aria-pressed="${isSelected}" title="${esc(title)}"><span class="component-preview">${preview(m.node)}</span><span class="glyph-tile-hv">${esc(hv(m.node) || (m.node.number ? '#' + m.node.number : ''))}</span><span class="glyph-tile-meaning">${esc(meaning(m.node)||'Chưa có nghĩa Việt')}</span><small>${m.strokeCount ?? '?'}</small></button>`;
  }

  function renderLibrary() {
    const query = $('componentQuery').value;
    const explicitKind = $('componentKind').value;
    const strokeMin = $('componentStrokeMin').value ? Number($('componentStrokeMin').value) : null;
    const strokeMax = $('componentStrokeMax').value ? Number($('componentStrokeMax').value) : null;

    let result;
    if (tab === 'radicals') {
      const sort = $('radicalSort').value;
      const rows = getUnique214Radicals({ query, strokeMin, strokeMax, sort });
      result = { total: rows.length, rows };
    } else if (!explicitKind) {
      // Basic component mode: recognizable components only, deduplicated by physical character BEFORE sort/paginate!
      const all = engine.library({ query, kind: '', strokeMin, strokeMax, limit: Infinity });
      const recognizable = all.rows.filter(m => !['fragment', 'variant'].includes(m.kind));
      const deduped = deduplicateComponents(recognizable);
      deduped.sort((a, b) => b.containingCount - a.containingCount || (a.strokeCount ?? 99) - (b.strokeCount ?? 99));
      result = { total: deduped.length, rows: deduped.slice(0, pageSize) };
    } else {
      result = engine.library({ query, kind: explicitKind, strokeMin, strokeMax, limit: pageSize });
    }

    const selectedIds = new Set(tab === 'radicals' ? (radicalNode ? [radicalNode] : []) : tab === 'families' ? (familyNode ? [familyNode] : []) : criteria.map(c => c.nodeId));
    const compatible = computeCompatibleSet();

    $('componentLibraryCount').textContent = `${result.total} mục${result.rows.length < result.total ? ` · hiện ${result.rows.length}` : ''}`;
    $('componentMore').hidden = tab === 'radicals' || result.total <= result.rows.length;

    if (!result.rows.length) {
      $('componentLibrary').innerHTML = '<p class="explorer-empty">Không tìm thấy thành phần phù hợp.</p>';
      renderRecent();
      renderContextBar();
      return;
    }

    if (tab === 'radicals' && $('radicalSort').value === 'strokes') {
      const byStroke = new Map();
      for (const m of result.rows) {
        const s = m.strokeCount ?? 0;
        if (!byStroke.has(s)) byStroke.set(s, []);
        byStroke.get(s).push(m);
      }
      $('componentLibrary').innerHTML = [...byStroke.entries()].map(([s, items]) =>
        `<div class="stroke-group-header">${s ? s + ' nét' : 'Chưa rõ nét'}</div>` +
        items.map(m => tileHtml(m, selectedIds, null)).join('')
      ).join('');
    } else {
      $('componentLibrary').innerHTML = result.rows.map(m => tileHtml(m, selectedIds, compatible)).join('');
    }

    renderRecent();
    renderContextBar();
  }

  function renderRadicalModal() {
    const q = $('radicalModalQuery').value.trim();
    const isNum = /^\d+$/.test(q);
    const rows = getUnique214Radicals({
      query: isNum ? '' : q,
      strokeMin: isNum ? Number(q) : null,
      strokeMax: isNum ? Number(q) : null,
      sort: $('radicalModalSort').value,
    });
    const selectedIds = new Set(radicalNode ? [radicalNode] : []);
    if ($('radicalModalSort').value === 'strokes') {
      const byStroke = new Map();
      for (const m of rows) {
        const s = m.strokeCount ?? 0;
        if (!byStroke.has(s)) byStroke.set(s, []);
        byStroke.get(s).push(m);
      }
      $('radicalModalGrid').innerHTML = [...byStroke.entries()].map(([s, items]) =>
        `<div class="stroke-group-header">${s} nét</div>` +
        items.map(m => tileHtml(m, selectedIds, null, 'data-modal-radical')).join('')
      ).join('') || '<p class="explorer-empty">Không tìm thấy bộ thủ phù hợp.</p>';
    } else {
      $('radicalModalGrid').innerHTML = rows.map(m => tileHtml(m, selectedIds, null, 'data-modal-radical')).join('') || '<p class="explorer-empty">Không tìm thấy bộ thủ phù hợp.</p>';
    }
  }

  function openRadicalModal() {
    $('radicalModalBackdrop').hidden = false;
    $('radicalPickerModal').hidden = false;
    renderRadicalModal();
    $('radicalModalQuery').focus({ preventScroll: true });
  }

  function closeRadicalModal() {
    if ($('radicalPickerModal')) $('radicalPickerModal').hidden = true;
    if ($('radicalModalBackdrop')) $('radicalModalBackdrop').hidden = true;
  }

  function renderSelections() {
    $('componentSelections').innerHTML = criteria.map((c, i) => {
      const n = graph.findNode(c.nodeId);
      return `<div class="component-selection"><b lang="ja">${esc(label(n))}</b><span class="selection-hv">${esc(hv(n))}</span><label class="selection-mini">×<input type="number" min="1" max="10" value="${c.minOccurrences}" data-component-count="${i}" aria-label="Số lần xuất hiện"></label><select class="selection-mini" data-component-position="${i}" aria-label="Vị trí"><option value="">Mọi vị trí</option>${Object.entries(positions).map(([p, text]) => `<option value="${p}"${c.position === p ? ' selected' : ''}>${text}</option>`).join('')}</select><button class="btn" data-component-remove="${i}" aria-label="Bỏ ${esc(label(n))}">×</button></div>`;
    }).join('') || '<span class="hint">Chọn bộ thủ hoặc thêm thành phần để tìm Kanji.</span>';
  }

  function renderResults() {
    const opts = options();
    let result = { rows: [], total: 0 };
    try {
      if (tab === 'components') {
        result = criteria.length?engine.search(criteria, {
          ...opts,
          operator: $('componentOperator').value,
          recursive: $('componentRecursive').value === 'all',
          includePartial: $('componentPartial').checked,
          independentBranches: $('componentIndependent').checked,
        }):{rows:classificationIndex.query(opts.filters).filter(r=>!opts.allowedIds||opts.allowedIds.has(r.id)).slice(0,120).map(record=>({record,evidence:[]})),total:classificationIndex.query(opts.filters).filter(r=>!opts.allowedIds||opts.allowedIds.has(r.id)).length};
      }
      if (tab === 'families' && familyNode) {
        result = engine.family(familyNode, opts);
        const fn = graph.findNode(familyNode);
        $('familyTitle').textContent = `Họ hình dạng ${label(fn)} · ${hv(fn)}`;
        $('familyProgress').textContent = `${result.progress.mastered} đã thuộc · ${result.progress.learning} đang học · ${result.progress.new} chưa học`;
      }
      if (tab === 'radicals' && radicalNode) {
        const node = graph.findNode(radicalNode);
        const shape = $('radicalRelation').value === 'shape';
        $('radicalTitle').textContent = `Bộ #${node.number} ${node.character} · ${hv(node)}`;
        result = shape
          ? engine.search([{ nodeId: radicalShapeNode || node.id }], { ...opts, limit: Infinity })
          : engine.radical(node.number, { filters: opts.filters });
        if (opts.allowedIds) result.rows = result.rows.filter(m => opts.allowedIds.has(m.record.id));
        // Deduplicate Kanji records in results (no double-counting!)
        const seen = new Set();
        result.rows = result.rows.filter(m => { if (seen.has(m.record.id)) return false; seen.add(m.record.id); return true; });
        result.total = result.rows.length;
        result.rows = result.rows.slice(0, 120);
        $('radicalVariants').innerHTML =
          `<button class="btn${shape && (!radicalShapeNode || radicalShapeNode === node.id) ? ' active' : ''}" data-radical-shape="${esc(node.id)}">Hình ${esc(node.character)}</button>` +
          node.variants.map(v => `<button class="btn${shape && radicalShapeNode === v.character ? ' active' : ''}" data-radical-shape="${esc(v.character)}">Biến thể ${esc(v.character)}</button>`).join('');
      }
    } catch (error) {
      $('explorerResultCount').textContent = error.message;
      return;
    }

    lastResult = result;
    $('explorerResultCount').textContent = `${result.total} chữ phù hợp${result.rows.length < result.total ? ` · hiện ${result.rows.length}` : ''}`;
    const showDetailed = detailView || tab === 'families';
    $('explorerResults').classList.toggle('explorer-grid-view', !showDetailed);
    $('explorerViewToggle').setAttribute('aria-pressed', String(detailView));
    $('explorerViewToggle').textContent = detailView ? 'Dạng lưới' : 'Xem chi tiết';

    $('explorerResults').innerHTML = result.rows.map((m, index) => {
      const r = m.record;
      const st = statusOf(r.character);
      if (!showDetailed) {
        return `<article class="explorer-result explorer-kanji-tile ${st}"><button class="result-char ${st}" lang="ja" data-explorer-result="${index}" title="${esc(r.character + ' — ' + hv(r) + ' — ' + (meaning(r) || r.jlptLevel) + ' — ' + STATUS_LABELS[st])}" aria-label="Mở ${esc(r.character)} và nét khớp"><span class="tile-glyph">${esc(r.character)}</span><strong>${esc(hv(r))}</strong><small>${esc(meaning(r) || r.jlptLevel)}</small><span class="tile-level">${r.jlptLevel}</span></button></article>`;
      }
      const matched = m.evidence.filter(e => e.occurrences?.length).map(e => `${label(graph.findNode(e.nodeId))} ×${e.occurrences.length}`).join(' · ');
      const remaining = m.remaining?.map(o => `<button class="btn" data-component-family="${esc(o.nodeId)}">${esc(label(graph.findNode(o.nodeId)))}</button>`).join('');
      return `<article class="explorer-result"><div class="explorer-result-head"><button class="result-char" lang="ja" data-explorer-result="${index}" aria-label="Mở ${esc(r.character)} và nét khớp">${esc(r.character)}</button><div><strong>${esc(hv(r))}</strong><p>${esc(meaning(r) || 'Chưa có nghĩa Việt')}</p><p class="hint">${r.jlptLevel} · ${r.strokeCount} nét · ${STATUS_LABELS[st]}</p></div></div>${matched ? `<p class="hint">${esc(matched)}</p>` : ''}${tab === 'families' ? `<p class="hint">On: ${readHtml(r.onyomi)} · Kun: ${readHtml(r.kunyomi)}</p><div class="component-selections">${remaining || ''}</div>` : ''}<button class="btn" data-explorer-result="${index}">Mở đồ thị</button></article>`;
    }).join('') || '<p class="explorer-empty">Chưa có kết quả. Hãy chọn thành phần ở lưới bên trái.</p>';
  }

  function render() {
    if (!active) return;
    document.querySelectorAll('[data-explorer-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.explorerTab === tab)));
    $('componentSearchControls').hidden = tab !== 'components';
    $('radicalControls').hidden = tab !== 'radicals';
    $('familyControls').hidden = tab !== 'families';
    $('radicalSortLabel').hidden = tab !== 'radicals';
    $('componentKindLabel').hidden = tab === 'radicals';
    renderSelections();
    renderLibrary();
    renderResults();
  }

  $('explorerToggle').addEventListener('click', () => { if (!window.KanjiWorkspace) active ? close() : open(); });
  $('explorerClose').addEventListener('click', close);
  $('explorerReturn').addEventListener('click', () => open(tab));
  $('openRadicalPicker').addEventListener('click', openRadicalModal);
  $('openComponentPicker').addEventListener('click',openComponentPicker);
  $('componentPickerClose').addEventListener('click',closeComponentPicker);
  $('componentPickerBackdrop').addEventListener('click',closeComponentPicker);
  $('componentPicker').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeComponentPicker();}if(e.key==='Tab'){const items=[...$('componentPicker').querySelectorAll('button,input,select')].filter(x=>!x.disabled&&x.getClientRects().length),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
  $('radicalModalClose').addEventListener('click', closeRadicalModal);
  $('radicalModalBackdrop').addEventListener('click', closeRadicalModal);
  $('radicalModalQuery').addEventListener('input', renderRadicalModal);
  $('radicalModalSort').addEventListener('change', renderRadicalModal);
  $('radicalPickerModal').addEventListener('click', e => {
    const b = e.target.closest('[data-modal-radical]');
    if (!b) return;
    tab = 'radicals';
    radicalNode = b.dataset.modalRadical;
    radicalShapeNode = null;
    contextNodeId = radicalNode;
    rememberRecent(radicalNode);
    closeRadicalModal();
    render();
  });
  $('explorerTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-explorer-tab]');
    if (b) { tab = b.dataset.explorerTab; pageSize = 96; render(); }
  });
  $('explorerViewToggle').addEventListener('click', () => { detailView = !detailView; renderResults(); });
  $('explorerPanel').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.closest('#radicalPickerModal')) return;
    if (b.dataset.componentAdd) {
      const id = b.dataset.componentAdd;
      contextNodeId = id;
      rememberRecent(id);
      if (tab === 'radicals') { radicalNode = id; radicalShapeNode = null; renderLibrary(); renderResults(); }
      else if (tab === 'families') showFamily(id);
      else {
        const idx = criteria.findIndex(c => c.nodeId === id);
        if (idx >= 0) criteria.splice(idx, 1);
        else {
          const node = graph.findNode(id);
          criteria.push({ nodeId: id, minOccurrences: 1, position: '' });
          if (node?.partial || node?.kind === 'fragment') $('componentPartial').checked = true;
        }
        renderSelections();
        renderLibrary();
        renderResults();
      }
      return;
    }
    if (b.dataset.componentFamily) showFamily(b.dataset.componentFamily);
    if (b.dataset.componentGraph) { close({ navigate: false }); KanjiGraphUI.open(b.dataset.componentGraph); $('explorerReturn').classList.remove('hidden'); }
    if (b.dataset.componentRemove !== undefined) { criteria.splice(Number(b.dataset.componentRemove), 1); renderSelections(); renderLibrary(); renderResults(); }
    if (b.dataset.explorerResult !== undefined) showGraph(lastResult.rows[Number(b.dataset.explorerResult)]);
    if (b.dataset.radicalShape) { radicalShapeNode = b.dataset.radicalShape; $('radicalRelation').value = 'shape'; renderResults(); }
  });
  $('componentSelections').addEventListener('change', e => {
    if (e.target.dataset.componentCount !== undefined) criteria[Number(e.target.dataset.componentCount)].minOccurrences = Number(e.target.value);
    if (e.target.dataset.componentPosition !== undefined) criteria[Number(e.target.dataset.componentPosition)].position = e.target.value;
    renderLibrary();
    renderResults();
  });
  for (const id of ['componentQuery', 'componentStrokeMin', 'componentStrokeMax']) $(id).addEventListener('input', () => { pageSize = 96; renderLibrary(); });
  for (const id of ['componentKind', 'radicalSort']) $(id).addEventListener('change', () => { pageSize = 96; renderLibrary(); });
  for (const id of ['componentOperator', 'componentRecursive', 'componentPartial', 'componentIndependent', 'explorerUseFilters', 'explorerLevel', 'explorerFrequency', 'explorerStatus', 'radicalRelation']) $(id).addEventListener('change', () => { renderLibrary(); renderResults(); });
  $('componentMore').addEventListener('click', () => { pageSize += 96; renderLibrary(); });
  $('componentClear').addEventListener('click', () => { criteria = []; renderSelections(); renderLibrary(); renderResults(); });
  $('drawComponent').addEventListener('click', () => window.KanjiHandwritingUI?.open('component'));
  return {
    engine, open, close, add, showFamily, render, openRadicalModal, closeRadicalModal, getUnique214Radicals,
    get active() { return active && (!window.KanjiWorkspace || KanjiWorkspace.mode === 'explorer'); },
    get criteria() { return criteria.map(c => ({ ...c })); },
    get tab() { return tab; },
  };
})();
