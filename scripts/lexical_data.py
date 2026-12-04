"""Strict JMdict lexical forms/senses. Whole-word readings never imply character alignment."""
import copy,csv,hashlib,json,unicodedata,zipfile,xml.etree.ElementTree as ET

def digest(raw):return hashlib.sha256(raw).hexdigest()
def texts(element,path):return [e.text or '' for e in element.findall(path)]
def editorial_words(root):
    with (root/'data/vocabulary-curated.tsv').open(encoding='utf8') as f:
        reader=csv.DictReader(f,delimiter='\t')
        if reader.fieldnames!=['spelling','reading','sense','meaningVi']:raise ValueError('Unsupported vocabulary editorial columns')
        rows=list(reader)
    keys=set()
    for row in rows:
        if set(row)!={'spelling','reading','sense','meaningVi'} or not all(isinstance(v,str) and v.strip() for v in row.values()) or not row['sense'].isdigit() or int(row['sense'])<1:raise ValueError('Incomplete vocabulary editorial row')
        key=(row['spelling'],row['reading'],row['sense'])
        if key in keys:raise ValueError('Duplicate vocabulary editorial form/sense')
        keys.add(key)
    return rows
def normalize_entry(element,version):
    entry_id=element.findtext('ent_seq');entry={'id':'lex-jmdict-'+entry_id,'entryId':entry_id,'spellings':[],'readings':[],'senses':[],'combinations':[],'sourceId':'jmdict-lexical','sourceVersion':version,'locator':'JMdict#'+entry_id,'reviewStatus':'source-concordant-editorial-review-pending'}
    for k in element.findall('k_ele'):entry['spellings'].append({'text':k.findtext('keb'),'labels':texts(k,'ke_inf'),'priority':texts(k,'ke_pri')})
    for r in element.findall('r_ele'):entry['readings'].append({'text':r.findtext('reb'),'restrictions':texts(r,'re_restr'),'noKanji':r.find('re_nokanji') is not None,'labels':texts(r,'re_inf'),'priority':texts(r,'re_pri')})
    inherited=[];from_sense=None
    for index,s in enumerate(element.findall('sense'),1):
        own=texts(s,'pos')
        if own:inherited=own;from_sense=index
        glosses=[{'text':g.text or '',**g.attrib} for g in s.findall('gloss')]
        if any(g.get('{http://www.w3.org/XML/1998/namespace}lang','eng')!='eng' for g in glosses):raise ValueError('Non-English gloss rights not accepted')
        entry['senses'].append({'id':f'jmdict-{entry_id}:sense:{index}@{version[:12]}','index':index,'spellingRestrictions':texts(s,'stagk'),'readingRestrictions':texts(s,'stagr'),'pos':inherited[:],'posInheritedFrom':from_sense if not own else None,'usage':texts(s,'misc'),'fields':texts(s,'field'),'dialects':texts(s,'dial'),'notes':texts(s,'s_inf'),'xref':texts(s,'xref'),'antonyms':texts(s,'ant'),'loanSources':[{'text':x.text or '',**x.attrib} for x in s.findall('lsource')],'sourceGlosses':glosses,'meaningVi':[],'reviewStatus':'missing-vietnamese'})
    for reading in entry['readings']:
        forms=[None] if reading['noKanji'] or not entry['spellings'] else entry['spellings']
        for spelling in forms:
            text=spelling['text'] if spelling else reading['text']
            if reading['restrictions'] and text not in reading['restrictions']:continue
            senses=[s['id'] for s in entry['senses'] if (not s['spellingRestrictions'] or text in s['spellingRestrictions']) and (not s['readingRestrictions'] or reading['text'] in s['readingRestrictions'])]
            if not senses:continue
            token=digest((text+'\0'+reading['text']).encode())[:16]
            entry['combinations'].append({'id':entry['id']+':form:'+token,'spelling':text,'reading':reading['text'],'senseIds':senses,'priority':{'spelling':spelling['priority'] if spelling else [],'reading':reading['priority']},'alignmentStatus':'unresolved','assignments':[]})
    return entry

