"""Package only the source CSS hotfix into an existing dictionary artifact.

The dictionary branch's full packaging inputs do not reproduce its committed
mnemonic payload. This narrow hotfix preserves that payload and all runtime
bytes. It is not a replacement for the complete production build pipeline.
"""
import argparse,hashlib,json,re
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
START=b'/* Graph dictionary isolation hotfix: start */'
END=b'/* Graph dictionary isolation hotfix: end */'
ANCHOR=b'/* Unified top-bar dictionary quick results + deconjugation note */'
def apply(raw,css):
    css=css.replace(b'\r\n',b'\n')
    if css.count(START)!=1 or css.count(END)!=1:raise ValueError('Missing or ambiguous source hotfix markers')
    rules=START+css.split(START,1)[1].split(END,1)[0]+END
    if raw.count(b'<style>')!=1 or raw.count(b'</style>')!=1:raise ValueError('Expected one offline style block')
    start=raw.index(b'<style>')+len(b'<style>');end=raw.index(b'</style>');style=raw[start:end]
    if style.count(ANCHOR)!=1:raise ValueError('Not the expected dictionary artifact; do not modify another version')
    if style.count(START)!=style.count(END) or style.count(START)>1:raise ValueError('Invalid existing hotfix markers')
    if START in style:style=style[:style.index(START)]+rules+style[style.index(END)+len(END):]
    else:style=style.replace(ANCHOR,ANCHOR+b'\n'+rules,1)
    result=raw[:start]+style+raw[end:]
    assert raw[:start]==result[:start] and raw[end:]==result[result.index(b'</style>'):], 'Non-style content changed'
    return result
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--html',type=Path,default=ROOT/'Kanji_N5-N1_Workspace.html');p.add_argument('--out',type=Path);a=p.parse_args()
    target=(a.out or a.html).resolve()
    if ROOT.resolve() not in target.parents:raise ValueError('Output must stay in this isolated hotfix worktree')
    original=a.html.read_bytes();updated=apply(original,(ROOT/'scripts/ux-redesign.css').read_bytes())
    target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(updated)
    print(json.dumps({'output':str(target),'sha256':hashlib.sha256(updated).hexdigest(),'onlyStyleChanged':True}))
if __name__=='__main__':main()
