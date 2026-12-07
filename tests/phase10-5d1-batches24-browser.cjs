'use strict';
// Actual production HTML end-to-end verification for releases 10.5d1-n5-batch2..4-approved (85 primaries = 83 N5 + 2 N4).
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
const approvalRecord = JSON.parse(fsSync.readFileSync(path.resolve('docs/evidence/phase10.5d1/n5-batches24-approved/approval-record.json'), 'utf8'));
const bundle = JSON.parse(fsSync.readFileSync(path.resolve('data/kanji.json'), 'utf8'));
const batchItems = {};
for (const bnum of [2, 3, 4]) {
  const m = JSON.parse(fsSync.readFileSync(path.resolve(`data/mnemonic-enrichment-batches/10.5d1-n5-batch${bnum}.json`), 'utf8'));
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

const SHAPE_25 = approvalRecord.approved.filter(r => r.classification === 'shape-image').map(r => ({
  ...r,
  item: batchItems[r.id],
  strokes: glyphByNode[r.nodeId].strokes.length,
}));
const COMP_34 = approvalRecord.approved.filter(r => r.classification === 'component-association').map(r => {
  const item = batchItems[r.id];
  const compAnchors = item.anchorSpans.filter(a => a.referenceKind !== 'target').map(a => {
    const strokeSet = new Set();
    for (const oid of a.occurrenceIds) {
      for (const sid of occById[oid].strokeIds) strokeSet.add(sid);
    }
    return { ch: a.character, conceptVi: a.conceptVi, kind: a.referenceKind, oids: a.occurrenceIds, strokes: strokeSet.size };
  });
  return { ...r, item, strokes: glyphByNode[r.nodeId].strokes.length, compAnchors };
});

assert.equal(SHAPE_25.length, 25);
assert.equal(COMP_34.length, 34);

const folder = path.resolve(process.env.KANJI_EVIDENCE || '.work/batches24-approved-browser');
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
      const { seed, baselineRaw } = await seedAndCaptureStore(page, '10.5d1-b24');

      await check('Actual HTML contains release 10.5d3-n3-batch8-approved preserving exact 59 Batches 2-4 N5 primaries, 無 excluded, and 0 superseded v1 published', async () => {
        const info = await page.evaluate((excludedOldIds) => {
          const data = JSON.parse(document.getElementById('mnemonicCatalogDataset').textContent);
          const levels = {};
          for (const nid of Object.keys(data.nodes)) {
            const n = allKanji.find(k => k.id === nid);
            levels[n.jlptLevel] = (levels[n.jlptLevel] || 0) + 1;
          }
          const c = KanjiLearningUI.mnemonicCatalog;
          const muProj = c.project('kanji-7121', record('無'));
          const leakedOld = excludedOldIds.filter(id => id in data.items);
          return {
            version: data.catalogVersion,
            itemCount: Object.keys(data.items).length,
            nodeCount: Object.keys(data.nodes).length,
            archive: data.archive,
            levels,
            hasMuNode: 'kanji-7121' in data.nodes,
            muReason: muProj.reason,
            leakedOld,
          };
        }, approvalRecord.excludedSupersededCandidateIds);
        assert.equal(info.version, '10.5d3-n3-batch8-approved');
        assert.equal(info.itemCount, 630);
        assert.equal(info.nodeCount, 630);
        assert.deepEqual(info.archive, {});
        assert.deepEqual(info.levels, { N3: 381, N4: 166, N5: 83 });
        assert.equal(info.hasMuNode, false);
        assert.equal(info.muReason, 'legacy-default');
        assert.deepEqual(info.leakedOld, []);
      });

      await check('All 25 new Batches 2-4 shape-image primaries render exact text, target anchor, SVG strokes and owner metadata', async () => {
        for (const entry of SHAPE_25) {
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

      await check('All 34 new Batches 2-4 component-association primaries sync strokes, anchors (incl. mnemonic-association & variant), and Quick Inspector', async () => {
        for (const entry of COMP_34) {
          await page.evaluate(ch => { KanjiWorkspace.openKanji(ch); KanjiWorkspace.tab('mnemonic'); }, entry.character);
          const quote = page.locator('#detailScroll .learning-mnemonic > blockquote');
          assert.equal(await quote.innerText(), entry.textVi, `Text mismatch for ${entry.character}`);
          assert((await page.evaluate(id => KanjiLearningUI.compactMnemonicHtml(id), entry.nodeId)).includes(entry.textVi));
          assert.equal(await quote.locator('[data-mnemonic-anchor-idx][data-anchor-kind="target"]').count(), 1);
          assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke').count(), entry.strokes);

          for (const ca of entry.compAnchors) {
            const btn = quote.locator(`[data-mnemonic-anchor-idx][data-anchor-kind="${ca.kind}"][data-anchor-char="${ca.ch}"]`);
            assert.equal(await btn.count(), 1, `Missing ${ca.kind} anchor ${ca.ch} on ${entry.character}`);
            await btn.click();
            assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'library');
            assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), ca.strokes, `Stroke count mismatch for ${ca.ch} in ${entry.character}`);
            assert.equal(await page.locator('#mnemonicQuickInspector .mnemonic-inspector-card').isVisible(), true);
          }

          if (entry.character === '電') {
            assert.equal(await page.locator('#mnemonicQuickInspector .mnemonic-inspector-card .badge', { hasText: /Biến thể/i }).count() >= 1, true);
            const denShot = '1366-light-96FB-den.png';
            await page.screenshot({ path: path.join(folder, denShot), fullPage: true });
            screenshots.push(denShot);
          }
        }

        // Explicit check of mnemonic-association anchors & variant badges
        for (const [ch, compCh] of [['友', '又'], ['南', '十'], ['左', '工'], ['前', '月']]) {
          await page.evaluate(c => { KanjiWorkspace.openKanji(c); KanjiWorkspace.tab('mnemonic'); }, ch);
          const btn = page.locator(`#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-kind="mnemonic-association"][data-anchor-char="${compCh}"]`);
          assert.equal(await btn.count(), 1, `Expected mnemonic-association anchor on ${ch} -> ${compCh}`);
          await btn.click();
          if (ch === '前') {
            assert.equal(await page.locator('#mnemonicQuickInspector .mnemonic-inspector-card .badge', { hasText: /Biến thể/i }).count() >= 1, true);
          }
        }
      });

      await check('Multi-occurrence anchor on 三 highlights all 3 occurrences (o1, o3, o4) and supports single-occurrence inspection', async () => {
        await page.evaluate(() => { KanjiWorkspace.openKanji('三'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="一"]').click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 3);
        assert.equal(await page.locator('#mnemonicQuickInspector .m-occ-switcher').isVisible(), true);
        assert.equal(await page.locator('#mnemonicQuickInspector [data-pin-switch-occ]').count(), 3);
        const sanShot = '1366-light-4E09-san.png';
        await page.screenshot({ path: path.join(folder, sanShot), fullPage: true });
        screenshots.push(sanShot);

        await page.locator('#mnemonicQuickInspector [data-pin-switch-occ="glyph-04e09:o3"]').click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 1);
      });

      await check('Sourced phonetic series render on 何 (可/カ) and stay absent on 語 (吾) and 気 (气)', async () => {
        await page.evaluate(() => { KanjiWorkspace.openKanji('何'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="可"]').click();
        const relText = await page.locator('#mnemonicQuickInspector .m-sourced-rel').innerText();
        assert(relText.includes('Họ biểu âm có nguồn'));
        assert(relText.includes('可'));
        assert(relText.includes('カ'));
        const details = await page.locator('#mnemonicQuickInspector .m-tech-details').textContent();
        assert(details.includes('kanji-db-data') && details.includes('kanjium'));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const naniShot = '1366-light-4F55-nani.png';
        await page.screenshot({ path: path.join(folder, naniShot), fullPage: true });
        screenshots.push(naniShot);

        for (const [ch, comp] of [['語', '吾'], ['気', '气']]) {
          await page.evaluate(c => { KanjiWorkspace.openKanji(c); KanjiWorkspace.tab('mnemonic'); }, ch);
          await page.locator(`#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="${comp}"]`).click();
          assert.equal(await page.locator('#mnemonicQuickInspector .m-sourced-rel').count(), 0, `Unexpected phonetic rel on ${ch}`);
        }
      });

      await check('Desktop dark mode check on 前 fits cleanly with zero horizontal overflow', async () => {
        await page.evaluate(() => {
          document.documentElement.dataset.theme = 'dark';
          KanjiWorkspace.openKanji('前');
          KanjiWorkspace.tab('mnemonic');
        });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="月"]').click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const maeDark = '1366-dark-524D-mae.png';
        await page.screenshot({ path: path.join(folder, maeDark), fullPage: true });
        screenshots.push(maeDark);
        await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      });

      await check('Viewing all 59 new primaries preserves non-empty real localStorage entry (across reload) and keeps FSRS uninitialized', async () => {
        const afterRaw = await page.evaluate(k => localStorage.getItem(k), RUNTIME_STORE_KEY);
        assertStoreIntact(afterRaw, baselineRaw, seed);
        assert.equal(await page.evaluate(() => KanjiPracticeUI.initialized), false);
        await verifyReloadPersistence(page, baselineRaw, seed);
      });

      await check('Isolated negative control detects unexpected mutation to real localStorage entry and rejects null-null', async () => {
        await runIsolatedNegativeControl(browser, url, '10.5d1-b24', attach);
      });

      await check('Legacy ID/index, personal mnemonic, FSRS/archive and export/import survive across Batches 2-4 + Batch 1 + original 6', async () => {
        const impCtx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
        const impPage = await impCtx.newPage();
        attach(impPage);
        try {
          await impPage.goto(url);
          await impPage.locator('.tile').first().waitFor();
          const fixture = await impPage.evaluate(() => {
            KanjiWorkspace.go('practice');
            const u = KanjiPracticeUI, s = u.store, card = u.engine.list({ types: ['kanji-meaning'] }).find(c => c.kanjiIds.includes('kanji-4F55'));
            s.start({ cardIds: new Set([card.id]) }, true); s.draft({ revealed: true }); s.rate(3, s.token());
            const archive = KanjiHistoryArchive.prepare(s.state()); s.replace(KanjiHistoryArchive.compact(s.state(), archive, { confirmed: true }));
            const legacy = JSON.parse(document.getElementById('mnemonicVariantsDataset').textContent);
            return {
              state: s.state(),
              legacyNani: legacy.records['kanji-4F55'].variants[1],
              legacyHan: legacy.records['kanji-534A'].variants[2],
              legacyKyu: legacy.records['kanji-4F11'].variants[0],
            };
          });
          const input = {
            version: 1,
            futureMetadata: { b24PublishCheck: true },
            progress: {
              '何': { status: 'learning', selectedMnemonicId: fixture.legacyNani.id, selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'b24-legacy-id' },
              '半': { status: 'new', selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'b24-legacy-idx' },
              '前': { status: 'learning', selectedMnemonicIndex: 0, personalMnemonicVi: 'Mẹo cá nhân của Tiền', note: 'b24-personal' },
              '休': { status: 'learning', selectedMnemonicId: fixture.legacyKyu.id, note: 'keep-first-six' },
            },
            practice: fixture.state,
          };
          await pSetImport(impPage, input);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('何'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyNani.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('半'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyHan.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('前'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .mnemonic-personal-main').inputValue(), 'Mẹo cá nhân của Tiền');
          assert((await impPage.evaluate(() => KanjiLearningUI.compactMnemonicHtml('kanji-524D'))).includes('Mẹo cá nhân của Tiền'));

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
      await check('Mobile 390x844 light (半) & dark (何 + 可/カ) fit with zero horizontal overflow', async () => {
        await mPage.evaluate(() => { KanjiWorkspace.openKanji('半'); KanjiWorkspace.tab('mnemonic'); });
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const mHan = '390-light-534A-han.png';
        await mPage.screenshot({ path: path.join(folder, mHan), fullPage: true });
        screenshots.push(mHan);

        await mPage.evaluate(() => {
          document.documentElement.dataset.theme = 'dark';
          KanjiWorkspace.openKanji('何');
          KanjiWorkspace.tab('mnemonic');
        });
        await mPage.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="可"]').click();
        assert.equal(await mPage.locator('#mnemonicQuickInspector .m-sourced-rel').isVisible(), true);
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const mNani = '390-dark-4F55-nani.png';
        await mPage.screenshot({ path: path.join(folder, mNani), fullPage: true });
        screenshots.push(mNani);
      });
    } finally {
      await mCtx.close();
    }

    await check('Zero runtime HTTP requests and zero console/page errors across all 59 new production primaries', async () => {
      assert.deepEqual(errors, []);
      assert.deepEqual(http, []);
    });

    await fs.writeFile(
      path.join(folder, 'batches24-browser-results.json'),
      JSON.stringify({
        catalogVersion: '10.5d1-n5-batch4-approved',
        shapeImagesChecked: SHAPE_25.length,
        componentAssociationsChecked: COMP_34.length,
        totalNewPrimariesChecked: SHAPE_25.length + COMP_34.length,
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
    name: 'batches24-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(obj)),
  });
  await page.waitForFunction(() => document.getElementById('toast').textContent.startsWith('Đã nhập'));
}
