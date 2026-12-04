const { chromium } = require('../.work/node_modules/playwright');
const { navigate, library, graphDetail } = require('./ui.cjs');
const fs = require('node:fs/promises'), path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const html = path.resolve(process.env.KANJI_HTML || 'Kanji_N5-N1_Workspace.html');
const folder = path.resolve(process.env.KANJI_EVIDENCE || '.work/graph-hotfix-evidence');
const baseline = process.env.KANJI_CAPTURE_BEFORE === '1';
const results = [], measurements = [], errors = [], http = [];
(async () => {
  await fs.mkdir(folder, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.KANJI_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const check = async (name, fn) => { await fn(); results.push({ name, status: 'PASS' }); console.log('PASS ' + name); };
  for (const [width, height] of [[1366,768],[1440,900],[1920,1080],[390,844],[844,390]]) {
    const context = await browser.newContext({ offline: true, viewport: { width, height }, hasTouch: width === 390 });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', r => { if (/^https?:/.test(r.url())) http.push(r.url()); });
    await page.goto(pathToFileURL(html).href);
    await page.locator('.tile').first().waitFor();
    // Isolated synthetic fixture; never reads or writes the owner's browser profile.
    await page.evaluate(() => {
      localStorage.setItem('hotfix-unknown-fixture', JSON.stringify({ keep: ['unknown', { history: 7 }] }));
      document.querySelector('[data-quick-level="ALL"]').click();
    });
    await page.fill('#searchInput', '巧');
    const hasQuick = await page.locator('#quickWordResults').count() > 0;
    if (hasQuick) await page.locator('#quickWordResults [data-open-lexical]').first().waitFor();
    await page.locator('.tile[data-char="巧"]').click();
    const filters = await page.evaluate(() => KanjiLearning.getFilters());
    const quickBefore = hasQuick ? await page.locator('#quickWordResults').innerHTML() : null;
    await navigate(page, 'graph');
    await page.selectOption('#graphDepth', '2');
    const geometry = await page.evaluate(() => {
      const rect = id => { const r = document.getElementById(id)?.getBoundingClientRect(); return r ? { x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom } : null; };
      const quick = document.getElementById('quickWordResults');
      return { quick:rect('quickWordResults'), graph:rect('graphPanel'), svg:rect('graphSvg'), library:(() => {const r=document.querySelector('.library-panel').getBoundingClientRect();return {y:r.y,height:r.height,bottom:r.bottom};})(), quickVisible:!!quick?.getClientRects().length, overflow:document.documentElement.scrollWidth > innerWidth };
    });
    measurements.push({ width,height,hasQuick,...geometry });
    if (baseline) {
      await page.screenshot({ path:path.join(folder,`${width}-before.png`),fullPage:true });
      await context.close(); continue;
    }
    await check(`${width}x${height}: graph owns panel height and results are absent`, async () => {
      assert.equal(geometry.quickVisible,false); assert(!geometry.overflow);
      assert(Math.abs(geometry.graph.height - geometry.library.height) < 3, JSON.stringify(geometry));
      assert(geometry.svg.height > 100);
      assert(geometry.svg.bottom <= geometry.graph.bottom + 1);
      assert.equal(await page.evaluate(() => KanjiLearning.graph.resolve(KanjiGraphUI.center).node.character),'巧');
    });
    await check(`${width}x${height}: Fit, pointer zoom and background pan`, async () => {
      await page.click('#graphFitAll');
      const fit = await page.locator('#graphTransform').getAttribute('transform');
      const box = await page.locator('#graphSvg').boundingBox();
      const x = box.x+box.width*.75, y=box.y+box.height*.65;
      await page.mouse.move(x,y); await page.mouse.wheel(0,-160);
      await page.waitForTimeout(80);
      assert.notEqual(await page.locator('#graphTransform').getAttribute('transform'),fit);
      const zoom = await page.locator('#graphTransform').getAttribute('transform');
      const background = await page.evaluate(() => {
        const svg=document.getElementById('graphSvg'),r=svg.getBoundingClientRect();
        for(const fy of [.65,.45,.8,.3]) for(const fx of [.08,.92,.25,.75]) {
          const x=r.x+r.width*fx,y=r.y+r.height*fy,hit=document.elementFromPoint(x,y);
          if(hit===svg)return {x,y,dx:fx>.5?-40:40};
        }
        throw new Error('No visible graph background available for drag');
      });
      await page.mouse.move(background.x,background.y); await page.mouse.down();
      await page.mouse.move(background.x+background.dx,background.y-20,{steps:5}); await page.mouse.up();
      assert.notEqual(await page.locator('#graphTransform').getAttribute('transform'),zoom);
    });
    await check(`${width}x${height}: DNA uses the same full panel without dictionary results`, async () => {
      await page.click('[data-graph-mode="dna"]');
      assert(await page.locator('[data-dna-occurrence]').count() > 1);
      assert.equal(hasQuick && await page.locator('#quickWordResults').isVisible(),false);
      await page.click('#graphFitAll');
      const prior = await page.evaluate(() => KanjiGraphUI.snapshot());
      await page.click('#graphZoomIn');
      assert((await page.evaluate(() => KanjiGraphUI.snapshot().dnaScale)) > prior.dnaScale);
      const point = await page.evaluate(() => {
        const panel=document.getElementById('graphDna'),r=panel.getBoundingClientRect();
        const bottom=Math.min(r.bottom,innerHeight-10);
        for(const fy of [.6,.4,.8]) for(const fx of [.8,.2,.6]) {
          const x=r.x+r.width*fx,y=r.y+(bottom-r.y)*fy,hit=document.elementFromPoint(x,y);
          if(hit?.closest('#graphDna')&&!hit.closest('button'))return {x,y};
        }
        throw new Error('No visible DNA background for drag');
      });
      await page.mouse.move(point.x,point.y); await page.mouse.down();
      const start = await page.evaluate(() => KanjiGraphUI.snapshot().dnaScroll);
      await page.mouse.move(point.x-50,point.y-30,{steps:5}); await page.mouse.up();
      const end = await page.evaluate(() => KanjiGraphUI.snapshot().dnaScroll);
      assert(end.left !== start.left || end.top !== start.top);
      await page.click('#graphFitAll');
      await page.screenshot({ path:path.join(folder,`${width}-dna.png`),fullPage:true });
      await page.click('[data-graph-mode="decomposition"]');
    });
    await check(`${width}x${height}: workspace Back preserves camera, search and filters`, async () => {
      // Capture the decomposition camera immediately before a workspace round-trip.
      const prior = await page.evaluate(() => KanjiGraphUI.snapshot());
      await library(page);
      if(!(await page.locator('.library-panel').isVisible()))await page.click('#mobileList');
      assert.equal(await page.locator('#searchInput').inputValue(),'巧');
      assert.deepEqual(await page.evaluate(() => KanjiLearning.getFilters()),filters);
      if (hasQuick) { assert(await page.locator('#quickWordResults').isVisible()); assert.equal(await page.locator('#quickWordResults').innerHTML(),quickBefore); }
      await navigate(page,'graph');
      const restored = await page.evaluate(() => KanjiGraphUI.snapshot());
      for (const key of ['center','mode','view','cameraMode','controls','recursive','useLevels']) assert.deepEqual(restored[key],prior[key],key);
      assert.equal(await page.evaluate(() => localStorage.getItem('hotfix-unknown-fixture')),JSON.stringify({keep:['unknown',{history:7}]}));
    });
    await check(`${width}x${height}: Escape Back restores the exact graph camera and query`, async () => {
      const prior = await page.evaluate(() => KanjiGraphUI.snapshot());
      await page.evaluate(() => KanjiGraphUI.navigate('工'));
      await page.keyboard.press('Escape');
      const restored = await page.evaluate(() => KanjiGraphUI.snapshot());
      for (const key of ['center','mode','view','cameraMode','controls','history','historyIndex']) assert.deepEqual(restored[key],prior[key],key);
      assert.equal(await page.locator('#searchInput').inputValue(),'巧');
      assert.deepEqual(await page.evaluate(() => KanjiLearning.getFilters()),filters);
    });
    await check(`${width}x${height}: related vocabulary remains in the Kanji detail panel`, async () => {
      await graphDetail(page);
      assert(await page.locator('#kanjiOverviewWords').isVisible());
      assert(await page.locator('#kanjiOverviewWords [data-open-lexical]').count() > 0);
      if(await page.locator('#graphInspector').isVisible())await page.click('#graphInspector');
      else await page.click('#mobileList');
    });
    await page.click('#graphFitAll');
    await page.screenshot({ path:path.join(folder,`${width}-after.png`),fullPage:true });
    await context.close();
  }
  assert.deepEqual(errors,[]); assert.deepEqual(http,[]);
  await fs.writeFile(path.join(folder,'results.json'),JSON.stringify({html,baseline,browser:browser.version(),results,measurements,errors,http,summary:{pass:results.length,fail:0}},null,2)+'\n');
  await browser.close(); console.log(JSON.stringify({pass:results.length,fail:0}));
})().catch(e => {console.error(e);process.exit(1);});
