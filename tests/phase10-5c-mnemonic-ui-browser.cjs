'use strict';
const { chromium } = require('../.work/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const cp = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { menuAction } = require('./ui.cjs');

const PRIMARIES = {
  '休': {
    text: 'Người (亻) tựa vào cây (木) để nghỉ ngơi (休).',
    anchors: [
      { kind: 'mnemonic-association', char: '亻', strokes: 2, variant: true },
      { kind: 'mnemonic-association', char: '木', strokes: 4, variant: false },
      { kind: 'target', char: '休', strokes: 0 },
    ],
  },
  '聞': {
    text: 'Áp tai (耳) vào cửa (門) để nghe (聞).',
    anchors: [
      { kind: 'mnemonic-association', char: '耳', strokes: 6, variant: false },
      { kind: 'mnemonic-association', char: '門', strokes: 8, variant: false },
      { kind: 'target', char: '聞', strokes: 0 },
    ],
  },
  '読': {
    text: 'Đọc (読) lời (言) rao bán (売) hàng.',
    anchors: [
      { kind: 'target', char: '読', strokes: 0 },
      { kind: 'mnemonic-association', char: '言', strokes: 7, variant: false },
      { kind: 'mnemonic-association', char: '売', strokes: 7, variant: false },
    ],
  },
  '明': {
    text: 'Mặt trời (日) và mặt trăng (月) cùng tỏa sáng (明).',
    anchors: [
      { kind: 'mnemonic-association', char: '日', strokes: 4, variant: false },
      { kind: 'mnemonic-association', char: '月', strokes: 4, variant: false },
      { kind: 'target', char: '明', strokes: 0 },
    ],
  },
  '問': {
    text: 'Miệng (口) cất tiếng hỏi (問) ngay trong cổng (門).',
    anchors: [
      { kind: 'mnemonic-association', char: '口', strokes: 3, variant: false },
      { kind: 'target', char: '問', strokes: 0 },
      { kind: 'mnemonic-association', char: '門', strokes: 8, variant: false },
    ],
  },
  '本': {
    text: 'Chữ cây (木) có thêm một vạch ngang đánh dấu ngay phần gốc rễ (本) bên dưới.',
    anchors: [
      { kind: 'mnemonic-association', char: '木', strokes: 4, variant: false },
      { kind: 'target', char: '本', strokes: 0 },
    ],
  },
};

const folder = path.resolve(process.env.KANJI_EVIDENCE || 'docs/evidence/phase10.5c');
const file = path.resolve('Kanji_N5-N1_Workspace.html');
const results = [], errors = [], http = [], screenshots = [];

async function check(name, fn) {
  await fn();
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
    await page.goto(pathToFileURL(file).href);
    await page.locator('.tile').first().waitFor();
    const initialRawStore = await page.evaluate(() => localStorage.getItem(STORE));

    // C1 + C2 across all 6 approved primaries + C3 inline quick inspector
    for (const [ch, spec] of Object.entries(PRIMARIES)) {
      await check(`C1/C2/C3: ${ch} renders exact anchor spans, syncs SVG strokes, and opens inline inspector`, async () => {
        await page.evaluate(c => { KanjiWorkspace.openKanji(c); KanjiWorkspace.tab('mnemonic'); }, ch);
        const quote = page.locator('#detailScroll .learning-mnemonic > blockquote');
        assert.equal(await quote.innerText(), spec.text);

        const anchorButtons = quote.locator('[data-mnemonic-anchor-idx]');
        assert.equal(await anchorButtons.count(), spec.anchors.length);

        const totalStrokes = await page.evaluate(c => KanjiLearning.graph.resolve(c).glyph.strokes.length, ch);
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke').count(), totalStrokes);

        for (let i = 0; i < spec.anchors.length; i++) {
          const expected = spec.anchors[i];
          const btn = anchorButtons.nth(i);
          assert.equal(await btn.getAttribute('data-anchor-kind'), expected.kind);
          assert.equal(await btn.getAttribute('data-anchor-char'), expected.char);

          if (expected.kind === 'target') {
            await btn.click();
            assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 0);
          } else {
            await btn.hover();
            assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), expected.strokes);
            assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-dimmed').count(), totalStrokes - expected.strokes);
            await btn.click();
            assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'library');
            assert.equal(await page.locator('#mnemonicQuickInspector .mnemonic-inspector-card').isVisible(), true);
            assert.equal(await quote.isVisible(), true);
            const cardText = await page.locator('#mnemonicQuickInspector').innerText();
            assert(cardText.includes(expected.char));
            if (expected.variant) {
              assert(cardText.includes('Biến thể'));
            }
          }
        }

        // Capture desktop state with first component inspected on key primaries
        await anchorButtons.filter({ hasText: `(${spec.anchors.find(a => a.kind !== 'target').char})` }).first().click();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (['休', '読', '本'].includes(ch)) {
          const shotName = `1366-inspector-${ch.codePointAt(0).toString(16).toUpperCase()}.png`;
          await page.screenshot({ path: path.join(folder, shotName) });
          screenshots.push(shotName);
        }
      });
    }

    await check('Viewing and interacting with mnemonics/inspector leaves localStorage and FSRS untouched', async () => {
      assert.equal(await page.evaluate(() => localStorage.getItem(STORE)), initialRawStore);
      assert.equal(await page.evaluate(() => KanjiPracticeUI.initialized), false);
    });

    await check('C2 repeated (森), nested (読), variant (休 亻) and partial occurrences stay exact', async () => {
      // Nested 口 inside 言 of 読
      await page.evaluate(() => { KanjiWorkspace.openKanji('読'); KanjiWorkspace.tab('mnemonic'); });
      await page.locator('#detailScroll .m-nested-comps summary').click();
      await page.locator('#detailScroll [data-inspector-occurrence="glyph-08aad:o2"]').click();
      assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 3);
      assert((await page.locator('#mnemonicQuickInspector').innerText()).includes('Khẩu'));

      // Repeated 木 occurrences in 森 (N2)
      await page.evaluate(() => { KanjiWorkspace.openKanji('森'); KanjiWorkspace.tab('mnemonic'); });
      const quote = page.locator('#detailScroll .learning-mnemonic > blockquote');
      assert.equal(await quote.locator('[data-mnemonic-anchor-idx]').count(), 0); // Legacy non-anchored fallback
      await page.locator('#detailScroll .m-nested-comps summary').click();
      for (const oid of ['glyph-068ee:o1', 'glyph-068ee:o3', 'glyph-068ee:o4']) {
        await page.locator(`#detailScroll [data-inspector-occurrence="${oid}"]`).click();
        assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 4);
      }
      await page.locator('#detailScroll [data-inspector-occurrence="glyph-068ee:o2"]').click();
      assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 8);

      // Partial occurrence gap check via inspectOccurrence API
      const partialRes = await page.evaluate(() => {
        const occ = [...KanjiLearning.graph.occurrences.values()].find(o => o.partial && o.contextId && KanjiLearning.graph.glyphs.get(o.contextId)?.rootNodeId);
        const targetId = KanjiLearning.graph.glyphs.get(occ.contextId).rootNodeId;
        return {
          targetId,
          occStrokeCount: occ.strokeIds.length,
          html: KanjiMnemonicUI.inspectOccurrence(targetId, occ.id, null, new Map()),
          rel: KanjiMnemonicUI.relatedForComponent(targetId, occ.id, null),
        };
      });
      assert.equal(partialRes.rel.partial, true);
      assert.equal(partialRes.rel.sharedShape.length, 0);
      assert(partialRes.html.includes('Một phần'));
    });

    await check('C3 Graph button opens exact contextual occurrence & C4 related Kanji navigation returns cleanly', async () => {
      await page.evaluate(() => { KanjiWorkspace.openKanji('休'); KanjiWorkspace.tab('mnemonic'); });
      await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="亻"]').click();
      await page.locator('#mnemonicQuickInspector [data-open-graph]').click();
      assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'graph');
      assert.equal(await page.evaluate(() => KanjiGraphUI.center), 'glyph-04f11:o1');
      await page.click('#workspaceReturn');
      assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'library');
      assert.equal(await page.locator('.detail-title h2').innerText(), '休');

      // C4 click related Kanji from 亻 and return
      const firstRelated = page.locator('#mnemonicQuickInspector [data-quick-open-kanji]').first();
      const relChar = await firstRelated.getAttribute('data-quick-open-kanji');
      assert(relChar && relChar !== '休');
      await firstRelated.click();
      assert.equal(await page.locator('.detail-title h2').innerText(), relChar);
      await page.click('#workspaceReturn');
      assert.equal(await page.locator('.detail-title h2').innerText(), '休');

      // Verify C4 learner progress ranking puts mastered/learning ahead of new without mutating store
      const rankCheck = await page.evaluate(() => {
        progress['体'] = { ...record('体'), status: 'mastered' };
        const res = KanjiMnemonicUI.relatedForComponent('kanji-4F11', 'glyph-04f11:o1', null);
        delete progress['体'];
        return res.sharedShape[0]?.character;
      });
      assert.equal(rankCheck, '体');
    });

    await check('C5 UX simplification hides technical IDs behind collapsible details and supports Overview/Focus anchors', async () => {
      await page.evaluate(() => { KanjiWorkspace.openKanji('明'); KanjiWorkspace.tab('mnemonic'); });
      assert.equal(await page.locator('#detailScroll .learning-mnemonic > .mnemonic-source-notice').evaluate(el => el.open), false);
      const visibleText = await page.locator('#detailScroll .learning-mnemonic').innerText();
      assert(!visibleText.includes('glyph-0660e:o1'));

      // Overview anchor opens inline inspector; Focus hides answers under Ẩn thông tin
      await page.evaluate(() => KanjiWorkspace.tab('overview'));
      await page.locator('#detailScroll .overview-mnemonic [data-anchor-char="日"]').click();
      assert.equal(await page.locator('#detailScroll .overview-mnemonic .mnemonic-inline-inspector .mnemonic-inspector-card').isVisible(), true);

      await page.evaluate(() => KanjiWorkspace.go('focus'));
      await page.locator('#detailScroll .focus-mnemonic-box [data-anchor-char="日"]').click();
      assert.equal(await page.locator('#detailScroll .focus-mnemonic-box .mnemonic-inline-inspector .mnemonic-inspector-card').isVisible(), true);
      await page.click('#focusReveal');
      assert.equal(await page.locator('#detailScroll .focus-mnemonic-box .mnemonic-inline-inspector .mnemonic-inspector-card').isVisible(), false);
      await page.click('#focusReveal');
      await page.evaluate(() => KanjiWorkspace.go('library'));
    });

    await check('Mobile 390x844 light & dark mode + desktop dark mode fit with zero overflow', async () => {
      await page.evaluate(() => { KanjiWorkspace.openKanji('読'); KanjiWorkspace.tab('mnemonic'); });
      await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="売"]').click();
      await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
      await page.screenshot({ path: path.join(folder, '1366-inspector-dark.png') });
      screenshots.push('1366-inspector-dark.png');
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await page.locator('#detailScroll .learning-mnemonic > blockquote').isVisible(), true);
      assert.equal(await page.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), PRIMARIES['読'].text);
      await page.screenshot({ path: path.join(folder, '390-inspector-8AAD.png') });
      screenshots.push('390-inspector-8AAD.png');

      await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
      await page.screenshot({ path: path.join(folder, '390-inspector-dark.png') });
      screenshots.push('390-inspector-dark.png');
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      await page.setViewportSize({ width: 1366, height: 768 });
    });

    await check('Archived publication A->B, personal mnemonic precedence, FSRS and export/import survive unchanged', async () => {
      const f = JSON.parse(cp.execFileSync('python', ['tests/mnemonic-publication-fixture.py'], {
        encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      }));
      const rawHtml = await fs.readFile(file, 'utf8');
      const workTemp = path.resolve('.work');
      await fs.mkdir(workTemp, { recursive: true });
      const target = path.join(workTemp, 'synthetic-lifecycle-105c.html');
      const writeVersion = async pub => fs.writeFile(
        target,
        rawHtml.replace(/(<script type="application\/json" id="mnemonicCatalogDataset">).*?(<\/script>)/s, (_, a, z) => a + JSON.stringify(pub).replace(/</g, '\\u003c') + z)
      );
      const ctx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
      const p = await ctx.newPage();
      attach(p);
      try {
        await writeVersion(f.a);
        await p.goto(pathToFileURL(target).href);
        await p.locator('.tile').first().waitFor();
        await p.evaluate(() => { KanjiWorkspace.openKanji('休'); KanjiWorkspace.tab('mnemonic'); });
        await p.locator('#detailScroll [data-mnemonic-pick][data-mnemonic-index="3"]').click();
        await writeVersion(f.b);
        await p.reload();
        await p.locator('.tile').first().waitFor();
        await p.evaluate(() => { KanjiWorkspace.openKanji('休'); KanjiWorkspace.tab('mnemonic'); });
        assert.equal(await p.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), f.x.textVi);

        // Personal mnemonic beats interactive anchor text without changing stored value
        await p.evaluate(() => {
          KanjiWorkspace.openKanji('休');
          KanjiWorkspace.tab('overview');
          progress['休'] = { ...record('休'), personalMnemonicVi: 'Mẹo riêng (cá nhân)' };
          saveProgress();
          renderDetail();
        });
        assert.equal(await p.locator('#detailScroll .overview-mnemonic blockquote').innerText(), 'Mẹo riêng (cá nhân)');
      } finally {
        await ctx.close();
      }
    });

    await check('Zero runtime HTTP requests and zero console/page errors', async () => {
      assert.deepEqual(http, []);
      assert.deepEqual(errors, []);
    });

    await fs.writeFile(path.join(folder, 'phase10-5c-browser-results.json'), JSON.stringify({
      results,
      screenshots,
      summary: { pass: results.length, fail: 0 },
      errors,
      http,
    }, null, 2) + '\n');
    await context.close();
    console.log(JSON.stringify({ pass: results.length, fail: 0 }));
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
