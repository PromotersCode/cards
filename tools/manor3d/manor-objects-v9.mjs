// Interactive pieces are cut from the original Blender-baked meshes, in Blender metres.
// Bounds select the actual part (not a replacement mesh); coordinates are stable across V7–V9.
import * as T from 'three';
const v=(x,y,z)=>new T.Vector3(x,z,-y);
const box=(x0,y0,z0,x1,y1,z1,materials)=>({lo:[x0,y0,z0],hi:[x1,y1,z1],materials});
const drawer=(id,room,zone,x,y,z,w,h,dir,lo,hi,clue)=>({id,room,zone,kind:'drawer',label:'מגירת עץ',pivot:[x,y,z],reach:1.65,parts:[{bounds:[box(...lo,...hi)],pivot:[x,y,z]}],width:w,height:h,dir,clue});
const single=(id,room,zone,kind,label,pivot,bounds,extra={})=>({id,room,zone,kind,label,pivot,reach:1.65,parts:[{bounds,pivot}],...extra});
export const OBJECTS=[
 drawer('lib-drawer','library','library',-9.50,-8.355,.75,.62,.14,'south',[-9.83,-8.425,.673],[-9.17,-8.332,.828]),
 single('lib-globe','library','library','spin','גלובוס עתיק',[-6.65,-4.26,1.18],[box(-6.85,-4.46,1.035,-6.45,-4.06,1.38)],{clue:'shelf5'}),
 single('lib-book','library','library','preview','ספר קלף',[-10.9,-9.9,1.05],[box(-11.15,-10.111,.96,-10.65,-9.689,1.14)],{clue:'shelf2'}),
 single('lib-lamp','library','library','lamp','מנורת שולחן',[-10.22,-7.33,1.44],[box(-10.43,-7.54,1.34,-10.01,-7.12,1.59)]),
 drawer('map-drawer','maproom','maproom',9.30,-8.225,.75,.64,.14,'south',[8.965,-8.29,.671],[9.635,-8.193,.827]),
 single('map-globe','maproom','maproom','spin','גלובוס המסעות',[13.15,-5.2,1.44],[box(12.71,-5.65,1.045,13.59,-4.75,1.835)],{clue:'map5'}),
 single('map-atlas','maproom','maproom','page','דפי האטלס',[9.46,-7.60,1.035],[box(9.055,-7.602,1.005,9.865,-7.31,1.052)],{clue:'map4'}),
 single('map-lamp','maproom','maproom','lamp','מנורת שולחן',[9.75,-7.04,1.41],[box(9.54,-7.25,1.28,9.96,-6.83,1.54)]),
 drawer('study-drawer','study','study',-9.80,-1.07,.75,.62,.14,'south',[-10.125,-1.14,.673],[-9.475,-1.043,.828]),
 single('study-letter','study','study','preview','צרור מכתבים',[-6.28,3.05,1.48],[box(-6.53,2.88,1.435,-6.03,3.22,1.535)],{clue:'words5'}),
 single('study-lamp','study','study','lamp','מנורת שולחן',[-10.49,.04,1.41],[box(-10.70,-.17,1.28,-10.28,.25,1.54)]),
 drawer('archive-drawer','upperstudy','upper',-12.10,20.10,4.45,1.62,.29,'east',[-12.152,19.275,4.284],[-11.96,20.925,4.614],'letter4'),
 single('archive-lamp','upperstudy','upper','lamp','מנורת זכוכית ירוקה',[-10.77,22.83,4.74],[box(-11.01,22.66,4.60,-10.53,23.00,4.88)]),
 single('salon-book','salon','upper','preview','ספר אמנות',[8.96,21.95,4.045],[box(8.76,21.66,4.011,9.16,22.25,4.08)],{clue:'culture1'}),
 single('salon-clock','salon','upper','preview','שעון פליז',[10.3,19.6,4.43],[box(10.05,19.35,4.15,10.55,19.85,4.67)],{clue:'culture3'}),
 single('scope','observatory','third','tilt','טלסקופ פליז',[-10.25,36.88,7.95],[box(-11.31,36.58,7.58,-9.53,37.28,8.86)],{clue:'stars1',reach:1.95}),
 single('relic-vase','relicroom','third','preview','אמפורת חרס',[10.1,36.8,7.88],[box(9.72,36.28,7.44,10.48,37.32,8.32)],{clue:'relic1'}),
 single('relic-pot','relicroom','third','preview','כלי חרס מהתצוגה',[12.22,34.20,7.87],[box(11.98,33.96,7.58,12.45,34.43,8.15)],{clue:'relic4'}),
 {id:'work-gears',room:'workshop',zone:'third',kind:'gears',label:'גלגלי השיניים',pivot:[0,46.02,7.97],reach:1.95,clue:'mechanism1',parts:[
 {pivot:[-.45,46.02,7.86],bounds:[box(-.86,45.955,7.45,-.052,46.085,8.27,['metal'])]},
 {pivot:[.13,46.02,8.03],bounds:[box(-.19,45.945,7.71,.45,46.095,8.36,['metal'])]},
 {pivot:[.55,46.02,7.76],bounds:[box(.28,45.945,7.49,.83,46.095,8.04,['metal'])]}]},
];
for(const o of OBJECTS){[o.x,o.y,o.z]=o.pivot;}
function classify(x,y,z,b,mat){return (!b.materials||b.materials.includes(mat))&&x>=b.lo[0]-.006&&x<=b.hi[0]+.006&&y>=b.lo[1]-.006&&y<=b.hi[1]+.006&&z>=b.lo[2]-.006&&z<=b.hi[2]+.006;}
function tray(item,group){
 const depth=item.dir==='east'?.39:.35,w=item.width-.055,h=Math.max(.095,item.height-.035);
 const wood=new T.MeshBasicMaterial({color:0x65462d}),inner=new T.MeshBasicMaterial({color:0x846044}),paper=new T.MeshBasicMaterial({color:0xc6ad77});
 const root=new T.Group();if(item.dir==='east')root.rotation.y=Math.PI/2;group.add(root);root.visible=false;
 function add(x,y,z,a,b,c,m){const mesh=new T.Mesh(new T.BoxGeometry(a,b,c),m);mesh.position.set(x,y,z);root.add(mesh);}
 add(0,-h*.47,-depth*.5,w,.028,depth,inner);
 for(const s of [-1,1])add(s*(w*.5-.014),0,-depth*.5,.027,h,depth,wood);
 add(0,0,-depth+.012,w,h,.025,wood);
 const pw=Math.min(w*.64,.40),px=-w*.1,pz=-depth*.54;
 add(px,-h*.34,pz,pw,.018,depth*.60,paper);
 // A folded ledger leaf inside, with fine ink marks. Decorative only: yellow rings
 // remain the single source of actual quiz clues.
 const ink=new T.MeshBasicMaterial({color:0x796340});
 for(let i=0;i<4;i++)add(px,-h*.34+.011,pz-depth*.19+i*depth*.093,pw*(.67-i*.031),.002,.009,ink);
 return root;
}
// Split selected indexed triangles from the material batches into independent
// compact meshes with correct world-space pivots. No second Blender download.
export function extractObjects(zone,model,rayMeshes){
 const candidates=OBJECTS.filter(o=>o.zone===zone).map(o=>({...o,parts:o.parts.map(p=>{
  const group=new T.Group();group.position.copy(v(...p.pivot));group.name='Interact_'+o.id;model.add(group);
  return {...p,group,triangles:0,meshes:[]};
 }),amount:0,target:0,active:o.kind==='lamp',angle:0}));
 model.updateMatrixWorld(true);
 const all=candidates.flatMap(o=>o.parts.map(p=>({o,p}))),sources=[];
 model.traverse(m=>{if(m.isMesh&&m.name.includes('_static_'))sources.push(m);});
 const tmp=new T.Vector3(),norm=new T.Vector3(),nm=new T.Matrix3();
 for(const mesh of sources){
  const g=mesh.geometry,index=g.index;if(!index)continue;
  const pos=g.attributes.position,mat=mesh.material.name.replace(/^Baked_/,'');
  const world=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++){tmp.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);world[i*3]=tmp.x;world[i*3+1]=-tmp.z;world[i*3+2]=tmp.y;}
  const buckets=all.map(()=>[]),rest=[];
  // Each triangle is assigned at most once; all three vertices must lie in the same part bounds.
  for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);let which=-1;
   for(let j=0;j<all.length;j++){
    if(all[j].p.bounds.some(bb=>[a,b,c].every(k=>classify(world[k*3],world[k*3+1],world[k*3+2],bb,mat)))){which=j;break;}
   }
   (which<0?rest:buckets[which]).push(a,b,c);
  }
  if(rest.length===index.count)continue;
  g.setIndex(new T.BufferAttribute(new (pos.count>65535?Uint32Array:Uint16Array)(rest),1));g.computeBoundingSphere();
  nm.getNormalMatrix(mesh.matrixWorld);
  buckets.forEach((indices,j)=>{
   if(!indices.length)return;const {o,p}=all[j],geo=new T.BufferGeometry(),pivot=v(...p.pivot),vertices=[],normals=[],colors=[],uvs=[];
   const map=new Map(),out=[];
   for(const k of indices){
    if(!map.has(k)){
     map.set(k,vertices.length/3);tmp.set(world[k*3],world[k*3+2],-world[k*3+1]).sub(pivot);vertices.push(tmp.x,tmp.y,tmp.z);
     if(g.attributes.normal){norm.fromBufferAttribute(g.attributes.normal,k).applyMatrix3(nm).normalize();normals.push(norm.x,norm.y,norm.z);}
     if(g.attributes.color){const c=g.attributes.color;colors.push(c.getX(k),c.getY(k),c.getZ(k));}
     if(g.attributes.uv){const u=g.attributes.uv;uvs.push(u.getX(k),u.getY(k));}
    }out.push(map.get(k));
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));if(normals.length)geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(uvs.length)geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(out);geo.computeBoundingSphere();
   const part=new T.Mesh(geo,mesh.material);part.name='Movable_'+o.id;part.userData={manorZone:zone,interactive:o.id};p.group.add(part);p.meshes.push(part);p.triangles+=out.length/3;rayMeshes.push(part);
  });
 }
 for(const o of candidates){
  o.parts=o.parts.filter(p=>p.triangles>0);
  if(o.kind==='drawer'&&o.parts.length){o.tray=tray(o,o.parts[0].group);o.tray.traverse(m=>{if(m.isMesh){m.userData={manorZone:zone,interactive:o.id,tray:true};rayMeshes.push(m);}});}
 }
 model.updateMatrixWorld(true);
 return candidates.filter(o=>o.parts.length);
}
export function animateObjects(objects,dt){
 for(const o of objects){
  o.amount+= (o.target-o.amount)*Math.min(1,dt*6.5);
  if(Math.abs(o.target-o.amount)<.001)o.amount=o.target;
  const a=o.amount;if(o.kind==='gears'&&o.active)o.angle+=dt*.76;
  for(let i=0;i<o.parts.length;i++){
   const p=o.parts[i],g=p.group;g.position.copy(v(...p.pivot));
   if(o.kind==='drawer'){if(o.dir==='east')g.position.x+=a*.39;else g.position.z+=a*.35;if(o.tray)o.tray.visible=a>.035;}
   else if(o.kind==='spin')g.rotation.y=a;
   else if(o.kind==='page')g.rotation.x=a*Math.PI*.84;
   else if(o.kind==='tilt')g.rotation.y=a*.54;
   else if(o.kind==='gears'){g.rotation.z=o.angle*(i===1?-1.23:i===2?1.55:1);}
  }
 }
}
export function objectPrompt(o){
 if(o.kind==='drawer')return o.target?'לחצו כדי לסגור את המגירה':'לחצו כדי לפתוח את המגירה';
 if(o.kind==='lamp')return o.active?'לחצו כדי לכבות את המנורה':'לחצו כדי להדליק את המנורה';
 if(o.kind==='preview')return 'לחצו כדי לבחון את '+o.label+' מקרוב';
 if(o.kind==='page')return 'לחצו כדי לדפדף באטלס';
 if(o.kind==='spin')return 'לחצו כדי לסובב את הגלובוס';
 if(o.kind==='gears')return o.active?'לחצו כדי לעצור את המנגנון':'לחצו כדי להפעיל את המנגנון';
 return 'לחצו כדי לכוון את הטלסקופ';
}
export function activateObject(o){
 if(o.kind==='spin')o.target+=Math.PI*.74;
 else if(o.kind==='gears'){o.active=!o.active;}
 else if(o.kind==='lamp')o.active=!o.active;
 else if(o.kind!=='preview')o.target=o.target?0:1;
}
// Clone the real isolated original part, not generic artwork, for the orbit viewer.
export function previewObject(o){
 const group=new T.Group();
 for(const p of o.parts)for(const m of p.meshes){
  const src=m.material,metal=src.name?.includes('metal');const material=new T.MeshStandardMaterial({map:src.map,vertexColors:m.geometry.hasAttribute('color'),side:T.DoubleSide,color:0xffffff,roughness:metal?.42:.73,metalness:metal?.30:.025});
  const clone=new T.Mesh(m.geometry,material);clone.position.copy(v(...p.pivot));group.add(clone);
 }
 const bounds=new T.Box3().setFromObject(group),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
 for(const m of group.children)m.position.sub(center);
 group.scale.setScalar(1.35/Math.max(.001,size.x,size.y,size.z));return group;
}
