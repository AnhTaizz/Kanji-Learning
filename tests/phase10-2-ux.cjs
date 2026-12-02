'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, status: 'PASS' });
    console.log('PASS ' + name);
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
    console.error('FAIL ' + name + ': ' + err.message);
    process.exitCode = 1;
  }
}

const bundle = JSON.parse(fs.readFileSync(path.join(root, 'data/kanji.json'), 'utf8'));
const mnemonics = JSON.parse(fs.readFileSync(path.join(root, 'data/mnemonics-curated.json'), 'utf8'));
const html = fs.readFileSync(path.join(root, 'Kanji_N5-N1_Workspace.html'), 'utf8');

test('Curated 3-variant mnemonics validate cleanly via mnemonic_data.py', () => {
  const out = execFileSync(process.env.KANJI_PYTHON || 'python', [
    '-c',
    "import json,sys; sys.path.insert(0,'scripts'); from mnemonic_data import load_mnemonic_variants, mnemonic_variant_coverage; b=json.load(open('data/kanji.json',encoding='utf-8')); c=load_mnemonic_variants('.',b); print(json.dumps(mnemonic_variant_coverage(c,b),ensure_ascii=False))",
  ], { cwd: root, encoding: 'utf8' });
  const cov = JSON.parse(out);
  assert.equal(cov.levels.N5.covered, 84);
  assert.equal(cov.levels.N5.total, 84);
  assert.ok(cov.coveredKanji >= 91);
  assert.equal(cov.totalVariants, cov.coveredKanji * 3);
  assert.equal(cov.independentLinguisticReview, 'NOT RUN');
});

test('Every curated mnemonic has 3 substantively distinct Vietnamese variants and historicalEtymology=false', () => {
  for (const [id, rec] of Object.entries(mnemonics.records)) {
    assert.equal(rec.historicalEtymology, false, id);
    assert.equal(rec.variants.length, 3, id);
    const texts = new Set(rec.variants.map(v => v.textVi.trim()));
    const kinds = new Set(rec.variants.map(v => v.kind));
    assert.equal(texts.size, 3, 'Duplicate variant text on ' + id);
    assert.equal(kinds.size, 3, 'Duplicate variant kind on ' + id);
  }
});

test('Offline HTML embeds mnemonicVariantsDataset and ux-redesign styles', () => {
  assert.ok(html.includes('id="mnemonicVariantsDataset"'));
  assert.ok(html.includes('id="wordDetailDrawer"'));
  assert.ok(html.includes('id="filterBackdrop"'));
  assert.ok(html.includes('Phase 10.2 — Learner-First UX Redesign'));
});

test('Phase 10.2 UX redesign does not mutate protected Phase 7 data or engines', () => {
  const practiceDataOut = execFileSync(process.env.KANJI_PYTHON || 'python', ['tests/practice_data.py'], { cwd: root, encoding: 'utf8' });
  assert.ok(practiceDataOut.includes('PASS'));
});

const evidenceDir = process.env.KANJI_EVIDENCE || path.join(root, 'docs/evidence/phase10.2');
fs.mkdirSync(evidenceDir, { recursive: true });
fs.writeFileSync(path.join(evidenceDir, 'phase10-2-api-results.json'), JSON.stringify({ results, summary: { pass: results.filter(r => r.status === 'PASS').length, fail: results.filter(r => r.status === 'FAIL').length } }, null, 2) + '\n');
