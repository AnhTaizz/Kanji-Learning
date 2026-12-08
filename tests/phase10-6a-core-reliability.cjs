'use strict';
const assert=require('node:assert/strict');
const S=require('../scripts/practice-store');
const P=require('../scripts/practice-engine');
const catalog=P.create(require('../data/kanji.json'),require('../data/practice-curated.json'));

const results=[];
function test(name,fn){
 try{fn();results.push({name,status:'PASS'});console.log('PASS '+name)}
 catch(e){results.push({name,status:'FAIL',error:e.message});console.error('FAIL '+name+': '+e.message)}
}

const meaningCards=catalog.list({types:['kanji-meaning'],levels:['N5']});
const cA=meaningCards[0],cB=meaningCards[1],cC=meaningCards[2],cX=meaningCards[3];
const cOutside1=meaningCards[4],cOutside2=meaningCards[5];

function harness(initial){
 let memory=initial;
 let now=Date.UTC(2026,11,8,9,0,0);
 let seq=0;
 const s=S.create({
  catalog,
  read:()=>memory,
  write:v=>{memory=v},
  clock:()=>now,
  id:()=>`t106a-${++seq}`
 });
 return {
  s,
  get data(){return memory},
  set data(v){memory=v},
  get now(){return now},
  set now(v){now=v}
 };
}

function seedDueCard(h,card,dueOffsetMs=-60000){
 const seedNow=h.now-86400000;
 h.s.start({cardIds:new Set([card.id])},true);
 h.s.draft({revealed:true,mode:'recall',outcome:'correct',activeMs:500});
 h.s.rate(3,h.s.token());
 h.s.replace({...h.data,session:null,cards:{...h.data.cards,[card.key]:{...h.data.cards[card.key],schedule:{...h.data.cards[card.key].schedule,due:new Date(seedNow+dueOffsetMs).toISOString()}}}});
 // Fix event/card consistency check via valid direct store manipulation: instead, advance clock past real FSRS due!
}

function createHarnessWithDueCards(dueCards){
 let memory;
 let now=Date.UTC(2026,11,1,9,0,0);
 let seq=0;
 const s=S.create({catalog,read:()=>memory,write:v=>{memory=v},clock:()=>now,id:()=>`seed-${++seq}`});
 if(dueCards.length){
  s.start({cardIds:new Set(dueCards.map(c=>c.id)),orderIds:dueCards.map(c=>c.id)},true);
  for(const c of dueCards){
   assert.equal(s.current().id,c.id);
   s.draft({revealed:true,mode:'recall',outcome:'correct',activeMs:300});
   s.rate(1,s.token()); // Again -> due very soon
  }
  s.replace({...memory,session:null});
  // Advance 2 hours so all seeded cards are overdue
  now+=2*3600000;
 }
 const h={
  s,
  get data(){return memory},
  set data(v){memory=v},
  get now(){return now},
  set now(v){now=v}
 };
 return h;
}

function assertInvariants(h){
 const st=h.data;
 assert.deepEqual(S.validate(st),st);
 const packed=S.pack(st);
 assert.deepEqual(S.validate(packed),st);
 if(st.session){
  assert.equal(st.session.completed+st.session.skipped,st.session.index);
 }
 assert.doesNotThrow(()=>S.merge(st,st));
}

// ===== F-08: Planned Session Membership =====
test('F-08.1 Planned session refreshDue does not pull outside-plan due cards',()=>{
 const h=createHarnessWithDueCards([cOutside1,cOutside2]);
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id],plan:{maxNewKanji:3,maxNewCards:10,knownIds:[]}},true);
 const beforeQueue=[...h.data.session.queue];
 h.s.refreshDue();
 assert.deepEqual(h.data.session.queue,beforeQueue);
 assert(!h.data.session.queue.includes(cOutside1.key));
 assert(!h.data.session.queue.includes(cOutside2.key));
 assertInvariants(h);
});

