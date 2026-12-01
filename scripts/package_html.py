"""Deterministically assemble source templates, styles, engines and lossless data offline."""
import json
from pathlib import Path
import re
from bundle_codec import encode
from recognition_data import write as write_recognition

ROOT = Path(__file__).resolve().parents[1]
RUNTIME_FILES = ['bundle-codec.js','graph-engine.js','classification.js','explorer-engine.js',
                 'recognition-engine.js','learning-engine.js','lexical-engine.js','workspace.js','personal-learning.js',
                 'graph-ui.js','explorer-ui.js','recognition-source.js','handwriting-ui.js',
                 'comparison-ui.js','workspace-shell.js','lexical-ui.js']

def runtime_source(root=ROOT):
    return '\n'.join((root/'scripts'/name).read_text(encoding='utf-8').rstrip() for name in RUNTIME_FILES)

def data_script(identifier, value):
    return '<script type="application/json" id="'+identifier+'">'+json.dumps(
        value,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+'</script>'

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf-8'))
    recognition=write_recognition(ROOT,bundle)
    def source(name):return (ROOT/'scripts'/name).read_text(encoding='utf-8').rstrip()
    slots={
        'STYLES':'\n'.join(source(name) for name in ['base.css','explorer.css','handwriting.css','comparison.css','workspace-shell.css','lexical.css']),
        'LEXICAL':source('lexical-panel.html'),
        'EXPLORER':source('explorer-panel.html'),
        'HANDWRITING':source('handwriting-panel.html'),
        'COMPARISON':source('comparison-panel.html'),
        'KNOWLEDGE':data_script('kanjiDataset',encode(bundle)),
        'RECOGNITION':data_script('recognitionDataset',recognition),
        'RUNTIME':runtime_source(),
    }
    template=source('app-shell.html')
    for key in slots:
        if template.count('{{'+key+'}}')!=1:raise ValueError('Expected exactly one shell slot: '+key)
    html=re.sub(r'\{\{([A-Z]+)\}\}',lambda m:slots[m[1]],template)+'\n'
    with (ROOT/'Kanji_N5-N1_Workspace.html').open('w',encoding='utf-8',newline='\n') as output:
        output.write(html)
    print('Packaged source shell, canonical data and runtime into standalone HTML.')

if __name__=='__main__':main()
