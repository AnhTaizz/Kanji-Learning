import copy,hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from kanjivg_data import parse_glyph,validate_graph,graph_coverage

def main():
    bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));validate_graph(bundle)
    assert graph_coverage(bundle)==json.loads((ROOT/'data/graph-coverage.json').read_text(encoding='utf8'))
    fixtures=ROOT/'tests/fixtures/kanjivg';manifest=json.loads((fixtures/'manifest.json').read_text())
    def glyph(ch):
        filename=f'{ord(ch):05x}.svg';content=(fixtures/filename).read_bytes();assert hashlib.sha256(content).hexdigest()==manifest['fileHashes'][filename];return parse_glyph(content,filename)
    g=glyph('語');assert [o['element'] for o in g['occurrences'] if o['parentId']==g['rootOccurrenceId']]==['言','吾']
    assert not any(o['element']=='一' for o in g['occurrences'])
    assert any(o['element']=='一' for o in glyph('吾')['occurrences']), 'Context subtree must not be substituted with independent 吾'
    assert len([o for o in glyph('林')['occurrences'] if o['element']=='木'])==2
    forest=glyph('森');assert len([o for o in forest['occurrences'] if o['element']=='木'])==3
    assert [o['element'] for o in forest['occurrences'] if o['parentId']==forest['rootOccurrenceId']]==['木','林']
    split=[o for o in glyph('五')['occurrences'] if o['element']=='二'];assert len(split)==1 and split[0]['split'];assert [s.split('-s')[-1] for s in split[0]['strokeIds']]==['1','4']
    numbered=[o for o in glyph('圖')['occurrences'] if o['element']=='囗'];assert len(numbered)==2 and all(o['split'] for o in numbered)
    assert {s['attributes']['number'] for o in numbered for s in o['segments']}=={'1','2'}
    assert len([o for o in glyph('哥')['occurrences'] if o['element']=='丁'])==2
    wrappers=[o for o in glyph('巨')['occurrences'] if o['element']=='匚'];assert len(wrappers)==1 and len(wrappers[0]['sourceGroupIds'])==6
    assert any(s['attributes'].get('original')=='工' for s in wrappers[0]['segments'])
    assert any(o['partial'] for o in glyph('慈')['occurrences'])
    assert any(o['incompleteParts'] for o in glyph('農')['occurrences'])
    assert not any(edge.get('type') in ['PHONETIC_COMPONENT','SEMANTIC_COMPONENT'] for r in bundle['records'] for edge in r.get('relations',[]))
    # Mutation tests use a small real glyph, not the whole 24 MB bundle.
    real=next(g for g in bundle['graph']['glyphs'] if g['character']=='明')
    minimal={**bundle,'graph':{**bundle['graph'],'glyphs':[real]}}
    def rejected(mutate):
        bad={**minimal,'graph':copy.deepcopy(minimal['graph'])};mutate(bad['graph']['glyphs'][0])
        try:validate_graph(bad)
        except ValueError:return
        raise AssertionError('Invalid graph accepted')
    rejected(lambda g:g['occurrences'][0].update(nodeId='missing'))
    rejected(lambda g:g['occurrences'][0]['children'].append('missing'))
    rejected(lambda g:g['occurrences'][0]['children'].append(g['rootOccurrenceId']))
    rejected(lambda g:g['occurrences'][1].update(nodeId=g['occurrences'][0]['nodeId']))
    rejected(lambda g:g['occurrences'][1].update(evidenceLocator=''))
    rejected(lambda g:g['occurrences'][1]['strokeIds'].append('not-a-stroke'))
    content=(fixtures/'0660e.svg').read_text(encoding='utf8').replace('kvg:0660e-s2','kvg:0660e-s1')
    try:parse_glyph(content,'0660e.svg')
    except ValueError:pass
    else:raise AssertionError('Duplicate SVG stroke accepted')
    reviews=json.loads((ROOT/'data/n5-decomposition-review.json').read_text(encoding='utf8'));assert len(reviews)==84 and all(r['dictionaryStrokes']==r['vectorStrokes'] for r in reviews)
    print('PASS: pinned real parser fixtures (11 glyphs), part/number/partial/variant/wrappers, contextual subtrees, repeated occurrences, graph mutations, all graph references/evidence, coverage and 84 N5 source reviews.')

if __name__=='__main__':main()
