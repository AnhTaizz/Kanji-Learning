'use strict';
const assert = require('node:assert/strict');

const RUNTIME_STORE_KEY = 'kanji-n5n1-workspace-v1';

function buildSyntheticSeed(suiteId) {
  return {
    version: 1,
    futureMetadata: { f22Suite: suiteId, keep: true },
    progress: {
      '鬱': {
        status: 'learning',
        note: `synthetic-unrelated-kanji-${suiteId}`,
        customFlag: 105,
      },
      '龘': {
        status: 'mastered',
        note: `synthetic-unknown-record-${suiteId}`,
        customTag: 'keep-me',
      },
    },
    personalConfusions: [
      { expected: '未', actual: '末', count: 1, kind: 'learner-reported' },
    ],
  };
}

function assertStoreIntact(actualRaw, expectedRaw, seed) {
  assert.equal(typeof actualRaw, 'string', 'Persisted storage value must be a non-null string');
  assert(actualRaw.length > 0, 'Persisted storage value must be non-empty');
  assert.equal(typeof expectedRaw, 'string', 'Baseline storage value must be a non-null string');
  assert(expectedRaw.length > 0, 'Baseline storage value must be non-empty');
  assert.equal(actualRaw, expectedRaw, 'Persisted localStorage string changed unexpectedly');

  const parsed = JSON.parse(actualRaw);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.progress?.['鬱']?.status, 'learning');
  assert.equal(parsed.progress?.['鬱']?.note, seed.progress['鬱'].note);
  assert.equal(parsed.progress?.['鬱']?.customFlag, 105);
  assert.deepEqual(parsed.progress?.['龘'], seed.progress['龘']);
  assert.deepEqual(parsed.futureMetadata, seed.futureMetadata);
  assert.deepEqual(parsed.personalConfusions, seed.personalConfusions);
  return parsed;
}

async function seedAndCaptureStore(page, suiteId) {
  const runtimeKey = await page.evaluate(() => STORE);
  assert.equal(runtimeKey, RUNTIME_STORE_KEY, 'Unexpected runtime STORE key');

  const seed = buildSyntheticSeed(suiteId);
  await page.locator('#importFile').setInputFiles({
    name: `${suiteId}-f22-seed.json`,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(seed)),
  });
  await page.waitForFunction(() => document.getElementById('toast').textContent.startsWith('Đã nhập'));

  const baselineRaw = await page.evaluate(k => localStorage.getItem(k), RUNTIME_STORE_KEY);
  assertStoreIntact(baselineRaw, baselineRaw, seed);
  assert.equal(await page.evaluate(() => KanjiPracticeUI.initialized), false);
  return { seed, baselineRaw };
}

async function verifyReloadPersistence(page, baselineRaw, seed) {
  await page.reload();
  await page.locator('.tile').first().waitFor();
  const reloadedRaw = await page.evaluate(k => localStorage.getItem(k), RUNTIME_STORE_KEY);
  assertStoreIntact(reloadedRaw, baselineRaw, seed);
  assert.equal(await page.evaluate(() => KanjiPracticeUI.initialized), false);
  const inMemory = await page.evaluate(() => record('鬱'));
  assert.equal(inMemory.note, seed.progress['鬱'].note);
  assert.equal(inMemory.customFlag, 105);
}

async function runIsolatedNegativeControl(browser, url, suiteId, attach) {
  const ctx = await browser.newContext({ offline: true, viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage();
  if (attach) attach(page);
  try {
    await page.goto(url);
    await page.locator('.tile').first().waitFor();
    const { seed, baselineRaw } = await seedAndCaptureStore(page, `${suiteId}:neg-control`);

    // 1. Vacuous null === null comparisons must always be rejected
    assert.throws(() => assertStoreIntact(null, null, seed));

    // 2. Unexpected modification to the real localStorage entry must be caught
    await page.evaluate(k => {
      const env = JSON.parse(localStorage.getItem(k));
      env.progress['鬱'].note = 'UNEXPECTED_MUTATION';
      delete env.futureMetadata;
      localStorage.setItem(k, JSON.stringify(env));
    }, RUNTIME_STORE_KEY);
    const mutatedRaw = await page.evaluate(k => localStorage.getItem(k), RUNTIME_STORE_KEY);
    assert.throws(() => assertStoreIntact(mutatedRaw, baselineRaw, seed));
  } finally {
    await ctx.close();
  }
}

module.exports = {
  RUNTIME_STORE_KEY,
  buildSyntheticSeed,
  assertStoreIntact,
  seedAndCaptureStore,
  verifyReloadPersistence,
  runIsolatedNegativeControl,
};
