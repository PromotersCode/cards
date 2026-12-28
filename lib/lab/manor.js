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
const IDS = ['shelf','map','letter'];
const names = { shelf:'הספר', map:'המפה', letter:'המכתב' };
const same = (a,b) => Array.isArray(a) && Array.isArray(b) && a.length===b.length && a.every((x,i)=>x===b[i]);
function init(players,opts,rng){
  if(!Array.isArray(players)||players.length<1||players.length>6)throw userError('צריך 1–6 שחקנים');
  const digits=shuffle(rng,['1','2','3','4','5','6','7','8','9']).slice(0,3);
  const tasks={};
  IDS.forEach((id,i)=>{
    const question=pick(rng,ROOMS[id]);
    tasks[id]={...question,options:shuffle(rng,question.options),digit:digits[i],solved:false,attempts:0};
  });
  return {tasks,n:players.length,solved:0,over:false,feedback:{},notes:[],startedAt:Date.now(),endedAt:null,chestAttempts:0};
}
function act(s,idx,a){
  if(s.over)throw userError('התיבה כבר נפתחה');
  if(!Number.isInteger(idx)||idx<0||idx>=s.n)throw userError('שחקן לא מוכר');
  if(a.type==='answer'){
    const id=a.id;
    if(!IDS.includes(id))throw userError('חידה לא מוכרת');
    const t=s.tasks[id];
    if(t.solved){s.feedback[idx]={id,ok:true,text:'החידה כבר נפתרה! הספרה שמורה ביומן.'};return;}
    if(!Array.isArray(a.answer)||a.answer.length!==t.answer.length||!a.answer.every(x=>typeof x==='string'&&t.options.includes(x))||new Set(a.answer).size!==a.answer.length)throw userError('בחרו תשובות תקינות');
    t.attempts++;
    if(same(a.answer,t.answer)){
      t.solved=true;s.solved++;t.by=idx;
      s.feedback[idx]={id,ok:true,text:'מצאתם ספרה! היא נוספה ליומן הקבוצה.'};
      s.notes.push(names[id]+' נפתר! נמצאה ספרה.');
    }else{
      s.feedback[idx]={id,ok:false,text:'לא בדיוק. קראו שוב את הרמז ונסו שנית.'};
    }
    return;
  }
  if(a.type==='hint'){
    if(!IDS.includes(a.id))throw userError('חידה לא מוכרת');
    s.feedback[idx]={id:a.id,ok:null,text:s.tasks[a.id].hint};
    return;
  }
  if(a.type==='unlock'){
    if(s.solved!==IDS.length)throw userError('תחילה פתרו את שלוש החידות בחדר');
    if(typeof a.code!=='string'||!/^\d{3}$/.test(a.code))throw userError('הזינו שלוש ספרות');
    s.chestAttempts++;
    if(a.code===IDS.map(id=>s.tasks[id].digit).join('')){
      s.over=true;s.endedAt=Date.now();s.feedback[idx]={id:'chest',ok:true,text:'פתחתם את תיבת הסודות!'};
      return;
    }
    s.feedback[idx]={id:'chest',ok:false,text:'סדר הספרות אינו נכון. הספר, המפה, המכתב — לפי הסדר הזה.'};return;
  }
  throw userError('פעולה לא מוכרת');
}
function view(s,idx){
  const tasks={};
  IDS.forEach(id=>{
    const t=s.tasks[id];
    tasks[id]={title:t.title,question:t.question,poem:t.poem,options:t.options,kind:id==='map'?'order':'choice',solved:t.solved,digit:t.solved?t.digit:null,by:t.solved?t.by:null};
  });
  return {tasks,solved:s.solved,over:s.over,feedback:s.feedback[idx]||null,startedAt:s.startedAt,endedAt:s.endedAt,chestAttempts:s.chestAttempts};
}
module.exports={ id:'manor', key:'lab-manor', name:'הווילה | ספריית הסודות', family:'manor', min:1, max:6,
  tagline:'חדר בריחה וירטואלי: חפשו שלושה רמזים בספרייה, פתרו חידות על התנ״ך וארץ ישראל ופתחו את תיבת הסודות. אפשר לבד או בשיתוף פעולה עם המשפחה.',
  options:[], init, act, view, finished:s=>s.over, winners:()=>[], noWinner:()=> '🏆 פתחתם יחד את תיבת הסודות! המשימה הושלמה.' };
