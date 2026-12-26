import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createStaffShaftAim} from '../src/staff-shaft-axis.mjs';
import {createStaffThrowArc,sampleStaffThrowArc,staffThrowForwardSpeed,staffThrowPitch} from '../src/staff-throw-arc.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2]||'node_modules/three/build/three.module.js')));
const rig=new T.Group(),socket=new T.Object3D(),staff=new T.Group(),scene=new T.Scene();
rig.rotation.set(.22,.59,-.31);rig.scale.set(1.2,.8,1.17);socket.rotation.set(-.18,.35,1.54);socket.position.set(.3,1.2,.5);
rig.add(socket);socket.add(staff);scene.add(rig);
const tip=new T.Object3D(),base=new T.Object3D();tip.name='RuneStaffRealTip';base.name='RuneStaffRealBase';
tip.position.set(0,.797484,0);base.position.set(0,-.91,0);staff.add(tip,base);staff.rotation.set(-.3,0,.2);
const aim=createStaffShaftAim(T);
for(const zone of ['training','dock']){
 const h=new T.Vector3(.6,0,-.8),v0=h.clone().multiplyScalar(staffThrowForwardSpeed(zone));v0.y=4.1;
 assert.ok(Math.abs(Math.atan2(v0.y,Math.hypot(v0.x,v0.z))-staffThrowPitch(zone))<1e-10);
 aim.align(staff,v0);
 assert.ok(aim.measure(staff,v0).dot>.99999,'held bone-scaled shaft must point crystal first');
 scene.attach(staff);
 aim.align(staff,v0);assert.ok(aim.measure(staff,v0).dot>.99999,'initial release is aligned');
 const arc=createStaffThrowArc(1.3,0),dt=1/60;
 let prevQ=staff.quaternion.clone(),minDot=1,maxSwing=0;
 for(let t=0;t<=arc.travelTime;t+=dt){
  const {vy}=sampleStaffThrowArc(arc,t),v=v0.clone();v.y=vy;
  aim.align(staff,v);
  const info=aim.measure(staff,v);minDot=Math.min(minDot,info.dot);
  maxSwing=Math.max(maxSwing,prevQ.angleTo(staff.quaternion));prevQ.copy(staff.quaternion);
  assert.ok(info.dot>.99999,'tip leads the actual instantaneous tangent');
 }
 assert.ok(maxSwing<.06,'continuous minimum swing without frame tumbling');
 console.log(zone,'minimum tip dot=',minDot,'maximum frame rotation=',maxSwing);
 socket.attach(staff);
}
