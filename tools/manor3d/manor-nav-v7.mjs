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
 {"id":"library-south","to":"library","x":-2.66,"y":-9.63,"z":1.19,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":0,"from":"hall1","entry":{"x":-3.64,"y":-9.63},"exit":{"x":-1.6800000000000002,"y":-9.63}},
 {"id":"maproom-south","to":"maproom","x":2.66,"y":-9.63,"z":1.19,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":1,"floor":0,"from":"hall1","entry":{"x":3.64,"y":-9.63},"exit":{"x":1.6800000000000002,"y":-9.63}},
 {"id":"study-north","to":"study","x":-2.66,"y":2.08,"z":1.19,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":0,"from":"hall2","entry":{"x":-3.64,"y":2.08},"exit":{"x":-1.6800000000000002,"y":2.08}},
 {"id":"upperstudy-south","to":"upperstudy","x":-4.55,"y":19.8,"z":4.390000000000001,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":3.2,"from":"landing","entry":{"x":-5.3,"y":19.8},"exit":{"x":-3.6999999999999997,"y":19.8}},
 {"id":"salon-south","to":"salon","x":4.55,"y":19.8,"z":4.390000000000001,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":1,"floor":3.2,"from":"landing","entry":{"x":5.3,"y":19.8},"exit":{"x":3.6999999999999997,"y":19.8}},
 {"id":"observatory-south","to":"observatory","x":-4.55,"y":34.42,"z":7.59,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":6.4,"from":"landing2","entry":{"x":-5.3,"y":34.42},"exit":{"x":-3.6999999999999997,"y":34.42}},
 {"id":"relicroom-south","to":"relicroom","x":4.55,"y":34.42,"z":7.59,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":1,"floor":6.4,"from":"landing2","entry":{"x":5.3,"y":34.42},"exit":{"x":3.6999999999999997,"y":34.42}},
 {"id":"workshop-east","to":"workshop","x":2.78,"y":40.64,"z":7.59,"w":1.55,"d":0.34,"h":2.38,"axis":"y","sign":1,"floor":6.4,"from":"landing2","entry":{"x":2.78,"y":41.49},"exit":{"x":2.78,"y":39.79}},
 {id:'stairs2',from:'landing',to:'stairs2',x:0,y:25.76,z:4.55,w:2.15,d:.18,h:2.7,entry:{x:0,y:26.45},exit:{x:0,y:24.80}},
 {id:'landing2',from:'stairs2',to:'landing2',x:0,y:32.96,z:7.75,w:2.65,d:.18,h:2.6,entry:{x:0,y:33.8},exit:{x:0,y:32.4}},
 {id:'observatory',from:'landing2',to:'observatory',x:-4.55,y:36.8,z:7.55,w:.20,d:1.85,h:2.3,entry:{x:-5.25,y:36.8},exit:{x:-3.6,y:36.8}},
 {id:'relicroom',from:'landing2',to:'relicroom',x:4.55,y:36.8,z:7.55,w:.20,d:1.85,h:2.3,entry:{x:5.25,y:36.8},exit:{x:3.6,y:36.8}},
 {id:'workshop',from:'landing2',to:'workshop',x:0,y:40.64,z:7.55,w:1.85,d:.20,h:2.3,entry:{x:0,y:41.35},exit:{x:0,y:39.65}},

 {id:'stairs',from:'hall2',to:'stairs',x:0,y:10.84,z:1.35,w:2.0,d:.18,h:2.7,entry:{x:0,y:12.05},exit:{x:0,y:9.8}},
 {id:'landing',from:'stairs',to:'landing',x:0,y:18.4,z:4.5,w:2.65,d:.18,h:2.6,entry:{x:0,y:19.2},exit:{x:0,y:17.7}},
 {id:'upperstudy',from:'landing',to:'upperstudy',x:-4.55,y:22,z:4.35,w:.20,d:1.7,h:2.3,entry:{x:-5.25,y:22},exit:{x:-3.6,y:22}},
 {id:'salon',from:'landing',to:'salon',x:4.55,y:22,z:4.35,w:.20,d:1.7,h:2.3,entry:{x:5.25,y:22},exit:{x:3.6,y:22}}];
export const TARGETS=[
 {"id":"shelf","room":"library","spot":"shelf1","label":"הספרים על המדף","x":-13.95,"y":-7.8,"z":1.9,"w":0.58,"d":1.35,"h":1.55,"reach":1.25,"model":null},
 {"id":"shelf","room":"library","spot":"shelf2","label":"ספר הקלף הפתוח","x":-10.9,"y":-9.9,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"book"},
 {"id":"shelf","room":"library","spot":"shelf3","label":"חותם הנחושת","x":-4.2,"y":-5.15,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"seal"},
 {"id":"map","room":"maproom","spot":"map1","label":"המפה העתיקה","x":14.37,"y":-7.35,"z":2.08,"w":0.26,"d":3.54,"h":2.2,"reach":1.25,"model":null},
 {"id":"map","room":"maproom","spot":"map2","label":"מצפן הפליז","x":4.3,"y":-5.65,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"compass"},
 {"id":"map","room":"maproom","spot":"map3","label":"יומן המסעות","x":6.7,"y":-9.78,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"book"},
 {"id":"words","room":"study","spot":"words1","label":"המכתב על שולחן הכתיבה","x":-9.22,"y":-0.55,"z":1.02,"w":0.57,"d":0.44,"h":0.22,"reach":1.25,"model":null},
 {"id":"words","room":"study","spot":"words2","label":"קולמוס הסופר","x":-4.4,"y":-2.55,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"quill"},
 {"id":"words","room":"study","spot":"words3","label":"לוח האותיות","x":-12.9,"y":2.35,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"tablet"},
 {"id":"letter","room":"upperstudy","spot":"letter1","label":"המכתב החתום על השולחן","x":-10.02,"y":22,"z":4.205,"w":0.4,"d":0.58,"h":0.24,"reach":1.25,"model":null},
 {"id":"letter","room":"upperstudy","spot":"letter2","label":"גליל הצופן","x":-6.1,"y":24.25,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"scroll"},
 {"id":"letter","room":"upperstudy","spot":"letter3","label":"קופסת החותמות","x":-7.3,"y":19.5,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"seal"},
 {"id":"culture","room":"salon","spot":"culture1","label":"ספר האורחים על השולחן","x":8.9,"y":21.9,"z":3.94,"w":1.65,"d":2.1,"h":0.8,"reach":1.25,"model":null},
 {"id":"culture","room":"salon","spot":"culture2","label":"גביע המסורת","x":6.4,"y":24.3,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"vase"},
 {"id":"culture","room":"salon","spot":"culture3","label":"שעון הדורות","x":10.3,"y":19.6,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"clock"},
 {"id":"stars","room":"observatory","spot":"stars1","label":"טלסקופ הפליז","x":-10.25,"y":36.8,"z":8.13,"w":1.85,"d":1.6,"h":1.92,"reach":1.25,"model":null},
 {"id":"stars","room":"observatory","spot":"stars2","label":"כדור השמיים","x":-6.4,"y":39.3,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"orb"},
 {"id":"stars","room":"observatory","spot":"stars3","label":"לוח גרמי השמיים","x":-7.6,"y":34.0,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"tablet"},
 {"id":"relic","room":"relicroom","spot":"relic1","label":"האמפורה על כן האבן","x":10.1,"y":36.8,"z":7.9,"w":1.35,"d":1.35,"h":1.95,"reach":1.25,"model":null},
 {"id":"relic","room":"relicroom","spot":"relic2","label":"גביע החרס","x":6.4,"y":39.3,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"vase"},
 {"id":"relic","room":"relicroom","spot":"relic3","label":"לוח הכתובת","x":7.6,"y":34.0,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"tablet"},
 {"id":"mechanism","room":"workshop","spot":"mechanism1","label":"מנגנון גלגלי השיניים","x":0,"y":46.05,"z":7.86,"w":1.55,"d":0.8,"h":1.08,"reach":1.25,"model":null},
 {"id":"mechanism","room":"workshop","spot":"mechanism2","label":"שעון הממציא","x":-2.65,"y":42.15,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"clock"},
 {"id":"mechanism","room":"workshop","spot":"mechanism3","label":"מצפן הסדנה","x":2.65,"y":44.2,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"compass"},
{id:'chest',room:'library',x:-5.75,y:-5.12,z:.44,w:1.49,d:.93,h:1,label:'תיבת הסודות',reach:2.05}
];
export const SPAWN={stairs2:{x:0,y:26.4,yaw:0},landing2:{x:0,y:34.1,yaw:0},observatory:{x:-5.35,y:36.8,yaw:Math.PI/2},relicroom:{x:5.35,y:36.8,yaw:-Math.PI/2},workshop:{x:0,y:41.45,yaw:0},hall1:{x:0,y:-10.3,yaw:0},hall2:{x:0,y:-2.7,yaw:0},library:{x:-3.25,y:-7.35,yaw:Math.PI/2},maproom:{x:3.25,y:-7.35,yaw:-Math.PI/2},study:{x:-3.25,y:0,yaw:Math.PI/2},stairs:{x:0,y:12.1,yaw:0},landing:{x:0,y:21,yaw:0},upperstudy:{x:-5.3,y:22,yaw:Math.PI/2},salon:{x:5.3,y:22,yaw:-Math.PI/2}};
export const JUMP_NEAR={observatory:{x:-3.35,y:36.8,yaw:Math.PI/2},relicroom:{x:3.35,y:36.8,yaw:-Math.PI/2},workshop:{x:0,y:39.5,yaw:0},maproom:{x:1.65,y:-7.35,yaw:-Math.PI/2},library:{x:-1.65,y:-7.35,yaw:Math.PI/2},study:{x:-1.65,y:0,yaw:Math.PI/2},upperstudy:{x:-3.25,y:22,yaw:Math.PI/2},salon:{x:3.25,y:22,yaw:-Math.PI/2}};
export function floorHeight(x,y){return y>=32.96?6.4:y>25.76?3.2+(y-25.76)*3.2/7.2:y>=18.4?3.20:y<=11.20?0:(y-11.20)*3.20/7.20;}
const inside=(x,y,a,b,c,d)=>x>=a&&x<=b&&y>=c&&y<=d;
const obs=[
 ...TARGETS.filter(t=>t.model).map(t=>[t.x-.45,t.x+.45,t.y-.45,t.y+.45]),
 // Third-floor furniture, plinths, gallery planters, and instrument cabinets.
 [-11.39,-9.2,35.7,37.9],[-12.50,-9.95,33.44,34.75],
 [9.27,10.93,35.97,37.63],[11.65,12.7,32.95,35.62],[11.65,12.7,37.8,40.5],
 [-4.02,-3.18,39.45,40.4],[3.18,4.02,39.45,40.4],
 [-1.65,1.65,45.05,47.06],[-4.18,-3.16,43.39,46.21],[3.16,4.18,43.39,46.21],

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
 if(y>=40.64)return 'workshop';
 if(y>=32.96)return x<-4.55?'observatory':x>4.55?'relicroom':'landing2';
 if(y>=25.76)return 'stairs2';

 if(y>=18.4)return x<-4.55?'upperstudy':x>4.55?'salon':'landing';
 if(y>10.75)return 'stairs';
 if(x>2.67)return 'maproom';
 if(x< -2.67)return y< -3.55?'library':'study';
 return y< -3.25?'hall1':'hall2';
}
export function walkable(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 let ok=inside(x,y,-1.05,1.05,25.23,26.15)||
   inside(x,y,-1.25,1.25,25.98,33.25)||
   inside(x,y,-4.18,4.18,33.19,40.20)||
   inside(x,y,-12.56,-4.86,33.35,40.20)||
   inside(x,y,4.86,12.56,33.35,40.20)||
   (Math.abs(y-36.8)<=.69&&Math.abs(x)>=4.10&&Math.abs(x)<=4.95)||
   inside(x,y,-.75,.75,40.1,41.0)||
   inside(x,y,-4.18,4.18,40.95,47.91)||
   inside(x,y,-2.23,2.23,-10.63,10.6)||
   inside(x,y,-14.38,-3.12,-10.48,-4.22)||
   inside(x,y,3.12,14.38,-10.48,-4.22)||
   inside(x,y,-14.38,-3.12,-3.12,3.12)||
   inside(x,y,-.91,.91,10.55,11.44)||
   inside(x,y,-1.25,1.25,11.32,18.65)||
   inside(x,y,-4.18,4.18,18.65,25.30)||
   inside(x,y,-12.56,-4.86,18.91,25.30)||
   inside(x,y,4.86,12.56,18.91,25.30)||
   (Math.abs(y-22)<=.61&&Math.abs(x)>=4.10&&Math.abs(x)<=4.95);
 if(!ok)ok=PASSAGES.some(d=>d.axis==='x'&&Math.abs(y-d.y)<=.51&&Math.abs(x-d.x)<(d.z<2?.90:.64)||d.axis==='y'&&Math.abs(x-d.x)<=.51&&Math.abs(y-d.y)<.61);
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
const STEP=.25,MINX=-14.5,MINY=-10.75,W=117,H=238;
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
  for(const r of [1.0,1.15,1.25,1.45,1.65,1.95].filter(r=>r<=t.reach)){
   const q={x:t.x+Math.cos(a)*r,y:t.y+Math.sin(a)*r};
   if(!walkable(q.x,q.y)||zoneAt(q.x,q.y)!==t.room)continue;
   const d=Math.hypot(q.x-p.x,q.y-p.y);
   if(d<len&&route(p,q).length){best=q;len=d;}
  }
 }
 return best;
}