def load_lexical_snapshot(root):
    manifest=json.loads((root/'data/upstream/lexical-manifest.json').read_text(encoding='utf8'));archive=(root/'data/upstream/lexical.zip').read_bytes()
    if digest(archive)!=manifest['archiveSha256']:raise ValueError('Lexical snapshot archive checksum mismatch')
    with zipfile.ZipFile(root/'data/upstream/lexical.zip') as z:
        if z.namelist()!=['jmdict-selected.xml']:raise ValueError('Unexpected lexical snapshot files')
        raw=z.read('jmdict-selected.xml')
    if digest(raw)!=manifest['subsetSha256']:raise ValueError('Lexical XML checksum mismatch')
    elements=ET.fromstring(raw).findall('entry')
    if [e.findtext('ent_seq') for e in elements]!=manifest['entryIds']:raise ValueError('Lexical manifest entry selection mismatch')
    return manifest,elements

def hira(text):return ''.join(chr(ord(c)-0x60) if '\u30a1'<=c<='\u30f6' else c for c in text)

def exact_anchor(combo,by_char):
    # Only one kanji with literal kana anchors, and exactly one listed dictionary reading.
    # No recursive compound segmentation, rendaku guessing or kana generation.
    spelling=combo['spelling'];indices=[i for i,ch in enumerate(spelling) if ch in by_char]
    if len(indices)!=1 or any(ch not in by_char and not ('ぁ'<=ch<='ゖ' or ch=='ー') for ch in spelling):return []
    i=indices[0];prefix,suffix=spelling[:i],spelling[i+1:];kana=combo['reading']
    if not kana.startswith(prefix) or not kana.endswith(suffix) or len(kana)<=len(prefix)+len(suffix):return []
    surface=kana[len(prefix):len(kana)-len(suffix) if suffix else None];row=by_char[spelling[i]]
    choices=[reading for reading in row['onyomi']+row['kunyomi'] if hira(reading.split('.')[0].strip('-'))==surface and ('.' not in reading or suffix==reading.split('.',1)[1])]
    if len(choices)!=1:return []
    return [{'kanjiId':row['id'],'characterIndex':i,'dictionaryReading':choices[0],'surfaceReading':surface,'kind':'exact-dictionary-reading','method':'unique-single-kanji-literal-kana-anchor','reviewStatus':'source-concordant-candidate-not-independent-review'}]

