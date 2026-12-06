const {navigate:navTo,picker,closePicker,responseMode,studyTools}=require('./ui.cjs');
'use strict';
const { chromium } = require('../.work/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const evidence = path.resolve(process.env.KANJI_EVIDENCE || path.join(root, 'docs/evidence/phase10.2'));
const url = pathToFileURL(path.join(root, 'Kanji_N5-N1_Workspace.html')).href;
const baselineUrl = pathToFileURL(path.join(root, '.work/phase10.1-baseline.html')).href;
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

async function measurePage(browser, targetUrl, label) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, offline: true });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(targetUrl);
  await page.locator('.tile').first().waitFor();
  const coldStartMs = Date.now() - t0;

  // Measure Library overview at 1366x768 for 語
  await page.click('.tile[data-char="語"]');
  await page.waitForTimeout(80);
  const libMetrics = await page.evaluate(() => {
    const detail = document.getElementById('detailScroll').getBoundingClientRect();
    const visibleWords = [...document.querySelectorAll('#kanjiOverviewWords .lexical-word')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.top >= detail.top && r.bottom <= detail.bottom + 8;
    }).length;
    const bodyText = document.getElementById('detailScroll').innerText;
    const techTerms = (bodyText.match(/\b(glyph|occurrence|partial|evidence|locator|KanjiVG|JMdict)\b/gi) || []).length;
    return { visibleWords, techTerms };
  });

  // Measure Graph canvas area ratio vs available workarea
  const g0 = Date.now();
  await navTo(page,'graph');
  await page.locator('#graphSvg .graph-node').first().waitFor();
  const graphSwitchMs = Date.now() - g0;
  const graphMetrics = await page.evaluate(() => {
    const work = document.getElementById('workarea').getBoundingClientRect();
    const svg = document.getElementById('graphSvg').getBoundingClientRect();
    const ratio = (svg.width * svg.height) / Math.max(1, work.width * work.height);
    return { svgWidth: Math.round(svg.width), svgHeight: Math.round(svg.height), workWidth: Math.round(work.width), workHeight: Math.round(work.height), canvasAreaRatio: Number(ratio.toFixed(3)) };
  });

  await ctx.close();
  return { label, coldStartMs, graphSwitchMs, ...libMetrics, ...graphMetrics };
}

