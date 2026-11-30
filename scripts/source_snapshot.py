"""Small, verified source archive. Does not contain learner or project-curated data."""
import hashlib
import json
from pathlib import Path
import zipfile

ROOT=Path(__file__).resolve().parents[1]

def digest(content):
    return hashlib.sha256(content).hexdigest()

def load_snapshot(root=ROOT):
    return load_archive(root/'data/upstream')

def load_archive(folder):
    manifest=json.loads((folder/'manifest.json').read_text(encoding='utf-8'))
    archive=(folder/'sources.zip').read_bytes()
    if digest(archive)!=manifest['archiveSha256']:
        raise ValueError('Source archive hash mismatch')
    with zipfile.ZipFile(folder/'sources.zip') as zipped:
        expected={s['name'] for s in manifest['files']}
        if set(zipped.namelist())!=expected:
            raise ValueError('Unexpected source archive members')
        contents={s['name']:zipped.read(s['name']) for s in manifest['files']}
    for source in manifest['files']:
        if digest(contents[source['name']])!=source['sha256']:
            raise ValueError('Source hash mismatch: '+source['name'])
    return manifest,contents

def write_snapshot(folder,files,metadata):
    folder.mkdir(parents=True,exist_ok=True)
    archive=folder/'sources.zip'
    with zipfile.ZipFile(archive,'w') as zipped:
        for name,content in sorted(files.items()):
            info=zipfile.ZipInfo(name,date_time=(2026,11,30,0,0,0))
            info.compress_type=zipfile.ZIP_DEFLATED
            zipped.writestr(info,content)
    manifest={'formatVersion':1,'archiveSha256':digest(archive.read_bytes()),'files':[{**metadata[name],'name':name,'sha256':digest(content)} for name,content in sorted(files.items())]}
    (folder/'manifest.json').write_bytes((json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
    return manifest
