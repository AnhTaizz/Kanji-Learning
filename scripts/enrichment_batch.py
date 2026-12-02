"""Prepare source-grounded authoring input; accept explicit reviewed TSV, never generate prose."""
import argparse,csv,hashlib,json,sys
from pathlib import Path
from enrichment_data import source_input,digest
ROOT=Path(__file__).resolve().parents[1]

def main():
    p=argparse.ArgumentParser();p.add_argument('kind',choices=['vocabulary','mnemonics','labels','topics']);p.add_argument('--size',type=int,default=75);p.add_argument('--accept',type=Path);p.add_argument('--reviewed',action='store_true');p.add_argument('--input',type=Path);args=p.parse_args()
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));manifest_path=ROOT/'data/enrichment-manifest.json';manifest=json.loads(manifest_path.read_text(encoding='utf8'));done=set()
    # A new reading selection can be reviewed before the next full build.
    # Resolve that authored input in memory; never edit generated knowledge here.
    if args.kind=='mnemonics':
        selections=json.loads((ROOT/'data/hanviet-curated.json').read_text(encoding='utf8'))['records']
        for record in bundle['records']:
            if record['character'] in selections:record['hanViet']=selections[record['character']]['primary']
    dictionary=None
    if args.kind=='labels':
        import gzip,xml.etree.ElementTree as ET
        from source_snapshot import load_snapshot
        _,archive=load_snapshot(ROOT);dictionary={e.findtext('literal'):e for e in ET.fromstring(gzip.decompress(archive['kanjidic2.xml.gz'])).findall('character')}
    key='senseId' if args.kind=='vocabulary' else 'nodeId' if args.kind=='labels' else 'character'
    for batch in manifest['batches']:
        if batch['kind']==args.kind:
            with (ROOT/batch['path']).open(encoding='utf8') as f:done.update(r[key] for r in csv.DictReader(f,delimiter='\t'))
    if args.accept:
        if not args.reviewed or not args.input:raise ValueError('Accept needs explicit separate LLM review and prepared input')
        packet=json.loads(args.input.read_text(encoding='utf8'));raw=args.accept.read_bytes().replace(b'\r\n',b'\n');rows=list(csv.DictReader(raw.decode('utf8').splitlines(),delimiter='\t'))
        if set(packet)!={'kind','targets','inputs'} or packet['kind']!=args.kind:raise ValueError('Unexpected source packet kind or fields')
        expected={'vocabulary':{'senseId','meaningVi'},'mnemonics':{'character','componentStory','visualImage','hanvietVocab'},'labels':{'nodeId','meaningVi'},'topics':{'character','topicIds','reasonVi'}}[args.kind]
        if not rows or any(set(r)!=expected for r in rows) or len(set(packet['targets']))!=len(packet['targets']):raise ValueError('Malformed or duplicate authoring targets')
        if [r[key] for r in rows]!=packet['targets']:raise ValueError('Targets/order differ from prepared source packet')
        if any(r[key] in done for r in rows):raise ValueError('Already authored checkpoint')
        inputs=[source_input(bundle,args.kind,r[key],dictionary) for r in rows]
        if inputs!=packet['inputs']:raise ValueError('Source packet drift')
        if any(not v.strip() for r in rows for v in r.values()):raise ValueError('Missing authored prose')
        number=sum(b['kind']==args.kind for b in manifest['batches'])+1;bid=f'10.4-{args.kind}-{number:03d}';dest=ROOT/f'data/enrichment-batches/{bid}.tsv';dest.parent.mkdir(exist_ok=True);dest.write_bytes(raw)
        manifest['batches'].append({'id':bid,'kind':args.kind,'path':dest.relative_to(ROOT).as_posix(),'sha256':digest(raw),'rows':len(rows),'inputSha256':digest(json.dumps(inputs,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()),'reviewStatus':'llm-editorial-review-human-review-pending','reviewPass':'separate-llm-self-review-no-independent-human-review'})
        manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print('CHECKPOINT '+bid+' '+str(len(rows))+' authored records');return
    levels={r['character']:6-int(r['jlptLevel'][1]) for r in bundle['records']};position={r['character']:i for i,r in enumerate(bundle['records'])}
    if args.kind=='vocabulary':
        choices=[]
        for e in bundle['lexicon']['entries']:
            for s in e['senses']:
                if s['meaningVi'] or s['id'] in done:continue
                forms=[c for c in e['combinations'] if s['id'] in c['senseIds']];chars={ch for c in forms for ch in c['spelling'] if ch in levels}
                tags={tag for c in forms for tag in c['priority']['reading'] if tag in c['priority']['spelling']}
                common=bool(tags&{'ichi1','news1','spec1','gai1'})
                frequency=min([99]+[int(t[2:]) for t in tags if t.startswith('nf') and t[2:].isdigit()])
                # Kanji level is a workload priority, not a claim about a word's JLPT level.
                choices.append((min((levels[c] for c in chars),default=9),not common,frequency,min((position[c] for c in chars),default=9999),int(e['entryId']),s['index'],s['id']))
        targets=[r[-1] for r in sorted(choices)[:args.size]]
    elif args.kind=='labels':
        choices=[]
        for n in bundle['radicals']+bundle['componentNodes']:
            if n['id'] in done or n.get('meaningVi') or n.get('shortMeaningVi') or not(n.get('number') or n.get('kind')=='component'):continue
            try:source_input(bundle,'labels',n['id'],dictionary)
            except ValueError:continue
            choices.append((n.get('number',999),n['id']))
        targets=[r[-1] for r in sorted(choices)[:args.size]]
    elif args.kind=='topics':
        targets=[r['character'] for r in bundle['records'] if not r['topics'] and r['character'] not in done][:args.size]
    else:
        previous=json.loads((ROOT/'data/mnemonics-curated.json').read_text(encoding='utf8'))['records'];targets=[r['character'] for r in bundle['records'] if r['id'] not in previous and r['character'] not in done][:args.size]
    inputs=[source_input(bundle,args.kind,t,dictionary) for t in targets];number=sum(b['kind']==args.kind for b in manifest['batches'])+1;out=ROOT/f'.work/phase104/{args.kind}-{number:03d}.json';out.parent.mkdir(exist_ok=True,parents=True);out.write_text(json.dumps({'kind':args.kind,'targets':targets,'inputs':inputs},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('INPUT '+str(out))
    for target,source in zip(targets,inputs):
        if args.kind=='vocabulary':
            s=source['sense'];forms=' / '.join(c['spelling']+'('+c['reading']+')' for c in source['forms']);print(target+'\t'+forms+'\t'+json.dumps({k:s[k] for k in ['pos','usage','fields','dialects','spellingRestrictions','readingRestrictions','notes','sourceGlosses']},ensure_ascii=False))
        elif args.kind=='labels':print(target+'\t'+source['character']+'\t'+';'.join(source['sourceGlossesEn']))
        elif args.kind=='topics':print(target+'\t'+';'.join(source['meaningVi'])+'\t'+';'.join(source['sourceGlossesEn']))
        else:
            print(target+'\t'+str(source['hanViet'])+'\t'+';'.join(source['meaningVi'])+'\tparts:'+','.join(p['element'] or '?' for p in (source['glyph'] or {}).get('occurrences',[]))+'\twords:'+' / '.join(c['spelling']+'('+c['reading']+')' for e in source['vocabulary'] for c in e['forms'])[:700])
if __name__=='__main__':main()
