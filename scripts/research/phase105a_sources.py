# -*- coding: utf-8 -*-
"""Offline analysis of explicitly acquired, checksum-pinned research sources."""
import argparse, collections, csv, io, json, re
from html.parser import HTMLParser
from pathlib import Path
from mnemonics_105a import ROOT,sha,load_inputs,context,component_match,glyphs,write

def hira(text):return ''.join(chr(ord(c)-0x60) if 0x30a1<=ord(c)<=0x30f6 else c for c in text)
class Tables(HTMLParser):
    def __init__(self):super().__init__();self.rows=[];self.row=None;self.cell=None;self.anchor=None;self.group=None;self.row_group=None
    def finish_row(self):
        if self.row is None:return
        if len(self.row)>=6 and re.fullmatch(r'R?\d+',self.row[0]['text'].strip()):self.rows.append({'locator':self.row_group,'component':self.row[1]['text'].strip(),'reading':self.row[2]['text'].strip(),'type':self.row[4]['text'].strip(),'kanji':[k for c in self.row[5:] for k in c['kanji']]})
        elif self.rows and self.row and not re.fullmatch(r'R?\d+',self.row[0]['text'].strip()):self.rows[-1]['kanji'].extend(k for c in self.row for k in c['kanji'])
        self.row=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a' and re.fullmatch(r'KR?\d+',a.get('name','')):self.group=a['name']
        if tag=='tr':
            # The pinned HTML omits </TR> after K130. HTML table rows close
            # implicitly on the next <TR>; do not lose or merge that family.
            self.finish_row();self.row=[];self.row_group=self.group
        if tag=='td' and self.row is not None:self.cell={'text':'','kanji':[]}
        if tag=='a' and self.cell is not None and 'wwwjdic?' in a.get('href',''):self.anchor=''
    def handle_data(self,t):
        if self.cell is not None:self.cell['text']+=t
        if self.anchor is not None:self.anchor+=t
    def handle_endtag(self,tag):
        if tag=='a' and self.anchor is not None:
            text=self.anchor.strip().rstrip('*')
            if self.cell is not None and len(text)==1:self.cell['kanji'].append(text)
            self.anchor=None
        if tag=='td' and self.cell is not None:
            self.row.append(self.cell);self.cell=None
        if tag=='tr' and self.row is not None:
            self.finish_row()