test('F-08.2 Planned session refreshDue reinserts planned card rated Again while excluding outside-plan due cards',()=>{
 const h=createHarnessWithDueCards([cOutside1,cOutside2]);
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id],plan:{maxNewKanji:3,maxNewCards:10,knownIds:[]}},true);
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token()); // A rated Again
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue();
 assert(h.data.session.queue.filter(k=>k===cA.key).length===2,'Expected planned card cA reinserted');
 assert(!h.data.session.queue.includes(cOutside1.key));
 assert(!h.data.session.queue.includes(cOutside2.key));
 assertInvariants(h);
});

test('F-08.3 Repeated refreshDue calls inside planned session are idempotent',()=>{
 const h=createHarnessWithDueCards([cOutside1]);
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id],plan:{maxNewKanji:3,maxNewCards:10,knownIds:[]}},true);
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token());
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue();
 const afterFirst=[...h.data.session.queue];
 h.s.refreshDue();
 h.s.refreshDue();
 assert.deepEqual(h.data.session.queue,afterFirst);
 assertInvariants(h);
});

test('F-08.4 Paused planned session makes zero queue mutations on refreshDue',()=>{
 const h=createHarnessWithDueCards([cOutside1]);
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id],plan:{maxNewKanji:3,maxNewCards:10,knownIds:[]}},true);
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token());
 h.s.pause(true);
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 const before=[...h.data.session.queue];
 h.s.refreshDue();
 assert.deepEqual(h.data.session.queue,before);
 assertInvariants(h);
});

test('F-08.5 Non-planned session with explicit filters respects filter scope in refreshDue',()=>{
 const cN4=catalog.list({types:['kanji-meaning'],levels:['N4']})[0];
 const h=createHarnessWithDueCards([cOutside1,cN4]);
 h.s.start({cardIds:new Set([cA.id,cOutside1.id]),levels:['N5'],types:['kanji-meaning']},true);
 // Wait until cN4 (already overdue) vs cOutside1 (already in queue at index 0) -> rate cOutside1 Again
 const dueAtStart=h.s.current();
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token());
 h.now=Date.parse(h.data.cards[dueAtStart.key].schedule.due)+1000;
 h.s.refreshDue();
 assert(!h.data.session.queue.includes(cN4.key),'N4 card outside N5+cardIds scope must not be pulled');
 assertInvariants(h);
});

test('F-08.6 Non-planned session with empty scope pulls globally due cards into active session',()=>{
 const h=createHarnessWithDueCards([cOutside1]);
 // Move clock back before cOutside1 due so we can start empty-scope session with cA first
 const cOutsideDue=Date.parse(h.data.cards[cOutside1.key].schedule.due);
 // Make cOutside1 temporarily not due by setting clock slightly earlier? Clock cannot go backwards past last event, so start empty-scope free session excluding cOutside1 initially? No: start cOutside1 is due, wait: create two cards, rate cA Good (days later), cB Again (1 min), start {} -> starts cB; Wait: let's test global empty scope by seeding cB due in 5 min, cOutside1 due in 2 min:
 const h2=harness();
 h2.s.start({cardIds:new Set([cA.id,cOutside1.id])},true);
 // Rate cA Again (due +1m), cOutside1 Again (due +1m later); actually cA is rated at t0, cOutside1 rated later -> cA due earlier!
 h2.s.draft({revealed:true});h2.s.rate(1,h2.s.token()); // cA due ~t0+60s
 h2.now+=120000; // cA is now due, cOutside1 is new
 h2.s.draft({revealed:true});h2.s.rate(4,h2.s.token()); // cOutside1 rated Easy (due days later)
 h2.s.replace({...h2.data,session:null});
 // Rate cB Good? No, start empty scope {} when cA is due -> queue=[cA]. Rate cA Again, advance to cA due, cOutside1 NOT due -> or test cOutside1 becomes due in open {} session:
 // Let's seed cOutside1 with Hard (+few min) and start {} session with only cB (new):
 const h3=harness();
 h3.s.start({cardIds:new Set([cOutside1.id])},true);
 h3.s.draft({revealed:true});h3.s.rate(1,h3.s.token()); // cOutside1 due ~ +60s
 const tDue=Date.parse(h3.data.cards[cOutside1.key].schedule.due);
 h3.s.replace({...h3.data,session:null});
 // Start non-planned empty scope {} session with includeNew=true BEFORE tDue -> cOutside1 is NOT due yet and already has card state, so queue contains new cards; advance past tDue -> refreshDue pulls cOutside1!
 h3.s.start({},true);
 assert(!h3.data.session.queue.includes(cOutside1.key));
 h3.now=tDue+1000;
 h3.s.refreshDue();
 assert(h3.data.session.queue.includes(cOutside1.key),'Empty scope session should still pull newly due cards');
 assertInvariants(h3);
});

