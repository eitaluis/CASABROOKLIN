import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createKhopeshPalmFit} from '../src/khopesh-palm-fit.mjs';
const T=await import(pathToFileURL(process.argv[2]).href);
// Exact joint sample from Ara Carter's approved native sword idle, measured
// in RightHand coordinates. Create deterministic socket at original WeaponR.
const data={
 Index:[[-.003426,.091531,.023043],[-.024010,.097117,.014879],[-.033556,.079147,.013951],[-.017177,.064058,.021926]],
 Middle:[[0,.090880,0],[-.026485,.098051,-.010811],[-.038280,.076678,-.010935],[-.022030,.061612,-.002356]],
 Ring:[[.000261,.085564,-.017132],[-.023297,.091946,-.026682],[-.033812,.072701,-.027021],[-.017713,.057789,-.018635]],
 Pinky:[[-.004091,.076965,-.033328],[-.022155,.080095,-.038169],[-.027621,.067573,-.037802],[-.014033,.057511,-.033077]]
};
const root=new T.Group();for(const [name,pts] of Object.entries(data))pts.forEach((p,i)=>{let b=new T.Bone();b.name='RightHand'+name+(i+1);b.position.fromArray(p);root.add(b);});
const socket=new T.Group();socket.position.set(-.0238894,.0733005,-.0046799);root.add(socket);const item=new T.Group();socket.add(item);
const baseline=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(.0114286,.250156,.968138).normalize());
const fit=createKhopeshPalmFit(T,{root,socket,baseline});assert(fit.apply(item));const a=fit.status(),p=new T.Vector3(...a.position),axis=new T.Vector3(...a.axis),old=new T.Vector3(1,0,0).applyQuaternion(baseline);
const dist=(center,point,direction)=>new T.Vector3(...center).sub(point).cross(direction).length();
const before=a.centers.map(c=>dist(c,new T.Vector3(),old)),after=a.centers.map(c=>dist(c,p,axis));
assert(after.reduce((a,b)=>a+b,0)<before.reduce((a,b)=>a+b,0)*.40);
assert(p.length()<.025&&p.length()>.004);assert(axis.dot(old)>.92);assert(Math.abs(p.dot(axis))<1e-8);
root.rotation.y=1.8;root.position.set(3,2,1);assert(fit.apply(item));assert.deepEqual(fit.status(),a);
const no=new T.Group();assert.equal(createKhopeshPalmFit(T,{root:no,socket:no,baseline}).apply(item),false);
console.log('PASS actual Ara joint capture: mean hilt line error mm',before.reduce((a,b)=>a+b,0)*250,'→',after.reduce((a,b)=>a+b,0)*250,'; cached fit; no rig modification.');
