// All coordinates match the Blender metric floor plan (X right/east, Y north).
export const DOORS=[
 {id:'library',x:-2.5,y:-7.35,sign:-1,active:true,hall:'hall1'},
 {id:'maproom',x:2.5,y:-7.35,sign:1,active:true,hall:'hall1'},
 {id:'study',x:-2.5,y:0,sign:-1,active:true,hall:'hall2'},
 {id:'future1',x:2.5,y:0,sign:1,active:false,hall:'hall2'},
 {id:'future2',x:-2.5,y:7.35,sign:-1,active:false,hall:'hall2'},
 {id:'future3',x:2.5,y:7.35,sign:1,active:false,hall:'hall2'}];
// Open portals are clickable geometry, not a room menu. The stairs join the two floors.
export const PASSAGES=[
 {id:'stairs',from:'hall2',to:'stairs',x:0,y:10.84,z:1.35,w:2.0,d:.18,h:2.7,entry:{x:0,y:12.05},exit:{x:0,y:9.8}},
 {id:'landing',from:'stairs',to:'landing',x:0,y:18.4,z:4.5,w:2.65,d:.18,h:2.6,entry:{x:0,y:19.2},exit:{x:0,y:17.7}},
 {id:'upperstudy',from:'landing',to:'upperstudy',x:-4.55,y:22,z:4.35,w:.20,d:1.7,h:2.3,entry:{x:-5.25,y:22},exit:{x:-3.6,y:22}},
 {id:'salon',from:'landing',to:'salon',x:4.55,y:22,z:4.35,w:.20,d:1.7,h:2.3,entry:{x:5.25,y:22},exit:{x:3.6,y:22}}];
