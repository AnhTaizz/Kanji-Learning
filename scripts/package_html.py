"""Embed canonical JSON and runtime in the standalone HTML; no network or source cache."""
import json
from pathlib import Path
import re
from bundle_codec import encode
from recognition_data import write as write_recognition

ROOT=Path(__file__).resolve().parents[1]

def runtime_source(root=ROOT):
    return '\n'.join((root/'scripts'/name).read_text(encoding='utf-8').rstrip() for name in ['bundle-codec.js','graph-engine.js','classification.js','explorer-engine.js','recognition-engine.js','learning-engine.js','workspace.js','personal-learning.js','graph-ui.js','explorer-ui.js','recognition-source.js','handwriting-ui.js','comparison-ui.js'])

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf-8'))
    path=ROOT/'Kanji_N5-N1_Workspace.html'
    html=path.read_text(encoding='utf-8')
    shell='<!-- comparison-shell-start -->\n'+(ROOT/'scripts/comparison-panel.html').read_text(encoding='utf8')+'\n<!-- comparison-shell-end -->'
    if '<!-- comparison-shell-start -->' in html:html=re.sub(r'<!-- comparison-shell-start -->.*?<!-- comparison-shell-end -->',lambda _:shell,html,flags=re.S)
    else:html=html.replace('<div class="load-screen"',shell+'\n<div class="load-screen"')
    styles='/* comparison-style-start */\n'+(ROOT/'scripts/comparison.css').read_text(encoding='utf8')+'\n/* comparison-style-end */'
    if '/* comparison-style-start */' in html:html=re.sub(r'/\* comparison-style-start \*/.*?/\* comparison-style-end \*/',lambda _:styles,html,flags=re.S)
    else:html=html.replace('</style>',styles+'\n</style>')
    if 'id="comparisonGraphButton"' not in html:html=html.replace('<strong>Đồ thị Kanji</strong>','<strong>Đồ thị Kanji</strong><button class="btn" id="comparisonGraphButton" data-compare-current>So sánh chữ</button>')
    if 'id="comparisonReturn"' not in html:html=html.replace('<button class="btn" id="graphClose">','<button class="btn hidden" id="comparisonReturn">← Trở lại so sánh</button><button class="btn" id="graphClose">')
    recognition=write_recognition(ROOT,bundle)
    recognition_block='<script type="application/json" id="recognitionDataset">'+json.dumps(recognition,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+'</script>'
    if 'id="recognitionDataset"' in html:html=re.sub(r'<script type="application/json" id="recognitionDataset">.*?</script>',lambda _:recognition_block,html,flags=re.S)
    else:html=html.replace('<script type="application/json" id="kanjiDataset">',recognition_block+'\n<script type="application/json" id="kanjiDataset">')
    shell='<!-- explorer-shell-start -->\n'+(ROOT/'scripts/explorer-panel.html').read_text(encoding='utf8')+'\n<button class="btn explorer-return hidden" id="explorerReturn">← Trở lại tra cứu cấu tạo</button>\n<!-- explorer-shell-end -->'
    if '<!-- explorer-shell-start -->' in html:html=re.sub(r'<!-- explorer-shell-start -->.*?<!-- explorer-shell-end -->',lambda _:shell,html,flags=re.S)
    else:html=html.replace('<main class="workspace"',shell+'\n<main class="workspace"')
    styles='/* explorer-style-start */\n'+(ROOT/'scripts/explorer.css').read_text(encoding='utf8')+'\n/* explorer-style-end */'
    if '/* explorer-style-start */' in html:html=re.sub(r'/\* explorer-style-start \*/.*?/\* explorer-style-end \*/',lambda _:styles,html,flags=re.S)
    else:html=html.replace('</style>',styles+'\n</style>')
    if 'id="explorerToggle"' not in html:html=html.replace('<button class="btn" id="graphToggle"','<button class="btn" id="explorerToggle" aria-pressed="false">Tra cứu cấu tạo</button><button class="btn" id="graphToggle"')
    handwriting='<!-- handwriting-shell-start -->\n'+(ROOT/'scripts/handwriting-panel.html').read_text(encoding='utf8')+'\n<!-- handwriting-shell-end -->'
    if '<!-- handwriting-shell-start -->' in html:html=re.sub(r'<!-- handwriting-shell-start -->.*?<!-- handwriting-shell-end -->',lambda _:handwriting,html,flags=re.S)
    else:html=html.replace('<div class="load-screen"',handwriting+'\n<div class="load-screen"')
    handwriting_styles='/* handwriting-style-start */\n'+(ROOT/'scripts/handwriting.css').read_text(encoding='utf8')+'\n/* handwriting-style-end */'
    if '/* handwriting-style-start */' in html:html=re.sub(r'/\* handwriting-style-start \*/.*?/\* handwriting-style-end \*/',lambda _:handwriting_styles,html,flags=re.S)
    else:html=html.replace('</style>',handwriting_styles+'\n</style>')
    if 'id="handwritingBtn"' not in html:html=html.replace('<button id="clearSearch"','<button id="handwritingBtn" aria-label="Viết tay để tìm Kanji" title="Viết tay để tìm Kanji">✎</button><button id="clearSearch"')
    block='<script type="application/json" id="kanjiDataset">'+json.dumps(encode(bundle),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+'</script>'
    if 'id="kanjiDataset"' in html:
        html=re.sub(r'<script type="application/json" id="kanjiDataset">.*?</script>',lambda _:block,html,flags=re.S)
    else:
        html=html.replace('<script>\n\'use strict\';',block+'\n<script>\n\'use strict\';')
    runtime=runtime_source()
    html=re.sub(r"<script>\s*'use strict';.*?</script>",lambda _:'<script>\n'+runtime+'\n</script>',html,flags=re.S)
    path.write_text(html,encoding='utf-8')
    print('Packaged canonical data and runtime into standalone HTML.')

if __name__=='__main__':main()
