# -*- coding: utf-8 -*-
"""Reproduce the separate 50-character research comparison; no production writes."""
import argparse,collections,json,re
from pathlib import Path
from mnemonics_105a import ROOT,load_inputs,context,component_match,aliases,normalize_candidate,write,tokens,han,sha
from phase105a_sources import analyze,hira

def anchored_existing(text,phrase,char):
    # The span is an explicitly reviewed pilot input, not a guessed synonym.
    if phrase not in text:raise ValueError('Reviewed span no longer present: '+phrase)
    index=text.index(phrase)+len(phrase)
    return text[:index]+' ('+char+')'+text[index:]

def prose_words(s):return [t for t in tokens(s) if not any(han(c) for c in t)]

def run(cache,out):
    b,m,fp=load_inputs();nodes={n['character']:n for n in b['records']};folder=ROOT/'docs/research/phase10.5a'
    review=json.loads((folder/'pilot-review.json').read_text(encoding='utf8'));selection=json.loads((folder/'pilot-selection.json').read_text(encoding='utf8'))
    indexes,_,matrix=analyze(cache,out);coverage={r['character']:r for r in matrix};lock=json.loads((folder/'source-lock.json').read_text(encoding='utf8'));kai_source=next(s for s in lock['sources'] if s['id']=='hanzi-sino-vietnamese');rows=[]
    if {r['character'] for r in review['cases']}!={r['character'] for r in selection['rows']} or len(review['cases'])!=50:raise ValueError('Pilot must cover exactly the selected 50 unique Kanji')
    for r in review['cases']:
        n=nodes[r['character']];ctx=context(b,n);variants=m['records'][n['id']]['variants'];primary=next(v for v in variants if v['kind']=='component-story');amap=aliases(b,ctx,n)
        normalized=normalize_candidate(primary['textVi'],amap);kai=indexes['hanzi-sino-vietnamese'].get(n['character']);external=None;hints=[]
        if kai:
            external={'kind':'mnemonic-association','textVi':kai['raw']['mnemonic'],'sourceId':'hanzi-sino-vietnamese','revision':kai_source['revision'],'locator':kai['locator'],'license':'CC-BY-4.0','url':f"https://github.com/{kai_source['repo']}/blob/{kai_source['revision']}/data/characters.json",'attribution':'Kai Hanzi HSK × Sino-Vietnamese dataset, https://kaihanzi.com/chu, CC BY 4.0. Original source text unchanged.','chineseGlossReferenceOnly':kai['raw']['meaningVi'],'declaredComponents':kai['components'],'physicalCompatibility':coverage[n['character']]['sources']['hanzi-sino-vietnamese'],'sourceMeaningTransferAllowed':False,'pilotDisposition':'SELECTED_WITH_JAPANESE_SCOPE_LIMIT' if r['route']=='external-kai' else 'NOT_SELECTED','limitationVi':r['reasonVi']}
        for sid in ['kanji-db-data','kanjium']:
            source=indexes[sid].get(n['character'])
            if not source:continue
            for c in sorted(set(source['components'])):
                cn=nodes.get(c);shared=set(map(hira,n['onyomi']))&set(map(hira,cn['onyomi']))&set(map(hira,source['readings'])) if cn else set();match=component_match(c,ctx)
                if shared and match['kind'] in ['physical-exact','source-original-variant-label']:
                    literal=[v for v in n['onyomi'] if hira(v) in shared]
                    hints.append({'kind':'phonetic-learning-hint','textVi':f"Gợi âm: {c} và {n['character']} cùng có On {'・'.join(literal)}.",'sourceId':sid,'locator':source['locator'],'component':c,'targetReadings':literal,'componentReadings':cn['onyomi'],'componentEvidence':match,'historicalEtymology':False,'semanticRoleInferred':False,'method':'fixed-template-over-source-claim-physical-concordance-and-pinned-On-intersection'})
        base_variant=None;recipe=None
        if r['route']=='existing-format':
            base_variant=next(v for v in variants if v['kind']==r['variantKind']);base=normalize_candidate(base_variant['textVi'],amap)
            text=anchored_existing(base['textVi'],r['anchorPhrase'],n['character']);assert prose_words(text)==prose_words(base_variant['textVi'])
            recipe={'baseVariantId':base_variant['id'],'automaticFormatting':base['rules'],'reviewedTargetSpan':r['anchorPhrase'],'spanOccurrence':0,'manualAnnotationRequired':True,'newVietnameseProse':False}
        elif r['route']=='external-kai':
            assert external and external['physicalCompatibility']['allDeclaredComponentsSupportedBySelectedGlyph'];text=external['textVi']
        elif r['route'] in ['owner-example','selective-editorial']:text=r['textVi']
        else:raise ValueError('Unsupported pilot route')
        references=[]
        for ch in sorted(set(c for c in text if han(c))-{n['character']}):references.append({'character':ch,**component_match(ch,ctx)})
        if any(e['kind'] in ['unsupported-by-this-glyph','partial-only-not-whole-component'] for e in references):raise ValueError('Proposed pilot text has unqualified character reference: '+n['character'])
        rows.append({'nodeId':n['id'],'character':n['character'],'jlpt':n['jlptLevel'],'categories':r['tags'],'japaneseMeaningVi':n['meaningVi'],'existingPrimary':primary,'deterministicallyNormalizedCandidate':normalized,'externalSourceBackedCandidate':external,'sourceBackedOptionalHints':hints,'proposedBestCandidate':{'researchId':'pilot:'+n['id']+':best','textVi':text,'route':r['route'],'sourceVariantId':base_variant['id'] if base_variant else None,'formatRecipe':recipe,'newVietnameseProse':r['route']=='selective-editorial','historicalEtymology':False,'associationNotDictionaryFact':True,'references':references,'reviewStatus':'assistant-editorial-owner-and-human-linguistic-review-pending'},'evidence':{'glyphId':ctx['glyphId'],'filename':ctx['filename'],'occurrences':ctx['occurrences'],'meaningLocator':'data/kanji.json#'+n['id'],'sourceCoverageLocator':'source-coverage.json#'+n['id']},'limitationsVi':r['reasonVi'],'llmAssessment':{'newProseNeededForThisProposedRoute':r['route']=='selective-editorial','selectiveAssistantEditorialDraftUsed':r['route']=='selective-editorial','externalLlmApiCalls':0,'strictlyRequiresLlmInsteadOfHuman':False,'withoutNewLlmProse':r['route']!='selective-editorial','qualification':'Retain/format and source-reuse still need semantic/editorial approval. All 50 selections and span annotations were reviewed by an LLM coding assistant; no claim of a human-only pilot or zero conversation tokens.'},'allLegacyVariantIdsPreserved':[v['id'] for v in variants]})
    routes=dict(collections.Counter(r['proposedBestCandidate']['route'] for r in rows));counts={level:collections.Counter(r['proposedBestCandidate']['route'] for r in rows if r['jlpt']==level) for level in ['N5','N4','N3','N2','N1']}
    rewrite=sum(r['llmAssessment']['newProseNeededForThisProposedRoute'] for r in rows);population=collections.Counter(n['jlptLevel'] for n in b['records']);scenario=sum(population[level]*counts[level]['selective-editorial']/10 for level in population)
    summary={'pilotKanji':50,'perLevel':{k:sum(v.values()) for k,v in counts.items()},'routes':routes,'withoutNewLlmProse':50-rewrite,'approvedFormatAnnotationsRequired':routes.get('existing-format',0),'licensedExternalMnemonicsSelected':routes.get('external-kai',0),'ownerExamplesUsed':routes.get('owner-example',0),'selectiveEditorialProseDrafts':rewrite,'strictlyLlmRequiredInsteadOfHuman':0,'externalLlmApiCalls':0,'withSourceBackedOptionalHints':sum(bool(r['sourceBackedOptionalHints']) for r in rows),'byLevelRoutes':{k:dict(v) for k,v in counts.items()},'populationWorkloadScenario':{'approximateCases':round(scenario),'method':'Sum canonical level size × selective-editorial pilot count / 10 within that level','status':'conditional planning scenario ONLY; purposive 50-character sample cannot estimate population rewrite incidence','validatedPopulationEstimate':None,'tokenSavingsPercentage':None,'billedTokenEstimate':None},'productionWrites':0}
    write(out/'pilot-comparison.json',{'version':1,'method':review['notes'],'baseline':fp,'selection':selection['selection'],'summary':summary,'rows':rows})
    lines=['# 50-Kanji pilot comparison','', 'Research only. All associations below are owner-review candidates, not historical etymologies or production edits. Detailed source locators, physical occurrence IDs, rejected candidates and limitations are in pilot-comparison.json.','', '| Kanji / level | Existing primary | Deterministic formatting only | External mnemonic if available | Proposed best / route |','| --- | --- | --- | --- | --- |']
    esc=lambda s:s.replace('|','\\|').replace('\n',' ')
    for r in rows:lines.append('| '+esc(r['character']+' / '+r['jlpt'])+' | '+esc(r['existingPrimary']['textVi'])+' | '+esc(r['deterministicallyNormalizedCandidate']['textVi'])+' | '+esc(r['externalSourceBackedCandidate']['textVi'] if r['externalSourceBackedCandidate'] else 'No Vietnamese mnemonic at exact literal in selected source; optional relation hints may exist')+' | '+esc(r['proposedBestCandidate']['textVi']+' / '+r['proposedBestCandidate']['route'])+' |')
    with (out/'PILOT_COMPARISON.md').open('w',encoding='utf8',newline='\n') as f:f.write('\n'.join(lines)+'\n')
    print(json.dumps(summary,ensure_ascii=False))

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--cache',type=Path,default=ROOT/'.work/research-sources');p.add_argument('--out',type=Path,default=ROOT/'docs/research/phase10.5a/results');a=p.parse_args()
    if not any(v.resolve() in a.out.resolve().parents for v in [ROOT/'docs/research/phase10.5a',ROOT/'.work']):raise ValueError('Research output only')
    run(a.cache,a.out)
if __name__=='__main__':main()
