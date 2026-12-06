"""Deterministically assemble source templates, styles, engines and lossless data offline."""
import json
import hashlib
from pathlib import Path
import re
from bundle_codec import encode
from recognition_data import write as write_recognition
from practice_data import load_practice
from mnemonic_data import load_mnemonic_variants
from mnemonic_catalog import build_catalog

ROOT = Path(__file__).resolve().parents[1]
RUNTIME_FILES = ['bundle-codec.js','graph-engine.js','mnemonic-engine.js','classification.js','explorer-engine.js',
                 'recognition-engine.js','learning-engine.js','lexical-engine.js','vendor/ts-fsrs-5.2.3.js','practice-engine.js','personal-integrity.js','practice-store.js','personal-files.js','history-archive.js','learner-engine.js','workspace.js','personal-learning.js',
                 'graph-ui.js','explorer-ui.js','recognition-source.js','handwriting-ui.js',
                 'comparison-ui.js','mnemonic-ui.js','workspace-shell.js','lexical-ui.js','practice-writing.js','practice-ui.js','learner-ui.js','learner-polish.js']

def runtime_source(root=ROOT):
    manifest=json.loads((root/'data/upstream/fsrs-manifest.json').read_text(encoding='utf8'))
    for name in ['scripts/vendor/ts-fsrs-5.2.3.js','scripts/vendor/ts-fsrs-LICENSE.txt']:
        if hashlib.sha256((root/name).read_bytes()).hexdigest()!=manifest['files'][name]['sha256']:raise ValueError('FSRS vendor checksum mismatch: '+name)
    license=(root/'scripts/vendor/ts-fsrs-LICENSE.txt').read_text(encoding='utf8')
    def runtime_file(name):
        text=(root/'scripts'/name).read_text(encoding='utf-8').rstrip()
        # Keep vendored files byte-exact; normalize whitespace-only lines in the embedded copy.
        return re.sub(r'(?m)^[ \t]+$','',text) if name.startswith('vendor/') else text
    return "'use strict';\n/* ts-fsrs 5.2.3 / FSRS-6\n"+license+'\n*/\n'+'\n'.join(runtime_file(name) for name in RUNTIME_FILES)

def data_script(identifier, value):
    return '<script type="application/json" id="'+identifier+'">'+json.dumps(
        value,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+'</script>'

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf-8'))
    recognition=write_recognition(ROOT,bundle)
    mnemonic_variants=load_mnemonic_variants(ROOT,bundle)
    mnemonic_catalog=build_catalog(ROOT,bundle,mnemonic_variants)
    from enrichment_data import write_coverage
    write_coverage(ROOT,bundle,mnemonic_variants)
    def source(name):return (ROOT/'scripts'/name).read_text(encoding='utf-8').rstrip()
    slots={
        'STYLES':'\n'.join(source(name) for name in ['base.css','explorer.css','handwriting.css','comparison.css','workspace-shell.css','lexical.css','practice.css','learner.css','polish.css','ux-redesign.css','knowledge-visual.css','mnemonic-ui.css']),
        'PRACTICE':source('practice-panel.html'),
        'PRACTICEDATA':data_script('practiceDataset',load_practice(ROOT,bundle)),
        'MNEMONICVARIANTS':data_script('mnemonicVariantsDataset',mnemonic_variants),
        'MNEMONICCATALOG':data_script('mnemonicCatalogDataset',mnemonic_catalog['published']),
        'LEXICAL':source('lexical-panel.html'),
        'EXPLORER':source('explorer-panel.html'),
        'HANDWRITING':source('handwriting-panel.html'),
        'COMPARISON':source('comparison-panel.html'),
        'KNOWLEDGE':data_script('kanjiDataset',encode(bundle)),
        'RECOGNITION':data_script('recognitionDataset',recognition),
        'RUNTIME':runtime_source(),
        'FSRSLICENSE':source('vendor/ts-fsrs-LICENSE.txt'),
        'LICENSENOTICES':data_script('offlineLicenseNotices',{name:(ROOT/'docs/licenses'/name).read_text(encoding='utf8') for name in ['CC-BY-SA-4.0.txt','KanjiVG-CC-BY-SA-3.0.txt','HSK-CC-BY-4.0.txt','OpenJLPT-NOTICE.md']}),
    }
    template=source('app-shell.html')
    for key in slots:
        if template.count('{{'+key+'}}')!=1:raise ValueError('Expected exactly one shell slot: '+key)
    html=re.sub(r'\{\{([A-Z]+)\}\}',lambda m:slots[m[1]],template)+'\n'
    with (ROOT/'Kanji_N5-N1_Workspace.html').open('w',encoding='utf-8',newline='\n') as output:
        output.write(html)
    print('Packaged source shell, canonical data and runtime into standalone HTML.')

if __name__=='__main__':main()
