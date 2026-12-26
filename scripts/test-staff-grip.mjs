import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createStaffGrip} from '../src/staff-grip.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const parent=new T.Bone(),hand=new T.Bone();parent.add(hand);hand.position.set(.13,.19,0);
const bones={RightHand:hand,RightForeArm:parent};
for(const [name,pos] of Object.entries({
 RightHandIndex1:[.04,.04,0],RightHandPinky1:[-.04,.04,0],
 RightHandMiddle1:[.012,.04,0],RightHandMiddle2:[.012,.05,.023],RightHandMiddle3:[.012,.03,.036],
 RightHandRing1:[-.012,.04,0],RightHandRing2:[-.012,.05,.023],RightHandRing3:[-.012,.03,.036]})){
 const b=new T.Bone();b.position.set(...pos);hand.add(b);bones[name]=b;
}
const handRest=hand.quaternion.clone(),target=new T.Vector3(0,0,-1);
const controller=createStaffGrip(T,{findBone:n=>bones[n],forward:()=>target,staffPitch:Math.PI/45});
assert(controller.apply(1));
const p=new T.Vector3(),q=new T.Vector3();
const axis=bones.RightHandIndex1.getWorldPosition(p).sub(bones.RightHandPinky1.getWorldPosition(q)).normalize();
assert(axis.dot(target)>.99);const gripCenter=controller.center(new T.Vector3());assert(gripCenter.distanceTo(hand.getWorldPosition(p))<.1);
const wristAxis=bones.RightHandMiddle1.getWorldPosition(p).sub(hand.getWorldPosition(q)).normalize();
const fore=hand.getWorldPosition(q).sub(parent.getWorldPosition(new T.Vector3())).normalize();assert(wristAxis.dot(fore)>.80,'wrist maintains support along forearm');
controller.restore();assert(hand.quaternion.angleTo(handRest)<1e-8);
assert.equal(controller.center(new T.Vector3()),null);
console.log('Native-finger grip frame tracks a staff direction and restores the original wrist.');
