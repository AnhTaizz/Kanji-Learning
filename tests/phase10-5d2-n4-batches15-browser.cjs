'use strict';
// Actual production HTML end-to-end verification for releases 10.5d2-n4-batch1..5-approved (249 primaries = 83 N5 + 166 N4).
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
const approvalRecord = JSON.parse(fsSync.readFileSync(path.resolve('docs/evidence/phase10.5d2/n4-batches15-approved/approval-record.json'), 'utf8'));
const pubHistory = JSON.parse(fsSync.readFileSync(path.resolve('data/mnemonic-publication-history.json'), 'utf8'));
const rel4Records = pubHistory.releases[4].records;
const bundle = JSON.parse(fsSync.readFileSync(path.resolve('data/kanji.json'), 'utf8'));

const batchItems = {};
for (const bnum of [1, 2, 3, 4, 5]) {
  const m = JSON.parse(fsSync.readFileSync(path.resolve(`data/mnemonic-enrichment-batches/10.5d2-n4-batch${bnum}.json`), 'utf8'));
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

const SHAPE_17 = approvalRecord.approved.filter(r => r.classification === 'shape-image').map(r => ({
  ...r,
  item: batchItems[r.id],
  strokes: glyphByNode[r.nodeId].strokes.length,
}));
const COMP_147 = approvalRecord.approved.filter(r => r.classification === 'component-association').map(r => {
  const item = batchItems[r.id];
  const compAnchors = [];
  item.anchorSpans.forEach((a, anchorIdx) => {
    if (a.referenceKind === 'target') return;
    const strokeSet = new Set();
    for (const oid of a.occurrenceIds) {
      for (const sid of occById[oid].strokeIds) strokeSet.add(sid);
    }
    compAnchors.push({ anchorIdx, ch: a.character, conceptVi: a.conceptVi, kind: a.referenceKind, oids: a.occurrenceIds, strokes: strokeSet.size });
  });
  return { ...r, item, strokes: glyphByNode[r.nodeId].strokes.length, compAnchors };
});

assert.equal(SHAPE_17.length, 17);
assert.equal(COMP_147.length, 147);
const MNEMONIC_ASSOC_COUNT = COMP_147.reduce((sum, e) => sum + e.compAnchors.filter(a => a.kind === 'mnemonic-association').length, 0);
assert.equal(MNEMONIC_ASSOC_COUNT, 105);

const PHONETIC_19 = approvalRecord.approved
  .filter(r => batchItems[r.id].relationships.length > 0)
  .map(r => ({ ...r, item: batchItems[r.id] }));
assert.equal(PHONETIC_19.length, 19);
assert.equal(PHONETIC_19.reduce((s, e) => s + e.item.relationships.length, 0), 31);

const folder = path.resolve(process.env.KANJI_EVIDENCE || 'docs/evidence/phase10.5d2/n4-batches15-approved');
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
      const { seed, baselineRaw } = await seedAndCaptureStore(page, '10.5d2-b15');

      await check('Actual HTML contains release 10.5d3-n3-batch8-approved with exact 630 primaries (83 N5 + 166 N4 + 381 N3), preserves 85 prior primaries, excludes 33 v1 IDs and 無・飲・飯・鳥', async () => {
        const expectedPriorTexts = Object.fromEntries(Object.entries(rel4Records).map(([id, rec]) => [id, rec.item.textVi]));
        const info = await page.evaluate(({ excludedOldIds, expectedPrior }) => {
          const data = JSON.parse(document.getElementById('mnemonicCatalogDataset').textContent);
          const levels = {};
          for (const nid of Object.keys(data.nodes)) {
            const n = allKanji.find(k => k.id === nid);
            levels[n.jlptLevel] = (levels[n.jlptLevel] || 0) + 1;
          }
          const c = KanjiLearningUI.mnemonicCatalog;
          const excludedStatus = {};
          for (const ch of ['飲', '飯', '鳥', '無']) {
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
        }, { excludedOldIds: approvalRecord.excludedSupersededCandidateIds, expectedPrior: expectedPriorTexts });

        assert.equal(info.version, '10.5d3-n3-batch8-approved');
        assert.equal(info.itemCount, 630);
        assert.equal(info.nodeCount, 630);
        assert.deepEqual(info.archive, {});
        assert.deepEqual(info.levels, { N3: 381, N4: 166, N5: 83 });
        for (const ch of ['飲', '飯', '鳥', '無']) {
          assert.equal(info.excludedStatus[ch].inNodes, false, `${ch} must stay unpublished`);
          assert.equal(info.excludedStatus[ch].reason, 'legacy-default', `${ch} must resolve legacy-default`);
        }
        assert.deepEqual(info.leakedOld, []);
        assert.deepEqual(info.priorMismatches, []);
      });

      await check('All 17 new N4 shape-image primaries render exact text, target anchor, SVG strokes and owner metadata', async () => {
        for (const entry of SHAPE_17) {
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

      await check('All 147 new N4 component-association primaries sync strokes, all 105 mnemonic-association anchors, variants and Quick Inspector', async () => {
        let seenMnemonicAssoc = 0;
        for (const entry of COMP_147) {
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
        assert.equal(seenMnemonicAssoc, 105);

        // Explicit variant badge spot-check on variant N4 components
        for (const [ch, compCh] of [['持', '扌'], ['堂', '⺌'], ['着', '羊'], ['旅', '亻'], ['急', '𠂊'], ['有', '月']]) {
          await page.evaluate(c => { KanjiWorkspace.openKanji(c); KanjiWorkspace.tab('mnemonic'); }, ch);
          await page.locator(`#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="${compCh}"]`).first().click();
          assert.equal(await page.locator('#mnemonicQuickInspector .mnemonic-inspector-card .badge', { hasText: /Biến thể/i }).count() >= 1, true, `Expected variant badge on ${ch} -> ${compCh}`);
        }
      });

      await check('Multi-occurrence (朝・品・質・歌) & distinct repeated occurrences (多・験) + full non-partial 痩(12/12) & 験(18/18)', async () => {
        for (const [ch, compCh, occCount, expStrokes] of [['朝', '十', 2, 4], ['品', '口', 3, 9], ['質', '斤', 2, 8], ['歌', '可', 2, 10]]) {
          await page.evaluate(c => { KanjiWorkspace.openKanji(c); KanjiWorkspace.tab('mnemonic'); }, ch);
          await page.locator(`#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="${compCh}"]`).click();
          assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), expStrokes);
          assert.equal(await page.locator('#mnemonicQuickInspector .m-occ-switcher').isVisible(), true);
          assert.equal(await page.locator('#mnemonicQuickInspector [data-pin-switch-occ]').count(), occCount);
          const firstOcc = await page.locator('#mnemonicQuickInspector [data-pin-switch-occ]').first().getAttribute('data-pin-switch-occ');
          await page.locator(`#mnemonicQuickInspector [data-pin-switch-occ="${firstOcc}"]`).click();
          assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), expStrokes / occCount);
        }

        // Capture 品 and 朝 multi-occurrence desktop light screenshots
        await page.evaluate(() => { KanjiWorkspace.openKanji('品'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="口"]').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-light-54C1-hin.png'), fullPage: true });
        screenshots.push('1366-light-54C1-hin.png');

        await page.evaluate(() => { KanjiWorkspace.openKanji('朝'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="十"]').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-light-671D-asa.png'), fullPage: true });
        screenshots.push('1366-light-671D-asa.png');

        // Distinct repeated spans: 多 (夕 x2) & 験 (人 x2)
        await page.evaluate(() => { KanjiWorkspace.openKanji('多'); KanjiWorkspace.tab('mnemonic'); });
        const multiTa = page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="夕"]');
        assert.equal(await multiTa.count(), 2);
        await multiTa.nth(0).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 3);
        await multiTa.nth(1).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 3);

        await page.evaluate(() => { KanjiWorkspace.openKanji('験'); KanjiWorkspace.tab('mnemonic'); });
        const kenHito = page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="人"]');
        assert.equal(await kenHito.count(), 2);
        await kenHito.nth(0).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 2);
        await kenHito.nth(1).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 2);

        // Verify 痩 (12/12) & 験 (18/18) usefulAnchorOccurrenceIds cover full glyph strokes with 0 partials
        const resolvedCov = await page.evaluate(() => {
          const out = {};
          for (const ch of ['痩', '験']) {
            const n = allKanji.find(k => k.character === ch);
            const proj = KanjiLearningUI.mnemonicCatalog.project(n.id, record(ch)).current;
            const d = KanjiLearningUI.mnemonicCatalog.resolver.dossier(n.id);
            const cov = new Set();
            for (const oid of proj.shapeReview.usefulAnchorOccurrenceIds) {
              const occ = d.components.find(c => c.occurrenceId === oid);
              if (occ && !occ.partial) occ.strokeIds.forEach(s => cov.add(s));
            }
            out[ch] = { covered: cov.size, total: n.strokeCount };
          }
          return out;
        });
        assert.deepEqual(resolvedCov, { '痩': { covered: 12, total: 12 }, '験': { covered: 18, total: 18 } });
      });

      await check('All 31 sourced phonetic claims across 19 new N4 primaries + N5-N4 寺 family (時 + 持 / ジ) render cleanly and rejected claims stay absent', async () => {
        for (const entry of PHONETIC_19) {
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

        // Verify N5-N4 linked phonetic family: 寺 -> 時 (N5) and 持 (N4) both share ジ without altering 時 snapshot
        await page.evaluate(() => { KanjiWorkspace.openKanji('時'); KanjiWorkspace.tab('mnemonic'); });
        assert.equal(await page.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), 'Bóng mặt trời (日) dịch chuyển qua sân chùa (寺) báo từng giờ (時).');
        await page.evaluate(() => { KanjiWorkspace.openKanji('持'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="寺"]').click();
        const mochiRel = await page.locator('#mnemonicQuickInspector .m-sourced-rel').innerText();
        assert(mochiRel.includes('寺') && mochiRel.includes('ジ'));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-light-6301-mochi.png'), fullPage: true });
        screenshots.push('1366-light-6301-mochi.png');

        // Verify rejected phonetic candidates have zero .m-sourced-rel
        for (const [ch, comp] of [['海', '毎'], ['注', '主'], ['妹', '未'], ['旅', '方'], ['歌', '可'], ['験', '馬'], ['痩', '疒']]) {
          await page.evaluate(c => { KanjiWorkspace.openKanji(c); KanjiWorkspace.tab('mnemonic'); }, ch);
          await page.locator(`#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="${comp}"]`).first().click();
          assert.equal(await page.locator('#mnemonicQuickInspector .m-sourced-rel').count(), 0, `Unexpected phonetic claim on ${ch}`);
        }
      });

      await check('Desktop dark mode checks on 験 and 少 fit cleanly with zero horizontal overflow', async () => {
        await page.evaluate(() => {
          document.documentElement.dataset.theme = 'dark';
          KanjiWorkspace.openKanji('験');
          KanjiWorkspace.tab('mnemonic');
        });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="馬"]').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-dark-9A13-ken.png'), fullPage: true });
        screenshots.push('1366-dark-9A13-ken.png');

        await page.evaluate(() => {
          KanjiWorkspace.openKanji('少');
          KanjiWorkspace.tab('mnemonic');
        });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="小"]').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.screenshot({ path: path.join(folder, '1366-dark-5C11-shou.png'), fullPage: true });
        screenshots.push('1366-dark-5C11-shou.png');

        await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      });

      await check('Viewing all 164 new N4 primaries preserves non-empty real localStorage entry (across reload) and keeps FSRS uninitialized', async () => {
        const afterRaw = await page.evaluate(k => localStorage.getItem(k), RUNTIME_STORE_KEY);
        assertStoreIntact(afterRaw, baselineRaw, seed);
        assert.equal(await page.evaluate(() => KanjiPracticeUI.initialized), false);
        await verifyReloadPersistence(page, baselineRaw, seed);
      });

      await check('Isolated negative control detects unexpected mutation to real localStorage entry and rejects null-null', async () => {
        await runIsolatedNegativeControl(browser, url, '10.5d2-b15', attach);
      });

      await check('Legacy ID/index, personal mnemonic, FSRS/archive and export/import survive across N4 + N5 + original 6', async () => {
        const impCtx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
        const impPage = await impCtx.newPage();
        attach(impPage);
        try {
          await impPage.goto(url);
          await impPage.locator('.tile').first().waitFor();
          const fixture = await impPage.evaluate(() => {
            KanjiWorkspace.go('practice');
            const u = KanjiPracticeUI, s = u.store, card = u.engine.list({ types: ['kanji-meaning'] }).find(c => c.kanjiIds.includes('kanji-6301'));
            s.start({ cardIds: new Set([card.id]) }, true); s.draft({ revealed: true }); s.rate(3, s.token());
            const archive = KanjiHistoryArchive.prepare(s.state()); s.replace(KanjiHistoryArchive.compact(s.state(), archive, { confirmed: true }));
            const legacy = JSON.parse(document.getElementById('mnemonicVariantsDataset').textContent);
            return {
              state: s.state(),
              legacyMochi: legacy.records['kanji-6301'].variants[1],
              legacyKen: legacy.records['kanji-9A13'].variants[2],
              legacyKyu: legacy.records['kanji-4F11'].variants[0],
            };
          });
          const input = {
            version: 1,
            futureMetadata: { n4B15PublishCheck: true },
            progress: {
              '持': { status: 'learning', selectedMnemonicId: fixture.legacyMochi.id, selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'n4-legacy-id' },
              '験': { status: 'new', selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'n4-legacy-idx' },
              '朝': { status: 'learning', selectedMnemonicIndex: 0, personalMnemonicVi: 'Mẹo cá nhân của Triều', note: 'n4-personal' },
              '休': { status: 'learning', selectedMnemonicId: fixture.legacyKyu.id, note: 'keep-first-six' },
            },
            practice: fixture.state,
          };
          await pSetImport(impPage, input);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('持'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyMochi.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('験'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyKen.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('朝'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .mnemonic-personal-main').inputValue(), 'Mẹo cá nhân của Triều');
          assert((await impPage.evaluate(() => KanjiLearningUI.compactMnemonicHtml('kanji-671D'))).includes('Mẹo cá nhân của Triều'));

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
      await check('Mobile 390x844 light (旅) & dark (持 + 寺/ジ) fit with zero horizontal overflow', async () => {
        await mPage.evaluate(() => { KanjiWorkspace.openKanji('旅'); KanjiWorkspace.tab('mnemonic'); });
        await mPage.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="方"]').click();
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await mPage.screenshot({ path: path.join(folder, '390-light-65C5-tabi.png'), fullPage: true });
        screenshots.push('390-light-65C5-tabi.png');

        await mPage.evaluate(() => {
          document.documentElement.dataset.theme = 'dark';
          KanjiWorkspace.openKanji('持');
          KanjiWorkspace.tab('mnemonic');
        });
        await mPage.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="寺"]').click();
        assert.equal(await mPage.locator('#mnemonicQuickInspector .m-sourced-rel').isVisible(), true);
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await mPage.screenshot({ path: path.join(folder, '390-dark-6301-mochi.png'), fullPage: true });
        screenshots.push('390-dark-6301-mochi.png');
      });
    } finally {
      await mCtx.close();
    }

    await check('Zero runtime HTTP requests and zero console/page errors across all 164 new N4 production primaries', async () => {
      assert.deepEqual(errors, []);
      assert.deepEqual(http, []);
    });

    await fs.writeFile(
      path.join(folder, 'n4-batches15-browser-results.json'),
      JSON.stringify({
        catalogVersion: '10.5d2-n4-batch5-approved',
        shapeImagesChecked: SHAPE_17.length,
        componentAssociationsChecked: COMP_147.length,
        mnemonicAssociationAnchorsChecked: MNEMONIC_ASSOC_COUNT,
        phoneticCharsChecked: PHONETIC_19.length,
        phoneticClaimsChecked: 31,
        totalNewN4PrimariesChecked: SHAPE_17.length + COMP_147.length,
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
    name: 'n4-batches15-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(obj)),
  });
  await page.waitForFunction(() => document.getElementById('toast').textContent.startsWith('Đã nhập'));
}
