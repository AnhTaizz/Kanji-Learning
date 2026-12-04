"""Update only the lexical engine in an existing offline dictionary artifact."""
import argparse,hashlib,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
HEADER=b"'use strict';\n(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KanjiLexicon=api})(typeof window!=='undefined'?window:globalThis,()=>{"
END=b'\n return {create,deconjugate};\n});'
def apply(raw,source):
    source=source.replace(b'\r\n',b'\n').rstrip()
    if not source.startswith(HEADER) or not source.endswith(END):raise ValueError('Unexpected lexical engine source boundaries')
    if raw.count(HEADER)!=1:raise ValueError('Expected one lexical engine in a matching dictionary artifact')
    start=raw.index(HEADER);end=raw.index(END,start)+len(END)
    result=raw[:start]+source+raw[end:]
    assert re.findall(b'<script type="application/json"[^>]*>.*?</script>',raw,re.S)==re.findall(b'<script type="application/json"[^>]*>.*?</script>',result,re.S),'Knowledge changed'
    return result
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--html',type=Path,default=ROOT/'Kanji_N5-N1_Workspace.html');p.add_argument('--out',type=Path);a=p.parse_args();out=(a.out or a.html).resolve()
    if ROOT.resolve() not in out.parents:raise ValueError('Output must stay in this isolated worktree')
    updated=apply(a.html.read_bytes(),(ROOT/'scripts/lexical-engine.js').read_bytes());out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(updated)
    print(json.dumps({'output':str(out),'sha256':hashlib.sha256(updated).hexdigest(),'knowledgeUnchanged':True}))
if __name__=='__main__':main()
