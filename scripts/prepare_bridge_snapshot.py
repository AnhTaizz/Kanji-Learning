"""Recreate the reviewed small JMdict subset from an already downloaded full pinned archive."""
import argparse,gzip,hashlib,json,xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--archive',type=Path,required=True);args=parser.parse_args()
 manifest=json.loads((ROOT/'data/upstream/bridge-jmdict-manifest.json').read_text(encoding='utf8'));raw=args.archive.read_bytes()
 if hashlib.sha256(raw).hexdigest()!=manifest['archiveSha256']:raise ValueError('Archive differs from reviewed pin; review candidate/version/license before promotion')
 xml=gzip.decompress(raw)
 if hashlib.sha256(xml).hexdigest()!=manifest['xmlSha256']:raise ValueError('Uncompressed source hash mismatch')
 source=ET.fromstring(xml);subset=ET.Element('JMdict');wanted=set(manifest['selection'])
 for e in source.findall('entry'):
  if any(k.text in wanted for k in e.findall('k_ele/keb')):subset.append(e)
 content=ET.tostring(subset,encoding='utf-8',xml_declaration=True)
 if hashlib.sha256(content).hexdigest()!=manifest['subsetSha256']:raise ValueError('Selected subset differs from reviewed output')
 (ROOT/'data/upstream/bridge-jmdict.xml').write_bytes(content)
 print('Recreated verified selected JMdict entries; no network, curated edits, or dictionary version change.')
if __name__=='__main__':main()