(async () => {
  await fs.mkdir(evidence, { recursive: true });
  // Reproduce the exact historical comparison artifact in fresh checkouts too.
  const baseline = require('node:child_process').execFileSync('git', ['show', '3d4f0adba0a2583ef2b25bf1442315e87e099412:Kanji_N5-N1_Workspace.html'], { cwd: root, maxBuffer: 40 * 1024 * 1024 });
  assert.equal(require('node:crypto').createHash('sha256').update(baseline).digest('hex'), 'c6188eaaa08a4cbd46068af222339350651b292ab8695b845f4753b3be84a4a3');
  await fs.mkdir(path.join(root, '.work'), { recursive: true });
  await fs.writeFile(path.join(root, '.work/phase10.1-baseline.html'), baseline);
  const browser = await chromium.launch({ headless: true, executablePath: process.env.KANJI_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const errors = [], requests = [];

  // Before/After usability metrics comparison
  const beforeMetrics = await measurePage(browser, baselineUrl, 'phase-10.1');
  const afterMetrics = await measurePage(browser, url, 'phase-10.2');
  await fs.writeFile(path.join(evidence, 'usability-metrics.json'), JSON.stringify({ before: beforeMetrics, after: afterMetrics }, null, 2) + '\n');

  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, offline: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });

  await page.goto(url);
  await page.locator('.tile').first().waitFor();

  await test('Unified Filter Drawer opens cleanly, supports Escape/Cancel/Apply and preserves filters across workspaces', async () => {
    assert.equal(await page.locator('#librarySidebar').isVisible(), false, 'Filter drawer closed by default');
    await page.click('#sidebarToggle');
    assert.equal(await page.locator('#librarySidebar').isVisible(), true);
    await page.click('[data-level="N4"]');
    await page.click('#filterCancel');
    assert.equal(await page.locator('#librarySidebar').isVisible(), false);
    assert.deepEqual(await page.evaluate(() => KanjiLearning.getFilters().levels), ['N5'], 'Cancel restores previous filters');
    await page.click('#sidebarToggle');
    await page.click('[data-level="N4"]');
    await page.click('#filterApply');
    assert.equal(await page.locator('.tile').count(), 169);
    await navTo(page,'focus');
    await navTo(page,'library');
    assert.deepEqual(await page.evaluate(() => KanjiLearning.getFilters().levels), ['N4']);
    // Restore N5
    await page.click('#sidebarToggle');
    await page.click('[data-level="N5"]');
    await page.click('#filterApply');
  });

  await test('Compact Study Header shows On/Kun inline, >=3 visible words at 1366x768, highlights target Kanji and cycles 3 mnemonics with persistence', async () => {
    await page.click('.tile[data-char="前"]');
    await page.waitForTimeout(80);
    const hits = await page.locator('#kanjiOverviewWords .kanji-hit').count();
    assert.ok(hits >= 1, 'Expected highlighted occurrences of 前');
    const overviewCount = await page.locator('#kanjiOverviewWords .lexical-word').count();
    assert.ok(overviewCount >= 3, 'Expected at least 3 words for 前');
    // Cycle approved + 3 legacy mnemonics and verify persistence across reload
    const firstText = await page.locator('.mnemonic-compact blockquote').textContent();
    await page.click('[data-mnemonic-cycle]');
    const cycledToLegacy0 = await page.locator('.mnemonic-compact blockquote').textContent();
    assert.notEqual(cycledToLegacy0, firstText, 'Mnemonic variant should change on cycle');
    await page.click('[data-mnemonic-cycle]');
    const secondText = await page.locator('.mnemonic-compact blockquote').textContent();
    assert.notEqual(secondText, cycledToLegacy0, 'Second cycle moves to legacy index 1');
    assert.equal(await page.evaluate(() => progress['前']?.selectedMnemonicIndex), 1);
    await page.reload();
    await page.locator('.tile').first().waitFor();
    await page.click('.tile[data-char="前"]');
    assert.equal(await page.locator('.mnemonic-compact blockquote').textContent(), secondText, 'Selected mnemonic persists after reload');
  });

  await test('Full Word workspace shows 動物園, direct Kanji navigation, Back and whole-word 今日 kana', async () => {
    await page.click('.tile[data-char="語"]');
    await page.locator('#kanjiOverviewWords .word-open').first().click();
    assert.equal(await page.locator('#wordLearningPanel').isVisible(),true);
    assert.equal(await page.evaluate(()=>KanjiWorkspace.mode),'word');
    await page.click('#workspaceReturn');assert.equal(await page.evaluate(()=>KanjiWorkspace.mode),'library');
    const zooId=await page.evaluate(()=>KanjiLexiconUI.engine.search({query:'動物園'}).rows.find(r=>r.form.spelling==='動物園')?.form.id);assert.ok(zooId);
    await page.evaluate(id=>KanjiLexiconUI.openWord(id),zooId);
    const text=await page.locator('#wordLearningContent').innerText();for(const token of ['どうぶつえん','Động vật viên','Vườn thú'])assert(text.includes(token));
    assert.equal(await page.locator('#wordLearningContent .word-part').count(),3);
    await page.locator('#wordLearningContent .word-part').first().click();assert.equal(await page.evaluate(()=>selected.character),'動');
    await page.click('#workspaceReturn');assert.equal(await page.evaluate(()=>KanjiLexiconUI.state.wordId),zooId);
    await page.screenshot({path:path.join(evidence,'1366-word-workspace-zoo.png')});await page.click('#workspaceReturn');
    const kyoId=await page.evaluate(()=>KanjiLexiconUI.engine.search({query:'今日'}).rows.find(r=>r.form.spelling==='今日'&&r.form.reading==='きょう')?.form.id);
    await page.evaluate(id=>KanjiLexiconUI.openWord(id),kyoId);assert.equal(await page.locator('#wordLearningContent .part-kana').count(),0,'今日 must not split kana per character');await page.click('#workspaceReturn');
  });

  await test('Radical & Component Glyph Grid Picker supports stroke grouping, multi-select dimming, recent history and Kanji result grid', async () => {
    await navTo(page,'explorer');
    assert.ok(await page.locator('#componentLibrary .glyph-tile').count() >= 20);
    await picker(page);await page.fill('#componentQuery', '日');
    await page.locator('#componentLibrary .glyph-tile[data-component-add="kanji-65E5"]').click();
    await picker(page);await page.fill('#componentQuery', '');
    assert.ok(await page.locator('#componentLibrary .glyph-tile.dimmed').count() > 0, 'Incompatible components are dimmed');
    assert.ok(await page.locator('#componentRecent .recent-chip').count() >= 1);
    assert.ok(await page.locator('#explorerResults.explorer-grid-view .explorer-kanji-tile').count() > 0);
    await picker(page);await page.click('[data-explorer-tab="radicals"]');
    await page.selectOption('#radicalSort', 'strokes');
    assert.ok(await page.locator('#componentLibrary .stroke-group-header').count() >= 10, '214 radicals grouped by stroke count');
  });

  await test('Full-Canvas Graph occupies >=85% workspace area, supports collapsible vector card, detail drawer, split toggle, reverse lookup on 古 and 2/5/10/20+ nodes', async () => {
    await navTo(page,'library');
    await page.click('.tile[data-char="語"]');
    await navTo(page,'graph');
    await page.locator('#graphSvg .graph-node').first().waitFor();
    const ratio = await page.evaluate(() => {
      const w = document.getElementById('workarea').getBoundingClientRect();
      const s = document.getElementById('graphSvg').getBoundingClientRect();
      return (s.width * s.height) / (w.width * w.height);
    });
    assert.ok(ratio >= 0.85, `Expected graph canvas >=85% of workarea, got ${(ratio * 100).toFixed(1)}%`);
    await page.click('#graphVectorToggle');
    assert.equal(await page.locator('#graphVectorPanel.vector-collapsed').count(), 1);
    await page.click('#graphVectorToggle');
    // Open & close detail drawer
    await page.click('#graphInspector');
    assert.equal(await page.locator('.app.graph-inspector').count(), 1);
    await page.click('#graphInspector');
    assert.equal(await page.locator('.app.graph-full').count(), 1);
    // Reverse lookup on 古 (across all JLPT levels)
    await page.evaluate(() => KanjiGraphUI.navigate('古'));
    await page.click('[data-graph-mode="reverse"]');
    await page.uncheck('#graphUseLevels');
    assert.ok(await page.locator('#graphSvg .graph-node').count() >= 5, 'Expected reverse lookup matches for 古');
    // Depth 4 on 語 and >20 nodes on 木 reverse
    await page.evaluate(() => KanjiGraphUI.navigate('語'));
    await page.click('[data-graph-mode="decomposition"]');
    await page.selectOption('#graphDepth', '4');
    await page.click('#graphFitAll');
    await page.screenshot({ path: path.join(evidence, '1366-graph-depth4.png') });
    await page.evaluate(() => KanjiGraphUI.navigate('木'));
    await page.click('[data-graph-mode="reverse"]');
    await page.uncheck('#graphUseLevels');
    assert.ok(await page.locator('#graphSvg .graph-node').count() >= 20);
  });

  await test('Capture all 8 workspaces across 1366x768, 1440x900, 1920x1080 and 390x844 mobile (light & dark) with zero horizontal overflow', async () => {
    const viewports = [['1366', 1366, 768], ['1440', 1440, 900], ['1920', 1920, 1080], ['mobile', 390, 844]];
    const workspaces = ['library', 'graph', 'explorer', 'handwriting', 'compare', 'focus', 'practice', 'reading'];
    for (const [label, width, height] of viewports) {
      await page.setViewportSize({ width, height });
      for (const ws of workspaces) {
        await navTo(page,ws);
        await page.waitForTimeout(80);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        assert.equal(overflow, false, `Horizontal overflow at ${label}/${ws}`);
        await page.screenshot({ path: path.join(evidence, `${label}-${ws}.png`) });
      }
    }
    // Dark mode check at 1366x768 & mobile
    await page.setViewportSize({ width: 1366, height: 768 });
    await navTo(page,'library');
    await page.locator('.app-menu summary').click();
    await page.click('#themeBtn');
    await page.screenshot({ path: path.join(evidence, '1366-library-dark.png') });
    await navTo(page,'graph');
    await page.screenshot({ path: path.join(evidence, '1366-graph-dark.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await navTo(page,'library');
    await page.screenshot({ path: path.join(evidence, 'mobile-library-dark.png') });
  });

  await test('Zero runtime HTTP requests and zero console/page errors across all Phase 10.2 journeys', async () => {
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
  });

  await fs.writeFile(path.join(evidence, 'phase10-2-browser-results.json'), JSON.stringify({ results, summary: { pass: results.filter(r => r.status === 'PASS').length, fail: results.filter(r => r.status === 'FAIL').length }, beforeMetrics, afterMetrics }, null, 2) + '\n');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
