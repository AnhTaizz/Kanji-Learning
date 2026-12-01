"""Regenerate the selected source ZIP from the verified full upstream ZIP, development only."""
import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile

ROOT=Path(__file__).resolve().parents[1]

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',type=Path,required=True,help='Full upstream codeload ZIP for the pinned commit')
    args=parser.parse_args()
    previous=json.loads((ROOT/'data/upstream/kanjivg-manifest.json').read_text(encoding='utf8'))
    content=args.archive.read_bytes()
    if hashlib.sha256(content).hexdigest()!=previous['sha256']:raise ValueError('Full upstream archive differs from the reviewed pin; review version/license before updating manifest')
    with zipfile.ZipFile(args.archive) as source:
        prefix=source.namelist()[0]
        files={Path(n).name:n for n in source.namelist() if '/kanji/' in n and n.endswith('.svg') and '-' not in Path(n).stem}
        queue=[r['character'] for r in json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'))['records']];seen=set();selected={};namespace='{http://kanjivg.tagaini.net}'
        while queue:
            character=queue.pop()
            if character in seen:continue
            seen.add(character)
            if len(character)!=1:continue
            filename=f'{ord(character):05x}.svg'
            if filename not in files:continue
            raw=source.read(files[filename]);selected[filename]=raw
            for group in ET.fromstring(raw).iter():
                for attribute in ['element','original']:
                    value=group.get(namespace+attribute)
                    if value and value not in seen:queue.append(value)
        target=ROOT/'data/upstream/kanjivg.zip'
        with zipfile.ZipFile(target,'w') as output:
            for name,raw in sorted(selected.items()):
                info=zipfile.ZipInfo(name,date_time=(2026,11,30,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;output.writestr(info,raw)
            for name in ['COPYING','README.md']:
                info=zipfile.ZipInfo(name,date_time=(2026,11,30,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;output.writestr(info,source.read(prefix+name))
        updated={**previous,'archiveSha256':hashlib.sha256(target.read_bytes()).hexdigest(),'fileHashes':{name:hashlib.sha256(raw).hexdigest() for name,raw in sorted(selected.items())},'glyphFiles':len(selected),'bytesSelectedZip':target.stat().st_size}
        (ROOT/'data/upstream/kanjivg-manifest.json').write_text(json.dumps(updated,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('Regenerated',len(selected),'exact source SVGs; no canonical/curated knowledge was modified.')

if __name__=='__main__':main()
