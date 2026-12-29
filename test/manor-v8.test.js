const {test}=require('node:test'),A=require('node:assert/strict'),G=require('../lib/lab/manor'),{rngOf}=require('../lib/lab/rng'),H=require('../lib/lab/manor-clue-spots.json');
const init=(seed,priorClues,n=2)=>G.init(Array.from({length:n},(_,i)=>({name:'P'+i})),{difficulty:'hard',priorClues},rngOf({seed,rn:0}));
function travel(s,i,to){
 const q=[[G.view(s,i).location]],seen=new Set();while(q.length){const p=q.shift(),l=p.at(-1);if(l===to){for(const k of p.slice(1))G.act(s,i,{type:'move',to:k});return;}if(seen.has(l))continue;seen.add(l);const clone=structuredClone(s);clone.positions[i]=l;for(const k of G.view(clone,i).exits)q.push([...p,k]);}throw Error('No route');
}
const inspect=(s,i,m,spot,extra={})=>{const h=H.find(h=>h.spot===spot);G.act(s,i,{type:'inspect',id:m.id,spot,questionId:m.questionId,x:h.x,y:h.y,...extra});};
test('48 possible real locations, three separated clues per room, randomized and rematch differs',()=>{
 const seen=new Map();let prior;
 for(let seed=1;seed<=100;seed++){
  const s=init(seed,prior);A.equal(s.layout,7);
  for(const [id,t] of Object.entries(s.tasks)){
   A.equal(t.spots.length,3);A.equal(new Set(t.spots).size,3);if(prior)A.notDeepEqual(t.spots.slice().sort(),prior[id].slice().sort());
   if(!seen.has(id))seen.set(id,new Set());for(const spot of t.spots)seen.get(id).add(spot);
   const v=t.spots.map(spot=>H.find(h=>h.spot===spot));for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)A.ok(Math.hypot(v[i].x-v[j].x,v[i].y-v[j].y)>v[i].reach+v[j].reach+.12);
  }
  prior=Object.fromEntries(Object.entries(s.tasks).map(([id,t])=>[id,t.spots]));
 }
 for(const x of seen.values())A.equal(x.size,6);A.equal(H.length,48);
});
test('show only count outside target; only current-room remaining marker IDs, no location text',()=>{
 const s=init(23);travel(s,0,'library');const d=G.view(s,0);A.equal(d.mission.id,'map');A.deepEqual(d.roomClues,{total:3,remaining:3,active:false});A.deepEqual(d.clueSpots,[]);
 A.equal(d.mission.spotLabel,undefined);A.equal(d.mission.spotPosition,undefined);A.equal(d.mission.spot,undefined);A.ok(!d.mission.clue.includes('החפץ'));
 travel(s,0,'maproom');const v=G.view(s,0);A.deepEqual(v.roomClues,{total:3,remaining:3,active:true});A.deepEqual(new Set(v.clueSpots),new Set(s.tasks.map.spots));A.equal(v.tasks.map.question,undefined);
});
test('any of the three active clues opens current question; success consumes only chosen location, stale and non-active rejected',()=>{
 const s=init(56);travel(s,0,'maproom');travel(s,1,'maproom');let d=G.view(s,0),m=d.mission,p=d.clueSpots;
 const bad=H.find(h=>h.id==='map'&&!p.includes(h.spot));A.throws(()=>inspect(s,0,m,bad.spot));A.throws(()=>inspect(s,0,m,p[0],{x:999}));const q=s.tasks.map.questions[0];A.throws(()=>G.act(s,0,{type:'answer',id:'map',questionId:m.questionId,answer:q.answer}));
 inspect(s,0,m,p[2]);inspect(s,1,m,p[0]);A.ok(G.view(s,0).tasks.map.question);A.ok(G.view(s,1).tasks.map.question);
 const wrong=q.kind==='order'?q.answer.slice().reverse():[q.options.find(x=>x!==q.answer[0])];G.act(s,0,{type:'answer',id:m.id,questionId:m.questionId,answer:wrong});A.equal(G.view(s,0).roomClues.remaining,3);
 G.act(s,0,{type:'answer',id:m.id,questionId:m.questionId,answer:q.answer});d=G.view(s,0);A.equal(d.roomClues.remaining,2);A.deepEqual(new Set(d.clueSpots),new Set([p[0],p[1]]));A.equal(G.view(s,1).tasks.map.question,undefined);A.throws(()=>inspect(s,0,d.mission,p[2]));A.throws(()=>inspect(s,1,m,p[0]));A.throws(()=>G.act(s,1,{type:'answer',id:'map',questionId:d.mission.questionId,answer:s.tasks.map.questions[1].answer}));
});
test('24 questions, clue count down to zero, unlock and eight digits',()=>{
 const s=init(81);let used=new Set();
 for(let i=0;i<24;i++){
  let m=G.view(s,0).mission;travel(s,0,m.room);let v=G.view(s,0);const spot=v.clueSpots.at(-1);A.ok(!used.has(spot));used.add(spot);inspect(s,0,m,spot);const t=s.tasks[m.id];G.act(s,0,{type:'answer',id:m.id,questionId:m.questionId,answer:t.questions[t.index].answer});A.equal(G.view(s,0).roomClues.remaining,2-i%3);
 }
 A.equal(used.size,24);A.equal(G.view(s,0).mission.id,'chest');travel(s,0,'library');G.act(s,0,{type:'unlock',code:G.view(s,0).codeOrder.map(id=>s.tasks[id].digit).join('')});A.ok(G.finished(s));
});
test('all 48 locations physically reachable in existing V7 maze',async()=>{
 const N=await import('../tools/manor3d/manor-nav-v8.mjs');A.deepEqual(N.TARGETS.filter(t=>t.spot),H);
 for(const h of H){const p=N.targetApproach(N.SPAWN[h.room],h);A.ok(p,h.spot);A.ok(Math.hypot(p.x-h.x,p.y-h.y)<=h.reach+1e-6,h.spot);A.ok(N.route(N.SPAWN[h.room],p).length,h.spot);}
});
