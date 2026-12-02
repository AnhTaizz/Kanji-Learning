'use strict';
window.KanjiLexiconUI = (() => {
  const engine = KanjiLexicon.create(dataset);
  const kanjiByChar = new Map(allKanji.map(k => [k.character, k]));
  const kanjiById = new Map(allKanji.map(k => [k.id, k]));
  const perKanji = new Map();
  let currentKanji = null, wordId = null, sentenceId = dataset.lexicon?.sentences[0]?.id || null;
  let wordPage = 0, wordQuery = '', showRuby = true, showTranslation = true, pasted = '';
  let overviewReading = null, overviewKanji = null;
  let drawerHistory = [], drawerReturnFocus = null;

  const posVi = values => {
    const result = [];
    for (const p of values || []) {
      if (p.includes('noun')) result.push('Danh từ');
      if (/verb/.test(p) && !p.includes('adverb')) result.push('Động từ');
      if (p.includes('adjectiv')) result.push('Tính từ');
      if (p.includes('adverb')) result.push('Trạng từ');
      if (p === 'counter') result.push('Lượng từ');
      if (p === 'prefix') result.push('Tiền tố');
      if (p === 'suffix') result.push('Hậu tố');
    }
    return [...new Set(result)].join(' · ') || '';
  };

  function highlightSpelling(spelling, targetChar) {
    if (!targetChar) return esc(spelling);
    return [...spelling].map(ch => ch === targetChar ? `<mark class="kanji-hit">${esc(ch)}</mark>` : esc(ch)).join('');
  }

  function highlightKana(formId, reading, targetKanjiId) {
    if (!targetKanjiId) return esc(reading);
    const model = engine.wordLearning(formId);
    if (!model?.parts?.length) return esc(reading);
    // Only highlight kana when ALL parts have verified/okurigana surface strings that concatenate exactly to reading!
    const segments = [];
    let built = '';
    for (const p of model.parts) {
      if (p.isKana) {
        segments.push({ text: p.character, hit: false });
        built += p.character;
      } else if (p.kanjiId && p.dictionaryReading && p.surfaceReading) {
        segments.push({ text: p.surfaceReading, hit: p.kanjiId === targetKanjiId });
        built += p.surfaceReading;
      } else {
        // Unresolved part (e.g. 今日, 大人, 明日) -> NEVER guess or highlight partial kana!
        return esc(reading);
      }
    }
    const toHira = s => s.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 96));
    if (toHira(built) !== toHira(reading)) return esc(reading);
    return segments.map(seg => seg.hit ? `<mark class="kana-hit">${esc(seg.text)}</mark>` : esc(seg.text)).join('');
  }

  function cards(rows, targetKanjiId = null) {
    const targetChar = targetKanjiId ? kanjiById.get(targetKanjiId)?.character : null;
    const translated = rows.filter(r => r.meaningVi?.length);
    const untranslated = rows.filter(r => !r.meaningVi?.length);

    const rowHtml = r => {
      const wl = engine.wordLearning(r.form.id);
      const hvText = wl?.hanViet || '';
      const pos = posVi(r.senses[0]?.pos);
      return `<button class="lexical-word compact-word-row" data-open-lexical="${esc(r.form.id)}"><div class="word-row-top"><strong lang="ja">${highlightSpelling(r.form.spelling, targetChar)}</strong><span class="kana" lang="ja">${highlightKana(r.form.id, r.form.reading, targetKanjiId)}</span>${hvText ? `<span class="lexical-hanviet">${esc(hvText)}</span>` : ''}</div><div class="word-row-bottom"><p>${esc(r.meaningVi.join('; ') || 'Chưa có nghĩa Việt')}</p>${pos ? `<small>${esc(pos)}</small>` : ''}</div></button>`;
    };

    if (!translated.length) {
      return '<div class="lexical-word-list">' + rows.map(rowHtml).join('') + '</div>';
    }
    let html = '<div class="lexical-word-list">' + translated.map(rowHtml).join('') + '</div>';
    if (untranslated.length) {
      html += `<details class="untranslated-words"><summary>Xem thêm ${untranslated.length} từ chưa có nghĩa Việt</summary><div class="lexical-word-list">${untranslated.map(rowHtml).join('')}</div></details>`;
    }
    return html;
  }

  function mountOverview(id, tab, mode) {
    if (!id || !['library', 'graph', 'focus'].includes(mode)) return;
    const target = $('kanjiOverviewWords');
    if (!target) return;
    if (overviewKanji !== id) { overviewKanji = id; overviewReading = null; }
    for (const b of document.querySelectorAll('[data-reading-filter]')) {
      const n = engine.readingExamples(id, b.dataset.readingFilter).length;
      b.disabled = !n;
      b.title = n ? `Xem từ có âm ${b.dataset.readingFilter}` : 'Chưa có từ đối chiếu cho âm này';
      b.setAttribute('aria-pressed', String(overviewReading === b.dataset.readingFilter));
    }
    if (tab !== 'overview' && mode !== 'focus') return;
    const key = id + '|' + (overviewReading || '') + '|' + mode;
    if (target.dataset.view === key) return;
    target.dataset.view = key;
    const rows = engine.overview(id, { reading: overviewReading, limit: mode === 'focus' ? 3 : 5 });
    target.innerHTML = `<div class="section-head"><h3>${overviewReading ? 'Từ có âm ' + esc(overviewReading) : 'Từ vựng tiêu biểu'}</h3><div class="section-head-actions">${overviewReading ? '<button class="btn" data-overview-clear>Bỏ lọc âm</button>' : ''}<button class="btn" data-overview-all>Xem thêm</button></div></div>${rows.length ? cards(rows, id) : '<p class="lexical-gap">Chưa có từ phù hợp cho âm này.</p>'}`;
  }

  function mapHtml(id) {
    const map = engine.readingMap(id);
    if (!map) return '';
    return `<details class="reading-map"><summary>Cách đọc theo từng từ (${map.readings.reduce((s, r) => s + r.examples.length, 0)} liên kết)</summary>${map.readings.filter(r => r.examples.length).map(r => `<div class="reading-map-group"><strong>${r.kind} · <span lang="ja">${esc(r.reading)}</span></strong><div class="learning-chips">${r.examples.slice(0, 6).map(e => `<button class="btn" data-open-lexical="${esc(e.combinationId)}"><span lang="ja">${esc(e.spelling)}（${esc(e.reading)}）</span></button>`).join('')}</div></div>`).join('')}${map.unresolved.length ? `<div class="reading-map-group"><strong>Học kana cả từ (${map.unresolved.length})</strong><div class="learning-chips">${map.unresolved.slice(0, 8).map(r => `<button class="btn" data-open-lexical="${esc(r.combinationId)}">${esc(r.spelling)}（${esc(r.reading)}）</button>`).join('')}</div></div>` : ''}</details>`;
  }

  function mount(id, tab, mode) {
    mountOverview(id, tab, mode);
    if (tab !== 'bridge' || !['library', 'graph'].includes(mode) || !id) return;
    const target = $('kanjiLexicalMount');
    if (!target || target.dataset.kanji === id) return;
    currentKanji = id;
    target.dataset.kanji = id;
    if (!perKanji.has(id)) perKanji.set(id, { query: '', page: 0, translatedOnly: false });
    const state = perKanji.get(id);
    target.innerHTML = `<div class="lexical-tools"><input id="kanjiWordQuery" type="search" value="${esc(state.query)}" placeholder="Tìm từ, kana hoặc nghĩa Việt…" aria-label="Tìm trong các từ của chữ này"><label><input id="kanjiWordTranslated" type="checkbox"${state.translatedOnly ? ' checked' : ''}> Chỉ có nghĩa Việt</label></div><div id="kanjiWordResults"></div><div class="lexical-pagination"><button class="btn" id="kanjiWordPrevious">Trước</button><span id="kanjiWordCount" role="status"></span><button class="btn" id="kanjiWordNext">Tiếp</button></div>${mapHtml(id)}${engine.sentences({ kanjiId: id }).length ? `<h3>Câu ví dụ</h3><div>${engine.sentences({ kanjiId: id }).slice(0, 3).map(s => `<div class="lexical-sentence-preview"><p lang="ja">${esc(s.text)}</p><p>${esc(s.meaningVi)}</p><button class="btn" data-open-sentence="${esc(s.id)}">Đọc câu</button></div>`).join('')}</div>` : ''}`;
    renderKanjiWords();
  }

  function renderKanjiWords() {
    if (!currentKanji || !$('kanjiWordResults')) return;
    const s = perKanji.get(currentKanji);
    const result = engine.search({ kanjiId: currentKanji, query: s.query, translatedOnly: s.translatedOnly, offset: s.page * 12, limit: 12 });
    $('kanjiWordResults').innerHTML = result.rows.length ? cards(result.rows, currentKanji) : '<p class="lexical-gap">Chưa có từ phù hợp với bộ lọc.</p>';
    $('kanjiWordCount').textContent = `${result.total} từ · trang ${s.page + 1}`;
    $('kanjiWordPrevious').disabled = s.page === 0;
    $('kanjiWordNext').disabled = (s.page + 1) * 12 >= result.total;
  }

  function charHtml(text, activeChar = null) {
    return [...text].map(ch => kanjiByChar.has(ch)
      ? `<button class="reading-kanji${ch === activeChar ? ' active' : ''}" data-reading-kanji="${esc(ch)}" aria-label="Tra Kanji ${esc(ch)}">${esc(ch)}</button>`
      : esc(ch)).join('');
  }

  function sentenceHtml(s) {
    let pos = 0, result = '';
    const chars = [...s.text];
    for (const t of [...s.targets].sort((a, b) => a.start - b.start)) {
      result += charHtml(chars.slice(pos, t.start).join(''));
      const spelling = charHtml(t.surface);
      const active = t.combinationId === wordId ? ' reading-target-active' : '';
      result += `<span class="reading-target${active}">${showRuby ? `<ruby>${spelling}<rt>${esc(t.reading)}</rt></ruby>` : spelling}</span>`;
      pos = t.end;
    }
    return result + charHtml(chars.slice(pos).join(''));
  }

  function renderSentence() {
    const key = [sentenceId, showRuby, showTranslation, wordId].join('|');
    if ($('readingSentence').dataset.view === key) return;
    $('readingSentence').dataset.view = key;
    const sentences = dataset.lexicon?.sentences || [];
    const s = sentences.find(s => s.id === sentenceId);
    $('readingSentenceSelect').innerHTML = sentences.map((s, i) => `<option value="${esc(s.id)}"${s.id === sentenceId ? ' selected' : ''}>${i + 1}. ${esc(s.text)}</option>`).join('');
    $('readingRuby').setAttribute('aria-pressed', String(showRuby));
    $('readingTranslation').setAttribute('aria-pressed', String(showTranslation));
    if (!s) { $('readingSentence').innerHTML = '<p>Chưa có câu ví dụ.</p>'; return; }
    $('readingSentence').innerHTML = `<div class="reading-japanese" lang="ja">${sentenceHtml(s)}</div>${showTranslation ? `<p class="reading-translation">${esc(s.meaningVi)}</p>` : ''}<div class="learning-chips">${s.targets.map(t => `<button class="btn${t.combinationId === wordId ? ' active' : ''}" data-open-lexical="${esc(t.combinationId)}">Tra ${esc(t.surface)}</button>`).join('')}</div>`;
  }

  function wordBridgeHtml(id, targetSlotId = 'wordPartWords') {
    const model = engine.wordLearning(id);
    if (!model) return '';
    return `<section class="word-bridge"><p class="word-hanviet"><b>Hán Việt:</b> ${esc(model.hanViet || 'Chưa đủ Hán Việt từng chữ')}</p><div class="word-parts">${model.parts.map(p => p.kanjiId
      ? `<button class="word-part" data-word-part="${esc(p.kanjiId)}" data-part-slot="${esc(targetSlotId)}"><strong lang="ja">${esc(p.character)}</strong><span>${esc(p.hanViet || '—')}</span>${p.dictionaryReading ? `<span lang="ja" class="part-kana">${esc(/^[ァ-ヺー]+$/.test(p.dictionaryReading) ? p.surfaceReading.replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 96)) : p.surfaceReading)}</span>${p.dictionaryReading.includes('.') || p.dictionaryReading.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 96)) !== p.surfaceReading ? `<small>Âm gốc: ${esc(p.dictionaryReading)}</small>` : ''}` : '<small>Học cả từ</small>'}</button>`
      : p.isKana ? `<span class="word-okurigana" lang="ja">${esc(p.character)}</span>` : `<span class="word-part-gap">${esc(p.character)}</span>`).join('')}</div><div id="${esc(targetSlotId)}" aria-live="polite"></div></section>`;
  }

  function wordDetailHtml(id, slotId) {
    const row = engine.form(id);
    if (!row) return '<p>Chọn từ để xem chi tiết.</p>';
    const { form: c, senses } = row;
    const examples = engine.sentences({ combinationId: c.id });
    return `<h3 lang="ja">${esc(c.spelling)}</h3><p class="word-kana" lang="ja">${esc(c.reading)}</p><p class="hint">Cách đọc cả từ${c.alignmentStatus === 'unresolved' ? ' · chưa tách theo từng chữ' : ''}</p>${senses.map(s => `<section class="sense"><small>Nghĩa ${s.index}${posVi(s.pos) ? ' · ' + esc(posVi(s.pos)) : ''}</small><p>${esc(s.meaningVi.join('; ') || 'Chưa có nghĩa Việt')}</p></section>`).join('')}${wordBridgeHtml(c.id, slotId)}${examples.length ? `<h4>Câu ví dụ</h4>${examples.slice(0, 4).map(s => `<p><button class="btn" data-open-sentence="${esc(s.id)}">${esc(s.text)}</button></p>`).join('')}` : ''}`;
  }

  function renderInspector() {
    const row = wordId && engine.form(wordId);
    if (!row) { $('lexicalInspector').innerHTML = '<p class="hint">Chọn từ trong câu hoặc ô tìm kiếm để xem chi tiết.</p>'; return; }
    if ($('lexicalInspector').dataset.form === wordId) return;
    $('lexicalInspector').dataset.form = wordId;
    $('lexicalInspector').scrollTop = 0;
    $('lexicalInspector').innerHTML = wordDetailHtml(wordId, 'wordPartWords');
  }

  function openDrawer(id, { pushHistory = true } = {}) {
    if (!engine.form(id)) { toast('Chưa tìm thấy từ này.'); return; }
    window.KanjiWorkspace?.closeFilterDrawer?.({ restoreFocus: false });
    if ($('wordDetailDrawer').hidden) {
      drawerReturnFocus = document.activeElement;
      drawerHistory = [];
    } else if (pushHistory && wordId && wordId !== id) {
      drawerHistory.push(wordId);
    }
    wordId = id;
    const row = engine.form(id);
    $('wordDrawerTitle').textContent = row.form.spelling;
    $('wordDrawerBack').hidden = !drawerHistory.length;
    $('wordDrawerBody').innerHTML = wordDetailHtml(id, 'drawerWordPartWords');
    $('wordDrawerBody').scrollTop = 0;
    $('wordDetailDrawer').hidden = false;
    $('wordDrawerBackdrop').hidden = false;
    renderInspector();
    if (KanjiWorkspace.mode === 'reading') renderSentence();
    requestAnimationFrame(() => $('wordDrawerClose')?.focus({ preventScroll: true }));
  }

  function closeDrawer({ restoreFocus = true } = {}) {
    $('wordDrawerBackdrop').hidden = true;
    if ($('wordDetailDrawer').hidden) return;
    $('wordDetailDrawer').hidden = true;
    drawerHistory = [];
    if (restoreFocus && drawerReturnFocus?.isConnected) drawerReturnFocus.focus({ preventScroll: true });
    drawerReturnFocus = null;
  }

  function renderSearch() {
    if (!wordQuery.trim()) {
      $('readingSearchResults').innerHTML = '<p class="lexical-gap">Nhập từ, kana hoặc nghĩa Việt để tra.</p>';
      $('readingSearchCount').textContent = '';
      $('readingSearchPrevious').disabled = true;
      $('readingSearchNext').disabled = true;
      return;
    }
    const r = engine.search({ query: wordQuery, offset: wordPage * 12, limit: 12 });
    $('readingSearchResults').innerHTML = cards(r.rows);
    $('readingSearchCount').textContent = `${r.total} từ · trang ${wordPage + 1}`;
    $('readingSearchPrevious').disabled = !wordPage;
    $('readingSearchNext').disabled = (wordPage + 1) * 12 >= r.total;
  }

  function openWord(id, { drawer = false } = {}) {
    if (!engine.form(id)) { toast('Chưa tìm thấy từ này.'); return; }
    if (drawer) { openDrawer(id); return; }
    wordId = id;
    const examples = engine.sentences({ combinationId: id });
    if (KanjiWorkspace.mode !== 'reading' && examples.length) sentenceId = examples[0].id;
    KanjiWorkspace.go('reading', { fromEngine: true });
    renderSentence();
    renderInspector();
    if (!$('readingSearchResults').children.length) renderSearch();
    if (matchMedia('(max-width:1000px)').matches) {
      const panel = $('readingPanel'), inspector = $('lexicalInspector');
      panel.scrollTop += inspector.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12;
    }
  }

  function openSentence(id) {
    if (!dataset.lexicon.sentences.some(s => s.id === id)) return;
    closeDrawer({ restoreFocus: false });
    sentenceId = id;
    KanjiWorkspace.go('reading', { fromEngine: true });
    renderSentence();
    if (!$('readingSearchResults').children.length) renderSearch();
    $('readingPanel').scrollTop = 0;
  }

  function resume() {
    if (!$('readingSentence').children.length) renderSentence();
    if (!$('readingSearchResults').children.length) renderSearch();
    if (wordId) renderInspector();
  }

  function moveSentence(delta) {
    const rows = dataset.lexicon.sentences;
    if (!rows.length) return;
    const i = rows.findIndex(s => s.id === sentenceId);
    sentenceId = rows[(i + delta + rows.length) % rows.length].id;
    renderSentence();
    $('readingPanel').scrollTop = 0;
  }

  $('wordDrawerClose').addEventListener('click', () => closeDrawer());
  $('wordDrawerBackdrop').addEventListener('click', () => closeDrawer());
  $('wordDrawerBack').addEventListener('click', () => {
    const prev = drawerHistory.pop();
    if (prev) openDrawer(prev, { pushHistory: false });
  });
  $('wordDetailDrawer').addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDrawer(); return; }
    if (e.key === 'Tab') {
      const focusable = [...$('wordDetailDrawer').querySelectorAll('button:not([disabled]),summary')].filter(el => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  document.addEventListener('click', e => {
    const sound = e.target.closest('[data-reading-filter]');
    if (sound && !sound.disabled) {
      overviewReading = overviewReading === sound.dataset.readingFilter ? null : sound.dataset.readingFilter;
      KanjiWorkspace.tab('overview');
      mountOverview(overviewKanji, 'overview', KanjiWorkspace.mode);
      return;
    }
    if (e.target.closest('[data-overview-clear]')) { overviewReading = null; mountOverview(overviewKanji, 'overview', KanjiWorkspace.mode); return; }
    if (e.target.closest('[data-overview-all]')) { KanjiWorkspace.tab('bridge'); return; }
    const part = e.target.closest('[data-word-part]');
    if (part) {
      const k = kanjiById.get(part.dataset.wordPart);
      if (!k) return;
      const rows = engine.overview(k.id).filter(r => r.form.id !== wordId);
      const slot = $(part.dataset.partSlot || 'wordPartWords') || $('wordPartWords');
      if (slot) {
        slot.innerHTML = `<div class="word-part-detail"><h4>${esc(k.character)} · ${esc(k.hanViet || 'Chưa có Hán Việt')} — ${esc(k.shortMeaningVi || 'Chưa có nghĩa Việt')}</h4><div class="learning-chips"><button class="btn" data-select-kanji-drawer="${esc(k.character)}">Xem chi tiết chữ</button><button class="btn" data-reading-kanji="${esc(k.character)}">Mở đồ thị ${esc(k.character)}</button></div>${rows.length ? cards(rows, k.id) : '<p class="lexical-gap">Chưa có từ khác trong dữ liệu.</p>'}</div>`;
      }
      return;
    }
    const selKanji = e.target.closest('[data-select-kanji-drawer]');
    if (selKanji) {
      closeDrawer({ restoreFocus: false });
      selectChar(selKanji.dataset.selectKanjiDrawer);
      KanjiWorkspace.go('library');
      return;
    }
    const ch = e.target.closest('[data-reading-kanji]');
    if (ch) {
      closeDrawer({ restoreFocus: false });
      const k = kanjiByChar.get(ch.dataset.readingKanji);
      if (k) KanjiGraphUI.open(k.id);
      return;
    }
    const word = e.target.closest('[data-open-lexical]');
    if (word) {
      const insideReading = Boolean(word.closest('#readingPanel'));
      const insideDrawer = Boolean(word.closest('#wordDetailDrawer'));
      if (insideDrawer || !insideReading) openDrawer(word.dataset.openLexical);
      else openWord(word.dataset.openLexical);
      return;
    }
    const sentence = e.target.closest('[data-open-sentence]');
    if (sentence) openSentence(sentence.dataset.openSentence);
  });

  document.addEventListener('input', e => { if (e.target.id === 'kanjiWordQuery') { const s = perKanji.get(currentKanji); s.query = e.target.value; s.page = 0; renderKanjiWords(); } });
  document.addEventListener('change', e => { if (e.target.id === 'kanjiWordTranslated') { const s = perKanji.get(currentKanji); s.translatedOnly = e.target.checked; s.page = 0; renderKanjiWords(); } });
  document.addEventListener('click', e => { if (['kanjiWordPrevious', 'kanjiWordNext'].includes(e.target.id)) { const s = perKanji.get(currentKanji); s.page += e.target.id === 'kanjiWordNext' ? 1 : -1; renderKanjiWords(); } });

  $('readingBack').addEventListener('click', () => KanjiWorkspace.back());
  $('readingPrevious').addEventListener('click', () => moveSentence(-1));
  $('readingNext').addEventListener('click', () => moveSentence(1));
  $('readingSentenceSelect').addEventListener('change', e => { sentenceId = e.target.value; renderSentence(); });
  $('readingRuby').addEventListener('click', () => { showRuby = !showRuby; renderSentence(); });
  $('readingTranslation').addEventListener('click', () => { showTranslation = !showTranslation; renderSentence(); });
  $('readingWordSearch').addEventListener('click', () => { wordQuery = $('readingWordQuery').value; wordPage = 0; renderSearch(); });
  $('readingWordQuery').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('readingWordSearch').click(); } });
  $('readingSearchPrevious').addEventListener('click', () => { wordPage--; renderSearch(); });
  $('readingSearchNext').addEventListener('click', () => { wordPage++; renderSearch(); });
  $('readingPasteInput').addEventListener('input', e => { pasted = e.target.value; $('readingPastePreview').innerHTML = charHtml(pasted); });

  function exportReview() {
    const queue = { schemaVersion: 1, sourceVersion: dataset.lexicon.sourceVersion, reviewStatus: 'independent-linguistic-review-pending', kanji: allKanji.filter(k => k.meaningVi.length).map(k => ({ id: k.id, shortMeaningVi: k.shortMeaningVi, meaningNotes: k.meaningNotes })), vocabulary: dataset.lexicon.entries.flatMap(e => e.senses.filter(s => s.meaningVi.length).map(s => ({ entryId: e.id, ...s }))), sentences: dataset.lexicon.sentences };
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(queue, null, 2)], { type: 'application/json' }));
    a.href = url; a.download = 'kanji-phase7-review-queue.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  setTimeout(() => window.KanjiWorkspace?.detail(), 0);
  return {
    engine, mount, openWord, openDrawer, closeDrawer, openSentence, resume, exportReview,
    get state() { return { wordId, sentenceId, wordPage, wordQuery, showRuby, showTranslation, pasted }; },
  };
})();
