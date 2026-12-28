import { h } from './common.js';

// Coordinates projected from the actual camera in the Blender scene.
// The original image is 1200 × 750; keep the image's full aspect ratio.
const spots = {
  shelf: { x:34.99, y:45.40, label:'מדף הספרים', icon:'📖', number:1 },
  map: { x:84.09, y:40.12, label:'המפה', icon:'🗺️', number:2 },
  letter: { x:44.60, y:56.99, label:'המכתב', icon:'✉️', number:3 },
  chest: { x:83.89, y:68.61, label:'התיבה', icon:'🔐', number:4 },
};
const ids = ['shelf', 'map', 'letter'];
const labels = { shelf:'ספר', map:'מפה', letter:'מכתב' };
const CSS = `
.manor{--m-bg:#191916;--m-panel:#25231f;--m-line:#454034;--m-ink:#f6f0dc;--m-muted:#c9beaa;--m-accent:#e6c778;--m-green:#6dc598;color:var(--m-ink);background:var(--m-bg);border:1px solid var(--m-line);border-radius:22px;overflow:hidden;box-shadow:0 16px 40px #0005;}
.manor *{box-sizing:border-box}.manor .m-head{padding:17px 20px 13px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:linear-gradient(130deg,#252a23,#2e281f)}
.manor .m-eyebrow{color:var(--m-accent);font-weight:700;font-size:.94rem;margin:0}.manor h1{font-size:clamp(1.6rem,4.5vw,2.5rem);line-height:1.16;margin:2px 0 0;color:#fff1d5}
.manor .m-sub{font-size:.94rem;color:var(--m-muted);margin:4px 0 0}.manor .m-progress{display:grid;gap:6px;min-width:150px}.manor .m-progress label{color:var(--m-muted);font-weight:600;font-size:.92rem}
.manor progress{width:100%;height:10px;appearance:none;border:0;border-radius:999px;overflow:hidden;background:#4a463b}.manor progress::-webkit-progress-bar{background:#4a463b}.manor progress::-webkit-progress-value{background:var(--m-accent)}.manor progress::-moz-progress-bar{background:var(--m-accent)}
.manor .m-scene{position:relative;width:100%;aspect-ratio:8/5;overflow:hidden;background:#342f28;direction:ltr}
.manor .m-scene img{width:100%;height:100%;display:block;object-fit:contain}
.manor .m-scene:after{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 -32px 50px #0004}
.manor .m-spot{position:absolute;z-index:1;transform:translate(-50%,-50%);width:44px;height:44px;min-height:44px;border-radius:50%;padding:0;display:grid;place-items:center;background:#171911dc;color:#fff5d5;border:2px solid #f2d584;box-shadow:0 0 0 5px #f9d78827,0 5px 14px #0009;font-weight:800;line-height:1;transition:background .15s,box-shadow .15s;cursor:pointer}
.manor .m-spot:hover,.manor .m-spot.active{background:#e7c77b;color:#2a2218;box-shadow:0 0 0 7px #ffe09a55,0 5px 14px #0009}
.manor .m-spot.done{background:#1e6044;border-color:#a6efb9;color:#fff;box-shadow:0 0 0 5px #a6efb955}
.manor .m-spot span{position:absolute;top:calc(100% + 7px);right:50%;transform:translateX(50%);white-space:nowrap;background:#161711e8;color:#fff6da;border:1px solid #e2c77e66;border-radius:6px;padding:4px 8px;font-weight:650;font-size:.78rem;direction:rtl;pointer-events:none}
.manor button:focus-visible,.manor input:focus-visible{outline:3px solid #fff2bb;outline-offset:3px}
.manor .m-lower{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,290px);gap:14px;padding:15px}
.manor .m-puzzle,.manor .m-journal{min-width:0;border:1px solid var(--m-line);border-radius:15px;background:var(--m-panel);padding:16px}
.manor .m-lower h2{font-size:1.25rem;font-weight:700;color:#fff1d7;margin:0 0 7px}.manor .m-lower p{margin:6px 0 12px}.manor .m-journal h2{font-size:1.1rem}
.manor .m-tabs{display:flex;flex-wrap:wrap;gap:7px;padding:11px 14px 0}.manor .m-tabs button{flex:1 1 115px;min-height:42px;border:1px solid var(--m-line);background:#302c23;color:var(--m-ink);font-size:.93rem;padding:8px 7px}
.manor .m-tabs button.active{background:var(--m-accent);color:#292315;border-color:var(--m-accent)}.manor .m-tabs button.done:not(.active){color:var(--m-green);border-color:#477c5f}
.manor .m-choice{display:grid;gap:9px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:12px}
.manor .m-choice button,.manor button.m-secondary{background:#3a362c;color:var(--m-ink);border:1px solid #6c6048;min-height:46px;font-weight:650;white-space:normal}
.manor .m-choice button:hover:not(:disabled),.manor button.m-secondary:hover:not(:disabled){background:#504633}
.manor .m-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:13px}
.manor button.m-primary{background:var(--m-accent);color:#282115;border:1px solid #e6c778;min-height:46px}
.manor button:disabled{cursor:not-allowed;opacity:.52}
.manor .m-paper{background:#e8d2a0;color:#392519;border:1px solid #b29053;border-radius:8px;padding:16px 19px;font-weight:600;line-height:1.8;margin:10px 0;box-shadow:inset 0 0 22px #886c3a33}
.manor .m-paper div{white-space:pre-wrap}
.manor .m-order{display:flex;flex-wrap:wrap;gap:7px;border:1px dashed #8a794d;border-radius:10px;padding:8px;align-items:center;min-height:53px;margin-top:10px}
.manor .m-order span{background:#bfa46a;color:#292115;border-radius:6px;padding:6px 10px;font-weight:800}.manor .m-order span.empty{background:none;color:var(--m-muted);font-weight:500}
.manor .m-feedback{border-radius:8px;padding:9px 11px;background:#363125;color:#f4e4b7;min-height:38px;margin-top:10px;line-height:1.5}
.manor .m-feedback.bad{color:#ffb8a4;background:#4b2d25}.manor .m-feedback.good{color:#bbf4ca;background:#254e39}
.manor .m-tokens{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.manor .m-token{text-align:center;border:1px solid #65583d;border-radius:10px;background:#1d1c18;padding:7px 4px;color:var(--m-muted);font-size:.83rem}
.manor .m-token strong{display:block;font-variant-numeric:tabular-nums;font-size:1.8rem;color:var(--m-accent);line-height:1.15;margin-bottom:3px}
.manor .m-token.found{border-color:#9ac8a2;background:#243c2e}.manor .m-token.found strong{color:#a8e4ba}
.manor .m-note{font-size:.92rem;color:var(--m-muted);margin:12px 0 0}.manor .m-pin{font-size:1.4rem!important;letter-spacing:.4em;direction:ltr;text-align:center;width:140px;background:#161612!important;color:#f9d991!important;border:1px solid #958356!important;padding:8px;min-height:44px}
.manor .m-celebrate{border:1px solid #e6c778;border-radius:14px;background:linear-gradient(130deg,#334c36,#302b1e);padding:20px;color:#fff1d5}
.manor .m-celebrate h2{color:#f5d784;font-size:1.55rem}
@media(max-width:700px){.manor{border-radius:12px}.manor .m-head{padding:12px}.manor .m-progress{min-width:110px}.manor .m-lower{grid-template-columns:1fr;padding:10px}.manor .m-puzzle,.manor .m-journal{padding:12px}.manor .m-spot{width:38px;height:38px;min-height:38px}.manor .m-spot span{display:none}.manor .m-tabs{padding:9px 10px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.manor .m-tabs button{min-width:0}.manor .m-choice{gap:7px}.manor .m-choice button{padding:8px 6px}.manor .m-head{gap:7px}.manor .m-sub{font-size:.85rem}}
`;
function installCSS(){
  if(document.getElementById('manor-style'))return;
  document.head.append(h('style',{id:'manor-style'},CSS));
}
export default function createManor(root, api){
  installCSS();
  let state=null,selected=null,order=[],pin='',pending=false,localError='';
  const jump=id=>{
    selected=id; order=[];pin='';localError='';draw();
    if(matchMedia('(max-width:700px)').matches)root.querySelector('.m-puzzle')?.scrollIntoView({behavior:'smooth',block:'nearest'});
  };
  async function send(action){
    if(pending||!state||state.data.over)return;
    pending=true;localError='';draw();
    try { await api.act(action); if(action.type==='answer'&&action.id==='map')order=[]; if(action.type==='unlock')pin=''; }
    catch(e){localError=e?.message||'הפעולה לא נשמרה. נסו שוב.';}
    finally{pending=false;draw();}
  }
  function taskPanel(d){
    if(d.over)return h('div',{class:'m-celebrate',role:'status'},h('h2',{},'🏆 פתחתם את תיבת הסודות!'),h('p',{},'כל שלושת הרמזים התחברו. מצאתם את המפתח הראשון לווילה.'),h('p',{class:'m-note'},'אפשר להתחיל משחק חוזר מכפתור המשחק שמתחת לחדר.'));
    if(!selected)return h('div',{},h('h2',{},'ברוכים הבאים לספריית הסודות'),h('p',{},'הספרן החביא שלוש ספרות בחדר. לחצו על החפצים המסומנים בתמונה, פתרו את החידות, ואספו את הספרות ביומן. כשתגלו את כולן, פתחו את התיבה.'),h('p',{class:'m-note'},'כל השחקנים חולקים את ההתקדמות. אפשר להתחיל מכל רמז.'));
    if(selected==='chest'){
      const form=h('form',{onsubmit:e=>{e.preventDefault();if(pin.length===3)send({type:'unlock',code:pin});}});
      const inp=h('input',{class:'m-pin',type:'text',inputmode:'numeric',maxlength:'3',autocomplete:'off',pattern:'[0-9]{3}',value:pin,'aria-label':'קוד בן שלוש ספרות',placeholder:'___'});
      const btn=h('button',{class:'m-primary',type:'submit',disabled:pending||pin.length!==3},'פתחו את התיבה');
      inp.addEventListener('input',()=>{pin=inp.value.replace(/[^0-9]/g,'').slice(0,3);inp.value=pin;btn.disabled=pending||pin.length!==3;});
      form.className='m-actions';form.append(inp,btn);
      return h('div',{},h('h2',{},'תיבת הסודות'),h('p',{},d.solved===3?'הקוד מורכב מהספרה של הספר, אחריה ספרת המפה, ולבסוף ספרת המכתב. הקלידו את הספרות לפי הסדר הזה.':`התיבה עדיין נעולה. דרושות שלוש ספרות. מצאתם ${d.solved} מתוך 3.`),d.solved===3?form:h('div',{class:'m-actions'},h('button',{class:'m-secondary',onclick:()=>jump(ids.find(id=>!d.tasks[id].solved))},'חפשו את הרמז הבא')));
    }
    const t=d.tasks[selected];if(!t)return h('p',{},'בחרו חפץ בחדר.');
    if(t.solved)return h('div',{},h('h2',{},t.title+' ✓'),h('div',{class:'m-celebrate'},h('p',{},'החידה נפתרה! הספרה ביומן:'),h('h2',{},t.digit)),h('p',{class:'m-note'},'הספרה נשמרה לכל חברי הקבוצה.'),h('button',{class:'m-primary',onclick:()=>jump(ids.find(id=>!d.tasks[id].solved)||'chest')},d.solved===3?'עברו לתיבה':'עברו לרמז הבא'));
    const which=selected;
    if(t.kind==='choice')return h('div',{},h('h2',{},t.title),h('p',{},t.question),t.poem?h('div',{class:'m-paper'},t.poem.map(line=>h('div',{},line))):null,h('div',{class:'m-choice'},t.options.map(opt=>h('button',{disabled:pending,onclick:()=>send({type:'answer',id:which,answer:[opt]})},opt))),h('div',{class:'m-actions'},h('button',{class:'m-secondary',disabled:pending,onclick:()=>send({type:'hint',id:which})},'קבלת רמז')));
    return h('div',{},h('h2',{},t.title),h('p',{},t.question),
      h('div',{class:'m-order','aria-label':'הסדר שבחרתם','aria-live':'polite'},order.length?order.map((x,i)=>h('span',{},(i+1)+'. '+x)):h('span',{class:'empty'},'בחרו את התחנה הראשונה')),
      h('div',{class:'m-choice'},t.options.map(opt=>h('button',{disabled:pending||order.includes(opt),onclick:()=>{order.push(opt);draw();}},opt))),
      h('div',{class:'m-actions'},h('button',{class:'m-primary',disabled:pending||order.length!==t.options.length,onclick:()=>send({type:'answer',id:which,answer:order.slice()})},'בדיקת הסדר'),h('button',{class:'m-secondary',disabled:pending||!order.length,onclick:()=>{order.pop();draw();}},'ביטול בחירה אחרונה'),h('button',{class:'m-secondary',disabled:pending,onclick:()=>send({type:'hint',id:which})},'קבלת רמז')));
  }
  function draw(){
    if(!state||!state.data)return;
    const d=state.data,feedback=d.feedback?.id===selected?d.feedback:null;
    const solved=id=>id==='chest'?d.over:d.tasks[id].solved;
    const buttons=Object.entries(spots).map(([id,o])=>h('button',{type:'button',class:'m-spot'+(selected===id?' active':'')+(solved(id)?' done':''),style:`left:${o.x}%;top:${o.y}%`,'aria-label':o.label+(solved(id)?', נפתר':''),'aria-pressed':String(selected===id),onclick:()=>jump(id)},solved(id)?'✓':o.number,h('span',{},o.label)));
    const image=h('div',{class:'m-scene'},h('img',{src:'/manor/library.webp',width:1200,height:750,alt:'ספרייה באחוזה: מדפי ספרים בצד שמאל, שולחן כתיבה, מפה ותיבה בצד ימין',decoding:'async'}),buttons);
    const tabs=h('div',{class:'m-tabs',role:'group','aria-label':'חפצים בחדר'},Object.entries(spots).map(([id,o])=>h('button',{type:'button',class:(selected===id?'active ':'')+(solved(id)?'done':''),'aria-pressed':String(selected===id),onclick:()=>jump(id)},(solved(id)?'✓ ':o.number+'. ')+o.label)));
    const journal=h('aside',{class:'m-journal'},h('h2',{},'יומן הרמזים'),h('p',{class:'m-note'},'שלוש הספרות שמצאתם יחד:'),h('div',{class:'m-tokens'},ids.map(id=>h('div',{class:'m-token'+(d.tasks[id].solved?' found':'')},h('strong',{},d.tasks[id].digit??'—'),labels[id]))),h('p',{class:'m-note'},`חוקרים בשולחן: ${state.players.length}`),h('p',{class:'m-note'},state.players.map(p=>p.name).join(' · ')));
    const puzzle=h('section',{class:'m-puzzle',tabindex:'-1','aria-label':'חידת החפץ'},taskPanel(d),
      (feedback||localError)&&!d.over?h('div',{class:'m-feedback '+(localError||feedback?.ok===false?'bad':feedback?.ok===true?'good':''),role:'status'},localError||feedback.text):null,
      pending?h('p',{class:'m-note',role:'status'},'בודקים…'):null);
    const main=h('div',{class:'manor'},h('div',{class:'m-head'},h('div',{},h('p',{class:'m-eyebrow'},'הווילה של מנאטינג · חדר 1'),h('h1',{},'ספריית הסודות'),h('p',{class:'m-sub'},'מצאו את הרמזים. פתרו יחד את החידה.')),h('div',{class:'m-progress'},h('label',{},`${d.solved} מתוך 3 רמזים`),h('progress',{max:3,value:d.solved,'aria-label':'רמזים שנפתרו'}))),image,tabs,h('div',{class:'m-lower'},puzzle,journal));
    root.replaceChildren(main);
  }
  return {update:v=>{state=v;draw();}};
}
