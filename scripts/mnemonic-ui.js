'use strict';
window.KanjiMnemonicUI = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const LEVEL_ORDER = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
  const activePinByNode = new Map();
  const expandedRelated = new Set();

  function graph() { return window.KanjiLearning?.graph; }
  function catalog() { return window.KanjiLearningUI?.mnemonicCatalog; }

  function knownNodeIds() {
    const known = new Set();
    for (const k of allKanji) {
      if (statusOf(k.character) === 'mastered') known.add(k.id);
    }
    return known;
  }

  function validateAnchorSpans(item, nodeId, dossier) {
    if (!item || !Array.isArray(item.anchorSpans) || !item.anchorSpans.length || !item.textVi) return null;
    const points = Array.from(item.textVi);
    const occMap = new Map((dossier?.components || []).map(o => [o.occurrenceId, o]));
    const sorted = item.anchorSpans.map((span, idx) => ({ ...span, _idx: idx }))
      .sort((a, b) => a.startCodepoint - b.startCodepoint || a.endCodepoint - b.endCodepoint);
    let cursor = 0;
    for (const span of sorted) {
      if (!Number.isInteger(span.startCodepoint) || !Number.isInteger(span.endCodepoint)) return null;
      if (span.startCodepoint < cursor || span.endCodepoint > points.length || span.startCodepoint >= span.endCodepoint) return null;
      const exactText = points.slice(span.startCodepoint, span.endCodepoint).join('');
      const expected = `${span.conceptVi} (${span.character})`;
      if (exactText !== expected) return null;
      if (span.referenceKind !== 'target') {
        if (!Array.isArray(span.occurrenceIds) || !span.occurrenceIds.length) return null;
        for (const oid of span.occurrenceIds) {
          const occ = occMap.get(oid);
          if (!occ || occ.partial || !occ.strokeIds?.length) return null;
        }
      }
      cursor = span.endCodepoint;
    }
    return { points, spans: sorted, occMap };
  }

  function assignAnchorSlots(spans) {
    let slot = 0;
    const occSlots = new Map();
    const anchoredOccIds = new Set();
    const anchoredSpans = spans.map(span => {
      if (span.referenceKind === 'target') {
        return { ...span, slot: null, text: `${span.conceptVi} (${span.character})` };
      }
      const key = span.occurrenceIds.join('|');
      let assigned = occSlots.get(key);
      if (assigned === undefined) {
        assigned = slot % 6;
        slot++;
        occSlots.set(key, assigned);
      }
      for (const oid of span.occurrenceIds) {
        if (!occSlots.has('occ:' + oid)) occSlots.set('occ:' + oid, assigned);
        anchoredOccIds.add(oid);
      }
      return { ...span, slot: assigned, text: `${span.conceptVi} (${span.character})` };
    });
    return { spans: anchoredSpans, occSlots, anchoredOccIds };
  }

  function renderAnchorMarkup(item, nodeId) {
    const g = graph(), cat = catalog();
    if (!g || !cat || !item) return null;
    const dossier = cat.resolver.dossier(nodeId, { knownNodeIds: knownNodeIds() });
    const checked = validateAnchorSpans(item, nodeId, dossier);
    if (!checked) return null;
    const { points } = checked;
    const { spans, occSlots, anchoredOccIds } = assignAnchorSlots(checked.spans);
    let html = '';
    let cursor = 0;
    for (const span of spans) {
      if (span.startCodepoint > cursor) {
        html += esc(points.slice(cursor, span.startCodepoint).join(''));
      }
      const cls = span.referenceKind === 'target' ? 'mnemonic-anchor is-target' : `mnemonic-anchor m-c${span.slot}`;
      const occAttr = span.occurrenceIds?.length ? ` data-occurrence-ids="${esc(span.occurrenceIds.join(','))}"` : '';
      const slotAttr = span.slot !== null ? ` data-color-slot="${span.slot}"` : '';
      html += `<button type="button" class="${cls}" data-mnemonic-anchor-idx="${span._idx}" data-anchor-kind="${esc(span.referenceKind)}" data-anchor-char="${esc(span.character)}"${occAttr}${slotAttr} aria-pressed="false">${esc(span.text)}</button>`;
      cursor = span.endCodepoint;
    }
    if (cursor < points.length) {
      html += esc(points.slice(cursor).join(''));
    }
    return { html, spans, occSlots, anchoredOccIds, dossier };
  }

  function componentColorSlots(dossier, anchoredInfo) {
    const slots = new Map();
    if (anchoredInfo?.occSlots) {
      for (const [k, v] of anchoredInfo.occSlots.entries()) {
        if (k.startsWith('occ:')) slots.set(k.slice(4), v);
      }
      return slots;
    }
    // Non-anchored / legacy glyphs: color direct non-partial named components cleanly without inventing unassigned parts
    let idx = 0;
    for (const occ of (dossier?.components || [])) {
      if (occ.direct && !occ.partial && occ.character && occ.strokeIds?.length) {
        slots.set(occ.occurrenceId, idx % 6);
        idx++;
      }
    }
    return slots;
  }

  function buildGlyphSvg(nodeId, dossier, slotMap, anchoredOccIds) {
    const g = graph();
    const resolved = g?.resolve(nodeId);
    const glyph = resolved?.glyph;
    if (!glyph) return '<p class="hint">Chưa có nét SVG cho chữ này.</p>';
    const strokeSlot = new Map();
    const strokePrimaryOcc = new Map();

    // Assign colors first by deepest or anchored occurrences for exact correspondence
    const colorSources = (dossier?.components || []).filter(o => slotMap.has(o.occurrenceId));
    // Prefer direct/anchored occurrences; deepest child refines pointer hit-testing
    for (const occ of colorSources) {
      if (anchoredOccIds?.size && !anchoredOccIds.has(occ.occurrenceId)) continue;
      const cSlot = slotMap.get(occ.occurrenceId);
      for (const sid of occ.strokeIds) {
        if (!strokeSlot.has(sid)) strokeSlot.set(sid, cSlot);
      }
    }
    // Deepest occurrence owning each stroke for SVG pointer interaction
    const byDepthDesc = (dossier?.components || []).slice().sort((a, b) => b.depth - a.depth);
    for (const occ of byDepthDesc) {
      for (const sid of occ.strokeIds) {
        if (!strokePrimaryOcc.has(sid) && (occ.character || occ.partial)) {
          strokePrimaryOcc.set(sid, occ.occurrenceId);
        }
      }
    }

    const paths = glyph.strokes.map(s => {
      const cSlot = strokeSlot.get(s.id);
      const occId = strokePrimaryOcc.get(s.id) || '';
      const cls = 'm-stroke' + (cSlot !== undefined ? ` m-c${cSlot}` : '');
      const tr = s.transforms?.length ? ` transform="${esc(s.transforms.join(' '))}"` : '';
      return `<path class="${cls}" data-m-stroke="${esc(s.id)}"${occId ? ` data-m-occ="${esc(occId)}"` : ''} d="${esc(s.d)}"${tr}/>`;
    }).join('');

    return `<svg class="mnemonic-glyph-svg" viewBox="${esc(glyph.viewBox)}" role="img" aria-label="Nét chữ ${esc(dossier.character)} đồng bộ với mẹo nhớ">${paths}</svg>`;
  }

  function miniOccurrenceSvg(glyph, strokeIds, slot) {
    if (!glyph) return '';
    const set = new Set(strokeIds || []);
    const paths = glyph.strokes.filter(s => set.has(s.id)).map(s => {
      const tr = s.transforms?.length ? ` transform="${esc(s.transforms.join(' '))}"` : '';
      return `<path d="${esc(s.d)}"${tr}/>`;
    }).join('');
    const cls = slot !== undefined && slot !== null ? `m-mini-svg m-c${slot}` : 'm-mini-svg';
    return `<svg class="${cls}" viewBox="${esc(glyph.viewBox)}" aria-hidden="true">${paths}</svg>`;
  }

  function relatedForComponent(targetNodeId, occurrenceId, currentItem) {
    const g = graph(), cat = catalog();
    if (!g || !cat) return null;
    const dossier = cat.resolver.dossier(targetNodeId, { knownNodeIds: knownNodeIds() });
    const occ = dossier.components.find(o => o.occurrenceId === occurrenceId);
    if (!occ) return null;
    if (occ.partial) {
      return { partial: true, occ, sharedShape: [], phonetic: [], semantic: [] };
    }
    const targetNode = g.findNode(targetNodeId);
    const targetLv = LEVEL_ORDER[targetNode?.jlptLevel] || 3;
    const statusRank = row => {
      const st = statusOf(row.character);
      return st === 'mastered' ? 0 : st === 'learning' ? 1 : 2;
    };
    const levelDist = row => {
      const lv = LEVEL_ORDER[row.jlptLevel] || 6;
      return (lv <= targetLv ? 0 : 10) + Math.abs(lv - targetLv);
    };

    const rawRows = g.lookup(occ.physicalNodeId, { recursive: true, includePartial: false }).rows
      .filter(r => r.id !== targetNodeId && r.jlptLevel);
    const seen = new Set();
    const sharedShape = [];
    for (const r of rawRows) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        sharedShape.push(r);
      }
    }
    sharedShape.sort((a, b) =>
      statusRank(a) - statusRank(b) ||
      levelDist(a) - levelDist(b) ||
      (a.frequency ?? 99999) - (b.frequency ?? 99999)
    );

    const relationships = Array.isArray(currentItem?.relationships) ? currentItem.relationships : [];
    const phonetic = [
      ...(dossier.phoneticRelationships || []),
      ...relationships.filter(r => r.kind === 'phonetic' && (!r.occurrenceId || r.occurrenceId === occurrenceId)),
    ];
    const semantic = [
      ...(dossier.semanticRelationships || []),
      ...relationships.filter(r => r.kind === 'semantic' && (!r.occurrenceId || r.occurrenceId === occurrenceId)),
    ];

    return { partial: false, occ, sharedShape, phonetic, semantic };
  }

  function inspectOccurrence(targetNodeId, occurrenceId, currentItem, slotMap) {
    const g = graph(), cat = catalog();
    if (!g || !cat) return '';
    const dossier = cat.resolver.dossier(targetNodeId, { knownNodeIds: knownNodeIds() });
    const occ = dossier.components.find(o => o.occurrenceId === occurrenceId);
    if (!occ) return '';
    const glyph = g.resolve(targetNodeId)?.glyph || null;
    const physical = g.findNode(occ.physicalNodeId);
    const know = g.knowledge(occ.physicalNodeId);
    const slot = slotMap?.get(occurrenceId) ?? null;

    const badges = [];
    badges.push(occ.direct ? 'Thành phần trực tiếp' : 'Thành phần lồng nhau');
    if (occ.variant) badges.push('Biến thể');
    if (occ.partial) badges.push('Một phần');
    if (physical?.jlptLevel) badges.push(physical.jlptLevel);

    const isKnown = physical?.jlptLevel && statusOf(physical.character) === 'mastered';
    const isLearning = physical?.jlptLevel && statusOf(physical.character) === 'learning';
    const familiarityLabel = physical?.jlptLevel
      ? (isKnown ? 'Bạn đã đánh dấu thuộc chữ này' : isLearning ? 'Bạn đang học chữ này' : 'Chưa đánh dấu thuộc')
      : 'Thành phần cấu tạo (chưa mặc định đã biết)';

    const meaningHtml = occ.partial
      ? '<p class="m-gap-note">Một phần ký tự trong ngữ cảnh nét này — không tự gán nghĩa hay cách đọc cả chữ.</p>'
      : `<p class="m-insp-meaning">${esc(occ.meaningVi.join('; ') || know?.meaningVi || 'Chưa có nghĩa Việt biên soạn.')}</p>`;

    const hvValue = !occ.partial ? (occ.hanViet || know?.hanViet) : null;
    const variantRadical = (occ.variant && know?.identity === 'sourced-radical-variant' && know.radicalId)
      ? g.findNode(know.radicalId)
      : null;

    const subParts = !occ.partial ? g.componentsOf(occ.physicalNodeId, false).filter(c => c.element) : [];
    const subPartsText = subParts.map(c => c.element).join(' + ');

    const readingBits = [];
    if (!occ.partial && occ.onyomi?.length) readingBits.push(`<span><b>On:</b> <span lang="ja">${readHtml(occ.onyomi)}</span></span>`);
    if (!occ.partial && occ.kunyomi?.length) readingBits.push(`<span><b>Kun:</b> <span lang="ja">${readHtml(occ.kunyomi)}</span></span>`);

    const rel = relatedForComponent(targetNodeId, occurrenceId, currentItem);
    const showMax = expandedRelated.has(occurrenceId) ? 24 : 8;
    const shownRel = rel?.sharedShape?.slice(0, showMax) || [];

    const relHtml = occ.partial
      ? '<p class="hint">Không liệt kê Kanji chung hình cho phần nét chưa hoàn chỉnh.</p>'
      : shownRel.length
        ? `<div class="m-related-block">
            <div class="m-related-head">
              <strong>Chung hình thể (${esc(occ.character || '?')}) · ${rel.sharedShape.length} chữ</strong>
              <small>Ưu tiên theo tiến độ &amp; cấp độ</small>
            </div>
            <div class="m-related-grid">${shownRel.map(r => {
              const st = statusOf(r.character);
              return `<button type="button" class="m-related-chip ${st}" data-quick-open-kanji="${esc(r.character)}" aria-label="Học chữ ${esc(r.character)} — ${esc(r.hanViet || '')} — ${esc(r.shortMeaningVi || '')}">
                <span class="m-rel-glyph" lang="ja">${esc(r.character)}</span>
                <span class="m-rel-meta"><strong>${esc(r.hanViet || '—')}</strong><small>${esc((r.shortMeaningVi || 'Thiếu nghĩa').slice(0, 26))} · ${esc(r.jlptLevel)}</small></span>
              </button>`;
            }).join('')}</div>
            ${rel.sharedShape.length > showMax ? `<button type="button" class="btn m-related-more" data-related-more="${esc(occurrenceId)}">Xem thêm (${rel.sharedShape.length - showMax} chữ)</button>` : ''}
          </div>`
        : '<p class="hint">Chưa có chữ JLPT khác chung thành phần đầy đủ này.</p>';

    const sourcedPhoneticHtml = rel?.phonetic?.length
      ? `<div class="m-sourced-rel"><strong>Họ biểu âm có nguồn:</strong> ${esc(rel.phonetic.map(x => x.label || x.character || '').join(', '))}</div>`
      : '';
    const sourcedSemanticHtml = rel?.semantic?.length
      ? `<div class="m-sourced-rel"><strong>Quan hệ ngữ nghĩa có nguồn:</strong> ${esc(rel.semantic.map(x => x.label || x.character || '').join(', '))}</div>`
      : '';

    return `<article class="mnemonic-inspector-card" data-active-occurrence="${esc(occurrenceId)}">
      <div class="m-insp-head">
        <div class="m-insp-glyph-wrap">
          ${miniOccurrenceSvg(glyph, occ.strokeIds, slot)}
          <div>
            <div class="m-insp-title">
              <strong lang="ja">${esc(occ.character || 'Nhóm nét')}</strong>
              ${hvValue ? `<span class="m-insp-hv">${esc(hvValue)}</span>` : ''}
            </div>
            <div class="m-insp-badges">${badges.map(b => `<span class="badge">${esc(b)}</span>`).join('')}</div>
          </div>
        </div>
        <button type="button" class="btn m-insp-close" data-inspector-close="${esc(targetNodeId)}" aria-label="Đóng chi tiết thành phần">×</button>
      </div>
      ${meaningHtml}
      ${variantRadical ? `<p class="hint">Thuộc bộ thủ nguồn: <b lang="ja">${esc(variantRadical.character)}</b> (${esc(variantRadical.hanViet || '')}${variantRadical.meaningVi ? ' — ' + esc(variantRadical.meaningVi) : ''}).</p>` : ''}
      ${readingBits.length ? `<div class="m-insp-readings">${readingBits.join('')}</div>` : (!occ.partial ? '<p class="hint">Chưa có âm On/Kun độc lập cho thành phần này.</p>' : '')}
      ${subPartsText ? `<p class="m-insp-sub"><b>Cấu tạo thành phần:</b> <span lang="ja">${esc(subPartsText)}</span></p>` : ''}
      <p class="hint m-insp-familiarity">${esc(familiarityLabel)} · ${occ.strokeIds.length} nét trong chữ ${esc(dossier.character)}</p>
      ${relHtml}
      ${sourcedPhoneticHtml}
      ${sourcedSemanticHtml}
      <div class="m-insp-actions">
        <button type="button" class="btn" data-open-graph="${esc(occ.occurrenceId)}">Mở đồ thị đầy đủ</button>
        ${physical?.jlptLevel && physical.id !== targetNodeId ? `<button type="button" class="btn" data-quick-open-kanji="${esc(physical.character)}">Học chữ ${esc(physical.character)}</button>` : ''}
      </div>
      <details class="m-tech-details">
        <summary>Chi tiết kỹ thuật &amp; nguồn</summary>
        <p class="hint">Occurrence: ${esc(occ.occurrenceId)} · Node: ${esc(occ.physicalNodeId)} · Nguồn: ${esc(occ.sourceId)} (${esc(occ.evidenceLocator)}) · Nhóm nét: ${esc(occ.sourceGroupIds.join(', '))}</p>
      </details>
    </article>`;
  }

  function applyHighlight(scopeEl, dossier, occurrenceIds, targetNodeId) {
    if (!scopeEl) return;
    const oids = (occurrenceIds || []).filter(Boolean);
    const strokeSet = new Set();
    for (const oid of oids) {
      const occ = dossier?.components?.find(o => o.occurrenceId === oid);
      if (occ) for (const sid of occ.strokeIds) strokeSet.add(sid);
    }
    const active = strokeSet.size > 0;
    scopeEl.querySelectorAll('.m-stroke').forEach(path => {
      const sid = path.dataset.mStroke;
      path.classList.toggle('is-highlighted', active && strokeSet.has(sid));
      path.classList.toggle('is-dimmed', active && !strokeSet.has(sid));
    });
    const oidSet = new Set(oids);
    scopeEl.querySelectorAll('[data-mnemonic-anchor-idx]').forEach(btn => {
      const btnOids = (btn.dataset.occurrenceIds || '').split(',').filter(Boolean);
      const isMatch = oids.length ? btnOids.some(id => oidSet.has(id)) : btn.dataset.anchorKind === 'target';
      btn.setAttribute('aria-pressed', String(Boolean(oids.length && isMatch)));
      btn.classList.toggle('is-active', Boolean(oids.length && isMatch));
    });
    scopeEl.querySelectorAll('[data-inspector-occurrence]').forEach(btn => {
      const match = oidSet.has(btn.dataset.inspectorOccurrence);
      btn.setAttribute('aria-pressed', String(match));
      btn.classList.toggle('is-active', match);
    });
  }

  function resolveActiveItem(nodeId) {
    const vs = window.KanjiLearningUI?.variantState?.(nodeId);
    if (vs?.current) return vs.current;
    const cat = catalog();
    const n = graph()?.findNode(nodeId);
    const personal = n?.jlptLevel ? record(n.character) : {};
    return cat?.resolve(nodeId, personal)?.current || null;
  }

  function renderStudio(studioEl, nodeId, item, anchoredInfo) {
    const g = graph(), cat = catalog();
    if (!g || !cat) return;
    const prevNestedOpen = Boolean(studioEl.querySelector('.m-nested-comps')?.open);
    const dossier = anchoredInfo?.dossier || cat.resolver.dossier(nodeId, { knownNodeIds: knownNodeIds() });
    const slots = componentColorSlots(dossier, anchoredInfo);
    const directComps = dossier.components.filter(o => o.direct);
    const nestedComps = dossier.components.filter(o => !o.direct);

    let pinnedOid = activePinByNode.get(nodeId) || null;
    if (pinnedOid && !dossier.components.some(o => o.occurrenceId === pinnedOid)) {
      pinnedOid = null;
      activePinByNode.delete(nodeId);
    }

    const chipBtn = (occ, seqLabel = '') => {
      const slot = slots.get(occ.occurrenceId);
      const cls = slot !== undefined ? `btn m-comp-chip m-c${slot}` : 'btn m-comp-chip';
      const sub = occ.partial ? 'một phần' : (occ.hanViet || (occ.variant ? 'biến thể' : ''));
      const activeAttr = pinnedOid === occ.occurrenceId ? 'true' : 'false';
      return `<button type="button" class="${cls}${pinnedOid === occ.occurrenceId ? ' is-active' : ''}" data-inspector-occurrence="${esc(occ.occurrenceId)}" data-inspector-node="${esc(nodeId)}" aria-pressed="${activeAttr}">
        <span lang="ja" class="m-chip-glyph">${esc(occ.character || 'Nét')}</span>
        <span class="m-chip-label">${esc(sub || (occ.strokeIds.length + ' nét'))}${seqLabel ? ' ' + seqLabel : ''}</span>
      </button>`;
    };

    // Label repeated direct/nested occurrences concisely if same character appears multiple times
    const charCounts = new Map();
    for (const o of dossier.components) {
      if (o.character) charCounts.set(o.character, (charCounts.get(o.character) || 0) + 1);
    }
    const charSeen = new Map();
    const seqFor = o => {
      if (!o.character || (charCounts.get(o.character) || 0) <= 1) return '';
      const next = (charSeen.get(o.character) || 0) + 1;
      charSeen.set(o.character, next);
      return `#${next}`;
    };

    const directChipsHtml = directComps.map(o => chipBtn(o, seqFor(o))).join('');
    const nestedChipsHtml = nestedComps.map(o => chipBtn(o, seqFor(o))).join('');

    const inspectorHtml = pinnedOid
      ? inspectOccurrence(nodeId, pinnedOid, item, slots)
      : `<div class="m-studio-prompt">
          <p class="hint">${directComps.length ? 'Nhấp thành phần tô màu trong câu hoặc bên trên để xem nghĩa, Hán Việt, cách đọc và chữ liên quan ngay tại đây.' : escapeNoComp(dossier)}</p>
        </div>`;

    const svgHtml = buildGlyphSvg(nodeId, dossier, slots, anchoredInfo?.anchoredOccIds || new Set());
    studioEl.innerHTML = `<div class="m-studio-grid">
      <div class="mnemonic-glyph-card" data-glyph-node="${esc(nodeId)}">
        ${svgHtml}
        <button type="button" class="btn m-target-reset" data-glyph-reset="${esc(nodeId)}">Cả chữ <span lang="ja">${esc(dossier.character)}</span></button>
      </div>
      <div class="m-studio-main">
        <div class="m-comp-chips" role="group" aria-label="Thành phần của ${esc(dossier.character)}">
          ${directChipsHtml || '<span class="hint">Chữ đơn nguồn không tách thêm thành phần.</span>'}
        </div>
        ${nestedChipsHtml ? `<details class="m-nested-comps"${prevNestedOpen || (pinnedOid && nestedComps.some(o => o.occurrenceId === pinnedOid)) ? ' open' : ''}><summary>Thành phần lồng nhau (${nestedComps.length})</summary><div class="m-comp-chips">${nestedChipsHtml}</div></details>` : ''}
        <div class="mnemonic-quick-inspector" id="mnemonicQuickInspector">${inspectorHtml}</div>
      </div>
    </div>`;

    const rootScope = studioEl.closest('.learning-mnemonic') || studioEl;
    applyHighlight(rootScope, dossier, pinnedOid ? [pinnedOid] : [], nodeId);
  }

  function escapeNoComp(dossier) {
    return dossier.gapsVi?.[0] || 'Chữ đơn; có thể mở đồ thị để tra cứu truy ngược.';
  }

  function hydrateQuote(quoteEl, nodeId, item) {
    if (!quoteEl || !item || !item.textVi) return null;
    if (item.id === null || quoteEl.textContent !== item.textVi) return null; // Keep personal/unrelated quotes intact
    const res = renderAnchorMarkup(item, nodeId);
    if (!res) return null;
    quoteEl.innerHTML = res.html;
    quoteEl.dataset.mnemonicNode = nodeId;
    quoteEl.dataset.mnemonicItemId = item.id || '';
    return res;
  }

  function mountScope(container, nodeId) {
    if (!container || !nodeId || !graph() || !catalog()) return;
    const item = resolveActiveItem(nodeId);
    if (!item) return;

    // 1. Hydrate Mẹo nhớ tab / Comparison mnemonic studio
    const learningBlock = container.querySelector('.learning-mnemonic');
    if (learningBlock) {
      const quote = learningBlock.querySelector(':scope > blockquote');
      const anchoredInfo = hydrateQuote(quote, nodeId, item);
      const studioEl = learningBlock.querySelector('[data-mnemonic-studio]');
      if (studioEl) {
        renderStudio(studioEl, nodeId, item, anchoredInfo);
      }
    }

    // 2. Hydrate Overview & Focus compact cards without changing string generator output
    for (const boxSelector of ['.overview-mnemonic', '.focus-mnemonic-box']) {
      const box = container.querySelector(boxSelector);
      if (!box) continue;
      const quote = box.querySelector('blockquote');
      const anchoredInfo = hydrateQuote(quote, nodeId, item);
      if (anchoredInfo) {
        let inlineHost = box.querySelector('.mnemonic-inline-inspector');
        if (!inlineHost) {
          inlineHost = document.createElement('div');
          inlineHost.className = 'mnemonic-inline-inspector';
          box.appendChild(inlineHost);
        }
        const pinnedOid = activePinByNode.get(nodeId);
        if (pinnedOid && anchoredInfo.occSlots.has('occ:' + pinnedOid)) {
          const slots = componentColorSlots(anchoredInfo.dossier, anchoredInfo);
          inlineHost.innerHTML = inspectOccurrence(nodeId, pinnedOid, item, slots);
          applyHighlight(box, anchoredInfo.dossier, [pinnedOid], nodeId);
        } else {
          inlineHost.replaceChildren();
        }
      }
    }
  }

  function mountDetail(nodeId) {
    if (!nodeId) return;
    mountScope($('detailScroll'), nodeId);
  }

  function mountComparison(nodeId) {
    if (!nodeId) return;
    mountScope($('mnemonicView'), nodeId);
  }

  function contextForEvent(el) {
    const scope = el.closest('.learning-mnemonic, .overview-mnemonic, .focus-mnemonic-box');
    const studio = scope?.querySelector('[data-mnemonic-studio]');
    const quote = scope?.querySelector('blockquote');
    const nodeId = studio?.dataset.mnemonicNode || studio?.dataset.mnemonicStudio || quote?.dataset.mnemonicNode || selected?.id;
    const host = ($('detailScroll')?.contains(scope) && $('detailScroll')) || ($('mnemonicView')?.contains(scope) && $('mnemonicView')) || scope?.parentElement || scope;
    return { scope, studio, nodeId, host };
  }

  // Synchronized hover/focus preview on anchors, component chips, and SVG paths
  document.addEventListener('pointerover', e => {
    const anchor = e.target.closest('[data-mnemonic-anchor-idx]');
    const chip = e.target.closest('[data-inspector-occurrence]');
    const stroke = e.target.closest('.mnemonic-glyph-svg .m-stroke[data-m-occ]');
    const el = anchor || chip || stroke;
    if (!el) return;
    const { scope, nodeId } = contextForEvent(el);
    if (!scope || !nodeId) return;
    const cat = catalog();
    if (!cat) return;
    const dossier = cat.resolver.dossier(nodeId, { knownNodeIds: knownNodeIds() });
    if (anchor) {
      const oids = (anchor.dataset.occurrenceIds || '').split(',').filter(Boolean);
      if (anchor.dataset.anchorKind === 'target') {
        applyHighlight(scope, dossier, [], nodeId);
      } else {
        applyHighlight(scope, dossier, oids, nodeId);
      }
    } else if (chip) {
      applyHighlight(scope, dossier, [chip.dataset.inspectorOccurrence], nodeId);
    } else if (stroke) {
      applyHighlight(scope, dossier, [stroke.dataset.mOcc], nodeId);
    }
  });

  document.addEventListener('pointerout', e => {
    const scope = e.target.closest('.learning-mnemonic, .overview-mnemonic, .focus-mnemonic-box');
    if (!scope) return;
    const related = e.relatedTarget;
    if (related && (related.closest?.('[data-mnemonic-anchor-idx], [data-inspector-occurrence], .mnemonic-glyph-svg .m-stroke[data-m-occ]'))) return;
    const { nodeId } = contextForEvent(scope);
    if (!nodeId || !catalog()) return;
    const dossier = catalog().resolver.dossier(nodeId, { knownNodeIds: knownNodeIds() });
    const pinned = activePinByNode.get(nodeId);
    applyHighlight(scope, dossier, pinned ? [pinned] : [], nodeId);
  });

  function scrollInspectorIntoView(host) {
    host?.querySelector('.mnemonic-inspector-card')?.scrollIntoView({ block: 'nearest' });
  }

  // Click interactions: anchor -> pin & inspect; chip/stroke -> pin & inspect; close/reset -> clear pin
  document.addEventListener('click', e => {
    const anchor = e.target.closest('[data-mnemonic-anchor-idx]');
    if (anchor) {
      const { scope, nodeId, host } = contextForEvent(anchor);
      if (!scope || !nodeId) return;
      if (anchor.dataset.anchorKind === 'target') {
        activePinByNode.delete(nodeId);
        mountScope(host, nodeId);
        return;
      }
      const oids = (anchor.dataset.occurrenceIds || '').split(',').filter(Boolean);
      if (oids.length) {
        const oid = oids[0];
        activePinByNode.set(nodeId, oid);
        mountScope(host, nodeId);
        scrollInspectorIntoView(host);
      }
      return;
    }

    const chip = e.target.closest('[data-inspector-occurrence]');
    if (chip) {
      const { scope, nodeId, host } = contextForEvent(chip);
      const oid = chip.dataset.inspectorOccurrence;
      if (!scope || !nodeId || !oid) return;
      activePinByNode.set(nodeId, oid);
      mountScope(host, nodeId);
      scrollInspectorIntoView(host);
      return;
    }

    const stroke = e.target.closest('.mnemonic-glyph-svg .m-stroke[data-m-occ]');
    if (stroke) {
      const { scope, nodeId, host } = contextForEvent(stroke);
      const oid = stroke.dataset.mOcc;
      if (!scope || !nodeId || !oid) return;
      activePinByNode.set(nodeId, oid);
      mountScope(host, nodeId);
      scrollInspectorIntoView(host);
      return;
    }

    const closeBtn = e.target.closest('[data-inspector-close], [data-glyph-reset]');
    if (closeBtn) {
      const { scope, nodeId, host } = contextForEvent(closeBtn);
      const targetId = closeBtn.dataset.inspectorClose || closeBtn.dataset.glyphReset || nodeId;
      if (targetId) activePinByNode.delete(targetId);
      if (host && targetId) mountScope(host, targetId);
      return;
    }

    const moreBtn = e.target.closest('[data-related-more]');
    if (moreBtn) {
      const oid = moreBtn.dataset.relatedMore;
      const { scope, nodeId, host } = contextForEvent(moreBtn);
      if (oid) expandedRelated.add(oid);
      if (host && nodeId) mountScope(host, nodeId);
      return;
    }

    const openKanjiBtn = e.target.closest('[data-quick-open-kanji]');
    if (openKanjiBtn) {
      const ch = openKanjiBtn.dataset.quickOpenKanji;
      if (window.KanjiLearningUI?.active) window.KanjiLearningUI.close({ navigate: false });
      window.KanjiWorkspace?.openKanji(ch);
    }
  });

  return {
    mountDetail,
    mountComparison,
    renderAnchorMarkup,
    relatedForComponent,
    inspectOccurrence,
    get state() {
      return {
        pinned: Object.fromEntries(activePinByNode),
      };
    },
  };
})();
