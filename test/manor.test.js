const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../lib/lab/manor'),{rngOf}=require('../lib/lab/rng');
const init=(n=2,seed=10)=>G.init(Array.from({length:n},(_,i)=>({name:'P'+i})),{},rngOf({seed,rn:0}));
const act=(s,i,a)=>G.act(s,i,a),move=(s,i,to)=>act(s,i,{type:'move',to}),solve=(s,i,id)=>act(s,i,{type:'answer',id,answer:s.tasks[id].answer});
test('players start at entrance; questions/digits hidden and mission requires maproom',()=>{
 for(let i=1;i<50;i++){
  const s=init(2,i),v=G.view(s,0);
  assert.equal(v.location,'hall1');assert.equal(v.mission.id,'map');assert.equal(v.mission.arrived,false);
  assert.equal(new Set(Object.values(s.tasks).map(t=>t.digit)).size,3);
  for(const t of Object.values(v.tasks)){
   assert.equal(t.digit,null);assert.equal(t.answer,undefined);assert.equal(t.hint,undefined);assert.equal(t.question,undefined);assert.equal(t.options,undefined);
  }
 }
});
test('no teleport or early question; wrong room does not reveal question',()=>{
 const s=init();
 assert.throws(()=>move(s,0,'study'));assert.throws(()=>move(s,0,'__proto__'));
 assert.throws(()=>solve(s,0,'map'));move(s,0,'library');
 assert.equal(G.view(s,0).locationName,'ספריית הסודות');assert.equal(G.view(s,0).tasks.shelf.question,undefined);assert.throws(()=>solve(s,0,'shelf'));assert.throws(()=>move(s,0,'maproom'));
 move(s,0,'hall1');move(s,0,'maproom');assert.ok(G.view(s,0).tasks.map.question);
 assert.equal(G.view(s,1).tasks.map.question,undefined);
 assert.throws(()=>act(s,1,{type:'hint',id:'map'})); assert.throws(()=>act(s,0,{type:'unlock',code:'123'}));
});
test('two-player journey requires correct room and mission and shares solved tokens',()=>{
 const s=init(2);move(s,0,'maproom');move(s,1,'library');
 const reverse=s.tasks.map.answer.slice().reverse();act(s,0,{type:'answer',id:'map',answer:reverse});assert.equal(s.solved,0);
 solve(s,0,'map');assert.equal(G.view(s,1).mission.id,'shelf');assert.ok(G.view(s,1).tasks.shelf.question);assert.equal(G.view(s,1).tasks.map.digit,s.tasks.map.digit);
 solve(s,1,'shelf');assert.equal(G.view(s,0).mission.id,'letter');assert.equal(G.view(s,0).location,'maproom');
 move(s,0,'hall1');move(s,0,'hall2');move(s,0,'study');solve(s,0,'letter');
 assert.equal(G.view(s,1).mission.id,'chest');assert.equal(G.view(s,0).discovered,2);
 const code=['shelf','map','letter'].map(id=>s.tasks[id].digit).join('');
 assert.throws(()=>act(s,0,{type:'unlock',code}));
 act(s,1,{type:'unlock',code:code.split('').reverse().join('')});assert.equal(G.finished(s),false);
 act(s,1,{type:'unlock',code});assert.equal(G.finished(s),true);assert.equal(G.view(s,0).over,true);
});
test('solo visits three rooms then returns to library; malformed answers rejected',()=>{
 const s=init(1);move(s,0,'maproom');
 assert.throws(()=>act(s,0,{type:'answer',id:'map',answer:Array(4).fill(s.tasks.map.options[0])}));
 solve(s,0,'map');move(s,0,'hall1');move(s,0,'library');solve(s,0,'shelf');move(s,0,'hall1');move(s,0,'hall2');move(s,0,'study');solve(s,0,'letter');
 assert.equal(G.view(s,0).discovered,3);
 move(s,0,'hall2');move(s,0,'hall1');move(s,0,'library');act(s,0,{type:'unlock',code:['shelf','map','letter'].map(x=>s.tasks[x].digit).join('')});assert.ok(G.finished(s));
});
test('old tables migrate safely to hallway and preserve solved tokens',()=>{
 const s=init(1);delete s.positions;delete s.visited;s.tasks.shelf.solved=true;s.solved=1;
 const v=G.view(s,0);assert.equal(v.location,'hall1');assert.equal(v.tasks.shelf.digit,s.tasks.shelf.digit);
 move(s,0,'maproom');assert.equal(G.view(s,0).location,'maproom');assert.equal(G.view(s,0).discovered,1);
});
