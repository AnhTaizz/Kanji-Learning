"""Embed canonical JSON and runtime in the standalone HTML; no network or source cache."""
import json
from pathlib import Path
import re
from bundle_codec import encode

ROOT=Path(__file__).resolve().parents[1]

def runtime_source(root=ROOT):
    return '\n'.join((root/'scripts'/name).read_text(encoding='utf-8').rstrip() for name in ['bundle-codec.js','graph-engine.js','classification.js','workspace.js','graph-ui.js'])

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf-8'))
    path=ROOT/'Kanji_N5-N1_Workspace.html'
    html=path.read_text(encoding='utf-8')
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
