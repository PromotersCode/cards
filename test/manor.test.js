const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../lib/lab/manor'),{rngOf}=require('../lib/lab/rng'),{banks,rescue}=require('../lib/lab/manor-questions');
const init=(difficulty='normal',n=2,seed=10)=>G.init(Array.from({length:n},(_,i)=>({name:'P'+i})),{difficulty},rngOf({seed,rn:0}));
const act=(s,i,a)=>G.act(s,i,a),move=(s,i,to)=>act(s,i,{type:'move',to}),solve=(s,i,id)=>act(s,i,{type:'answer',id,answer:s.tasks[id].answer});
const help=(s,i,type,extra={})=>act(s,i,{type:'rescue_'+type,mission:G.view(s,i).mission.id,...extra});
const expire=(s,i)=>s.rescues[i].nextAt=Date.now()-1;
test('three separate real difficulty banks; options and solution lengths validated; no answer leak',()=>{
 const times={easy:45000,normal:75000,hard:105000},seen=new Set();
 for(const tier of Object.keys(times)){
  for(const q of Object.values(banks[tier]).flat()){assert.ok(q.answer.every(x=>q.options.includes(x)));assert.equal(q.options.length,new Set(q.options).size);}
  for(const [,opts,answer] of rescue[tier])assert.ok(opts.includes(answer));
  for(let i=1;i<40;i++){
   const s=init(tier,2,i),v=G.view(s,0);
   assert.equal(v.difficulty,tier);assert.equal(v.rescue.wait,times[tier]);assert.equal(v.location,'hall1');assert.equal(v.mission.id,'map');
   assert.equal(new Set(Object.values(s.tasks).map(t=>t.digit)).size,3);
   assert.ok(banks[tier].map.some(q=>q.question===s.tasks.map.question));
   for(const t of Object.values(v.tasks)){assert.equal(t.question,undefined);assert.equal(t.answer,undefined);assert.equal(t.options,undefined);}
   move(s,0,'maproom');const t=G.view(s,0).tasks.map;assert.ok(t.question);assert.ok(t.options);assert.equal(t.answer,undefined);assert.equal(G.view(s,1).tasks.map.question,undefined);seen.add(t.question);
  }
 }
 assert.equal(seen.size,9);
});
test('new layout requires real stairs, landing and the correct arch for letter',()=>{
 const s=init('hard',2);assert.throws(()=>move(s,0,'landing'));assert.throws(()=>solve(s,0,'map'));
 move(s,0,'maproom');solve(s,0,'map');move(s,1,'library');solve(s,1,'shelf');
 assert.equal(G.view(s,0).mission.room,'upperstudy');assert.equal(G.view(s,0).tasks.letter.question,undefined);
 move(s,0,'hall1');move(s,0,'hall2');move(s,0,'study');assert.throws(()=>solve(s,0,'letter'));move(s,0,'hall2');
 assert.throws(()=>move(s,0,'upperstudy'));move(s,0,'stairs');move(s,0,'landing');move(s,0,'salon');assert.throws(()=>solve(s,0,'letter'));
 move(s,0,'landing');move(s,0,'upperstudy');assert.ok(G.view(s,0).tasks.letter.question);solve(s,0,'letter');
 const code=['shelf','map','letter'].map(id=>s.tasks[id].digit).join('');assert.throws(()=>act(s,0,{type:'unlock',code}));act(s,1,{type:'unlock',code});assert.ok(G.finished(s));
});
test('bonus is time locked, answer private and invalid/wrong answers cannot teleport',()=>{
 const s=init('easy');assert.throws(()=>help(s,0,'open'));assert.throws(()=>help(s,0,'reward',{reward:'jump'}));
 expire(s,0);help(s,0,'open');let r=G.view(s,0).rescue;assert.equal(r.phase,'question');assert.equal(r.answer,undefined);assert.ok(!G.view(s,1).rescue.question);
 assert.throws(()=>help(s,0,'answer',{token:'old',answer:s.rescues[0].answer}));
 help(s,0,'answer',{token:r.token,answer:r.options.find(x=>x!==s.rescues[0].answer)});
 assert.equal(G.view(s,0).rescue.phase,'waiting');assert.equal(G.view(s,0).location,'hall1');assert.throws(()=>help(s,0,'open'));assert.throws(()=>help(s,0,'reward',{reward:'jump'}));
});
test('correct bonus offers guide or jump near but not inside room; no clue skipped',()=>{
 const s=init();move(s,0,'library');expire(s,0);help(s,0,'open');help(s,0,'answer',{token:s.rescues[0].token,answer:s.rescues[0].answer});assert.ok(G.view(s,0).rescue.reward);
 help(s,0,'reward',{reward:'guide'});assert.equal(G.view(s,0).rescue.guideNext,'hall1');move(s,0,'hall1');assert.equal(G.view(s,0).rescue.guideNext,'maproom');move(s,0,'maproom');assert.equal(G.view(s,0).rescue.guiding,false);
 solve(s,0,'map');move(s,0,'hall1');move(s,0,'library');solve(s,0,'shelf');
 expire(s,1);help(s,1,'open');help(s,1,'answer',{token:s.rescues[1].token,answer:s.rescues[1].answer});help(s,1,'reward',{reward:'jump'});
 const v=G.view(s,1);assert.equal(v.location,'landing');assert.equal(v.rescue.jumpTarget,'upperstudy');assert.equal(v.rescue.jumpSeq,1);assert.equal(v.tasks.letter.question,undefined);assert.equal(v.solved,2);assert.equal(G.view(s,0).location,'library');
 assert.throws(()=>help(s,1,'reward',{reward:'jump'}));move(s,1,'upperstudy');solve(s,1,'letter');
});
test('dismissal cooldown and shared mission invalidation of old offers',()=>{
 const s=init();expire(s,0);help(s,0,'open');help(s,0,'skip');assert.throws(()=>help(s,0,'open'));expire(s,0);help(s,0,'open');const old=s.rescues[0].token;
 move(s,1,'maproom');solve(s,1,'map');assert.equal(G.view(s,0).rescue.phase,'waiting');assert.throws(()=>act(s,0,{type:'rescue_answer',mission:'map',token:old,answer:'anything'}));
});
test('old active tables still use the ground-floor archive and preserve digits',()=>{
 const s=init();delete s.layout;delete s.rescues;delete s.difficulty;delete s.positions;delete s.visited;
 s.tasks.map.solved=true;s.tasks.shelf.solved=true;s.solved=2;assert.equal(G.view(s,0).mission.room,'study');
 move(s,0,'hall2');move(s,0,'study');solve(s,0,'letter');assert.equal(G.view(s,0).solved,3);
});
