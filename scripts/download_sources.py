"""Offline extraction by default; explicit candidate download and promotion for updates."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import json
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET
from source_snapshot import ROOT, load_snapshot, load_archive, write_snapshot

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    action=parser.add_mutually_exclusive_group()
    action.add_argument('--candidate',type=Path,help='Download current endpoints to a NEW candidate folder; canonical data remains untouched')
    action.add_argument('--promote',type=Path,help='Accept an inspected candidate archive into tracked upstream sources')
    parser.add_argument('--reason',help='Required review rationale for promotion')
    parser.add_argument('--destination',type=Path,default=ROOT/'.work',help='Offline extraction folder')
    args=parser.parse_args()
    manifest,contents=load_snapshot()
    if args.candidate:
        if args.candidate.exists():raise ValueError('Candidate folder must not already exist')
        def download(source):
            return source['name'],urllib.request.urlopen(source['url'],timeout=45).read()
        candidate=dict(ThreadPoolExecutor(4).map(download,manifest['files']))
        metadata={s['name']:{k:v for k,v in s.items() if k not in {'name','sha256'}} for s in manifest['files']}
        kd=ET.fromstring(gzip.decompress(candidate['kanjidic2.xml.gz']))
        metadata['kanjidic2.xml.gz']['version']=kd.findtext('header/database_version')
        newer=write_snapshot(args.candidate,candidate,metadata)
        changed=[{'name':n['name'],'oldSha256':o['sha256'],'newSha256':n['sha256'],'oldVersion':o['version'],'newVersion':n['version']} for o,n in zip(manifest['files'],newer['files']) if o['sha256']!=n['sha256']]
        (args.candidate/'changes.json').write_text(json.dumps(changed,indent=2)+'\n',encoding='utf-8')
        print('Candidate created; inspect manifest/changes, then promote with a reason. No canonical or curated data changed.')
    elif args.promote:
        if not args.reason or not args.reason.strip():raise ValueError('--reason is required for explicit promotion')
        new,candidate=load_archive(args.promote)
        if {s['name'] for s in manifest['files']}!={s['name'] for s in new['files']}:raise ValueError('Source file set changed; update the importer deliberately')
        old_hashes={s['name']:s['sha256'] for s in manifest['files']}
        changes=[{'name':s['name'],'oldSha256':old_hashes[s['name']],'newSha256':s['sha256']} for s in new['files'] if s['sha256']!=old_hashes[s['name']]]
        history_file=ROOT/'data/upstream/update-history.json'
        history=json.loads(history_file.read_text(encoding='utf-8')) if history_file.exists() else []
        history.append({'previousArchive':manifest['archiveSha256'],'acceptedArchive':new['archiveSha256'],'reason':args.reason,'changedFiles':changes})
        write_snapshot(ROOT/'data/upstream',candidate,{s['name']:{k:v for k,v in s.items() if k not in {'name','sha256'}} for s in new['files']})
        history_file.write_text(json.dumps(history,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        print('Snapshot accepted. Run build_data.py, tests and review the diff before committing. Curated data was not modified.')
    else:
        args.destination.mkdir(parents=True,exist_ok=True)
        for name,content in contents.items():
            target=args.destination/name
            if target.exists() and target.read_bytes()!=content:raise ValueError('Refusing to overwrite a different cache file: '+str(target))
        for name,content in contents.items():(args.destination/name).write_bytes(content)
        print('Verified sources extracted offline:',len(contents),'files')

if __name__=='__main__':main()
