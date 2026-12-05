# -*- coding: utf-8 -*-
"""Read-only shape-first reassessment of the frozen Phase 10.5A pilot."""
import argparse,collections,json
from pathlib import Path
from mnemonics_105a import ROOT,sha,write,load_inputs,context,component_match,han

FOLDER=ROOT/'docs/research/post105a'
PILOT=ROOT/'docs/research/phase10.5a/results/pilot-comparison.json'
def read(p):return json.loads(p.read_text(encoding='utf8'))
def build():
    old=read(PILOT);review=read(FOLDER/'calibration-review.json');b,_,fp=load_inputs()
    assert old['baseline']==fp,'Production inputs differ from frozen pilot'
    assert len(review['cases'])==50 and len({r['character'] for r in review['cases']})==50
    decisions={r['character']:r for r in review['cases']};nodes={n['character']:n for n in b['records']}
    assert set(decisions)=={r['character'] for r in old['rows']}
    rows=[]
    for r in old['rows']:
        d=decisions[r['character']];best=r['proposedBestCandidate'];refs=best['references'];ctx=context(b,nodes[r['character']])
        if d['category']=='component-association':assert refs,'Structure classification needs actual non-target anchors'
        elif d['category'] in ['shape-image','meaning-hint']:assert not refs
        else:raise ValueError('Unknown category')
        assert r['character'] in best['textVi']
        known=[]
        for o in ctx['occurrences']:
            if o['partial'] or not o['element'] or len(o['element'])!=1:continue
            n=nodes.get(o['element']);originals=[nodes[ch] for ch in o['originalLabels'] if ch in nodes]
            label=n or (originals[0] if o['variant'] and len(originals)==1 else None)
            known.append({'character':o['element'],'occurrenceId':o['occurrenceId'],'sourceGroupIds':o['sourceGroupIds'],'evidenceLocator':o['evidenceLocator'],'variant':o['variant'],'originalLabels':o['originalLabels'],'meaningViReference':label['meaningVi'] if label else [],'meaningReferenceCharacter':label['character'] if label else None,'role':'physical-only; not a semantic/phonetic claim; learner familiarity unknown'})
        alternative=d.get('ownerAlternativeVi')
        alternative_refs=[{'character':c,**component_match(c,ctx)} for c in sorted({c for c in alternative or '' if han(c)}-{r['character']})]
        assert all(e['kind'] in ['physical-exact','source-original-variant-label'] for e in alternative_refs)
        rows.append({'character':r['character'],'nodeId':r['nodeId'],'jlpt':r['jlpt'],'originalRoute':best['route'],'frozenProposedBestTextVi':best['textVi'],'classification':d['category'],'disposition':d['decision'],'reasonVi':d['reasonVi'],'originalComponentReferences':refs,'targetPresent':r['character'] in best['textVi'],'knownComponentCount':len({v['character'] for v in known if v['meaningViReference']}),'physicalComponentDossier':known,'existingPrimaryAlternative':r['existingPrimary'],'sourceBackedOptionalHints':r['sourceBackedOptionalHints'],'ownerAlternative':{'textVi':alternative,'references':alternative_refs,'origin':'owner-example; separate proposal, not a replacement of frozen pilot'} if alternative else None,'productionAction':'NONE','reviewStatus':'assistant-reviewed; owner and independent linguistic approval pending'})
    by_class=dict(collections.Counter(r['classification'] for r in rows));by_decision=dict(collections.Counter(r['disposition'] for r in rows))
    summary={'pilot':50,'originalWithoutComponentReference':sum(not r['originalComponentReferences'] for r in rows),'originalExistingFormatWithoutComponentReference':sum(r['originalRoute']=='existing-format' and not r['originalComponentReferences'] for r in rows),'originalExistingFormatTotal':sum(r['originalRoute']=='existing-format' for r in rows),'classification':by_class,'dispositions':by_decision,'componentReferenceDoesNotProveQuality':True,'meaningHintsNotAcceptedAsPrimaryShapeMnemonic':by_class['meaning-hint'],'componentCandidatesStillOwnerReviewPending':by_class['component-association'],'reworkOrLimitedReview':sum(r['disposition'] in ['rework-with-evidence','limited-shape-review'] for r in rows),'newOwnerAlternatives':sum(bool(r['ownerAlternative']) for r in rows),'newAssistantMnemonicProse':0,'externalLlmApiCalls':0,'massProductionRewrites':0,'oldNoNewProseCount':37,'oldWorkloadScenarioApplicableToNewRubric':False,'newPopulationWorkloadEstimate':None}
    return {'version':1,'frozenPilotSha256':sha(PILOT.read_bytes()),'baselineResearchCommit':review['baselineResearchCommit'],'productionInputs':fp,'rubric':review['rubric'],'method':'Assistant editorial classification of unchanged original proposals; explicit category decisions and physical-evidence checks, not automated linguistic certification or independent human review. Learner-known components cannot be measured without personal data and are not assumed.','summary':summary,'rows':rows}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path,default=FOLDER/'results');a=p.parse_args();out=a.out.resolve()
    if not any(root.resolve() in out.parents for root in [FOLDER,ROOT/'.work']):raise ValueError('Research output only')
    report=build();write(out/'pilot-shape-calibration.json',report)
    lines=['# Pilot calibration — original 50 proposals','', 'Original candidates remain unchanged. Categories and reasons concern shape learning, not just Vietnamese fluency or meaning recall. Owner approval and independent linguistic review are pending.','', '| Chữ / cấp | Phân loại | Kết luận | Lý do |','| --- | --- | --- | --- |']
    for r in report['rows']:lines.append('| '+' | '.join([r['character']+' / '+r['jlpt'],r['classification'],r['disposition'],r['reasonVi'].replace('|','\\|')])+' |')
    out.mkdir(parents=True,exist_ok=True)
    with (out/'PILOT_SHAPE_CALIBRATION.md').open('w',encoding='utf8',newline='\n') as handle:handle.write('\n'.join(lines)+'\n')
    print(json.dumps(report['summary'],ensure_ascii=False))
if __name__=='__main__':main()
