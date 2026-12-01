'use strict';
const KanjiBundleCodec={encode(input){
 const counts=new Map(),ancestors=new Set(),encoder=new TextEncoder();
 function count(value){
  if(typeof value==='string'){counts.set(value,(counts.get(value)||0)+1);return}
  if(value===null||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return;
  if(typeof value!=='object'||ancestors.has(value)||!Array.isArray(value)&&Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw Error('Codec accepts finite JSON values without cycles');
  ancestors.add(value);for(const item of Array.isArray(value)?value:Object.values(value))count(item);ancestors.delete(value);
 }
 count(input);const strings=[...counts].filter(([s,n])=>(n-1)*encoder.encode(JSON.stringify(s)).length>12*n+8).map(([s])=>s),stringIndex=new Map(strings.map((s,i)=>[s,i])),shapes=[],shapeIndex=new Map();
 function visit(value){
  if(typeof value==='string')return stringIndex.has(value)?[-2,stringIndex.get(value)]:value;
  if(value===null||typeof value!=='object')return value;
  if(Array.isArray(value))return [-1,...value.map(visit)];
  const keys=Object.keys(value),key=JSON.stringify(keys);if(!shapeIndex.has(key)){shapeIndex.set(key,shapes.length);shapes.push(keys)}
  return [shapeIndex.get(key),...keys.map(k=>visit(value[k]))];
 }
 return {encoding:'object-tuples-strings-v2',shapes,strings,data:visit(input)};
},decode(packed){
 if(!['object-tuples-v1','object-tuples-strings-v2'].includes(packed.encoding))return packed;
 const templates=packed.shapes.map(keys=>JSON.parse('{'+keys.map(key=>JSON.stringify(key)+':null').join(',')+'}'));
 function visit(value){
  if(!Array.isArray(value))return value;
  if(value[0]===-2){if(value.length!==2||!Number.isInteger(value[1])||value[1]<0||value[1]>=packed.strings?.length||typeof packed.strings?.[value[1]]!=='string')throw Error('Invalid string reference');return packed.strings[value[1]]}
  if(value[0]===-1)return value.slice(1).map(visit);
  const keys=packed.shapes[value[0]];
  if(!keys||keys.length!==value.length-1)throw Error('Invalid object tuple');
  const result={...templates[value[0]]};keys.forEach((key,i)=>{result[key]=visit(value[i+1])});return result;
 }
 return visit(packed.data);
}};
if(typeof module!=='undefined'&&module.exports)module.exports=KanjiBundleCodec;
