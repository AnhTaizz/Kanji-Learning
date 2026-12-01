"""Exclusive byte accounting for canonical JSON, plus explicitly overlapping repetition diagnostics."""
from collections import Counter
import gzip,json
from pathlib import Path
from package_html import runtime_source
from bundle_codec import encode
ROOT=Path(__file__).resolve().parents[1]
def size(value):return len(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode('utf8'))
def profile():
 bundle=json.loads((ROOT/'data/kanji.json').read_text(encoding='utf8'))
 records=bundle['records'];glyphs=bundle['graph']['glyphs'];strings=Counter();keys=Counter()
 def walk(value):
  if isinstance(value,dict):
   keys.update(value.keys())
   for v in value.values():walk(v)
  elif isinstance(value,list):
   for v in value:walk(v)
  elif isinstance(value,str):strings[value]+=1
 walk(bundle)
 # Each category is serialized independently; enclosing punctuation is reported as residual.
 categories={
  'canonicalCore':sum(size({k:v for k,v in r.items() if k not in ['legacyReference','sources','classificationEvidence','components']}) for r in records),
  'legacyReferences':sum(size(r.get('legacyReference')) for r in records),
  'canonicalEvidence':sum(size({k:r[k] for k in ['sources','classificationEvidence'] if k in r}) for r in records),
  'canonicalComponentProjections':sum(size(r['components']) for r in records),
  'componentNodes':size(bundle['componentNodes']),
  'rawGroups':sum(size(g['groups']) for g in glyphs),
  'occurrences':sum(size(g['occurrences']) for g in glyphs),
  'strokePaths':sum(size(g['strokes']) for g in glyphs),
  'glyphMetadata':sum(size({k:v for k,v in g.items() if k not in ['groups','occurrences','strokes']}) for g in glyphs),
  'otherBundleMetadata':size({k:v for k,v in bundle.items() if k not in ['records','componentNodes','graph']}),
 }
 # Independent sub-object punctuation can exceed the real member boundary punctuation;
 # residual is an exact reconciliation, not additional payload evidence.
 total=size(bundle);categories['containerPunctuationResidual']=total-sum(categories.values())
 runtime=len(runtime_source(ROOT).encode('utf8'))
 return {'canonicalJsonBytes':total,'exclusiveBytes':categories,'runtimeSourceBytes':runtime,'packedCanonicalBytes':size(encode(bundle)),'derivedRecognitionJSONBytes':(ROOT/'data/recognition-templates.json').stat().st_size,'gzipCanonicalBytes':len(gzip.compress(json.dumps(bundle,ensure_ascii=False,separators=(',',':')).encode('utf8'),mtime=0)),
 'overlappingDiagnostics':{'objectKeyBytesIncludingQuotes':sum((len(k.encode('utf8'))+2)*n for k,n in keys.items()),'repeatedLongStringBytes':sum(len(s.encode('utf8'))*(n-1) for s,n in strings.items() if n>1 and len(s)>18),'topRepeatedStrings':[{'value':s,'count':n} for s,n in strings.most_common(12)]},
 'note':'Categories sum exactly; diagnostics overlap categories and are not additive. Raw groups/segments/strokeIds/evidence retain different audit purposes.'}
if __name__=='__main__':
 out=ROOT/'docs/evidence/phase4';out.mkdir(parents=True,exist_ok=True)
 result=profile()
 (out/'data-profile.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
 print(json.dumps(result,ensure_ascii=True,indent=2))
