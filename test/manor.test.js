const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../lib/lab/manor');
const {rngOf}=require('../lib/lab/rng');
const init=(n=2,seed=10)=>G.init(Array.from({length:n},(_,i)=>({name:'P'+i})),{},rngOf({seed,rn:0}));
const solve=(s,id,idx=0)=>G.act(s,idx,{type:'answer',id,answer:s.tasks[id].answer});
test('starts with three private distinct digits and hides answers/hints',()=>{
 for(let i=1;i<50;i++){
   const s=init(2,i),v=G.view(s,0);
   assert.equal(s.solved,0);assert.equal(new Set(Object.values(s.tasks).map(t=>t.digit)).size,3);
   for(const t of Object.values(v.tasks)){assert.equal(t.digit,null);assert.equal(t.answer,undefined);assert.equal(t.hint,undefined);assert.equal(t.solved,false);}
 }
});
test('wrong answers do not reveal digits and hints are private',()=>{
 const s=init();const t=s.tasks.shelf;
 G.act(s,1,{type:'answer',id:'shelf',answer:[t.options.find(x=>x!==t.answer[0])]});
 assert.equal(s.solved,0);assert.equal(G.view(s,1).feedback.ok,false);assert.equal(G.view(s,0).feedback,null);
 G.act(s,1,{type:'hint',id:'shelf'});assert.equal(G.view(s,0).feedback,null);assert.equal(G.view(s,1).feedback.text,t.hint);
 assert.throws(()=>G.act(s,0,{type:'unlock',code:'123'}));
});
test('shared cooperative progress, order and replay guard',()=>{
 const s=init(3);
 solve(s,'shelf',0);solve(s,'shelf',1);assert.equal(s.solved,1);
 assert.equal(G.view(s,2).tasks.shelf.digit,s.tasks.shelf.digit);
 const reverse=s.tasks.map.answer.slice().reverse();G.act(s,1,{type:'answer',id:'map',answer:reverse});assert.equal(s.solved,1);
 solve(s,'map',1);solve(s,'letter',2);assert.equal(s.solved,3);
 const correct=['shelf','map','letter'].map(x=>s.tasks[x].digit).join('');
 G.act(s,2,{type:'unlock',code:correct.split('').reverse().join('')});assert.equal(G.finished(s),false);
 G.act(s,0,{type:'unlock',code:correct});assert.equal(G.finished(s),true);assert.equal(G.view(s,1).over,true);
 assert.throws(()=>G.act(s,1,{type:'unlock',code:correct}));assert.match(G.noWinner(),/תיבת הסודות/);
});
test('solo is playable and malformed requests rejected',()=>{
 const s=init(1);
 assert.throws(()=>G.act(s,0,{type:'answer',id:'__proto__',answer:['x']}));
 assert.throws(()=>G.act(s,0,{type:'answer',id:'map',answer:Array(4).fill(s.tasks.map.options[0])}));
 assert.throws(()=>G.act(s,4,{type:'hint',id:'shelf'}));
 for(const id of ['shelf','map','letter'])solve(s,id);
 G.act(s,0,{type:'unlock',code:['shelf','map','letter'].map(x=>s.tasks[x].digit).join('')});
 assert.equal(G.finished(s),true);
});
