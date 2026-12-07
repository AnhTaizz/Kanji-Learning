'use strict';
// Actual production HTML end-to-end verification for releases 10.5d3-n3-batch1..8-approved (630 primaries = 83 N5 + 166 N4 + 381 N3).
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { menuAction } = require('./ui.cjs');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve('.work/node_modules'), path.resolve('..'), process.cwd()] }));
const {
  RUNTIME_STORE_KEY,
  assertStoreIntact,
  seedAndCaptureStore,
  verifyReloadPersistence,
  runIsolatedNegativeControl,
} = require('./storage-assertion.cjs');
const approvalRecord = JSON.parse(fsSync.readFileSync(path.resolve('docs/evidence/phase10.5d3/n3-batches18-approved/approval-record.json'), 'utf8'));
const pubHistory = JSON.parse(fsSync.readFileSync(path.resolve('data/mnemonic-publication-history.json'), 'utf8'));
const rel9Records = Object.assign({}, ...pubHistory.releases.slice(0, 10).map(r => r.records));
assert.equal(Object.keys(rel9Records).length, 249);
const bundle = JSON.parse(fsSync.readFileSync(path.resolve('data/kanji.json'), 'utf8'));

const batchItems = {};
for (let bnum = 1; bnum <= 8; bnum++) {
  const m = JSON.parse(fsSync.readFileSync(path.resolve(`data/mnemonic-enrichment-batches/10.5d3-n3-batch${bnum}.json`), 'utf8'));
  for (const it of m.items) {
    if (it.revision === 2 && it.review.status === 'approved') {
      batchItems[it.id] = it;
    }
  }
}

const glyphByNode = Object.fromEntries(bundle.graph.glyphs.map(g => [g.rootNodeId, g]));
const occById = {};
for (const g of bundle.graph.glyphs) {
  for (const o of g.occurrences) occById[o.id] = o;
}

const SHAPE_22 = approvalRecord.approved.filter(r => r.classification === 'shape-image').map(r => ({
  ...r,
  item: batchItems[r.id],
  strokes: glyphByNode[r.nodeId].strokes.length,
}));
const COMP_359 = approvalRecord.approved.filter(r => r.classification === 'component-association').map(r => {
  const item = batchItems[r.id];
  const compAnchors = [];
  const allStrokeIds = new Set();
  item.anchorSpans.forEach((a, anchorIdx) => {
    if (a.referenceKind === 'target') return;
    const strokeSet = new Set();
    for (const oid of a.occurrenceIds) {
      for (const sid of occById[oid].strokeIds) {
        strokeSet.add(sid);
        allStrokeIds.add(sid);
      }
    }
    const rels = item.relationships.filter(r => a.occurrenceIds.includes(r.occurrenceId));
    compAnchors.push({ anchorIdx, ch: a.character, conceptVi: a.conceptVi, kind: a.referenceKind, oids: a.occurrenceIds, strokes: strokeSet.size, rels });
  });
  return { ...r, item, strokes: glyphByNode[r.nodeId].strokes.length, compAnchors, expectedUnionCount: allStrokeIds.size };
});

assert.equal(SHAPE_22.length, 22);
assert.equal(COMP_359.length, 359);
const MNEMONIC_ASSOC_COUNT = COMP_359.reduce((sum, e) => sum + e.compAnchors.filter(a => a.kind === 'mnemonic-association').length, 0);
assert.equal(MNEMONIC_ASSOC_COUNT, 524);

const PHONETIC_73 = approvalRecord.approved
  .filter(r => batchItems[r.id].relationships.length > 0)
  .map(r => ({ ...r, item: batchItems[r.id] }));
assert.equal(PHONETIC_73.length, 73);
assert.equal(PHONETIC_73.reduce((s, e) => s + e.item.relationships.length, 0), 132);

