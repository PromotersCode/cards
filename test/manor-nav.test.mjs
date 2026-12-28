import test from 'node:test';
import assert from 'node:assert/strict';
import {SPAWN,DOORS,TARGETS,route,walkable,clearLine,slide,zoneAt,targetApproach} from '../tools/manor3d/manor-nav.mjs';
test('every room reachable from every other room through real apertures',()=>{
 for(const [from,a] of Object.entries(SPAWN))for(const [to,b] of Object.entries(SPAWN)){
  assert.equal(zoneAt(a.x,a.y),from);assert.ok(walkable(a.x,a.y));
  const path=route(a,b);assert.ok(path.length,from+' -> '+to);
  let previous=a;
  for(const point of path){assert.ok(walkable(point.x,point.y));assert.ok(clearLine(previous,point));previous=point;}
  assert.equal(zoneAt(previous.x,previous.y),to);
 }
});
test('all active doors have passable thresholds; future doors remain blocked',()=>{
 for(const d of DOORS){
  assert.equal(walkable(d.sign*2.5,d.y),d.active);
  assert.equal(walkable(d.sign*2.5,d.y+.54),false);
 }
});
test('wall sliding never crosses the solid partition',()=>{
 const p=slide(2.2,-5,.1,0);assert.ok(p.x<=2.23);assert.equal(p.y,-5);
 assert.ok(!walkable(2.5,-5));assert.ok(!walkable(-9.5,-7.8));
});
test('each interactable has a reachable position in its own room',()=>{
 for(const t of TARGETS){const p=targetApproach(SPAWN[t.room],t);assert.ok(p,t.id);assert.equal(zoneAt(p.x,p.y),t.room);assert.ok(Math.hypot(p.x-t.x,p.y-t.y)<=t.reach);assert.ok(route(SPAWN[t.room],p).length);}
});
test('stairs ascend continuously and no walking through balcony walls',async()=>{
 const {floorHeight,PASSAGES,JUMP_NEAR}=await import('../tools/manor3d/manor-nav.mjs');
 assert.equal(floorHeight(0,11.2),0);assert.ok(Math.abs(floorHeight(0,14.8)-1.6)<1e-8);assert.equal(floorHeight(0,18.4),3.2);
 assert.ok(!walkable(2,14));assert.ok(!walkable(4.55,20));assert.ok(!walkable(-4.55,24));assert.ok(walkable(-4.55,22));assert.ok(walkable(4.55,22));
 for(const d of PASSAGES){assert.ok(walkable(d.entry.x,d.entry.y));assert.ok(walkable(d.exit.x,d.exit.y));assert.equal(zoneAt(d.entry.x,d.entry.y),d.to);assert.equal(zoneAt(d.exit.x,d.exit.y),d.from);}
 for(const [room,p] of Object.entries(JUMP_NEAR)){assert.ok(walkable(p.x,p.y));assert.notEqual(zoneAt(p.x,p.y),room);}
});
