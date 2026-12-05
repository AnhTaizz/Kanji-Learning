"""CSS packaging regression: preserve all non-style bytes and reject wrong artifacts."""
import importlib.util,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('package_graph_hotfix',ROOT/'scripts/package_graph_hotfix.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class PackagingTests(unittest.TestCase):
    def setUp(self):self.css=(ROOT/'scripts/ux-redesign.css').read_bytes()
    def test_real_artifact_idempotent(self):
        raw=(ROOT/'Kanji_N5-N1_Workspace.html').read_bytes();self.assertEqual(module.apply(raw,self.css),raw)
        self.assertEqual(module.apply(raw,self.css.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n')),raw)
    def test_all_nonstyle_bytes_and_unknown_payload_preserved(self):
        tail=b'</style><script type="application/json">{"unknown":"keep","FSRS":[1,2]}</script>'
        raw=b'<html><style>'+module.ANCHOR+b'\nbody{color:red}'+tail
        result=module.apply(raw,self.css)
        self.assertEqual(result[result.index(b'</style>'):],tail)
        self.assertEqual(module.apply(result,self.css),result)
    def test_wrong_artifact_is_rejected(self):
        with self.assertRaisesRegex(ValueError,'expected dictionary artifact'):module.apply(b'<style>body{}</style>',self.css)
    def test_duplicate_markers_are_rejected(self):
        raw=b'<style>'+module.ANCHOR+module.START+module.START+module.END+b'</style>'
        with self.assertRaisesRegex(ValueError,'Invalid existing'):module.apply(raw,self.css)
if __name__=='__main__':unittest.main(verbosity=2)
