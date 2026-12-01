"""Report exclusive canonical categories and actual embedded blocks, without dropping evidence."""
import copy,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def size(value):return len(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode('utf8'))
def main():
    b=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'));core=copy.deepcopy(b);categories={};before=size(core)
    core.pop('graph');categories['graph']=before-size(core);before=size(core)
    core['lexicon'].pop('sentences');categories['sentences']=before-size(core);before=size(core)
    for r in core['records']:
        for k in ['meaningVi','shortMeaningVi','meaningNotes','mnemonicVi']:
            r.pop(k,None)
    categories['editorialVietnameseKanjiFields']=before-size(core);before=size(core)
    for e in core['lexicon']['entries']:
        for s in e['senses']:
            s.pop('meaningVi');s.pop('editorialSource',None)
    categories['editorialVietnameseSenseFields']=before-size(core);before=size(core)
    core.pop('lexicon');categories['vocabularyRemaining']=before-size(core);categories['kanjiCoreLegacyLearningAndSourceMetadata']=size(core)
    assert sum(categories.values())==size(b)
    html=(ROOT/'Kanji_N5-N1_Workspace.html').read_text(encoding='utf8');blocks={}
    for identifier in ['kanjiDataset','recognitionDataset']:
        blocks[identifier]=len(re.search(r'<script type="application/json" id="'+identifier+r'">.*?</script>',html,re.S).group(0).encode('utf8'))
    runtime=re.search(r"<script>\s*'use strict';.*?</script>",html,re.S).group(0);styles=re.search(r'<style>.*?</style>',html,re.S).group(0)
    blocks['runtimeCode']=len(runtime.encode());blocks['styles']=len(styles.encode());blocks['shellAndRemainingBytes']=len(html.encode())-sum(blocks.values())
    report={'htmlBytes':len(html.encode()),'embeddedExclusiveBytes':blocks,'canonicalJsonBytes':size(b),'canonicalCategoryBytes':categories,'recognitionSeparateJsonBytes':(ROOT/'data/recognition-templates.json').stat().st_size,'note':'Canonical categories are successive serialized byte differences and sum exactly to compact canonical JSON. Editorial field categories include their evidence/previous values/empty-field overhead; remaining core includes older learning/legacy/source metadata. Embedded exclusive blocks sum exactly to HTML. No data/evidence removed; lexical indexes initialize lazily.'}
    output=ROOT/'docs/evidence/phase7/data-profile.json';output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8');print(json.dumps(report))
if __name__=='__main__':main()
