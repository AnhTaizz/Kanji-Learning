"""Import the small reviewed JMdict Bridge subset, separate from mnemonic curation."""
import copy,hashlib,json,unicodedata,xml.etree.ElementTree as ET

def import_bridge(root,bundle,data,dictionary):
    manifest=json.loads((root/'data/upstream/bridge-jmdict-manifest.json').read_text(encoding='utf8'));raw=(root/'data/upstream/bridge-jmdict.xml').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=manifest['subsetSha256']:raise ValueError('JMdict bridge snapshot checksum mismatch')
    entries={e.findtext('ent_seq'):e for e in ET.fromstring(raw).findall('entry')}
    bundle['sources']['jmdict-bridge']={**manifest,'version':manifest['archiveSha256'],'licenseUrl':'https://www.edrdg.org/edrdg/licence.html'}
    bridge=json.loads((root/'data/bridge-curated.json').read_text(encoding='utf8'))
    if bridge.get('version')!=1 or set(bridge)!={'version','records'}:raise ValueError('Unsupported bridge curation schema')
    data['bridge']=copy.deepcopy(bridge['records'])
    for word in data['bridge']:
        if len(word['hanVietLiteral'].split())!=len(word['text']):raise ValueError('Bridge Han Viet count mismatch')
        for ch,reading in zip(word['text'],word['hanVietLiteral'].split()):
            source=[unicodedata.normalize('NFC',r.text).lower() for r in dictionary[ch].findall('reading_meaning/rmgroup/reading') if r.get('r_type')=='vietnam']
            if reading.lower() not in source:raise ValueError('Bridge Han Viet is not listed by exact source character')
        entry=entries[word['entryId']];kanji=[k.text for k in entry.findall('k_ele/keb')];readings=[r for r in entry.findall('r_ele') if r.findtext('reb')==word['reading']]
        if word['text'] not in kanji or not any(not r.findall('re_restr') or word['text'] in [t.text for t in r.findall('re_restr')] for r in readings):raise ValueError('Bridge spelling/reading not permitted by source')
        senses=entry.findall('sense');word['sourceSenses']=[]
        if not word['senseIndices'] or any(type(i)is not int or i<1 or i>len(senses) for i in word['senseIndices']):raise ValueError('Invalid Bridge sense selection')
        for i in word['senseIndices']:
            sense=senses[i-1]
            if sense.findall('stagk') and word['text'] not in [t.text for t in sense.findall('stagk')]:raise ValueError('Bridge sense spelling restriction')
            if sense.findall('stagr') and word['reading'] not in [t.text for t in sense.findall('stagr')]:raise ValueError('Bridge sense reading restriction')
            word['sourceSenses'].append({'index':i,'glossesEn':[g.text for g in sense.findall('gloss')],'labels':[x.text for x in sense if x.tag in ['misc','field','dial','s_inf']]})
        word['evidenceLocator']='JMdict#'+word['entryId']
