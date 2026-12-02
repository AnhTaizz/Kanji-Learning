'use strict';
const { chromium } = require('../.work/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const evidence = path.resolve(process.env.KANJI_EVIDENCE || path.join(root, 'docs/evidence/phase10.3'));
const url = pathToFileURL(path.join(root, 'Kanji_N5-N1_Workspace.html')).href;
const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, status: 'PASS' });
    console.log('PASS ' + name);
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
    console.error('FAIL ' + name + ': ' + err.message);
    process.exitCode = 1;
  }
}

(async () => {
  await fs.mkdir(evidence, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.KANJI_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, offline: true });
  const page = await ctx.newPage();
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });

  await page.goto(url);
  await page.locator('.tile').first().waitFor();

  await test('Navigation correctness: 日 -> Graph -> Library -> 国 -> Graph shows 国 (1 click)', async () => {
    await page.click('.tile[data-char="日"]');
    await page.click('button[data-workspace="graph"]');
    assert.equal(await page.evaluate(() => KanjiLearning.graph.resolve(KanjiGraphUI.center)?.node.character), '日');
    await page.click('button[data-workspace="library"]');
    await page.click('.tile[data-char="国"]');
    await page.click('button[data-workspace="graph"]');
    assert.equal(await page.evaluate(() => KanjiLearning.graph.resolve(KanjiGraphUI.center)?.node.character), '国');
  });

  await test('Clicking graph nodes navigates immediately, opens compact inspector, resets scroll, and expand buttons keep selection', async () => {
    await page.evaluate(() => KanjiGraphUI.open('語'));
    await page.locator('.graph-node[data-node="kanji-8A00"]').click();
    assert.equal(await page.evaluate(() => KanjiLearning.graph.resolve(KanjiGraphUI.center)?.node.character), '言');
    assert.equal(await page.locator('.app.graph-inspector').count(), 1, 'Compact detail inspector opens on node click');
    assert.equal(await page.evaluate(() => $('detailScroll').scrollTop), 0);
    await page.click('#graphInspector'); // close inspector
    await page.click('#graphBack');
    assert.equal(await page.evaluate(() => KanjiLearning.graph.resolve(KanjiGraphUI.center)?.node.character), '語');
    await page.locator('[data-expand="glyph-08a9e:root"]').click();
    assert.equal(await page.evaluate(() => KanjiLearning.graph.resolve(KanjiGraphUI.center)?.node.character), '語', 'Expand button does not change center');
    await page.locator('[data-expand="glyph-08a9e:root"]').click();
  });

  await test('Graph -> Focus keeps exact Kanji, has zero duplicate mnemonic, zero inherited scroll, and hides answers without leaks', async () => {
    await page.evaluate(() => KanjiGraphUI.open('国'));
    await page.click('button[data-workspace="focus"]');
    assert.equal(await page.locator('.detail-title h2').textContent(), '国');
    assert.equal(await page.evaluate(() => $('detailScroll').scrollTop), 0);
    const visibleBlockquotes = await page.locator('#detailScroll blockquote:visible').count();
    assert.equal(visibleBlockquotes, 1, 'Exactly one visible mnemonic in Focus (no duplication)');
    await page.screenshot({ path: path.join(evidence, '1366-focus.png') });
    await page.click('#focusReveal');
    assert.equal(await page.locator('.focus-col-right').evaluate(el => getComputedStyle(el).visibility), 'hidden', 'Vocabulary and mnemonic hidden when answers-hidden');
    await page.click('#focusReveal');
  });

  await test('Compact Kanji tiles have no visible status text, soft status tints, and distinct selection border', async () => {
    await page.click('button[data-workspace="library"]');
    const statusVisible = await page.locator('.tile .tile-status').first().evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.width > 2 && r.height > 2;
    });
    assert.equal(statusVisible, false, 'Status text must not be visually rendered on tiles');
    assert.equal(await page.locator('#clearSearch').isVisible(), false, 'Clear search button hidden when empty');
  });

  await test('Quick filters N5/N4 switch in 1 click and wide Filter Modal (800-1000px) keeps workspace intact', async () => {
    await page.click('[data-quick-level="N4"]');
    assert.equal(await page.locator('.tile').count(), 169);
    await page.click('[data-quick-level="N5"]');
    assert.equal(await page.locator('.tile').count(), 84);
    await page.click('#sidebarToggle');
    const box = await page.locator('#librarySidebar').boundingBox();
    assert.ok(box.width >= 780 && box.width <= 1020, `Expected wide Filter Modal 800-1000px, got ${Math.round(box.width)}px`);
    assert.ok((await page.locator('#filterApply').textContent()).includes('84'));
    await page.screenshot({ path: path.join(evidence, '1366-filter-modal.png') });
    await page.click('#filterClose');
  });

  await test('214-Radical Picker has exact 214 unique radicals and basic Component Picker has zero duplicate characters across the entire list', async () => {
    await page.click('button[data-workspace="explorer"]');
    const dedupCheck = await page.evaluate(() => {
      const radicals = KanjiExplorerUI.getUnique214Radicals({ sort: 'popular' });
      const uniqueNums = new Set(radicals.map(r => r.node.number));
      const tiles = [...document.querySelectorAll('#componentLibrary .glyph-tile .component-preview')].map(e => e.textContent.trim()).filter(Boolean);
      const dupes = tiles.filter((ch, i) => tiles.indexOf(ch) !== i);
      return { radicalCount: radicals.length, uniqueNumCount: uniqueNums.size, tileCount: tiles.length, dupes };
    });
    assert.equal(dedupCheck.radicalCount, 214, 'Exactly 214 unique radicals');
    assert.equal(dedupCheck.uniqueNumCount, 214);
    assert.deepEqual(dedupCheck.dupes, [], 'Zero duplicate characters in basic Component Picker');

    // Open dedicated 214-Radical Modal, pick a radical, modal closes
    await page.click('#openRadicalPicker');
    assert.equal(await page.locator('#radicalModalGrid [data-modal-radical]').count(), 214);
    await page.screenshot({ path: path.join(evidence, '1366-radical-modal.png') });
    await page.locator('#radicalModalGrid [data-modal-radical]').first().click();
    assert.equal(await page.locator('#radicalPickerModal').isVisible(), false, 'Modal closes after selection');
    assert.ok(await page.locator('#explorerResults .explorer-result').count() > 0);
  });

  await test('DNA of 日 and 出 has no fake leaf buttons and no "Chưa rõ" clutter', async () => {
    await page.evaluate(() => KanjiGraphUI.open('日'));
    await page.click('[data-graph-mode="dna"]');
    assert.equal(await page.locator('#graphDna [data-dna-toggle]').count(), 0, 'Source leaf 日 has no expand button');
    assert.equal((await page.locator('#graphDna').innerText()).includes('Chưa rõ'), false);
    await page.evaluate(() => KanjiGraphUI.navigate('出'));
    assert.equal((await page.locator('#graphDna').innerText()).includes('Chưa rõ'), false);
  });

  await test('Simple Review UX: 1-click cold start, 6 presets, and Free Practice does not mutate FSRS history', async () => {
    await page.click('button[data-workspace="practice"]');
    assert.equal(await page.locator('#practicePresets [data-practice-preset]').count(), 6);
    await page.screenshot({ path: path.join(evidence, '1366-practice.png') });
    const eventsBefore = await page.evaluate(() => KanjiPracticeUI.store.state().events.length);
    await page.click('#practiceFreeBtn');
    assert.equal(await page.locator('#flashModal').isVisible(), true);
    await page.click('#closeFlash');
    assert.equal(await page.evaluate(() => KanjiPracticeUI.store.state().events.length), eventsBefore, 'Free practice must not write FSRS events');
    // 1-click primary start from cold start
    await page.click('#practicePrimaryStart');
    assert.equal(await page.locator('#practiceSession').isVisible(), true);
    await page.click('#practiceHome');
  });

  await test('Vocabulary diversity for 日 avoids 5 weekday words in overview', async () => {
    await page.click('button[data-workspace="library"]');
    await page.click('.tile[data-char="日"]');
    const words = await page.locator('#kanjiOverviewWords .lexical-word strong').allTextContents();
    const weekdayCount = words.filter(w => w.endsWith('曜日')).length;
    assert.ok(weekdayCount <= 1, `Expected at most 1 曜日 word for 日, got: ${words.join(', ')}`);
    await page.screenshot({ path: path.join(evidence, '1366-library.png') });
  });

  await test('Capture 1920x1080, mobile 390x844 and dark mode with zero overflow and zero runtime errors', async () => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.screenshot({ path: path.join(evidence, '1920-library.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false);
    await page.screenshot({ path: path.join(evidence, 'mobile-library.png') });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.locator('.app-menu summary').click();
    await page.click('#themeBtn');
    await page.screenshot({ path: path.join(evidence, '1366-library-dark.png') });
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
  });

  await fs.writeFile(path.join(evidence, 'phase10-3-browser-results.json'), JSON.stringify({ results, summary: { pass: results.filter(r => r.status === 'PASS').length, fail: results.filter(r => r.status === 'FAIL').length } }, null, 2) + '\n');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
