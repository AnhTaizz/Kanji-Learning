"""Frozen-main preservation gates for the selective dictionary integration."""
import hashlib,json,re,subprocess,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];BASE='6bc116558ddc0cf4236d5c47047a9315e0ec988d'
def frozen(name):return subprocess.check_output(['git','show',BASE+':'+name],cwd=ROOT)
def datasets(raw):return {key:json.loads(text) for key,text in re.findall(r'<script type="application/json" id="([^"]+)">(.*?)</script>',raw.decode('utf8'),re.S)}
class IntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.before=datasets(frozen('Kanji_N5-N1_Workspace.html'));cls.after=datasets((ROOT/'Kanji_N5-N1_Workspace.html').read_bytes());cls.bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'))
    def test_every_baseline_offline_knowledge_dataset_is_unchanged(self):
        self.assertEqual({k:v for k,v in self.after.items() if k!='mnemonicCatalogDataset'},self.before)
        self.assertEqual(set(self.after)-set(self.before),{'mnemonicCatalogDataset'})
        self.assertEqual(self.after['mnemonicCatalogDataset']['schemaVersion'],1)
    def test_all_7149_original_mnemonic_ids_labels_and_texts_survive(self):
        index=lambda d:{v['id']:(v['kind'],v['labelVi'],v['textVi']) for r in d['mnemonicVariantsDataset']['records'].values() for v in r['variants']}
        self.assertEqual(len(index(self.after)),7149);self.assertEqual(index(self.before),index(self.after))
    def test_canonical_bundle_and_counts_are_unchanged(self):
        self.assertEqual(self.bundle,json.loads(frozen('data/kanji.json')))
        self.assertEqual(len(self.bundle['records']),2383)
        self.assertEqual(sum(bool(s['meaningVi']) for e in self.bundle['lexicon']['entries'] for s in e['senses']),6892)
    def test_graph_dna_occurrences_and_fsrs_personal_runtime_stay_at_main(self):
        for name in ['graph-ui.js','graph-engine.js','recognition-engine.js','recognition-source.js','practice-engine.js','practice-store.js','practice-writing.js','practice-ui.js','personal-integrity.js','personal-files.js','personal-learning.js','history-archive.js','workspace-shell.js']:
            with self.subTest(name=name):self.assertEqual((ROOT/'scripts'/name).read_bytes().replace(b'\r\n',b'\n'),frozen('scripts/'+name).replace(b'\r\n',b'\n'))
    def test_official_full_packager_is_used_without_hotfix_patchers(self):
        source=(ROOT/'scripts/package_html.py').read_text(encoding='utf8')
        self.assertIn('build_catalog(ROOT,bundle,mnemonic_variants)',source)
        self.assertIn("'KNOWLEDGE':data_script('kanjiDataset',encode(bundle))",source)
        self.assertIn("source('app-shell.html')",source)
        for name in ['package_graph_hotfix.py','package_search_hotfix.py']:self.assertFalse((ROOT/'scripts'/name).exists())
    def test_source_mnemonics_equal_the_frozen_shipped_payload(self):
        sys.path.insert(0,str(ROOT/'scripts'))
        from mnemonic_data import load_mnemonic_variants
        self.assertEqual(load_mnemonic_variants(ROOT,self.bundle),self.before['mnemonicVariantsDataset'])
if __name__=='__main__':unittest.main(verbosity=2)