POLICY={
 'kanji-db-data':{'title':'Kanji Database / uball','language':'Japanese','license':'CC-BY-SA-4.0','redistribution':'permitted-with-attribution-sharealike-and-change-notices','derivatives':'permitted under compatible share-alike terms; retain each upstream attribution','licenseEvidence':['LICENSE','ATTRIBUTION.md','README.md'],'semanticEvidence':'No independently sourced semantic roles in the sampled TSV; phonetic families are cross-reference-derived, not historical proof.','phoneticEvidence':'component/reading/kanji rows; corroborate exact Japanese On reading and selected glyph occurrence','viMnemonic':'none','decision':'Candidate relationship facts and hints after per-row checks; do not import the Anki kit or variant mappings implicitly.'},
 'hanzi-sino-vietnamese':{'title':'Kai Hanzi HSK × Sino-Vietnamese','language':'Chinese, Vietnamese explanations','license':'CC-BY-4.0','redistribution':'permitted-with-attribution-and-change-notices','derivatives':'permitted; attribution to Kai Hanzi plus CC BY 4.0 link and modified-text notice','licenseEvidence':['LICENSE','README.md','NOTICE.md'],'semanticEvidence':'Chinese glosses and pedagogical radical splits, explicitly not one academic decomposition standard. Not Japanese meanings.','phoneticEvidence':'Pinyin is not Japanese On/Kun; no Japanese semantic/phonetic role table.','viMnemonic':'mnemonic field; actual rows measured below','decision':'Reuse only reviewed exact-literal candidates with Japanese meaning and physical-component checks. Simplified/traditional matches are separate hints, never auto-conversion.'},
 'wanikani-userscripts':{'title':'Keisei semantic-phonetic composition','language':'Japanese relationships / English metadata','license':'GPL-3.0 repository notice; embedded third-party fields require separate scope review','redistribution':'conditional-data-scope-review-not-cleared-for-production-bundle','derivatives':'GPL notice/source obligations apply to covered material; do not assume repo license clears WaniKani radical names or every imported datum','licenseEvidence':['LICENSE','README.md','wanikani-phonetic-compounds/db/phonetic.json'],'semanticEvidence':'semantic, phonetic, decomposition, type fields are source claims; unknown/unprocessed/obscure/comment records must remain qualified.','phoneticEvidence':'phonetic component and readings; comments include explicitly unsourced readings','viMnemonic':'none','decision':'Research coverage only. No userscript, English mnemonic names, code or dataset is copied into the learner.'},
 'makemeahanzi':{'title':'Make Me a Hanzi','language':'Chinese','license':'dictionary.txt LGPL-3.0-or-later; graphics APL (not acquired)','redistribution':'conditional-LGPL-source-notices-for-dictionary; separate-Arphic-terms-for-graphics','derivatives':'dictionary adaptations retain applicable LGPL terms and notices; do not mix with graphics license or project CC BY-SA assumptions','licenseEvidence':['COPYING','LGPL','APL/english/ARPHICPL.TXT','README.md'],'semanticEvidence':'etymology.type/hint/semantic/phonetic are Chinese source annotations, not independently confirmed Japanese etymology.','phoneticEvidence':'Chinese phonetic fields; pinyin does not establish Japanese reading.','viMnemonic':'none','decision':'Research comparison of IDS and identities only. No graphics imported; canonical Japanese KanjiVG trees remain authoritative.'},
 'kanjium':{'title':'Kanjium Japanese knowledge tables','language':'Japanese / English','license':'CC-BY-SA-4.0 for selected text tables with listed upstream exceptions','redistribution':'permitted-selected-tables-with-EDRDG-and-Uros-O-attribution','derivatives':'selected table adaptations keep attribution/share-alike; README has exceptions for fonts/origin images; none of those images used','licenseEvidence':['README.md','LICENSE.txt','data/source_files/0_README.txt'],'semanticEvidence':'kanjidict type and elements table; phonetic identification not automatically occurrence semantics.','phoneticEvidence':'kanjidict phonetic column and phonetics readings table; exact locale/reading checks required','viMnemonic':'none','decision':'Candidate Japanese relationship hints; do not redistribute unrelated copyrighted etymology images or treat a broad README license as a grant for them.'},
 'edrdg-phonetics':{'title':'EDRDG / Jim Breen Kanji Phonetic Components','language':'Japanese / English teaching names','license':'NO EXPLICIT TABLE REDISTRIBUTION GRANT OBSERVED','redistribution':'not-cleared-reference-only','derivatives':'Do not redistribute table/creative component names without clarifying permissions; general EDRDG dictionary statement does not explicitly list this Hamilton-derived table','licenseEvidence':['index.html'],'semanticEvidence':'No semantic role table; component names include creative names taken from Natalie Hamilton/The Kanji Code.','phoneticEvidence':'130 standard and 20 rhyming groups reported by page; separate standard/rhyme; measured table counts below','viMnemonic':'none','decision':'Reference-only coverage statistics and locators. Names/table text are not bundled into the application or pilot prose.'}
}

def verify_cache(cache):
    lock=json.loads((ROOT/'docs/research/phase10.5a/source-lock.json').read_text(encoding='utf8'))
    for source in lock['sources']:
        for row in source['files']:
            if sha((cache/source['id']/row['path']).read_bytes())!=row['sha256']:
                raise ValueError('Research snapshot drift: '+source['id']+'/'+row['path'])
    return lock

