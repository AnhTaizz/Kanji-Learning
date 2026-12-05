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
    return [...spelling].map(ch => kanjiByChar.has(ch) ? `<button class="word-glyph-link${ch===targetChar?' kanji-hit':''}" data-reading-kanji="${esc(ch)}" aria-label="Học Kanji ${esc(ch)}">${esc(ch)}</button>` : esc(ch)).join('');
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

  function cards(rows, targetKanjiId = null, primaryOnly = true) {
    const targetChar = targetKanjiId ? kanjiById.get(targetKanjiId)?.character : null;
    const translated = rows.filter(r => r.meaningVi?.length);
    const untranslated = rows.filter(r => !r.meaningVi?.length);

    const rowHtml = r => {
      const wl = engine.wordLearning(r.form.id);
      const hvText = wl?.hanViet || '';
      return `<article class="lexical-word compact-word-row" data-lexical-form="${esc(r.form.id)}"><div class="word-row-top"><strong lang="ja">${highlightSpelling(r.form.spelling, targetChar)}</strong><span class="kana" lang="ja">${highlightKana(r.form.id, r.form.reading, targetKanjiId)}</span>${hvText ? `<span class="lexical-hanviet">${esc(hvText)}</span>` : ''}</div><div class="word-row-bottom"><button class="word-open" data-open-lexical="${esc(r.form.id)}" aria-label="Học từ ${esc(r.form.spelling)}">${esc((primaryOnly?r.meaningVi.slice(0,1):r.meaningVi).join('; ') || 'Chưa có nghĩa Việt')} <span aria-hidden="true">→</span></button></div></article>`;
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
    const target = mode === 'focus' ? $('focusOverviewWords') : $('kanjiOverviewWords');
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
    const rows = engine.overview(id, { reading: overviewReading, limit: mode === 'focus' ? 4 : 5 });
    target.innerHTML = `<div class="section-head"><h3>${overviewReading ? 'Từ có âm ' + esc(overviewReading) : 'Từ vựng tiêu biểu'}</h3><div class="section-head-actions">${overviewReading ? '<button class="btn" data-overview-clear>Bỏ lọc âm</button>' : ''}${mode !== 'focus' ? '<button class="btn" data-overview-all>Xem thêm</button>' : ''}</div></div>${rows.length ? cards(rows, id, mode==='focus') : '<p class="lexical-gap">Chưa có từ phù hợp cho âm này.</p>'}`;
  }

  function mapHtml(id) {
    const map = engine.readingMap(id);
    if (!map) return '';
    return `<details class="reading-map"><summary>Cách đọc theo từng từ (${map.readings.reduce((s, r) => s + r.examples.length, 0)} liên kết)</summary>${map.readings.filter(r => r.examples.length).map(r => `<div class="reading-map-group"><strong>${r.kind} · <span lang="ja">${esc(r.reading)}</span></strong><div class="learning-chips">${r.examples.slice(0, 6).map(e => `<button class="btn" data-open-lexical="${esc(e.combinationId)}"><span lang="ja">${esc(e.spelling)}（${esc(e.reading)}）</span></button>`).join('')}</div></div>`).join('')}${map.unresolved.length ? `<div class="reading-map-group"><strong>Học kana cả từ (${map.unresolved.length})</strong><div class="learning-chips">${map.unresolved.slice(0, 8).map(r => `<button class="btn" data-open-lexical="${esc(r.combinationId)}">${esc(r.spelling)}（${esc(r.reading)}）</button>`).join('')}</div></div>` : ''}</details>`;
  }

  function mount(id, tab, mode) {
    if (mode !== 'graph' && selected && $('detailScroll')?.querySelector('.graph-component-head')) {
      renderDetail();
      return;
    }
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
    return `<section class="word-bridge"><p class="word-hanviet"><b>Hán Việt từng chữ:</b> ${esc(model.hanViet || 'Chưa đủ Hán Việt từng chữ')}</p>${model.actualVietnamese?`<p>Từ Hán Việt trong tiếng Việt: <b>${esc(model.actualVietnamese)}</b></p>`:''}<div class="word-parts">${model.parts.map(p => p.kanjiId
      ? `<button class="word-part" data-word-part="${esc(p.kanjiId)}" data-part-slot="${esc(targetSlotId)}"><strong lang="ja">${esc(p.character)}</strong><span>${esc(p.hanViet || '—')}</span>${p.dictionaryReading ? `<span lang="ja" class="part-kana">${esc(/^[ァ-ヺー]+$/.test(p.dictionaryReading) ? p.surfaceReading.replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 96)) : p.surfaceReading)}</span>${p.dictionaryReading.includes('.') || p.dictionaryReading.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 96)) !== p.surfaceReading ? `<small>Âm gốc: ${esc(p.dictionaryReading)}</small>` : ''}` : '<small>Học cả từ</small>'}</button>`
      : p.isKana ? `<span class="word-okurigana" lang="ja">${esc(p.character)}</span>` : `<span class="word-part-gap">${esc(p.character)}</span>`).join('')}</div><div id="${esc(targetSlotId)}" aria-live="polite"></div></section>`;
  }

  function wordDetailHtml(id, slotId) {
    const row = engine.form(id);
    if (!row) return '<p>Chọn từ để xem chi tiết.</p>';
    const { form: c, senses } = row;
    const examples = engine.sentences({ combinationId: c.id });
    const senseHtml=(s,i)=>`<section class="sense">${senses.length>1||posVi(s.pos)?`<small>${senses.length>1?'Nghĩa '+(i+1):''}${posVi(s.pos)?(senses.length>1?' · ':'')+esc(posVi(s.pos)):''}</small>`:''}<p>${esc(s.meaningVi.join('; ')||'Chưa có nghĩa Việt')}</p></section>`;
    return `<h3 class="word-title" lang="ja">${highlightSpelling(c.spelling)}</h3><p class="word-kana" lang="ja">${esc(c.reading)}</p><p class="hint">Cách đọc cả từ${c.alignmentStatus === 'unresolved' ? ' · chưa tách theo từng chữ' : ''}</p>${senses.slice(0,1).map(senseHtml).join('')}${senses.length>1?`<details class="word-more-senses"><summary>${senses.length-1} nghĩa khác</summary>${senses.slice(1).map((s,i)=>senseHtml(s,i+1)).join('')}</details>`:''}${wordBridgeHtml(c.id, slotId)}${examples.length ? `<h4>Câu ví dụ</h4>${examples.slice(0, 4).map(s => `<article class="word-example"><p lang="ja">${charHtml(s.text)}</p><p>${esc(s.meaningVi)}</p><button class="btn" data-open-sentence="${esc(s.id)}">Đọc câu</button></article>`).join('')}` : ''}`;
  }

  function renderInspector() {
    const row = wordId && engine.form(wordId);
    if (!row) { $('lexicalInspector').innerHTML = '<p class="hint">Chọn từ trong câu hoặc ô tìm kiếm để xem chi tiết.</p>'; return; }
    if ($('lexicalInspector').dataset.form === wordId) return;
    $('lexicalInspector').dataset.form = wordId;
    $('lexicalInspector').scrollTop = 0;
    $('lexicalInspector').innerHTML = wordDetailHtml(wordId, 'wordPartWords');
  }

  // Legacy callers share the same full workspace; there is one navigation stack.
  function openDrawer(id) { openWord(id); }
  function closeDrawer() {
    $('wordDrawerBackdrop').hidden=true;$('wordDetailDrawer').hidden=true;
  }
  function renderWord() {
    if(!wordId||!engine.form(wordId))return;
    $('wordLearningContent').innerHTML='<div class="word-study-grid"><section class="word-main">'+wordDetailHtml(wordId,'workspaceWordParts')+'</section>'+relatedHtml(wordId)+'</div>';
  }
  function relatedHtml(id) {
    const model=engine.wordLearning(id),seen=new Set([id]),rows=[];
    for(const part of model.parts.filter(p=>p.kanjiId))for(const row of engine.search({kanjiId:part.kanjiId,limit:8}).rows)if(!seen.has(row.form.id)){seen.add(row.form.id);rows.push(row);}
    return rows.length?'<section class="word-related"><h3>Từ cùng Kanji</h3>'+cards(rows.slice(0,12))+'</section>':'';
  }

  function deconjHtml(deconjugated) {
    if (!deconjugated?.length) return '';
    return `<p class="deconjugation-note">Đã tách thể chia: ${deconjugated.slice(0, 3).map(d => `「${esc(d.surface)}」 → <b lang="ja">${esc(d.base)}</b> (${esc(d.reason)})`).join(' · ')}</p>`;
  }

  function renderSearch() {
    if (!wordQuery.trim()) {
      $('readingSearchResults').innerHTML = '<p class="lexical-gap">Nhập từ, thể chia, kana hoặc nghĩa Việt để tra.</p>';
      $('readingSearchCount').textContent = '';
      $('readingSearchPrevious').disabled = true;
      $('readingSearchNext').disabled = true;
      return;
    }
    const r = engine.search({ query: wordQuery, offset: wordPage * 12, limit: 12 });
    $('readingSearchResults').innerHTML = deconjHtml(r.deconjugated) + cards(r.rows);
    $('readingSearchCount').textContent = `${r.total} từ · trang ${wordPage + 1}`;
    $('readingSearchPrevious').disabled = !wordPage;
    $('readingSearchNext').disabled = (wordPage + 1) * 12 >= r.total;
  }

  function openSearch(query) {
    wordQuery = String(query ?? '').trim();
    wordPage = 0;
    if ($('readingWordQuery')) $('readingWordQuery').value = wordQuery;
    KanjiWorkspace.checkpoint();
    KanjiWorkspace.go('reading', { fromEngine: true, back: true });
    if (!$('readingSentence').children.length) renderSentence();
    renderSearch();
    $('readingSearchResults')?.scrollIntoView({ block: 'nearest' });
  }

  function renderQuickSearch(query, kanjiCount = 0) {
    const host = $('quickWordResults');
    if (!host) return;
    const raw = String(query ?? '').trim();
    if (!raw) {
      host.hidden = true;
      host.replaceChildren();
      return;
    }
    const limit = kanjiCount === 0 ? 8 : 4;
    const r = engine.search({ query: raw, limit });
    if (!r.total) {
      host.hidden = true;
      host.replaceChildren();
      return;
    }
    host.hidden = false;
    host.classList.toggle('expanded-quick', kanjiCount === 0);
    host.innerHTML = `<div class="quick-word-head"><strong>Từ điển (${r.total} từ)</strong><button type="button" class="btn" id="quickWordViewAll">Xem tất cả →</button></div>${deconjHtml(r.deconjugated)}${cards(r.rows, null, true)}`;
  }

  function openWord(id) {
    if(!engine.form(id)){toast('Chưa tìm thấy từ này.');return;}
    if(KanjiWorkspace.mode==='word'&&wordId===id)return;
    KanjiWorkspace.checkpoint();wordId=id;
    KanjiWorkspace.go('word',{fromEngine:true,back:true,focus:false});
    closeDrawer();renderWord();renderInspector();
    $('wordLearningContent').scrollTop=0;
    $('wordLearningContent').focus({preventScroll:true});
  }

  function openSentence(id) {
    if (!dataset.lexicon.sentences.some(s => s.id === id)) return;
    closeDrawer({ restoreFocus: false });
    KanjiWorkspace.checkpoint();sentenceId = id;
    KanjiWorkspace.go('reading', { fromEngine: true, back:true });
    renderSentence();
    if (!$('readingSearchResults').children.length) renderSearch();
    $('readingPanel').scrollTop = 0;
  }

  function resume() {
    if(KanjiWorkspace.mode==='word'){renderWord();return;}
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
    const part=e.target.closest('[data-word-part]');
    if(part){KanjiWorkspace.openKanji(part.dataset.wordPart);return;}
    const ch=e.target.closest('[data-reading-kanji],[data-select-kanji-drawer]');
    if(ch){KanjiWorkspace.openKanji(ch.dataset.readingKanji||ch.dataset.selectKanjiDrawer);return;}
    const word=e.target.closest('[data-open-lexical],[data-lexical-form]');
    if(word){openWord(word.dataset.openLexical||word.dataset.lexicalForm);return;}

    const sentence = e.target.closest('[data-open-sentence]');
    if (sentence) openSentence(sentence.dataset.openSentence);
  });

  document.addEventListener('input', e => { if (e.target.id === 'kanjiWordQuery') { const s = perKanji.get(currentKanji); s.query = e.target.value; s.page = 0; renderKanjiWords(); } });
  document.addEventListener('change', e => { if (e.target.id === 'kanjiWordTranslated') { const s = perKanji.get(currentKanji); s.translatedOnly = e.target.checked; s.page = 0; renderKanjiWords(); } });
  document.addEventListener('click', e => { if (['kanjiWordPrevious', 'kanjiWordNext'].includes(e.target.id)) { const s = perKanji.get(currentKanji); s.page += e.target.id === 'kanjiWordNext' ? 1 : -1; renderKanjiWords(); } });

  $('wordLearningBack').addEventListener('click',()=>KanjiWorkspace.back());
  $('readingBack').addEventListener('click', () => KanjiWorkspace.back());
  $('readingPrevious').addEventListener('click', () => moveSentence(-1));
  $('readingNext').addEventListener('click', () => moveSentence(1));
  $('readingSentenceSelect').addEventListener('change', e => { sentenceId = e.target.value; renderSentence(); });
  $('readingRuby').addEventListener('click', () => { showRuby = !showRuby; renderSentence(); });
  $('readingTranslation').addEventListener('click', () => { showTranslation = !showTranslation; renderSentence(); });
  $('readingWordSearch').addEventListener('click', () => { wordQuery = $('readingWordQuery').value; wordPage = 0; renderSearch(); });
  $('readingHandwritingBtn')?.addEventListener('click', () => window.KanjiHandwritingUI?.open('word'));
  document.addEventListener('click', e => { if (e.target.closest('#quickWordViewAll')) openSearch($('searchInput')?.value || ''); });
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
    engine, mount, openWord, openDrawer, closeDrawer, openSentence, openSearch, renderQuickSearch, resume, exportReview,
    snapshot:()=>({wordId,sentenceId,wordPage,wordQuery,showRuby,showTranslation,pasted,overviewReading,overviewKanji,perKanji:[...perKanji].map(([id,state])=>[id,{...state}])}),
    restore(s){if(!s)return;({wordId,sentenceId,wordPage,wordQuery,showRuby,showTranslation,pasted,overviewReading,overviewKanji}=s);perKanji.clear();for(const [id,state] of s.perKanji)perKanji.set(id,{...state});$('readingWordQuery').value=wordQuery;$('readingPasteInput').value=pasted;$('readingPastePreview').innerHTML=charHtml(pasted);renderSentence();renderSearch();renderInspector();renderWord();
      for(const id of ['kanjiOverviewWords','focusOverviewWords','kanjiLexicalMount'])if($(id)){$(id).removeAttribute('data-view');$(id).removeAttribute('data-kanji');}KanjiWorkspace.detail();},
    get state() { return { wordId, sentenceId, wordPage, wordQuery, showRuby, showTranslation, pasted }; },
  };
})();