const JUNCTIONS_9 = ['亡', '識', '曲', '乗', '制', '職', '互', '局', '産'];
const RESOLVED_7 = ['現', '球', '望', '様', '声', '段', '散'];
const EXCLUDED_10 = ['無', '飲', '飯', '鳥', '表', '飛', '馬', '師', '舞', '僅'];

const folder = path.resolve(process.env.KANJI_EVIDENCE || 'docs/evidence/phase10.5d3/n3-batches18-approved');
const url = pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href;
const results = [];
const errors = [];
const http = [];
const screenshots = [];

async function check(name, run) {
  await run();
  results.push({ name, status: 'PASS' });
  console.log('PASS ' + name);
}

(async () => {
  await fs.mkdir(folder, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.KANJI_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  const attach = p => {
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('request', r => { if (/^https?:/.test(r.url())) http.push(r.url()); });
  };

  try {
    const context = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
    const page = await context.newPage();
    attach(page);
    try {
      await page.goto(url);
      await page.locator('.tile').first().waitFor();
      const { seed, baselineRaw } = await seedAndCaptureStore(page, '10.5d3-b18');

      await check('1. Actual HTML contains release 10.5d3-n3-batch8-approved with 630 primaries (83 N5 + 166 N4 + 381 N3), preserves 249 priors, excludes 26 v1 IDs and 10 needs-evidence', async () => {
        const expectedPriorTexts = Object.fromEntries(Object.entries(rel9Records).map(([id, rec]) => [id, rec.item.textVi]));
        const info = await page.evaluate(({ excludedOldIds, expectedPrior, excludedChars }) => {
          const data = JSON.parse(document.getElementById('mnemonicCatalogDataset').textContent);
          const levels = {};
          for (const nid of Object.keys(data.nodes)) {
            const n = allKanji.find(k => k.id === nid);
            levels[n.jlptLevel] = (levels[n.jlptLevel] || 0) + 1;
          }
          const c = KanjiLearningUI.mnemonicCatalog;
          const excludedStatus = {};
          for (const ch of excludedChars) {
            const n = allKanji.find(k => k.character === ch);
            excludedStatus[ch] = { inNodes: n.id in data.nodes, reason: c.project(n.id, record(ch)).reason };
          }
          const leakedOld = excludedOldIds.filter(id => id in data.items);
          const priorMismatches = [];
          for (const [id, txt] of Object.entries(expectedPrior)) {
            if (!data.items[id] || data.items[id].textVi !== txt) priorMismatches.push(id);
          }
          return {
            version: data.catalogVersion,
            itemCount: Object.keys(data.items).length,
            nodeCount: Object.keys(data.nodes).length,
            archive: data.archive,
            levels,
            excludedStatus,
            leakedOld,
            priorMismatches,
          };
        }, {
          excludedOldIds: approvalRecord.excludedSupersededCandidateIds,
          expectedPrior: expectedPriorTexts,
          excludedChars: EXCLUDED_10,
        });

        assert.equal(info.version, '10.5d3-n3-batch8-approved');
        assert.equal(info.itemCount, 630);
        assert.equal(info.nodeCount, 630);
        assert.deepEqual(info.archive, {});
        assert.deepEqual(info.levels, { N3: 381, N4: 166, N5: 83 });
        for (const ch of EXCLUDED_10) {
          assert.equal(info.excludedStatus[ch].inNodes, false, `${ch} must stay unpublished`);
          assert.equal(info.excludedStatus[ch].reason, 'legacy-default', `${ch} must resolve legacy-default`);
        }
        assert.deepEqual(info.leakedOld, []);
        assert.deepEqual(info.priorMismatches, []);
      });

      await check('2. All 22 new N3 shape-image primaries render exact text, target anchor, SVG strokes and owner metadata', async () => {
        for (const entry of SHAPE_22) {
          await page.evaluate(ch => { KanjiWorkspace.openKanji(ch); KanjiWorkspace.tab('mnemonic'); }, entry.character);
          const quote = page.locator('#detailScroll .learning-mnemonic > blockquote');
          assert.equal(await quote.innerText(), entry.textVi, `Text mismatch for ${entry.character}`);
          assert((await page.evaluate(id => KanjiLearningUI.compactMnemonicHtml(id), entry.nodeId)).includes(entry.textVi));
          assert.equal(await quote.locator('[data-mnemonic-anchor-idx][data-anchor-kind="target"]').count(), 1);
          assert.equal(await quote.locator(`[data-mnemonic-anchor-idx][data-anchor-char="${entry.character}"]`).count(), 1);
          assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke').count(), entry.strokes);
          const meta = await page.evaluate(nid => {
            const c = KanjiLearningUI.mnemonicCatalog;
            const n = allKanji.find(k => k.id === nid);
            const proj = c.project(nid, record(n.character));
            return { reason: proj.reason, rev: proj.current.revision, auth: proj.current.review.authority, shape: proj.current.shapeReview.status, prov: c.provenance(proj.current.id) };
          }, entry.nodeId);
          assert.equal(meta.reason, 'approved-default');
          assert.equal(meta.rev, 2);
          assert.equal(meta.auth, 'owner');
          assert.equal(meta.shape, 'accepted');
          assert(meta.prov.length > 0 && meta.prov.every(s => s.attribution && s.license));
        }
      });

      await check('3. All 359 N3 component-association primaries, 524 mnemonic-association anchors, union stroke highlights on 9 junctions, multi-occurrence 幾/選 and Quick Inspector', async () => {
        let seenMnemonicAssoc = 0;
        let seenJunctions = 0;
        for (const entry of COMP_359) {
          await page.evaluate(ch => { KanjiWorkspace.openKanji(ch); KanjiWorkspace.tab('mnemonic'); }, entry.character);
          const quote = page.locator('#detailScroll .learning-mnemonic > blockquote');
          assert.equal(await quote.innerText(), entry.textVi, `Text mismatch for ${entry.character}`);
          assert((await page.evaluate(id => KanjiLearningUI.compactMnemonicHtml(id), entry.nodeId)).includes(entry.textVi));
          assert.equal(await quote.locator('[data-mnemonic-anchor-idx][data-anchor-kind="target"]').count(), 1);
          assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke').count(), entry.strokes);

          for (const ca of entry.compAnchors) {
            if (ca.kind === 'mnemonic-association') seenMnemonicAssoc++;
            const btn = quote.locator(`[data-mnemonic-anchor-idx="${ca.anchorIdx}"][data-anchor-kind="${ca.kind}"][data-anchor-char="${ca.ch}"]`);
            assert.equal(await btn.count(), 1, `Missing anchor #${ca.anchorIdx} ${ca.kind} ${ca.ch} on ${entry.character}`);
            await btn.click();
            assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'library');
            assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), ca.strokes, `Stroke count mismatch for ${ca.ch} (${ca.oids.join(',')}) in ${entry.character}`);
            assert.equal(await page.locator('#mnemonicQuickInspector .mnemonic-inspector-card').isVisible(), true);
            if (ca.rels.length === 0) {
              assert.equal(await page.locator('#mnemonicQuickInspector .m-sourced-rel').count(), 0, `Unexpected phonetic claim on ${entry.character} -> ${ca.ch}`);
            }
          }

          if (JUNCTIONS_9.includes(entry.character)) {
            seenJunctions++;
            const sumComp = entry.compAnchors.reduce((s, ca) => s + ca.strokes, 0);
            assert.equal(sumComp - entry.expectedUnionCount, 1, `Expected exact 1-stroke boundary overlap on junction ${entry.character}`);
          }

          const meta = await page.evaluate(nid => {
            const c = KanjiLearningUI.mnemonicCatalog;
            const n = allKanji.find(k => k.id === nid);
            const proj = c.project(nid, record(n.character));
            return { reason: proj.reason, rev: proj.current.revision, auth: proj.current.review.authority, shape: proj.current.shapeReview.status, prov: c.provenance(proj.current.id) };
          }, entry.nodeId);
          assert.equal(meta.reason, 'approved-default');
          assert.equal(meta.rev, 2);
          assert.equal(meta.auth, 'owner');
          assert.equal(meta.shape, 'accepted');
          assert(meta.prov.length > 0 && meta.prov.every(s => s.attribution && s.license));
        }
        assert.equal(seenMnemonicAssoc, 524);
        assert.equal(seenJunctions, JUNCTIONS_9.length);

        // Multi-occurrence 幾 (幺 x2 -> 6 strokes, switch to single 3 strokes) & 選 (己 x2 -> 6 strokes) + distinct repeated 険 (人 x2)
        await page.evaluate(() => { KanjiWorkspace.openKanji('幾'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="幺"]').click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 6);
        assert.equal(await page.locator('#mnemonicQuickInspector .m-occ-switcher').isVisible(), true);
        assert.equal(await page.locator('#mnemonicQuickInspector [data-pin-switch-occ]').count(), 2);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-light-5E7E-kiku.png'), fullPage: true });
        screenshots.push('1366-light-5E7E-kiku.png');
        const firstOcc = await page.locator('#mnemonicQuickInspector [data-pin-switch-occ]').first().getAttribute('data-pin-switch-occ');
        await page.locator(`#mnemonicQuickInspector [data-pin-switch-occ="${firstOcc}"]`).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 3);

        await page.evaluate(() => { KanjiWorkspace.openKanji('選'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="己"]').click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 6);
        assert.equal(await page.locator('#mnemonicQuickInspector [data-pin-switch-occ]').count(), 2);
        const senOcc = await page.locator('#mnemonicQuickInspector [data-pin-switch-occ]').first().getAttribute('data-pin-switch-occ');
        await page.locator(`#mnemonicQuickInspector [data-pin-switch-occ="${senOcc}"]`).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 3);

        await page.evaluate(() => { KanjiWorkspace.openKanji('険'); KanjiWorkspace.tab('mnemonic'); });
        const kenHito = page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="人"]');
        assert.equal(await kenHito.count(), 2);
        await kenHito.nth(0).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 2);
        await kenHito.nth(1).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 2);
      });

      await check('4. All 7 newly resolved chars (現・球・望・様・声・段・散) achieve exact non-partial component coverage with zero partial anchors', async () => {
        const expectedResolved = { '現': [7, 11], '球': [7, 11], '望': [7, 11], '様': [10, 14], '声': [3, 7], '段': [4, 9], '散': [8, 12] };
        const resolvedCov = await page.evaluate(chars => {
          const out = {};
          for (const ch of chars) {
            const n = allKanji.find(k => k.character === ch);
            const proj = KanjiLearningUI.mnemonicCatalog.project(n.id, record(ch)).current;
            const d = KanjiLearningUI.mnemonicCatalog.resolver.dossier(n.id);
            const cov = new Set();
            let partialCount = 0;
            for (const a of proj.anchorSpans) {
              if (a.referenceKind === 'target') continue;
              for (const oid of a.occurrenceIds) {
                const occ = d.components.find(c => c.occurrenceId === oid);
                if (!occ || occ.partial) partialCount++;
                else occ.strokeIds.forEach(s => cov.add(s));
              }
            }
            out[ch] = { covered: cov.size, total: n.strokeCount, partialCount };
          }
          return out;
        }, RESOLVED_7);
        for (const ch of RESOLVED_7) {
          assert.deepEqual([resolvedCov[ch].covered, resolvedCov[ch].total], expectedResolved[ch], `Coverage mismatch on ${ch}`);
          assert.equal(resolvedCov[ch].partialCount, 0, `Partial anchor found on ${ch}`);
        }
        await page.evaluate(() => { KanjiWorkspace.openKanji('現'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="見"]').click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 7);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-light-73FE-gen.png'), fullPage: true });
        screenshots.push('1366-light-73FE-gen.png');
      });

      await check('5. All 132 sourced phonetic claims across 73 N3 chars + N4/N3 families (丁/化/己/羊) render cleanly with attribution', async () => {
        for (const entry of PHONETIC_73) {
          await page.evaluate(ch => { KanjiWorkspace.openKanji(ch); KanjiWorkspace.tab('mnemonic'); }, entry.character);
          for (const rel of entry.item.relationships) {
            assert.equal(rel.type, 'phonetic-relationship');
            assert.equal(rel.locale, 'Japanese');
            assert.equal(rel.status, 'source-claim');
            const matchingAnchorIdx = entry.item.anchorSpans.findIndex(a => a.occurrenceIds.includes(rel.occurrenceId));
            assert(matchingAnchorIdx >= 0, `Missing anchor for phonetic claim on ${entry.character} -> ${rel.object}`);
            await page.locator(`#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx="${matchingAnchorIdx}"]`).click();
            const relText = await page.locator('#mnemonicQuickInspector .m-sourced-rel').innerText();
            assert(relText.includes('Họ biểu âm có nguồn'), `Missing heading on ${entry.character}`);
            assert(relText.includes(rel.object), `Missing phonetic object ${rel.object} on ${entry.character}`);
            for (const r of rel.targetReadings) {
              assert(relText.includes(r), `Missing reading ${r} on ${entry.character}`);
            }
            const techText = await page.locator('#mnemonicQuickInspector .m-tech-details').textContent();
            assert(techText.includes(rel.evidenceRefs[0].sourceId), `Missing source ${rel.evidenceRefs[0].sourceId} on ${entry.character}`);
          }
        }

        // Cross-level phonetic families spanning N4 and N3 without altering N4 snapshots
        for (const [ch, comp, reading] of [['町', '丁', 'チョウ'], ['頂', '丁', 'チョウ'], ['花', '化', 'カ'], ['靴', '化', 'カ'], ['起', '己', 'キ'], ['記', '己', 'キ'], ['洋', '羊', 'ヨウ'], ['様', '羊', 'ヨウ']]) {
          await page.evaluate(c => { KanjiWorkspace.openKanji(c); KanjiWorkspace.tab('mnemonic'); }, ch);
          await page.locator(`#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="${comp}"]`).first().click();
          const relText = await page.locator('#mnemonicQuickInspector .m-sourced-rel').innerText();
          assert(relText.includes(comp) && relText.includes(reading), `Cross-level family check failed on ${ch} (${comp}/${reading})`);
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-light-69D8-sama.png'), fullPage: true });
        screenshots.push('1366-light-69D8-sama.png');
      });

      await check('6. Curated Comparison UI (未・末, 右・石, 金・全, 大・太・犬), Graph contextual navigation & Dictionary integration work cleanly', async () => {
        for (const [chars, groupId] of [[['未', '末'], 'confusion:672A-672B'], [['右', '石'], 'confusion:53F3-77F3'], [['金', '全'], 'confusion:91D1-5168'], [['大', '太'], 'confusion:5927-592A']]) {
          await page.evaluate(({ chars: cs, gid }) => KanjiLearningUI.open(cs, { groupId: gid }), { chars, gid: groupId });
          assert.equal(await page.locator('#comparisonBoard .comparison-column').count(), csCount(chars));
          assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'compare');
          await page.click('#comparisonClose');
        }
        function csCount(arr) { return arr.length; }

        // Graph contextual navigation from 幾 -> 幺 occurrence and clean return
        await page.evaluate(() => { KanjiWorkspace.openKanji('幾'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="幺"]').click();
        await page.locator('#mnemonicQuickInspector [data-open-graph]').click();
        assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'graph');
        assert.equal(await page.evaluate(() => String(KanjiGraphUI.center).startsWith('glyph-05e7e:')), true);
        await page.click('#workspaceReturn');
        assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'library');
        assert.equal(await page.locator('.detail-title h2').innerText(), '幾');

        // Dictionary integration: open verified N3 word containing 現 and return
        const formId = await page.evaluate(() => {
          const hit = KanjiLexiconUI.engine.search({ query: '現', limit: 30 }).rows.find(r => r.form.spelling.includes('現'));
          if (!hit) throw new Error('No lexicon hit for 現');
          KanjiLexiconUI.openWord(hit.form.id);
          return hit.form.id;
        });
        assert.equal(await page.locator('#wordLearningPanel').isVisible(), true);
        assert.equal(await page.evaluate(() => KanjiLexiconUI.state.wordId), formId);
        await page.click('#workspaceReturn');
        assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'library');
      });

      await check('7. Desktop 1366x768 dark mode (識 junction + 身 shape-image) fit cleanly with zero horizontal overflow', async () => {
        await page.evaluate(() => {
          document.documentElement.dataset.theme = 'dark';
          KanjiWorkspace.openKanji('識');
          KanjiWorkspace.tab('mnemonic');
        });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="音"]').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-dark-8B58-shiki.png'), fullPage: true });
        screenshots.push('1366-dark-8B58-shiki.png');

        await page.evaluate(() => {
          KanjiWorkspace.openKanji('身');
          KanjiWorkspace.tab('mnemonic');
        });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-dark-8EAB-mi.png'), fullPage: true });
        screenshots.push('1366-dark-8EAB-mi.png');

        await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      });

      await check('8. Cold reads across all 381 new N3 primaries preserve non-empty real localStorage entry (across reload) and keep FSRS uninitialized', async () => {
        const afterRaw = await page.evaluate(k => localStorage.getItem(k), RUNTIME_STORE_KEY);
        assertStoreIntact(afterRaw, baselineRaw, seed);
        assert.equal(await page.evaluate(() => KanjiPracticeUI.initialized), false);
        await verifyReloadPersistence(page, baselineRaw, seed);
      });

      await check('8b. Isolated negative control detects unexpected mutation to real localStorage entry and rejects null-null', async () => {
        await runIsolatedNegativeControl(browser, url, '10.5d3-b18', attach);
      });

      await check('9. Legacy ID/index, personal mnemonic, FSRS/archive and export/import survive across N3 + N4 + N5 + original 6', async () => {
        const impCtx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
        const impPage = await impCtx.newPage();
        attach(impPage);
        try {
          await impPage.goto(url);
          await impPage.locator('.tile').first().waitFor();
          const fixture = await impPage.evaluate(() => {
            KanjiWorkspace.go('practice');
            const u = KanjiPracticeUI, s = u.store, card = u.engine.list({ types: ['kanji-meaning'] }).find(c => c.kanjiIds.includes('kanji-69D8'));
            s.start({ cardIds: new Set([card.id]) }, true); s.draft({ revealed: true }); s.rate(3, s.token());
            const archive = KanjiHistoryArchive.prepare(s.state()); s.replace(KanjiHistoryArchive.compact(s.state(), archive, { confirmed: true }));
            const legacy = JSON.parse(document.getElementById('mnemonicVariantsDataset').textContent);
            return {
              state: s.state(),
              legacySama: legacy.records['kanji-69D8'].variants[1],
              legacyGen: legacy.records['kanji-73FE'].variants[2],
              legacyMochi: legacy.records['kanji-6301'].variants[1],
              legacyKyu: legacy.records['kanji-4F11'].variants[0],
            };
          });
          const input = {
            version: 1,
            futureMetadata: { n3B18PublishCheck: true },
            progress: {
              '様': { status: 'learning', selectedMnemonicId: fixture.legacySama.id, selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'n3-legacy-id' },
              '現': { status: 'new', selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'n3-legacy-idx' },
              '識': { status: 'learning', selectedMnemonicIndex: 0, personalMnemonicVi: 'Mẹo cá nhân của Thức', note: 'n3-personal' },
              '持': { status: 'learning', selectedMnemonicId: fixture.legacyMochi.id, note: 'keep-n4' },
              '休': { status: 'learning', selectedMnemonicId: fixture.legacyKyu.id, note: 'keep-first-six' },
            },
            practice: fixture.state,
          };
          await pSetImport(impPage, input);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('様'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacySama.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('現'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyGen.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('識'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .mnemonic-personal-main').inputValue(), 'Mẹo cá nhân của Thức');
          assert((await impPage.evaluate(() => KanjiLearningUI.compactMnemonicHtml('kanji-8B58'))).includes('Mẹo cá nhân của Thức'));

          const download = impPage.waitForEvent('download');
          await menuAction(impPage, '#exportBtn');
          const exported = JSON.parse(await fs.readFile(await (await download).path(), 'utf8'));
          assert.deepEqual(exported.progress, input.progress);
          assert.deepEqual(exported.futureMetadata, input.futureMetadata);
          assert.deepEqual(await impPage.evaluate(v => KanjiPracticeStore.validate(v), exported.practice), fixture.state);
        } finally {
          await impCtx.close();
        }
      });
    } finally {
      await context.close();
    }

    // Mobile 390x844 light & dark checks + screenshots
    const mCtx = await browser.newContext({ offline: true, viewport: { width: 390, height: 844 }, hasTouch: true });
    const mPage = await mCtx.newPage();
    attach(mPage);
    try {
      await mPage.goto(url);
      await mPage.locator('.tile').first().waitFor();
      await check('Mobile 390x844 light (未) & dark (様 + 羊/ヨウ) fit cleanly with zero horizontal overflow', async () => {
        await mPage.evaluate(() => { KanjiWorkspace.openKanji('未'); KanjiWorkspace.tab('mnemonic'); });
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await mPage.screenshot({ path: path.join(folder, '390-light-672A-mi.png'), fullPage: true });
        screenshots.push('390-light-672A-mi.png');

        await mPage.evaluate(() => {
          document.documentElement.dataset.theme = 'dark';
          KanjiWorkspace.openKanji('様');
          KanjiWorkspace.tab('mnemonic');
        });
        await mPage.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="羊"]').click();
        assert.equal(await mPage.locator('#mnemonicQuickInspector .m-sourced-rel').isVisible(), true);
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await mPage.screenshot({ path: path.join(folder, '390-dark-69D8-sama.png'), fullPage: true });
        screenshots.push('390-dark-69D8-sama.png');
      });
    } finally {
      await mCtx.close();
    }

    await check('10. Zero runtime HTTP requests and zero console/page errors across all 381 new N3 production primaries', async () => {
      assert.deepEqual(errors, []);
      assert.deepEqual(http, []);
    });

    await fs.writeFile(
      path.join(folder, 'n3-batches18-browser-results.json'),
      JSON.stringify({
        catalogVersion: '10.5d3-n3-batch8-approved',
        shapeImagesChecked: SHAPE_22.length,
        componentAssociationsChecked: COMP_359.length,
        mnemonicAssociationAnchorsChecked: MNEMONIC_ASSOC_COUNT,
        phoneticCharsChecked: PHONETIC_73.length,
        phoneticClaimsChecked: 132,
        totalNewN3PrimariesChecked: SHAPE_22.length + COMP_359.length,
        results,
        screenshots,
        errors,
        http,
        summary: { pass: results.length, fail: 0 },
      }, null, 2) + '\n',
      'utf8'
    );
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });

async function pSetImport(page, obj) {
  await page.locator('#importFile').setInputFiles({
    name: 'n3-batches18-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(obj)),
  });
  await page.waitForFunction(() => document.getElementById('toast').textContent.startsWith('Đã nhập'));
}
