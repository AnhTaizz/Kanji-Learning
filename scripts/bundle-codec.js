'use strict';
const KanjiBundleCodec={decode(packed){
 if(packed.encoding!=='object-tuples-v1')return packed;
 const templates=packed.shapes.map(keys=>JSON.parse('{'+keys.map(key=>JSON.stringify(key)+':null').join(',')+'}'));
 function visit(value){
  if(!Array.isArray(value))return value;
  if(value[0]===-1)return value.slice(1).map(visit);
  const keys=packed.shapes[value[0]];
  if(!keys||keys.length!==value.length-1)throw Error('Invalid object tuple');
  const result={...templates[value[0]]};keys.forEach((key,i)=>{result[key]=visit(value[i+1])});return result;
 }
 return visit(packed.data);
}};
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiBundleCodec;
