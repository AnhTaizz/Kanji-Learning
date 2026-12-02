'use strict';
window.KanjiExplorerUI = (() => {
  const graph = KanjiLearning.graph;
  const engine = KanjiExplorer.createEngine(dataset, graph, classificationIndex, statusOf);
  let active = false, tab = 'components', criteria = [], pageSize = 96;
  let familyNode = null, radicalNode = null, radicalShapeNode = null, lastResult = null;
  let contextNodeId = null, detailView = false;
  const recentIds = [];
  const positions = { left: 'Trái', right: 'Phải', top: 'Trên', bottom: 'Dưới', middle: 'Giữa', nyo: 'Trái-dưới', tare: 'Trái-trên' };
  const label = node => node?.character || '◇';
  const hv = node => engine.metadata(node.id)?.hanViet || '';
  const meaning = node => node.shortMeaningVi || (typeof node.meaningVi === 'string' ? node.meaningVi : '');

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

  function open(nextTab = tab) {
    window.KanjiWorkspace?.go('explorer', { fromEngine: true });
    active = true;
    tab = nextTab;
    $('explorerPanel').classList.remove('hidden');
    $('explorerToggle').setAttribute('aria-pressed', 'true');
    $('explorerReturn').classList.add('hidden');
    render();
    $('componentQuery').focus();
  }

  function close({ navigate = true } = {}) {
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

  function tileHtml(m, selectedIds, compatible) {
    const isSelected = selectedIds.has(m.node.id);
    const isDimmed = Boolean(compatible && !isSelected && !compatible.has(m.node.id) && !compatible.has(m.node.physicalNodeId));
    const title = [label(m.node), hv(m.node), meaning(m.node), m.strokeCount ? m.strokeCount + ' nét' : ''].filter(Boolean).join(' · ');
    return `<button class="glyph-tile${isSelected ? ' selected' : ''}${isDimmed ? ' dimmed' : ''}" data-component-add="${esc(m.node.id)}" aria-pressed="${isSelected}" title="${esc(title)}"><span class="component-preview">${preview(m.node)}</span><span class="glyph-tile-hv">${esc(hv(m.node) || (m.node.number ? '#' + m.node.number : ''))}</span><small>${m.strokeCount ?? '?'}</small></button>`;
  }

  function renderLibrary() {
    const query = $('componentQuery').value;
    const explicitKind = $('componentKind').value;
    const category = tab === 'radicals' ? 'radical' : explicitKind;
    const strokeMin = $('componentStrokeMin').value ? Number($('componentStrokeMin').value) : null;
    const strokeMax = $('componentStrokeMax').value ? Number($('componentStrokeMax').value) : null;

    let result;
    if (tab === 'radicals') {
      result = engine.library({ query, kind: 'radical', strokeMin, strokeMax, limit: Infinity });
      result.rows.sort((a, b) => $('radicalSort').value === 'strokes'
        ? (a.strokeCount ?? 99) - (b.strokeCount ?? 99) || a.node.number - b.node.number
        : a.node.number - b.node.number);
    } else if (!explicitKind) {
      // Prioritize recognizable radicals and common/canonical components; fragments/variants live in Advanced.
      const all = engine.library({ query, kind: '', strokeMin, strokeMax, limit: Infinity });
      const filtered = all.rows.filter(m => !['fragment', 'variant'].includes(m.kind));
      result = { total: filtered.length, rows: filtered.slice(0, pageSize) };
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

  function renderSelections() {
    $('componentSelections').innerHTML = criteria.map((c, i) => {
      const n = graph.findNode(c.nodeId);
      return `<div class="component-selection"><b lang="ja">${esc(label(n))}</b><span class="selection-hv">${esc(hv(n))}</span><label class="selection-mini">×<input type="number" min="1" max="10" value="${c.minOccurrences}" data-component-count="${i}" aria-label="Số lần xuất hiện"></label><select class="selection-mini" data-component-position="${i}" aria-label="Vị trí"><option value="">Mọi vị trí</option>${Object.entries(positions).map(([p, text]) => `<option value="${p}"${c.position === p ? ' selected' : ''}>${text}</option>`).join('')}</select><button class="btn" data-component-remove="${i}" aria-label="Bỏ ${esc(label(n))}">×</button></div>`;
    }).join('') || '<span class="hint">Chọn một hoặc nhiều bộ thủ / thành phần ở lưới bên trái để lọc.</span>';
  }

  function renderResults() {
    const opts = options();
    let result = { rows: [], total: 0 };
    try {
      if (tab === 'components') {
        result = engine.search(criteria, {
          ...opts,
          operator: $('componentOperator').value,
          recursive: $('componentRecursive').value === 'all',
          includePartial: $('componentPartial').checked,
          independentBranches: $('componentIndependent').checked,
        });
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
        return `<article class="explorer-result explorer-kanji-tile ${st}"><button class="result-char" lang="ja" data-explorer-result="${index}" aria-label="Mở ${esc(r.character)} và nét khớp"><span class="tile-glyph">${esc(r.character)}</span><strong>${esc(hv(r))}</strong><small>${esc(meaning(r) || r.jlptLevel)}</small><span class="tile-level">${r.jlptLevel}</span></button></article>`;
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
  $('explorerTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-explorer-tab]');
    if (b) { tab = b.dataset.explorerTab; pageSize = 96; render(); }
  });
  $('explorerViewToggle').addEventListener('click', () => { detailView = !detailView; renderResults(); });
  $('explorerPanel').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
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
    engine, open, close, add, showFamily, render,
    get active() { return active && (!window.KanjiWorkspace || KanjiWorkspace.mode === 'explorer'); },
    get criteria() { return criteria.map(c => ({ ...c })); },
    get tab() { return tab; },
  };
})();