def import_lexicon(root,bundle):
    manifest,elements=load_lexical_snapshot(root);version=manifest['upstreamArchiveSha256'];entries=[normalize_entry(e,version) for e in elements];by_entry={e['entryId']:e for e in entries};by_char={r['character']:r for r in bundle['records']}
    if version!=bundle['sources']['jmdict-bridge']['archiveSha256']:raise ValueError('Bridge and lexical source versions differ; exact sense linkage requires an explicit migration')
    bundle['sources']['jmdict-lexical']={**manifest,'version':version,'url':'https://www.edrdg.org/pub/Nihongo/JMdict_e.gz','license':'CC-BY-SA-4.0 Japanese/English components','licenseUrl':'https://www.edrdg.org/edrdg/licence.html','attribution':'James William BREEN and the Electronic Dictionary Research and Development Group; selected and normalized by Kanji-Learning'}
    selected=json.loads((root/'data/vocabulary-selection.json').read_text(encoding='utf8'))
    if set(selected)!={'version','strategy','entryReasons'} or selected['version']!=1 or set(selected['entryReasons'])!=set(by_entry):raise ValueError('Unsupported lexical selection or mismatched source entries')
    for e in entries:e['selectionReasons']=selected['entryReasons'][e['entryId']]
    for row in editorial_words(root):
        options=[e for e in entries if any(c['spelling']==row['spelling'] and c['reading']==row['reading'] and any(s['index']==int(row['sense']) and s['id'] in c['senseIds'] for s in e['senses']) for c in e['combinations'])]
        if len(options)!=1:raise ValueError('Ambiguous/invalid editorial spelling-reading-sense: '+str(row))
        sense=next(s for s in options[0]['senses'] if s['index']==int(row['sense']))
        if row['meaningVi'] not in sense['meaningVi']:sense['meaningVi'].append(row['meaningVi'])
        sense['reviewStatus']='editorial-self-review-independent-pending';sense['editorialSource']='data/vocabulary-curated.tsv#'+row['spelling']+'/'+row['reading']+'/'+row['sense']
    manual=json.loads((root/'data/reading-curated.json').read_text(encoding='utf8'))
    if set(manual)!={'version','records'} or manual['version']!=1:raise ValueError('Unsupported reading curation')
    manual_keys=set();used=set()
    for m in manual['records']:
        if set(m)!={'spelling','reading','assignments','noteVi'}:raise ValueError('Unsupported reading curation field')
        key=(m['spelling'],m['reading'])
        if key in manual_keys:raise ValueError('Duplicate reading override')
        manual_keys.add(key)
    for e in entries:
        for c in e['combinations']:
            c['kanjiOccurrences']=[{'kanjiId':by_char[ch]['id'],'characterIndex':i} for i,ch in enumerate(c['spelling']) if ch in by_char]
            c['assignments']=exact_anchor(c,by_char)
            if c['assignments']:c['alignmentStatus']='source-concordant-candidate'
            override=next((m for m in manual['records'] if m['spelling']==c['spelling'] and m['reading']==c['reading']),None)
            if override:
                used.add((c['spelling'],c['reading']))
                c['assignments']=copy.deepcopy(override['assignments']);c['alignmentStatus']='editorial-self-review' if c['assignments'] else 'unresolved';c['alignmentNoteVi']=override['noteVi']
            for a in c['assignments']:
                r=next((r for r in bundle['records'] if r['id']==a['kanjiId']),None)
                if not r or a['dictionaryReading'] not in r['onyomi']+r['kunyomi'] or c['spelling'][a['characterIndex']]!=r['character']:raise ValueError('Unlisted/misplaced reading assignment')
                if set(a)!={'kanjiId','characterIndex','dictionaryReading','surfaceReading','kind','method','reviewStatus'} or not a['surfaceReading'] or not a['method'] or not a['reviewStatus']:raise ValueError('Unsupported/incomplete reading assignment')
            assigned={a['characterIndex']:a['surfaceReading'] for a in c['assignments']}
            if len(assigned)!=len(c['assignments']):raise ValueError('Duplicate character reading assignment')
            if all(i in assigned or 'ぁ'<=ch<='ゖ' or ch=='ー' for i,ch in enumerate(c['spelling'])) and assigned:
                if ''.join(assigned.get(i,ch) for i,ch in enumerate(c['spelling']))!=hira(c['reading']):raise ValueError('Assigned surface readings do not reconstruct the exact whole-word kana')
    if used!=manual_keys:raise ValueError('Reading override not found in exact source forms: '+str(manual_keys-used))
    for bridge in bundle['learning']['bridge']:
        e=by_entry[bridge['entryId']];combo=next((c for c in e['combinations'] if c['spelling']==bridge['text'] and c['reading']==bridge['reading']),None)
        ids=[next(s['id'] for s in e['senses'] if s['index']==i) for i in bridge['senseIndices']]
        if not combo or not set(ids)<=set(combo['senseIds']):raise ValueError('Bridge exact lexical linkage failed')
        bridge['lexicalRef']={'entryId':e['id'],'combinationId':combo['id'],'senseIds':ids}
    bundle['lexicon']={'schemaVersion':1,'sourceVersion':version,'entries':entries,'sentences':[],'selection':selected['strategy'],'alignmentPolicy':'No inferred per-character readings for unaligned compounds. Whole-word kana remain source readings.'}
    import_sentences(root,bundle)
    from enrichment_data import apply_vocabulary
    apply_vocabulary(root,bundle)
    validate_lexicon(bundle)

