'use strict';
// Project implementation. Templates derive only from the pinned, attributed KanjiVG paths.
const KanjiRecognition=(()=>{
 const POINTS=12,GRID=8,MAX_STROKES=64;
 function resample(points,count=POINTS){
  const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const total=lengths.at(-1),output=new Float32Array(count*2);let index=1;
  for(let i=0;i<count;i++){const distance=total*i/(count-1);while(index<lengths.length-1&&lengths[index]<distance)index++;const previous=Math.max(0,index-1),span=lengths[index]-lengths[previous],t=span?(distance-lengths[previous])/span:0;output[i*2]=points[previous][0]+t*(points[index][0]-points[previous][0]);output[i*2+1]=points[previous][1]+t*(points[index][1]-points[previous][1])}
  return output;
 }
 function prepare(strokes){
  if(!Array.isArray(strokes)||!strokes.length)return null;
  if(strokes.length>MAX_STROKES)throw Error('Tối đa 64 nét cho một lần tra cứu.');
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const stroke of strokes){if(!Array.isArray(stroke)||stroke.length<2||stroke.length>4096)throw Error('Nét chưa hoàn chỉnh hoặc quá nhiều điểm.');for(const point of stroke){if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))throw Error('Tọa độ nét không hợp lệ.');minX=Math.min(minX,point[0]);maxX=Math.max(maxX,point[0]);minY=Math.min(minY,point[1]);maxY=Math.max(maxY,point[1])}}
  const size=Math.max(maxX-minX,maxY-minY);if(size<1e-6)return null;
  const offsetX=(size-(maxX-minX))/2,offsetY=(size-(maxY-minY))/2;
  const lines=strokes.map(stroke=>resample(stroke.map(([x,y])=>[(x-minX+offsetX)/size,(y-minY+offsetY)/size]))),histogram=new Float32Array(GRID*GRID);
  // Bilinear occupancy: tolerant to small shifts without imposing source stroke order.
  for(const line of lines)for(let i=0;i<line.length;i+=2){const x=line[i]*(GRID-1),y=line[i+1]*(GRID-1),a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b;for(let dx=0;dx<=1;dx++)for(let dy=0;dy<=1;dy++){const ix=Math.min(GRID-1,a+dx),iy=Math.min(GRID-1,b+dy);histogram[iy*GRID+ix]+=(dx?fx:1-fx)*(dy?fy:1-fy)/(POINTS*lines.length)}}
  return {lines,histogram};
 }
 function strokeDistance(a,b){let forward=0,reverse=0;for(let i=0;i<POINTS;i++){const j=POINTS-1-i;forward+=(a[2*i]-b[2*i])**2+(a[2*i+1]-b[2*i+1])**2;reverse+=(a[2*i]-b[2*j])**2+(a[2*i+1]-b[2*j+1])**2}return Math.min(forward,reverse+0.03)/POINTS}
 // Minimum-cost bipartite assignment with dummy strokes; independent of stroke sequence.
 function assignment(cost){
  const n=cost.length,u=new Float64Array(n+1),v=new Float64Array(n+1),p=new Int32Array(n+1),way=new Int32Array(n+1);
  for(let i=1;i<=n;i++){p[0]=i;let j0=0;const min=new Float64Array(n+1).fill(Infinity),used=new Uint8Array(n+1);
   do{used[j0]=1;const i0=p[j0];let delta=Infinity,j1=0;for(let j=1;j<=n;j++)if(!used[j]){const current=cost[i0-1][j-1]-u[i0]-v[j];if(current<min[j]){min[j]=current;way[j]=j0}if(min[j]<delta){delta=min[j];j1=j}}for(let j=0;j<=n;j++){if(used[j]){u[p[j]]+=delta;v[j]-=delta}else min[j]-=delta}j0=j1}while(p[j0]!==0);
   do{const j1=way[j0];p[j0]=p[j1];j0=j1}while(j0!==0);
  }
  return -v[0]/n;
 }
 function fineDistance(a,b){const n=Math.max(a.lines.length,b.lines.length),cost=Array.from({length:n},(_,i)=>Float64Array.from({length:n},(_,j)=>i<a.lines.length&&j<b.lines.length?strokeDistance(a.lines[i],b.lines[j]):0.22));return assignment(cost)}
 function coarseDistance(a,b){let difference=0;for(let i=0;i<a.histogram.length;i++)difference+=Math.abs(a.histogram[i]-b.histogram[i]);return difference+0.7*Math.abs(a.lines.length-b.lines.length)/Math.max(a.lines.length,b.lines.length)}
 function createEngine(templates){
  const references=templates.map(t=>{const {strokes,...metadata}=t;return {...metadata,features:t.features||prepare(strokes)}}).filter(t=>t.features);
  function rank(strokes,{mode='kanji',topK=10,prefilter=96}={}){
   const started=typeof performance!=='undefined'?performance.now():Date.now(),input=prepare(strokes);if(!input)return {candidates:[],reason:'empty',latencyMs:0};
   const pool=references.filter(t=>mode!=='component'||t.componentEligible),coarse=pool.map(t=>({template:t,coarse:coarseDistance(input,t.features)})).sort((a,b)=>a.coarse-b.coarse||a.template.id.localeCompare(b.template.id)).slice(0,Math.max(10,Math.min(256,prefilter)));
   const candidates=coarse.map(({template:t,coarse})=>({id:t.id,glyphId:t.glyphId,character:t.character,strokeCount:t.features.lines.length,componentEligible:t.componentEligible,distance:fineDistance(input,t.features)+0.06*coarse})).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id)).slice(0,Math.max(10,Math.min(50,topK)));
   return {candidates,latencyMs:(typeof performance!=='undefined'?performance.now():Date.now())-started,poolSize:pool.length,reason:'ranked'};
  }
  const byId=new Map(references.map(t=>[t.id,t]));
  function similar(id,{topK=8}={}){
   const origin=byId.get(id);if(!origin)return [];
   const coarse=references.filter(t=>t.id!==id).map(t=>({template:t,coarse:coarseDistance(origin.features,t.features)})).sort((a,b)=>a.coarse-b.coarse||(a.template.id<b.template.id?-1:a.template.id>b.template.id?1:0)).slice(0,96);
   return coarse.map(({template:t,coarse})=>({id:t.id,glyphId:t.glyphId,character:t.character,distance:fineDistance(origin.features,t.features)+.06*coarse,strokeDifference:t.features.lines.length-origin.features.lines.length,coarseDistance:coarse,type:'algorithmic-shape'})).sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,Math.max(1,Math.min(20,topK)));
  }
  return {rank,similar,coverage:{total:references.length,components:references.filter(t=>t.componentEligible).length},referenceBytes:references.reduce((n,t)=>n+t.features.histogram.byteLength+t.features.lines.reduce((n,line)=>n+line.byteLength,0),0)};
 }
 return {createEngine,prepare,resample,assignment,MAX_STROKES};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiRecognition;
