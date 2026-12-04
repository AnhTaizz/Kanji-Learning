'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
function projectSemantic(n){
 if(!n.semanticCorrection)return n;
 const meta=n.semanticCorrection,m=JSON.parse(fs.readFileSync('data/editorial-corrections.json','utf8')),row=[...m.kanji,...m.senses].find(r=>r.id===n.id);
 assert(row);assert.deepEqual(meta.input,row);assert.equal(meta.sha256,m.sha256);assert.equal(meta.path,'data/editorial-corrections.json#'+n.id);
 assert.equal(m.independentHumanReview,false);assert.equal(meta.reviewStatus,m.reviewStatus);
 for(const [key,value] of Object.entries(row.after))assert.deepEqual(n[key],value);
 for(const [key,value] of Object.entries(row.before))assert.deepEqual(meta.previousFields[key],value);
 if(n.character){assert.deepEqual(n.meaningNotes.commonVi,row.after.meaningVi);assert.deepEqual(n.meaningNotes.extendedVi,[]);assert.deepEqual(n.meaningNotes.rareVi,[]);assert.deepEqual(n.meaningNotes.additionalCorrectionEvidence,row.evidence);const notes={...n.meaningNotes};delete notes.additionalCorrectionEvidence;assert.deepEqual({...notes,commonVi:meta.previousFields.meaningNotes.commonVi,extendedVi:meta.previousFields.meaningNotes.extendedVi,rareVi:meta.previousFields.meaningNotes.rareVi},meta.previousFields.meaningNotes);}
 const result={...n,...meta.previousFields};delete result.semanticCorrection;return result;
}
module.exports={projectSemantic};
