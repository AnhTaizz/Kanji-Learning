'use strict';
const KanjiBundleCodec={decode(packed){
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
