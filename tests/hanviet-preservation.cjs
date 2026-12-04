'use strict';
// Permit only the exact reviewed Hán Việt overlay; compare every other field normally.
const assert=require('node:assert/strict'),curation=require('../data/hanviet-curated.json');
function projectNode(next,old){
 if(next.externalLabelEditorial){
  const m=require('../data/component-labels-curated.json'),meta=next.externalLabelEditorial,row=m.records.find(r=>r.nodeId===next.id);assert(row);
  assert.equal(next.kind,'component');assert.deepEqual(meta.input,row);assert.equal(meta.sha256,m.sha256);assert.equal(next.shortMeaningVi,row.meaningVi);assert.equal(row.character,next.character);assert.deepEqual(meta.previousFields,{shortMeaningVi:null});
  next={...next,...meta.previousFields};delete next.externalLabelEditorial;
 }
 if(next.variantLabelEditorial){
  const m=require('../data/radical-variant-labels.json'),meta=next.variantLabelEditorial,row=m.records.find(r=>r.nodeId===next.id);assert(row);
  assert.deepEqual(meta.input,row);assert.equal(meta.sha256,m.sha256);assert.equal(next.meaningVi,row.meaningVi);assert.equal(row.character,next.character);assert(next.number);
  assert.deepEqual(next.sources,[...meta.previousFields.sources,{sourceId:'radical-variant-labels',locator:meta.path,fields:['meaningVi']}]);
  assert.deepEqual(next.missingFields,['hanViet','meaningVi','strokeCount'].filter(f=>!next[f]));assert.equal(next.validationStatus,next.missingFields.length?'incomplete':'source-backed-editorial-review-pending');
  next={...next,...meta.previousFields};delete next.variantLabelEditorial;
 }
 if(next.topicEditorial){
  const meta=next.topicEditorial,manifest=require('../data/enrichment-manifest.json'),batch=manifest.batches.find(b=>b.id===meta.batchId);assert(batch&&batch.kind==='topics');
  const row=require('fs').readFileSync(require('path').resolve(__dirname,'..',batch.path),'utf8').split(/\r?\n/).map(l=>l.split('\t')).find(r=>r[0]===next.character);assert(row);
  assert.deepEqual(meta.topics,row[1].split(';'));assert.equal(meta.reasonVi,row[2]);assert.deepEqual(next.topics,[...meta.previousFields.topics,...meta.topics]);
  assert.deepEqual(next.sources,[...meta.previousFields.sources,{sourceId:'phase10.4-editorial',locator:batch.path+'#'+next.character,fields:['topics','classificationEvidence']}]);
  const prior=meta.previousFields.classificationEvidence||{};assert.deepEqual(next.classificationEvidence,{...prior,topics:[...(prior.topics||[]),...meta.topics.map(groupId=>({groupId,sourceIds:['phase10.4-editorial','kanjidic2'],locator:batch.path+'#'+next.character,reasonVi:row[2]}))]});
  next={...next,...meta.previousFields};delete next.topicEditorial;
  if(!('classificationEvidence' in meta.previousFields))delete next.classificationEvidence;
 }
 if(next.labelEditorial){
  const meta=next.labelEditorial,batch=require('../data/enrichment-manifest.json').batches.find(b=>b.id===meta.batchId),fs=require('fs');assert(batch&&batch.kind==='labels');
  const row=fs.readFileSync(require('path').resolve(__dirname,'..',batch.path),'utf8').split(/\r?\n/).map(l=>l.split('\t')).find(r=>r[0]===next.id);assert(row,next.id);
  const field=next.number?'meaningVi':'shortMeaningVi';assert.equal(next[field],row[1]);assert.equal(meta.input.nodeId,next.id);assert.equal(meta.input.character,next.character);assert(meta.input.sourceGlossesEn.length);
  const projected={...next,...meta.previousFields};delete projected.labelEditorial;
  if(next.number){assert.deepEqual(next.missingFields,['hanViet','meaningVi','strokeCount'].filter(f=>!next[f]));assert.equal(next.validationStatus,next.missingFields.length?'incomplete':'source-backed-editorial-review-pending');}
  next=projected;
 }
 const patch=curation.records[next.character];let result=next;
 if(next.hanVietSelection){
  assert(patch,next.id);const previousValidation=next.hanVietSelection.previousValidation;
  const previousMissingFields=next.hanVietSelection.previousMissingFields;
  const compatibility=next.jlptLevel&&require('../data/hanviet-practice-compatibility.json').records[next.character];
  assert.deepEqual(next.hanVietSelection,{previousPrimary:old.hanViet,previousAlternatives:old.hanVietAlternatives||[],...patch,sourceId:'hanviet-editorial',...(compatibility?{practiceCompatibility:compatibility}:{}),...(previousValidation?{previousValidation}:{}),...(previousMissingFields?{previousMissingFields}:{})},next.id);
  assert.equal(next.hanViet,patch.primary,next.id);
  const aliases=[...new Set(patch.sourceAlternatives)].filter(v=>v!==patch.primary);
  assert.deepEqual(next.hanVietAlternatives,aliases,next.id);
  result={...next,hanViet:old.hanViet};
  if('hanVietAlternatives' in old)result.hanVietAlternatives=old.hanVietAlternatives;else delete result.hanVietAlternatives;
  delete result.hanVietSelection;
  if(previousValidation){const expected={...previousValidation,hanViet:patch.primary?'source-context-selection-independent-pending':'contextual-hanviet-unverified',missingFields:patch.primary?previousValidation.missingFields.filter(f=>f!=='hanViet'):[...new Set([...previousValidation.missingFields,'hanViet'])]};if(!patch.primary)expected.status='incomplete';else if(previousValidation.status==='incomplete'&&!expected.missingFields.length)expected.status='source-backed-editorial-review-pending';assert.deepEqual(next.validationStatus,expected);result.validationStatus=previousValidation;}
  if(previousMissingFields){assert.deepEqual(next.missingFields,['hanViet','meaningVi','strokeCount'].filter(f=>!next[f]));result.missingFields=previousMissingFields;}
 }else if(patch&&['fragment','variant'].includes(next.kind)&&old.hanViet){
  assert.equal(next.hanViet,patch.primary,next.id);result={...next,hanViet:old.hanViet};
 }
 return require('./semantic-preservation.cjs').projectSemantic(result);
}
function projectNodes(next,old){assert.equal(next.length,old.length);return next.map((n,i)=>{assert.equal(n.id,old[i].id);return projectNode(n,old[i])})}
module.exports={projectNode,projectNodes};
