'use strict';
// Coordinates existing engines. Knowledge, progress, tab state and layout use separate stores.
window.KanjiWorkspace = (() => {
  const modes = ['library', 'graph', 'explorer', 'handwriting', 'compare', 'focus', 'practice', 'reading', 'word'];
  const layoutKey = 'kanji-workspace-layout-v1';
  const defaults = { collapsed: true, listWidth: 42, graphWidth: 74, expanded: false };
  const modeCollapsed = new Map();
  let layout = { ...defaults }, layoutOriginal = null, mode = 'library', previous = 'library', switching = false, libraryId = selected?.id;
  let detailTab = 'overview', focusHidden = false, mobileDetail = false, composing = false;
  let filterOpen = false, filterSnapshot = null, filterReturnFocus = null;
  let graphDrawerOpen = false, graphSplit = false, graphNeedsSync = true;
  let restoringHistory = false;
  const views = new Map(), trail = [], metrics = { switches: [] };
  const scrollIds = ['charList', 'detailScroll', 'librarySidebar', 'explorerPanel', 'componentLibrary', 'explorerResults', 'comparisonDialog', 'handwritingDialog', 'graphBody', 'graphDna', 'readingPanel', 'readingContent', 'lexicalInspector', 'practicePanel', 'wordLearningContent'];
  const validTab = value => ['overview', 'structure', 'related', 'mnemonic', 'bridge', 'notes'].includes(value);

  const storedLayout = getStore(layoutKey);
  try {
    const saved = JSON.parse(storedLayout || 'null');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      if (typeof saved.collapsed === 'boolean') layout.collapsed = saved.collapsed;
      if (Number.isFinite(saved.listWidth)) layout.listWidth = Math.min(65, Math.max(28, saved.listWidth));
      if (Number.isFinite(saved.graphWidth)) layout.graphWidth = Math.min(90, Math.max(28, saved.graphWidth));
      if (typeof saved.expanded === 'boolean') layout.expanded = saved.expanded;
    } else if (storedLayout !== null) layoutOriginal = storedLayout;
  } catch { layoutOriginal = storedLayout; }

  function saveLayout() {
    if (layoutOriginal !== null) {
      if (!setStore(layoutKey + ':recovery:' + Date.now(), layoutOriginal)) {
        toast('Chưa sao lưu được bố cục cũ; bản gốc vẫn được giữ.');
        return;
      }
      layoutOriginal = null;
    }
    setStore(layoutKey, JSON.stringify(layout));
  }

  function snapshotFilters() {
    return {
      levelScope: levelScope.slice(), activeLevel, statusFilter, searchQuery,
      dimensionMode, topicId, radicalNumber, strokeMin, strokeMax,
      frequencyFilter, gradeFilter, structureFilter,
    };
  }

  function restoreFilters(snap) {
    if (!snap) return;
    levelScope = snap.levelScope.slice();
    activeLevel = snap.activeLevel;
    statusFilter = snap.statusFilter;
    searchQuery = snap.searchQuery;
    dimensionMode = snap.dimensionMode;
    topicId = snap.topicId;
    radicalNumber = snap.radicalNumber;
    strokeMin = snap.strokeMin;
    strokeMax = snap.strokeMax;
    frequencyFilter = snap.frequencyFilter;
    gradeFilter = snap.gradeFilter;
    structureFilter = snap.structureFilter;
    $('searchInput').value = searchQuery;
    refresh();
  }

  function openFilterDrawer() {
    window.KanjiLexiconUI?.closeDrawer?.();
    filterReturnFocus = document.activeElement;
    filterSnapshot = snapshotFilters();
    filterOpen = true;
    if (mode === 'library') { layout.collapsed = false; saveLayout(); }
    else modeCollapsed.set(mode, false);
    applyLayout();
    requestAnimationFrame(() => $('filterClose')?.focus({ preventScroll: true }));
  }

  function closeFilterDrawer({ cancel = false, restoreFocus = true } = {}) {
    if (cancel && filterSnapshot) restoreFilters(filterSnapshot);
    filterOpen = false;
    filterSnapshot = null;
    if (mode === 'library') { layout.collapsed = true; saveLayout(); }
    else modeCollapsed.set(mode, true);
    applyLayout();
    if (restoreFocus && filterReturnFocus?.isConnected) filterReturnFocus.focus({ preventScroll: true });
    filterReturnFocus = null;
  }

  function applyLayout() {
    const app = document.querySelector('.app');
    const panelWidth = mode === 'graph' ? layout.graphWidth : layout.listWidth;
    document.documentElement.style.setProperty('--list-width', panelWidth + '%');
    const isFilterOpen = filterOpen || (mode === 'library' && !layout.collapsed);
    filterOpen = isFilterOpen;
    app.classList.toggle('sidebar-collapsed', !isFilterOpen);
    app.classList.toggle('filter-drawer-open', isFilterOpen);
    app.classList.toggle('mobile-filters-open', isFilterOpen);
    $('filterBackdrop').hidden = !isFilterOpen;
    app.classList.toggle('workspace-expanded', layout.expanded);
    app.classList.toggle('graph-full', mode === 'graph' && !graphSplit && !graphDrawerOpen);
    app.classList.toggle('graph-split', mode === 'graph' && graphSplit);
    app.classList.toggle('graph-inspector', mode === 'graph' && !graphSplit && graphDrawerOpen);
    $('sidebarToggle').setAttribute('aria-expanded', String(isFilterOpen));
    $('graphInspector').setAttribute('aria-pressed', String(graphDrawerOpen));
    $('graphSplitToggle').setAttribute('aria-pressed', String(graphSplit));
    $('panelResizer').setAttribute('aria-valuemax', String(mode === 'graph' ? 90 : 65));
    $('expandWorkspace').setAttribute('aria-pressed', String(layout.expanded));
    $('expandWorkspace').textContent = layout.expanded ? 'Thu về' : 'Mở rộng';
    $('panelResizer').setAttribute('aria-valuenow', String(panelWidth));
    $('panelResizer').setAttribute('aria-label', mode === 'graph' ? 'Độ rộng đồ thị' : 'Độ rộng danh sách Kanji');
  }

  function capture() {
    views.set(mode, {
      selectedId: selected?.id || null,
      focus: document.activeElement,
      scroll: Object.fromEntries(scrollIds.map(id => [id, $(id)?.scrollTop || 0])),
    });
    if (mode === 'library' || mode === 'focus') libraryId = selected?.id || libraryId;
  }

  function restore(name, { focus = true } = {}) {
    const view = views.get(name);
    if (!view) return;
    const sameChar = view.selectedId && view.selectedId === (selected?.id || null);
    for (const [id, top] of Object.entries(view.scroll)) {
      if (!$(id)) continue;
      if (id === 'detailScroll' && (!sameChar || name === 'focus')) $(id).scrollTop = 0;
      else $(id).scrollTop = top;
    }
    if (focus && view.focus?.isConnected && view.focus.getClientRects().length) view.focus.focus({ preventScroll: true });
  }

  function detail() {
    const sections = [...$('detailScroll').querySelectorAll('[data-detail-section]')];
    for (const el of sections) {
      el.hidden = mode === 'focus'
        ? el.dataset.detailSection !== 'focus'
        : el.dataset.detailSection !== detailTab;
    }
    document.querySelectorAll('[data-detail-tab]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.detailTab === detailTab));
      b.tabIndex = b.dataset.detailTab === detailTab ? 0 : -1;
    });
    $('focusReveal').setAttribute('aria-pressed', String(focusHidden));
    $('focusReveal').textContent = focusHidden ? 'Hiện thông tin' : 'Ẩn thông tin';
    document.querySelector('.detail-panel').classList.toggle('answers-hidden', mode === 'focus' && focusHidden);
    const component = mode === 'graph' && KanjiGraphUI.isComponent();
    const node = component ? KanjiLearning.graph.resolve(KanjiGraphUI.center)?.node : null;
    $('selectionLabel').textContent = component ? `${node?.character || 'Thành phần'}` : selected ? `${selected.character} · ${STATUS_LABELS[statusOf(selected.character)]}` : 'Chi tiết';
    document.querySelector('.detail-panel').classList.toggle('component-selection', component);
    window.KanjiLexiconUI?.mount(selected?.id, detailTab, mode);
  }

  function tab(value) {
    if (!validTab(value)) return;
    detailTab = value;
    detail();
    $('detailScroll').scrollTop = 0;
  }

  function go(next, { fromEngine = false, back = false, focus = true } = {}) {
    if (!modes.includes(next) || switching) return;
    if (next === mode) { if (next === 'library') showList(); return; }
    const started = performance.now();
    capture();
    if (mode === 'practice') window.KanjiPracticeUI?.leave();
    window.KanjiLexiconUI?.closeDrawer?.({ restoreFocus: false });
    filterOpen = false;
    previous = mode;
    if (!back) checkpoint();
    mode = next;
    switching = true;
    try {
      const app = document.querySelector('.app');
      app.dataset.workspace = mode;
      app.classList.remove('explorer-open', 'mobile-filters-open', 'filter-drawer-open');
      $('workspace').classList.toggle('graph-open', mode === 'graph');
      $('workspace').hidden = !['library', 'graph', 'focus'].includes(mode);
      $('graphPanel').classList.toggle('hidden', mode !== 'graph');
      $('explorerPanel').classList.toggle('hidden', mode !== 'explorer');
      $('comparisonDialog').hidden = mode !== 'compare';
      $('handwritingDialog').hidden = mode !== 'handwriting';
      $('practicePanel').hidden = mode !== 'practice';
      $('readingPanel').hidden = mode !== 'reading';
      $('wordLearningPanel').hidden = mode !== 'word';
      for (const b of document.querySelectorAll('[data-workspace]')) b.setAttribute('aria-pressed', String(b.dataset.workspace === mode));
      $('graphToggle').setAttribute('aria-pressed', String(mode === 'graph'));
      $('explorerToggle').setAttribute('aria-pressed', String(mode === 'explorer'));
      if (mode === 'library' || mode === 'focus') {
        if (mode === 'focus' && previous === 'graph' && KanjiGraphUI.center) {
          const resolved = KanjiLearning.graph.resolve(KanjiGraphUI.center)?.node;
          if (resolved?.jlptLevel) { libraryId = resolved.id; selected = resolved; }
        }
        const list = currentList();
        const found = list.find(k => k.id === libraryId) || (mode === 'focus' && allKanji.find(k => k.id === libraryId)) || list[0] || null;
        selected = found;
        libraryId = selected?.id || null;
        renderList();
        renderDetail();
        if (mode === 'focus') $('detailScroll').scrollTop = 0;
      }
      if (!fromEngine) {
        if (mode === 'graph') {
          if (!back) graphDrawerOpen = false;
          if (!back && (graphNeedsSync || !KanjiGraphUI.center) && selected?.id && ['library', 'focus'].includes(previous)) {
            graphNeedsSync = false;
            KanjiGraphUI.open(selected.id, { fromShell: true });
          } else {
            KanjiGraphUI.resume();
          }
        }
        if (mode === 'explorer') KanjiExplorerUI.open();
        if (mode === 'compare') KanjiLearningUI.resume();
        if (mode === 'handwriting') KanjiHandwritingUI.open($('handwritingMode').value, { preserveResult: true });
        if (mode === 'reading' || mode === 'word') window.KanjiLexiconUI?.resume();
        if (mode === 'practice') window.KanjiPracticeUI?.resume();
      } else if (mode === 'graph') {
        graphNeedsSync = false;
      }
      detail();
      applyLayout();
      restore(mode, { focus });
      if (focus && !views.has(mode)) {
        const target = { library: 'charList', graph: 'graphHome', explorer: 'componentQuery', handwriting: 'handwritingCanvas', compare: 'comparisonSearch', focus: 'focusReveal', practice: 'practiceDue', reading: 'readingSentenceSelect' }[mode];
        $(target)?.focus({ preventScroll: true });
      }
      metrics.switches.push({ from: previous, to: mode, ms: performance.now() - started });
    } finally { switching = false; }
  }

  function checkpoint() {
    if (restoringHistory || switching) return;
    trail.push({mode, selectedId:selected?.id, libraryId, detailTab, focusHidden, focus:document.activeElement,
      filters:snapshotFilters(), groupQuery:$('groupSearch').value, showAll:$('showAllCategories').checked,
      graph:window.KanjiGraphUI?.snapshot(), lexical:window.KanjiLexiconUI?.snapshot(),
      scroll:Object.fromEntries(scrollIds.map(id=>[id,$(id)?.scrollTop||0])), mobileDetail, graphDrawerOpen, graphSplit});
    if(trail.length>100)trail.shift();
  }
  function back() {
    const target=trail.pop();
    if(!target){go('library',{back:true});return;}
    restoringHistory=true;
    try {
      libraryId=target.libraryId; detailTab=target.detailTab; focusHidden=target.focusHidden;
      restoreFilters(target.filters); $('groupSearch').value=target.groupQuery; $('showAllCategories').checked=target.showAll;renderClassification();
      go(target.mode,{back:true,fromEngine:true,focus:false});
      selected=allKanji.find(k=>k.id===target.selectedId)||null;
      libraryId=target.libraryId; graphDrawerOpen=target.graphDrawerOpen;graphSplit=target.graphSplit;
      mobileDetail=target.mobileDetail;document.querySelector('.app').classList.toggle('mobile-detail',mobileDetail);
      if(target.mode==='graph')KanjiGraphUI.restore(target.graph);
      else {renderList();renderDetail();}
      window.KanjiLexiconUI?.restore(target.lexical);
      detail();applyLayout();
      for(const [id,top] of Object.entries(target.scroll))if($(id)&&!(id==='graphDna'&&target.mode==='graph'))$(id).scrollTop=top;
      const fallback={library:'charList',focus:'focusReveal',graph:'graphHome',word:'wordLearningContent',reading:'readingSentenceSelect',practice:'practiceDue'}[target.mode];
      if(target.focus?.isConnected&&target.focus.getClientRects().length)target.focus.focus({preventScroll:true});
      else $(fallback)?.focus({preventScroll:true});
    } finally {restoringHistory=false;}
  }
  function openKanji(id) {
    const k=allKanji.find(k=>k.id===id||k.character===id);if(!k)return;
    checkpoint();restoringHistory=true;
    try {graphNeedsSync=true;libraryId=k.id;go('library',{back:true,focus:false});selectChar(k.character);tab('overview');}
    finally {restoringHistory=false;}
  }
  function showList() { mobileDetail = false; document.querySelector('.app').classList.remove('mobile-detail'); window.KanjiLexiconUI?.closeDrawer?.({ restoreFocus: false }); $('charList').focus({ preventScroll: true }); }
  function selectedChanged() {
    if (mode === 'library' || mode === 'focus') {
      if (libraryId !== selected?.id) graphNeedsSync = true;
      libraryId = selected?.id;
    }
    mobileDetail = true;
    document.querySelector('.app').classList.add('mobile-detail');
    detail();
  }
  function setGraphDrawer(open) {
    if (mode !== 'graph' || graphSplit) return;
    graphDrawerOpen = Boolean(open);
    $('mobileList').textContent = graphDrawerOpen ? '← Đồ thị' : '← Danh sách';
    applyLayout();
  }

  // Graph inspector drawer & split view
  $('graphInspector').addEventListener('click', () => {
    if (graphSplit) { graphSplit = false; graphDrawerOpen = false; }
    else graphDrawerOpen = !graphDrawerOpen;
    $('mobileList').textContent = graphDrawerOpen ? '← Đồ thị' : '← Danh sách';
    applyLayout();
    if (graphDrawerOpen) $('detailScroll').focus({ preventScroll: true });
  });
  $('graphSplitToggle').addEventListener('click', () => {
    graphSplit = !graphSplit;
    if (graphSplit) graphDrawerOpen = false;
    applyLayout();
  });
  $('mobileList').addEventListener('click', () => {
    if (mode === 'graph') { graphDrawerOpen = false; $('mobileList').textContent = '← Danh sách'; applyLayout(); }
    else showList();
  });

  // Filter Drawer controls + focus trap
  $('sidebarToggle').addEventListener('click', () => {
    if (filterOpen) closeFilterDrawer();
    else openFilterDrawer();
  });
  $('filterBackdrop').addEventListener('click', () => closeFilterDrawer());
  $('filterClose').addEventListener('click', () => closeFilterDrawer());
  $('filterApply').addEventListener('click', () => closeFilterDrawer());
  $('filterCancel').addEventListener('click', () => closeFilterDrawer({ cancel: true }));
  $('librarySidebar').addEventListener('keydown', e => {
    if (!filterOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFilterDrawer(); return; }
    if (e.key === 'Tab') {
      const focusable = [...$('librarySidebar').querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),summary')].filter(el => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  document.querySelector('.workspace-nav').addEventListener('click', e => { const b = e.target.closest('[data-workspace]'); if (b) {go(b.dataset.workspace);if(matchMedia('(max-width:650px)').matches)$('workspaceMore').open=false;} });
  const mobileNav=matchMedia('(max-width:650px)');
  const syncMore=()=>{$('workspaceMore').open=!mobileNav.matches};mobileNav.addEventListener('change',syncMore);syncMore();
  $('workspaceReturn').addEventListener('click', back);
  window.addEventListener('resize', applyLayout);
  $('expandWorkspace').addEventListener('click', () => { layout.expanded = !layout.expanded; applyLayout(); saveLayout(); });
  $('resetLayout').addEventListener('click', () => {
    layout = { ...defaults };
    modeCollapsed.clear();
    filterOpen = false;
    graphDrawerOpen = false;
    graphSplit = false;
    applyLayout();
    saveLayout();
    toast('Đã khôi phục bố cục mặc định.');
  });

  $('detailTabs').addEventListener('click', e => { const b = e.target.closest('[data-detail-tab]'); if (b) tab(b.dataset.detailTab); });
  $('detailTabs').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const buttons = [...$('detailTabs').querySelectorAll('button')], i = buttons.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    tab(buttons[next].dataset.detailTab);
    buttons[next].focus();
  });
  $('focusReveal').addEventListener('click', () => { focusHidden = !focusHidden; detail(); });
  $('focusGraph').addEventListener('click', () => KanjiGraphUI.open(mode === 'graph' ? KanjiGraphUI.center : selected?.id));
  $('focusCompare').addEventListener('click', () => KanjiLearningUI.open([mode === 'graph' ? KanjiGraphUI.center : selected?.id]));

  $('searchInput').addEventListener('focus', () => { if (mode !== 'library') go('library', { focus: false }); $('searchInput').focus({ preventScroll: true }); });
  $('searchInput').addEventListener('input', () => { if (mode !== 'library') go('library', { focus: false }); });

  let resizing = false;
  function width(value) { layout[mode === 'graph' ? 'graphWidth' : 'listWidth'] = Math.round(Math.min(mode === 'graph' ? 90 : 65, Math.max(28, value))); applyLayout(); }
  $('panelResizer').addEventListener('pointerdown', e => { resizing = true; $('panelResizer').setPointerCapture(e.pointerId); e.preventDefault(); });
  $('panelResizer').addEventListener('pointermove', e => { if (resizing) { const r = $('workspace').getBoundingClientRect(); width((e.clientX - r.left) / r.width * 100); } });
  for (const type of ['pointerup', 'pointercancel']) $('panelResizer').addEventListener(type, () => { if (resizing) { resizing = false; saveLayout(); } });
  $('panelResizer').addEventListener('keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      width(e.key === 'Home' ? 28 : e.key === 'End' ? (mode === 'graph' ? 90 : 65) : (mode === 'graph' ? layout.graphWidth : layout.listWidth) + (e.key === 'ArrowLeft' ? -2 : 2));
      saveLayout();
    }
  });

  let helpFocus = null;
  function help() { helpFocus = document.activeElement; $('shortcutDialog').showModal(); $('shortcutClose').focus(); }
  function closeHelp() { $('shortcutDialog').close(); helpFocus?.focus(); }
  $('shortcutHelp').addEventListener('click', help);
  $('shortcutClose').addEventListener('click', closeHelp);
  $('shortcutDialog').addEventListener('cancel', e => { e.preventDefault(); closeHelp(); });
  $('shortcutDialog').addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); $('shortcutClose').focus(); } });

  document.addEventListener('compositionstart', () => { composing = true; });
  document.addEventListener('compositionend', () => { composing = false; });
  document.addEventListener('keydown', e => {
    if (composing || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')) return;
    if ($('shortcutDialog').open || $('aboutDialog')?.open) return;
    if ($('flashModal').classList.contains('open')) {
      if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); if (!flashRevealed) revealFlash(); }
      return;
    }
    if (e.key === 'Escape') {
      if (!$('wordDetailDrawer').hidden) { e.preventDefault(); window.KanjiLexiconUI?.closeDrawer?.(); return; }
      if (filterOpen) { e.preventDefault(); closeFilterDrawer(); return; }
      if (mode === 'graph' && graphDrawerOpen) { e.preventDefault(); graphDrawerOpen = false; applyLayout(); return; }
      if(mode==='explorer'&&(!$('componentPicker').hidden||!$('radicalPickerModal').hidden))return;
      if (mode !== 'library') { e.preventDefault(); back(); return; }
    }
    if (e.key === '/') { e.preventDefault(); $('searchInput').focus(); return; }
    if (e.key === '?') { e.preventDefault(); help(); return; }
    if (e.target.closest('button,a,summary,[role=button],[role=separator]')) return;
    const quick = { f: 'focus', c: 'compare', r: 'reading' };
    if(mode==='practice'&&!$('practiceSession').hidden&&(/^[1-4]$/.test(e.key)||e.code==='Space'))return;
    if (/^[1-7]$/.test(e.key)) { e.preventDefault(); go(modes[Number(e.key) - 1]); return; }
    if (quick[e.key.toLowerCase()]) { e.preventDefault(); go(quick[e.key.toLowerCase()]); return; }
    if (['library', 'focus'].includes(mode) && ['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1); }
    else if (['library', 'focus'].includes(mode) && e.code === 'Space' && selected) { e.preventDefault(); setStatus(selected.character, statusOf(selected.character) === 'mastered' ? 'new' : 'mastered'); }
  }, true);

  new MutationObserver(() => {
    const open = $('flashModal').classList.contains('open');
    document.querySelector('.app').inert = open;
  }).observe($('flashModal'), { attributes: true, attributeFilter: ['class'] });
  $('flashModal').addEventListener('keydown', e => { if (e.isComposing || composing) e.stopImmediatePropagation(); });

  document.querySelector('.app').dataset.workspace = mode;
  renderDetail();
  applyLayout();
  detail();

  return {
    go, back, checkpoint, openKanji, tab, detail, selectedChanged, showList, openFilterDrawer, closeFilterDrawer, setGraphDrawer, metrics,
    get mode() { return mode; },
    get previous() { return previous; },
    get filterOpen() { return filterOpen; },
    get graphDrawerOpen() { return graphDrawerOpen; },
    get graphSplit() { return graphSplit; },
    get state() {
      return {
        mode, libraryId, selectedCanonical: selected?.id || null, occurrence: KanjiGraphUI.center,
        libraryFilters: classificationFilters(), query: searchQuery, explorerCriteria: KanjiExplorerUI.criteria,
        graphHistory: KanjiGraphUI.getHistory(), comparison: KanjiLearningUI.ids, detailTab, focusHidden,
        mobileDetail, layout: { ...layout }, theme, strokes: KanjiHandwritingUI.strokes, recognition: KanjiHandwritingUI.result,
      };
    },
  };
})();
