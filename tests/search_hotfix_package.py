import importlib.util,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('package_search_hotfix',ROOT/'scripts/package_search_hotfix.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class PackageTests(unittest.TestCase):
    def test_idempotent_across_source_newlines(self):
        raw=(ROOT/'Kanji_N5-N1_Workspace.html').read_bytes();source=(ROOT/'scripts/lexical-engine.js').read_bytes().replace(b'\r\n',b'\n')
        self.assertEqual(m.apply(raw,source),raw);self.assertEqual(m.apply(raw,source.replace(b'\n',b'\r\n')),raw)
    def test_wrong_or_duplicate_engine_is_rejected(self):
        source=(ROOT/'scripts/lexical-engine.js').read_bytes()
        for raw in [b'<html>wrong file</html>',m.HEADER+m.HEADER+m.END]:
            with self.assertRaises(ValueError):m.apply(raw,source)
    def test_malformed_source_is_rejected(self):
        with self.assertRaises(ValueError):m.apply(b'',b'wrong source')
    def test_kanji_lookup_packaging_is_idempotent(self):
        raw=(ROOT/'Kanji_N5-N1_Workspace.html').read_bytes()
        self.assertEqual(m.apply_kanji_lookup(raw,(ROOT/'scripts/workspace.js').read_bytes(),(ROOT/'scripts/ux-redesign.css').read_bytes()),raw)
    def test_kanji_lookup_rejects_unknown_workspace(self):
        with self.assertRaises(ValueError):m.apply_kanji_lookup(b'',b'unknown workspace',(ROOT/'scripts/ux-redesign.css').read_bytes())
    def test_unknown_json_data_and_other_runtime_remain_identical(self):
        prefix=b'<script type="application/json" id="test">{"unknown":[1,2]}</script><script>const keep=1;'
        suffix=b'const after="FSRS stays";</script>'
        raw=prefix+m.HEADER+b'\n// old runtime body'+m.END+suffix
        patched=m.apply(raw,(ROOT/'scripts/lexical-engine.js').read_bytes())
        self.assertTrue(patched.startswith(prefix));self.assertTrue(patched.endswith(suffix))
if __name__=='__main__':unittest.main(verbosity=2)