test('F-08.7 Legacy planned session lacking scope.cardIds derives membership from queue',()=>{
 const h=createHarnessWithDueCards([cOutside1,cOutside2]);
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id],plan:{maxNewKanji:3,maxNewCards:10,knownIds:[]}},true);
 // Simulate legacy persisted session that has q.plan but no q.scope (or q.scope={})
 const legacySession={...h.data.session};delete legacySession.scope;
 h.s.replace({...h.data,session:legacySession});
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token());
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue();
 assert(h.data.session.queue.filter(k=>k===cA.key).length===2);
 assert(!h.data.session.queue.includes(cOutside1.key));
 assert(!h.data.session.queue.includes(cOutside2.key));
 assertInvariants(h);
});

test('F-08.8 Planned session near 200-card cap never exceeds 200 and passes validate',()=>{
 const h=createHarnessWithDueCards([cOutside1]);
 const poolIds=catalog.list({types:['kanji-meaning']}).slice(10,210).map(c=>c.id);
 h.now+=86400000;
 h.s.configure({newPerDay:200});
 h.s.start({cardIds:new Set(poolIds),orderIds:poolIds,plan:{maxNewKanji:30,maxNewCards:200,knownIds:[]}},true);
 assert.equal(h.data.session.queue.length,200);
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token());
 h.now+=10*60000;
 h.s.refreshDue();
 assert(h.data.session.queue.length<=200);
 assert(!h.data.session.queue.includes(cOutside1.key));
 assertInvariants(h);
});

// ===== F-09: undo() + refreshDue() Deduplication & skippedKeys Restoration =====
test('F-09.1 Single-card Again -> refreshDue -> undo removes duplicate and finishes cleanly on rerate',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id])},true);
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token());
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue();
 assert.equal(h.data.session.queue.length,2);
 h.s.undo();
 assert.deepEqual(h.data.session.queue,[cA.key]);
 assert.equal(h.data.session.index,0);
 assert.equal(h.data.cards[cA.key],undefined);
 h.s.draft({revealed:true});
 h.s.rate(3,h.s.token());
 assert.equal(h.data.session.index,1);
 assert.equal(h.data.session.queue.length,1);
 assertInvariants(h);
});

test('F-09.2 Multi-card [A,B,C]: A Again -> refreshDue inserts A -> undo removes inserted A copy',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id,cC.id]),orderIds:[cA.id,cB.id,cC.id]},true);
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cC.key]);
 h.s.draft({revealed:true});
 h.s.rate(1,h.s.token()); // index now 1 (B)
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue(); // splices A at index 2 -> [A, B, A, C]
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cA.key,cC.key]);
 h.s.undo();
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cC.key]);
 assert.equal(h.data.session.index,0);
 h.s.draft({revealed:true});
 h.s.rate(3,h.s.token());
 assert.equal(h.s.current().key,cB.key);
 assertInvariants(h);
});

test('F-09.3 Multi-card A rated Again twice: undoing 2nd Again keeps earlier index 0 and index 2 occurrences',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id]},true);
 h.s.draft({revealed:true});h.s.rate(1,h.s.token()); // index=1
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue(); // [A, B, A], index=1 (B)
 h.s.draft({revealed:true});h.s.rate(3,h.s.token()); // index=2 (A)
 h.s.draft({revealed:true});h.s.rate(1,h.s.token()); // index=3, queue=[A, B, A]
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue(); // [A, B, A, A], index=3
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cA.key,cA.key]);
 h.s.undo(); // undoes 2nd A review at sessionIndex=2
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cA.key]);
 assert.equal(h.data.session.index,2);
 assertInvariants(h);
});

