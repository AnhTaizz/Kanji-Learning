// Seeded synthetic event stream, built in O(n); never writes learner storage.
const S=require('../scripts/practice-store'),F=require('../scripts/vendor/ts-fsrs-5.2.3');
function fixture(n,catalog,seed=1909){const s=S.defaults(),pool=catalog.list({types:['kanji-meaning']}).slice(0,40),f=F.fsrs({enable_fuzz:false,enable_short_term:true});s.settings.timezone='Asia/Bangkok';let now=Date.UTC(2026,0,1);const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<n;i++){const c=pool[Math.floor(rand()*pool.length)],before=s.cards[c.key]||null,rating=rand()<.22?1:rand()<.3?2:rand()<.85?3:4;now+=600000;const at=new Date(now).toISOString(),after={cardId:c.id,contentVersion:c.contentVersion,signature:c.signature,schedule:JSON.parse(JSON.stringify(f.next(before?.schedule||F.createEmptyCard(new Date(now)),new Date(now),rating).card)),updatedAt:at};const e={id:'synthetic:'+i,kind:'review',cardId:c.id,cardKey:c.key,at,timezone:s.settings.timezone,studyDay:S.day(at,s.settings.timezone),rating,mode:i%4===0?'self':'recall',outcome:i%4===0?'unknown':rating===1?'incorrect':'correct',helped:i%11===0,durationMs:8000+Math.floor(rand()*15000),before,after,algorithm:S.ALGORITHM,retention:.9,sessionId:'synthetic:'+Math.floor(i/40),sessionIndex:i%40,input:'Synthetic seeded fixture'};s.events.push(e);s.cards[c.key]=after;
 }return s;
}
module.exports=fixture;
