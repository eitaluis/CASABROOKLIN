import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import * as T from 'three';
import {createStairGait,stairBelow,stairTravelSpeed} from '../src/stair-gait.mjs';
import {sampleCmuStairBody} from '../src/cmu-stair-body.mjs';
import {sampleCmuDescent} from '../src/cmu-stair-descent.mjs';
import {firstHallStairAnchors,HALL_HQ} from '../src/hall-hq-plan.mjs';
const files=readdirSync(new URL('../assets/models/house-npcs',import.meta.url)).filter(f=>f.endsWith('.glb')&&!f.includes('skeleton'));
const a=firstHallStairAnchors(-1);
const flight={stair:true,centerX:a.start[0],width:HALL_HQ.first.width,startZ:a.start[2],endZ:a.top[2],bottomY:a.start[1],topY:a.top[1],treads:HALL_HQ.first.count};
function model(file){
 const data=readFileSync(new URL('../assets/models/house-npcs/'+file,import.meta.url));
 const j=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
 const sk=new Set(j.skins?.flatMap(s=>s.joints)??[]);
 const nodes=j.nodes.map((n,i)=>{const o=sk.has(i)?new T.Bone():new T.Group();o.name=n.name??'';if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});
 for(const [i,n]of j.nodes.entries())for(const k of n.children??[])nodes[i].add(nodes[k]);
 const scene=new T.Group();for(const i of j.scenes[j.scene??0].nodes)scene.add(nodes[i]);return scene;
}
const name=o=>o.name.toLowerCase().replace(/[^a-z]/g,'').replace(/^(mixamorig|bip|armature)+/,'');
for(const file of files)for(const direction of ['up','down']){
 const scene=model(file);scene.rotation.y=direction==='up'?Math.PI:0;scene.updateWorldMatrix(true,true);
 const bones={};scene.traverse(b=>{if(b.isBone)bones[name(b)]=b;});
 const names=[['leftfoot','lfoot'],['rightfoot','rfoot']];
 const ankles=names.map(n=>n.map(k=>bones[k]).find(Boolean));assert(ankles.every(Boolean),file);
 const gait=createStairGait(T,scene,1),rest=bones.leftleg??bones.lcalf,restQ=rest.quaternion.clone();
 const feetOffset=ankles.map(foot=>T.MathUtils.clamp(foot.getWorldPosition(new T.Vector3()).y,.05,.135));
 let total=0,planted=0,maxError=0,poseChanges=0,phase=null,flatError=0;
 for(let k=0;k<250;k++){
  gait.restore();const speed=.68, z=direction==='up'?a.start[2]-.20-k*speed/60:a.top[2]+.20+k*speed/60,t=(z-flight.startZ)/(flight.endZ-flight.startZ);
  const y=flight.bottomY+(flight.topY-flight.bottomY)*t;
  scene.position.set(a.start[0],y,z);scene.updateWorldMatrix(true,true);
  const support=stairBelow(scene.position,{x:0,z:direction==='up'?-1:1},[flight],[]);
  assert(support,file);
  gait.apply(1/60,{support,speed});const s=gait.snapshot();assert.equal(s.source,direction==='up'?'CMU #83-34':'CMU #113-19');assert.equal(s.legs,2);assert.equal(s.pose,direction==='up'?'recorded full-body ascent':'recorded full-body descent');
  if(phase!==s.phase)poseChanges++;phase=s.phase;
  assert(Number.isFinite(rest.quaternion.length()));assert(Math.abs(rest.quaternion.length()-1)<1e-5);
  if(s.weight>.9){
   const b=new Float32Array(19);if(direction==='up')sampleCmuStairBody(s.phase,b);else sampleCmuDescent(s.phase,b,new Float32Array(6));
   for(const [i,foot] of ankles.entries()){
    const p=foot.getWorldPosition(new T.Vector3()),asserted=support.floorAt(p.x,p.z);
    assert(Number.isFinite(p.y));assert(Math.abs(p.y-y)<.55,file+' foot implausibly distant');
    if(b[15+i*2]>.62){planted++;const error=Math.abs(p.y-asserted-feetOffset[i]);maxError=Math.max(maxError,error);if(error<.07)total++;}
   }
  }
 }
 // At the same world position both shoes settle to their real tread, and
 // stopping does not advance the native sequence or resume a flat gait.
 let support=stairBelow(scene.position,{x:0,z:direction==='up'?-1:1},[flight],[]),frozen=gait.snapshot().phase;
 for(let i=0;i<30;i++){gait.restore();gait.apply(1/60,{support,speed:0});}
 assert.equal(gait.snapshot().phase,frozen);assert.equal(gait.snapshot().contacts,2);assert.equal(gait.snapshot().moving,false);
 for(const [i,foot] of ankles.entries()){
   const p=foot.getWorldPosition(new T.Vector3());
   assert(Math.abs(p.y-support.floorAt(p.x,p.z)-feetOffset[i])<.09,file+' parked foot outside tread');
 }
 gait.reset();flatError=rest.quaternion.angleTo(restQ);
 assert(rest.quaternion.toArray().every((v,i)=>Math.abs(v-restQ.toArray()[i])<1e-7),file+' leaked stair rotation '+flatError);assert(poseChanges>230,file+' freezes');assert(planted>70,file+' no native foot support');
 console.log(file,direction,'native frames',poseChanges,'planted',planted,'near-step',total,'maxError',maxError.toFixed(3));
 assert(total/planted>.78,file+' insufficient planted-foot accuracy');
}
assert(files.length===20||files.length===21,files.length);
console.log(files.length,'human rigs: native ascent, descent, stopped contacts + reset PASS.');