test('F-09.4 Undoing B preserves other card A relearning copy at index 2',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id]},true);
 h.s.draft({revealed:true});h.s.rate(1,h.s.token()); // A -> index 1
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue(); // [A, B, A]
 h.s.draft({revealed:true});h.s.rate(3,h.s.token()); // B -> index 2
 h.s.undo(); // undoes B at index 1
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cA.key]);
 assert.equal(h.data.session.index,1);
 assertInvariants(h);
});

test('F-09.5 Undo rewinding past skipped card removes it from skippedKeys so later Again + refreshDue works',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id,cC.id]),orderIds:[cA.id,cB.id,cC.id]},true);
 h.s.draft({revealed:true});h.s.rate(3,h.s.token()); // A Good -> index 1
 h.s.skip(); // skips B -> index 2, skippedKeys=[B]
 assert.deepEqual(h.data.session.skippedKeys,[cB.key]);
 h.s.undo(); // rewinds to A (index 0)
 assert.equal(h.data.session.index,0);
 assert.equal(h.data.session.skipped,0);
 assert.deepEqual(h.data.session.skippedKeys,[]);
 // Now rate A Good, B Again -> advance clock -> B can be reinserted!
 h.s.draft({revealed:true});h.s.rate(3,h.s.token());
 h.s.draft({revealed:true});h.s.rate(1,h.s.token());
 h.now=Date.parse(h.data.cards[cB.key].schedule.due)+1000;
 h.s.refreshDue();
 assert(h.data.session.queue.filter(k=>k===cB.key).length===2,'B must be eligible after skippedKeys rewind');
 assertInvariants(h);
});

test('F-09.6 Skip X before reviewed A, then skip B after A -> undo keeps X in skippedKeys and removes B',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cX.id,cA.id,cB.id,cC.id]),orderIds:[cX.id,cA.id,cB.id,cC.id]},true);
 h.s.skip(); // skip X at index 0 -> index 1
 h.s.draft({revealed:true});h.s.rate(3,h.s.token()); // rate A at index 1 -> index 2
 h.s.skip(); // skip B at index 2 -> index 3
 assert.deepEqual(h.data.session.skippedKeys,[cX.key,cB.key]);
 h.s.undo(); // undo A at sessionIndex=1
 assert.equal(h.data.session.index,1);
 assert.equal(h.data.session.skipped,1);
 assert.equal(h.data.session.completed,0);
 assert.deepEqual(h.data.session.skippedKeys,[cX.key]);
 assertInvariants(h);
});

test('F-09.7 Rate A Again -> refreshDue inserts A -> skip B and skip duplicate A -> undo clears both skippedKeys and duplicate A',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id,cC.id]),orderIds:[cA.id,cB.id,cC.id]},true);
 h.s.draft({revealed:true});h.s.rate(1,h.s.token()); // A at 0 -> index 1
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue(); // [A, B, A, C]
 h.s.skip(); // skip B at index 1 -> index 2
 h.s.skip(); // skip duplicate A at index 2 -> index 3
 h.s.undo(); // undo A at sessionIndex=0
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cC.key]);
 assert.deepEqual(h.data.session.skippedKeys,[]);
 assert.equal(h.data.session.skipped,0);
 assert.equal(h.data.session.completed,0);
 assert.equal(h.data.session.index,0);
 assertInvariants(h);
});

test('F-09.8 Immediate refreshDue right after undo does not reinsert current card',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id]},true);
 h.s.draft({revealed:true});h.s.rate(1,h.s.token());
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue();
 h.s.undo();
 h.s.refreshDue();
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key]);
 assertInvariants(h);
});

test('F-09.9 Replay invariants hold across interleaved rate/refreshDue/skip/undo/rerate',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id,cC.id]),orderIds:[cA.id,cB.id,cC.id]},true);
 h.s.draft({revealed:true});h.s.rate(1,h.s.token());
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue();
 h.s.skip();
 h.s.undo();
 assertInvariants(h);
 h.s.draft({revealed:true});h.s.rate(4,h.s.token());
 h.s.draft({revealed:true});h.s.rate(3,h.s.token());
 h.s.draft({revealed:true});h.s.rate(3,h.s.token());
 assert.equal(S.effective(h.data).length,3);
 assertInvariants(h);
});

