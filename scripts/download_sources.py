"""Download explicit public snapshots for the offline data build (development only)."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.work'
PINS = {
    'evanclan/OpenJLPT': '0d1d3410bec90bd4098a7c72de820543cb4f707c',
    'binhbuithithanh/hanzi-sino-vietnamese': '49e5d28ce44ae737bcfc8c1de8f1b26cfdf6dbbd',
}

def main():
    CACHE.mkdir(exist_ok=True)
    jobs = [(f'openjlpt-{l}.json', f'https://raw.githubusercontent.com/evanclan/OpenJLPT/{PINS["evanclan/OpenJLPT"]}/data/json/kanji/{l}.json') for l in ('n5','n4','n3','n2','n1')]
    jobs += [(f'hsk-{f}.json', f'https://raw.githubusercontent.com/binhbuithithanh/hanzi-sino-vietnamese/{PINS["binhbuithithanh/hanzi-sino-vietnamese"]}/data/{f}.json') for f in ('characters','radicals')]
    # The official daily endpoint is mutable. build_data.py enforces the recorded hash.
    jobs += [('kanjidic2.xml.gz', 'https://www.edrdg.org/kanjidic/kanjidic2.xml.gz')]
    def download(job):
        name, url = job
        target = CACHE / name
        if not target.exists():
            target.write_bytes(urllib.request.urlopen(url, timeout=60).read())
        return name, hashlib.sha256(target.read_bytes()).hexdigest()
    print(json.dumps(dict(concurrent.futures.ThreadPoolExecutor(8).map(download, jobs)), indent=2))

if __name__ == '__main__':
    main()
