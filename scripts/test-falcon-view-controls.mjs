import assert from 'node:assert/strict';
import test from 'node:test';
import {createCarterFalconFlight} from '../src/carter-falcon-flight.mjs';
import {adjustFalconView,getFalconMovement,peregrineModelEuler} from '../src/falcon-view-controls.mjs';
const volume={minX:-17,maxX:17,minY:-.025,maxY:28,minZ:-17,maxZ:17};
const initial={grounded:true,yaw:0,position:{x:0,y:0,z:0},zone:'dock',volume};
const setup=(sweep=()=>true)=>{
 const c=createCarterFalconFlight({isReady:()=>true,sweptClear:sweep,safeLanding:(p,zone)=>zone==='dock'&&p.y===0});
 assert(c.toggle(initial));for(let k=0;k<100;k++)c.update(1/60);
 assert.equal(c.snapshot().phase,'flight');return c;
};
const step=(c,input,count=30)=>{for(let i=0;i<count;i++)c.update(1/60,input);return c.snapshot();};
test('right drag looks right and up drag looks up without steering or climbing',()=>{
 const view={yaw:0,pitch:0};adjustFalconView(view,30,-50);assert(Math.abs(view.yaw+.18)<1e-9);assert(Math.abs(view.pitch-.2)<1e-9);
 assert.deepEqual(getFalconMovement({forward:1,cameraYaw:view.yaw,cameraPitch:view.pitch},0),getFalconMovement({forward:1},0));
 assert.deepEqual(step(setup(),{forward:1,cameraYaw:2,cameraPitch:.7}),step(setup(),{forward:1}));
});
test('A/D turn in place, mirrored banking in movement; S backs up without turning',()=>{
 const stationary=step(setup(),{right:1},16);
 assert(stationary.yaw<-.5&&stationary.speed===0);
 const right=step(setup(),{forward:1,right:1},30);
 const left=step(setup(),{forward:1,right:-1},30);
 assert(right.position.x>.8&&left.position.x<-.8);
 assert(right.yaw<0&&left.yaw>0&&right.bank>0&&left.bank<0);
 assert(Math.abs(right.position.x+left.position.x)<1e-8);
 assert(Math.sin(peregrineModelEuler(right).y)>0);
 const back=step(setup(),{forward:-1});
 assert(back.position.z>1&&Math.abs(back.yaw)<1e-8);
});
test('independent steep ascent and descent in place; no floor penetration',()=>{
 const c=setup(),up=step(c,{vertical:1,cameraPitch:-.7},100);
 assert(up.position.y>16&&up.pitch>.48);
 assert(Math.abs(up.position.x)+Math.abs(up.position.z)<1e-8);
 assert(Math.sin(-peregrineModelEuler(up).x)>.4);
 const down=step(c,{vertical:-1,cameraPitch:.7},250);
 assert(down.position.y>=.54&&down.position.y<.56);
 assert(c.toggle({landingPoint:{...down.position,y:0}}));
 assert.equal(step(c,{},120).phase,'human');
});
test('sweep still blocks obstacles; water/unsupported landing still denied',()=>{
 const c=setup((a,b)=>b.z>-.5);
 const s=step(c,{forward:1},120);
 assert(s.position.z>-.5);
 assert(!c.toggle({landingPoint:{...s.position,y:-.04}}));
});
