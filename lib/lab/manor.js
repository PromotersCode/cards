// ספריית הסודות — משחק בריחה שיתופי. כל התשובות נבדקות בשרת;
// מצב החדר משותף לכל שחקני השולחן. אין חיוב ברירת מחדל.
const { pick, shuffle, userError } = require('./rng');
const ROOMS = {
  shelf: [
    { title:'הספר הנעלם', question:'הספרן כתב: "בספר הזה מתחילים סיפורי הבריאה, האבות ויוסף". לחצו על הספר שחיפש.', options:['בראשית','שמות','ויקרא','דברים'], answer:['בראשית'], hint:'זהו הספר הראשון בחמשת חומשי התורה.' },
    { title:'הספר הנעלם', question:'בספר הזה מסופר על תיבת נח ומגדל בבל. איזה ספר צריך לשלוף?', options:['שמות','בראשית','במדבר','דברים'], answer:['בראשית'], hint:'הסיפורים קודמים ליציאת מצרים.' },
    { title:'הספר הנעלם', question:'בספר הזה מסופר על יציאת מצרים וקבלת התורה בהר סיני. איזה ספר צריך לשלוף?', options:['בראשית','ויקרא','שמות','דברים'], answer:['שמות'], hint:'זהו הספר השני בחמשת חומשי התורה.' },
  ],
  map: [
    { title:'מפת המסע', question:'המפה נשברה לארבע תחנות. סדרו אותן מצפון לדרום, בלחיצה על כל מקום לפי הסדר.', options:['ירושלים','הכנרת','אילת','החרמון'], answer:['החרמון','הכנרת','ירושלים','אילת'], hint:'החרמון הוא ההתחלה; אילת היא התחנה הדרומית ביותר.' },
    { title:'מפת המסע', question:'סדרו את תחנות המסע מדרום לצפון. לחצו על כל מקום לפי הסדר.', options:['אילת','הכנרת','החרמון','ירושלים'], answer:['אילת','ירושלים','הכנרת','החרמון'], hint:'יוצאים מאילת ועולים עד החרמון.' },
  ],
  letter: [
    { title:'המכתב הסודי', question:'הספרן השאיר שלוש שורות. חברו את האות הראשונה בכל שורה: מי מסתתר במכתב?', poem:['דרך ארוכה עובר הנוסע','ובין הדפים מחכה לו מנגינה','דלת אחת עדיין נעולה'], options:['דוד','שאול','שלמה','נח'], answer:['דוד'], hint:'קראו רק את האות הראשונה של כל שורה, מלמעלה למטה.' },
    { title:'המכתב הסודי', question:'שלוש השורות מסתירות שם מקראי. קראו את ראשי השורות.', poem:['רוח קלה עוברת בחדר','חפשו את האור בין הדפים','לב קטן מצויר בשוליים'], options:['רות','רחל','לאה','שרה'], answer:['רחל'], hint:'האותיות הראשונות הן ר, ח ול.' },
    { title:'המכתב הסודי', question:'הספרן צפן שם מקראי בראשי השורות. מי מסתתר?', poem:['מכתב ישן נשמר בתיבה','שביל עולה אל ההר','הילה של אור על הספר'], options:['משה','נח','אהרן','יהושע'], answer:['משה'], hint:'חברו את האותיות הראשונות מ, ש והאות הבאה.' },
  ],
};
// The four stages now form a physical journey. Every player has an independent
// position; the shared mission changes only when its real room challenge is solved.
const IDS=['map','shelf','letter'];
const CODE_ORDER=['shelf','map','letter']; // keep the first release's chest code convention
const LOCATIONS={
  hall1:{name:'מבואת הווילה',next:['library','maproom','hall2']},
  hall2:{name:'הגלריה הפנימית',next:['study','hall1']},
  library:{name:'ספריית הסודות',next:['hall1']},
  maproom:{name:'חדר ארץ ישראל',next:['hall1']},
  study:{name:'חדר המכתבים',next:['hall2']},
};
const TARGET={
  map:{room:'maproom', title:'מצאו את חדר ארץ ישראל', clue:'חפשו את החדר שבו מפה גדולה וגלובוס. רק כשתיכנסו אליו תוכלו לגלות את החידה על המפה.'},
  shelf:{room:'library',title:'מצאו את ספריית הסודות',clue:'כעת צריך להגיע לחדר המלא במדפי ספרים. חפשו את הספר שעליו מחכה הרמז הבא.'},
  letter:{room:'study',title:'מצאו את חדר המכתבים',clue:'חפשו חדר עמוק יותר בווילה, שבו ארון מגירות, מכתבים ושולחן כתיבה. הרמז מחכה על השולחן.'},
  chest:{room:'library',title:'חזרו לספרייה ופתחו את התיבה',clue:'שלוש הספרות נאספו. זכרו היכן נראתה התיבה, חזרו לאותו חדר וחברו את הקוד.'},
};
const names={map:'המפה',shelf:'הספר',letter:'המכתב'};
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const mission=s=>IDS.find(id=>!s.tasks[id].solved)||'chest';
const position=(s,idx)=>LOCATIONS[s.positions?.[idx]]?s.positions[idx]:'hall1';
function ensureNavigation(s){
  // Old active tables from version 1 retain their digits, but enter the hallway.
  if(!Array.isArray(s.positions))s.positions=Array.from({length:s.n},()=> 'hall1');
  if(!Array.isArray(s.visited))s.visited=Array.from({length:s.n},()=>[]);
}
function init(players,opts,rng){
  if(!Array.isArray(players)||players.length<1||players.length>6)throw userError('צריך 1–6 שחקנים');
  const digits=shuffle(rng,['1','2','3','4','5','6','7','8','9']).slice(0,3);
  const tasks={};
  IDS.forEach((id,i)=>{
    const question=pick(rng,ROOMS[id]);
    tasks[id]={...question,options:shuffle(rng,question.options),digit:digits[i],solved:false,attempts:0};
  });
  return {tasks,n:players.length,positions:players.map(()=> 'hall1'),visited:players.map(()=>[]),solved:0,over:false,feedback:{},notes:[],startedAt:Date.now(),endedAt:null,chestAttempts:0};
}
function requireTask(s,idx,id){
  if(!IDS.includes(id))throw userError('חידה לא מוכרת');
  if(id!==mission(s))throw userError('זאת אינה המשימה הנוכחית. עברו לחדר שבמשימה.');
  if(position(s,idx)!==TARGET[id].room)throw userError('תחילה צריך להגיע לחדר הנכון ולמצוא את החפץ.');
}
function act(s,idx,a){
  if(s.over)throw userError('התיבה כבר נפתחה');
  if(!Number.isInteger(idx)||idx<0||idx>=s.n)throw userError('שחקן לא מוכר');
  ensureNavigation(s);
  if(!a||typeof a!=='object')throw userError('פעולה לא מוכרת');
  if(a.type==='move'){
    const from=position(s,idx),to=a.to;
    if(typeof to!=='string'||!LOCATIONS[from].next.includes(to))throw userError('המעבר הזה אינו קיים. עברו דרך המסדרון.');
    s.positions[idx]=to;
    if(!to.startsWith('hall')&&!s.visited[idx].includes(to))s.visited[idx].push(to);
    delete s.feedback[idx];
    return;
  }
  if(a.type==='answer'){
    const id=a.id;
    if(IDS.includes(id)&&s.tasks[id].solved){
      if(position(s,idx)!==TARGET[id].room)throw userError('תחילה צריך להגיע לחדר של החידה.');
      s.feedback[idx]={id,ok:true,text:'החידה כבר נפתרה! הספרה שמורה ביומן.'};return;
    }
    requireTask(s,idx,id);
    const t=s.tasks[id];
    if(!Array.isArray(a.answer)||a.answer.length!==t.answer.length||!a.answer.every(x=>typeof x==='string'&&t.options.includes(x))||new Set(a.answer).size!==a.answer.length)throw userError('בחרו תשובות תקינות');
    t.attempts++;
    if(same(a.answer,t.answer)){
      t.solved=true;s.solved=IDS.filter(k=>s.tasks[k].solved).length;t.by=idx;
      s.feedback[idx]={id,ok:true,text:'מצאתם ספרה! המשימה הבאה נפתחה. בדקו את ההנחיה בראש המסך וחפשו את החדר הבא.'};
      s.notes.push(names[id]+' נפתר! נמצאה ספרה ונפתחה משימה חדשה.');
    }else s.feedback[idx]={id,ok:false,text:'לא בדיוק. קראו שוב את הרמז ונסו שנית.'};
    return;
  }
  if(a.type==='hint'){
    requireTask(s,idx,a.id);s.feedback[idx]={id:a.id,ok:null,text:s.tasks[a.id].hint};return;
  }
  if(a.type==='unlock'){
    if(mission(s)!=='chest')throw userError('תחילה פתרו את שלוש החידות בחדרים השונים');
    if(position(s,idx)!=='library')throw userError('את התיבה צריך למצוא בספרייה');
    if(typeof a.code!=='string'||!/^\d{3}$/.test(a.code))throw userError('הזינו שלוש ספרות');
    s.chestAttempts++;
    if(a.code===CODE_ORDER.map(id=>s.tasks[id].digit).join('')){
      s.over=true;s.endedAt=Date.now();s.feedback[idx]={id:'chest',ok:true,text:'פתחתם את תיבת הסודות!'};
      return;
    }
    s.feedback[idx]={id:'chest',ok:false,text:'סדר הספרות אינו נכון. הספר, המפה, המכתב — לפי הסדר הזה.'};return;
  }
  throw userError('פעולה לא מוכרת');
}
function view(s,idx){
  const current=mission(s),location=position(s,idx),tasks={};
  IDS.forEach(id=>{
    const t=s.tasks[id],visible=!s.over&&!t.solved&&id===current&&location===TARGET[id].room;
    tasks[id]={title:t.title,kind:id==='map'?'order':'choice',solved:t.solved,digit:t.solved?t.digit:null,by:t.solved?t.by:null};
    // Never send the question or its possibilities before the player arrives.
    if(visible)Object.assign(tasks[id],{question:t.question,poem:t.poem,options:t.options});
  });
  return {tasks,solved:IDS.filter(k=>s.tasks[k].solved).length,over:s.over,feedback:s.feedback[idx]||null,
    location,locationName:LOCATIONS[location].name,exits:LOCATIONS[location].next,
    discovered:(s.visited?.[idx]||[]).length,
    mission:s.over?null:{id:current,...TARGET[current],arrived:location===TARGET[current].room},
    startedAt:s.startedAt,endedAt:s.endedAt,chestAttempts:s.chestAttempts};
}
module.exports={id:'manor',key:'lab-manor',name:'הווילה | מסע הסודות',family:'manor',min:1,max:6,
  tagline:'חדר בריחה בתלת־ממד: טיילו במסדרונות הווילה, התקרבו לדלתות ולחפצים, מצאו את חדר ארץ ישראל ואת שאר חדרי הסוד. פתרו חידות וגלו את הקוד לתיבה, לבד או עם המשפחה.',
  options:[],init,act,view,finished:s=>s.over,winners:()=>[],noWinner:()=> '🏆 סיימתם את מסע הסודות ופתחתם את התיבה!'};