export const TARGETS=[
 {id:'map',room:'maproom',x:14.37,y:-7.35,z:2.08,w:.26,d:3.54,h:2.2,label:'המפה העתיקה',reach:2.25},
 {id:'letter',room:'upperstudy',x:-10.02,y:22,z:4.205,w:.40,d:.58,h:.24,label:'המכתב החתום על השולחן',reach:2.1},
 {id:'letter',room:'study',x:-9.22,y:-.55,z:1.02,w:.57,d:.44,h:.22,label:'המכתב על השולחן',reach:2.3},
 {id:'shelf',room:'library',x:-13.95,y:-7.8,z:1.9,w:.58,d:1.35,h:1.55,label:'הספרים על המדף',reach:2.1},
 {id:'chest',room:'library',x:-5.75,y:-5.12,z:.44,w:1.49,d:.93,h:1,label:'תיבת הסודות',reach:2.05}
];
export const SPAWN={hall1:{x:0,y:-10.3,yaw:0},hall2:{x:0,y:-2.7,yaw:0},library:{x:-3.25,y:-7.35,yaw:Math.PI/2},maproom:{x:3.25,y:-7.35,yaw:-Math.PI/2},study:{x:-3.25,y:0,yaw:Math.PI/2},stairs:{x:0,y:12.1,yaw:0},landing:{x:0,y:21,yaw:0},upperstudy:{x:-5.3,y:22,yaw:Math.PI/2},salon:{x:5.3,y:22,yaw:-Math.PI/2}};
export const JUMP_NEAR={maproom:{x:1.65,y:-7.35,yaw:-Math.PI/2},library:{x:-1.65,y:-7.35,yaw:Math.PI/2},study:{x:-1.65,y:0,yaw:Math.PI/2},upperstudy:{x:-3.25,y:22,yaw:Math.PI/2}};
export function floorHeight(x,y){return y>=18.4?3.20:y<=11.20?0:(y-11.20)*3.20/7.20;}
const inside=(x,y,a,b,c,d)=>x>=a&&x<=b&&y>=c&&y<=d;
const obs=[
 // Library shelf, desk, reading chair, fireside armchair, console, chest.
 [-14.7,-13.55,-10.72,-3.98],[-10.82,-8.18,-8.59,-6.89],[-10.18,-8.83,-7.0,-6.03],
 [-13.16,-12.03,-6.36,-4.90],[-7.65,-5.67,-4.75,-3.98],[-6.72,-4.78,-5.83,-4.42],[-12.2,-9.3,-4.86,-3.99],
 // Cartography table, chair, globe and cabinets.
 [7.74,10.87,-8.48,-6.57],[8.78,9.82,-6.91,-5.81],[12.45,13.83,-5.83,-4.52],
 [3.85,13.70,-4.83,-3.98],
 // Archive desk, chair, library cabinets, sideboard.
 [-11.27,-8.33,-1.30,.43],[-10.32,-9.28,.05,1.38],[-14.7,-13.84,-3.3,3.20],[-7.62,-4.91,2.43,3.25],
 // Upper archive writing desk and filing cabinets; salon seating and coffee table.
 [-11.95,-9.65,20.66,23.34],[-12.76,-11.94,18.93,21.27],[-12.76,-11.94,22.63,24.97],
 [-4.18,-3.47,24.77,25.30],[3.47,4.18,24.77,25.30],[10.98,12.65,19.78,23.72],[8.07,9.69,20.82,22.99]
];
export function zoneAt(x,y){
 if(y>=18.4)return x<-4.55?'upperstudy':x>4.55?'salon':'landing';
 if(y>10.75)return 'stairs';
 if(x>2.67)return 'maproom';
 if(x< -2.67)return y< -3.55?'library':'study';
 return y< -3.25?'hall1':'hall2';
}
export function walkable(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 let ok=inside(x,y,-2.23,2.23,-10.63,10.6)||
   inside(x,y,-14.38,-3.12,-10.48,-4.22)||
   inside(x,y,3.12,14.38,-10.48,-4.22)||
   inside(x,y,-14.38,-3.12,-3.12,3.12)||
   inside(x,y,-.91,.91,10.55,11.44)||
   inside(x,y,-1.25,1.25,11.32,18.65)||
   inside(x,y,-4.18,4.18,18.65,25.30)||
   inside(x,y,-12.56,-4.86,18.91,25.30)||
   inside(x,y,4.86,12.56,18.91,25.30)||
   (Math.abs(y-22)<=.61&&Math.abs(x)>=4.10&&Math.abs(x)<=4.95);
 if(!ok)ok=DOORS.some(d=>d.active&&Math.abs(y-d.y)<=.345&&inside(d.sign*x,y,2.18,3.19,-11,11));
 if(!ok)return false;
 return !obs.some(([a,b,c,d])=>inside(x,y,a,b,c,d));
}
export function slide(x,y,dx,dy){
 const nx=x+dx,ny=y+dy;
 if(walkable(nx,ny))return {x:nx,y:ny};
 if(walkable(nx,y))return {x:nx,y};
 if(walkable(x,ny))return {x,y:ny};
 return {x,y};
}
export function clearLine(a,b){
 const len=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.ceil(len/.075);
 for(let i=1;i<=steps;i++){const t=i/steps;if(!walkable(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}
 return true;
}
const STEP=.25,MINX=-14.5,MINY=-10.75,W=117,H=147;
const coord=(ix,iy)=>({x:MINX+ix*STEP,y:MINY+iy*STEP});
const cell=(ix,iy)=>iy*W+ix;
function nearGrid(p){
 let best=null,dist=Infinity,bx=Math.round((p.x-MINX)/STEP),by=Math.round((p.y-MINY)/STEP);
 for(let ix=bx-2;ix<=bx+2;ix++)for(let iy=by-2;iy<=by+2;iy++){
  if(ix<0||ix>=W||iy<0||iy>=H)continue;
  const q=coord(ix,iy),d=Math.hypot(q.x-p.x,q.y-p.y);
  if(d<dist&&walkable(q.x,q.y)&&clearLine(p,q)){best={ix,iy};dist=d;}
 }
 return best;
}
export function nearestWalkable(x,y,max=.9){
 let best=null,r=Infinity;
 if(walkable(x,y))return {x,y};
 for(let dx=-max;dx<=max;dx+=.15)for(let dy=-max;dy<=max;dy+=.15){
  const d=Math.hypot(dx,dy);
  if(d<r&&walkable(x+dx,y+dy)){best={x:x+dx,y:y+dy};r=d;}
 }return best;
}
// A*, with grid diagonal corner checks and visibility smoothing. No path can cross a wall.
export function route(start,end){
 if(!walkable(start.x,start.y)||!walkable(end.x,end.y))return [];
 if(clearLine(start,end))return [end];
 const a=nearGrid(start),b=nearGrid(end);if(!a||!b)return [];
 const ai=cell(a.ix,a.iy),bi=cell(b.ix,b.iy);
 const prev=new Int32Array(W*H).fill(-1),g=new Float32Array(W*H).fill(Infinity),closed=new Uint8Array(W*H);
 const heap=[];
 function push(id,f){let i=heap.length;heap.push({id,f});while(i>0){let p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p;}heap[i]={id,f};}
 function pop(){const r=heap[0],v=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=v.f)break;heap[i]=heap[j];i=j;}heap[i]=v;}return r.id;}
 g[ai]=0;push(ai,0);
 while(heap.length){
  const id=pop();if(closed[id])continue;closed[id]=1;if(id===bi)break;
  const ix=id%W,iy=(id/W)|0;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   if(!dx&&!dy)continue;const nx=ix+dx,ny=iy+dy;if(nx<0||nx>=W||ny<0||ny>=H)continue;
   const nid=cell(nx,ny),q=coord(nx,ny),p=coord(ix,iy);
   if(closed[nid]||!walkable(q.x,q.y)||!clearLine(p,q))continue;
   const cost=g[id]+Math.hypot(dx,dy);
   if(cost>=g[nid])continue;g[nid]=cost;prev[nid]=id;push(nid,cost+Math.hypot(nx-b.ix,ny-b.iy));
  }
 }
 if(ai!==bi&&prev[bi]<0)return [];
 const path=[end];let i=bi;while(i!==ai){path.push(coord(i%W,(i/W)|0));i=prev[i];if(i<0)return [];}
 path.push(coord(a.ix,a.iy));path.reverse();
 const simple=[];let p=start;
 while(path.length){let last=0;for(let j=1;j<path.length;j++){if(clearLine(p,path[j]))last=j;else break;}p=path[last];simple.push(p);path.splice(0,last+1);}
 return simple;
}
export function targetApproach(p,t){
 let best=null,len=Infinity;
 for(let a=0;a<Math.PI*2;a+=Math.PI/12){
  for(const r of [1.25,1.65,1.95]){
   const q={x:t.x+Math.cos(a)*r,y:t.y+Math.sin(a)*r};
   if(!walkable(q.x,q.y)||zoneAt(q.x,q.y)!==t.room)continue;
   const d=Math.hypot(q.x-p.x,q.y-p.y);
   if(d<len&&route(p,q).length){best=q;len=d;}
  }
 }
 return best;
}
