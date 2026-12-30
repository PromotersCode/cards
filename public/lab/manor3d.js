import {h} from './common.js';
const ids=d=>d.codeOrder||['shelf','map','letter'];
const labels={scripts:'כתבים',garden:'צמחים',music:'נגינה',timehall:'זמן',shelf:'ספר',map:'מפה',letter:'מכתב',stars:'טלסקופ',relic:'כד',mechanism:'גלגלים',words:'לשון',culture:'תרבות'};
const avatars=['cartographer','explorer','scholar','archivist','inventor','naturalist','storyteller','detective'];
const portrait=id=>{const n=Math.max(0,avatars.indexOf(id));return h('span',{class:'m3-portrait',style:'background-position:'+(n%4*100/3)+'% '+(n<4?0:100)+'%','aria-hidden':'true'});};
const floorNames=['קומת הכניסה','קומה שנייה','קומה שלישית'];
const floorOf=id=>['observatory','relicroom','workshop','landing2','stairs2'].includes(id)?2:['music','timehall','upperstudy','salon','landing','stairs'].includes(id)?1:0;
const floorLabel=id=>id==='stairs2'?'בין קומה שנייה לשלישית':id==='stairs'?'בין קומת כניסה לשנייה':floorNames[floorOf(id)];
// Schematic only: no destinations, clue coordinates, or movement actions.
const plans=[
 [['stairs','1/2/2/3','corridor','מדרגות'],['hall2','2/2/4/3','corridor','מסדרון'],['future2','2/1/3/2','locked','נעול'],['future3','2/3/3/4','locked','נעול'],['study','3/1/4/2'],['future1','3/3/4/4','locked','נעול'],['library','4/1/5/2'],['hall1','4/2/5/3','corridor','מבואה'],['maproom','4/3/5/4']],
 [['stairs2','1/2/2/3','corridor','מדרגות מעלה'],['upperstudy','2/1/4/2'],['landing','2/2/4/3','corridor','מסדרון'],['salon','2/3/4/4'],['stairs','4/2/5/3','corridor','מדרגות מטה']],
 [['workshop','1/1/2/4'],['observatory','2/1/4/2'],['landing2','2/2/4/3','corridor','מסדרון'],['relicroom','2/3/4/4'],['stairs2','4/2/5/3','corridor','מדרגות מטה']]
];
const toolsList=[['map','▧','מפה'],['journal','▤','יומן'],['rank','♜','ניקוד'],['light','☀','תאורה'],['settings','⚙','הגדרות'],['fullscreen','⛶','מסך מלא']];
const panels=new Set(['tool-map','tool-journal','tool-rank','tool-settings','tool-help']);
function style(){if(!document.getElementById('manor3-style'))document.head.append(h('link',{id:'manor3-style',rel:'stylesheet',href:'/lab/manor-ui-v12.css?v=12'}));}
export default function createManor3(root,api){
 style();let state=null,world=null,selected=null,order=[],pin='',pending=false,localError='',fallback=null,loadingError=false,clockOffset=0,autoBusy=false,lastAuto=0,worldStarted=false,switchingClassic=false,mapFloor=0,known={},visitKey='',oldOverflow=null;
 const banner=h('header',{class:'m3-banner'}),stage=h('div',{class:'m3-stage'}),loc=h('div',{class:'m3-location','aria-live':'polite'}),prompt=h('div',{class:'m3-prompt'}),overlay=h('div',{class:'m3-overlay'}),footer=h('div',{class:'m3-footer'});
 const coarse=matchMedia('(pointer:coarse)').matches;
 const guide=h('div',{class:'m3-guide'},coarse?'גררו כדי להביט · געו ברצפה כדי ללכת':'WASD לתנועה · חצים למבט',h('div',{},h('span',{},coarse?'אפשר גם להשתמש בידית התנועה':'גררו את המבט · לחצו על הרצפה')));
 const arrow=h('b',{'aria-hidden':'true'},'↑'),compass=h('div',{class:'m3-compass',hidden:true},arrow,'עקבו אחר חצי הזהב');
 const rescueStatus=h('span',{class:'m3-rescue','aria-live':'off'});
 const progress=h('progress',{max:1,value:0,'aria-label':'טעינת הווילה'}),loader=h('div',{class:'m3-loading'},h('h2',{},'פותחים את דלתות הווילה'),h('p',{},'טוענים את אזור הכניסה. יתר חלקי הווילה נטענים כשמתקרבים אליהם.'),progress);
 const pad=h('div',{class:'m3-pad','aria-label':'ידית תנועה'},h('div',{class:'m3-pad-knob'}));
 const lightToggle=h('button',{class:'m3-light-toggle',type:'button',hidden:true,'aria-pressed':'false','aria-label':'החלפת תאורת יום וערב'},'☀ תאורת יום');
 stage.append(loc,guide,lightToggle,compass,h('div',{class:'m3-cross','aria-hidden':'true'}),prompt,pad,overlay,loader);
 const shell=h('div',{class:'manor3'},banner,stage,footer),dock=h('nav',{class:'m3-dock','aria-label':'כלי משחק'}),codeStack=h('div',{class:'m3-code-stack','aria-label':'ספרות שנאספו'}),elapsed=h('b',{},'00:00'),toolButtons={};
 for(const [id,icon,label] of toolsList){const b=h('button',{type:'button',class:'m3-tool','aria-pressed':'false','aria-label':label,onclick:()=>id==='light'?toggleLight():id==='fullscreen'?toggleFullscreen():openTool(id)},h('span',{class:'m3-symbol','aria-hidden':'true'},icon),h('span',{class:'m3-tool-label'},label));toolButtons[id]=b;dock.append(b);}
 footer.append(dock,h('div',{class:'m3-footer-state'},'קוד התיבה',codeStack,rescueStatus));
 root.replaceChildren(shell);
 const meIdx=()=>state?.me?.idx??0;
 const full=()=>document.fullscreenElement===shell||shell.classList.contains('m3-immersive');
 function syncTools(){for(const [id,b] of Object.entries(toolButtons)){b.setAttribute('aria-pressed',String(id==='light'?lightToggle.getAttribute('aria-pressed')==='true':id==='fullscreen'?full():'tool-'+id===selected));}
  toolButtons.light.disabled=!world||state?.data.layout<7||loadingError;
  const busyPanel=!!(selected&&!panels.has(selected))||pending||!!state?.data.over;
  toolButtons.map.disabled=!state||state.data.layout<7||busyPanel;
  for(const id of ['journal','rank','settings'])toolButtons[id].disabled=busyPanel;
  const chip=banner.querySelector('.m3-score-chip');if(chip)chip.disabled=busyPanel;
  const night=lightToggle.getAttribute('aria-pressed')==='true';toolButtons.light.firstChild.textContent=night?'☾':'☀';toolButtons.light.setAttribute('aria-label',night?'תאורת ערב — החלפה ליום':'תאורת יום — החלפה לערב');
  toolButtons.fullscreen.lastChild.textContent=full()?'צמצום':'מסך מלא';toolButtons.fullscreen.setAttribute('aria-label',full()?'יציאה ממסך מלא':'מסך מלא');
 }
 function openTool(id){if(!state||state.data.over||pending||selected&&!panels.has(selected))return;if(selected==='tool-'+id){close();return;}if(id==='map')mapFloor=floorOf(state.data.location);selected='tool-'+id;localError='';world?.pause(true);drawPanel();overlay.querySelector('.m3-close')?.focus({preventScroll:true});}
 function toggleLight(){if(!world||state?.data.layout<7||pending)return;lightToggle.click();syncTools();if(selected==='tool-settings')drawPanel();else if(!selected&&!stage.classList.contains('m3-object-open'))world.focus();}
 function leaveImmersive(){shell.classList.remove('m3-immersive');if(oldOverflow!==null){document.body.style.overflow=oldOverflow;oldOverflow=null;}}
 async function toggleFullscreen(){if(full()){leaveImmersive();if(document.fullscreenElement===shell)await document.exitFullscreen().catch(()=>{});}
  else{try{if(!shell.requestFullscreen)throw Error();await shell.requestFullscreen();}catch{oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';shell.classList.add('m3-immersive');}}
  syncTools();if(selected==='tool-settings')drawPanel();else if(!selected&&!stage.classList.contains('m3-object-open'))world?.focus();}
 const onFull=()=>syncTools();document.addEventListener('fullscreenchange',onFull);
 const onKey=e=>{if(e.key==='Escape'&&!pending&&selected&&panels.has(selected)){e.preventDefault();close();}else if(e.key==='Escape'&&!selected&&!stage.classList.contains('m3-object-open')&&shell.classList.contains('m3-immersive'))toggleFullscreen();};window.addEventListener('keydown',onKey);
 function cleanup(){if(document.fullscreenElement===shell)document.exitFullscreen().catch(()=>{});clearInterval(rescueTimer);document.removeEventListener('fullscreenchange',onFull);window.removeEventListener('keydown',onKey);leaveImmersive();}
 function noteVisit(){const d=state.data,key='manor:visited:'+state.code+':'+d.startedAt;if(key!==visitKey){visitKey=key;known={};try{known=JSON.parse(sessionStorage.getItem(key)||'{}')||{};}catch{}}
  for(const id of d.visited||[])known[id]=d.roomNames[id];
  if(d.location&&d.locationName&&known[d.location]!==d.locationName){known[d.location]=d.locationName;try{sessionStorage.setItem(key,JSON.stringify(known));}catch{}}}
 function updateTimer(){if(!state)return;const d=state.data,n=Math.max(0,Math.floor(((d.endedAt||serverNow())-(d.startedAt||serverNow()))/1000)),pad=n=>String(n).padStart(2,'0');elapsed.textContent=(n>=3600?Math.floor(n/3600)+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60);}

 function close(){selected=null;order=[];pin='';localError='';drawPanel();world?.pause(false);world?.focus();}
 async function inspect(id,spot,pos){if(!state||state.data.over||pending||selected)return;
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
  if(fallback||switchingClassic||!state)return;
  switchingClassic=true;
  if(document.fullscreenElement===shell)document.exitFullscreen().catch(()=>{});cleanup();overlay.replaceChildren();stage.append(loader);loader.replaceChildren(h('h2',{},'טוענים את גרסת התמונות…'));
  world?.dispose();
  import('./manor.js?v=12').then(m=>{fallback=m.default(root,api);fallback.update(state);}).catch(()=>{loader.replaceChildren(h('p',{},'לא ניתן היה לטעון את המשחק. רעננו את הדף.'));});
 }
 const begin=async()=>{
  try{
   const m=await import(state.data.layout>=12?'./manor-world-v12.js?v=12':state.data.layout>=7?'./manor-world-v11.js?v=11':state.data.layout>=6?'./manor-world-v7.js?v=7':state.data.layout>=5?'./manor-world-v6.js?v=6':'./manor-world.js?v=4');
   world=await m.createWorld(stage,{
    loading:v=>{progress.value=v;},
    assetBase:api.assetBase,
    move:to=>api.act({type:'move',to}),
    inspect,
    location:()=>drawHUD(),
    direction:a=>{compass.hidden=a===null;if(a!==null)arrow.style.transform='rotate('+(-a*180/Math.PI)+'deg)';},
    prompt:t=>{if(prompt.textContent!==t)prompt.textContent=t;}
   },state);
   if(switchingClassic||fallback||!stage.isConnected){world.dispose();return;}
   loader.remove();lightToggle.hidden=state.data.layout<7;if(state)world.update(state);syncTools();if(selected)world.pause(true);else world.focus();
  }catch(e){
   if(switchingClassic||!stage.isConnected)return;
   loadingError=true;console.error('Manor 3D load failed',e);
   loader.replaceChildren(h('h2',{},'לא ניתן להפעיל תלת־ממד במכשיר הזה'),h('p',{},'ייתכן שהדפדפן אינו תומך ב-WebGL או שהטעינה נכשלה. אפשר להמשיך באותה החידה בתצוגת התמונות.'),h('button',{type:'button',onclick:openClassic},'מעבר לגרסת התמונות'),h('button',{type:'button',class:'m3-secondary',onclick:()=>location.reload()},'ניסיון חוזר'));
  }
 };
 function serverNow(){return Date.now()+clockOffset;}
 function rescueTick(){
  if(!shell.isConnected){cleanup();return;}
  updateTimer();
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
  const player=state.players.find(p=>p.idx===meIdx())||state.players[meIdx()]||{},score=d.scores?.[meIdx()]??0,answered=d.questionsAnswered??d.solved,total=d.questionsTotal??3;
  banner.replaceChildren(h('div',{class:'m3-mission'},h('div',{class:'m3-kicker'},d.over?'מסע הסודות':m?.id==='chest'?'פתיחת התיבה':(d.difficultyName||'בינוני')+' · שלב '+(d.solved+1)+' מתוך '+ids(d).length),
   h('h1',{},d.over?'תיבת הסודות נפתחה!':m?.title||'מסע הסודות'),h('p',{class:m?.arrived&&c?'m3-active-clues':''},d.over?'המסע הושלם!':d.layout>=7&&m?.arrived&&m.id!=='chest'?clueCount:d.layout>=7&&m&&m.id!=='chest'?'קומת היעד: '+floorLabel(m.room):m?.clue||'')),
   h('div',{class:'m3-progress-block'},h('div',{class:'m3-mission-count'},'שאלות',h('strong',{},answered+'/'+total)),h('progress',{class:'m3-progress',max:total,value:answered,'aria-label':'התקדמות בשאלות'}),h('div',{class:'m3-mission-count'},'ספרות בקוד',h('strong',{},d.solved+'/'+ids(d).length))),
   h('div',{class:'m3-stats'},h('button',{class:'m3-score-chip',type:'button','aria-label':'הניקוד האישי — לוח ניקוד',onclick:()=>openTool('rank')},portrait(player.avatar),h('span',{class:'m3-score-text'},h('small',{},player.name||'הניקוד שלי'),h('b',{},score,' ',h('span',{},'נק׳')))),h('div',{class:'m3-timer'},'זמן משחק',elapsed)));
  loc.replaceChildren(h('small',{},floorLabel(d.location)),h('strong',{},d.locationName||'מבואת הווילה'),...(c&&!c.active?[h('small',{class:'m3-clue-count'},'● '+clueCount+(c.remaining?' · טרם נפתחו':''))]:[]));
  codeStack.replaceChildren(...ids(d).map(id=>h('span',{class:d.tasks[id].solved?'found':'',title:labels[id]},d.tasks[id].digit??'·')));
  updateTimer();syncTools();
 }
 function mapBody(d){const rooms=d.layout>=12&&mapFloor<2?(mapFloor===0?
 [['scripts','2/1/3/2'],['garden','2/2/3/3'],['study','3/1/4/3'],['stairs','1/3/2/4','corridor','מדרגות'],['hall2','2/3/4/4','corridor','מסדרון'],['library','4/1/5/3'],['hall1','4/3/5/4','corridor','מבואה'],['maproom','4/4/5/5'],['future1','3/4/4/5','locked','נעול'],['future3','2/4/3/5','locked','נעול']]:
 [['music','1/1/2/2'],['timehall','1/2/2/3'],['stairs2','1/3/2/4','corridor','מדרגות מעלה'],['upperstudy','2/1/4/3'],['landing','2/3/4/4','corridor','גלריה'],['salon','2/4/4/5'],['stairs','4/3/5/4','corridor','מדרגות מטה']]):plans[mapFloor];return h('div',{},
  h('div',{class:'m3-floor-tabs','aria-label':'בחירת קומה להצגה'},floorNames.map((name,i)=>h('button',{type:'button','aria-pressed':String(i===mapFloor),onclick:()=>{mapFloor=i;drawPanel();}},name))),
  h('div',{class:'m3-map-plan'+(d.layout>=12&&mapFloor<2?' wing':''),'aria-label':'תרשים קומה'},rooms.map(([id,area,kind,name])=>h('div',{class:'m3-map-room '+(kind||'')+(d.location===id?' current':''),style:'grid-area:'+area},name||known[id]||'?',d.location===id?h('small',{},'● אתם כאן'):null))),
  h('p',{class:'m3-map-note'},'תרשים התמצאות בלבד. שמות החדרים מתגלים לאחר ביקור. אין סימון של רמזים או יעדים.'));
 }
 function journalBody(d){return h('div',{},h('div',{class:'m3-journal-head'},'ספרות לפי סדר הקוד',h('strong',{},d.solved+' מתוך '+ids(d).length)),h('div',{class:'m3-journal-grid'},ids(d).map(id=>{const t=d.tasks[id];return h('div',{class:'m3-entry'+(t.solved?' found':'')},labels[id],h('b',{},t.digit??'—'),h('small',{},(t.completed??0)+' / '+(t.total??1)+' שאלות'));})),h('p',{},'פתרו את כל הרמזים בחדרים כדי לאסוף את הספרות ולפתוח את התיבה.'));}
 function rankBody(d){const rows=state.players.map((p,i)=>({...p,idx:p.idx??i,score:d.scores?.[p.idx??i]??0,correct:d.correctCounts?.[p.idx??i]??0})).sort((a,b)=>b.score-a.score||b.correct-a.correct||a.idx-b.idx);return h('div',{},h('div',{class:'m3-ranking'},rows.map((p,i)=>h('div',{class:'m3-rank-row'+(p.idx===meIdx()?' you':'')},h('span',{class:'m3-place'},rows.findIndex(r=>r.score===p.score)+1),portrait(p.avatar),h('div',{},h('b',{},p.name+(p.idx===meIdx()?' · אתם':'')),h('small',{},p.correct+' תשובות נכונות')),h('span',{class:'m3-rank-points'},p.score,' נק׳')))),h('p',{},'התקדמות משותפת לכולם, ניקוד אישי לכל חוקר.'));}
 function settingsBody(d){const row=(title,desc,action,fn,disabled=false)=>h('div',{class:'m3-setting-row'},h('div',{},h('strong',{},title),h('small',{},desc)),button(action,fn,false,disabled));return h('div',{},row('תאורת הווילה','יום או ערב',lightToggle.getAttribute('aria-pressed')==='true'?'עברו ליום':'עברו לערב',toggleLight,!world||d.layout<7),row('מסך מלא','הגדילו את שטח המשחק',full()?'צמצום':'הגדלה',toggleFullscreen),row('הוראות תנועה','הליכה, מבט וגילוי רמזים','הוראות',()=>openTool('help')),row('גרסת תמונות','חלופה למכשירים ללא תמיכה בתלת־ממד','מעבר',openClassic));}

 function button(label,fn,primary=false,disabled=false){return h('button',{type:'button',class:primary?'m3-primary':'m3-secondary',disabled:pending||disabled,onclick:fn},label);}
 function drawPanel(){
  if(!state||fallback)return;
  const d=state.data;syncTools();
  if(!selected&&!d.over){overlay.replaceChildren();return;}
  const feedback=d.feedback?.id===selected?d.feedback:null;
  let title='',body=null;
  if(d.over){title='פתחתם את תיבת הסודות!';body=h('div',{},h('div',{class:'m3-code'},'✦'),h('p',{},'כל שאלות חדרי המשימה נפתרו. הצלחתם לחבר את הקוד ולפתוח את התיבה!'),h('p',{},'אפשר להתחיל שוב באמצעות כפתור המשחק החוזר מתחת לווילה.'),rankBody(d),full()?button('יציאה ממסך מלא',toggleFullscreen,true):null);}
  else if(selected==='tool-map'){title='מפת הווילה';body=mapBody(d);}
  else if(selected==='tool-journal'){title='יומן המסע';body=journalBody(d);}
  else if(selected==='tool-rank'){title='לוח הניקוד';body=rankBody(d);}
  else if(selected==='tool-settings'){title='הגדרות';body=settingsBody(d);}
  else if(selected==='tool-help'){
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
   const old=state;if(selected&&old?.data.tasks[selected]?.questionId!==v.data.tasks[selected]?.questionId){order=[];localError='';}state=v;noteVisit();if(v.data.layout>=6&&selected&&old?.data.mission?.questionId!==v.data.mission?.questionId&&old?.data.mission?.id===selected&&!v.data.tasks[selected]?.solved){close();}if(Number.isFinite(v.now))clockOffset=v.now-Date.now();if(old?.data.mission?.id!==v.data.mission?.id&&selected==='rescue')close();if(fallback){fallback.update(v);return;}
   drawHUD();if(!worldStarted){worldStarted=true;begin();}world?.update(v);rescueTick();if(didFinish(v))world?.pause(true);drawPanel();
 }};
 function didFinish(v){return v.data.over;}
}
