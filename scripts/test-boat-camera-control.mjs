import assert from 'node:assert/strict';
import test from 'node:test';
import {createFreakCarriage} from '../src/freak-carriage.js';
import {validateRiverCourse,sweepRiverAssembly,MOORING,RIVER_BOUNDS,WALKING_EXIT,FREAK_TOW_ALTITUDE} from '../src/freak-river-course.js';
function start({sweep=()=>true}={}){
 const f=createFreakCarriage({isReady:()=>true,canBoard:()=>true,canExit:()=>true,canDock:p=>p.hull.y===0,sweep});
 assert(f.board({rider:{x:0,y:0,z:0},hull:{x:0,y:0,z:0},yaw:0,zone:'dock',grounded:true,bounds:{x:[-40,40],y:[0,12],z:[-40,40]}}));
 assert(f.takeoff());step(f,{},40);assert.equal(f.snapshot().phase,'flight');return f;
}
function step(f,input,n=90){for(let i=0;i<n;i++)f.update(1/60,{manual:true,cameraRelative:true,...input});return f.snapshot();}
test('camera-relative right/left and reverse gently rotate the real hull',()=>{
 const right=step(start(),{right:1,cameraYaw:0});const left=step(start(),{right:-1,cameraYaw:0});
 assert(right.pose.hull.x>2&&left.pose.hull.x<-2);assert(right.pose.yaw<0&&left.pose.yaw>0);
 assert(Math.abs(right.pose.hull.x+left.pose.hull.x)<.01);
 const back=step(start(),{forward:-1,cameraYaw:0},177);assert(back.pose.hull.z>0);
 const rotateCam=step(start(),{forward:1,cameraYaw:-Math.PI/2});
 assert(Math.abs(rotateCam.pose.hull.x-right.pose.hull.x)<.01);
});
test('camera pitch has zero effect while stationary, climbs/dives while moving, stops and respects floor',()=>{
 const f=start(),y=f.snapshot().pose.hull.y;
 assert.equal(step(f,{cameraPitch:.7}).pose.hull.y,y);
 const up=step(f,{forward:.7,cameraPitch:.72},170);assert(up.pose.hull.y>y+2);
 const down=step(f,{forward:.46,cameraPitch:-.7},180);
 assert(down.pose.hull.y<up.pose.hull.y-1&&down.pose.hull.y>=2.65-1e-7);
 const h=step(f,{cameraPitch:-.7},150),q=step(f,{cameraPitch:.7},100);
 assert(q.speed<.001&&Math.abs(q.pose.hull.y-h.pose.hull.y)<.001);
});
test('unchanged swept guards prohibit unsafe hull turns and exit in the air; original course validates',()=>{
 const f=start({sweep:(a,b)=>b.hull.x<.7});
 assert(!f.leave({x:1,y:0,z:1}), 'airborne dismount denied');
 assert(step(f,{right:1},110).pose.hull.x<.7);
 assert(validateRiverCourse([]), 'original guided route untouched');
});
test('existing slip: joystick straight departs parallel to quay; look up and steer out over open river',()=>{
 const f=createFreakCarriage({isReady:()=>true,canBoard:()=>true,sweep:(a,b)=>sweepRiverAssembly(a,b,[]),freakAltitude:FREAK_TOW_ALTITUDE});
 assert(f.board({rider:WALKING_EXIT,hull:MOORING,yaw:MOORING.yaw,zone:'dock',grounded:true,bounds:RIVER_BOUNDS}));
 assert(f.takeoff());step(f,{},39);
 const straight=step(f,{forward:.75,cameraYaw:Math.PI,cameraPitch:0},105);
 assert(straight.pose.hull.z>46&&Math.abs(straight.pose.hull.x-MOORING.x)<1e-7);
 const open=step(f,{forward:.79,cameraYaw:-2.76,cameraPitch:.51},220);
 assert(open.pose.hull.y>3&&open.pose.hull.z>straight.pose.hull.z+3&&open.pose.hull.x>35);
});
