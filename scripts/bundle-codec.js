'use strict';
const KanjiBundleCodec={decode(packed){
 if(packed.encoding!=='object-tuples-v1')return packed;
 function visit(value){
  if(!Array.isArray(value))return value;
  if(value[0]===-1)return value.slice(1).map(visit);
  const keys=packed.shapes[value[0]];
  if(!keys||keys.length!==value.length-1)throw Error('Invalid object tuple');
  const result={};keys.forEach((key,i)=>{const decoded=visit(value[i+1]);if(key==='__proto__')Object.defineProperty(result,key,{value:decoded,writable:true,enumerable:true,configurable:true});else result[key]=decoded});return result;
 }
 return visit(packed.data);
}};
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiBundleCodec;
