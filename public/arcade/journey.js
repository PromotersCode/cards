let route, stage, visited, correct, shield, streak, longest, jumps, effects, audio, sound=false;
const quiz = $('dialog');
const multiplier = () => Math.min(4,1+Math.floor(streak/3));
function journey() {
  route=routes[Number(boat)];
  stage=correct=streak=longest=jumps=0;
  shield=false;
  effects=[];
  visited=[];
  $('#route').replaceChildren(...route.map(([name])=>{
    const node=document.createElement('span');
    node.textContent=name;
    return node;
  }));
  updateRoute();
}
function updateRoute() {
  [...$('#route').children].forEach((node,i)=>{
    node.className=i===stage?'current':i<stage?'done':'';
    node.textContent=route[i][0]+(visited[i]==='right'?' ✓':visited[i]?' •':'');
  });
}
function nextStop() {
  const current=Math.min(2,Math.floor(time/15));
  if(stage!==current) {
    stage=current;
    updateRoute();
  }
  if(time>=stage*15+8 && !visited[stage]) ask();
}
function ask() {
  if(state!=='play'||visited[stage]) return;
  visited[stage]='skip';
  screen('quiz','','');
  $('aside').hidden=true;
  const [name,reference,pool]=route[stage];
  const [question,answer,b,c,info,source=reference]=drawQuestion(pool,gameKey()+"-stop-"+stage);
  $('#place').textContent=name+' • 50 נקודות ומגן';
  $('#question').textContent=question;
  $('#feedback').textContent=$('#source').textContent='';
  $('#skip').textContent='דלגו והמשיכו';
  const choices=[answer,b,c];
  for(let i=2;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [choices[i],choices[j]]=[choices[j],choices[i]];
  }
  $('#answers').replaceChildren(...choices.map(choice=>{
    const btn=document.createElement('button');
    btn.textContent=choice;
    btn.onclick=()=>{
      if(visited[stage]!=='skip') return;
      const ok=choice===answer;
      visited[stage]=ok?'right':'wrong';
      if(ok){correct++;points+=50;shield=true;}
      for(const option of $('#answers').children) {
        option.disabled=true;
        if(option.textContent===answer) option.className='correct';
      }
      if(!ok) btn.className='wrong';
      tone(ok?880:180);
      $('#feedback').textContent=(ok?'נכון! קיבלתם 50 נקודות ומגן. ':'התשובה הנכונה היא '+answer+'. ')+info;
      $('#source').textContent=source;
      $('#skip').textContent='חזרה למסלול';
      $('#skip').focus();
      hud();
    };
    return btn;
  }));
  quiz.showModal();
  $("#question").focus();
}
$('#stop').onclick=ask;
$('#skip').onclick=()=>quiz.close();
quiz.onclose=()=>{
  if(state==='quiz'){
    updateRoute();
    start();
  }
};
$('#sound').onclick=()=>{
  if(!window.AudioContext) return;
  audio ||= new AudioContext();
  audio.resume();
  sound=!sound;
  $('#sound').textContent=sound?'צליל פעיל':'צליל כבוי';
  tone(620);
};
function tone(hz) {
  if(!sound) return;
  const osc=audio.createOscillator(), gain=audio.createGain();
  osc.frequency.value=hz;
  gain.gain.setValueAtTime(.08,audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime+.17);
}
function burst(text,color) {
  effects.push({text,color,x,y:y-68,life:1});
  for(let i=0;i<14;i++){
    const angle=i*Math.PI/7;
    effects.push({color,x,y:y-20,life:.6,vx:Math.cos(angle)*106,vy:Math.sin(angle)*105-50});
  }
}
function collect(special) {
  const value=(special?15:10)*multiplier();
  points+=value;
  streak++;
  longest=Math.max(streak,longest);
  tone(480+multiplier()*100);
  burst('+'+value,special?'#ffbc34':'#fff7b8');
}
function hit() {
  if(shield) {
    shield=false;
    burst('מוגן','#83ffed');
  } else {
    streak=0;
    lives--;
    flash=.35;
    burst('−♥','#ff786a');
  }
  tone(120);
}
function renderEffects() {
  if(shield) {
    c.lineWidth=4;
    c.strokeStyle='#a1fff3';
    c.beginPath();
    c.arc(x,boat?y:y-32,48+2*Math.sin(time*6),0,Math.PI*2);
    c.stroke();
  }
  for(const e of effects) {
    c.globalAlpha=Math.min(1,e.life*3);
    if(e.text) {
      c.font='bold 28px Arial';
      c.textAlign='center';
      c.strokeStyle='#153640';
      c.lineWidth=5;
      c.strokeText(e.text,e.x,e.y);
      c.fillStyle=e.color;
      c.fillText(e.text,e.x,e.y);
    } else oval(e.x,e.y,4,4,e.color);
  }
  c.globalAlpha=1;
}
function tickEffects(dt) {
  for(const e of effects){
    e.life-=dt;
    if(e.text) e.y-=46*dt;
    else {
      e.x+=e.vx*dt;
      e.y+=e.vy*dt;
      e.vy+=260*dt;
    }
  }
  effects=effects.filter(e=>e.life>0);
}
reset(false);
