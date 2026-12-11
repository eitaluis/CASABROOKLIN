import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import {createHiNehmDemo,repairLineClear} from '../src/hi-nehm-demo.js';
const THREE=await import(process.argv[2] ? pathToFileURL(resolve(process.argv[2])).href : 'three');
import test from 'node:test';import assert from 'node:assert/strict';
function fixture(){
 const model=new THREE.Group(), rawMaterial=new THREE.MeshStandardMaterial();
 const existingParticleTexture=new THREE.Texture(), sourceGold=new THREE.MeshBasicMaterial({map:existingParticleTexture,transparent:true});
 for(const [name,y,x] of [['corpo mumiforme contínuo',.8,0],['rosto do shabti',1.85,0],['shabti-sword-arm',1.4,.26],['shabti-shield-arm',1.4,-.26]]){
  const o=new THREE.Mesh(new THREE.BoxGeometry(.15,.32,.28),rawMaterial);o.position.set(x,y,.02);o.name=name;model.add(o);
 }
 const interactables=[], scene=new THREE.Scene(), messages=[], origin=new THREE.Vector3(-22.1,16.875,1.9);
 let energy=50, room='training', canSpend=true, blocked=false;
 const activity={classActive:false,targetPracticeActive:false,challengeActive:false,duelPhase:'idle'};
 const readCaster=()=>({position:origin.clone().add(new THREE.Vector3(0,0,2)),zone:room,energy});
 const demo=createHiNehmDemo({THREE,sourceTemplate:model,room:scene,position:origin,interactables,
  readCaster,readActivity:()=>activity,lineOfSight:()=>!blocked,onMessage:m=>messages.push(m),
  spendEnergy:cost=>{if(!canSpend||energy<cost)return false;energy-=cost;return true;},
  cloneGoldSpark:()=>sourceGold.clone()});
 const tick=(duration)=>{for(let k=0;k<Math.round(duration*60);k++)demo.update(1/60);};
 return {demo,model,scene,interactables,messages,tick,sourceGold,activity,
  energy:()=>energy,block(){blocked=true;},hide(){room='hall';},refuse(){canSpend=false;}};
}
test('borrowed mesh geometry and material stay identical; fragments reassemble to exact template matrices',()=>{
 const f=fixture(),d=f.demo, parts=d.root.children.slice(0,4);
 assert(d.item.isAvailable());assert.equal(d.getStatus().condition,'broken');
 const old=parts.map(p=>p.position.clone());
 const oldMesh=parts.map(p=>p.children[0]);
 oldMesh.forEach((o,i)=>{assert.equal(o.geometry,f.model.children[i].geometry);assert.equal(o.material,f.model.children[i].material);});
 assert.equal(new THREE.Box3().setFromObject(d.root).min.y>=16.875,true);
 assert.match(d.item.onInteract(),/HI-NEHM/);
 f.tick(.62);
 assert.equal(d.getStatus().condition,'broken');assert.equal(f.energy(),50);assert(!d.item.isAvailable());
 assert(parts.some((p,i)=>!p.position.equals(old[i])));
 const spark=d.root.children.at(-1);assert.equal(spark.material.map,f.sourceGold.map);
 assert(spark.visible);
 f.tick(.80);
 assert.equal(d.getStatus().condition,'mended');assert.equal(f.energy(),34);
 assert.equal(d.getStatus().version,1);assert(!spark.visible);
 assert.equal(d.item.isAvailable(),false);assert.match(d.item.onInteract(),/inteira/);
 for(const [i,p] of parts.entries()){
  assert.equal(p.children[0],oldMesh[i]);
  const expected=d.root.localToWorld(f.model.children[i].position.clone());
  assert(p.children[0].getWorldPosition(new THREE.Vector3()).distanceTo(expected)<1e-9);
 }
 assert.equal(f.energy(),34);
 d.dispose();assert.equal(f.interactables.length,0);assert.equal(f.scene.children.length,0);
});
test('live duel/class or leaving room cancels mid-repair, no charge, and same fragments reset',()=>{
 for(const interrupt of [f=>f.activity.classActive=true,f=>f.activity.targetPracticeActive=true,
                         f=>f.activity.duelPhase='active',f=>f.hide(),f=>f.block()]){
  const f=fixture(),d=f.demo, initial=d.root.children.map(g=>g.position.clone());
  d.item.onInteract();f.tick(.55);interrupt(f);f.tick(1);
  assert.equal(f.energy(),50);assert.equal(d.getStatus().condition,'broken');
  assert(!d.getStatus().repairing);assert.equal(d.getStatus().version,0);
  initial.forEach((v,i)=>assert(v.equals(d.root.children[i].position)));
 }
});
test('commit failure leaves coherent original broken state; solid geometry applies LOS',()=>{
 const f=fixture();f.demo.item.onInteract();f.tick(1);f.refuse();f.tick(.5);
 assert.equal(f.energy(),50);assert.equal(f.demo.getStatus().condition,'broken');
 const p=(x,y,z)=>({x,y,z}), wall={minX:1,maxX:2,minY:-1,maxY:3,minZ:-1,maxZ:1};
 assert.equal(repairLineClear(p(0,0,0),p(3,0,0),[wall]),false);
 assert.equal(repairLineClear(p(0,0,3),p(3,0,3),[wall]),true);
});
