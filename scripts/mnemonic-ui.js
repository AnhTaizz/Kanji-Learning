'use strict';
window.KanjiMnemonicUI = (() => {
  const LEVEL_ORDER = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
  const RELATED_INITIAL = 8;
  const RELATED_STEP = 16;
  const RELATED_MAX = 72;
  const ALLOWED_REL_STATUS = new Set(['source-claim', 'corroborated', 'approved']);

  // Each node stores { groupIds: string[], activeId: string, highlightMode: 'group' | 'single' }
  const activePinByNode = new Map();
  const lastTriggerByNode = new Map();
  const relatedLimitByOcc = new Map();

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

    const colorSources = (dossier?.components || []).filter(o => slotMap.has(o.occurrenceId));
    for (const occ of colorSources) {
      if (anchoredOccIds?.size && !anchoredOccIds.has(occ.occurrenceId)) continue;
      const cSlot = slotMap.get(occ.occurrenceId);
      for (const sid of occ.strokeIds) {
        if (!strokeSlot.has(sid)) strokeSlot.set(sid, cSlot);
      }
    }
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

  function validSourcedRelationship(rel, targetNodeId, occ) {
    if (!rel || typeof rel !== 'object' || rel.partial) return false;
    if (!['phonetic-relationship', 'semantic-relationship'].includes(rel.type)) return false;
    if (rel.locale !== 'Japanese') return false;
    if (typeof rel.explicitClaim !== 'string' || !rel.explicitClaim.trim()) return false;
    if (!ALLOWED_REL_STATUS.has(rel.status)) return false;
    if (!Array.isArray(rel.evidenceRefs) || !rel.evidenceRefs.length) return false;
    if (!rel.evidenceRefs.every(ref => ref && typeof ref.sourceId === 'string' && ref.sourceId.trim() && typeof ref.locator === 'string' && ref.locator.trim())) return false;
    if (rel.subject && rel.subject !== targetNodeId) return false;
    if (rel.occurrenceId && rel.occurrenceId !== occ.occurrenceId) return false;
    if (rel.object && occ.character && rel.object !== occ.character) return false;
    if (rel.type === 'phonetic-relationship') {
      if (!Array.isArray(rel.targetReadings) || !rel.targetReadings.length) return false;
      if (!Array.isArray(rel.componentReadings) || !rel.componentReadings.length) return false;
      const overlap = rel.targetReadings.some(r => rel.componentReadings.includes(r));
      if (!overlap) return false;
    }
    return true;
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

    const candidates = [
      ...(Array.isArray(currentItem?.relationships) ? currentItem.relationships : []),
      ...(Array.isArray(dossier.phoneticRelationships) ? dossier.phoneticRelationships : []),
      ...(Array.isArray(dossier.semanticRelationships) ? dossier.semanticRelationships : []),
    ];
    const phonetic = [];
    const semantic = [];
    const relKeys = new Set();
    for (const r of candidates) {
      if (!validSourcedRelationship(r, targetNodeId, occ)) continue;
      const key = `${r.type}|${r.subject || ''}|${r.object || ''}|${r.occurrenceId || ''}|${r.evidenceRefs.map(x => `${x.sourceId}#${x.locator}`).join(',')}`;
      if (relKeys.has(key)) continue;
      relKeys.add(key);
      if (r.type === 'phonetic-relationship') phonetic.push(r);
      else semantic.push(r);
    }

    return { partial: false, occ, sharedShape, phonetic, semantic };
  }

  function inspectOccurrence(targetNodeId, occurrenceId, currentItem, slotMap, pinContext = null) {
    const g = graph(), cat = catalog();
    if (!g || !cat) return '';
    const dossier = cat.resolver.dossier(targetNodeId, { knownNodeIds: knownNodeIds() });
    const occ = dossier.components.find(o => o.occurrenceId === occurrenceId);
    if (!occ) return '';
    const glyph = g.resolve(targetNodeId)?.glyph || null;
    const physical = g.findNode(occ.physicalNodeId);
    const know = g.knowledge(occ.physicalNodeId);
    const slot = slotMap?.get(occurrenceId) ?? null;

    const groupIds = Array.isArray(pinContext?.groupIds) && pinContext.groupIds.length > 1 ? pinContext.groupIds : null;
    const highlightMode = groupIds && pinContext?.highlightMode === 'group' ? 'group' : 'single';
    const miniStrokes = groupIds && highlightMode === 'group'
      ? dossier.components.filter(o => groupIds.includes(o.occurrenceId)).flatMap(o => o.strokeIds)
      : occ.strokeIds;

    const badges = [];
    badges.push(occ.direct ? 'Thành phần trực tiếp' : 'Thành phần lồng nhau');
    if (occ.variant) badges.push('Biến thể');
    if (occ.partial) badges.push('Một phần');
    if (groupIds) badges.push(`${groupIds.length} vị trí trong chữ`);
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

    const groupSwitcherHtml = groupIds
      ? `<div class="m-occ-switcher" role="group" aria-label="Chọn vị trí thành phần trong chữ ${esc(dossier.character)}">
          <button type="button" class="btn m-occ-btn${highlightMode === 'group' ? ' is-active' : ''}" data-pin-highlight-all="${esc(targetNodeId)}" aria-pressed="${highlightMode === 'group'}">Tất cả (${groupIds.length} vị trí)</button>
          ${groupIds.map((gid, i) => {
            const o = dossier.components.find(x => x.occurrenceId === gid);
            const active = highlightMode === 'single' && gid === occ.occurrenceId;
            return `<button type="button" class="btn m-occ-btn${active ? ' is-active' : ''}" data-pin-switch-occ="${esc(gid)}" data-pin-node="${esc(targetNodeId)}" aria-pressed="${active}">Vị trí ${i + 1}${o?.direct ? '' : ' (lồng)'}</button>`;
          }).join('')}
        </div>`
      : '';

    const rel = relatedForComponent(targetNodeId, occurrenceId, currentItem);
    const totalRel = rel?.sharedShape?.length || 0;
    const currentLimit = Math.min(RELATED_MAX, relatedLimitByOcc.get(occurrenceId) || RELATED_INITIAL);
    const shownRel = rel?.sharedShape?.slice(0, currentLimit) || [];
    const maxReachable = Math.min(totalRel, RELATED_MAX);
    const canExpand = shownRel.length < maxReachable;
    const nextBatch = canExpand ? Math.min(RELATED_STEP, maxReachable - shownRel.length) : 0;
    const canCollapse = shownRel.length > RELATED_INITIAL;

    const relHtml = occ.partial
      ? '<p class="hint">Không liệt kê Kanji chung hình cho phần nét chưa hoàn chỉnh.</p>'
      : shownRel.length
        ? `<div class="m-related-block">
            <div class="m-related-head">
              <strong>Chung hình thể (${esc(occ.character || '?')}) · ${totalRel} chữ</strong>
              <small>Ưu tiên theo tiến độ &amp; cấp độ${totalRel > shownRel.length ? ` · đang hiện ${shownRel.length}` : ''}</small>
            </div>
            <div class="m-related-grid">${shownRel.map(r => {
              const st = statusOf(r.character);
              const hv = (r.jlptLevel && !r.hanViet && typeof hanVietLabel === 'function') ? hanVietLabel(r, { compact: true }) : (r.hanViet || '—');
              return `<button type="button" class="m-related-chip ${st}" data-quick-open-kanji="${esc(r.character)}" aria-label="Học chữ ${esc(r.character)} — ${esc(hv)} — ${esc(r.shortMeaningVi || '')}">
                <span class="m-rel-glyph" lang="ja">${esc(r.character)}</span>
                <span class="m-rel-meta"><strong>${esc(hv)}</strong><small>${esc((r.shortMeaningVi || 'Thiếu nghĩa').slice(0, 26))} · ${esc(r.jlptLevel)}</small></span>
              </button>`;
            }).join('')}</div>
            ${(canExpand || canCollapse || totalRel > RELATED_MAX) ? `<div class="m-related-controls">
              ${canExpand ? `<button type="button" class="btn m-related-more" data-related-more="${esc(occurrenceId)}">Xem thêm (+${nextBatch} · còn ${totalRel - shownRel.length} chữ)</button>` : ''}
              ${canCollapse ? `<button type="button" class="btn m-related-collapse" data-related-collapse="${esc(occurrenceId)}">Thu gọn</button>` : ''}
              ${!canExpand && totalRel > RELATED_MAX ? `<span class="hint">Đã hiện tối đa ${shownRel.length}/${totalRel} chữ gần nhất.</span>` : ''}
            </div>` : ''}
          </div>`
        : '<p class="hint">Chưa có chữ JLPT khác chung thành phần đầy đủ này.</p>';

    const sourcedPhoneticHtml = rel?.phonetic?.length
      ? `<div class="m-sourced-rel">${rel.phonetic.map(r => {
          const overlap = r.targetReadings.filter(x => r.componentReadings.includes(x));
          return `<p><strong>Họ biểu âm có nguồn:</strong> <span lang="ja">${esc(r.object || occ.character)}</span> · chung On <span lang="ja">${esc(overlap.join('・'))}</span></p>`;
        }).join('')}</div>`
      : '';
    const sourcedSemanticHtml = rel?.semantic?.length
      ? `<div class="m-sourced-rel">${rel.semantic.map(r =>
          `<p><strong>Quan hệ ngữ nghĩa có nguồn:</strong> <span lang="ja">${esc(r.object || occ.character)}</span>${r.summaryVi ? ' — ' + esc(r.summaryVi) : ''}</p>`
        ).join('')}</div>`
      : '';

    const relRefs = [...(rel?.phonetic || []), ...(rel?.semantic || [])]
      .map(r => `${r.type}: ${r.evidenceRefs.map(x => `${x.sourceId}#${x.locator}`).join(', ')} (${r.explicitClaim})`)
      .join(' · ');

    const strokeSummary = groupIds && highlightMode === 'group'
      ? `${miniStrokes.length} nét (${groupIds.length} vị trí)`
      : `${occ.strokeIds.length} nét`;

    return `<article class="mnemonic-inspector-card" data-active-occurrence="${esc(occurrenceId)}">
      <div class="m-insp-head">
        <div class="m-insp-glyph-wrap">
          ${miniOccurrenceSvg(glyph, miniStrokes, slot)}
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
      ${groupSwitcherHtml}
      ${meaningHtml}
      ${variantRadical ? `<p class="hint">Thuộc bộ thủ nguồn: <b lang="ja">${esc(variantRadical.character)}</b> (${esc(variantRadical.hanViet || '')}${variantRadical.meaningVi ? ' — ' + esc(variantRadical.meaningVi) : ''}).</p>` : ''}
      ${readingBits.length ? `<div class="m-insp-readings">${readingBits.join('')}</div>` : (!occ.partial ? '<p class="hint">Chưa có âm On/Kun độc lập cho thành phần này.</p>' : '')}
      ${subPartsText ? `<p class="m-insp-sub"><b>Cấu tạo thành phần:</b> <span lang="ja">${esc(subPartsText)}</span></p>` : ''}
      <p class="hint m-insp-familiarity">${esc(familiarityLabel)} · ${esc(strokeSummary)} trong chữ ${esc(dossier.character)}</p>
      ${relHtml}
      ${sourcedPhoneticHtml}
      ${sourcedSemanticHtml}
      <div class="m-insp-actions">
        <button type="button" class="btn" data-open-graph="${esc(occ.occurrenceId)}">Mở đồ thị đầy đủ</button>
        ${physical?.jlptLevel && physical.id !== targetNodeId ? `<button type="button" class="btn" data-quick-open-kanji="${esc(physical.character)}">Học chữ ${esc(physical.character)}</button>` : ''}
      </div>
      <details class="m-tech-details">
        <summary>Chi tiết kỹ thuật &amp; nguồn</summary>
        <p class="hint">Occurrence: ${esc(occ.occurrenceId)} · Node: ${esc(occ.physicalNodeId)} · Nguồn: ${esc(occ.sourceId)} (${esc(occ.evidenceLocator)}) · Nhóm nét: ${esc(occ.sourceGroupIds.join(', '))}${relRefs ? ' · Quan hệ nguồn: ' + esc(relRefs) : ''}</p>
      </details>
    </article>`;
  }

  function strokeIdsForOccurrences(dossier, ids) {
    const set = new Set();
    for (const oid of (ids || [])) {
      const occ = dossier?.components?.find(o => o.occurrenceId === oid);
      if (occ) for (const sid of occ.strokeIds) set.add(sid);
    }
    return set;
  }

  function applyHighlight(scopeEl, dossier, activeIds, targetNodeId, groupIds = null) {
    if (!scopeEl) return;
    const oids = (activeIds || []).filter(Boolean);
    const grpIds = (groupIds || []).filter(Boolean);
    const activeSet = strokeIdsForOccurrences(dossier, oids);
    const groupSet = strokeIdsForOccurrences(dossier, grpIds);
    const hasActive = activeSet.size > 0;
    const hasGroup = groupSet.size > 0;

    scopeEl.querySelectorAll('.m-stroke').forEach(path => {
      const sid = path.dataset.mStroke;
      const inActive = hasActive && activeSet.has(sid);
      const inGroupOnly = !inActive && hasGroup && groupSet.has(sid);
      path.classList.toggle('is-highlighted', inActive);
      path.classList.toggle('is-group-member', inGroupOnly);
      path.classList.toggle('is-dimmed', (hasActive || hasGroup) && !inActive && !inGroupOnly);
    });

    const matchSet = new Set([...oids, ...grpIds]);
    scopeEl.querySelectorAll('[data-mnemonic-anchor-idx]').forEach(btn => {
      const btnOids = (btn.dataset.occurrenceIds || '').split(',').filter(Boolean);
      const isMatch = matchSet.size ? btnOids.some(id => matchSet.has(id)) : btn.dataset.anchorKind === 'target';
      btn.setAttribute('aria-pressed', String(Boolean(matchSet.size && isMatch)));
      btn.classList.toggle('is-active', Boolean(matchSet.size && isMatch));
    });
    scopeEl.querySelectorAll('[data-inspector-occurrence]').forEach(btn => {
      const match = matchSet.has(btn.dataset.inspectorOccurrence);
      btn.setAttribute('aria-pressed', String(match));
      btn.classList.toggle('is-active', match);
    });
  }

  function normalizePin(nodeId, dossier) {
    const raw = activePinByNode.get(nodeId);
    if (!raw) return null;
    const validSet = new Set((dossier?.components || []).map(o => o.occurrenceId));
    const groupIds = (raw.groupIds || []).filter(id => validSet.has(id));
    if (!groupIds.length) {
      activePinByNode.delete(nodeId);
      return null;
    }
    const activeId = validSet.has(raw.activeId) ? raw.activeId : groupIds[0];
    const highlightMode = groupIds.length > 1 && raw.highlightMode === 'group' ? 'group' : 'single';
    const next = { groupIds, activeId, highlightMode };
    activePinByNode.set(nodeId, next);
    return next;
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
    const pin = normalizePin(nodeId, dossier);
    const activeOid = pin?.activeId || null;
    const activeGroupSet = new Set(pin?.highlightMode === 'group' ? pin.groupIds : activeOid ? [activeOid] : []);

    const chipBtn = (occ, seqLabel = '') => {
      const slot = slots.get(occ.occurrenceId);
      const cls = slot !== undefined ? `btn m-comp-chip m-c${slot}` : 'btn m-comp-chip';
      const sub = occ.partial ? 'một phần' : (occ.hanViet || (occ.variant ? 'biến thể' : ''));
      const isActive = activeGroupSet.has(occ.occurrenceId);
      return `<button type="button" class="${cls}${isActive ? ' is-active' : ''}" data-inspector-occurrence="${esc(occ.occurrenceId)}" data-inspector-node="${esc(nodeId)}" aria-pressed="${isActive}">
        <span lang="ja" class="m-chip-glyph">${esc(occ.character || 'Nét')}</span>
        <span class="m-chip-label">${esc(sub || (occ.strokeIds.length + ' nét'))}${seqLabel ? ' ' + seqLabel : ''}</span>
      </button>`;
    };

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

    const inspectorHtml = activeOid
      ? inspectOccurrence(nodeId, activeOid, item, slots, pin)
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
        ${nestedChipsHtml ? `<details class="m-nested-comps"${prevNestedOpen || (activeOid && nestedComps.some(o => o.occurrenceId === activeOid)) ? ' open' : ''}><summary>Thành phần lồng nhau (${nestedComps.length})</summary><div class="m-comp-chips">${nestedChipsHtml}</div></details>` : ''}
        <div class="mnemonic-quick-inspector" id="mnemonicQuickInspector">${inspectorHtml}</div>
      </div>
    </div>`;

    const rootScope = studioEl.closest('.learning-mnemonic') || studioEl;
    const highlightIds = pin ? (pin.highlightMode === 'group' ? pin.groupIds : [pin.activeId]) : [];
    const groupIds = pin?.groupIds?.length > 1 ? pin.groupIds : null;
    applyHighlight(rootScope, dossier, highlightIds, nodeId, groupIds);
  }

  function escapeNoComp(dossier) {
    return dossier.gapsVi?.[0] || 'Chữ đơn; có thể mở đồ thị để tra cứu truy ngược.';
  }

  function hydrateQuote(quoteEl, nodeId, item) {
    if (!quoteEl || !item || !item.textVi) return null;
    if (item.id === null || quoteEl.textContent !== item.textVi) return null;
    const res = renderAnchorMarkup(item, nodeId);
    if (!res) return null;
    quoteEl.innerHTML = res.html;
    quoteEl.dataset.mnemonicNode = nodeId;
    quoteEl.dataset.mnemonicItemId = item.id || '';
    return res;
  }

  function focusDescriptor(el) {
    if (!el || !el.dataset) return null;
    const box = el.closest('.learning-mnemonic, .overview-mnemonic, .focus-mnemonic-box');
    const scopeSel = box?.classList.contains('learning-mnemonic')
      ? '.learning-mnemonic'
      : box?.classList.contains('overview-mnemonic')
        ? '.overview-mnemonic'
        : box?.classList.contains('focus-mnemonic-box')
          ? '.focus-mnemonic-box'
          : null;
    if (el.matches('[data-mnemonic-anchor-idx]')) return { scopeSel, selector: `[data-mnemonic-anchor-idx="${el.dataset.mnemonicAnchorIdx}"]` };
    if (el.matches('[data-inspector-occurrence]')) return { scopeSel, selector: `[data-inspector-occurrence="${el.dataset.inspectorOccurrence}"]` };
    if (el.matches('[data-pin-switch-occ]')) return { scopeSel, selector: `[data-pin-switch-occ="${el.dataset.pinSwitchOcc}"]`, fallbackSelector: '[data-pin-highlight-all]' };
    if (el.matches('[data-pin-highlight-all]')) return { scopeSel, selector: '[data-pin-highlight-all]', fallbackSelector: '[data-pin-switch-occ]' };
    if (el.matches('[data-related-more]')) return { scopeSel, selector: `[data-related-more="${el.dataset.relatedMore}"]`, fallbackSelector: `[data-related-collapse="${el.dataset.relatedMore}"]` };
    if (el.matches('[data-related-collapse]')) return { scopeSel, selector: `[data-related-collapse="${el.dataset.relatedCollapse}"]`, fallbackSelector: `[data-related-more="${el.dataset.relatedCollapse}"]` };
    if (el.matches('[data-glyph-reset]')) return { scopeSel, selector: `[data-glyph-reset="${el.dataset.glyphReset}"]` };
    return null;
  }

  function restoreFocus(container, desc) {
    if (!container || !desc) return;
    const scope = (desc.scopeSel && container.querySelector(desc.scopeSel)) || container;
    const target = (desc.selector && scope.querySelector(desc.selector))
      || (desc.fallbackSelector && scope.querySelector(desc.fallbackSelector))
      || (desc.globalFallback && container.querySelector(desc.globalFallback));
    if (target && target.getClientRects().length) target.focus({ preventScroll: true });
  }

  function mountScope(container, nodeId, focusDesc = null) {
    if (!container || !nodeId || !graph() || !catalog()) return;
    const item = resolveActiveItem(nodeId);
    if (!item) return;

    const preserved = focusDesc || (container.contains(document.activeElement) ? focusDescriptor(document.activeElement) : null);

    const learningBlock = container.querySelector('.learning-mnemonic');
    if (learningBlock) {
      const quote = learningBlock.querySelector(':scope > blockquote');
      const anchoredInfo = hydrateQuote(quote, nodeId, item);
      const studioEl = learningBlock.querySelector('[data-mnemonic-studio]');
      if (studioEl) {
        renderStudio(studioEl, nodeId, item, anchoredInfo);
      }
    }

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
        const pin = normalizePin(nodeId, anchoredInfo.dossier);
        const showInline = pin && pin.groupIds.some(oid => anchoredInfo.occSlots.has('occ:' + oid));
        if (showInline) {
          const slots = componentColorSlots(anchoredInfo.dossier, anchoredInfo);
          inlineHost.innerHTML = inspectOccurrence(nodeId, pin.activeId, item, slots, pin);
          const hl = pin.highlightMode === 'group' ? pin.groupIds : [pin.activeId];
          applyHighlight(box, anchoredInfo.dossier, hl, nodeId, pin.groupIds.length > 1 ? pin.groupIds : null);
        } else {
          inlineHost.replaceChildren();
        }
      }
    }

    if (preserved) restoreFocus(container, preserved);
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

  function previewHighlight(el) {
    const anchor = el.closest?.('[data-mnemonic-anchor-idx]');
    const chip = el.closest?.('[data-inspector-occurrence]');
    const stroke = el.closest?.('.mnemonic-glyph-svg .m-stroke[data-m-occ]');
    const target = anchor || chip || stroke;
    if (!target) return;
    const { scope, nodeId } = contextForEvent(target);
    if (!scope || !nodeId) return;
    const cat = catalog();
    if (!cat) return;
    const dossier = cat.resolver.dossier(nodeId, { knownNodeIds: knownNodeIds() });
    if (anchor) {
      const oids = (anchor.dataset.occurrenceIds || '').split(',').filter(Boolean);
      applyHighlight(scope, dossier, anchor.dataset.anchorKind === 'target' ? [] : oids, nodeId);
    } else if (chip) {
      applyHighlight(scope, dossier, [chip.dataset.inspectorOccurrence], nodeId);
    } else if (stroke) {
      applyHighlight(scope, dossier, [stroke.dataset.mOcc], nodeId);
    }
  }

  function restorePinnedHighlight(scope, relatedTarget) {
    if (!scope) return;
    if (relatedTarget && relatedTarget.closest?.('[data-mnemonic-anchor-idx], [data-inspector-occurrence], .mnemonic-glyph-svg .m-stroke[data-m-occ]') && scope.contains(relatedTarget)) return;
    const { nodeId } = contextForEvent(scope);
    if (!nodeId || !catalog()) return;
    const dossier = catalog().resolver.dossier(nodeId, { knownNodeIds: knownNodeIds() });
    const pin = normalizePin(nodeId, dossier);
    const hl = pin ? (pin.highlightMode === 'group' ? pin.groupIds : [pin.activeId]) : [];
    applyHighlight(scope, dossier, hl, nodeId, pin?.groupIds?.length > 1 ? pin.groupIds : null);
  }

  // Synchronized hover AND keyboard focus preview on anchors, component chips, and SVG paths
  document.addEventListener('pointerover', e => previewHighlight(e.target));
  document.addEventListener('focusin', e => previewHighlight(e.target));
  document.addEventListener('pointerout', e => restorePinnedHighlight(e.target.closest?.('.learning-mnemonic, .overview-mnemonic, .focus-mnemonic-box'), e.relatedTarget));
  document.addEventListener('focusout', e => restorePinnedHighlight(e.target.closest?.('.learning-mnemonic, .overview-mnemonic, .focus-mnemonic-box'), e.relatedTarget));

  function scrollInspectorIntoView(host) {
    host?.querySelector('.mnemonic-inspector-card')?.scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('keydown', e => {
    const active = document.activeElement;
    if (!active) return;
    if (e.key === 'Escape' && active.closest?.('.mnemonic-inspector-card')) {
      const card = active.closest('.mnemonic-inspector-card');
      const { scope, nodeId, host } = contextForEvent(card);
      if (!scope || !nodeId) return;
      e.preventDefault();
      e.stopPropagation();
      activePinByNode.delete(nodeId);
      const trigger = lastTriggerByNode.get(nodeId);
      const fd = trigger || { scopeSel: null, selector: `[data-glyph-reset="${nodeId}"]` };
      mountScope(host, nodeId, { ...fd, globalFallback: `[data-glyph-reset="${nodeId}"]` });
      return;
    }
    const control = active.closest?.('[data-mnemonic-anchor-idx], [data-inspector-occurrence], [data-pin-switch-occ], [data-pin-highlight-all], [data-related-more], [data-related-collapse], [data-inspector-close], [data-glyph-reset]');
    if (control && (e.key === ' ' || e.key === 'Enter') && control.tagName !== 'BUTTON') {
      e.preventDefault();
      control.click();
    }
  });

  // Click interactions (also receives Enter/Space activation from native <button> controls)
  document.addEventListener('click', e => {
    const anchor = e.target.closest('[data-mnemonic-anchor-idx]');
    if (anchor) {
      const { scope, nodeId, host } = contextForEvent(anchor);
      if (!scope || !nodeId) return;
      const fd = focusDescriptor(anchor);
      if (anchor.dataset.anchorKind === 'target') {
        activePinByNode.delete(nodeId);
        mountScope(host, nodeId, fd);
        return;
      }
      const oids = (anchor.dataset.occurrenceIds || '').split(',').filter(Boolean);
      if (oids.length) {
        lastTriggerByNode.set(nodeId, fd);
        activePinByNode.set(nodeId, { groupIds: oids, activeId: oids[0], highlightMode: oids.length > 1 ? 'group' : 'single' });
        mountScope(host, nodeId, fd);
        scrollInspectorIntoView(host);
      }
      return;
    }

    const chip = e.target.closest('[data-inspector-occurrence]');
    if (chip) {
      const { scope, nodeId, host } = contextForEvent(chip);
      const oid = chip.dataset.inspectorOccurrence;
      if (!scope || !nodeId || !oid) return;
      const fd = focusDescriptor(chip);
      lastTriggerByNode.set(nodeId, fd);
      activePinByNode.set(nodeId, { groupIds: [oid], activeId: oid, highlightMode: 'single' });
      mountScope(host, nodeId, fd);
      scrollInspectorIntoView(host);
      return;
    }

    const switchOcc = e.target.closest('[data-pin-switch-occ]');
    if (switchOcc) {
      const { scope, nodeId, host } = contextForEvent(switchOcc);
      const oid = switchOcc.dataset.pinSwitchOcc;
      if (!scope || !nodeId || !oid) return;
      const prev = activePinByNode.get(nodeId);
      const groupIds = prev?.groupIds?.includes(oid) ? prev.groupIds : [oid];
      activePinByNode.set(nodeId, { groupIds, activeId: oid, highlightMode: 'single' });
      mountScope(host, nodeId, focusDescriptor(switchOcc));
      return;
    }

    const highlightAll = e.target.closest('[data-pin-highlight-all]');
    if (highlightAll) {
      const { scope, nodeId, host } = contextForEvent(highlightAll);
      if (!scope || !nodeId) return;
      const prev = activePinByNode.get(nodeId);
      if (prev?.groupIds?.length) {
        activePinByNode.set(nodeId, { ...prev, highlightMode: 'group' });
        mountScope(host, nodeId, focusDescriptor(highlightAll));
      }
      return;
    }

    const stroke = e.target.closest('.mnemonic-glyph-svg .m-stroke[data-m-occ]');
    if (stroke) {
      const { scope, nodeId, host } = contextForEvent(stroke);
      const oid = stroke.dataset.mOcc;
      if (!scope || !nodeId || !oid) return;
      activePinByNode.set(nodeId, { groupIds: [oid], activeId: oid, highlightMode: 'single' });
      mountScope(host, nodeId, { scopeSel: '.learning-mnemonic', selector: `[data-inspector-occurrence="${oid}"]` });
      scrollInspectorIntoView(host);
      return;
    }

    const closeBtn = e.target.closest('[data-inspector-close], [data-glyph-reset]');
    if (closeBtn) {
      const { scope, nodeId, host } = contextForEvent(closeBtn);
      const targetId = closeBtn.dataset.inspectorClose || closeBtn.dataset.glyphReset || nodeId;
      if (targetId) activePinByNode.delete(targetId);
      const fd = closeBtn.matches('[data-inspector-close]')
        ? { ...(lastTriggerByNode.get(targetId) || {}), globalFallback: `[data-glyph-reset="${targetId}"]` }
        : focusDescriptor(closeBtn);
      if (host && targetId) mountScope(host, targetId, fd);
      return;
    }

    const moreBtn = e.target.closest('[data-related-more]');
    if (moreBtn) {
      const oid = moreBtn.dataset.relatedMore;
      const { scope, nodeId, host } = contextForEvent(moreBtn);
      if (oid) {
        const cur = relatedLimitByOcc.get(oid) || RELATED_INITIAL;
        relatedLimitByOcc.set(oid, Math.min(RELATED_MAX, cur + RELATED_STEP));
      }
      if (host && nodeId) mountScope(host, nodeId, focusDescriptor(moreBtn));
      return;
    }

    const collapseBtn = e.target.closest('[data-related-collapse]');
    if (collapseBtn) {
      const oid = collapseBtn.dataset.relatedCollapse;
      const { scope, nodeId, host } = contextForEvent(collapseBtn);
      if (oid) relatedLimitByOcc.delete(oid);
      if (host && nodeId) mountScope(host, nodeId, focusDescriptor(collapseBtn));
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
        pinned: Object.fromEntries([...activePinByNode].map(([k, v]) => [k, v.activeId])),
        pinnedDetail: Object.fromEntries([...activePinByNode].map(([k, v]) => [k, { ...v, groupIds: v.groupIds.slice() }])),
        relatedLimits: Object.fromEntries(relatedLimitByOcc),
      };
    },
  };
})();
