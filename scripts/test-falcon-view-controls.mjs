import assert from 'node:assert/strict';
import test from 'node:test';
import {createCarterFalconFlight} from '../src/carter-falcon-flight.mjs';
import {adjustFalconView,getFalconMovement,peregrineModelEuler} from '../src/falcon-view-controls.mjs';
const volume={minX:-17,maxX:17,minY:-.025,maxY:8,minZ:-17,maxZ:17};
const initial={grounded:true,yaw:0,position:{x:0,y:0,z:0},zone:'dock',volume};
const setup=(sweep=()=>true)=>{
 const c=createCarterFalconFlight({isReady:()=>true,sweptClear:sweep,safeLanding:(p,zone)=>zone==='dock'&&p.y===0});
 assert(c.toggle(initial));for(let k=0;k<100;k++)c.update(1/60);
 assert.equal(c.snapshot().phase,'flight');return c;
};
const step=(c,input,count=30)=>{for(let i=0;i<count;i++)c.update(1/60,input);return c.snapshot();};
test('view right swipe yaw points right; up looks and climbs; same pointer sensitivities as Carter',()=>{
 const view={yaw:0,pitch:0};adjustFalconView(view,30,-50);assert(Math.abs(view.yaw+.18)<1e-9);assert(Math.abs(view.pitch-.2)<1e-9);
 const m=getFalconMovement({forward:1,cameraYaw:view.yaw,cameraPitch:view.pitch},0);assert(m.yaw<0&&m.lift>0);
 adjustFalconView(view,0,100);assert(view.pitch<0);
});
test('left and right mirrored: velocity, nose direction and inner wing lower using original +Z rig',()=>{
 const right=step(setup(),{right:1,cameraYaw:0,cameraPitch:0},16);
 const left=step(setup(),{right:-1,cameraYaw:0,cameraPitch:0},16);
 assert(right.position.x>.5&&left.position.x<-.5);
 assert(right.yaw<0&&left.yaw>0&&right.bank>0&&left.bank<0);
 assert(Math.abs(right.position.x+left.position.x)<1e-8);
 const rightRig=peregrineModelEuler(right),leftRig=peregrineModelEuler(left);
 assert(Math.sin(rightRig.y)>0&&Math.sin(leftRig.y)<0,'GLB +Z nose points in steered screen direction');
 assert(-Math.sin(rightRig.z)<0&&Math.sin(leftRig.z)<0,'negative local X is bird right, positive local X left');
});
test('joystick vector is camera-relative, neutral hovers, no input-button lift',()=>{
 const c=setup(),start=c.snapshot().position;
 assert.deepEqual(step(c,{cameraYaw:.7,cameraPitch:.7,vertical:1},90).position,start);
 const s=step(c,{forward:1,cameraYaw:-Math.PI*.5,cameraPitch:0});
 assert(s.position.x>2&&Math.abs(s.position.z)<1e-6);
 const settle=step(c,{cameraYaw:1,cameraPitch:.7},110),later=step(c,{cameraYaw:1,cameraPitch:.7},110);
 assert(later.speed<.001&&Math.abs(settle.position.y-later.position.y)<1e-8);
});
test('camera pitch makes moving bird climb/dive; no floor penetration or lost landing',()=>{
 const c=setup(), up=step(c,{forward:1,cameraYaw:0,cameraPitch:.6},75);
 assert(up.position.y>3&&up.pitch>.03);
 assert(Math.sin(-peregrineModelEuler(up).x)>0,'climb lifts native +Z nose');
 const down=step(c,{forward:1,cameraYaw:0,cameraPitch:-.72},250);
 assert(down.position.y>=.54&&down.position.y<.56);
 assert(c.toggle({landingPoint:{...down.position,y:0}}));
 assert.equal(step(c,{},120).phase,'human');
});
test('sweep still blocks obstacles; water/unsupported landing still denied',()=>{
 const c=setup((a,b)=>b.x<.5);
 const s=step(c,{right:1,cameraYaw:0},120);
 assert(s.position.x<.5);
 assert(!c.toggle({landingPoint:{...s.position,y:-.04}}));
});
