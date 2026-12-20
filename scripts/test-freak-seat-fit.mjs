import assert from 'node:assert/strict';
import * as T from 'three';
import {FREAK_SEAT_FIT as fit} from '../src/freak-seat-fit.mjs';
// Sampled bounds of the shipped Carter geometry across Ara sit_idle.
const soles=[-.004,-.003],butt=[.381,.387],hipZ=[.4556,.465];
const boat=new T.Group(),rider=new T.Group(),Y=new T.Vector3(0,1,0);
for(const [yaw,pitch,bank] of [[0,0,0],[.67,.23,-.19],[-2.6,-.17,.24]]){
 boat.position.set(90,22,12);boat.rotation.set(-pitch,yaw+Math.PI,bank,'YXZ');
 rider.position.copy(boat.localToWorld(new T.Vector3(0,fit.riderY,fit.riderZ)));
 rider.rotation.set(pitch,yaw,-bank,'YXZ');
 const local=p=>boat.worldToLocal(rider.localToWorld(new T.Vector3(...p)));
 for(const y of soles)assert(Math.abs(local([0,y,.21]).y-fit.floorY)<.002);
 for(const y of butt)assert(Math.abs(local([0,y,.47]).y-fit.benchTop)<.010);
 for(const z of hipZ)assert(Math.abs(local([0,.47,z]).z-fit.aftZ)<.012);
 const tq=boat.getWorldQuaternion(new T.Quaternion()),rq=rider.getWorldQuaternion(new T.Quaternion());
 assert(Y.clone().applyQuaternion(tq).distanceTo(Y.clone().applyQuaternion(rq))<1e-8);
}
console.log('Carter soles, hips and butt align with papyrus floor and bench at full pitch and roll.');