def acquire_indexes(cache):
    verify_cache(cache)
    load=lambda source,p:json.loads((cache/source/p).read_text(encoding='utf8'))
    kai=load('hanzi-sino-vietnamese','data/characters.json');keisei=load('wanikani-userscripts','wanikani-phonetic-compounds/db/kanji.json');phon=load('wanikani-userscripts','wanikani-phonetic-compounds/db/phonetic.json')
    mmh=[json.loads(l) for l in (cache/'makemeahanzi/dictionary.txt').read_text(encoding='utf8').splitlines() if l]
    ub=list(csv.DictReader(io.StringIO((cache/'kanji-db-data/data/phonetic-series.tsv').read_text(encoding='utf8')),delimiter='\t'))
    kj=list(csv.reader(io.StringIO((cache/'kanjium/data/source_files/kanjidict.txt').read_text(encoding='utf8')),delimiter='\t'))
    kjphon=list(csv.reader(io.StringIO((cache/'kanjium/data/source_files/phonetics.txt').read_text(encoding='utf8')),delimiter='\t'))
    parser=Tables();parser.feed((cache/'edrdg-phonetics/index.html').read_text(encoding='utf8'))
    if {r['locator'] for r in parser.rows}!={'K'+str(i) for i in range(1,131)}|{'KR'+str(i) for i in range(1,21)}:raise ValueError('EDRDG table schema/group coverage drift')
    indexes={s:{} for s in POLICY}
    for i,r in enumerate(kai):indexes['hanzi-sino-vietnamese'][r['hanzi']]={'locator':'data/characters.json#/'+str(i),'raw':r,'components':r['radicals'],'readings':[]}
    for ch,r in keisei.items():indexes['wanikani-userscripts'][ch]={'locator':'wanikani-phonetic-compounds/db/kanji.json#/'+ch,'raw':r,'components':r.get('decomposition') or [v for v in [r.get('semantic'),r.get('phonetic')] if v],'readings':r.get('readings',[])}
    for i,r in enumerate(mmh):indexes['makemeahanzi'][r['character']]={'locator':'dictionary.txt#line='+str(i+1),'raw':r,'components':[c for c in r.get('decomposition','') if glyphs(c) and c!=r['character']],'readings':[]}
    for i,r in enumerate(ub):indexes['kanji-db-data'].setdefault(r['kanji'],{'locator':[],'raw':[],'components':[],'readings':[]});v=indexes['kanji-db-data'][r['kanji']];v['locator'].append('data/phonetic-series.tsv#line='+str(i+2));v['raw'].append(r);v['components'].append(r['component']);v['readings'].append(r['reading'])
    phon_by_char={r[0]:r[1] for r in kjphon if len(r)>=2}
    for i,r in enumerate(kj):
        if len(r)<24:raise ValueError('Unexpected Kanjium table schema at '+str(i+1))
        indexes['kanjium'][r[0]]={'locator':'data/source_files/kanjidict.txt#line='+str(i+1),'raw':{'phonetic':r[3],'type':r[5]},'components':[r[3]] if r[3] else [],'readings':phon_by_char.get(r[3],'').split('、') if r[3] else []}
    for r in parser.rows:
        for ch in r['kanji']:
            v=indexes['edrdg-phonetics'].setdefault(ch,{'locator':[],'raw':[],'components':[],'readings':[]});v['locator'].append('index.html#'+str(r['locator']));v['components'].append(r['component']);v['raw'].append({'component':r['component'],'group':r['locator'],'rhyming':str(r['locator']).startswith('KR')})
    return indexes,{'kaiActualRecords':len(kai),'kaiMeta':load('hanzi-sino-vietnamese','data/meta.json'),'keiseiRecords':len(keisei),'keiseiTypes':dict(collections.Counter(r.get('type') for r in keisei.values())),'keiseiUnsourcedPhoneticComments':[{'component':ch,'comment':r['comment']} for ch,r in phon.items() if 'no source' in r.get('comment','').lower()],'makeMeAHanziRecords':len(mmh),'uballPhoneticRows':len(ub),'kanjiumRows':len(kj),'edrdgParsedGroups':len(parser.rows),'edrdgStandardGroups':sum(not str(r['locator']).startswith('KR') for r in parser.rows),'edrdgRhymingGroups':sum(str(r['locator']).startswith('KR') for r in parser.rows)}

