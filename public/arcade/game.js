'use strict';
const $ = selector => document.querySelector(selector);
const canvas = $('canvas'), c = canvas.getContext('2d');
const duration = 45;
let animation, boat, state, time, points, lives, objects, next, x, y, vy, direction, target, flash, best, last;
const recordKey = () => boat ? 'jordan-best' : 'bikkurim-best';

function hud() {
  $('#score').textContent = '♥'.repeat(lives) + '  ' + points;
  $('#progress').textContent = Math.ceil(duration-time) + ' שנ׳';
  $('#best').textContent = 'שיא ' + best;
}
function screen(mode, title, action) {
  cancelAnimationFrame(animation);
  state = mode;
  direction = 0;
  target = null;
  $('aside').hidden = mode === 'play';
  $('h2').textContent = title;
  $('#go').textContent = action;
  $('#pause').disabled = mode !== 'play';
  hud();
}
function reset(water) {
  boat = water;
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
    ? 'גררו לרוחב הנהר או החזיקו את החצים כדי לנווט. עברו בין זוגות המצופים וקבלו 10 נקודות. פגיעה בסלע עולה בלב.'
    : 'הקישו על המסך או לחצו רווח לקפיצה מעל אבנים ולאיסוף פירות. כל פרי שווה 10 נקודות. פגיעה באבן עולה בלב.';
  $('#story').textContent = boat
    ? 'המסלול מדמה את הירדן העליון. מי הנחל זורמים מעמק החולה דרך אזור גשר בנות יעקב אל הכנרת.'
    : 'בימי המקדש הביאו לירושלים ביכורים משבעת המינים. במשחק אוספים רימונים, תאנים וענבים בהשראת משנה ביכורים פרק ג׳.';
  screen('ready', boat ? 'מעֵמק החולה לכנרת' : 'בדרך לירושלים', 'מתחילים');
  draw();
}
function start() {
  if (state === 'over') reset(boat);
  last = performance.now();
  screen('play','','');
  animation = requestAnimationFrame(frame);
}
function pause() {
  if (state === 'play') screen('paused','המשחק בהפסקה','ממשיכים');
}
function jump() {
  if (state === 'play' && !boat && y === 336) vy = -610;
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
    objects.push({kind:'gate',x:gate,y:-30},
      {kind:'rock',x:gate + (gate>360 ? -165 : 165),y:-30});
  } else {
    objects.push({kind:'fruit',x:760,y:233,fruit:Math.floor(Math.random()*3)});
    if (Math.random()<0.8) objects.push({kind:'rock',x:760,y:320});
  }
  next = 1.65 - time/75 + Math.random()*0.35;
}
function step(dt) {
  time = Math.min(duration,time+dt);
  flash = Math.max(0,flash-dt);
  if (boat) {
    const dx = target === null ? direction*420*dt : Math.max(-420*dt,Math.min(420*dt,target-x));
    x = Math.max(134,Math.min(586,x+dx));
  } else {
    vy += 1500*dt;
    y = Math.min(336,y+vy*dt);
    if (y === 336) vy = 0;
  }
  next -= dt;
  if (next<=0) spawn();
  for (const o of objects) {
    if (boat) o.y += dt*(180+time*3);
    else o.x -= dt*(280+time*4);
    if (o.used) continue;
    const dx = Math.abs(o.x-x);
    if (o.kind === 'gate') {
      if (o.y>=y) {
        o.used = true;
        if (dx<63) points += 10;
      }
    } else if (o.kind === 'fruit') {
      if (dx<32 && Math.abs(o.y-y+29)<46) {
        points += 10;
        o.used = true;
      }
    } else if (dx<34 && (boat ? Math.abs(o.y-y)<42 : y>304)) {
      o.used = true;
      flash = 0.35;
      lives--;
    }
  }
  objects = objects.filter(o=>o.x>-50 && o.y<470);
  if (!lives || time>=duration) {
    if (lives) points += lives*10;
    best = Math.max(best,points);
    try { localStorage.setItem(recordKey(),best); } catch {}
    const result = !lives ? 'נגמרו הלבבות' : boat ? 'הגעתם לכנרת!' : 'הגעתם לירושלים!';
    screen('over',result+' · '+points+' נק׳','שוב');
  }
  hud();
}
function frame(now) {
  if (state !== 'play') return;
  step(Math.max(0,Math.min(0.04,(now-last)/1000)));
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
  box(0,0,720,420,gradient('#6fc7d1','#ffe7a9'));
  oval(590,92,58,58,'#fff2ac');
  for(let i=0;i<9;i++){
    const a=(i*109+950-time*6)%950-100;
    oval(a,108+i%3*27,62,9,'#fff9dc99');
  }
  for(let i=0;i<7;i++) oval(i*133,270,160,85+34*Math.sin(i*4),'#b6aba0');
  // Terraced houses on a distant ridge
  for(let i=0;i<24;i++){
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
  label(time<15?'שפלת יהודה':time<30?'הרי יהודה':'ירושלים');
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
  box(0,0,720,420,gradient('#167891','#45c9bd'));
  const travel=time*(180+1.5*time);
  for(let i=0;i<90;i++){
    const a=100+(i*157)%520,b=(i*59+travel)%500-50;
    oval(a,b,2,8+i%13,'#bdfbee60');
  }
  for(const side of [0,720]){
    c.save();
    c.translate(side,0);
    if(side) c.scale(-1,1);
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
  label(time<15?'עמק החולה':time<30?'גשר בנות יעקב':'אל הכנרת');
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
      for(const s of [-1,1]){
        oval(x+s*78,y,13,15,'#d83b26');
        box(x+s*78-12,y-4,24,7,'white');
        oval(x+s*78,y-11,7,4,'#ffaf42');
      }
      if(!o.used) poly('#ffef99',x-13,y+6,x,y-7,x+13,y+6,x,y);
    } else {
      oval(x,y,21,21,'#ffe380');
      if(o.fruit===2){
        for(let i=0;i<6;i++) oval(x+[-9,0,9,-5,5,0][i],y+[-5,-5,-5,3,3,11][i],5,5,'#623178');
      } else oval(x,y+2,12,13,o.fruit?'#793f79':'#cf2741');
      oval(x+5,y-12,8,4,'#417733');
      oval(x-5,y-4,3,3,'#ffffffaa');
    }
  }
  if(flash>0) box(0,0,720,420,'#ff382f55');
  box(0,415,time/duration*720,5,'#ffe575');
}
reset(false);
