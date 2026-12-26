import assert from 'node:assert/strict';
import {cameraWalkDistance,shoulderDuelPose,followDuelYaw,shortestYaw,duelMotionResponse,duelAnalogSprint,duelCastBraced} from '../src/shoulder-camera.mjs';
assert.equal(cameraWalkDistance(1.77),2.55);
assert.equal(cameraWalkDistance(.62),2.75);
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const norm=v=>{const l=Math.hypot(v.x,v.y,v.z);return {x:v.x/l,y:v.y/l,z:v.z/l};};
function project(point,shot,aspect){
 const f=norm(sub(shot.focus,shot.camera)),r=norm(cross(f,{x:0,y:1,z:0})),u=cross(r,f),v=sub(point,shot.camera);
 const z=dot(v,f),tan=Math.tan((aspect<1?70:58)*Math.PI/360);
 return {x:dot(v,r)/(z*tan*aspect),y:dot(v,u)/(z*tan),z};
}
for(const dist of [.2,1,2,4,8,12]) for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,2.2])for(const aspect of [.48,.68,1,1.33,1.78,2.13])for(const jump of [0,.8,1.15,2.0]){
 const p={x:12,y:3+jump,z:8},q={x:p.x-Math.sin(yaw)*dist,y:4.13,z:p.z-Math.cos(yaw)*dist};
 const shot=shoulderDuelPose(p,q,{aspect,zoom:cameraWalkDistance(aspect),yaw,groundY:3});
 const along=(shot.camera.x-p.x)*Math.sin(yaw)+(shot.camera.z-p.z)*Math.cos(yaw);
 assert(along>=2.49,'behind Carter');
 assert(shot.camera.y>p.y+1.5);
 assert(Math.abs(project(q,shot,aspect).x)<.001);
 if(!jump&&aspect>=.85)assert(along<3.08);
 assert(Math.abs(project(q,shot,aspect).y)<.05);
 // Whole body stays in frame on landscape/portrait, including jumps.
 for(const [name,at] of [['carter feet',p],['carter head',{...p,y:p.y+1.78}],['rival feet',{...q,y:q.y-1.13}],['rival head',{...q,y:q.y+.65}]]){
   const sample=project(at,shot,aspect);
   assert(sample.z>0&&Math.abs(sample.x)<.99&&Math.abs(sample.y)<.99,JSON.stringify({name,dist,yaw,aspect,jump,sample,shot}));
 }
}
assert.equal(shoulderDuelPose({x:0,y:0,z:0},{x:0,y:1,z:0},{aspect:1,zoom:2.55}),null);
assert(shoulderDuelPose({x:0,y:0,z:0},{x:0,y:1,z:0},{aspect:1,zoom:2.55,yaw:0}));
const start=Math.PI-.03,end=-Math.PI+.03;
let angle=start;
for(let i=0;i<60;i++)angle=followDuelYaw(angle,end,1/60);
assert(Math.abs(shortestYaw(angle,end))<.0001);
assert(Math.abs(angle-start)<.07,'no full-revolution at ±PI');
assert(duelMotionResponse(true,true)>duelMotionResponse(false,true));
assert(duelAnalogSprint(true,1,0)>.99);
assert.equal(duelAnalogSprint(false,1,0),0);
assert.equal(duelAnalogSprint(true,.3,.3),0);
assert(duelCastBraced({mode:'ember',exact:true,release:.56,elapsed:.8},true));
assert(!duelCastBraced({mode:'ember',exact:true,release:.56,elapsed:1.1},true));
assert(duelCastBraced({mode:'ember',exact:true,release:.56,elapsed:1.1},false));
assert(duelCastBraced({mode:'opening',exact:true,release:.56,elapsed:1.1},true));
console.log('Lock-on framing, portrait/landscape, jumping, shortest yaw, analog sprint and spell recovery pass.');