def analyze(cache,out):
    lock=verify_cache(cache)
    bundle,_,fingerprints=load_inputs();indexes,measurements=acquire_indexes(cache);matrix=[];canonical={r['character'] for r in bundle['records']}
    for n in bundle['records']:
        ctx=context(bundle,n);sources={}
        for sid,index in indexes.items():
            row=index.get(n['character'])
            if not row:sources[sid]={'exactLiteral':False};continue
            components=sorted(set(row['components'])-{n['character']});matches=[{'component':c,**component_match(c,ctx)} for c in components]
            incomplete=sid=='makemeahanzi' and '？' in row['raw'].get('decomposition','')
            reading_measured=sid in ['kanji-db-data','wanikani-userscripts','kanjium']
            sources[sid]={'exactLiteral':True,'locator':row['locator'],'componentChecks':matches,'allDeclaredComponentsSupportedBySelectedGlyph':bool(matches) and all(c['kind'] in ['physical-exact','source-original-variant-label'] for c in matches) and not incomplete,'japaneseOnLiteralOverlap':sorted(set(map(hira,n['onyomi']))&set(map(hira,row['readings']))) if reading_measured else None,'readingComparisonStatus':'literal-source-reading-overlap-only-not-role-proof' if reading_measured else 'NOT_MEASURED: no Japanese readings parsed from this source','vietnameseMnemonicAvailable':bool(row['raw'].get('mnemonic')) if sid=='hanzi-sino-vietnamese' else False,'incompleteDecomposition':incomplete,'semanticCompatibility':'NOT AUTOMATICALLY ESTABLISHED; exact Unicode and component agreement are insufficient'}
            sources[sid]['declaredComponentCount']=len(matches)
            if sid in ['edrdg-phonetics','wanikani-userscripts','makemeahanzi']:
                # Publish coverage/computed concordance indicators, not a
                # redistributed relationship table under uncleared/mixed terms.
                sources[sid]['componentChecks']=[]
                sources[sid]['relationDisclosure']='reference-only: relation labels withheld; recompute locally from explicitly fetched pinned source'
                if sid=='edrdg-phonetics':sources[sid]['locator']='index.html (coverage only; group mapping withheld)'
        sources['project-kanjivg']={'exactLiteral':bool(ctx['glyphId']),'locator':ctx['filename'],'physicalEvidenceOnly':True}
        sources['project-kanjidic2']={'exactLiteral':True,'locator':'KANJIDIC2#'+n['character'],'japaneseMeaningsAndReadings':True}
        matrix.append({'nodeId':n['id'],'character':n['character'],'jlpt':n['jlptLevel'],'sources':sources})
    inventory=[]
    for s in lock['sources']:
        sid=s['id'];covered=[r for r in matrix if r['sources'][sid]['exactLiteral']];vi=[r for r in covered if r['sources'][sid]['vietnameseMnemonicAvailable']]
        inventory.append({**s,**POLICY[sid],'availability':'FETCHED_AND_CHECKSUM_VERIFIED','coverage':{'exactCanonicalMatches':len(covered),'ofCanonical':2383,'byLevel':dict(collections.Counter(r['jlpt'] for r in covered)),'literalMissing':[n['character'] for n in bundle['records'] if n['character'] not in indexes[sid]],'withComponentRelationClaims':sum(bool(r['sources'][sid]['declaredComponentCount']) for r in covered),'allDeclaredComponentsSupported':sum(r['sources'][sid]['allDeclaredComponentsSupportedBySelectedGlyph'] for r in covered),'withJapaneseOnOverlap':sum(bool(r['sources'][sid]['japaneseOnLiteralOverlap']) for r in covered) if sid in ['kanji-db-data','wanikani-userscripts','kanjium'] else None,'vietnameseMnemonics':len(vi)},'vietnameseUsefulness':'See separately reviewed 50-Kanji pilot; coverage/field presence is not an acceptance rate.'})
    for sid,title,source in [('project-kanjivg','Existing pinned Japanese KanjiVG',bundle['sources']['kanjivg']),('project-kanjidic2','Existing pinned KANJIDIC2',bundle['sources']['kanjidic2'])]:
        inventory.append({'id':sid,'title':title,'source':source,'availability':'ALREADY_PINNED_IN_PROJECT','language':'Japanese','license':source['license'],'decision':'Keep canonical physical occurrences and Japanese meanings/readings. Neither provides Vietnamese mnemonic prose.','coverage':{'exactCanonicalMatches':sum(r['sources'][sid]['exactLiteral'] for r in matrix),'ofCanonical':2383,'vietnameseMnemonics':0}})
    report={'version':1,'baseline':fingerprints,'sources':inventory,'measurements':measurements,'rules':{'identity':'Exact Unicode only; no NFKC, simplified/traditional or glyph substitution','compatibility':'Presence of all declared non-self component labels in the selected Japanese glyph; exact or explicit source-original variant labels. Not proof of complete structural equality, semantic role or etymology. Partial shapes excluded.','phonetics':'Literal source reading overlap with pinned Japanese On readings; absent overlap is not a historical-role refutation; rhyme groups remain separate.','permissions':'Selected-file assessment from primary notices; no external dataset is installed into production.'}}
    write(out/'source-inventory.json',report);write(out/'source-coverage.json',{'version':1,'canonicalCount':2383,'rules':report['rules'],'rows':matrix});return indexes,report,matrix

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--cache',type=Path,default=ROOT/'.work/research-sources');p.add_argument('--out',type=Path,default=ROOT/'docs/research/phase10.5a/results');a=p.parse_args()
    if not any(v.resolve() in a.out.resolve().parents for v in [ROOT/'docs/research/phase10.5a',ROOT/'.work']):raise ValueError('Research output only')
    _,r,_=analyze(a.cache,a.out);print(json.dumps({'measurements':r['measurements'],'coverage':{s['id']:s['coverage']['exactCanonicalMatches'] for s in r['sources']}},ensure_ascii=False))
if __name__=='__main__':main()
