import {h} from './common.js';
const ids=d=>d.codeOrder||['shelf','map','letter'];
const labels={shelf:'ספר',map:'מפה',letter:'מכתב',stars:'טלסקופ',relic:'כד',mechanism:'גלגלים',words:'לשון',culture:'תרבות'};
const CSS=`
.manor3 .m3-light-toggle{position:absolute;right:14px;top:78px;z-index:3;background:#181b16dc;color:#ffe9b5;border:1px solid #e4cb886b;border-radius:8px;padding:7px 11px;font-size:.77rem;min-height:36px}
.manor3 .m3-light-toggle[hidden],.manor3 .m3-object-view[hidden]{display:none}
.manor3 .m3-object-view{position:absolute;inset:0;z-index:4;pointer-events:none;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:26px;direction:rtl;color:#fff0d0;text-align:center;background:linear-gradient(0deg,#141710df,transparent 30%)}
.manor3 .m3-object-view strong{position:absolute;top:22px;font-size:clamp(1.1rem,3vw,1.6rem);color:#ffdf9b;text-shadow:0 2px 9px #000}
.manor3 .m3-object-view span{font-size:.86rem;margin-bottom:10px;color:#f0ead7}
.manor3 .m3-object-view button{pointer-events:auto;background:#e6cb86;color:#242114;border:0;font-weight:700;border-radius:8px;padding:10px 15px;min-height:44px}
.manor3 .m3-object-open .m3-location,.manor3 .m3-object-open .m3-guide,.manor3 .m3-object-open .m3-cross,.manor3 .m3-object-open .m3-prompt,.manor3 .m3-object-open .m3-pad,.manor3 .m3-object-open .m3-help,.manor3 .m3-object-open .m3-light-toggle,.manor3 .m3-object-open .m3-compass{visibility:hidden}
@media(max-width:650px){.manor3 .m3-light-toggle{right:9px;top:79px;font-size:.69rem;padding:5px 8px}.manor3 .m3-object-view{padding:16px}.manor3 .m3-object-view span{font-size:.75rem}}

.manor3 .m3-compass{position:absolute;left:50%;top:16px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;z-index:3;direction:rtl;background:#22241be8;border:1px solid #e6cb866e;color:#ffe19a;border-radius:24px;padding:6px 11px;pointer-events:none;font-size:.78rem;box-shadow:0 4px 12px #0005}.manor3 .m3-compass[hidden]{display:none}.manor3 .m3-compass b{display:block;font-size:1.4rem;line-height:1;color:#ffd87d}.manor3 .m3-rescue{color:#e5ca87;font-size:.76rem}.manor3 .m3-reward{display:grid;gap:8px;margin-top:12px}.manor3 .m3-reward button{text-align:right;line-height:1.5}.manor3 .m3-reward small{display:block;font-weight:400;color:#dbd2bd}.manor3 .m3-reward .m3-primary small{color:#403522}@media(max-width:650px){.manor3 .m3-compass{top:65px;font-size:.68rem}}

.manor3{--gold:#e6cb86;--ink:#f8efde;--muted:#c9c1ad;--surface:#1f211c;--line:#ffffff1e;color:var(--ink);background:#151712;overflow:hidden;border:1px solid #4b4637;border-radius:18px;box-shadow:0 13px 40px #0006;direction:rtl}
.manor3 *{box-sizing:border-box}
.manor3 .m3-banner{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;padding:14px 18px;background:linear-gradient(115deg,#23291f,#332b20);border-bottom:1px solid #6b59463d}
.manor3 .m3-kicker{font-size:.72rem;font-weight:700;letter-spacing:.06em;color:#d5c3a2}
.manor3 .m3-banner h1{font-family:inherit;font-size:clamp(1.15rem,3vw,1.7rem);line-height:1.25;margin:4px 0;color:#ffe8ae;font-weight:750}
.manor3 .m3-banner p{font-size:.87rem;line-height:1.65;margin:2px 0 0;color:#e4dccd}
.manor3 .m3-mission-count{text-align:center;color:#d7c9ad;font-size:.78rem}
.manor3 .m3-progress{height:7px;width:110px;display:block;margin:7px 0 5px;accent-color:#e6cb86}
.manor3 .m3-stage{position:relative;isolation:isolate;width:100%;height:min(70vh,690px);min-height:380px;background:#322b20;overflow:hidden;direction:ltr;touch-action:auto}
.manor3 .m3-canvas{display:block;position:absolute;inset:0;width:100%;height:100%;outline:none;cursor:crosshair;touch-action:none;z-index:0}
.manor3 .m3-location{position:absolute;left:14px;top:14px;right:auto;border:1px solid #e8d7ad4d;background:#161711dc;padding:8px 13px;border-radius:6px;color:#fff0d0;direction:rtl;font-size:.85rem;line-height:1.3;pointer-events:none;z-index:2;box-shadow:0 3px 18px #0003}
.manor3 .m3-location strong{font-weight:700;display:block;color:#f8e0a8}
.manor3 .m3-location small{color:#cfc5b0;font-size:.69rem}.manor3 .m3-location .m3-clue-count{display:block;color:#ffe08d;font-weight:700;margin-top:4px;max-width:180px}
.manor3 .m3-guide{position:absolute;right:14px;top:14px;color:white;background:#1b201bd9;border:1px solid #fffffe2c;border-radius:6px;padding:8px 12px;direction:rtl;font-size:.76rem;line-height:1.25;z-index:2;pointer-events:none}
.manor3 .m3-guide span{color:#e6cd97}
.manor3 .m3-cross{position:absolute;top:50%;left:50%;width:6px;height:6px;transform:translate(-50%,-50%);border-radius:50%;border:1px solid #fff9;box-shadow:0 0 2px #000;pointer-events:none;z-index:1}
.manor3 .m3-prompt{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);max-width:85%;padding:9px 15px;background:#11150ee0;border:1px solid #e6cb8677;border-radius:6px;text-align:center;color:#ffe8b4;direction:rtl;white-space:normal;font-size:.93rem;line-height:1.4;z-index:2;pointer-events:none}
.manor3 .m3-prompt:empty{display:none}
.manor3 .m3-pad{display:none;position:absolute;left:19px;bottom:23px;width:99px;height:99px;border:1px solid #fff9;border-radius:50%;background:#0d140e57;box-shadow:inset 0 0 0 9px #0002;align-items:center;justify-content:center;z-index:3;touch-action:none}
.manor3 .m3-pad-knob{width:38px;height:38px;border:1px solid #fbf3d7cc;border-radius:50%;background:#c6ba9166;pointer-events:none;box-shadow:0 3px 8px #0007}
.manor3 .m3-help{position:absolute;bottom:14px;right:14px;z-index:3;direction:rtl}
.manor3 .m3-help button{border:1px solid #e4cb8866;background:#151712d9;color:#f8edcd;padding:7px 11px;min-height:36px;font-size:.78rem;border-radius:8px}
.manor3 .m3-loading{position:absolute;inset:0;background:linear-gradient(#191910b5,#17190fe6),url('/manor/hall1.webp') center/cover;display:grid;place-content:center;justify-items:center;color:#ffefd0;text-align:center;direction:rtl;z-index:5;padding:25px}
.manor3 .m3-loading h2{font-size:1.5rem;margin:0 0 9px}.manor3 .m3-loading p{color:#ded5c3;line-height:1.6;max-width:32rem}
.manor3 .m3-loading progress{width:min(280px,75vw);height:10px;accent-color:#e6cb86}
.manor3 .m3-loading button{background:#e6cb86;color:#242114;min-height:44px;border:0;font-weight:700}
.manor3 .m3-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 16px;background:#1d211a;flex-wrap:wrap}
.manor3 .m3-journal{display:flex;align-items:center;gap:6px;color:#cdc4af;font-size:.82rem;flex-wrap:wrap}
.manor3 .m3-token{display:inline-flex;align-items:center;gap:5px;background:#151911;padding:6px 9px;border:1px solid #6c624d85;border-radius:7px;min-width:56px;font-size:.78rem}
.manor3 .m3-token b{font-size:1.15rem;color:#dfc27d;line-height:1}
.manor3 .m3-token.found{border-color:#77b68b;background:#173324;color:#ccebd6}.manor3 .m3-token.found b{color:#b9e8bc}
.manor3 .m3-count{color:#c8c0ac;font-size:.78rem}
.manor3 .m3-overlay{position:absolute;inset:0;z-index:6;background:#0e100cb0;display:flex;align-items:center;justify-content:center;padding:20px;direction:rtl;overflow:auto;touch-action:pan-y}
.manor3 .m3-overlay:empty{display:none}
.manor3 .m3-panel{width:min(100%,550px);max-height:100%;overflow:auto;background:#25271f;border:1px solid #c7ab687f;box-shadow:0 18px 40px #0007;border-radius:15px;padding:20px;color:#f6f0dc;touch-action:pan-y}
.manor3 .m3-panel h2{font-family:inherit;font-size:1.5rem;color:#ffe2a0;margin:0 0 8px;line-height:1.35}
.manor3 .m3-panel p{line-height:1.7;font-size:.96rem;color:#e3dac8;margin:6px 0 14px}
.manor3 .m3-panelhead{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.manor3 button{cursor:pointer}
.manor3 button:focus-visible,.manor3 input:focus-visible{outline:2px solid #ffe3a4;outline-offset:3px}
.manor3 button:disabled{opacity:.48;cursor:default}
.manor3 .m3-close{background:transparent;border:1px solid #e6cb8655;color:#f7e6c3;min-width:34px;min-height:34px;padding:2px;font-size:1.1rem;border-radius:7px}
.manor3 .m3-choices{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.manor3 .m3-choices button,.manor3 .m3-secondary{background:#383a30;border:1px solid #74664a;color:#f8efdc;min-height:44px;padding:8px 12px;border-radius:8px;font-weight:650}
.manor3 .m3-choices button:hover:not(:disabled),.manor3 .m3-secondary:hover:not(:disabled){background:#53503b}
.manor3 .m3-primary{background:#e6cb86;color:#292315;border:1px solid #e6cb86;min-height:45px;font-weight:750;padding:9px 14px;border-radius:8px}
.manor3 .m3-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px}
.manor3 .m3-order{display:flex;flex-wrap:wrap;gap:6px;min-height:40px;padding:8px;border:1px dashed #88754e;border-radius:8px}
.manor3 .m3-order span{background:#cfb475;color:#252014;border-radius:5px;padding:5px 8px;font-weight:700}.manor3 .m3-order .empty{background:transparent;color:#cfc5aa;font-weight:500}
.manor3 .m3-paper{background:#e4d0a1;color:#35291d;border-radius:7px;border:1px solid #b19558;padding:15px;font-weight:650;line-height:1.8}
.manor3 .m3-feedback{margin:10px 0 0;border-radius:7px;background:#3d3729;padding:9px 11px;color:#f5e4b6;line-height:1.5;font-size:.9rem}
.manor3 .m3-feedback.bad{color:#ffc5b3;background:#522d24}.manor3 .m3-feedback.good{color:#c7f6d4;background:#244634}
.manor3 .m3-code{display:flex;justify-content:center;align-items:center;min-height:74px;font-size:3rem;font-weight:800;color:#f7d687;background:#171e14;border:1px solid #bfa36a66;border-radius:9px;margin:12px 0}
.manor3 .m3-pin{max-width:100%;width:min(240px,100%)!important;min-height:44px;font-size:1.5rem!important;direction:ltr;text-align:center;letter-spacing:.4em;background:#151811!important;color:#f9df9b!important;border:1px solid #958356!important;border-radius:8px!important}
@media(pointer:coarse){.manor3 .m3-pad{display:flex}.manor3 .m3-prompt{bottom:26px;left:128px;right:86px;transform:none;max-width:none;font-size:.75rem;padding:7px}.manor3 .m3-cross{display:none}}
@media(max-width:650px){.manor3{border-radius:10px}.manor3 .m3-banner{padding:10px 11px;gap:6px}.manor3 .m3-banner h1{font-size:1.12rem}.manor3 .m3-banner p{font-size:.76rem;line-height:1.45}.manor3 .m3-kicker{font-size:.65rem}.manor3 .m3-progress{width:58px}.manor3 .m3-mission-count{font-size:.64rem}.manor3 .m3-stage{height:61svh;min-height:325px;max-height:630px}.manor3 .m3-location{top:9px;left:9px;padding:7px 9px;font-size:.74rem}.manor3 .m3-guide{right:9px;top:9px;font-size:.65rem;max-width:135px;padding:7px}.manor3 .m3-footer{padding:8px 9px;gap:5px}.manor3 .m3-journal{font-size:.72rem}.manor3 .m3-token{min-width:45px;padding:5px 7px}.manor3 .m3-overlay{padding:10px}.manor3 .m3-panel{padding:14px}.manor3 .m3-panel h2{font-size:1.28rem}.manor3 .m3-panel p{font-size:.89rem}.manor3 .m3-actions button{flex:1}}
`;
function style(){if(!document.getElementById('manor3-style'))document.head.append(h('style',{id:'manor3-style'},CSS));}
export default function createManor3(root,api){
 style();let state=null,world=null,selected=null,order=[],pin='',pending=false,localError='',fallback=null,loadingError=false,clockOffset=0,autoBusy=false,lastAuto=0,worldStarted=false;
 const banner=h('header',{class:'m3-banner'}),stage=h('div',{class:'m3-stage'}),loc=h('div',{class:'m3-location','aria-live':'polite'}),prompt=h('div',{class:'m3-prompt'}),overlay=h('div',{class:'m3-overlay'}),footer=h('div',{class:'m3-footer'});
 const coarse=matchMedia('(pointer:coarse)').matches;
 const guide=h('div',{class:'m3-guide'},coarse?'גררו כדי להביט · געו ברצפה כדי ללכת':'WASD / חצים לתנועה',h('div',{},h('span',{},coarse?'אפשר גם להשתמש בידית התנועה':'גררו את המבט · לחצו על הרצפה')));
 const arrow=h('b',{'aria-hidden':'true'},'↑'),compass=h('div',{class:'m3-compass',hidden:true},arrow,'עקבו אחר חצי הזהב');
 const rescueStatus=h('span',{class:'m3-rescue','aria-live':'off'});
 const progress=h('progress',{max:1,value:0,'aria-label':'טעינת הווילה'}),loader=h('div',{class:'m3-loading'},h('h2',{},'פותחים את דלתות הווילה'),h('p',{},'טוענים את הבית, הרהיטים והתאורה שנוצרו ב-Blender.'),progress);
 const pad=h('div',{class:'m3-pad','aria-label':'ידית תנועה'},h('div',{class:'m3-pad-knob'}));
 const help=h('div',{class:'m3-help'},h('button',{type:'button',onclick:()=>{selected='help';world?.pause(true);drawPanel();}},'איך זזים?'));
 const lightToggle=h('button',{class:'m3-light-toggle',type:'button',hidden:true,'aria-pressed':'false','aria-label':'החלפת תאורת יום וערב'},'☀ תאורת יום');
 stage.append(loc,guide,lightToggle,compass,h('div',{class:'m3-cross','aria-hidden':'true'}),prompt,pad,help,overlay,loader);
 root.replaceChildren(h('div',{class:'manor3'},banner,stage,footer));
 function close(){selected=null;order=[];pin='';localError='';drawPanel();world?.pause(false);world?.focus();}
 async function inspect(id,spot,pos){if(!state||state.data.over||pending)return;
  if(state.data.layout>=6&&spot&&id!=='chest'){const m=state.data.mission;pending=true;try{await api.act({type:'inspect',id,spot,questionId:m.questionId,x:pos.x,y:pos.y});if(state.data.layout>=7?!state.data.tasks[id]?.question||state.data.tasks[id].questionId!==m.questionId:state.data.mission?.spot!==spot)return;}catch(e){prompt.textContent=e?.message||'לא ניתן לפתוח את החידה';return;}finally{pending=false;}}
  selected=id;order=[];pin='';localError='';world?.pause(true);drawPanel();}
 async function send(a){
  if(pending||!state||state.data.over)return;
  pending=true;localError='';drawPanel();
  try{await api.act(a);if(a.type==='answer'){order=[];if(state.data.layout>=6&&state.data.mission?.id===a.id&&state.data.mission?.questionId!==a.questionId){close();prompt.textContent=state.data.layout>=7?'נכון! נשארו '+state.data.roomClues?.remaining+' רמזים בחדר.':'נכון! חפשו עכשיו את '+state.data.mission.spotLabel;}}if(a.type==='unlock')pin='';if(a.type==='rescue_reward'||a.type==='rescue_skip')close();}
  catch(e){localError=e?.message||'לא הצלחנו לעדכן את המסע. נסו שוב.';}
  finally{pending=false;drawPanel();}
 }
 function openClassic(){
  if(fallback||!state)return;
  loader.replaceChildren(h('h2',{},'טוענים את גרסת התמונות…'));
  world?.dispose();clearInterval(rescueTimer);
  import('./manor.js?v=8').then(m=>{fallback=m.default(root,api);fallback.update(state);}).catch(()=>{loader.replaceChildren(h('p',{},'לא ניתן היה לטעון את המשחק. רעננו את הדף.'));});
 }
 const begin=async()=>{
  try{
   const m=await import(state.data.layout>=7?'./manor-world-v9.js?v=9':state.data.layout>=6?'./manor-world-v7.js?v=7':state.data.layout>=5?'./manor-world-v6.js?v=6':'./manor-world.js?v=4');
   world=await m.createWorld(stage,{
    loading:v=>{progress.value=v;},
    move:to=>api.act({type:'move',to}),
    inspect,
    location:()=>drawHUD(),
    direction:a=>{compass.hidden=a===null;if(a!==null)arrow.style.transform='rotate('+(-a*180/Math.PI)+'deg)';},
    prompt:t=>{if(prompt.textContent!==t)prompt.textContent=t;}
   });
   loader.remove();lightToggle.hidden=state.data.layout<7;if(state)world.update(state);world.focus();
  }catch(e){
   loadingError=true;console.error('Manor 3D load failed',e);
   loader.replaceChildren(h('h2',{},'לא ניתן להפעיל תלת־ממד במכשיר הזה'),h('p',{},'ייתכן שהדפדפן אינו תומך ב-WebGL או שהטעינה נכשלה. אפשר להמשיך באותה החידה בתצוגת התמונות.'),h('button',{type:'button',onclick:openClassic},'מעבר לגרסת התמונות'),h('button',{type:'button',class:'m3-secondary',onclick:()=>location.reload()},'ניסיון חוזר'));
  }
 };
 function serverNow(){return Date.now()+clockOffset;}
 function rescueTick(){
  if(!root.isConnected){clearInterval(rescueTimer);return;}
  if(!state||fallback||!world||loadingError||document.hidden||state.data.over)return;
  const d=state.data,r=d.rescue;if(!r)return;
  if(d.mission?.arrived){rescueStatus.textContent='הגעתם ליעד';return;}
  if(r.guiding){rescueStatus.textContent='חצי הכוונה פעילים';return;}
  if(r.phase==='waiting')rescueStatus.textContent='שאלת דרך בעוד '+Math.max(0,Math.ceil((r.nextAt-serverNow())/1000))+' שנ׳';
  else rescueStatus.textContent='שאלת דרך זמינה';
  if(selected||pending||autoBusy||performance.now()-lastAuto<3000)return;
  if(r.phase==='question'||r.phase==='reward'){inspect('rescue');return;}
  if(r.phase==='waiting'&&serverNow()>=r.nextAt){
   autoBusy=true;lastAuto=performance.now();inspect('rescue');
   send({type:'rescue_open',mission:d.mission.id}).finally(()=>{autoBusy=false;if(state?.data.rescue?.phase==='waiting'&&!state?.data.feedback?.id){close();}});
  }
 }
 const rescueTimer=setInterval(rescueTick,800);
 function skipRescue(){
  if(pending)return;
  const r=state?.data.rescue,m=state?.data.mission;
  if(!r||!m||!['question','reward'].includes(r.phase)){close();return;}
  send({type:'rescue_skip',mission:m.id});
 }

 function drawHUD(){
  if(!state||fallback)return;
  const d=state.data,m=d.mission,c=d.roomClues;
  const clueCount=c?(c.remaining===0?'כל הרמזים בחדר נפתרו':c.remaining===1?'נותר רמז אחד בחדר':'נותרו '+c.remaining+' רמזים בחדר'):'';
  banner.replaceChildren(h('div',{},h('div',{class:'m3-kicker'},'הווילה של מנאטינג · מסע הסודות בתלת־ממד'),h('h1',{},d.over?'תיבת הסודות נפתחה!':m?.title||'מסע הסודות'),h('p',{},d.over?'המסע הושלם!':d.layout>=7&&m?.arrived&&m.id!=='chest'?clueCount:m?.clue||'')),h('div',{class:'m3-mission-count'},d.over?'✓ הושלם':m?.arrived?'✓ החדר נמצא':'משימה '+(d.solved+1)+' מתוך '+(ids(d).length+1),h('progress',{class:'m3-progress',max:d.questionsTotal??3,value:d.questionsAnswered??d.solved}),(d.questionsAnswered??d.solved)+'/'+(d.questionsTotal??3)+' שאלות · '+d.solved+'/'+ids(d).length+' ספרות'));
  loc.replaceChildren(h('small',{},['observatory','relicroom','workshop','landing2'].includes(d.location)?'קומה שלישית':['upperstudy','salon','landing'].includes(d.location)?'קומה שנייה':d.location==='stairs2'?'בין שנייה לשלישית':d.location==='stairs'?'בין הקומות':'קומת הכניסה'),h('strong',{},d.locationName||'מבואת הווילה'),...(c&&!c.active?[h('small',{class:'m3-clue-count'},'● '+clueCount+(c.remaining?' · טרם נפתחו':''))]:[]));
  footer.replaceChildren(h('div',{class:'m3-journal'},'יומן המסע:',...ids(d).map(id=>h('span',{class:'m3-token'+(d.tasks[id].solved?' found':'')},labels[id],h('b',{},d.tasks[id].digit??'—')))),h('div',{class:'m3-count'},'רמה: '+(d.difficultyName||'בינוני')+' · '+d.discovered+'/'+(d.discoveredTotal||5)+' חדרים · '+state.players.length+' חוקרים',h('div',{},rescueStatus)));
 }
 function button(label,fn,primary=false,disabled=false){return h('button',{type:'button',class:primary?'m3-primary':'m3-secondary',disabled:pending||disabled,onclick:fn},label);}
 function drawPanel(){
  if(!state||fallback)return;
  const d=state.data;
  if(!selected&&!d.over){overlay.replaceChildren();return;}
  const feedback=d.feedback?.id===selected?d.feedback:null;
  let title='',body=null;
  if(d.over){title='פתחתם את תיבת הסודות!';body=h('div',{},h('div',{class:'m3-code'},'✦'),h('p',{},'כל שאלות חדרי המשימה נפתרו. הצלחתם לחבר את הקוד ולפתוח את התיבה!'),h('p',{},'אפשר להתחיל שוב באמצעות כפתור המשחק החוזר מתחת לווילה.'));}
  else if(selected==='help'){
   title='חקירת הווילה';body=h('div',{},h('p',{},coarse?'• געו ברצפה או בדלת כדי ללכת אליה. גררו את התמונה כדי לסובב את הראש. אפשר להשתמש בידית העגולה כדי ללכת לכל כיוון.':'• לחצו על הרצפה או על דלת כדי להתקדם. גררו בעכבר כדי להביט מסביב, או השתמשו ב-WASD לתנועה ובחצים לסיבוב.'),h('p',{},'• הדלתות נפתחות כשמתקרבים אליהן. אפשר לעלות במדרגות ולרדת בחזרה. אין מעבר דרך קירות או דלתות נעולות.'),h('p',{},'• התקרבו לחפץ ולחצו עליו כדי לגלות את החידה. בכל חדר שלוש שאלות. בכל חדר חפשו את העיגולים הצהובים. בכל משחק מיקומם משתנה. לאחר פתרון רמז, העיגול שלו נעלם. ההתקדמות משותפת; הניקוד אישי.'),...(d.layout>=7?[h('p',{},'• לחצו גם על חפצים רגילים: מגירות נפתחות, גלובוס מסתובב, מנורות נדלקות וחפצי עתיקות ניתנים לבחינה מקרוב. העיגולים הצהובים נשארים הרמזים האמיתיים. החליפו תאורת יום וערב בכפתור התאורה.')]:[]),h('p',{},'• אם לא מצאתם את החדר בזמן, שאלת דרך תופיע. תשובה נכונה מזכה בחצים או בקפיצה אל הכניסה.'),h('div',{class:'m3-actions'},button('חזרה למסע',close,true),button('גרסת התמונות',openClassic)));
  }
  else if(selected==='rescue'){
   const r=d.rescue,m=d.mission;title='קפיצת הדרך';
   if(m?.arrived){close();return;}
   if(r?.phase==='reward'){
    body=h('div',{},h('p',{},'מצוין! הרווחתם עזרה במסע. בחרו איך להמשיך:'),h('div',{class:'m3-reward'},
      h('button',{class:'m3-primary',disabled:pending,onclick:()=>send({type:'rescue_reward',mission:m.id,reward:'jump'})},'✦ קפיצת הדרך',h('small',{},'הגיעו סמוך לכניסה לחדר, והמשיכו משם ברגל. (40− נקודות)')),
      h('button',{class:'m3-secondary',disabled:pending,onclick:()=>send({type:'rescue_reward',mission:m.id,reward:'guide'})},'↑ חצי זהב',h('small',{},'המשיכו לחקור בעצמכם עם נתיב מסומן על הרצפה. (20− נקודות)'))));
   }else if(r?.phase==='question'){
    body=h('div',{},h('p',{},'עוד לא מצאתם את החדר? תשובה נכונה תעניק קפיצת דרך או מסלול מואר.'),h('p',{},r.question),
      h('div',{class:'m3-choices'},r.options.map(opt=>button(opt,()=>send({type:'rescue_answer',mission:m.id,token:r.token,answer:opt})))),h('div',{class:'m3-actions'},button('אמשיך לחפש בעצמי',skipRescue)));
   }else body=h('div',{},h('p',{},d.feedback?.id==='rescue'?d.feedback.text:pending?'מכינים שאלת דרך…':'אפשר להמשיך לחפש את החדר.'),!pending?button('המשך המסע',close,true):null);
  }
  else if(selected==='chest'){
   title='תיבת הסודות';
   if(d.mission?.id!=='chest'){body=h('div',{},h('p',{},'התיבה נעולה. כשתאספו את כל הספרות, חזרו לכאן.'),button('המשך המסע',close,true));}
   else{
    const form=h('form',{class:'m3-actions',onsubmit:e=>{e.preventDefault();if(pin.length===ids(d).length)send({type:'unlock',code:pin});}});
    const inp=h('input',{class:'m3-pin',type:'text',inputmode:'numeric',maxlength:ids(d).length,pattern:'[0-9]{'+ids(d).length+'}',autocomplete:'off',value:pin,'aria-label':'קוד התיבה',placeholder:'_'.repeat(ids(d).length)});
    const sub=h('button',{type:'submit',class:'m3-primary',disabled:pending||pin.length!==ids(d).length},'פתחו את התיבה');
    inp.addEventListener('input',()=>{pin=inp.value.replace(/[^0-9]/g,'').slice(0,ids(d).length);inp.value=pin;sub.disabled=pending||pin.length!==ids(d).length;});
    form.append(inp,sub);body=h('div',{},h('p',{},'הקלידו את הספרות לפי הסדר ביומן: '+ids(d).map(id=>labels[id]).join(' ← ')+'.'),form);
   }
  }else{
   const t=d.tasks[selected];if(!t){close();return;}title=t.title+(!t.solved&&t.total>1?' · שאלה '+(t.completed+1)+' מתוך '+t.total:'');
   if(t.solved){body=h('div',{},h('p',{},'נמצאה ספרה! הספרה נשמרה ביומן של כל השחקנים.'),h('div',{class:'m3-code'},t.digit),button('המשך למשימה הבאה',close,true));}
   else if(!t.question||!d.mission?.arrived||d.mission.id!==selected){body=h('div',{},h('p',{},'עדיין לא הגיע הזמן לפתוח את החידה הזו. המשיכו לחפש את החדר הנדרש במשימה הנוכחית.'),button('המשך המסע',close,true));}
   else if(t.kind==='choice'){body=h('div',{},h('p',{},t.question),t.poem?h('div',{class:'m3-paper'},t.poem.map(line=>h('div',{},line))):null,h('div',{class:'m3-choices'},t.options.map(opt=>button(opt,()=>send({type:'answer',id:selected,questionId:t.questionId,answer:[opt]})))),h('div',{class:'m3-actions'},button('קבלת רמז',()=>send({type:'hint',id:selected,questionId:t.questionId}))));}
   else{body=h('div',{},h('p',{},t.question),h('div',{class:'m3-order','aria-live':'polite'},order.length?order.map((x,i)=>h('span',{},(i+1)+'. '+x)):h('span',{class:'empty'},'בחרו את הפריט הראשון')),h('div',{class:'m3-choices'},t.options.map(opt=>button(opt,()=>{order.push(opt);drawPanel();},false,order.includes(opt)))),h('div',{class:'m3-actions'},button('בדיקת הסדר',()=>send({type:'answer',id:selected,questionId:t.questionId,answer:order.slice()}),true,order.length!==t.options.length),button('ביטול בחירה',()=>{order.pop();drawPanel();},false,!order.length),button('קבלת רמז',()=>send({type:'hint',id:selected,questionId:t.questionId}))));}
  }
  overlay.replaceChildren(h('section',{class:'m3-panel',role:'dialog','aria-modal':'true','aria-label':title},h('div',{class:'m3-panelhead'},h('h2',{},title),!d.over?h('button',{class:'m3-close',type:'button','aria-label':'סגירה',disabled:pending,onclick:selected==='rescue'?skipRescue:close},'×'):null),body,
    (localError||feedback)&&!d.over?h('div',{class:'m3-feedback '+(localError||feedback?.ok===false?'bad':feedback?.ok===true?'good':''),role:'status'},localError||feedback.text):null,
    pending?h('p',{role:'status'},'בודקים…'):null));
 }
 return {update:v=>{
   const old=state;if(selected&&old?.data.tasks[selected]?.questionId!==v.data.tasks[selected]?.questionId){order=[];localError='';}state=v;if(v.data.layout>=6&&selected&&old?.data.mission?.questionId!==v.data.mission?.questionId&&old?.data.mission?.id===selected&&!v.data.tasks[selected]?.solved){close();}if(Number.isFinite(v.now))clockOffset=v.now-Date.now();if(old?.data.mission?.id!==v.data.mission?.id&&selected==='rescue')close();if(fallback){fallback.update(v);return;}
   drawHUD();if(!worldStarted){worldStarted=true;begin();}world?.update(v);rescueTick();if(didFinish(v))world?.pause(true);drawPanel();
 }};
 function didFinish(v){return v.data.over;}
}
