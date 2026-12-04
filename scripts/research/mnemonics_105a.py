# -*- coding: utf-8 -*-
"""Deterministic read-only mnemonic indicators. No network, LLM or learner storage."""
import argparse, collections, hashlib, itertools, json, re, unicodedata
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
BASELINE='6bc116558ddc0cf4236d5c47047a9315e0ec988d'
MECHANICAL=('đứng cạnh','bên trái','bên phải','tưởng tượng','các nét','nhìn như','gợi nhớ')
STOP={'và','hay','hoặc','của','là','sự','việc','cái','các','một','những','để','có','ở','thì','với','từ','cho','được','bị','như','này','đó','trong','trên','dưới','ra','vào','đi','lại','cùng','nên','đến'}

def sha(raw):return hashlib.sha256(raw).hexdigest()
def nfc(s):return unicodedata.normalize('NFC',s)
def han(c):
    n=ord(c);return 0x3400<=n<=0x4dbf or 0x4e00<=n<=0x9fff or 0xf900<=n<=0xfaff or 0x20000<=n<=0x323af or 0x2e80<=n<=0x2fdf
def glyphs(text):return [c for c in text if han(c)]
def tokens(text):return re.findall(r'[^\W\d_]+',nfc(text).casefold(),re.UNICODE)
def normalized(text):return ' '.join(nfc(text).split())
def text_key(text):return ' '.join(tokens(text))
def skeleton(text):return text_key(''.join(' 字 ' if han(c) else c for c in text))
def write(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    # Keep large generated arrays to one complete record per line. The full
    # evidence remains JSON, without hundreds of thousands of formatting lines.
    fields=[]
    for key,item in sorted(value.items()):
        if isinstance(item,list) and len(item)>100:
            rendered='[\n'+',\n'.join(json.dumps(row,ensure_ascii=False,sort_keys=True,separators=(',',':')) for row in item)+'\n]'
        else:rendered=json.dumps(item,ensure_ascii=False,indent=2,sort_keys=True)
        fields.append('  '+json.dumps(key)+': '+rendered)
    with path.open('w',encoding='utf8',newline='\n') as f:f.write('{\n'+',\n'.join(fields)+'\n}\n')
def load_inputs(root=ROOT):
    raw=(root/'data/kanji.json').read_bytes();html=(root/'Kanji_N5-N1_Workspace.html').read_bytes()
    match=re.search(r'<script type="application/json" id="mnemonicVariantsDataset">(.*?)</script>',html.decode('utf8'),re.S)
    if not match:raise ValueError('Missing shipped mnemonic dataset')
    return json.loads(raw),json.loads(match.group(1)),{'dataSha256':sha(raw.replace(b'\r\n',b'\n')),'htmlSha256':sha(html),'mnemonicDatasetSha256':sha(match.group(1).encode())}

def context(bundle,node):
    glyph=next((g for g in bundle['graph']['glyphs'] if g['id']==node.get('glyphId')),None)
    rows=[]
    for o in glyph['occurrences'] if glyph else []:
        if o['id']==glyph['rootOccurrenceId']:continue
        originals=sorted({s.get('attributes',{}).get('original') for s in o.get('segments',[]) if s.get('attributes',{}).get('original')})
        rows.append({'occurrenceId':o['id'],'element':o.get('element'),'originalLabels':originals,'partial':bool(o.get('partial') or o.get('incompleteParts') or o.get('selfElementSubset')),'variant':o.get('variant',False),'parentId':o['parentId'],'evidenceLocator':o['evidenceLocator'],'sourceGroupIds':o.get('sourceGroupIds',[])})
    return {'glyphId':glyph['id'] if glyph else None,'filename':glyph['filename'] if glyph else None,'rootOccurrenceId':glyph['rootOccurrenceId'] if glyph else None,'occurrences':rows}

def component_match(ch,ctx):
    exact=[o for o in ctx['occurrences'] if o['element']==ch and not o['partial']]
    if exact:return {'kind':'physical-exact','occurrenceIds':[o['occurrenceId'] for o in exact]}
    originals=[o for o in ctx['occurrences'] if ch in o['originalLabels'] and o['variant'] and not o['partial']]
    if originals:return {'kind':'source-original-variant-label','occurrenceIds':[o['occurrenceId'] for o in originals]}
    partial=[o for o in ctx['occurrences'] if o['element']==ch and o['partial']]
    if partial:return {'kind':'partial-only-not-whole-component','occurrenceIds':[o['occurrenceId'] for o in partial]}
    return {'kind':'unsupported-by-this-glyph','occurrenceIds':[]}

def aliases(bundle,ctx,node):
    by_char={r['character']:r for r in bundle['records']}
    result={}
    for ch in set(glyphs(''.join(o['element'] or '' for o in ctx['occurrences']))+[node['character']]):
        n=by_char.get(ch);originals=[v for o in ctx['occurrences'] if o['element']==ch and o['variant'] and not o['partial'] for v in o['originalLabels']]
        if not n and len(set(originals))==1:n=by_char.get(originals[0])
        if n:
            terms=[]
            for value in [n.get('shortMeaningVi','')]+n.get('meaningVi',[]):
                terms.extend(p.strip().casefold() for p in re.split(r'[,;]',value) if p.strip() and not glyphs(p) and not re.search(r'[():/]',p))
            result[ch]=sorted(set(terms),key=lambda v:(-len(v),v))
    return result

def normalize_candidate(text,alias_map):
    """Formatting only: NFC/whitespace and existing exact label+bare-glyph pairs.

    Never inserts a label, translates, changes word order, drops a phrase or adds
    a target. Compound Japanese strings and already parenthesized glyphs survive.
    """
    value=normalized(text);changes=[]
    if value!=text:changes.append({'rule':'NFC-and-whitespace','before':text,'after':value})
    for ch,terms in sorted(alias_map.items()):
        for term in terms:
            pattern=re.compile(r'(?<!\w)('+re.escape(term)+r')\s+('+re.escape(ch)+r')(?=$|[\s:;,.!?—])',re.I)
            newer=pattern.sub(lambda m:m.group(1)+' ('+m.group(2)+')',value)
            if newer!=value:changes.append({'rule':'existing-concept-glyph-parentheses','character':ch,'label':term});value=newer
    return {'textVi':value,'changed':value!=text,'rules':changes,'proseRewritten':False,'evidenceScope':'Existing Vietnamese wording retained; this formatting operation does not certify its meaning.'}

def anchor_pairs(text):
    rows=[]
    for m in re.finditer(r'\(([^()]+)\)|（([^（）]+)）',text):
        ch=m.group(1) or m.group(2)
        if len(ch)==1 and han(ch):
            prefix=text[:m.start()].rstrip();words=re.findall(r'[A-Za-zÀ-ỹĐđ]+',prefix[-60:]);rows.append({'character':ch,'precedingVietnameseContext':' '.join(words[-4:])})
    return rows

def audit(bundle,mnemonics,fingerprints):
    entries=[];contexts={};id_lookup={};forms_by_char=collections.defaultdict(list)
    for e in bundle['lexicon']['entries']:
        for f in e['combinations']:
            for ch in set(glyphs(f['spelling'])):forms_by_char[ch].append((f['spelling'],f['id']))
    for node in bundle['records']:
        ctx=context(bundle,node);contexts[node['id']]=ctx;amap=aliases(bundle,ctx,node)
        for variant in mnemonics['records'][node['id']]['variants']:
            text=variant['textVi'];ref_chars=sorted(set(glyphs(text))-{node['character']});refs=[]
            lexical=[{'spelling':word,'formId':fid} for word,fid in forms_by_char[node['character']] if word in text]
            lexical_chars=set(''.join(f['spelling'] for f in lexical))
            for ch in ref_chars:
                match=component_match(ch,ctx)
                if match['kind']=='unsupported-by-this-glyph' and ch in lexical_chars:match={'kind':'lexical-context-not-component','occurrenceIds':[]}
                refs.append({'character':ch,**match})
            target_terms=set(tokens(' '.join(node['meaningVi']+[node['shortMeaningVi']]))) - STOP
            prose_terms=set(tokens(text));overlap=sorted(target_terms&prose_terms)
            mechanical={p:text.casefold().count(p) for p in MECHANICAL if p in text.casefold()}
            anchors=anchor_pairs(text);candidate=normalize_candidate(text,amap)
            unresolved=[r['character'] for r in refs if r['kind'] in ['unsupported-by-this-glyph','partial-only-not-whole-component']]
            flags=[]
            if unresolved:flags.append('component-reference-review')
            if mechanical:flags.append('mechanical-phrase')
            if len(text)>180:flags.append('long-text')
            if not overlap:flags.append('no-literal-target-concept-overlap')
            if not anchors:flags.append('no-concept-parenthetical-anchor')
            priority=5*bool(unresolved)+2*bool(mechanical)+2*(len(text)>180)+int(not overlap)
            row={'id':variant['id'],'nodeId':node['id'],'character':node['character'],'jlpt':node['jlptLevel'],'kind':variant['kind'],'textVi':text,'codepoints':len(text),'words':len(text.split()),'targetPresent':node['character'] in text,'references':refs,'lexicalEvidence':lexical,'parentheticalAnchors':anchors,'mechanicalPhrases':mechanical,'targetConceptLiteralOverlap':overlap,'potentialSemanticMismatchIndicator':not bool(overlap),'semanticMismatchStatus':'NOT DETERMINED; synonyms/metaphors and context require editorial review','unresolvedReferenceCharacters':unresolved,'normalizedCandidate':candidate,'flags':flags,'reviewPriority':priority,'automaticRetentionIndicator':len(text)<=150 and not unresolved and not mechanical and bool(overlap),'reviewStatus':'automated-indicators-only-not-linguistic-approval'}
            entries.append(row);id_lookup[row['id']]=row
    exact=collections.defaultdict(list);frames=collections.defaultdict(list)
    for e in entries:exact[text_key(e['textVi'])].append(e['id']);frames[skeleton(e['textVi'])].append(e['id'])
    duplicates=[{'normalizedTextKey':key,'variantIds':v} for key,v in sorted(exact.items()) if len(v)>1]
    templates=[{'skeleton':key,'variantIds':v,'status':'template-similarity-not-identical-meaning'} for key,v in sorted(frames.items()) if len(v)>1]
    # Reproducible blocking: within-Kanji pairs plus shared word trigrams used by
    # 2..30 records. Candidate ceiling prevents quadratic boilerplate buckets.
    postings=collections.defaultdict(list);sets={}
    for e in entries:
        words=tokens(e['textVi']);shingles=set(tuple(words[i:i+3]) for i in range(max(0,len(words)-2)));sets[e['id']]=shingles
        for s in shingles:postings[s].append(e['id'])
    pairs=set()
    for v in mnemonics['records'].values():pairs.update(tuple(sorted((a['id'],b['id']))) for a,b in itertools.combinations(v['variants'],2))
    for ids in postings.values():
        if 2<=len(ids)<=30:pairs.update(itertools.combinations(sorted(ids),2))
    near=[]
    for a,b in sorted(pairs):
        left,right=sets[a],sets[b];sim=len(left&right)/len(left|right) if left|right else 0
        if sim>=.60 and text_key(id_lookup[a]['textVi'])!=text_key(id_lookup[b]['textVi']):near.append({'a':a,'b':b,'wordTrigramJaccard':round(sim,4)})
    lengths=sorted(e['codepoints'] for e in entries)
    q=lambda p:lengths[round((len(lengths)-1)*p)]
    summary={'kanji':len(bundle['records']),'variants':len(entries),'byKind':dict(collections.Counter(e['kind'] for e in entries)),'byLevel':dict(collections.Counter(e['jlpt'] for e in entries)),'lengthCodepoints':{'min':lengths[0],'p25':q(.25),'median':q(.5),'p75':q(.75),'p90':q(.9),'p95':q(.95),'max':lengths[-1]},'lengthBins':{key:sum(lo<=n<=hi for n in lengths) for key,lo,hi in [('0-60',0,60),('61-100',61,100),('101-150',101,150),('151-180',151,180),('181+',181,10**8)]},'targetPresent':sum(e['targetPresent'] for e in entries),'withAnyComponentReference':sum(any(r['kind'] in ['physical-exact','source-original-variant-label'] for r in e['references']) for e in entries),'withParentheticalAnchor':sum(bool(e['parentheticalAnchors']) for e in entries),'withMechanicalPhrase':sum(bool(e['mechanicalPhrases']) for e in entries),'mechanicalPhraseOccurrences':{p:sum(e['mechanicalPhrases'].get(p,0) for e in entries) for p in MECHANICAL},'withUnresolvedReferences':sum(bool(e['unresolvedReferenceCharacters']) for e in entries),'noLiteralTargetConceptOverlap':sum(e['potentialSemanticMismatchIndicator'] for e in entries),'formatNormalizable':sum(e['normalizedCandidate']['changed'] for e in entries),'automaticRetentionIndicators':sum(e['automaticRetentionIndicator'] for e in entries),'exactDuplicateGroups':len(duplicates),'templateDuplicateGroups':len(templates),'nearDuplicatePairs':len(near),'nearDuplicateCandidatePairsExamined':len(pairs)}
    method={'version':1,'baseline':BASELINE,'indicatorOnly':True,'independentLinguisticReview':False,'lengthUnit':'Unicode code points; words split on whitespace, not Vietnamese morphological tokens','references':'Exact source occurrence element; source-original variant label only when explicit variant+original group evidence exists. Partial shapes cannot establish whole components. Lexical examples are separate. Unsupported means not supported by this selected glyph, not necessarily false.','semanticHeuristic':'Literal Vietnamese target-label token overlap; no synonyms or semantic model. A miss is a low-confidence review indicator, never an incorrectness verdict.','duplicates':'NFC+casefold word keys; skeletons replace Han glyphs. Near duplicates: word-trigram Jaccard >=0.60, blocked as described in code. Non-exhaustive across-Kanji candidate blocking; no claim all other variants differ.','normalization':'Only formatting of existing wording; never automatic acceptance. No content is rewritten or installed.','priority':'5 unresolved reference +2 mechanical +2 length>180 +1 absent literal meaning overlap; sort score desc, N5..N1, stable id','inputs':fingerprints}
    level_order={v:i for i,v in enumerate(['N5','N4','N3','N2','N1'])}
    queue=sorted([{'id':e['id'],'character':e['character'],'jlpt':e['jlpt'],'priority':e['reviewPriority'],'flags':e['flags']} for e in entries],key=lambda e:(-e['priority'],level_order[e['jlpt']],e['id']))
    return {'method':method,'summary':summary,'variants':entries,'exactDuplicateGroups':duplicates,'templateGroups':templates,'nearDuplicates':near},{'method':method,'queue':queue}

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--out',type=Path,default=ROOT/'docs/research/phase10.5a/results');args=parser.parse_args();target=args.out.resolve()
    allowed=[ROOT/'docs/research/phase10.5a',ROOT/'.work']
    if not any(p.resolve() in target.parents for p in allowed):raise ValueError('Output must be a research subdirectory or .work; production paths forbidden')
    bundle,mnemonics,fingerprints=load_inputs();assert len(bundle['records'])==2383;assert sum(len(r['variants']) for r in mnemonics['records'].values())==7149
    report,queue=audit(bundle,mnemonics,fingerprints);write(target/'mnemonic-audit.json',report);write(target/'review-queue.json',queue);write(target/'audit-summary.json',{'method':report['method'],'summary':report['summary']});print(json.dumps(report['summary'],ensure_ascii=False))
if __name__=='__main__':main()
