const {test}=require('node:test'),A=require('node:assert/strict'),G=require('../lib/lab/manor'),{rngOf}=require('../lib/lab/rng'),H=require('../lib/lab/manor-hotspots.json'),D=require('../lib/lab/manor-doors.json');
const init=(seed,n=6,priorSpawns)=>{const s=G.init(Array.from({length:n},(_,i)=>({name:'P'+i})),{difficulty:'hard',priorSpawns},rngOf({seed,rn:0}));s.layout=6;s.revision=7;for(const [id,t] of Object.entries(s.tasks))t.spots=H.filter(h=>h.id===id).map(h=>h.spot);return s;};
function travel(s,i,to){
 const queue=[[G.view(s,i).location]],seen=new Set();
 while(queue.length){const path=queue.shift(),last=path.at(-1);if(last===to){for(const k of path.slice(1))G.act(s,i,{type:'move',to:k});return;}if(seen.has(last))continue;seen.add(last);const clone=structuredClone(s);clone.positions[i]=last;for(const next of G.view(clone,i).exits)queue.push([...path,next]);}throw Error('No route');
}
const inspect=(s,i,h,m)=>G.act(s,i,{type:'inspect',id:m.id,spot:h.spot,questionId:m.questionId,x:h.x,y:h.y});
test('new game: eight unique spawn candidates, six unique player locations; rematch avoids previous spawn',()=>{
 const seen=new Set();let previous;
 for(let i=1;i<=100;i++){const s=init(i,6,previous);A.equal(new Set(s.positions).size,6);A.equal(s.layout,6);A.equal(G.view(s,0).questionsTotal,24);for(let j=0;j<6;j++){if(previous)A.notEqual(s.positions[j],previous[j]);seen.add(s.positions[j]);A.equal(s.scores[j],20);}previous=s.positions.slice();}A.equal(seen.size,8);
});
test('24 questions: all 8 rooms require three different physical inspections; shared stale access is revoked; code unlocks',()=>{
 const s=init(31,2),seen=new Set();
 for(let step=0;step<24;step++){
  const m=G.view(s,0).mission;travel(s,0,m.room);travel(s,1,m.room);
  const q=s.tasks[m.id].questions[s.tasks[m.id].index],h=H.find(h=>h.spot===m.spot),a={type:'answer',id:m.id,questionId:m.questionId,answer:q.answer};
  A.ok(!seen.has(m.spot));seen.add(m.spot);
  A.equal(G.view(s,0).tasks[m.id].question,undefined);A.throws(()=>G.act(s,0,a));A.throws(()=>G.act(s,0,{type:'hint',id:m.id,questionId:m.questionId}));
  A.throws(()=>inspect(s,0,H.find(x=>x.id===m.id&&x.spot!==h.spot),m));
  A.throws(()=>inspect(s,0,{...h,x:h.x+10},m));inspect(s,0,h,m);inspect(s,1,h,m);A.ok(G.view(s,0).tasks[m.id].question);
  G.act(s,0,a);A.equal(G.view(s,1).tasks[m.id].question,undefined);if(!s.tasks[m.id].solved)A.throws(()=>G.act(s,1,a));
 }
 A.equal(seen.size,24);A.equal(G.view(s,0).questionsAnswered,24);A.equal(G.view(s,0).mission.id,'chest');
 travel(s,0,'library');G.act(s,0,{type:'unlock',code:G.view(s,0).codeOrder.map(id=>s.tasks[id].digit).join('')});A.ok(G.finished(s));
});
test('door collision routes and all hotspot approaches exist; no overlapping stations',async()=>{
 const N=await import('../tools/manor3d/manor-nav-v7.mjs');
 A.deepEqual(N.TARGETS.filter(t=>t.spot),H);
 for(const d of D){A.ok(N.clearLine(d.entry,d.exit),d.id);A.equal(N.zoneAt(d.entry.x,d.entry.y),d.to);A.equal(N.zoneAt(d.exit.x,d.exit.y),d.from);A.ok(N.route(d.exit,d.entry).length);}
 for(const h of H){const p=N.targetApproach(N.SPAWN[h.room],h);A.ok(p,h.spot);A.ok(Math.hypot(p.x-h.x,p.y-h.y)<=h.reach+1e-6);for(const other of H.filter(t=>t.room===h.room&&t.spot!==h.spot))A.ok(Math.hypot(h.x-other.x,h.y-other.y)>h.reach+other.reach+.16);}
});
