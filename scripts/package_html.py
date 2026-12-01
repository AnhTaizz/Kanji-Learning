"""Embed canonical JSON and runtime in the standalone HTML; no network or source cache."""
import json
from pathlib import Path
import re
from bundle_codec import encode

ROOT=Path(__file__).resolve().parents[1]

def runtime_source(root=ROOT):
    return '\n'.join((root/'scripts'/name).read_text(encoding='utf-8').rstrip() for name in ['bundle-codec.js','graph-engine.js','classification.js','explorer-engine.js','workspace.js','graph-ui.js','explorer-ui.js'])

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf-8'))
    path=ROOT/'Kanji_N5-N1_Workspace.html'
    html=path.read_text(encoding='utf-8')
    shell='<!-- explorer-shell-start -->\n'+(ROOT/'scripts/explorer-panel.html').read_text(encoding='utf8')+'\n<button class="btn explorer-return hidden" id="explorerReturn">← Trở lại tra cứu cấu tạo</button>\n<!-- explorer-shell-end -->'
    if '<!-- explorer-shell-start -->' in html:html=re.sub(r'<!-- explorer-shell-start -->.*?<!-- explorer-shell-end -->',lambda _:shell,html,flags=re.S)
    else:html=html.replace('<main class="workspace"',shell+'\n<main class="workspace"')
    styles='/* explorer-style-start */\n'+(ROOT/'scripts/explorer.css').read_text(encoding='utf8')+'\n/* explorer-style-end */'
    if '/* explorer-style-start */' in html:html=re.sub(r'/\* explorer-style-start \*/.*?/\* explorer-style-end \*/',lambda _:styles,html,flags=re.S)
    else:html=html.replace('</style>',styles+'\n</style>')
    if 'id="explorerToggle"' not in html:html=html.replace('<button class="btn" id="graphToggle"','<button class="btn" id="explorerToggle" aria-pressed="false">Tra cứu cấu tạo</button><button class="btn" id="graphToggle"')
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
