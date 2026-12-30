const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../lib/lab/manor'),{rngOf}=require('../lib/lab/rng');
const clues=require('../lib/lab/manor-clue-spots.json').concat(require('../lib/lab/manor-wing-spots.json'));
function travel(s,to){
 const queue=[[s.positions[0]]],seen=new Set();
 while(queue.length){
  const path=queue.shift(),here=path.at(-1);
  if(here===to){for(const loc of path.slice(1))G.act(s,0,{type:'move',to:loc});return;}
  if(seen.has(here))continue;seen.add(here);
  for(const loc of G.view({...s,positions:[here]},0).exits)queue.push([...path,loc]);
 }
 assert.fail('unreachable '+to);
}
test('finish all 12 tour lengths at every difficulty through legal moves and clues',()=>{
 for(const difficulty of ['easy','normal','hard'])for(let stages=1;stages<=12;stages++){
  const s=G.init([{},{}],{difficulty,stages},rngOf({seed:stages*173,rn:0}));
  assert.equal(new Set(s.route).size,stages);assert.equal(G.view(s,0).questionsTotal,3*stages);
  for(const id of s.route){
   travel(s,G.view(s,0).mission.room);
   for(let i=0;i<3;i++){
    const v=G.view(s,0),questionId=v.mission.questionId;
    assert.equal(v.mission.id,id);assert.equal(v.tasks[id].question,undefined);
    assert.equal(v.clueSpots.length,3-i);
    const {x,y,spot}=clues.find(c=>c.spot===v.clueSpots.at(-1));
    G.act(s,0,{type:'inspect',id,spot,x,y,questionId});
    const q=s.tasks[id].questions[i];assert.ok(q.question&&q.hint&&q.answer.every(a=>q.options.includes(a)));
    assert.equal(G.view(s,0).tasks[id].question,q.question);
    G.act(s,0,{type:'answer',id,questionId,answer:q.answer});
   }
  }
  travel(s,'library');const code=G.view(s,0).codeOrder.map(id=>s.tasks[id].digit).join('');
  assert.equal(code.length,stages);G.act(s,0,{type:'unlock',code});assert.ok(s.over);
 }
});
test('six bidirectional openings, ramps, spawn points and clue approaches',async()=>{
 const N=await import('../tools/manor3d/manor-nav-v12.mjs');
 const s=G.init([{}],{stages:12},Math.random);
 for(const p of N.PASSAGES.slice(0,6)){
  assert.equal(N.zoneAt(p.exit.x,p.exit.y),p.from);assert.equal(N.zoneAt(p.entry.x,p.entry.y),p.to);
  assert.ok(N.clearLine(p.entry,p.exit),p.id);
  for(const [a,b] of [[p.from,p.to],[p.to,p.from]]){
   s.positions[0]=a;G.act(s,0,{type:'move',to:b});
   assert.ok(N.route(N.SPAWN[a],N.SPAWN[b]).length,a+' to '+b);
  }
 }
 for(const t of N.TARGETS.filter(t=>t.model==='display')){
  const q=N.targetApproach(N.SPAWN[t.room],t);assert.ok(q,t.spot);
  assert.equal(N.floorHeight(q.x,q.y),t.z-1);
  const p=N.JUMP_NEAR[t.room];assert.ok(N.walkable(p.x,p.y));assert.ok(G.view({...s,positions:[N.zoneAt(p.x,p.y)]},0).exits.includes(t.room));
 }
});
