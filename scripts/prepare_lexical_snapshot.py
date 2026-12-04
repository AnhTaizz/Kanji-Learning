"""Select a reproducible lexical development snapshot from the already accepted JMdict pin."""
import csv,gzip,hashlib,io,json,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
from lexical_data import normalize_entry,digest,editorial_words,load_lexical_snapshot
ROOT=Path(__file__).resolve().parents[1]

def extend_snapshot(raw,xml,pin,verify):
    """Append explicit editorial targets without rerunning or replacing prior selection."""
    manifest,old=load_lexical_snapshot(ROOT)
    if manifest['upstreamArchiveSha256']!=pin['archiveSha256']:raise ValueError('Extension source pin differs')
    elements=ET.fromstring(xml).findall('entry');by_id={e.findtext('ent_seq'):e for e in elements}
    selection=json.loads((ROOT/'data/vocabulary-selection.json').read_text(encoding='utf8'))
    if set(selection['entryReasons'])!=set(manifest['entryIds']):raise ValueError('Existing selection differs')
    for e in old:
        if ET.tostring(e)!=ET.tostring(by_id[e.findtext('ent_seq')]):raise ValueError('Existing entry differs from full pin')
    wanted=set(manifest['entryIds']);spellings={r['spelling'] for r in editorial_words(ROOT)}
    candidates=[normalize_entry(e,pin['archiveSha256']) for e in elements if any(k.text in spellings for k in e.findall('k_ele/keb'))]
    for row in editorial_words(ROOT):
        matches=[e for e in candidates if any(c['spelling']==row['spelling'] and c['reading']==row['reading'] and any(s['index']==int(row['sense']) and s['id'] in c['senseIds'] for s in e['senses']) for c in e['combinations'])]
        if len(matches)!=1:raise ValueError('Ambiguous/missing extension target: '+str(row))
        entry_id=matches[0]['entryId']
        if entry_id not in wanted:selection['entryReasons'][entry_id]=['explicit-vietnamese-editorial-phase10.1'];wanted.add(entry_id)
    subset=ET.Element('JMdict')
    for entry_id in sorted(wanted,key=int):
        if by_id[entry_id].findall('.//example'):raise ValueError('Separate example rights not accepted')
        subset.append(by_id[entry_id])
    content=ET.tostring(subset,encoding='utf-8',xml_declaration=True);ET.fromstring(content);buffer=io.BytesIO()
    with zipfile.ZipFile(buffer,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        info=zipfile.ZipInfo('jmdict-selected.xml',(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16;z.writestr(info,content)
    compressed=buffer.getvalue();manifest.update(archiveSha256=digest(compressed),subsetSha256=digest(content),subsetBytes=len(content),archiveBytes=len(compressed),entryIds=sorted(wanted,key=int))
    selection['entryReasons']={i:selection['entryReasons'][i] for i in manifest['entryIds']}
    for name,value in [('data/upstream/lexical.zip',compressed),('data/upstream/lexical-manifest.json',(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode()),('data/vocabulary-selection.json',(json.dumps(selection,ensure_ascii=False,indent=2)+'\n').encode())]:
        if verify:
            existing=(ROOT/name).read_bytes()
            if (existing!=value if name.endswith('.zip') else existing.replace(b'\r\n',b'\n')!=value.replace(b'\r\n',b'\n')):raise ValueError('Extension reproduction differs: '+name)
        else:(ROOT/name).write_bytes(value)
    print(json.dumps({'entries':len(wanted),'subsetSha256':manifest['subsetSha256'],'mode':'append-explicit-targets-preserve-existing-selection'}))

def main():
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--archive',type=Path,required=True);p.add_argument('--verify',action='store_true');p.add_argument('--extend',action='store_true');args=p.parse_args()
    pin=json.loads((ROOT/'data/upstream/bridge-jmdict-manifest.json').read_text(encoding='utf8'));raw=args.archive.read_bytes()
    if digest(raw)!=pin['archiveSha256']:raise ValueError('JMdict candidate differs from accepted Phase 5 pin; explicit source review required')
    xml=gzip.decompress(raw)
    if digest(xml)!=pin['xmlSha256']:raise ValueError('JMdict XML hash mismatch')
    if args.extend:return extend_snapshot(raw,xml,pin,args.verify)
    elements=ET.fromstring(xml).findall('entry');by_id={e.findtext('ent_seq'):e for e in elements};wanted={};review=[]
    editorial=editorial_words(ROOT)
    normalized={};editorial_spellings={r['spelling'] for r in editorial};errors=[]
    for e in elements:
        # Normalize only entries relevant to explicit spelling requests initially.
        if any(k.text in editorial_spellings for k in e.findall('k_ele/keb')):normalized[e.findtext('ent_seq')]=normalize_entry(e,pin['archiveSha256'])
    for row in editorial:
        matches=[e for e in normalized.values() if any(c['spelling']==row['spelling'] and c['reading']==row['reading'] and any(s['index']==int(row['sense']) and s['id'] in c['senseIds'] for s in e['senses']) for c in e['combinations'])]
        if len(matches)!=1:
            errors.append({'row':row,'candidates':[e['entryId'] for e in matches]});continue
        e=matches[0];wanted.setdefault(e['entryId'],set()).add('explicit-vietnamese-editorial');s=next(s for s in e['senses'] if s['index']==int(row['sense']));review.append({**row,'entryId':e['entryId'],'sourceGlosses':[g['text'] for g in s['sourceGlosses']]})
    (ROOT/'.work/lexical-editorial-review.json').write_text(json.dumps(review,ensure_ascii=False,indent=2),encoding='utf8')
    if errors:
        (ROOT/'.work/lexical-errors.json').write_text(json.dumps(errors,ensure_ascii=False,indent=2),encoding='utf8');raise ValueError(str(len(errors))+' editorial forms need explicit source review; see .work/lexical-errors.json')
    for bridge in json.loads((ROOT/'data/bridge-curated.json').read_text(encoding='utf8'))['records']:wanted.setdefault(bridge['entryId'],set()).add('exact-existing-bridge')
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));canonical={r['character'] for r in bundle['records']};legacy={w['text'] for r in bundle['records'] for w in r['vocabulary']};candidates={ch:[] for ch in canonical}
    for e in elements:
        spellings=[k.findtext('keb') for k in e.findall('k_ele')];chars=set(''.join(spellings))&canonical
        if not chars:continue
        priority=[x.text for x in e.findall('k_ele/ke_pri')+e.findall('r_ele/re_pri')]
        if not priority:continue
        common=sum(t in ['ichi1','news1','spec1','gai1'] for t in priority);nf=[int(t[2:]) for t in priority if t.startswith('nf') and t[2:].isdigit()]
        score=(not any(s in legacy for s in spellings),-common,min(nf,default=99),min(map(len,spellings)),int(e.findtext('ent_seq')))
        for ch in chars:candidates[ch].append((score,e.findtext('ent_seq')))
    quotas={'N5':5,'N4':4,'N3':3,'N2':2,'N1':1}
    for row in sorted(bundle['records'],key=lambda r:(['N5','N4','N3','N2','N1'].index(r['jlptLevel']),r['frequency'] or 99999,r['id'])):
        for _,entry_id in sorted(candidates[row['character']])[:quotas[row['jlptLevel']]]:wanted.setdefault(entry_id,set()).add('source-priority-and-canonical-character')
    subset=ET.Element('JMdict')
    for entry_id in sorted(wanted,key=int):
        e=by_id[entry_id]
        if e.findall('.//example'):raise ValueError('Sentence examples have separate rights; review before adding')
        subset.append(e)
    content=ET.tostring(subset,encoding='utf-8',xml_declaration=True);buffer=io.BytesIO()
    with zipfile.ZipFile(buffer,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        info=zipfile.ZipInfo('jmdict-selected.xml',(1980,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16;z.writestr(info,content)
    compressed=buffer.getvalue();manifest={'sourceId':'jmdict-lexical','upstreamArchiveSha256':pin['archiveSha256'],'upstreamXmlSha256':pin['xmlSha256'],'upstreamArchiveBytes':len(raw),'archiveSha256':digest(compressed),'subsetSha256':digest(content),'subsetBytes':len(content),'archiveBytes':len(compressed),'entryIds':sorted(wanted,key=int),'transformation':'Complete selected lexical entries; XML entities expanded; no example sentence elements accepted; English gloss archive only','license':'CC-BY-SA-4.0 Japanese/English components','sourceResearchDate':'2026-12-01'}
    selection={'version':1,'strategy':{'quotasMaximum':quotas,'criteria':['explicit Vietnamese editorial forms/senses','18 exact Bridge references','priority-bearing entries, OpenJLPT overlap, priority tags, length, stable entry ID'],'noteVi':'Priority không phải cấp JLPT. Quota là trần chọn ứng viên, không đảm bảo mọi chữ có đủ từ.'},'entryReasons':{i:sorted(wanted[i]) for i in sorted(wanted,key=int)}}
    for path,value in [('data/upstream/lexical.zip',compressed),('data/upstream/lexical-manifest.json',(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n').encode()),('data/vocabulary-selection.json',(json.dumps(selection,ensure_ascii=False,indent=2)+'\n').encode())]:
        if args.verify:
            existing=(ROOT/path).read_bytes()
            equal=existing==value if path.endswith('.zip') else existing.replace(b'\r\n',b'\n')==value.replace(b'\r\n',b'\n')
            if not equal:raise ValueError('Snapshot reproduction differs: '+path)
        else:(ROOT/path).write_bytes(value)
    (ROOT/'.work/lexical-editorial-review.json').write_text(json.dumps(review,ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps({'entries':len(wanted),'editorialRows':len(review),'snapshotBytes':len(compressed),'subsetSha256':manifest['subsetSha256']}))

if __name__=='__main__':main()
