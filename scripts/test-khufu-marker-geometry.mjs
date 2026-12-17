import assert from 'node:assert/strict';
import * as T from 'three';
import {buildGrandSalon} from '../src/grand-salon.js';
import {buildTrainingRoom} from '../src/training-room.js';
import {buildLibrary} from '../src/library.js';
import {buildLibraryApproach} from '../src/library-approach.js';
import {buildBedroomWing} from '../src/bedroom-wing.mjs';
import {installHallTrainingWalkway} from '../src/hall-training-walkway.mjs';
import {installRoofHouseWalkway} from '../src/roof-house-walkway.mjs';
import {khufuLeg} from '../src/khufu-marker.mjs';
const noop=()=>{},gradient={addColorStop:noop},ctx=new Proxy({}, {get(o,k){
 if(k in o)return o[k];if(/^create.+Gradient$/.test(k))return ()=>gradient;
 if(k==='measureText')return s=>({width:String(s).length*9});
 if(k==='getImageData'||k==='createImageData')return (x,y,w,h)=>({data:new Uint8ClampedArray((w||x||1)*(h||y||1)*4)});
 return noop;
}});
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>ctx}),createElementNS:()=>({addEventListener:noop,removeEventListener:noop})};
globalThis.sessionStorage={getItem:()=>null,setItem:noop,removeItem:noop};
globalThis.location={search:'?museum=off'};
const colliders=[],platforms=[],curves=[],stairs=[],interactables=[],groundSurfaces=[];
const roots={hall:new T.Group(),training:new T.Group(),library:new T.Group(),bedroom:new T.Group(),approach:new T.Group(),corridor:new T.Group()};
const mat=new T.MeshStandardMaterial();const opts={THREE:T,animated:[],colliders,interactables,groundSurfaces,walkablePlatforms:platforms};
const hall=buildGrandSalon({...opts,scene:roots.hall,camera:new T.PerspectiveCamera(),walkableRoof:true,bedroomWingPilot:true,lightHall:true});
platforms.push(...hall.walkablePlatforms);stairs.push(...hall.stairRamps);
hall.terraceGlazing.door.onInteract();hall.terraceGlazing.update(.80);
assert(hall.terraceGlazing.status().passable);
const training=buildTrainingRoom({...opts,scene:roots.training,walkableDoor:true,camera:new T.PerspectiveCamera(),zones:{hall:{bounds:[-15,21,-16,16]}}});
platforms.push(...training.walkablePlatforms);
buildLibraryApproach({...opts,scene:roots.approach,walkableCurves:curves});
const archive=curves[0].points;
const lib=buildLibrary({...opts,scene:roots.library,camera:new T.PerspectiveCamera(),mobileBackdropLod:true});
const library=lib.stairPaths[0].points;
curves.push(...lib.stairPaths);platforms.push(...lib.stairLandings);
buildBedroomWing({...opts,root:roots.bedroom,stone:mat,wood:mat,brass:mat,plaster:mat,plaque:noop});
installHallTrainingWalkway({...opts,root:roots.corridor,stone:mat,wood:mat,bronze:mat});
installRoofHouseWalkway({...opts,root:new T.Group(),steel:mat,rail:mat,stone:mat,stairRamps:stairs});
platforms.push({minX:-14.4,maxX:14.4,minZ:-10.4,maxZ:9.7,height:13.175});
const hit=(p,m=.16)=>colliders.find(c=>p.x+m>c.minX&&p.x-m<c.maxX&&p.z+m>c.minZ&&p.z-m<c.maxZ&&p.y+.51>c.minY&&p.y+.10<c.maxY);
const support=p=>{
 if(p.y<=-17.35&&p.x*p.x+(p.z+.5)*(p.z+.5)<11*11)return true;
 if(platforms.some(b=>p.x>=b.minX-.09&&p.x<=b.maxX+.09&&p.z>=b.minZ-.09&&p.z<=b.maxZ+.09&&Math.abs(p.y-b.height)<.13))return true;
 if(stairs.some(b=>{const t=(p.z-b.startZ)/(b.endZ-b.startZ);return t>=-.03&&t<=1.03&&Math.abs(p.x-b.centerX)<b.width*.5&&Math.abs(p.y-(b.bottomY+(b.topY-b.bottomY)*t))<.20;}))return true;
 return curves.some(c=>c.points.slice(1).some((b,i)=>{const a=c.points[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.min(Math.max(((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(dx*dx+dz*dz,1e-6),0),1);
 return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)<c.width/2-.08&&Math.abs(p.y-a.y-(b.y-a.y)*t)<.26;}));
};
for(const area of ['training','terrace','library','bedroom']){
 const route=khufuLeg(area,{archive,library});let total=0;
 route.slice(1).forEach((node,j)=>{const a=route[j].p,b=node.p,n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/.06);
 for(let i=0;i<=n;i++){const t=i/n,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
 assert(!hit(p)&&support(p),area+' '+j+' '+JSON.stringify(p));total++;}
 });
 console.log(area+': '+total+' real geometry samples, no collision or unsupported point');
}
hall.terraceGlazing.door.onInteract();hall.terraceGlazing.update(.8);
const closed={x:-8.325,y:13.175,z:10.54};
assert(hit(closed),'Closed terrace still blocks route');
