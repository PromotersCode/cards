import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {OBJECTS,extractObjects,animateObjects,activateObject,previewObject} from '../tools/manor3d/manor-objects-v9.mjs';
import {SPAWN,targetApproach,zoneAt} from '../tools/manor3d/manor-nav-v8.mjs';
import * as T from 'three';
import {resolve} from 'node:path';
const loa=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),source=process.argv[2]||'public/manor3d';
const all=[];
for(const zone of ['library','maproom','study','upper','third']){
 const raw=resolve(source,zone+'-v7.glb'),b=existsSync(raw)?readFileSync(raw):gunzipSync(readFileSync(raw+'.gz')), gltf=await loa.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const ray=[],list=extractObjects(zone,gltf.scene,ray);
 for(const o of list){
  const n=o.parts.reduce((sum,p)=>sum+p.triangles,0);
  console.log(o.id,o.kind,'triangles',n,'parts',o.parts.length);
  assert.ok(n>=8,o.id+' geometry missing');const q=targetApproach(SPAWN[o.room],o);assert.ok(q,o.id+' unreachable');assert.equal(zoneAt(q.x,q.y),o.room);
  if(o.kind==='preview'){const g=previewObject(o);const size=new T.Box3().setFromObject(g).getSize(new T.Vector3());assert.ok(size.length()>0);}
  else{activateObject(o);for(let i=0;i<90;i++)animateObjects([o],.016);if(o.kind==='drawer')assert.ok(o.amount>.99&&o.tray.visible);if(o.kind==='gears')assert.ok(o.angle>1);if(o.kind==='lamp')assert.equal(o.active,false);}
 }all.push(...list);
}
assert.equal(all.length,OBJECTS.length,'missing object parts');
console.log('All',all.length,'interactive furnishings extracted, animated and reachable.');
