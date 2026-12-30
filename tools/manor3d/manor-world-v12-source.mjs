import {openPortals} from './portals-v12.mjs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { DOORS,PASSAGES,TARGETS,SPAWN,JUMP_NEAR,floorHeight,zoneAt,walkable,slide,route,nearestWalkable,targetApproach } from './manor-nav-v12.mjs';
import {extractObjects,animateObjects,objectPrompt,activateObject,previewObject} from './manor-objects-v9.mjs';
import {VillaLight} from './manor-light-v12.mjs';
import {modelsForZone,nearbyModels,assetURLs} from './manor-loading-v12.mjs';
const V=THREE.Vector3;
const world=(x,y,z=0)=>new V(x,z,-y);
const ease=(a,b,k)=>a+(b-a)*k;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const roomOf=zone=>zone?.startsWith('hall')?'hall':zone;
const textures=new Map();
// Tileable subtle physically inspired grain, matching Blender's material families.
// Baked RGB vertex lighting remains visible through this neutral texture.
function grain(kind){
 if(kind==='plain'||kind==='metal')return null;
 if(textures.has(kind))return textures.get(kind);
 const n=256,c=document.createElement('canvas');c.width=c.height=n;
 const ctx=c.getContext('2d'),im=ctx.createImageData(n,n);let seed=174381;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const noise=(nx,ny)=>{
  const v=Float32Array.from({length:nx*ny},()=>random()*2-1);
  const sm=t=>t*t*(3-2*t);
  return (x,y)=>{
   const u=((x%1)+1)%1*nx,w=((y%1)+1)%1*ny;
   const i=Math.floor(u),j=Math.floor(w),a=sm(u-i),b=sm(w-j);
   const v00=v[j*nx+i],v10=v[j*nx+(i+1)%nx],v01=v[((j+1)%ny)*nx+i],v11=v[((j+1)%ny)*nx+(i+1)%nx];
   return (v00*(1-a)+v10*a)*(1-b)+(v01*(1-a)+v11*a)*b;
  };
 };
 const warp=noise(6,5),wood1=noise(53,4),wood2=noise(110,10),rough=noise(16,16),fine=noise(64,64),broad=noise(5,5);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,wood=kind.startsWith('wood'),fabric=kind==='fabric';
  let delta;
  if(wood){const uu=u+warp(u,v)*.018;delta=11*wood1(uu,v)+6*wood2(uu,v)+4*rough(u,v)+3*(random()-.5);}
  else if(fabric)delta=3*Math.cos(2*Math.PI*x/4)*Math.sin(2*Math.PI*y/4)+4*rough(u,v)+5*(random()-.5);
  else delta=3*broad(u,v)+4*rough(u,v)+2*fine(u,v)+3*(random()-.5);
  const a=kind==='paper'?250:kind==='stone'?250:240,val=Math.max(207,Math.min(255,a+delta)),i=(y*n+x)*4;
  im.data[i]=im.data[i+1]=im.data[i+2]=val;im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;textures.set(kind,t);return t;
}
function marker(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');
 const grad=ctx.createRadialGradient(32,32,2,32,32,30);grad.addColorStop(0,'#fff3bd');grad.addColorStop(.18,'#fff3bd');grad.addColorStop(.24,'rgba(255,224,143,.25)');grad.addColorStop(.52,'rgba(255,214,113,.07)');grad.addColorStop(1,'rgba(255,214,113,0)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);ctx.beginPath();ctx.arc(32,32,14,0,Math.PI*2);ctx.strokeStyle='#ffdc6b';ctx.lineWidth=4;ctx.stroke();const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export async function createWorld(host,callbacks,initialView=null){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#94a7ad');
 const villaLight=new VillaLight(scene),objects=[],objectMap=new Map();
 const previewScene=new THREE.Scene();previewScene.background=new THREE.Color('#252724');
 const studioFill=new THREE.HemisphereLight(0xe6e9f1,0x8b6545,1.55);previewScene.add(studioFill);
 const studioKey=new THREE.DirectionalLight(0xffe6c0,2.05);studioKey.position.set(-2,3,3);previewScene.add(studioKey);
 const studioRim=new THREE.DirectionalLight(0xb5ccff,1.4);studioRim.position.set(2,1,-3);previewScene.add(studioRim);
 const previewCam=new THREE.PerspectiveCamera(42,1,.025,20);previewCam.position.set(0,.18,3.0);previewCam.lookAt(0,0,0);
 let preview=null;
 const previewControls=document.createElement('div');previewControls.className='m3-object-view';previewControls.hidden=true;
 const previewTitle=document.createElement('strong'),previewHint=document.createElement('span'),previewClose=document.createElement('button');
 previewClose.type='button';previewClose.textContent='חזרה לחדר ×';previewClose.setAttribute('aria-label','סגירת בחינת החפץ');
 previewHint.textContent='גררו את החפץ כדי לסובב אותו ולבחון אותו מכל צד';previewControls.append(previewTitle,previewHint,previewClose);host.append(previewControls);
 previewClose.addEventListener('click',closePreview);
 const lightControl=host.querySelector('.m3-light-toggle');
 let evening=false;const toggleLight=()=>{evening=!evening;villaLight.setEvening(evening);if(lightControl){lightControl.textContent=evening?'☾ תאורת ערב':'☀ תאורת יום';lightControl.setAttribute('aria-pressed',String(evening));}};
 lightControl?.addEventListener('click',toggleLight);
 const cam=new THREE.PerspectiveCamera(64,1,.035,90);cam.rotation.order='YXZ';
 const coarse=matchMedia('(pointer:coarse)').matches;
 const renderer=new THREE.WebGLRenderer({antialias:!coarse,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,coarse?1.45:1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.NoToneMapping;
 renderer.domElement.className='m3-canvas';renderer.domElement.setAttribute('aria-label','מרחב תלת ממדי של הווילה. תנועה עם מקשי החצים או לחיצה על הרצפה. גרירה לסיבוב המבט.');
 renderer.domElement.tabIndex=0;
 host.prepend(renderer.domElement);
 const canvas=renderer.domElement;
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const initialZone=initialView?.data?.location||'hall1',initialModels=modelsForZone(initialZone);
 let loads=0,initializing=true,disposed=false,cdnUnavailable=false;
 const models={},doorMeshes={},rayMeshes=[],materials=new Map(),loading=new Map(),failedAt=new Map(),abort=new AbortController();
 const assetStatus=document.createElement('div'),statusText=document.createElement('span'),retry=document.createElement('button');
 assetStatus.className='m3-asset-status';assetStatus.hidden=true;assetStatus.setAttribute('role','status');
 retry.type='button';retry.textContent='נסו שוב';retry.hidden=true;assetStatus.append(statusText,retry);host.append(assetStatus);
 let blockedZone=null,failedZone=null,blockToken=0,prefetchAt=0;
 const interaction=new THREE.Group();scene.add(interaction);
 const hitboxes=[];
 const hidden=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false});
 for(const d of DOORS){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(.22,2.35,1.23),hidden);
  mesh.position.copy(world(d.x,d.y,1.17));mesh.userData={kind:'door',item:d};interaction.add(mesh);hitboxes.push(mesh);
 }
 // Shutters hide the unbuilt view only while an adjoining package streams.
 const shutters=[];
 for(const d of PASSAGES){
  const pack={scripts:'courtyard',garden:'courtyard',music:'recital',timehall:'recital'}[d.to];
  if(pack&&!['garden','timehall'].includes(d.from)){
   const screen=new THREE.Mesh(new THREE.BoxGeometry(d.axis==='x'?.06:1.7,2.48,d.axis==='x'?1.7:.06),new THREE.MeshBasicMaterial({color:0x573725}));
   screen.position.copy(world(d.x,d.y,d.z));scene.add(screen);shutters.push({screen,pack});
  }
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(d.w,d.h,d.d),hidden);mesh.position.copy(world(d.x,d.y,d.z));mesh.userData={kind:'passage',item:d};interaction.add(mesh);hitboxes.push(mesh);
 }
 for(const t of TARGETS){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(t.w,t.h,t.d),hidden);
  mesh.position.copy(world(t.x,t.y,t.z));mesh.userData={kind:'target',item:t};interaction.add(mesh);hitboxes.push(mesh);
 }
 // The yellow rings are world-space sprites, only for remaining clues in the current room.
 const clueSprites=new Map(),clueTexture=marker();
 for(const t of TARGETS){
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:clueTexture,color:0xffffff,transparent:true,depthTest:true,depthWrite:false,opacity:.95}));
  const [x,y,z]=t.mark||[t.x,t.y,t.z+.45];sprite.position.copy(world(x,y,z));sprite.scale.set(.56,.56,1);sprite.visible=false;sprite.userData={kind:'target',item:t,marker:true};scene.add(sprite);hitboxes.push(sprite);clueSprites.set(t.spot||t.id,sprite);
 }
 const floorMark=new THREE.Mesh(new THREE.RingGeometry(.14,.18,32),new THREE.MeshBasicMaterial({color:0xf2d087,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false}));
 floorMark.rotation.x=-Math.PI/2;floorMark.visible=false;scene.add(floorMark);
 // Gold directional arrows are real world meshes hovering just above each floor/stair.
 const arrowShape=new THREE.Shape();arrowShape.moveTo(-.12,-.32);arrowShape.lineTo(.12,-.32);arrowShape.lineTo(.12,.02);arrowShape.lineTo(.29,.02);arrowShape.lineTo(0,.38);arrowShape.lineTo(-.29,.02);arrowShape.lineTo(-.12,.02);arrowShape.closePath();
 const arrowGeom=new THREE.ShapeGeometry(arrowShape);arrowGeom.rotateX(-Math.PI/2);
 const arrowMat=new THREE.MeshBasicMaterial({color:0xffdc75,transparent:true,opacity:.86,side:THREE.DoubleSide,depthWrite:false});
 const arrows=Array.from({length:7},()=>{const a=new THREE.Mesh(arrowGeom,arrowMat);a.visible=false;scene.add(a);return a;});
 let guidePath=[],guideAt=0,guideStart=null,guideMission=null;

 // CDN failures are isolated from gameplay; use the public same-origin
 // copy on CORS/network/timeout errors. Abort outstanding downloads on exit.
 async function getBytes(url,cdn){
  const ctl=new AbortController(), cancel=()=>ctl.abort(), timer=setTimeout(cancel,cdn?7000:30000);
  abort.signal.addEventListener('abort',cancel,{once:true});if(abort.signal.aborted)cancel();
  try{
   const res=await fetch(url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!res.ok)throw new Error('Asset '+res.status);
   let bytes=new Uint8Array(await res.arrayBuffer());
   if(bytes[0]===31&&bytes[1]===139)bytes=gunzipSync(bytes);
   if(bytes[0]!==103||bytes[1]!==108||bytes[2]!==84||bytes[3]!==70)throw new Error('Invalid GLB');
   return bytes;
  }finally{clearTimeout(timer);abort.signal.removeEventListener('abort',cancel);}
 }
 async function readModel(zone){
  const urls=assetURLs(zone,cdnUnavailable?'':callbacks.assetBase);
  for(let i=0;i<urls.length;i++){
   try{return await getBytes(urls[i],urls.length===2&&i===0);}
   catch(e){if(disposed||abort.signal.aborted||i===urls.length-1)throw e;cdnUnavailable=true;}
  }
 }
 function load(zone){
  if(disposed)return Promise.reject(new Error('Disposed'));
  if(models[zone])return Promise.resolve(models[zone]);
  if(loading.has(zone))return loading.get(zone);
  const task=(async()=>{
   const b=await readModel(zone);
   const gltf=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
   if(disposed||!host.isConnected){gltf.scene.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();});throw new Error('Disposed');}
   openPortals(zone,gltf.scene);
   models[zone]=gltf.scene;scene.add(gltf.scene);
   // Keep a model invisible until current-position visibility is evaluated.
   gltf.scene.visible=false;
   const originalMaterials=new Set();
   gltf.scene.traverse(o=>{
    if(o.name?.startsWith('Door_'))doorMeshes[o.name.slice(5)]=o;
    if(!o.isMesh)return;
    o.userData.manorZone=zone;rayMeshes.push(o);
    if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();
    const old=o.material;
    for(const m of Array.isArray(old)?old:[old])originalMaterials.add(m);
    const get=m=>{
     const name=['recital','courtyard'].includes(zone)?'Baked_wing':m.name||'Baked_plain';
     if(!materials.has(name))materials.set(name,villaLight.attach(new THREE.MeshBasicMaterial({name,map:name==='Baked_wing'?null:grain(name.replace(/^Baked_/,'')),vertexColors:o.geometry.hasAttribute('color'),toneMapped:false,side:THREE.FrontSide}),name.replace(/^Baked_/,'')));
     return materials.get(name);
    };
    o.material=Array.isArray(old)?old.map(get):get(old);
   });
   for(const material of originalMaterials)material?.dispose();
   const parts=extractObjects(zone,gltf.scene,rayMeshes);for(const o of parts){objects.push(o);objectMap.set(o.id,o);}
   scene.updateMatrixWorld(true);
   failedAt.delete(zone);
   if(initializing)callbacks.loading(++loads/initialModels.length);
   return gltf.scene;
  })().catch(e=>{failedAt.set(zone,performance.now());throw e;}).finally(()=>loading.delete(zone));
  loading.set(zone,task);return task;
 }
 const modelsReady=z=>modelsForZone(z).every(k=>!!models[k]);
 const ensureZone=z=>Promise.all(modelsForZone(z).map(load));
 function hideStatus(){assetStatus.hidden=true;retry.hidden=true;failedZone=null;}
 function blockFor(z,force=false){
  if(disposed||modelsReady(z)){if(blockedZone===z){blockedZone=null;hideStatus();}return;}
  if(blockedZone===z)return;
  if(!force&&modelsForZone(z).some(k=>!models[k]&&failedAt.has(k)&&performance.now()-failedAt.get(k)<5000)){
   if(failedZone!==z){failedZone=z;statusText.textContent='הטעינה נכשלה. אפשר לנסות שוב.';retry.hidden=false;assetStatus.hidden=false;}
   if(modelsReady(zoneAt(pos.x,pos.y))){keys.clear();touchMove={x:0,y:0};stopPath();}return;
  }
  const token=++blockToken;blockedZone=z;failedZone=null;statusText.textContent='טוענים את האזור הסמוך…';retry.hidden=true;assetStatus.hidden=false;
  ensureZone(z).then(()=>{if(token===blockToken){blockedZone=null;hideStatus();}}).catch(()=>{
   if(disposed||token!==blockToken)return;
   blockedZone=null;failedZone=z;statusText.textContent='הטעינה נכשלה. אפשר לנסות שוב.';retry.hidden=false;assetStatus.hidden=false;keys.clear();touchMove={x:0,y:0};stopPath();
  });
 }
 retry.addEventListener('click',()=>{if(failedZone)blockFor(failedZone,true);});
 function prefetch(pos,z,now){
  if(now<prefetchAt||loading.size||blockedZone||document.hidden)return;
  prefetchAt=now+400;
  const target=nearbyModels(pos,z,DOORS,PASSAGES).find(k=>!models[k]&&(!failedAt.has(k)||now-failedAt.get(k)>10000));
  if(target)load(target).catch(()=>{});
 }
 try{await ensureZone(initialZone);}
 catch(e){disposed=true;abort.abort();assetStatus.remove();previewControls.remove();lightControl?.removeEventListener('click',toggleLight);scene.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();});clueTexture.dispose();renderer.dispose();canvas.remove();throw e;}
 initializing=false;prefetchAt=performance.now()+1000;
 scene.updateMatrixWorld(true);
 const resized=()=>{const w=host.clientWidth,h=host.clientHeight;if(w>0&&h>0){renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=Math.min(94,Math.max(64,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(39))/cam.aspect))));cam.updateProjectionMatrix();previewCam.aspect=w/h;previewCam.fov=Math.min(75,Math.max(42,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(23))/previewCam.aspect))));previewCam.updateProjectionMatrix();}};
 const ro=new ResizeObserver(resized);ro.observe(host);resized();
 let state=null,serverZone='hall1',pos={...SPAWN.hall1},yaw=0,pitch=-.035,goalYaw=0,goalPitch=-.035,
  walking=[],onArrive=null,zonePending=false,paused=false,firstUpdate=true,last=performance.now(),raf=0,saveAt=0,promptAt=0,notice='',noticeUntil=0,lookTarget=null;
 const keys=new Set(),doorsOpen=new Map(),ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let gesture=null,secondary=null,touchMove={x:0,y:0},walkTime=0,hoverAt=0;
 const storageKey=()=>state?.code?'manor3d:'+state.code:null;
 const save=()=>{
  if(!state||zoneAt(pos.x,pos.y)!==serverZone)return;
  try{const key=storageKey();if(key)sessionStorage.setItem(key,JSON.stringify({x:pos.x,y:pos.y,yaw:goalYaw,pitch:goalPitch,startedAt:state.data.startedAt}));}catch{}
 };
 const resetTo=(z,near=null)=>{
  pos={...(near||SPAWN[z]||SPAWN.hall1)};yaw=goalYaw=pos.yaw||0;pitch=goalPitch=-.035;walking=[];onArrive=null;floorMark.visible=false;
 };
 function update(v){
  const old=state;state=v;serverZone=v.data.location||'hall1';
  if(firstUpdate||old?.data.startedAt!==v.data.startedAt){
   firstUpdate=false;closePreview();resetTo(serverZone);
   for(const o of objects){o.target=o.amount=o.angle=0;o.active=o.kind==='lamp';}
   try{const s=JSON.parse(sessionStorage.getItem(storageKey())||'null');if(s&&s.startedAt===v.data.startedAt&&walkable(s.x,s.y)&&zoneAt(s.x,s.y)===serverZone){pos={x:s.x,y:s.y};yaw=goalYaw=s.yaw||0;pitch=goalPitch=s.pitch||0;}}catch{}
  }else if(v.data.rescue?.jumpSeq!==(old?.data.rescue?.jumpSeq||0)&&v.data.rescue?.jumpTarget){
   resetTo(serverZone,JUMP_NEAR[v.data.rescue.jumpTarget]);save();show('קפיצת הדרך! הכניסה לחדר נמצאת ממש לידכם.',3600);
  }else if(!zonePending&&zoneAt(pos.x,pos.y)!==serverZone)resetTo(serverZone);
  if(old?.data.mission?.id!==v.data.mission?.id||old?.data.rescue?.guiding!==v.data.rescue?.guiding){guideAt=0;guidePath=[];guideStart=null;}
  if(v.data.over){walking=[];onArrive=null;closePreview();}
  const actual=zoneAt(pos.x,pos.y);if(!modelsReady(actual))blockFor(actual);
  else if(blockedZone&&blockedZone!==actual&&old?.data.location!==serverZone){++blockToken;blockedZone=null;hideStatus();}
  callbacks.location(serverZone);
 }
 function show(text,ms=2200){notice=text;noticeUntil=performance.now()+ms;callbacks.prompt(text);}
 function stopPath(){walking=[];onArrive=null;floorMark.visible=false;}
 function closePreview(){
  if(!preview)return;previewScene.remove(preview.group);for(const m of preview.group.children)m.material.dispose();preview=null;previewControls.hidden=true;
  host.classList.remove('m3-object-open');canvas.focus({preventScroll:true});
 }
 function openPreview(o){
  closePreview();stopPath();keys.clear();touchMove={x:0,y:0};
  const group=previewObject(o);group.rotation.set(.20,-.35,0);previewScene.add(group);preview={group};previewTitle.textContent=o.label;previewControls.hidden=false;host.classList.add('m3-object-open');canvas.focus({preventScroll:true});
 }
 function doObject(o){
  if(!o||zoneAt(pos.x,pos.y)!==o.room||serverZone!==o.room)return;
  const arrive=()=>{if(o.kind==='preview'){openPreview(o);return;}face(o.x,o.y);goalPitch=THREE.MathUtils.clamp(Math.atan2(o.z-floorHeight(pos.x,pos.y)-1.67,Math.hypot(o.x-pos.x,o.y-pos.y)),-.85,.85);
   activateObject(o);const msg=o.kind==='drawer'?(o.target?'המגירה נפתחה':'המגירה נסגרה'):o.kind==='lamp'?(o.active?'המנורה דולקת':'המנורה כבויה'):o.kind==='gears'?(o.active?'המנגנון פועל':'המנגנון נעצר'):o.kind==='page'?'האטלס דופדף':o.kind==='tilt'?'הטלסקופ הוסט':'הגלובוס הסתובב';show(msg,1400);
  };
  if(Math.hypot(pos.x-o.x,pos.y-o.y)<=o.reach){stopPath();arrive();return;}
  const q=targetApproach(pos,o);if(q)navigate(q,arrive);else show('התקרבו לחפץ כדי לבדוק אותו');
 }
 function navigate(q,after=null){
  const start={x:pos.x,y:pos.y};
  const path=route(start,q);
  if(!path.length){if(Math.hypot(pos.x-q.x,pos.y-q.y)<.12){after?.();return true;}show('אין מעבר מכאן. חפשו את הדלת או מעבר פנוי.');return false;}
  walking=path;onArrive=after;floorMark.position.copy(world(q.x,q.y,floorHeight(q.x,q.y)+.085));floorMark.visible=true;return true;
 }
 function face(x,y){goalYaw=Math.atan2(-(x-pos.x),y-pos.y);goalPitch=-.035;}
 function doDoor(d){
  if(!d.active){show('הדלת נעולה – חדר נוסף ייפתח בהמשך');return;}
  const from=zoneAt(pos.x,pos.y);
  if(from!==d.id&&from!==d.hall&&roomOf(from)!=='hall'){show('הגיעו אל הדלת מתוך המסדרון');return;}
  const inside=from===d.id;
  const dest={x:inside?d.sign*1.85:d.sign*3.45,y:d.y};
  const near={x:inside?d.sign*3.45:d.sign*1.85,y:d.y};
  navigate(near,()=>navigate(dest,()=>{face(inside?0:d.sign*11,d.y);show(inside?'חזרתם למסדרון':'נכנסתם לחדר',1200);}));
 }
 function doPassage(d){
  const from=zoneAt(pos.x,pos.y);
  if(from!==d.from&&from!==d.to){show('התקרבו אל הפתח');return;}
  const q=from===d.from?d.entry:d.exit;
  if(d.axis||['upperstudy','salon','observatory','relicroom','workshop'].includes(d.id)){const near=from===d.from?d.exit:d.entry;
   if(!navigate(near,()=>navigate(q,()=>show('עברתם דרך הפתח',1300))))return;
  }else navigate(q,()=>show(d.id.startsWith('stairs')?'אפשר להמשיך לעלות במדרגות':'עברתם דרך הפתח',1300));
 }
 const isClue=t=>t.id==='chest'||(state?.data.clueSpots||[]).includes(t.spot);
 function doTarget(t){
  if(zoneAt(pos.x,pos.y)!==t.room||serverZone!==t.room){show('כדי לבדוק את החפץ צריך להיכנס לחדר');return;}
  const m=state?.data.mission;
  if(!isClue(t)){show(m?.arrived?'אין כאן רמז פעיל. חפשו עיגול צהוב בחדר.':'הרמזים בחדר עדיין אינם פעילים.');return;}
  const arrive=()=>{if(isClue(t)){face(t.x,t.y);callbacks.inspect(t.id,t.spot,{x:pos.x,y:pos.y});}else show('הרמז כבר נפתר. חפשו רמז נוסף.');};
  const dist=Math.hypot(pos.x-t.x,pos.y-t.y);
  if(dist<=t.reach){arrive();return;}
  const q=targetApproach(pos,t);
  if(!q){show('התקרבו לחפץ כדי לבדוק אותו');return;}
  navigate(q,arrive);
 }
 function getHits(nx,ny){
  pointer.set(nx,ny);ray.setFromCamera(pointer,cam);ray.far=36;
  const ob=ray.intersectObjects(hitboxes,false).filter(hit=>{
   const item=hit.object.userData.item;
   if(hit.object.userData.marker&&!hit.object.visible)return false;
   if(hit.object.userData.kind==='target')return item.room===zoneAt(pos.x,pos.y)&&isClue(item);
   if(hit.object.userData.kind==='passage')return [item.from,item.to].includes(zoneAt(pos.x,pos.y));
   return true;
  });
  const solid=ray.intersectObjects(rayMeshes.filter(o=>models[o.userData.manorZone]?.visible&&(!o.userData.tray||o.parent.visible)),false)[0];
  // Yellow ring itself always has priority over physical interactions; plain
  // clicks on the real part operate it without revealing whether it is a clue.
  const mark=ob.find(h=>h.object.userData.marker&&(!solid||h.distance<solid.distance+.16));
  if(mark)return {item:mark.object.userData.item,kind:'target',solid,h:mark};
  const object=objectMap.get(solid?.object.userData.interactive);
  if(object&&object.room===zoneAt(pos.x,pos.y))return {item:object,kind:'object',solid};
  const h=ob[0];
  if(h&&(!solid||h.distance<solid.distance+(h.object.userData.marker ? .12 : .33)))return {item:h.object.userData.item,kind:h.object.userData.kind,solid,h};
  return {solid};
 }
 function click(e){
  if(preview||paused||zonePending||blockedZone||!modelsReady(zoneAt(pos.x,pos.y))||!state||state.data.over)return;
  const rect=canvas.getBoundingClientRect(),nx=(e.clientX-rect.left)/rect.width*2-1,ny=-((e.clientY-rect.top)/rect.height*2-1);
  const pick=getHits(nx,ny);
  if(pick.kind==='door'){doDoor(pick.item);return;}
  if(pick.kind==='target'){doTarget(pick.item);return;}
  if(pick.kind==='object'){doObject(pick.item);return;}
  if(pick.kind==='passage'){doPassage(pick.item);return;}
  // Ground itself is the navigation surface, not a list of room buttons.
  if(pick.solid&&Math.abs(pick.solid.point.y-floorHeight(pick.solid.point.x,-pick.solid.point.z))<.24){
   const p=pick.solid.point,goal=nearestWalkable(p.x,-p.z,.45);if(goal)navigate(goal);else show('המקום הזה חסום');
  }else if(pick.solid){show('לחצו על הרצפה כדי להתקדם, או גררו כדי להסתכל מסביב.',1800);}
 }
 function onDown(e){
  if(paused||zonePending||blockedZone||!modelsReady(zoneAt(pos.x,pos.y)))return;
  if(gesture){secondary={id:e.pointerId,x:e.clientX,y:e.clientY};return;}
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false,kind:e.pointerType};
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
 }
 function onMove(e){
  if(!gesture&&e.pointerType==='mouse'&&!preview&&!paused&&!zonePending&&state&&performance.now()-hoverAt>140){
   hoverAt=performance.now();const r=canvas.getBoundingClientRect(),pick=getHits((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));
   canvas.style.cursor=pick.kind?'pointer':'crosshair';if(pick.kind==='object'){show(objectPrompt(pick.item),1000);}return;
  }
  if(!gesture||gesture.id!==e.pointerId||paused)return;
  const dx=e.clientX-gesture.lastX,dy=e.clientY-gesture.lastY;gesture.lastX=e.clientX;gesture.lastY=e.clientY;
  if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture.moved=true;
  if(gesture.moved){
   if(preview){preview.group.rotation.y+=dx*.012;preview.group.rotation.x=THREE.MathUtils.clamp(preview.group.rotation.x+dy*.012,-1.5,1.5);return;}
   goalYaw=wrap(goalYaw-dx*.0045);
   goalPitch=THREE.MathUtils.clamp(goalPitch-dy*.004,-1.02,1.02);
   // Looking around while walking is allowed.
  }
 }
 function onUp(e){if(gesture?.id===e.pointerId){const g=gesture;gesture=null;if(!g.moved&&e.type!=='pointercancel')click(e);}else if(secondary?.id===e.pointerId)secondary=null;}
 canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerup',onUp);canvas.addEventListener('pointercancel',onUp);
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 const usable=()=>!preview&&!paused&&!blockedZone&&modelsReady(zoneAt(pos.x,pos.y))&&host.isConnected&&state&&!state.data.over;
 const keydown=e=>{
  if(preview&&e.key==='Escape'){e.preventDefault();closePreview();return;}
  if(preview&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();preview.group.rotation.y+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.18;preview.group.rotation.x=THREE.MathUtils.clamp(preview.group.rotation.x+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)*.18,-1.5,1.5);return;}
  if(!usable()||e.ctrlKey||e.metaKey||e.altKey||['INPUT','TEXTAREA','BUTTON','SELECT'].includes(document.activeElement?.tagName)&&document.activeElement!==canvas)return;
  const k=e.key.toLowerCase();
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e',' ','enter'].includes(k)||['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'].includes(e.code)){
   e.preventDefault();
   if(k===' '||k==='enter'){const hit=getHits(0,0);if(hit.kind==='door')doDoor(hit.item);if(hit.kind==='target')doTarget(hit.item);if(hit.kind==='object')doObject(hit.item);if(hit.kind==='passage')doPassage(hit.item);return;}
   const kk={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyQ:'q',KeyE:'e'}[e.code]||k;
   keys.add(kk);stopPath();
  }
 };
 const keyup=e=>keys.delete(({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyQ:'q',KeyE:'e'}[e.code])||e.key.toLowerCase());
 const blur=()=>keys.clear();
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
 // Touch analog pad. It controls locomotion only; navigation is never a room menu.
 const pad=host.querySelector('.m3-pad'),knob=pad?.querySelector('.m3-pad-knob');
 let padPointer=null;
 function padMove(e){
  const r=pad.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36);
  const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}
  touchMove={x,y:-y};knob.style.transform='translate('+x*25+'px,'+y*25+'px)';
 }
 const padDown=e=>{if(paused||preview)return;e.preventDefault();padPointer=e.pointerId;pad.setPointerCapture(e.pointerId);stopPath();padMove(e);};
 const padDrag=e=>{if(e.pointerId===padPointer)padMove(e);};
 const padUp=e=>{if(e.pointerId===padPointer){padPointer=null;touchMove={x:0,y:0};knob.style.transform='translate(0,0)';}};
 pad?.addEventListener('pointerdown',padDown);pad?.addEventListener('pointermove',padDrag);pad?.addEventListener('pointerup',padUp);pad?.addEventListener('pointercancel',padUp);
 // Guard every collision-resolved movement step, not merely a clickable door.
 // Retain the old position/path while an adjacent model downloads.
 function tryPosition(next){
  const z=zoneAt(next.x,next.y);
  if(!modelsReady(z)){blockFor(z);return false;}
  if(failedZone&&modelsReady(failedZone)&&!blockedZone)hideStatus();
  pos=next;return true;
 }
 let renderedAt=0;
 function tick(now){
  if(!host.isConnected){dispose();return;}
  raf=requestAnimationFrame(tick);
  if(document.hidden){last=now;return;}
  if(coarse&&now-renderedAt<30)return;renderedAt=now;
  const here=zoneAt(pos.x,pos.y);
  if(!modelsReady(here)){blockFor(here);last=now;return;}
  prefetch(pos,here,now);
  const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.15,elapsed),visualDt=Math.min(.8,elapsed);last=now;
  if(!preview&&!paused&&!zonePending&&!blockedZone&&state&&!state.data.over){
   let f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+touchMove.y,
       s=(keys.has('d')?1:0)-(keys.has('a')?1:0)+touchMove.x;
   goalYaw=wrap(goalYaw+((keys.has('q')||keys.has('arrowleft')?1:0)-(keys.has('e')||keys.has('arrowright')?1:0))*dt*1.9);
   const l=Math.hypot(f,s);if(l>1){f/=l;s/=l;}
   if(Math.hypot(f,s)>.04){
    stopPath();const speed=2.65;
    const dx=(-Math.sin(goalYaw)*f+Math.cos(goalYaw)*s)*speed*dt,dy=(Math.cos(goalYaw)*f+Math.sin(goalYaw)*s)*speed*dt;const sub=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.075));for(let n=0;n<sub;n++)if(!tryPosition(slide(pos.x,pos.y,dx/sub,dy/sub)))break;walkTime+=dt;
   }else if(walking.length){
    const goal=walking[0],dx=goal.x-pos.x,dy=goal.y-pos.y,d=Math.hypot(dx,dy),step=dt*3.1;
    if(d<=Math.max(.04,step)){if(tryPosition({x:goal.x,y:goal.y})){walking.shift();if(!walking.length){floorMark.visible=false;const fn=onArrive;onArrive=null;fn?.();}}}
    else{const old=pos,advanced=tryPosition(slide(pos.x,pos.y,dx/d*step,dy/d*step));walkTime+=dt;if(advanced&&Math.hypot(pos.x-old.x,pos.y-old.y)<.00001&&dt>.005){stopPath();show('המעבר חסום. נסו ללכת מסביב.');}
     if(!gesture)goalYaw=wrap(goalYaw+wrap(Math.atan2(-dx,dy)-goalYaw)*Math.min(1,dt*3.7));}
   }
   const z=zoneAt(pos.x,pos.y);
   if(z!==serverZone){
    const from=serverZone;zonePending=true;
    Promise.resolve(callbacks.move(z)).then(()=>{zonePending=false;save();}).catch(()=>{zonePending=false;resetTo(from);show('לא הצלחנו לעדכן את המיקום. נסו שוב.');});
   }
  }
  animateObjects(objects,visualDt);villaLight.tick(zoneAt(pos.x,pos.y),objects,visualDt,now);
  // Each actual hinged Blender leaf swings when the player approaches its doorway.
  for(const d of DOORS.filter(x=>x.active)){
   const door=doorMeshes[d.id];if(!door)continue;
   const near=!!models[d.id]&&Math.abs(pos.y-d.y)<1.45&&Math.abs(pos.x-d.x)<2.05;
   const v=ease(doorsOpen.get(d.id)||0,near?Math.PI*.51*d.sign:0,Math.min(1,dt*4.8));
   doorsOpen.set(d.id,v);door.rotation.y=v;
  }
  yaw=wrap(yaw+wrap(goalYaw-yaw)*Math.min(1,dt*13));pitch=ease(pitch,goalPitch,Math.min(1,dt*12));
  const head=THREE.MathUtils.clamp(Math.sin(walkTime*10)*.018,-.018,.018);
  cam.position.copy(world(pos.x,pos.y,floorHeight(pos.x,pos.y)+1.67+(walking.length||keys.size||Math.hypot(touchMove.x,touchMove.y)>.1?head:0)));
  cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();
  // Rooms behind opaque walls need not be drawn. Keep the corridor and the current
  // room, plus any open doorway, live in the same world coordinate system.
  const currentRoom=roomOf(zoneAt(pos.x,pos.y));
  for(const {screen,pack} of shutters)screen.visible=!models[pack];
  if(models.hall)models.hall.visible=true;
  for(const k of ['library','maproom','study'])if(models[k])models[k].visible=currentRoom===k||Math.abs(doorsOpen.get(k)||0)>.035||DOORS.some(d=>d.id===k&&Math.abs(pos.y-d.y)<1.65&&Math.abs(pos.x-d.x)<2.2)||PASSAGES.some(d=>d.to===k&&Math.hypot(pos.x-d.x,pos.y-d.y)<3.7);
  if(models.courtyard)models.courtyard.visible=pos.y<13;
  if(models.recital)models.recital.visible=pos.y>17&&pos.y<34;
  if(models.study&&['scripts','garden'].includes(currentRoom))models.study.visible=true;
  if(models.upper)models.upper.visible=(currentRoom==='hall'||pos.y>5.5)&&pos.y<40.8;
  if(models.third)models.third.visible=pos.y>19.5;
  const available=new Set(state?.data.clueSpots||[]);
  if(state?.data.mission?.id==='chest'&&serverZone==='library')available.add('chest');
  for(const [key,sprite] of clueSprites){
   const t=sprite.userData.item;
   sprite.visible=available.has(key)&&serverZone===t.room&&!state?.data.over;
   if(sprite.visible)sprite.material.opacity=.88+.10*Math.sin(now*.004);
  }
  if(!preview&&!blockedZone&&now>=noticeUntil&&now-promptAt>250){
   promptAt=now;
   // Contextual assistance only for an object under the actual center of view.
   const pick=getHits(0,0);let msg='';
   if(pick.kind==='door'&&Math.hypot(pos.x-pick.item.x,pos.y-pick.item.y)<5)msg=pick.item.active?'לחצו על הדלת כדי לעבור':'דלת נעולה';
   else if(pick.kind==='target'&&isClue(pick.item))msg=pick.item.id==='chest'?'תיבת הסודות · לחצו כדי לבדוק':'רמז · לחצו כדי לבדוק';
   else if(pick.kind==='object')msg=objectPrompt(pick.item);
   else if(pick.kind==='passage')msg=pick.item.id.startsWith('stairs')||pick.item.id.startsWith('landing')?'לחצו על המדרגות כדי להתקדם':'לחצו כדי לעבור בפתח';
   else if(walking.length)msg='הולכים…';
   callbacks.prompt(msg);
  }
  // Recompute a collision-safe route as the player moves. The arrow trail follows
  // actual waypoints and climbs the same staircase rather than pointing through walls.
  const guiding=state?.data.rescue?.guiding&&!state?.data.over&&state?.data.mission?.room;
  if(guiding){
   if(!guideStart||now-guideAt>650&&Math.hypot(pos.x-guideStart.x,pos.y-guideStart.y)>.42||guideMission!==guiding){
    guideAt=now;guideStart={x:pos.x,y:pos.y};guideMission=guiding;guidePath=route(guideStart,SPAWN[guiding]||SPAWN.hall1);
   }
   const path=[{x:pos.x,y:pos.y},...guidePath];let segment=0,offset=.8;
   for(const arrow of arrows){
    while(segment<path.length-1){const a=path[segment],b=path[segment+1],len=Math.hypot(b.x-a.x,b.y-a.y);if(offset<=len)break;offset-=len;segment++;}
    if(segment>=path.length-1){arrow.visible=false;continue;}
    const a=path[segment],b=path[segment+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),t=offset/Math.max(.001,len),x=a.x+dx*t,y=a.y+dy*t;
    arrow.visible=true;arrow.position.copy(world(x,y,floorHeight(x,y)+.20));arrow.rotation.y=Math.atan2(-dx,dy);offset+=1.40;
   }
   if(guidePath.length){const p=guidePath[0],a=wrap(Math.atan2(-(p.x-pos.x),p.y-pos.y)-yaw);callbacks.direction?.(a);}
   else callbacks.direction?.(null);
  }else{for(const a of arrows)a.visible=false;callbacks.direction?.(null);guideStart=null;}
  if(now-saveAt>900){saveAt=now;save();}
  if(preview)renderer.render(previewScene,previewCam);else renderer.render(scene,cam);
 }
 function dispose(){
  if(disposed)return;disposed=true;abort.abort();assetStatus.remove();closePreview();previewControls.remove();lightControl?.removeEventListener('click',toggleLight);cancelAnimationFrame(raf);save();ro.disconnect();
  window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);
  const cleanup=new Set(materials.values());scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isSprite){o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)cleanup.add(m);}});for(const m of cleanup)m.dispose();clueTexture.dispose();renderer.dispose();
 }
 raf=requestAnimationFrame(tick);
 return {update,pause(v){if(v)closePreview();paused=v;keys.clear();touchMove={x:0,y:0};stopPath();},dispose,focus(){canvas.focus({preventScroll:true});},
  inspectNearest(){const h=getHits(0,0);if(h.kind==='target')doTarget(h.item);else if(h.kind==='object')doObject(h.item);else if(h.kind==='door')doDoor(h.item);else if(h.kind==='passage')doPassage(h.item);else show('הביטו בדלת או בחפץ שאותו תרצו לבדוק');}};
}