test('F-08.9 Resumed planned session after reload preserves scope and contaminated legacy queue keeps existing entry without pulling other outside cards',()=>{
 const h=createHarnessWithDueCards([cOutside1,cOutside2]);
 h.s.start({cardIds:new Set([cA.id,cB.id]),orderIds:[cA.id,cB.id],plan:{maxNewKanji:3,maxNewCards:10,knownIds:[]}},true);
 const reloaded=harness(S.validate(JSON.parse(JSON.stringify(S.pack(h.data)))));
 reloaded.now=h.now+1000;
 reloaded.s.refreshDue();
 assert.deepEqual(reloaded.data.session.queue,[cA.key,cB.key]);
 assert(!reloaded.data.session.queue.includes(cOutside1.key));
 // Historically contaminated queue still carrying explicit scope.cardIds keeps cOutside1 in queue without pulling cOutside2
 h.s.replace({...h.data,session:{...h.data.session,queue:[cA.key,cOutside1.key,cB.key]}});
 h.s.refreshDue();
 assert.deepEqual(h.data.session.queue,[cA.key,cOutside1.key,cB.key]);
 assert(!h.data.session.queue.includes(cOutside2.key));
 assertInvariants(h);
});

test('F-09.10 Independent relearning A & B with repeated undo, intervening skip, and reload/replay',()=>{
 const h=harness();
 h.s.start({cardIds:new Set([cA.id,cB.id,cC.id]),orderIds:[cA.id,cB.id,cC.id]},true);
 h.s.draft({revealed:true});h.s.rate(1,h.s.token()); // A@0 -> idx 1
 h.now=Date.parse(h.data.cards[cA.key].schedule.due)+1000;
 h.s.refreshDue(); // [A, B, A, C]
 h.s.draft({revealed:true});h.s.rate(1,h.s.token()); // B@1 -> idx 2 (A)
 h.now=Date.parse(h.data.cards[cB.key].schedule.due)+1000;
 h.s.refreshDue(); // [A, B, A, B, C]
 h.s.undo(); // undoes B -> removes B@3, preserves A@2
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cA.key,cC.key]);
 assert.equal(h.data.session.index,1);
 assert.equal(h.data.cards[cB.key],undefined);
 assert(h.data.cards[cA.key]!==undefined);
 h.s.undo(); // repeated undo -> undoes A -> removes A@2
 assert.deepEqual(h.data.session.queue,[cA.key,cB.key,cC.key]);
 assert.equal(h.data.session.index,0);
 assert.equal(h.data.cards[cA.key],undefined);
 // Also verify repeated undo across intervening skip
 h.s.draft({revealed:true});h.s.rate(3,h.s.token()); // A@0 -> idx 1
 h.s.skip(); // skip B@1 -> idx 2
 h.s.draft({revealed:true});h.s.rate(3,h.s.token()); // C@2 -> idx 3
 h.s.undo(); // undo C -> B stays skipped
 assert.deepEqual(h.data.session.skippedKeys,[cB.key]);
 assert.equal(h.data.session.skipped,1);
 h.s.undo(); // undo A -> rewinds past B, clears B from skippedKeys
 assert.deepEqual(h.data.session.skippedKeys,[]);
 assert.equal(h.data.session.skipped,0);
 assert.equal(h.data.session.index,0);
 const reloaded=S.validate(JSON.parse(JSON.stringify(S.pack(h.data))));
 assert.deepEqual(reloaded,h.data);
 assertInvariants(h);
});

const fs=require('node:fs');
const dir=process.env.KANJI_EVIDENCE||'docs/evidence/phase10.6a';
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(dir+'/core-reliability-results.json',JSON.stringify({results,summary:{pass:results.filter(r=>r.status==='PASS').length,fail:results.filter(r=>r.status==='FAIL').length}},null,2)+'\n');
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
