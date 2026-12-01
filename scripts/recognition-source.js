'use strict';
const KanjiRecognitionSource=(()=>{
 const NS='http://www.w3.org/2000/svg';let pending=null,instance=null;
 const metrics={initializationMs:null,progress:0};
 function sampleGlyph(glyph){
  const svg=document.createElementNS(NS,'svg'),group=document.createElementNS(NS,'g');svg.appendChild(group);
  const result=[];
  for(const stroke of glyph.strokes){
   const path=document.createElementNS(NS,'path');path.setAttribute('d',stroke.d);group.replaceChildren(path);
   // Source transforms are applied in SVG order before character normalization.
   group.setAttribute('transform',(stroke.transforms||[]).join(' '));const matrix=group.transform.baseVal.consolidate()?.matrix;
   const length=path.getTotalLength(),points=[];
   for(let i=0;i<32;i++){const point=path.getPointAtLength(length*i/31),transformed=matrix?new DOMPoint(point.x,point.y).matrixTransform(matrix):point;points.push([transformed.x,transformed.y])}
   result.push(points);
  }
  return result;
 }
 async function ready(onProgress=()=>{}){
  if(instance)return instance;if(pending)return pending;
  pending=(async()=>{
   const started=performance.now(),templates=[],data=JSON.parse(document.getElementById('recognitionDataset').textContent);
   if(data.schemaVersion!==1||data.sourceCommit!==KanjiLearning.bundle.sources.kanjivg.version)throw Error('Recognition source mismatch');
   for(let i=0;i<data.templates.length;i++){
    const t=data.templates[i],bytes=Uint8Array.from(atob(t.points),c=>c.charCodeAt(0)),lines=[];
    if(bytes.length!==t.strokeCount*data.pointsPerStroke*2)throw Error('Invalid recognition template');
    for(let line=0;line<t.strokeCount;line++){const points=[];for(let p=0;p<data.pointsPerStroke;p++){const at=(line*data.pointsPerStroke+p)*2;points.push([bytes[at]/255,bytes[at+1]/255])}lines.push(points)}
    templates.push({id:t.id,glyphId:t.glyphId,character:t.character,componentEligible:t.componentEligible,features:KanjiRecognition.prepare(lines)});
    if(i%128===0){metrics.progress=i/data.templates.length;onProgress(metrics.progress);await new Promise(resolve=>setTimeout(resolve,0))}
   }
   instance=KanjiRecognition.createEngine(templates);metrics.progress=1;metrics.initializationMs=performance.now()-started;onProgress(1);return instance;
  })().catch(error=>{pending=null;throw error});return pending;
 }
 return {ready,sampleGlyph,metrics,get initialized(){return Boolean(instance)}};
})();
