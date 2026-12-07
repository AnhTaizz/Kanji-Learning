'use strict';
// Actual production HTML end-to-end verification for release 10.5d1-n5-batch1-approved (26 primaries = 24 N5 + 2 N4).
const { chromium } = require('../.work/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { menuAction } = require('./ui.cjs');
const {
  RUNTIME_STORE_KEY,
  assertStoreIntact,
  seedAndCaptureStore,
  verifyReloadPersistence,
  runIsolatedNegativeControl,
} = require('./storage-assertion.cjs');

const FIRST_SIX = {
  '休': 'Người (亻) tựa vào cây (木) để nghỉ ngơi (休).',
  '聞': 'Áp tai (耳) vào cửa (門) để nghe (聞).',
  '読': 'Đọc (読) lời (言) rao bán (売) hàng.',
  '明': 'Mặt trời (日) và mặt trăng (月) cùng tỏa sáng (明).',
  '問': 'Miệng (口) cất tiếng hỏi (問) ngay trong cổng (門).',
  '本': 'Chữ cây (木) có thêm một vạch ngang đánh dấu ngay phần gốc rễ (本) bên dưới.',
};

const BATCH1_SHAPE_IMAGES = [
  { char: '日', nodeId: 'kanji-65E5', strokes: 4, text: 'Ô lịch hình chữ nhật có vạch ngang ở giữa gợi nhớ một ngày (日).' },
  { char: '木', nodeId: 'kanji-6728', strokes: 4, text: 'Dáng thân cây (木) thẳng đứng, tán ngang ở trên và hai nhánh rễ tỏa xuống hai bên.' },
  { char: '人', nodeId: 'kanji-4EBA', strokes: 2, text: 'Giống dáng một người (人) đang bước đi bằng hai chân sải rộng.' },
  { char: '月', nodeId: 'kanji-6708', strokes: 4, text: 'Vầng trăng (月) có dáng thuôn dài, cong nhẹ ở chân và có hai vạch ngang bên trong.' },
  { char: '山', nodeId: 'kanji-5C71', strokes: 3, text: 'Ba nét sổ nhô lên với đỉnh giữa cao nhất, tạo thành dãy núi (山) ba ngọn.' },
  { char: '火', nodeId: 'kanji-706B', strokes: 4, text: 'Ngọn lửa (火) bùng lên ở giữa với hai tia lửa nhỏ bắn tách ra hai bên.' },
  { char: '川', nodeId: 'kanji-5DDD', strokes: 3, text: 'Ba nét sổ song song uốn nhẹ như ba luồng nước chảy xuôi dòng sông (川).' },
  { char: '水', nodeId: 'kanji-6C34', strokes: 4, text: 'Trục nước (水) chảy thẳng ở giữa, hai bên là những giọt nước bắn tung tóe.' },
];

const BATCH1_COMPONENTS = [
  { char: '中', nodeId: 'kanji-4E2D', strokes: 4, text: 'Nét sổ thẳng (丨) xuyên chính giữa khung vuông (口) đánh dấu ở giữa (中).', comps: [{ ch: '丨', strokes: 1 }, { ch: '口', strokes: 3 }] },
  { char: '見', nodeId: 'kanji-898B', strokes: 7, text: 'Con mắt (目) bước đi trên đôi chân (儿) để nhìn (見) cho rõ.', comps: [{ ch: '目', strokes: 5 }, { ch: '儿', strokes: 2 }] },
  { char: '男', nodeId: 'kanji-7537', strokes: 7, text: 'Người đàn ông (男) dùng sức (力) làm ruộng (田).', comps: [{ ch: '力', strokes: 2 }, { ch: '田', strokes: 5 }] },
  { char: '名', nodeId: 'kanji-540D', strokes: 6, text: 'Buổi tối (夕) không thấy rõ mặt nên phải dùng miệng (口) gọi tên (名) nhau.', comps: [{ ch: '夕', strokes: 3 }, { ch: '口', strokes: 3 }] },
  { char: '国', nodeId: 'kanji-56FD', strokes: 8, text: 'Đất nước (国) như viên ngọc quý (玉) được bao bọc bởi đường biên (囗).', comps: [{ ch: '玉', strokes: 5 }, { ch: '囗', strokes: 3 }] },
  { char: '天', nodeId: 'kanji-5929', strokes: 4, text: 'Nét ngang (一) phủ ngay trên đầu người to lớn (大) là bầu trời (天).', comps: [{ ch: '一', strokes: 1 }, { ch: '大', strokes: 3 }] },
  { char: '分', nodeId: 'kanji-5206', strokes: 4, text: 'Dùng dao (刀) tách đôi (八) để chia thành từng phần (分).', comps: [{ ch: '刀', strokes: 2 }, { ch: '八', strokes: 2 }] },
  { char: '東', nodeId: 'kanji-6771', strokes: 8, text: 'Mặt trời (日) mọc lên ngay phía sau tán cây (木) là hướng đông (東).', comps: [{ ch: '日', strokes: 4 }, { ch: '木', strokes: 4 }] },
  { char: '時', nodeId: 'kanji-6642', strokes: 10, text: 'Bóng mặt trời (日) dịch chuyển qua sân chùa (寺) báo từng giờ (時).', comps: [{ ch: '日', strokes: 4 }, { ch: '寺', strokes: 6 }] },
  { char: '間', nodeId: 'kanji-9593', strokes: 12, text: 'Ánh mặt trời (日) lọt qua khe cổng (門), gợi nhớ khoảng giữa (間).', comps: [{ ch: '日', strokes: 4 }, { ch: '門', strokes: 8 }] },
  { char: '校', nodeId: 'kanji-6821', strokes: 10, text: 'Dưới hàng cây (木) bạn bè giao lưu (交) học tập tại trường học (校).', comps: [{ ch: '木', strokes: 4 }, { ch: '交', strokes: 6 }] },
  { char: '話', nodeId: 'kanji-8A71', strokes: 13, text: 'Dùng cái lưỡi (舌) cất lên lời nói (言) để nói chuyện (話).', comps: [{ ch: '舌', strokes: 6 }, { ch: '言', strokes: 7 }] },
];

const folder = path.resolve(process.env.KANJI_EVIDENCE || '.work/batch1-approved-browser');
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
      const { seed, baselineRaw } = await seedAndCaptureStore(page, '10.5d1-b1');

      await check('Actual HTML contains release 10.5d3-n3-batch8-approved preserving all 6 originals and 20 Batch-1 primaries', async () => {
        const info = await page.evaluate(() => {
          const data = JSON.parse(document.getElementById('mnemonicCatalogDataset').textContent);
          const levels = {};
          const chars = {};
          for (const [nid, node] of Object.entries(data.nodes)) {
            const n = allKanji.find(k => k.id === nid);
            levels[n.jlptLevel] = (levels[n.jlptLevel] || 0) + 1;
            chars[n.character] = data.items[node.preferredPrimaryId].textVi;
          }
          return { version: data.catalogVersion, itemCount: Object.keys(data.items).length, nodeCount: Object.keys(data.nodes).length, archive: data.archive, levels, chars };
        });
        assert.equal(info.version, '10.5d3-n3-batch8-approved');
        assert.equal(info.itemCount, 630);
        assert.equal(info.nodeCount, 630);
        assert.deepEqual(info.archive, {});
        assert.deepEqual(info.levels, { N3: 381, N4: 166, N5: 83 });
        for (const [ch, txt] of Object.entries(FIRST_SIX)) {
          assert.equal(info.chars[ch], txt);
        }
      });

      await check('All 8 Batch-1 shape-image primaries render exact SVG strokes, target anchors and zero invented components', async () => {
        for (const item of BATCH1_SHAPE_IMAGES) {
          await page.evaluate(ch => { KanjiWorkspace.openKanji(ch); KanjiWorkspace.tab('mnemonic'); }, item.char);
          const quote = page.locator('#detailScroll .learning-mnemonic > blockquote');
          assert.equal(await quote.innerText(), item.text);
          assert((await page.evaluate(id => KanjiLearningUI.compactMnemonicHtml(id), item.nodeId)).includes(item.text));
          assert.equal(await quote.locator('[data-mnemonic-anchor-idx][data-anchor-kind="target"]').count(), 1);
          assert.equal(await quote.locator(`[data-mnemonic-anchor-idx][data-anchor-char="${item.char}"]`).count(), 1);
          assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke').count(), item.strokes);
          assert.equal(await page.locator('#detailScroll .m-comp-chips button').count(), 0);
          const meta = await page.evaluate(nid => {
            const c = KanjiLearningUI.mnemonicCatalog;
            const n = allKanji.find(k => k.id === nid);
            const proj = c.project(nid, record(n.character));
            return { reason: proj.reason, rev: proj.current.revision, auth: proj.current.review.authority, shape: proj.current.shapeReview.status, basis: proj.current.shapeReview.imageBasis, prov: c.provenance(proj.current.id) };
          }, item.nodeId);
          assert.equal(meta.reason, 'approved-default');
          assert.equal(meta.rev, 2);
          assert.equal(meta.auth, 'owner');
          assert.equal(meta.shape, 'accepted');
          assert.equal(meta.basis, 'simple-glyph');
          assert(meta.prov.length > 0 && meta.prov.every(s => s.attribution && s.license));
        }
        await page.evaluate(() => { KanjiWorkspace.openKanji('月'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic > blockquote').scrollIntoViewIfNeeded();
        const tsukiShot = '1366-batch1-6708-tsuki.png';
        await page.screenshot({ path: path.join(folder, tsukiShot), fullPage: true });
        screenshots.push(tsukiShot);
      });

      await check('All 12 Batch-1 component-association primaries sync strokes and open Quick Inspector on every component anchor', async () => {
        for (const item of BATCH1_COMPONENTS) {
          await page.evaluate(ch => { KanjiWorkspace.openKanji(ch); KanjiWorkspace.tab('mnemonic'); }, item.char);
          const quote = page.locator('#detailScroll .learning-mnemonic > blockquote');
          assert.equal(await quote.innerText(), item.text);
          assert((await page.evaluate(id => KanjiLearningUI.compactMnemonicHtml(id), item.nodeId)).includes(item.text));
          assert.equal(await quote.locator('[data-mnemonic-anchor-idx][data-anchor-kind="target"]').count(), 1);
          assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke').count(), item.strokes);

          for (const comp of item.comps) {
            const btn = quote.locator(`[data-mnemonic-anchor-idx][data-anchor-char="${comp.ch}"]`);
            assert.equal(await btn.count(), 1, `Missing component anchor ${comp.ch} on ${item.char}`);
            await btn.click();
            assert.equal(await page.evaluate(() => KanjiWorkspace.mode), 'library');
            assert.equal(await page.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), comp.strokes, `Stroke count mismatch for ${comp.ch} in ${item.char}`);
            assert.equal(await page.locator('#mnemonicQuickInspector .mnemonic-inspector-card').isVisible(), true);
          }

          if (item.char === '国') {
            await page.locator('#detailScroll .learning-mnemonic').scrollIntoViewIfNeeded();
            const kuniShot = '1366-batch1-56FD-kuni.png';
            await page.screenshot({ path: path.join(folder, kuniShot), fullPage: true });
            screenshots.push(kuniShot);
          }
        }
      });

      await check('Sourced phonetic series render on 時 (寺/ジ) and 校 (交/コウ), and stay absent on 間 (門)', async () => {
        // 時 -> 寺 (ジ)
        await page.evaluate(() => { KanjiWorkspace.openKanji('時'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="寺"]').click();
        const tokiRelText = await page.locator('#mnemonicQuickInspector .m-sourced-rel').innerText();
        assert(tokiRelText.includes('Họ biểu âm có nguồn'));
        assert(tokiRelText.includes('寺'));
        assert(tokiRelText.includes('ジ'));
        const tokiDetails = await page.locator('#mnemonicQuickInspector .m-tech-details').textContent();
        assert(tokiDetails.includes('kanji-db-data') && tokiDetails.includes('kanjium'));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const tokiShot = '1366-batch1-6642-toki.png';
        await page.screenshot({ path: path.join(folder, tokiShot), fullPage: true });
        screenshots.push(tokiShot);

        // 校 -> 交 (コウ)
        await page.evaluate(() => { KanjiWorkspace.openKanji('校'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="交"]').click();
        const kouRelText = await page.locator('#mnemonicQuickInspector .m-sourced-rel').innerText();
        assert(kouRelText.includes('Họ biểu âm có nguồn'));
        assert(kouRelText.includes('交'));
        assert(kouRelText.includes('コウ'));
        const kouDetails = await page.locator('#mnemonicQuickInspector .m-tech-details').textContent();
        assert(kouDetails.includes('kanji-db-data') && kouDetails.includes('kanjium'));
        const kouShot = '1366-batch1-6821-kou.png';
        await page.screenshot({ path: path.join(folder, kouShot), fullPage: true });
        screenshots.push(kouShot);

        // 間 -> 門 (On モン != カン・ケン): MUST NOT show false phonetic relationship
        await page.evaluate(() => { KanjiWorkspace.openKanji('間'); KanjiWorkspace.tab('mnemonic'); });
        await page.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="門"]').click();
        assert.equal(await page.locator('#mnemonicQuickInspector .m-sourced-rel').count(), 0);
      });

      await check('Viewing all 20 Batch-1 primaries preserves non-empty real localStorage entry (across reload) and keeps FSRS uninitialized', async () => {
        const afterRaw = await page.evaluate(k => localStorage.getItem(k), RUNTIME_STORE_KEY);
        assertStoreIntact(afterRaw, baselineRaw, seed);
        assert.equal(await page.evaluate(() => KanjiPracticeUI.initialized), false);
        await verifyReloadPersistence(page, baselineRaw, seed);
      });

      await check('Isolated negative control detects unexpected mutation to real localStorage entry and rejects null-null', async () => {
        await runIsolatedNegativeControl(browser, url, '10.5d1-b1', attach);
      });

      await check('Legacy ID/index, personal mnemonic, nonempty FSRS/archive and export/import survive unchanged across Batch 1 + original 6', async () => {
        const impCtx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
        const impPage = await impCtx.newPage();
        attach(impPage);
        try {
          await impPage.goto(url);
          await impPage.locator('.tile').first().waitFor();
          const fixture = await impPage.evaluate(() => {
            KanjiWorkspace.go('practice');
            const u = KanjiPracticeUI, s = u.store, card = u.engine.list({ types: ['kanji-meaning'] }).find(c => c.kanjiIds.includes('kanji-6642'));
            s.start({ cardIds: new Set([card.id]) }, true); s.draft({ revealed: true }); s.rate(3, s.token());
            const archive = KanjiHistoryArchive.prepare(s.state()); s.replace(KanjiHistoryArchive.compact(s.state(), archive, { confirmed: true }));
            const legacy = JSON.parse(document.getElementById('mnemonicVariantsDataset').textContent);
            return {
              archive,
              state: s.state(),
              legacyToki: legacy.records['kanji-6642'].variants[1],
              legacyKuni: legacy.records['kanji-56FD'].variants[2],
              legacyKyu: legacy.records['kanji-4F11'].variants[0],
              card: { key: card.key, contentVersion: card.contentVersion, signature: card.signature },
            };
          });
          const input = {
            version: 1,
            futureMetadata: { batch1Test: true },
            progress: {
              '時': { status: 'learning', selectedMnemonicId: fixture.legacyToki.id, selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'batch1-legacy-id' },
              '国': { status: 'new', selectedMnemonicIndex: 2, personalMnemonicVi: '', note: 'batch1-note-kuni' },
              '日': { status: 'learning', selectedMnemonicIndex: 0, personalMnemonicVi: 'Mẹo cá nhân của Nhật', note: 'batch1-note-hi' },
              '休': { status: 'learning', selectedMnemonicId: fixture.legacyKyu.id, note: 'keep-first-six' },
            },
            practice: fixture.state,
          };
          await pSetImport(impPage, input);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('時'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyToki.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('国'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyKuni.textVi);
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('日'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .mnemonic-personal-main').inputValue(), 'Mẹo cá nhân của Nhật');
          assert((await impPage.evaluate(() => KanjiLearningUI.compactMnemonicHtml('kanji-65E5'))).includes('Mẹo cá nhân của Nhật'));
          const hiResolved = await impPage.evaluate(() => KanjiLearningUI.mnemonicCatalog.resolve('kanji-65E5', record('日')));
          assert.equal(hiResolved.reason, 'personal');
          assert.equal(hiResolved.current.textVi, 'Mẹo cá nhân của Nhật');
          await impPage.evaluate(() => { KanjiWorkspace.openKanji('休'); KanjiWorkspace.tab('mnemonic'); });
          assert.equal(await impPage.locator('#detailScroll .learning-mnemonic > blockquote').innerText(), fixture.legacyKyu.textVi);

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

    // Mobile 390x844 checks + screenshots
    const mCtx = await browser.newContext({ offline: true, viewport: { width: 390, height: 844 }, hasTouch: true });
    const mPage = await mCtx.newPage();
    attach(mPage);
    try {
      await mPage.goto(url);
      await mPage.locator('.tile').first().waitFor();
      await check('Mobile 390x844 Batch 1 時 (phonetic 寺/ジ) & 分 (derived) fit with zero horizontal overflow', async () => {
        await mPage.evaluate(() => { KanjiWorkspace.openKanji('時'); KanjiWorkspace.tab('mnemonic'); });
        await mPage.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="寺"]').click();
        assert.equal(await mPage.locator('#mnemonicQuickInspector .m-sourced-rel').isVisible(), true);
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const mToki = '390-batch1-6642-toki.png';
        await mPage.screenshot({ path: path.join(folder, mToki), fullPage: true });
        screenshots.push(mToki);

        await mPage.evaluate(() => { KanjiWorkspace.openKanji('分'); KanjiWorkspace.tab('mnemonic'); });
        await mPage.locator('#detailScroll .learning-mnemonic [data-mnemonic-anchor-idx][data-anchor-char="刀"]').click();
        assert.equal(await mPage.locator('#detailScroll .mnemonic-glyph-svg .m-stroke.is-highlighted').count(), 2);
        assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        const mBun = '390-batch1-5206-bun.png';
        await mPage.screenshot({ path: path.join(folder, mBun), fullPage: true });
        screenshots.push(mBun);
      });
    } finally {
      await mCtx.close();
    }

    await check('Zero runtime HTTP requests and zero console/page errors across all Batch 1 production checks', async () => {
      assert.deepEqual(errors, []);
      assert.deepEqual(http, []);
    });

    await fs.writeFile(
      path.join(folder, 'batch1-browser-results.json'),
      JSON.stringify({ catalogVersion: '10.5d1-n5-batch1-approved', results, screenshots, errors, http, summary: { pass: results.length, fail: 0 } }, null, 2) + '\n',
      'utf8'
    );
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });

async function pSetImport(page, obj) {
  await page.locator('#importFile').setInputFiles({
    name: 'batch1-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(obj)),
  });
  await page.waitForFunction(() => document.getElementById('toast').textContent.startsWith('Đã nhập'));
}
