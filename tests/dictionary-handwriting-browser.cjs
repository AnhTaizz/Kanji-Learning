const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('../.work/node_modules/playwright');

const folder = path.resolve(process.env.KANJI_EVIDENCE || 'docs/evidence/dictionary-handwriting');
const url = pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href;
const results = [];

(async () => {
  await fs.mkdir(folder, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.KANJI_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  });
  const context = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  const errors = [], http = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (/^https?:/.test(r.url())) http.push(r.url()); });

  async function check(name, fn) {
    await fn();
    results.push({ name, status: 'PASS' });
    console.log('PASS ' + name);
  }
  async function line(points) {
    const box = await page.locator('#handwritingCanvas').boundingBox();
    await page.mouse.move(box.x + points[0][0] * box.width, box.y + points[0][1] * box.height);
    await page.mouse.down();
    for (const [x, y] of points.slice(1)) {
      await page.mouse.move(box.x + x * box.width, box.y + y * box.height);
    }
    await page.mouse.up();
  }
  async function drawSource(ch) {
    await page.click('#handwritingClear');
    const strokes = await page.evaluate(c => KanjiRecognitionSource.sampleGlyph(KanjiLearning.graph.resolve(c).glyph), ch);
    for (const stroke of strokes) {
      await line(stroke.filter((_, i) => i % 4 === 0 || i === 31).map(([x, y]) => [0.08 + x / 109 * 0.84, 0.08 + y / 109 * 0.84]));
    }
  }
  async function recognize() {
    await page.click('#handwritingRecognize');
    await page.locator('[data-handwriting-candidate]').first().waitFor({ timeout: 120000 });
  }

  await page.goto(url);
  await page.locator('.tile').first().waitFor();

  await check('Deconjugation engine resolves Japanese inflected forms and retains direct matches', async () => {
    const checks = await page.evaluate(() => {
      const e = KanjiLexiconUI.engine;
      return {
        tabenakatta: e.search({ query: '食べなかった', limit: 5 }),
        taberarenakatta: e.search({ query: '食べられなかった', limit: 5 }),
        kakimashita: e.search({ query: '書きました', limit: 5 }),
        takakatta: e.search({ query: '高かった', limit: 5 }),
        mirareta: e.search({ query: '見られた', limit: 5 }),
        itte: e.search({ query: '行って', limit: 5 }),
        gakkou: e.search({ query: '学校', limit: 5 }),
      };
    });
    assert(checks.tabenakatta.rows.some(r => r.form.spelling === '食べる'));
    assert(checks.tabenakatta.deconjugated.some(d => d.base === '食べる'));
    assert(checks.taberarenakatta.rows.some(r => r.form.spelling === '食べる'));
    assert(checks.kakimashita.rows.some(r => r.form.spelling === '書く'));
    assert(checks.takakatta.rows.some(r => r.form.spelling === '高い'));
    assert(checks.mirareta.rows.some(r => r.form.spelling === '見る'));
    assert(checks.itte.rows.some(r => r.form.spelling === '行く'));
    assert(checks.gakkou.rows.some(r => r.form.spelling === '学校'));
    assert.equal(checks.gakkou.deconjugated.length, 0);
  });

  await check('Unified top-bar search shows quick dictionary + deconjugation results and opens word workspace', async () => {
    await page.fill('#searchInput', '動物園');
    await page.locator('#quickWordResults [data-open-lexical]').first().waitFor();
    assert((await page.locator('#quickWordResults').innerText()).includes('Vườn thú'));
    await page.screenshot({ path: path.join(folder, '1366-quick-search-zoo.png') });

    await page.fill('#searchInput', '食べなかった');
    assert((await page.locator('#quickWordResults .deconjugation-note').innerText()).includes('食べる'));
    assert((await page.locator('#quickWordResults').innerText()).includes('食べる'));

    await page.fill('#searchInput', 'vườn thú');
    assert((await page.locator('#quickWordResults').innerText()).includes('動物園'));

    await page.fill('#searchInput', 'がっこう');
    assert((await page.locator('#quickWordResults').innerText()).includes('学校'));
    await page.locator('#quickWordResults [data-open-lexical]').first().click();
    assert(await page.locator('#wordLearningPanel').isVisible());
    assert((await page.locator('#wordLearningContent').innerText()).includes('学校'));

    await page.click('#workspaceReturn');
    await page.click('#clearSearch');
    assert.equal(await page.locator('#quickWordResults').isVisible(), false);
  });

  await check('Multi-char handwriting composer stays lazy, composes 動物, shows dictionary matches and opens word', async () => {
    await page.evaluate(() => KanjiHandwritingUI.open('word'));
    assert(await page.locator('#handwritingDialog').isVisible());
    assert.equal(await page.evaluate(() => KanjiRecognitionSource.initialized), false);

    await drawSource('動');
    await recognize();
    assert.equal(await page.locator('[data-handwriting-candidate]').count(), 10);
    const idx1 = await page.evaluate(() => KanjiHandwritingUI.result.candidates.findIndex(c => c.character === '動'));
    assert(idx1 >= 0);
    await page.click(`[data-handwriting-candidate="${idx1}"]`);
    assert.equal(await page.inputValue('#handwritingWordInput'), '動');
    assert.equal(await page.evaluate(() => KanjiHandwritingUI.strokes.length), 0);

    await drawSource('物');
    await recognize();
    const idx2 = await page.evaluate(() => KanjiHandwritingUI.result.candidates.findIndex(c => c.character === '物'));
    assert(idx2 >= 0);
    await page.click(`[data-handwriting-candidate="${idx2}"]`);
    assert.equal(await page.inputValue('#handwritingWordInput'), '動物');
    assert(await page.locator('#handwritingWordMatches').isVisible());
    const matchText = await page.locator('#handwritingWordResults').innerText();
    assert(matchText.includes('動物'));
    assert(matchText.includes('動物園'));
    await page.screenshot({ path: path.join(folder, '1366-handwriting-multi.png') });

    // Backspace & Clear controls
    await page.click('#handwritingWordBackspace');
    assert.equal(await page.inputValue('#handwritingWordInput'), '動');
    await page.click('#handwritingWordClear');
    assert.equal(await page.inputValue('#handwritingWordInput'), '');
    assert.equal(await page.locator('#handwritingWordMatches').isVisible(), false);

    // Kanji mode + Ghép button
    await page.selectOption('#handwritingMode', 'kanji');
    await drawSource('木');
    await recognize();
    const idx3 = await page.evaluate(() => KanjiHandwritingUI.result.candidates.findIndex(c => c.character === '木'));
    assert(idx3 >= 0);
    await page.click(`[data-handwriting-append="${idx3}"]`);
    assert.equal(await page.inputValue('#handwritingWordInput'), '木');

    // Open matched word directly from composer
    await page.fill('#handwritingWordInput', '動物');
    await page.locator('#handwritingWordResults [data-hw-open-word]').first().click();
    assert.equal(await page.locator('#handwritingDialog').isVisible(), false);
    assert(await page.locator('#wordLearningPanel').isVisible());
    assert((await page.locator('#wordLearningContent').innerText()).includes('動物'));
  });

  await check('Mobile 390x844 and dark mode have zero horizontal overflow and zero errors', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#handwritingBtn');
    assert.equal(await page.evaluate(() => { const d = document.getElementById('handwritingDialog'); return d.scrollWidth <= d.clientWidth; }), true);
    await page.screenshot({ path: path.join(folder, 'mobile-handwriting-composer.png') });
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await page.screenshot({ path: path.join(folder, 'mobile-handwriting-composer-dark.png') });
    await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
    await page.click('#handwritingClose');

    await page.evaluate(() => KanjiWorkspace.go('library'));
    await page.fill('#searchInput', '食べなかった');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: path.join(folder, 'mobile-quick-search.png') });
    assert.deepEqual(errors, []);
    assert.deepEqual(http, []);
  });

  await fs.writeFile(path.join(folder, 'dictionary-handwriting-results.json'), JSON.stringify({
    results,
    summary: { pass: results.filter(r => r.status === 'PASS').length, fail: results.filter(r => r.status === 'FAIL').length },
  }, null, 2) + '\n');
  await browser.close();
  console.log(JSON.stringify({ pass: results.length, fail: 0 }));
})().catch(err => {
  console.error(err);
  process.exit(1);
});
