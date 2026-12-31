export default function(root,{act,flash}){
 let busy=false;
 return {update(v){
 const {b,k,t,chain,turn,scores,left,hand,stock,hint}=v.data,solo=!hand,w=solo?4:3,done=v.status==='finished',mine=!done&&turn===v.me.idx;
 let h=null,first=null,swap=false,target=t,glow=[];
 async function send(action){if(busy)return;busy=true;try{await act(action)}catch{}finally{busy=false}}
 function draw(){
 const key=k??hand?.[h],totals=[t,t+13,t+26].filter(x=>x<=36&&(key==null||x>=key&&x<=key+24));
 root.innerHTML=`<style>
 .zero{max-width:610px;margin:auto;text-align:center;color:#fff7dc;background:radial-gradient(ellipse at top,#234365,#101329 68%);padding:16px 10px;border-radius:23px;font:500 16px Rubik,Arial;box-shadow:0 10px 32px #10132930}
 .zero strong{color:#ffda87}.zero .zz{display:grid;gap:7px;margin:13px auto;max-width:350px}
 .zero button,.zero select{color:#fff;background:#294565;border:1px solid #7394af;border-radius:12px;box-shadow:none;padding:9px;margin:3px;font:inherit;cursor:pointer;min-width:0}
 .zero .zz button{position:relative;margin:0;font:bold clamp(21px,6vw,33px) Georgia;padding:0;height:clamp(53px,10svh,86px);color:#142442;background:linear-gradient(135deg,#fffdf0,#f3dbad);border:3px double #b38d52;box-shadow:0 3px #a57b40}
 .zero .zz button:before,.zero .zz button:after{content:'✦';position:absolute;font-size:11px;color:#af7531;top:3px;left:4px}
 .zero .zz button:after{inset:auto 4px 3px auto}
 .zero .zz button.on,.zero button.on{background:#74ebd5;color:#102839;outline:2px solid white;transform:translateY(-3px)}
 .zero button:disabled{opacity:1;cursor:default}.zero .hand button{font:bold 20px Georgia;padding:9px 0;width:12%;max-width:52px;margin:2px}
 .zero details{margin:14px auto 0;max-width:430px;line-height:1.6}.zero summary{cursor:pointer;color:#9fe2f1}.zero .score{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;overflow-wrap:anywhere}
 </style><section class="zero"><div class="score"></div>
 <strong>✦　נקודת האפס　✦</strong>
 <div style="margin:9px 0;font-size:19px" aria-live="polite" class="info"></div>
 <div>${key==null?'':(chain?'הד':'קלף')+' <strong>'+key+'</strong> · '}סכום כולל <b dir="ltr">${totals.join(' / ')}</b></div>
 <div class="zz" style="grid-template-columns:repeat(${w},1fr)">${b.map((x,i)=>x==null?'<span></span>':'<button data-i="'+i+'" class="'+(first===i||glow.includes(i)?'on':'')+'" '+(!mine?'disabled':'')+'>'+x+'</button>').join('')}</div>
 ${solo?'': '<div>היד שלי · בקופה '+stock+(left!=null?' · תורות לסיום '+left:'')+'</div><div class="hand">'+hand.map((x,i)=>'<button data-h="'+i+'" class="'+(h===i?'on':'')+'" '+(!mine||chain?'disabled':'')+'>'+x+'</button>').join('')+'</div>'}
 ${mine&&k==null&&key===0&&!swap?'<label>יעד לתור הבא <select>'+Array.from({length:13},(_,i)=>'<option '+(i===target?'selected':'')+'>'+i+'</option>').join('')+'</select></label>':''}
 <div class="actions"></div>
 <details><summary>איך משחקים?</summary>בחרו שני קלפים שכנים, גם באלכסון. יחד עם הקלף הפעיל הם צריכים להגיע לאחד הסכומים המוצגים. למשל 3 עם 2 ו־8 נותנים 13. ההפרש 6 הופך להד הבא והקלפים נופלים מטה. ${solo?'נקו את הלוח בשמונה לקיחות. אם הדרך חסומה, חזרו צעד אחורה.':'בחרו קודם קלף מהיד. כל לקיחה בתור מוסיפה נקודה יותר מקודמתה. אפס מהיד מאפשר לבחור שארית חדשה בחלוקה ל־13 לתור הבא. החלפה מסיימת תור. המשחק מסתיים ב־30 נקודות, כשאין מספיק קלפים לזוג, אחרי סיבוב אחרון כשהקופה מתרוקנת או אחרי שני סבבי החלפות רצופים. הניקוד הגבוה מנצח.'}</details></section>`;
 const q=s=>root.querySelector('.zero '+s);
 scores.forEach((x,i)=>{let el=document.createElement(i===turn?'strong':'span');el.textContent=solo?chain+' / 8 זוגות · '+x+' נק׳':v.players[i].name+' · '+x;q('.score').append(el)});
 q('.info').textContent=done?(solo?'ניקית את כל הלוח!':'המשחק הסתיים'):!mine?'התור של '+v.players[turn].name:solo&&!hint?'הדרך חסומה, חזרו צעד':key==null?'בחרו קלף מהיד':swap?'בחרו קלף להחלפה בלוח':first==null?'בחרו זוג שכנים':'בחרו שכן של '+b[first];
 function btn(name,fn){let el=document.createElement('button');el.textContent=name;el.onclick=fn;q('.actions').append(el)}
 if(!mine)return;
 if(solo){
 if(hint)btn('רמז',()=>{first=null;glow=hint;draw()});
 if(chain)btn('↶ ביטול מהלך',()=>send({type:'undo'}));
 }else if(chain)btn('סיום תור',()=>send({type:'stop'}));
 else btn(swap?'ביטול החלפה':'החלפת קלף',()=>{swap=!swap;first=null;draw()});
 if(q('select'))q('select').onchange=e=>target=+e.target.value;
 root.querySelectorAll('[data-h]').forEach(el=>el.onclick=()=>{h=+el.dataset.h;first=null;draw()});
 root.querySelectorAll('[data-i]').forEach(el=>el.onclick=()=>{
 const n=+el.dataset.i;
 if(key==null)return flash('קודם בחרו קלף מהיד');
 if(swap)return send({type:'swap',i:n,h});
 glow=[];
 if(first==null||first===n){first=first===n?null:n;return draw()}
 const i=Math.min(first,n),j=Math.max(first,n);
 if(Math.abs(i%w-j%w)>1||Math.floor(j/w)-Math.floor(i/w)>1)return flash('בחרו שני קלפים סמוכים');
 if((b[i]+b[j]+key)%13!==t)return flash('הסכום הוא '+(b[i]+b[j]+key)+' · נסו שכן אחר');
 send({type:'take',i,j,h,t:target});
 });
 }
 draw();
 }};
}