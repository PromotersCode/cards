import { test } from 'node:test';import assert from 'node:assert/strict';
import {SPAWN,JUMP_NEAR,route,walkable,zoneAt,floorHeight,TARGETS,targetApproach,clearLine} from '../tools/manor3d/manor-nav-v6.mjs';
test('3-storey navigation stays inside the architecture',()=>{
 for(const [id,p] of Object.entries(SPAWN)){assert.equal(walkable(p.x,p.y),true,id);assert.equal(zoneAt(p.x,p.y),id);}
 for(const p of Object.values(JUMP_NEAR))assert.ok(walkable(p.x,p.y));
 for(const id of ['observatory','relicroom','workshop']){
  const p=SPAWN[id];assert.equal(floorHeight(p.x,p.y),6.4);
  const path=route(SPAWN.hall1,p);assert.ok(path.length);
  let prev=SPAWN.hall1;for(const q of path){assert.ok(clearLine(prev,q));prev=q;}
  assert.ok(route(p,SPAWN.library).length);
  assert.ok(targetApproach(p,TARGETS.find(t=>t.room===id)));
 }
 assert.equal(floorHeight(0,25.76),3.2);assert.equal(floorHeight(0,32.96),6.4);
 assert.equal(walkable(4.55,34.7),false);assert.equal(walkable(4.55,36.8),true);
 assert.equal(walkable(2.4,29),false);assert.equal(walkable(0,29),true);
 assert.equal(walkable(3,40.64),false);assert.equal(walkable(0,40.64),true);
});
