"""Explicit opt-in fetch of pinned research inputs; never modifies production data."""
import argparse, concurrent.futures, hashlib, json
from pathlib import Path
from urllib.request import Request, urlopen

ROOT=Path(__file__).resolve().parents[2]
LOCK=ROOT/'docs/research/phase10.5a/source-lock.json'

def fetch(cache, source, row):
    target=cache/source['id']/row['path'];target.parent.mkdir(parents=True,exist_ok=True)
    if target.exists():raw=target.read_bytes();headers={}
    else:
        with urlopen(Request(row['url'],headers={'User-Agent':'Kanji-Learning-Phase105A-Research/1.0'}),timeout=45) as response:
            raw=response.read();headers={k:response.headers.get(k) for k in ['Last-Modified','ETag'] if response.headers.get(k)}
    blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    if row.get('gitBlobSha1') and blob!=row['gitBlobSha1']:raise ValueError('Git blob mismatch: '+row['url'])
    digest=hashlib.sha256(raw).hexdigest()
    if row.get('sha256') and digest!=row['sha256']:raise ValueError('Content checksum mismatch: '+row['url'])
    target.write_bytes(raw)
    return source['id'],row['path'],digest,len(raw),headers

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--fetch',action='store_true',required=True);parser.add_argument('--cache',type=Path,default=ROOT/'.work/research-sources');parser.add_argument('--record-lock',action='store_true',help='Record first acquisition checksums for review, never silently update a checksum')
    args=parser.parse_args()
    if (ROOT/'.work').resolve() not in args.cache.resolve().parents:raise ValueError('Cache must be under ignored .work; production paths forbidden')
    lock=json.loads(LOCK.read_text(encoding='utf8'));jobs=[(s,r) for s in lock['sources'] for r in s['files']]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        results=list(pool.map(lambda pair:fetch(args.cache,*pair),jobs))
    for source_id,p,digest,size,headers in results:
        row=next(r for s in lock['sources'] if s['id']==source_id for r in s['files'] if r['path']==p)
        if args.record_lock:row.update(sha256=digest,bytes=size,**({'httpHeaders':headers} if headers else {}))
    if args.record_lock:
        with LOCK.open('w',encoding='utf8',newline='\n') as f:f.write(json.dumps(lock,ensure_ascii=False,indent=2)+'\n')
    print('PASS: verified '+str(len(results))+' research files; production data untouched')
if __name__=='__main__':main()
