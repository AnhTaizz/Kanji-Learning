"""Report exclusive canonical categories and actual embedded blocks, without dropping evidence."""
import copy,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def size(value):return len(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode('utf8'))
def main():
    b=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));core=copy.deepcopy(b);lex=core.pop('lexicon');graph=core.pop('graph');editorial=[]
    for r in core['records']:
        editorial.append({k:r.pop(k) for k in ['meaningVi','shortMeaningVi','meaningNotes','mnemonicVi'] if k in r})
    senses=[]
    for e in lex['entries']:
        for s in e['senses']:
            senses.append({'id':s['id'],'meaningVi':s.pop('meaningVi'),'editorialSource':s.pop('editorialSource',None)})
    sentences=lex.pop('sentences');html=(ROOT/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf8');blocks={}
    for identifier in ['kanjiDataset','recognitionDataset']:
        blocks[identifier]=len(re.search(r'<script type="application/json" id="'+identifier+r'">.*?</script>',html,re.S).group(0).encode('utf8'))
    runtime=re.search(r"<script>\s*'use strict';.*?</script>",html,re.S).group(0);styles=re.search(r'<style>.*?</style>',html,re.S).group(0)
    blocks['runtimeCode']=len(runtime.encode());blocks['styles']=len(styles.encode());blocks['shellAndRemainingBytes']=len(html.encode())-sum(blocks.values())
    report={'htmlBytes':len(html.encode()),'embeddedExclusiveBytes':blocks,'canonicalCategoryBytes':{'kanjiCoreAndLegacyAndMetadata':size(core),'graph':size(graph),'vocabularyWithoutVietnamese':size(lex),'sentences':size(sentences),'editorialVietnameseKanji':size(editorial),'editorialVietnameseSenses':size(senses),'recognitionSeparateJson':(ROOT/'data/recognition-templates.json').stat().st_size},'note':'Canonical category values serialize independent containers, so object punctuation/envelopes differ from full JSON. Embedded exclusive byte blocks sum exactly to HTML. No data/evidence removed; lexical indexes initialize lazily.'}
    output=ROOT/'docs/evidence/phase7/data-profile.json';output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report))
if __name__=='__main__':main()