def import_sentences(root,bundle):
    source=json.loads((root/'data/sentences-curated.json').read_text(encoding='utf8'))
    if set(source)!={'version','records'} or source['version']!=1:raise ValueError('Unsupported sentence curation')
    bundle['sources']['phase7-examples']={'url':'data/sentences-curated.json','version':'phase7-v1','license':'CC-BY-SA-4.0','attribution':'Kanji-Learning AI-assisted editorial Japanese examples and Vietnamese translations; self-reviewed, not native-speaker or independent review'}
    entries=bundle['lexicon']['entries'];by_char={r['character']:r for r in bundle['records']}
    for item in source['records']:
        if set(item)!={'id','text','meaningVi','words','teachingNoteVi'}:raise ValueError('Unsupported sentence editorial fields')
        s=copy.deepcopy(item);s['kanjiIds']=list(dict.fromkeys(by_char[ch]['id'] for ch in s['text'] if ch in by_char));s['targets']=[]
        for target in s.pop('words'):
            if set(target)!={'spelling','reading','sense'} or type(target['sense']) is not int or target['sense']<1:raise ValueError('Unsupported sentence target fields')
            candidates=[(e,c) for e in entries for c in e['combinations'] if c['spelling']==target['spelling'] and c['reading']==target['reading'] and any(x['index']==target['sense'] and x['id'] in c['senseIds'] for x in e['senses'])]
            if len(candidates)!=1:raise ValueError('Sentence lexical target ambiguous/missing: '+str(target))
            e,c=candidates[0];start=s['text'].find(target['spelling'])
            if start<0:raise ValueError('Sentence span not in text')
            s['targets'].append({'entryId':e['id'],'combinationId':c['id'],'senseId':next(x['id'] for x in e['senses'] if x['index']==target['sense']),'start':start,'end':start+len(target['spelling']),'surface':target['spelling'],'reading':target['reading'],'spanUnit':'unicode-codepoint'})
        s.update(sourceId='phase7-examples',author='Kanji-Learning AI-assisted editorial',license='CC-BY-SA-4.0',reviewStatus='editorial-self-review-independent-pending',kana=None,translationLink=None)
        bundle['lexicon']['sentences'].append(s)

def validate_lexicon(bundle):
    lex=bundle['lexicon'];entries=lex['entries'];ids=[e['id'] for e in entries];combos=[c for e in entries for c in e['combinations']]
    if len(ids)!=len(set(ids)) or len({c['id'] for c in combos})!=len(combos):raise ValueError('Duplicate lexical identity')
    by_combo={c['id']:c for c in combos}
    for e in entries:
        seen=set()
        for c in e['combinations']:
            pair=(c['spelling'],c['reading'])
            if pair in seen:raise ValueError('Duplicate form inside lexical entry')
            seen.add(pair)
            r=next((r for r in e['readings'] if r['text']==c['reading']),None)
            if r and not r['noKanji'] and e['spellings'] and c['spelling'] not in [k['text'] for k in e['spellings']]:raise ValueError('Spelling absent from source entry')
            if not r or r['restrictions'] and c['spelling'] not in r['restrictions'] or r['noKanji'] and c['spelling']!=r['text']:raise ValueError('Illegal source reading/spelling')
            permitted=[s['id'] for s in e['senses'] if (not s['spellingRestrictions'] or c['spelling'] in s['spellingRestrictions']) and (not s['readingRestrictions'] or c['reading'] in s['readingRestrictions'])]
            if c['senseIds']!=permitted:raise ValueError('Illegal source sense restriction')
            if c['alignmentStatus']=='unresolved' and c['assignments']:raise ValueError('Unresolved assignment contradiction')
    sentence_ids=set()
    for s in lex['sentences']:
        if s['id'] in sentence_ids or not s['meaningVi'] or s['sourceId'] not in bundle['sources']:raise ValueError('Invalid sentence identity/provenance')
        sentence_ids.add(s['id']);occupied=set()
        for t in s['targets']:
            c=by_combo[t['combinationId']];positions=set(range(t['start'],t['end']))
            if positions & occupied or s['text'][t['start']:t['end']]!=t['surface'] or t['surface']!=c['spelling'] or t['reading']!=c['reading'] or t['senseId'] not in c['senseIds']:raise ValueError('Sentence span/sense mismatch')
            occupied|=positions
