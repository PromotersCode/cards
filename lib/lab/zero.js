const {shuffle,userError}=require('./rng');
function pairs(b,w,k,t=0){
 const out=[];
 b.forEach((x,i)=>b.forEach((y,j)=>{
  if(x!=null&&y!=null&&j>i&&Math.abs(i%w-j%w)<=1&&Math.floor(j/w)-Math.floor(i/w)<=1&&(k==null||(x+y+k)%13===t))out.push([i,j]);
 }));
 return out;
}
function drop(b,w,i,j){
 const a=b.slice();a[i]=a[j]=null;
 for(let c=0;c<w;c++){
  let r=b.length-w+c;
  for(let p=r;p>=0;p-=w)if(a[p]!=null){a[r]=a[p];r-=w}
  for(;r>=0;r-=w)a[r]=null;
 }
 return a;
}
function puzzle(rng){
 for(;;){
  let ids=Array.from({length:16},(_,i)=>i),b=[],k=Math.floor(rng()*13),start=k;
  for(let n=0;n<8;n++){
   const p=pairs(ids,4),pair=p[Math.floor(rng()*p.length)];
   if(!pair)break;
   const [i,j]=pair,x=Math.floor(rng()*13),y=(26-k-x)%13;
   b[ids[i]]=x;b[ids[j]]=y;k=Math.abs(x-y);ids=drop(ids,4,i,j);
   if(n===7)return {b,k:start,history:[],scores:[0],turn:0,t:0,chain:0};
  }
 }
}
function solve(b,k){
 if(b.every(x=>x==null))return true;
 for(const [i,j] of pairs(b,4,k))if(solve(drop(b,4,i,j),Math.abs(b[i]-b[j])))return [i,j];
 return null;
}
function init(players,opts,rng){
 if(players.length===1)return puzzle(rng);
 const deck=shuffle(rng,Array.from({length:65},(_,i)=>i%13));
 return {deck,b:deck.splice(0,9),hands:players.map(()=>deck.splice(0,7)),scores:players.map(()=>0),turn:0,t:0,k:null,chain:0,left:null,passes:0};
}
function end(s){
 if(s.next!=null){s.t=s.next;delete s.next}
 s.b=s.b.map(x=>x??s.deck.pop()??null);
 let h=s.hands[s.turn];
 while(h.length<7&&s.deck.length)h.push(s.deck.pop());
 if(s.left!=null)s.left--;
 else if(!s.deck.length)s.left=s.hands.length;
 s.done=s.b.filter(x=>x!=null).length<2||s.left===0||Math.max(...s.scores)>=30||s.passes>=2*s.hands.length;
 s.turn=(s.turn+1)%s.hands.length;s.chain=0;s.k=null;
}
function check(ok){if(!ok)throw userError('מהלך לא חוקי')}
function act(s,u,a){
 check(!s.done&&u===s.turn);
 const solo=!s.hands,{i,j,h,type,t}=a,hand=s.hands?.[u];
 if(solo&&type==='undo'){
  check(s.history.length);Object.assign(s,s.history.pop());s.chain--;s.scores[0]-=s.chain+1;return;
 }
 if(type==='stop'){check(!solo&&s.chain);end(s);return}
 if(s.k==null)check(Number.isInteger(h)&&hand[h]!=null);
 if(type==='swap'){
  check(!solo&&!s.chain&&Number.isInteger(i)&&s.b[i]!=null);
  [hand[h],s.b[i]]=[s.b[i],hand[h]];s.passes++;end(s);return;
 }
 const k=s.k??hand[h];
 check(type==='take'&&pairs(s.b,solo?4:3,k,s.t).some(([x,y])=>x===i&&y===j));
 if(solo)s.history.push({b:s.b,k:s.k});
 else if(!s.chain){
  if(k===0){check(Number.isInteger(t)&&t>=0&&t<13);s.next=t}
  hand.splice(h,1);
 }
 s.k=Math.abs(s.b[i]-s.b[j]);s.b=drop(s.b,solo?4:3,i,j);
 s.scores[u]+=++s.chain;s.passes=0;
 if(solo)s.done=s.chain===8;
 else if(!pairs(s.b,3,s.k,s.t).length)end(s);

}
module.exports={id:'zero',key:'lab-zero',name:'נקודת האפס',tagline:'חברו ל־13 והמשיכו עם ההפרש',min:1,max:6,init,
 act,
 view(s,u){const {b,k,t,chain,turn,scores,left}=s;return {b,k,t,chain,turn,scores,left,hand:s.hands?.[u],stock:s.deck?.length,hint:s.history&&!s.done?solve(b,k):null}},
 finished:s=>!!s.done,winners:s=>s.scores.flatMap((x,i)=>x===Math.max(...s.scores)?[i]:[])};
