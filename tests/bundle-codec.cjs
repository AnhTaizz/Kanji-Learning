const fs=require('node:fs'),assert=require('node:assert/strict'),codec=require('../scripts/bundle-codec.js');
const html=fs.readFileSync('Kanji_N5-N1_Workspace.html','utf8'),packed=JSON.parse(html.match(/id="kanjiDataset">(.*?)<\/script>/s)[1]);
assert.equal(packed.encoding,'object-tuples-v1');
assert.deepEqual(codec.decode(packed),JSON.parse(fs.readFileSync('data/kanji.json','utf8')));
assert.throws(()=>codec.decode({encoding:'object-tuples-v1',shapes:[['x']],data:[0]}));
const special=codec.decode({encoding:'object-tuples-v1',shapes:[['__proto__','x']],data:[0,'kept',[-1,1,null,'text']]});
assert.equal(Object.getPrototypeOf(special),Object.prototype);assert(Object.hasOwn(special,'__proto__'));assert.equal(special.__proto__,'kept');assert.deepEqual(special.x,[1,null,'text']);
console.log('PASS: JS decoded runtime is deeply equal to every canonical field, including graph/evidence; safe property decoding.');
