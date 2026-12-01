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
   const started=performance.now(),graph=KanjiLearning.graph,templates=[],glyphs=[...graph.glyphs.values()];
   for(let i=0;i<glyphs.length;i++){
    const glyph=glyphs[i];templates.push({id:glyph.rootNodeId,glyphId:glyph.id,character:glyph.character,componentEligible:graph.lookup(glyph.rootNodeId).total>0,features:KanjiRecognition.prepare(sampleGlyph(glyph))});
    if(i%32===0){metrics.progress=i/glyphs.length;onProgress(metrics.progress);await new Promise(resolve=>setTimeout(resolve,0))}
   }
   instance=KanjiRecognition.createEngine(templates);metrics.progress=1;metrics.initializationMs=performance.now()-started;onProgress(1);return instance;
  })().catch(error=>{pending=null;throw error});return pending;
 }
 return {ready,sampleGlyph,metrics,get initialized(){return Boolean(instance)}};
})();
