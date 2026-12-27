'use strict';
const $ = selector => document.querySelector(selector);
const canvas = $('canvas'), c = canvas.getContext('2d');
const duration = 45;
let animation, boat, state, time, points, lives, objects, next, x, y, vy, direction, target, flash, best, last;
const speedMenu = $('#speed');
let speed = 1;
const gameKey = () => boat ? 'jordan-v2' : 'bikkurim-v2';
const recordKey = () => gameKey() + (speed===1 ? '' : '-'+speed);
const secondsLeft = end => Math.ceil((end-time)/speed);
speedMenu.onchange = () => {
  speed = Number(speedMenu.value);
  try { localStorage.setItem(gameKey()+'-speed',speedMenu.value); } catch {}
  reset(boat);
};

function hud() {
  $('#combo').textContent = 'רצף '+streak+' • פי '+multiplier()+(shield?' 🛡️':'');
  $('#stop').disabled = state!=='play'||!!visited[stage];
  const untilQuiz = secondsLeft(stage*15+8);
  $('#stop').textContent = visited[stage] ? 'ידע '+correct+'/3'
    : untilQuiz<=3 ? 'שאלה בעוד '+untilQuiz+'…' : 'עצירה לשאלה';
  $('#score').textContent = '♥'.repeat(lives) + '  ' + points;
  $('#progress').textContent = secondsLeft(duration) + ' שנ׳';
  $('#best').textContent = 'שיא ' + best;
}
function screen(mode, title, action) {
  cancelAnimationFrame(animation);
  state = mode;
  speedMenu.disabled = mode!=='ready' && mode!=='over';
  direction = 0;
  target = null;
  $('aside').hidden = mode === 'play';
  $('h2').textContent = title;
  $('#go').textContent = action;
  $('#pause').disabled = mode !== 'play';
  $('#summary').textContent=mode==='over'
    ? 'רצף שיא '+longest+' • תשובות נכונות '+correct+'/3'+'\nמסלול '+(points-correct*50-lives*20)+' • ידע '+correct*50+' • לבבות '+lives*20
    : mode==='ready'?'שלוש תחנות • '+secondsLeft(duration)+' שניות • שאלות לבחירה':'';
  hud();
}
function reset(water) {
  if(boat!==water){
    boat=water;
    speed=1;
    try {
      const saved=localStorage.getItem(gameKey()+'-speed');
      if([...speedMenu.options].some(option=>option.value===saved)) speed=Number(saved);
    } catch {}
  }
  speedMenu.value=String(speed);
  journey();
  best = 0;
  try { best = Number(localStorage.getItem(recordKey())) || 0; } catch {}
  time = points = vy = flash = 0;
  lives = 3;
  x = boat ? 360 : 120;
  y = 336;
  objects = [];
  next = 0.4;
  $('#road').setAttribute('aria-pressed', !boat);
  $('#river').setAttribute('aria-pressed', boat);
  $('#jump').hidden = boat;
  $('#left').hidden = $('#right').hidden = !boat;
  $('#how').textContent = boat
    ? 'גררו לרוחב הנהר או החזיקו את החצים כדי לנווט. עברו בין זוגות המצופים וקבלו 10 נקודות. כוונו למרכז לבונוס. בהמשך המצופים נעים והזרם סוחף הצידה.'
    : 'הקישו על המסך או לחצו רווח לקפיצה מעל אבנים ולאיסוף פירות. הקישו שוב באוויר לפרי גבוה. לפרי נמוך הישארו על הקרקע.';
  $('#story').textContent = boat
    ? 'המסלול מדמה את הירדן העליון. מי הנחל זורמים מעמק החולה דרך אזור גשר בנות יעקב אל הכנרת.'
    : 'בימי המקדש הביאו לירושלים ביכורים משבעת המינים. במשחק אוספים רימונים, תאנים וענבים בהשראת משנה ביכורים פרק ג׳.';
  screen('ready', boat ? 'מעֵמק החולה לכנרת' : 'בדרך לירושלים', 'מתחילים');
  draw();
}
function start() {
  if (state === 'over') reset(boat);
  if (state === 'play') return;
  last = performance.now();
  screen('play','','');
  animation = requestAnimationFrame(frame);
}
function pause() {
  if (state === 'play') screen('paused','המשחק בהפסקה','ממשיכים');
}
function jump() {
  if (state === 'play' && !boat && jumps<2) {
    vy = jumps ? -475 : -610;
    jumps++;
    tone(jumps===1?320:450);
  }
}
$('#go').onclick = start;
$('#pause').onclick = pause;
$('#road').onclick = () => reset(false);
$('#river').onclick = () => reset(true);
$('#jump').onpointerdown = jump;
for (const [button, sign] of [['#left',-1],['#right',1]]) {
  $(button).onpointerdown = e => {
    e.currentTarget.setPointerCapture(e.pointerId);
    direction = sign;
    target = null;
  };
  $(button).onlostpointercapture = () => direction = 0;
}
function steer(e) {
  const box = canvas.getBoundingClientRect();
  target = (e.clientX-box.left)*720/box.width;
}
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  if (boat) steer(e); else jump();
};
canvas.onpointermove = e => {
  if (boat && canvas.hasPointerCapture(e.pointerId)) steer(e);
};
window.onkeydown = e => {
  if (e.key === 'Escape') pause();
  if (state==='play' && e.code==='KeyQ' && !visited[stage]) ask();
  if (state !== 'play') return;
  if (['Space','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if (!e.repeat && ['Space','ArrowUp'].includes(e.code)) jump();
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    direction = e.code === 'ArrowLeft' ? -1 : 1;
    target = null;
  }
};
window.onkeyup = e => {
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') direction = 0;
};
window.onblur = pause;

function spawn() {
  if (boat) {
    const gate = 215 + Math.random()*290;
    const offset=gate>360?-145:145;
    objects.push({kind:'gate',drift:stage*22,origin:gate,y:-30},
      {kind:'rock',drift:stage*22,origin:gate+offset,y:-30});
    if(stage===2 && Math.abs(gate-360)<60)
      objects.push({kind:'rock',drift:stage*22,origin:gate-offset,y:-30});
  } else {
    const roll=Math.random();
    const height=roll<.23 ? 305 : stage && roll>.6 ? 118 : 233;
    objects.push({kind:'fruit',x:760,y:height,fruit:Math.floor(Math.random()*3)});
    if (height!==305) objects.push({kind:'rock',x:760,y:320});
  }
  next = 1.65 - time/75 + Math.random()*0.35;
}
function step(dt) {
  tickEffects(dt);
  time = Math.min(duration,time+dt);
  flash = Math.max(0,flash-dt);
  if (boat) {
    const current=stage*45*Math.sin(time*2);
    const dx = target === null ? direction*420*dt : Math.max(-420*dt,Math.min(420*dt,target-x));
    x = Math.max(134,Math.min(586,x+dx+current*dt));
  } else {
    vy += 1500*dt;
    y = Math.min(336,y+vy*dt);
    if (y === 336) vy = jumps = 0;
  }
  next -= dt;
  if (next<=0) spawn();
  for (const o of objects) {
    if (boat) {
      o.y += dt*(180+time*3);
      o.x = o.origin + o.drift*Math.sin(o.y/75);
    }
    else o.x -= dt*(280+time*4);
    if (o.used) continue;
    const dx = Math.abs(o.x-x);
    if (o.kind === 'gate') {
      if (o.y>=y) {
        o.used = true;
        if (dx<63) collect(dx<19); else streak=0;
      }
    } else if (o.kind === 'fruit') {
      if (dx<32 && Math.abs(o.y-y+29)<46) {
        collect(o.y<150);
        o.used = true;
      }
      if (!o.used && o.x<x-32) {
        o.used=true;
        streak=0;
      }
    } else if (dx<34 && (boat ? Math.abs(o.y-y)<42 : y>304)) {
      o.used = true;
      hit();
    }
  }
  objects = objects.filter(o=>o.x>-50 && o.y<470);
  if (!lives || time>=duration) {
    if (lives) points += lives*20;
    best = Math.max(best,points);
    try { localStorage.setItem(recordKey(),best); } catch {}
    const result = !lives ? 'נגמרו הלבבות' : boat ? 'הגעתם לכנרת!' : 'הגעתם לירושלים!';
    screen('over',result+' · '+points+' נק׳','שוב');
  } else nextStop();
  hud();
}
function frame(now) {
  if (state !== 'play') return;
  // Keep collision and jump steps small even at turbo speed.
  let remaining = Math.min(0.1,(now-last)/1000)*speed;
  while(remaining>0 && state==='play'){
    const dt=Math.min(remaining,1/90);
    step(dt);
    remaining-=dt;
  }
  last = now;
  draw();
  if (state === "play") animation = requestAnimationFrame(frame);
}

function box(x,y,w,h,color) {
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
}
function oval(x,y,w,h,color) {
  c.fillStyle=color;
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,Math.PI*2);
  c.fill();
}
function poly(color,...coords) {
  c.fillStyle=color;
  c.beginPath();
  for(let i=0;i<coords.length;i+=2) c.lineTo(coords[i],coords[i+1]);
  c.closePath();
  c.fill();
}
function gradient(a,b) {
  const g=c.createLinearGradient(0,0,0,420);
  g.addColorStop(0,a);
  g.addColorStop(1,b);
  return g;
}
function label(text) {
  box(255,13,210,34,'#123b43dc');
  c.font='bold 19px Arial';
  c.textAlign='center';
  c.fillStyle='#fff6cd';
  c.fillText(text,360,36);
}
function roadScene() {
  box(0,0,720,420,gradient(['#6fc7d1','#76abc6','#db8791'][stage], '#ffe7a9'));
  oval(590,92+stage*22,58,58,'#fff2ac');
  for(let i=0;i<9;i++){
    const a=(i*109+950-time*6)%950-100;
    oval(a,108+i%3*27,62,9,'#fff9dc99');
  }
  for(let i=0;i<7;i++) oval(i*133,270,160,85+34*Math.sin(i*4),'#b6aba0');
  if(stage===0){
    // A stream winds between the two hills of the valley.
    oval(90,279,280,134,'#71885a');
    oval(675,275,245,121,'#82975d');
    poly('#76cabc',365,190,420,226,280,251,347,226);
  }
  if(stage===1){
    for(let i=0;i<7;i++) {
      const ridge=146+i*18;
      oval(590,ridge+100,300+i*33,100,'#ce9b67');
      oval(590,ridge+107,300+i*33,100,'#839356');
      for(let j=0;j<7;j++) oval(420+j*41,ridge+14,12,9,'#52653f');
    }
  }
  // Terraced houses on a distant ridge
  if(stage===2) for(let i=0;i<24;i++){
    const a=i*32-15, b=196+Math.cos(i/3)*30+(i%3)*12-time;
    if(i%4===1) oval(a+16,b,16,15,'#e2a365');
    box(a,b,33,130,'#ffe1a5');
    box(a,b,8,130,'#ddad79');
    box(a+15,b+10,6,12,'#855647');
    if(i%4===0) box(a-2,b-5,37,6,'#fff0c6');
  }
  oval(200,325,610,87,'#899659');
  oval(635,348,480,93,'#587857');
  for(let i=0;i<7;i++){
    const a=(i*130+9100-time*120)%910-60;
    box(a,275,7,60,'#684131');
    oval(a+3,265,15,52,'#244f46');
    oval(a+9,259,8,42,'#386954');
  }
  box(0,336,720,84,'#c58450');
  box(0,336,720,12,'#ffdc91');
  for(let i=0;i<42;i++) {
    const a=(i*79+24000-time*(280+2*time))%800-40;
    box(a,356+(i*29)%62,12+i%4*7,5,'#ac6943');
  }
  if(stage===2){
    box(465,186,255,90,'#dec08d');
    for(let i=0;i<11;i++) box(465+i*24,174,14,14,'#dec08d');
    oval(575,229,23,24,'#634736');
    box(552,229,46,45,'#634736');
    for(let i=0;i<4;i++) box(465,195+i*17,78,2,'#b89771');
  }
  if(y===336) for(let i=0;i<7;i++) {
    const dust=(time*3+i/7)%1;
    oval(x-14-dust*57,334-dust*13,6*dust,4*dust,'#ffe2ab99');
  }
  label(route[stage][0]);
  oval(x,338,25,5,'#62393369');
  const stride=y<336?10:Math.sin(time*19)*12;
  for(const sign of [-1,1]) {
    box(x+sign*stride-4,y-17,9,16,'#462f38');
    box(x+sign*stride-4,y-5,14,5,'#381f2c');
  }
  poly('#17455b',x-10,y-47,x+10,y-47,x+17,y-13,x-18,y-13);
  box(x-15,y-25,29,5,'#f6b74e');
  oval(x+2,y-56,13,14,'#ae5837');
  oval(x+6,y-55,11,10,'#efaa6f');
  oval(x+10,y-56,2,2,'#302324');
  oval(x,y-64,16,7,'#fff2ce');
  poly('#fff2ce',x-10,y-65,x-29,y-35,x-8,y-42);
  box(x+2,y-38,24,7,'#efaa6f');
  oval(x+24,y-44,14,9,'#9b5123');
  for(let i=0;i<3;i++) oval(x+16+i*8,y-51,5,6,['#cd3342','#759432','#563479'][i]);
  box(x+9,y-47,30,4,'#ffcf62');
}
function waterScene() {
  box(0,0,720,420,gradient(['#167891','#125c73','#2161a0'][stage],['#45c9bd','#39abae','#4cbdea'][stage]));
  const travel=time*(180+1.5*time);
  for(let i=0;i<90;i++){
    const a=100+(i*157)%520,b=(i*59+travel)%500-50;
    oval(a,b,2,8+i%13,'#bdfbee60');
  }
  if(stage===2) {
    for(let i=0;i<18;i++){
      const a=145+(i*67)%420,b=(i*53+travel)%470-20;
      poly('#c9fff85c',a-24,b,a,b-6,a+24,b,a,b-2);
    }
  }
  for(const side of [0,720]){
    c.save();
    c.translate(side,0);
    if(side) c.scale(-1,1);
    if(stage===2) c.translate(-64,0);
    box(0,0,86,420,'#839a4f');
    for(let i=0;i<15;i++){
      const b=(i*42+travel)%630-100;
      const a=60+Math.sin(i*4+side)*15;
      oval(a,b,43,53,'#b3f0ce');
      oval(a-5,b,41,51,'#efcd80');
      oval(a-19,b,44,52,'#8eaa4d');
      oval(a-25,b,30,26,'#255941');
      oval(a-22,b-7,25,22,'#43844d');
      oval(a-13,b-13,12,11,'#69a94e');
    }
    c.restore();
  }
  if(stage===0){
    for(let i=0;i<5;i++){
      const a=155+i*65+time*11,b=80+Math.abs(i-2)*18+Math.sin(time*4)*5;
      poly('#f6f5dc',a-20,b-5,a,b,a+20,b-5,a,b+5);
    }
  }
  if(stage===1){
    box(0,49,720,15,'#10303b55');
    box(0,25,720,27,'#685b51');
    for(let i=0;i<36;i++) box(i*20,22,15,27,'#c89b68');
    box(0,20,720,4,'#493936');
    box(0,45,720,4,'#493936');
  }
  if(stage){
    const flow=Math.sin(time*2);
    for(const a of [55,665]) {
      const d=flow>0?1:-1;
      box(a-21,326,42,6,'#fff6c9');
      poly('#fff6c9',a+d*31,329,a+d*12,314,a+d*12,344);
    }
  }
  label(route[stage][0]);
  c.save();
  c.translate(x,y);
  poly('#c6ffed99',0,-18,-30,65,0,41,30,65);
  oval(0,0,16,41,'#8e3e2c');
  oval(0,-3,14,39,'#ffac33');
  oval(0,0,11,21,'#273e47');
  c.rotate(Math.sin(time*9)*0.55);
  box(-41,-2,82,4,'#542f29');
  for(const s of [-1,1]) oval(s*39,0,12,6,'#ffe9ab');
  oval(0,0,13,10,'#f25635');
  oval(0,-4,9,9,'#ffde68');
  c.restore();
}
function draw() {
  if(boat) waterScene(); else roadScene();
  for(const o of objects) {
    if(o.used && o.kind!=='gate') continue;
    const {x,y}=o;
    if(o.kind==='rock'){
      oval(x,y+13,27,7,'#23343b66');
      poly('#493e46',x-23,y+16,x-17,y-7,x+4,y-19,x+18,y-6,x+24,y+16);
      poly('#938084',x-17,y-7,x+4,y-19,x+18,y-6,x,y);
    } else if(o.kind==='gate'){
      if(!o.used) box(x-19,y-3,38,6,'#fffed7');
      for(const s of [-1,1]){
        oval(x+s*78,y,13,15,'#d83b26');
        box(x+s*78-12,y-4,24,7,'white');
        oval(x+s*78,y-11,7,4,'#ffaf42');
      }
      if(!o.used) poly('#ffef99',x-13,y+6,x,y-7,x+13,y+6,x,y);
    } else {
      if(y<150) {
        const r=27+Math.sin(time*8)*3;
        oval(x,y,r,r,'#ffb22899');
      }
      oval(x,y,21,21,'#ffe380');
      if(o.fruit===2){
        for(let i=0;i<6;i++) oval(x+[-9,0,9,-5,5,0][i],y+[-5,-5,-5,3,3,11][i],5,5,'#623178');
      } else oval(x,y+2,12,13,o.fruit?'#793f79':'#cf2741');
      oval(x+5,y-12,8,4,'#417733');
      oval(x-5,y-4,3,3,'#ffffffaa');
    }
  }
  renderEffects();
  const countdown=secondsLeft(stage*15+8);
  if(state==='play' && !visited[stage] && countdown<=3){
    box(275,52,170,29,'#ffcf69');
    c.fillStyle='#143441';
    c.fillText('עצירה בעוד '+countdown,360,73);
  }
  if(flash>0) box(0,0,720,420,'#ff382f55');
  box(0,415,time/duration*720,5,'#ffe575');
}
