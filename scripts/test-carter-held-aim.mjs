import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {STAFF_TIP_FROM_GRIP,STAFF_PITCH,staffChannels,bodyAim,staffAimQuaternion,bladeAimQuaternion} from '../src/carter-held-aim.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const v=(...x)=>new T.Vector3(...x);
for(const body of [v(-1,0,0),v(0,0,1),v(.8,.2,-.7)]){
 const axis=bodyAim(T,body,STAFF_PITCH),expected=body.clone().setY(0).normalize();
 assert(Math.abs(axis.y-Math.sin(STAFF_PITCH))<1e-10);
 assert(axis.clone().setY(0).normalize().distanceTo(expected)<1e-10);
 const tip=v(0,STAFF_TIP_FROM_GRIP,0).applyQuaternion(staffAimQuaternion(T,axis));
 assert(Math.abs(tip.length()-STAFF_TIP_FROM_GRIP)<1e-10&&tip.clone().normalize().distanceTo(axis)<1e-10);
 const blade=bladeAimQuaternion(T,axis);
 assert(v(1,0,0).applyQuaternion(blade).distanceTo(axis)<1e-10);
}
assert(['ember','strike','fist'].every(staffChannels));
assert(['avatar','staff','knot','repair','opening','veil','still','bind','peace'].every(x=>!staffChannels(x)));
console.log('Staff exact crystal tip, 4° body-relative aim, hand/preservation modes, and forward khopesh axes PASS.');
