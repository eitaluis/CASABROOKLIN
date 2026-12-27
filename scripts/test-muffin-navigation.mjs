import assert from 'node:assert/strict';
import {createMuffinNavigation,createMuffinFollower} from '../src/muffin-navigation.mjs';
const p=(x,y,z)=>({x,y,z}),flat=(minX,maxX,minZ,maxZ,height)=>({minX,maxX,minZ,maxZ,height});
const platforms=[flat(-6,6,-3,4,0),flat(5,12,4,9,2),flat(-12,6,-8,-3,0),flat(5,12,9,12,2)],
 ramps=[{centerX:5.4,width:1.9,startZ:1.2,endZ:4.9,bottomY:0,topY:2}],solids=[{minX:-.15,maxX:.15,minZ:-3,maxZ:1.6,minY:0,maxY:3},{minX:-.15,maxX:.15,minZ:2.75,maxZ:4,minY:0,maxY:3}];
const nav=createMuffinNavigation({platforms:()=>platforms,ramps:()=>ramps,colliders:()=>solids});nav.refresh();
function route(a,b){const s=nav.search(a,b);assert(s);let r=s.step(100);for(let i=0;r.status==='searching'&&i<500;i++)r=s.step(100);assert.equal(r.status,'complete',r.expanded);for(const q of r.path){assert(nav.clearSegment(a,q),JSON.stringify({a,q}));a=q;}return r;}
const top=p(8,2,8),start=p(-3,0,0);const path=route(start,top).path;assert(path.some(q=>q.z>1.6&&q.z<2.75));assert(path.some(q=>q.y>.5&&q.y<1.8));console.log('Route through real doorway and stair:',path.length);
const f=createMuffinFollower({navigation:nav,home:start,trainingWait:p(5.8,2,6)});let last=null;const step=(arg,n=1)=>{let s;for(let i=0;i<n;i++){s=f.tick(1/60,arg);if(s.position&&last){const d=Math.hypot(s.position.x-last.x,s.position.y-last.y,s.position.z-last.z);assert(d<.12,`teleport ${d}`);assert(nav.clearPoint(s.position));}last=s.position;}return s;};
assert.equal(step({active:false}).position,null);assert.deepEqual(step({active:true,zone:'hall',player:top}).position,start);
const arrived=step({active:true,zone:'training',player:top,forward:p(0,0,1)},2400);assert(Math.hypot(arrived.position.x-top.x,arrived.position.y-top.y,arrived.position.z-top.z)<1.3,JSON.stringify(arrived));
const before=arrived.position;const wait=step({active:true,zone:'training',player:p(11,2,10),combat:true},800);assert.equal(wait.reason,'duel-wait');assert.equal(wait.mode,'sit');assert.deepEqual(wait.position,before,'no pursuit into duel');
const later=step({active:true,zone:'training',player:p(11,2,10),riding:true},600);assert.deepEqual(later.position,before,'no ride or flight following');
const again=step({active:true,zone:'hall',player:start},2500);assert(Math.hypot(again.position.x-start.x,again.position.y-start.y,again.position.z-start.z)<1.4,JSON.stringify(again));
// A real closed door swaps a live collider. Cat waits, not crosses it.
const closed={minX:-.15,maxX:.15,minZ:1.6,maxZ:2.75,minY:0,maxY:3};solids.push(closed,{minX:-.15,maxX:.15,minZ:-8,maxZ:-3,minY:0,maxY:3});nav.refresh();
const blocked=nav.search(start,p(3,0,0));let res=blocked.step(100);for(let i=0;res.status==='searching'&&i<500;i++)res=blocked.step(100);assert.equal(res.status,'blocked');solids.pop();solids.pop();nav.refresh();route(start,p(3,0,0));
console.log('PASS continuous cross-room travel, multi-level grounding, closed door block/recovery, no duel/boat pursuit, physical return');

// A baluster thinner than the old discrete segment interval cannot be crossed.
const thin=[{minX:.087,maxX:.094,minY:0,maxY:1,minZ:-.6,maxZ:.6}];
const tinyNav=createMuffinNavigation({platforms:()=>[flat(-2,2,-2,2,0)],colliders:()=>thin});tinyNav.refresh();assert.equal(tinyNav.clearSegment(p(-.4,0,0),p(.4,0,0)),false);
console.log('PASS full-body continuous thin-rail sweep');
const reroute=createMuffinFollower({navigation:nav,home:start});for(let i=0;i<240;i++)reroute.tick(1/60,{active:true,zone:'training',player:top});const turn=reroute.state().position;assert(turn&&turn.x>start.x,'initial route progressed');let moved=reroute.tick(1/60,{active:true,zone:'hall',player:p(-4,0,-6)});assert(!moved.goal||moved.goal.z<0,'true room change invalidates old destination');for(let i=0;i<4500&&moved.reason!=='beside';i++)moved=reroute.tick(1/60,{active:true,zone:'hall',player:p(-4,0,-6)});assert.equal(moved.reason,'beside');assert(Math.hypot(moved.position.x+4,moved.position.z+6)<1.3);console.log('PASS moving player room changes replan the physical route');
