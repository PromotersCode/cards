// ספריית הסודות — משחק בריחה שיתופי. כל התשובות נבדקות בשרת;
// מצב החדר משותף לכל שחקני השולחן. אין חיוב ברירת מחדל.
const { pick, shuffle, userError } = require('./rng');
const {banks,rescue: rescueBank}=require('./manor-questions');
const LEVELS={easy:{label:'קל',wait:45000},normal:{label:'בינוני',wait:75000},hard:{label:'מאתגר',wait:105000}};
const levelOf=s=>Object.hasOwn(LEVELS,s.difficulty)?s.difficulty:'normal';
// The four stages now form a physical journey. Every player has an independent
// position; the shared mission changes only when its real room challenge is solved.
const ORIGINAL=['map','shelf','letter'];
const IDS=[...ORIGINAL,'words','culture','stars','relic','mechanism'];
const HOTSPOTS=require('./manor-hotspots.json');
const CLUE_SPOTS=require('./manor-clue-spots.json').concat(require('./manor-wing-spots.json'));
const hiddenClues=s=>s.layout>=7;
const remainingSpots=t=>t.spots.filter(spot=>!(t.usedSpots||[]).includes(spot));
const wings=require('./manor-wings');
const extraLocations={"scripts": {"name": "כתבי היד", "next": ["study", "garden"]}, "garden": {"name": "החממה", "next": ["hall2", "scripts"]}, "music": {"name": "חדר המוזיקה", "next": ["upperstudy", "timehall"]}, "timehall": {"name": "חדר השעונים", "next": ["landing", "music"]}};
const extraNames={"scripts": ["כתבי היד", "לשכת הסופרים"], "garden": ["החממה", "גן החורף"], "music": ["חדר המוזיקה", "אולם הנגינה"], "timehall": ["חדר השעונים", "היכל הזמן"]};
const allIds=IDS.concat(Object.keys(extraLocations));
const combos=Object.fromEntries(allIds.map(id=>{const spots=CLUE_SPOTS.filter(h=>h.id===id),out=[];for(let i=0;i<spots.length;i++)for(let j=i+1;j<spots.length;j++)for(let k=j+1;k<spots.length;k++){const set=[spots[i],spots[j],spots[k]];if(set.every((a,n)=>set.slice(n+1).every(b=>Math.hypot(a.x-b.x,a.y-b.y)>a.reach+b.reach+.12)))out.push(set.map(h=>h.spot));}return [id,out];}));
const chooseSpots=(id,rng,prior)=>{const options=combos[id];if(!Array.isArray(prior))return pick(rng,options).slice();const overlap=a=>a.filter(spot=>prior.includes(spot)).length,min=Math.min(...options.map(overlap));return pick(rng,options.filter(a=>overlap(a)===min)).slice();};
const activeSpot=(s,id)=>s.layout>=6&&s.tasks[id]?.spots?HOTSPOTS.find(h=>h.spot===s.tasks[id].spots[s.tasks[id].index]):null;
const access=(s,idx,id)=>{if(!(s.layout>=6))return true;const a=s.spotAccess?.[idx],t=s.tasks[id];return hiddenClues(s)?!!a&&a.token===token(id,t)&&remainingSpots(t).includes(a.spot):a===token(id,t);};
const ids=s=>s.route||IDS.filter(id=>Object.hasOwn(s.tasks,id));
const expanded=s=>s.layout>=5;
const CODE_ORDER=['shelf','map','letter','words','culture','stars','relic','mechanism'];
const codeOrder=s=>s.route||CODE_ORDER.filter(id=>Object.hasOwn(s.tasks,id)); // keep the first release's chest code convention
const LOCATIONS={
  hall1:{name:'מבואת הווילה',next:['library','maproom','hall2']},
  hall2:{name:'המסדרון הפנימי',next:['study','hall1','stairs']},
  stairs:{name:'גרם המדרגות הגדול',next:['hall2','landing']},
  landing:{name:'גלריית הקומה השנייה',next:['stairs','upperstudy','salon','stairs2']},
  stairs2:{name:'מדרגות הקומה השלישית',next:['landing','landing2']},
  landing2:{name:'גלריית הקומה השלישית',next:['stairs2','observatory','relicroom','workshop']},
  observatory:{name:'מצפה הכוכבים',next:['landing2']},
  relicroom:{name:'חדר העתיקות',next:['landing2']},
  workshop:{name:'סדנת ההמצאות',next:['landing2']},
  upperstudy:{name:'חדר המכתבים העליון',next:['landing']},
  salon:{name:'טרקלין האורחים',next:['landing']},
  library:{name:'ספריית הסודות',next:['hall1']},
  maproom:{name:'חדר ארץ ישראל',next:['hall1']},
  study:{name:'חדר העבודה בקומת הכניסה',next:['hall2']},
};
Object.assign(LOCATIONS,extraLocations);
const extensions=Object.fromEntries(Object.entries(extraLocations).map(([room,{next}])=>[next[0],room]));
const exits=(s,loc)=>s.route?LOCATIONS[loc].next.concat(extensions[loc]||[]):LOCATIONS[loc].next.filter(k=>expanded(s)||!['stairs2','landing2','observatory','relicroom','workshop'].includes(k));
const TARGET={...Object.fromEntries(Object.keys(extraLocations).map(room=>[room,{room}])),
  words:{room:'study',title:'מצאו את חדר הלשון',clue:'חפשו את חדר העבודה בקומת הכניסה, ובו שולחן כתיבה וארון מסמכים.'},
  culture:{room:'salon',title:'מצאו את חדר התרבות',clue:'חפשו את טרקלין האורחים בקומה השנייה, ובו ספות ושולחן נמוך.'},
  stars:{room:'observatory',title:'מצאו את מצפה הכוכבים',clue:'עלו במדרגות לקומה השלישית. חפשו חדר ובו טלסקופ פליז ומפת כוכבים. בדקו את הטלסקופ.'},
  relic:{room:'relicroom',title:'מצאו את חדר העתיקות',clue:'בקומה השלישית יש חדר ובו כלי חרס ומעמדי תצוגה. בדקו את האמפורה על כן האבן.'},
  mechanism:{room:'workshop',title:'מצאו את סדנת ההמצאות',clue:'חפשו חדר ובו שולחן עבודה, גלגלי שיניים ושרטוטים. בדקו את המנגנון שעל השולחן.'},
  map:{room:'maproom', title:'מצאו את חדר ארץ ישראל', clue:'חפשו את החדר שבו מפה גדולה וגלובוס. רק כשתיכנסו אליו תוכלו לגלות את החידה על המפה.'},
  shelf:{room:'library',title:'מצאו את ספריית הסודות',clue:'כעת צריך להגיע לחדר המלא במדפי ספרים. חפשו את הספר שעליו מחכה הרמז הבא.'},
  letter:{room:'study',title:'מצאו את חדר המכתבים',clue:'חפשו חדר עמוק יותר בווילה, שבו ארון מגירות, מכתבים ושולחן כתיבה. הרמז מחכה על השולחן.'},
  chest:{room:'library',title:'חזרו לספרייה ופתחו את התיבה',clue:'שלוש הספרות נאספו. זכרו היכן נראתה התיבה, חזרו לאותו חדר וחברו את הקוד.'},
};
const ROOM_NAMES={
 observatory:['מצפה הכוכבים','חדר השמיים','היכל האור','מעבדת החלל'],
 relicroom:['חדר העתיקות','גלריית המורשת','אוצרות הזמן','היכל הממצאים'],
 workshop:['סדנת ההמצאות','חדר המנגנונים','בית המלאכה','מעבדת הממציאים'],
 stairs2:['מעלות הקומה השלישית','מדרגות האגף הצפוני','גרם המדרגות העליון'],
 landing2:['גלריית הקומה השלישית','גלריית האוצרות','המסדרון העליון'],
 maproom:['חדר ארץ ישראל','היכל המפות','חדר המסעות','אולם האופקים'],
 library:['ספריית הסודות','ארכיון החכמים','היכל הספרים','ספריית הדורות'],
 upperstudy:['חדר המכתבים העליון','לשכת הצפנים','חדר כתבי היד','לשכת הסודות'],
 study:['חדר העבודה','לשכת הסופר','חדר הרשומות','חדר היומנים'],
 salon:['טרקלין האורחים','טרקלין החלונות','טרקלין האחוזה','חדר האירוח'],
 hall1:['מבואת הווילה','אולם הכניסה','המבואה הגדולה'],
 hall2:['המסדרון הפנימי','מעבר האחוזה','מסדרון האגף'],
 landing:['גלריית הקומה השנייה','גלריית התמונות','מבואת הקומה השנייה'],
 stairs:['גרם המדרגות הגדול','המדרגות המרכזיות','מעלות האחוזה'],
};
const roomName=(s,id)=>s.roomNames?.[id]||LOCATIONS[id].name;
const POINTS={easy:100,normal:150,hard:200};
const question=(t)=>t.questions?t.questions[Math.min(t.index,t.questions.length-1)]:t;
const count=(t)=>t.questions?t.questions.length:1;
const done=(t)=>t.solved?count(t):(t.index||0);
const token=(id,t)=>id+':'+done(t);
const award=(s,idx,points)=>{if(s.scores)s.scores[idx]=Math.max(0,s.scores[idx]+points);};
const names={map:'המפה',shelf:'הספר',letter:'המכתב'};
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const mission=s=>ids(s).find(id=>!s.tasks[id].solved)||'chest';
const position=(s,idx)=>Object.hasOwn(LOCATIONS,s.positions?.[idx])?s.positions[idx]:'hall1';
const target=(s,id)=>{
 const t=id==='letter'&&s.layout>=4?{room:'upperstudy',title:'מצאו את חדר המכתבים בקומה העליונה',clue:'עלו בגרם המדרגות הגדול, חפשו בין הכניסות שבגלריה את חדר השולחן והמגירות. המכתב מחכה על שולחן הכתיבה.'}:TARGET[id];
 if(!s.roomNames)return t;
 if(hiddenClues(s)){const floor=['stars','relic','mechanism'].includes(id)?'קומה שלישית':['letter','culture','music','timehall'].includes(id)?'קומה שנייה':'קומת הכניסה';return {room:t.room,title:id==='chest'?'חזרו אל '+roomName(s,t.room)+' ופתחו את התיבה':'מצאו את '+roomName(s,t.room),clue:id==='chest'?'הקוד הושלם! חזרו אל תיבת הסודות בספרייה.':'חפשו את '+roomName(s,t.room)+' ('+floor+').',...(id!=='chest'?{questionId:token(id,s.tasks[id])}:{})};}
 if(s.layout>=6){const spot=activeSpot(s,id);return {...t,title:id==='chest'?'חזרו אל '+roomName(s,t.room)+' ופתחו את התיבה':'מצאו את '+roomName(s,t.room),clue:id==='chest'?'הקוד הושלם! חזרו אל תיבת הסודות בספרייה.':('חפשו את '+roomName(s,t.room)+' ('+(['stars','relic','mechanism'].includes(id)?'קומה שלישית':['letter','culture','music','timehall'].includes(id)?'קומה שנייה':'קומת הכניסה')+'). '+(spot?'החפץ הבא: '+spot.label+'. התקרבו אליו ובדקו אותו.':t.clue)),...(spot?{spot:spot.spot,spotLabel:spot.label,questionId:token(id,s.tasks[id]),spotPosition:{x:spot.x,y:spot.y}}:{})};}
 return {...t,clue:id==='chest'&&expanded(s)?'שש הספרות נאספו! רדו בשני גרמי המדרגות אל ספריית הסודות וחזרו לתיבה.':t.clue,title:id==='chest'?'חזרו אל '+roomName(s,t.room)+' ופתחו את התיבה':'מצאו את '+roomName(s,t.room)+(id==='letter'&&s.layout>=4?' בקומה השנייה':['stars','relic','mechanism'].includes(id)?' בקומה השלישית':'')};
};
const discoveredRooms=['library','maproom','study','upperstudy','salon','observatory','relicroom','workshop'];
const waitFor=s=>LEVELS[levelOf(s)].wait;
const newRescue=(s,id,now,old)=>({mission:id,nextAt:now+waitFor(s),turn:old?.turn||0,phase:'waiting',jumpSeq:old?.jumpSeq||0,uses:old?.uses||0});
function rescueState(s,idx,now){
 const r=s.rescues?.[idx],id=mission(s);
 return r?.mission===id?r:newRescue(s,id,s.startedAt||now,r);
}
function exitsToward(s,from,to){
 if(from===to)return null;
 const seen=new Set([from]),q=exits(s,from).map(k=>[k,k]);
 while(q.length){const [k,first]=q.shift();if(k===to)return first;if(seen.has(k))continue;seen.add(k);for(const v of exits(s,k))if(!seen.has(v))q.push([v,first]);}
 return null;
}
function markVisited(s,idx,to){if((discoveredRooms.includes(to)||Object.hasOwn(extraLocations,to))&&!s.visited[idx].includes(to)){s.visited[idx].push(to);award(s,idx,20);}}
function rescueView(s,idx,now){
 const r=rescueState(s,idx,now),targetRoom=target(s,mission(s)).room,here=position(s,idx);
 const visible=!s.over&&here!==targetRoom;
 const out={phase:r.phase,nextAt:r.nextAt,wait:waitFor(s),guiding:r.phase==='guiding'&&visible,guideNext:r.phase==='guiding'&&visible?exitsToward(s,here,targetRoom):null,jumpSeq:r.jumpSeq||0,jumpTarget:r.jumpTarget||null,uses:r.uses||0,eligible:visible&&r.phase==='waiting'&&now>=r.nextAt};
 if(r.phase==='question'&&visible)Object.assign(out,{question:r.question,options:r.options,token:r.token});
 if(r.phase==='reward'&&visible)out.reward=true;
 return out;
}
function ensureNavigation(s){
  // Old active tables from version 1 retain their digits, but enter the hallway.
  if(!Array.isArray(s.positions))s.positions=Array.from({length:s.n},()=> 'hall1');
  if(!Array.isArray(s.visited))s.visited=Array.from({length:s.n},()=>[]);
  if(s.layout>=6&&!Array.isArray(s.spotAccess))s.spotAccess=Array(s.n).fill(null);
  if(!Array.isArray(s.rescues))s.rescues=Array.from({length:s.n},(_,i)=>newRescue(s,mission(s),s.startedAt||Date.now()));
}
function init(players,opts,rng){
  if(!Array.isArray(players)||players.length<1||players.length>6)throw userError('צריך 1–6 שחקנים');
  const difficulty=Object.hasOwn(LEVELS,opts?.difficulty)?opts.difficulty:'normal';
  const now=Date.now();
  const stages=Number(opts?.stages);
  const route=Number.isInteger(stages)&&stages>=1&&stages<=12?shuffle(rng,allIds).slice(0,stages):null;
  const digits=shuffle(rng,['1','2','3','4','5','6','7','8','9']).slice(0,IDS.length);
  const tasks={};
  if(route)digits.push(...shuffle(rng,Array.from('0123456789')));
  (route||IDS).forEach((id,i)=>{
    const questions=shuffle(rng,banks[difficulty][id]||wings[difficulty][id]).slice(0,3).map(q=>({...q,options:shuffle(rng,q.options)}));
    tasks[id]={title:questions[0].title,questions,index:0,digit:digits[i],solved:false,attempts:0,spots:chooseSpots(id,rng,opts?.priorClues?.[id]),usedSpots:[]};
  });
  const roomNames=Object.fromEntries(Object.entries(route?{...ROOM_NAMES,...extraNames}:ROOM_NAMES).map(([id,aliases])=>[id,pick(rng,aliases)]));
  const spawnPool=shuffle(rng,route?discoveredRooms.concat(Object.keys(extraLocations)):discoveredRooms),positions=[];
  for(let i=0;i<players.length;i++){const j=spawnPool.findIndex(room=>room!==opts?.priorSpawns?.[i]);positions.push(spawnPool.splice(Math.max(0,j),1)[0]);}
  const s={tasks,difficulty,layout:route?12:7,revision:route?12:9,...(route?{route}:{}),roomNames,missionAt:now,scores:players.map(()=>20),correctCounts:players.map(()=>0),n:players.length,positions,spawnRooms:positions.slice(),spotAccess:players.map(()=>null),visited:positions.map(room=>[room]),solved:0,over:false,feedback:{},notes:[],startedAt:now,endedAt:null,chestAttempts:0,rescueDeck:shuffle(rng,rescueBank[difficulty].map((_,i)=>i))};
  s.rescues=players.map(()=>newRescue(s,mission(s),now));return s;
}
function requireTask(s,idx,id){
  if(!ids(s).includes(id))throw userError('חידה לא מוכרת');
  if(id!==mission(s))throw userError('זאת אינה המשימה הנוכחית. עברו לחדר שבמשימה.');
  if(position(s,idx)!==target(s,id).room)throw userError('תחילה צריך להגיע לחדר הנכון ולמצוא את החפץ.');
}
function act(s,idx,a){
  if(s.over)throw userError('התיבה כבר נפתחה');
  if(!Number.isInteger(idx)||idx<0||idx>=s.n)throw userError('שחקן לא מוכר');
  ensureNavigation(s);
  if(!a||typeof a!=='object')throw userError('פעולה לא מוכרת');
  if(a.type==='move'){
    const from=position(s,idx),to=a.to;
    if(typeof to!=='string'||!exits(s,from).includes(to))throw userError('המעבר הזה אינו קיים. עברו דרך המסדרון.');
    s.positions[idx]=to;
    if(s.spotAccess)s.spotAccess[idx]=null;
    markVisited(s,idx,to);
    const r=s.rescues[idx]=rescueState(s,idx,Date.now());
    if(from===target(s,mission(s)).room&&r.phase!=='guiding')s.rescues[idx]=newRescue(s,mission(s),Date.now(),r);
    delete s.feedback[idx];
    return;
  }
  if(typeof a.type==='string'&&a.type.startsWith('rescue_')){
    const now=Date.now(),r=s.rescues[idx]=rescueState(s,idx,now),id=mission(s),dest=target(s,id).room;
    if(position(s,idx)===dest)throw userError('כבר מצאתם את החדר הנכון!');
    if(a.mission!==id)throw userError('המשימה השתנתה. המשיכו ליעד החדש.');
    if(a.type==='rescue_open'){
      if(r.phase!=='waiting'||now<r.nextAt)throw userError('שאלת הדרך עדיין לא זמינה');
      const bank=rescueBank[levelOf(s)],deck=s.rescueDeck||bank.map((_,i)=>i);
      const [question,options,answer]=bank[deck[(r.turn+idx)%deck.length]];
      const shift=(r.turn+idx)%options.length;
      Object.assign(r,{phase:'question',question,options:options.slice(shift).concat(options.slice(0,shift)),answer,token:id+':'+idx+':'+r.turn,turn:r.turn+1});
      delete s.feedback[idx];return;
    }
    if(a.type==='rescue_answer'){
      if(r.phase!=='question'||a.token!==r.token||!r.options.includes(a.answer))throw userError('שאלת הדרך השתנתה');
      if(a.answer===r.answer){r.phase='reward';s.feedback[idx]={id:'rescue',ok:true,text:'נכון! הרווחתם עזרה בדרך.'};}
      else{r.phase='waiting';r.nextAt=now+waitFor(s);s.feedback[idx]={id:'rescue',ok:false,text:'לא הפעם. אפשר להמשיך לחפש; שאלת דרך חדשה תופיע בהמשך.'};}
      delete r.answer;delete r.question;delete r.options;delete r.token;return;
    }
    if(a.type==='rescue_skip'){
      if(r.phase!=='question'&&r.phase!=='reward'&&r.phase!=='waiting')throw userError('אין שאלת דרך פעילה');
      r.phase='waiting';r.nextAt=now+waitFor(s);delete r.answer;delete r.question;delete r.options;delete r.token;delete s.feedback[idx];return;
    }
    if(a.type==='rescue_reward'){
      if(r.phase!=='reward'||!['guide','jump'].includes(a.reward))throw userError('תחילה צריך לפתור את שאלת הדרך');
      r.uses++;award(s,idx,a.reward==='jump'?-40:-20);
      if(a.reward==='guide'){r.phase='guiding';s.feedback[idx]={id:'rescue',ok:true,text:'חצי הזהב יובילו אתכם אל החדר.'+(s.scores?' (20− נקודות)':'')};}
      else{
        // Move to the real neighboring corridor/landing, not the puzzle room.
        const near=LOCATIONS[dest].next[0];s.positions[idx]=near;r.jumpSeq++;r.jumpTarget=dest;r.phase='waiting';r.nextAt=now+waitFor(s);
        s.feedback[idx]={id:'rescue',ok:true,text:'קפיצת הדרך הביאה אתכם סמוך לכניסה. עכשיו מצאו את הדלת והחפץ.'+(s.scores?' (40− נקודות)':'')};
      }return;
    }
    throw userError('פעולת דרך לא מוכרת');
  }
  if(a.type==='inspect'){
    if(s.layout<6)throw userError('הגרסה הזו אינה תומכת בתחנות חידה');
    requireTask(s,idx,a.id);const t=s.tasks[a.id],h=hiddenClues(s)?CLUE_SPOTS.find(p=>p.id===a.id&&p.spot===a.spot&&remainingSpots(t).includes(p.spot)):activeSpot(s,a.id);
    if(a.questionId!==token(a.id,t))throw userError('השאלה השתנתה. המשיכו לרמז הבא.');
    if(!h||a.spot!==h.spot)throw userError(hiddenClues(s)?'אין כאן רמז פעיל. חפשו את העיגולים הצהובים.':'חפשו את החפץ הנכון שמופיע במשימה');
    if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||Math.hypot(a.x-h.x,a.y-h.y)>h.reach+.08)throw userError('התקרבו עוד לחפץ כדי לפתוח את השאלה');
    s.spotAccess[idx]=hiddenClues(s)?{token:token(a.id,t),spot:h.spot}:token(a.id,t);delete s.feedback[idx];return;
  }
  if(a.type==='answer'){
    const id=a.id;
    if(ids(s).includes(id)&&s.tasks[id].solved){
      if(position(s,idx)!==target(s,id).room)throw userError('תחילה צריך להגיע לחדר של החידה.');
      s.feedback[idx]={id,ok:true,text:'החידה כבר נפתרה! הספרה שמורה ביומן.'};return;
    }
    requireTask(s,idx,id);
    const t=s.tasks[id],q=question(t);
    if(!access(s,idx,id))throw userError('תחילה מצאו ובדקו את החפץ של השאלה הנוכחית.');
    if(t.questions&&a.questionId!==token(id,t))throw userError('השאלה השתנתה. פתרו את השאלה הנוכחית.');
    if(!Array.isArray(a.answer)||a.answer.length!==q.answer.length||!a.answer.every(x=>typeof x==='string'&&q.options.includes(x))||new Set(a.answer).size!==a.answer.length)throw userError('בחרו תשובות תקינות');
    t.attempts++;
    if(same(a.answer,q.answer)){
      const points=POINTS[levelOf(s)];
      award(s,idx,points);if(s.correctCounts)s.correctCounts[idx]++;
      if(hiddenClues(s))t.usedSpots.push(s.spotAccess[idx].spot);
      if(t.questions)t.index++;
      if(s.spotAccess)s.spotAccess.fill(null);
      if(t.questions&&t.index<t.questions.length){
        s.feedback[idx]={id,ok:true,text:'תשובה נכונה! '+points+'+ נקודות. '+(s.layout>=6?'חפשו את החפץ הבא בחדר (':'נפתחה השאלה הבאה בחדר (')+''+t.index+'/'+count(t)+').' };
        return;
      }
      const elapsed=Date.now()-(s.missionAt||s.startedAt);
      const bonus=s.scores?(elapsed<=60000?50:elapsed<=120000?25:0):0;
      award(s,idx,bonus);
      t.solved=true;s.solved=ids(s).filter(k=>s.tasks[k].solved).length;t.by=idx;
      s.feedback[idx]={id,ok:true,text:'כל שאלות החדר נפתרו! '+(s.scores?'+'+(points+bonus)+' נקודות. ':'')+'נמצאה ספרה ונפתחה המשימה הבאה.'};
      s.notes.push(roomName(s,target(s,id).room)+': כל שאלות החדר נפתרו!');
      s.missionAt=Date.now();
      s.rescues=s.rescues.map(r=>newRescue(s,mission(s),Date.now(),r));
    }else{award(s,idx,-10);s.feedback[idx]={id,ok:false,text:'לא בדיוק. '+(s.scores?'10 נקודות הופחתו. ':'')+'קראו שוב את הרמז ונסו שנית.'};}
    return;
  }
  if(a.type==='hint'){
    requireTask(s,idx,a.id);const t=s.tasks[a.id];if(!access(s,idx,a.id))throw userError('תחילה בדקו את החפץ');if(t.questions&&a.questionId!==token(a.id,t))throw userError('השאלה השתנתה');s.feedback[idx]={id:a.id,ok:null,text:question(t).hint};return;
  }
  if(a.type==='unlock'){
    if(mission(s)!=='chest')throw userError('תחילה פתרו את כל שאלות חדרי המשימה');
    if(position(s,idx)!=='library')throw userError('את התיבה צריך למצוא בספרייה');
    if(typeof a.code!=='string'||!/^\d+$/.test(a.code)||a.code.length!==codeOrder(s).length)throw userError('הזינו את כל הספרות');
    s.chestAttempts++;
    if(a.code===codeOrder(s).map(id=>s.tasks[id].digit).join('')){
      award(s,idx,100);s.over=true;s.endedAt=Date.now();s.feedback[idx]={id:'chest',ok:true,text:'פתחתם את תיבת הסודות!'+(s.scores?' +100 נקודות':'')};
      return;
    }
    award(s,idx,-10);s.feedback[idx]={id:'chest',ok:false,text:'סדר הספרות אינו נכון. בדקו את הסדר ביומן המסע.'};return;
  }
  throw userError('פעולה לא מוכרת');
}
function view(s,idx){
  const current=mission(s),location=position(s,idx),tasks={};
  const here=hiddenClues(s)?ids(s).find(id=>target(s,id).room===location):null;
  const roomClues=here?{total:count(s.tasks[here]),remaining:count(s.tasks[here])-done(s.tasks[here]),active:!s.over&&here===current}:null;
  ids(s).forEach(id=>{
    const t=s.tasks[id],visible=!s.over&&!t.solved&&id===current&&location===target(s,id).room&&access(s,idx,id);
    const q=question(t);tasks[id]={title:s.roomNames?roomName(s,target(s,id).room):t.title,kind:q.kind||(id==='map'?'order':'choice'),total:count(t),completed:done(t),solved:t.solved,digit:t.solved?t.digit:null,by:t.solved?t.by:null};
    // Never send the question or its possibilities before the player arrives.
    if(visible)Object.assign(tasks[id],{question:q.question,poem:q.poem,options:q.options,questionId:token(id,t)});
  });
  return {tasks,solved:ids(s).filter(k=>s.tasks[k].solved).length,over:s.over,feedback:s.feedback[idx]||null,
    questionsAnswered:ids(s).reduce((n,id)=>n+done(s.tasks[id]),0),questionsTotal:ids(s).reduce((n,id)=>n+count(s.tasks[id]),0),scores:s.scores||null,correctCounts:s.correctCounts||null,roomNames:s.roomNames||null,
    location,locationName:roomName(s,location),exits:exits(s,location),
    layout:s.layout||3,spawnRoom:s.spawnRooms?.[idx]||null,difficulty:levelOf(s),difficultyName:LEVELS[levelOf(s)].label,rescue:rescueView(s,idx,Date.now()),
    discovered:(s.visited?.[idx]||[]).length,visited:s.route?s.visited[idx].slice():[],discoveredTotal:s.route?12:expanded(s)?8:5,roomTotal:ids(s).length,codeOrder:codeOrder(s),
    mission:s.over?null:{id:current,...target(s,current),arrived:location===target(s,current).room},
    ...(hiddenClues(s)?{roomClues,clueSpots:roomClues?.active?remainingSpots(s.tasks[here]):[]}:{}),
    startedAt:s.startedAt,endedAt:s.endedAt,chestAttempts:s.chestAttempts};
}
module.exports={id:'manor',key:'lab-manor',name:'הווילה | מסע הסודות',family:'manor',min:1,max:6,
  tagline:'חדר בריחה בתלת־ממד בשלוש קומות: התחילו בחדרים שונים, בחרו 1–12 שלבים. בכל שלב חפשו שלושה רמזים צהובים בחדר אחר ואספו ספרה לקוד התיבה. חלק מהחדרים מסתתרים מאחורי חדרים אחרים. פתחו מגירות, הפעילו חפצים ובחנו עתיקות בתלת־ממד, בתאורת יום או ערב. מפת קומות, יומן מסע ולוח ניקוד מלווים את החקירה בלי לחשוף רמזים. אם תלכו לאיבוד, שאלת דרך תעניק לכם חצי הכוונה או קפיצת דרך.',
  options:[{id:'difficulty',label:'רמת השאלות',default:'normal',values:[{v:'easy',label:'קל'},{v:'normal',label:'בינוני'},{v:'hard',label:'מאתגר'}]},{id:'stages',label:'מספר שלבים',default:8,values:Array.from({length:12},(_,i)=>({v:i+1,label:(i===0?'שלב אחד':(i+1)+' שלבים')+' · '+(i+1)*3+' שאלות'}))}],init,act,view,finished:s=>s.over,winners:s=>s.over&&s.scores?s.scores.flatMap((x,i)=>x===Math.max(...s.scores)?[i]:[]):[],noWinner:()=> '🏆 סיימתם את מסע הסודות ופתחתם את התיבה!'};
