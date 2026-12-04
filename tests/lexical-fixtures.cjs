'use strict';
// Missing-data behavior must stay covered after production translations reach 100%.
// These fixtures only affect cloned API data or an isolated Playwright page cache.
function missingBundle(bundle){
 const fixture=structuredClone(bundle),entry=fixture.lexicon.entries.find(e=>e.combinations.some(c=>c.spelling.includes('化')));
 if(!entry)throw Error('Missing source-backed lexical fixture');
 for(const sense of entry.senses)sense.meaningVi=[];
 return {bundle:fixture,formId:entry.combinations[0].id};
}
async function withMissingWord(page,check){
 const id=await page.evaluate(()=>{
  const row=KanjiLexiconUI.engine.search({query:'化',limit:1}).rows[0];
  if(!row||window.lexicalGapFixture)throw Error('Invalid isolated gap fixture');
  window.lexicalGapFixture={row,meaningVi:row.meaningVi,senses:row.senses};
  row.meaningVi=[];row.senses=row.senses.map(s=>({...s,meaningVi:[]}));
  return row.form.id;
 });
 try{return await check(id)}finally{
  await page.evaluate(()=>{const f=window.lexicalGapFixture;f.row.meaningVi=f.meaningVi;f.row.senses=f.senses;delete window.lexicalGapFixture;KanjiLexiconUI.openWord(f.row.form.id)});
 }
}
module.exports={missingBundle,withMissingWord};
