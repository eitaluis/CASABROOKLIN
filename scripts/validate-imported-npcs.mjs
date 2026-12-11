// node scripts/validate-imported-npcs.mjs /path/three.module.mjs [assets/models/house-npcs]
// Scene/geometry assertions use real baked files; the fake loader avoids image decode in Node.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createImportedResidents } from '../src/imported-house-residents.js';
import { scrollPoint } from '../src/resident-expression.mjs';

assert(process.argv[2],'Provide the same Three.js ES module version as index.html');
const THREE=await import(pathToFileURL(resolve(process.argv[2])).href);
const base=resolve(process.argv[3]||'assets/models/house-npcs');
const baked=new Map();
for(const filename of ['mina.glb','child-02.glb','nour.glb','samir.glb']){
  const b=readFileSync(resolve(base,filename));
  assert.equal(b.readUInt32LE(0),0x46546c67);
  assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);
  assert.equal(b.readUInt32LE(16),0x4e4f534a);
  const model=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  assert(!model.extensionsRequired?.includes('KHR_draco_mesh_compression'));
  assert(b.length<1_000_000,'Pilot asset exceeds 1 MB');
  const child=filename==='mina.glb'||filename==='child-02.glb';
  assert(model.materials.length<=(child?2:7));
  assert(model.images.every(image=>image.bufferView!==undefined && ['image/jpeg','image/png'].includes(image.mimeType)));
  const tris=model.meshes.flatMap(m=>m.primitives).reduce((total,p)=>total+model.accessors[p.indices].count/3,0);
  assert(tris>=6000&&tris<=8000,'Unexpected topology budget');
  assert(model.nodes.some(n=>n.mesh!==undefined&&n.skin!==undefined));
  assert(model.skins[0].joints.length>=24);
  baked.set(filename,{b,model});
  console.log(filename,tris+' tris',b.length+' bytes',model.materials.length+' materials');
}

function skeletalScene(model){
  const joints=new Set(model.skins[0].joints);
  const nodes=model.nodes.map((n,i)=>{
    const o=joints.has(i)?new THREE.Bone():new THREE.Group();
    o.name=n.name||'root';
    if(n.translation)o.position.fromArray(n.translation);
    if(n.rotation)o.quaternion.fromArray(n.rotation);
    if(n.scale)o.scale.fromArray(n.scale);
    return o;
  });
  for(const [i,n] of model.nodes.entries())for(const child of n.children||[])nodes[i].add(nodes[child]);
  const scene=new THREE.Group();
  scene.add(...model.scenes[0].nodes.map(i=>nodes[i]));
  const g=new THREE.BoxGeometry();
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Uint16Array(g.attributes.position.count*4),4));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*4),4));
  const primitive=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial());
  primitive.bind(new THREE.Skeleton([...joints].map(i=>nodes[i])));
  scene.add(primitive);
  return scene;
}
const turn=()=>new Promise(resolve=>setTimeout(resolve,0));
for(const touch of [false,true]){
  const calls=[];
  let next;
  const system=createImportedResidents(THREE,touch,{
    loaderFactory:async()=>({parseAsync:async()=>{
      const model=baked.get(next).model;
      return {scene:skeletalScene(model)};
    }}),
    assetFetch:async url=>{
      next=url.pathname.split('/').pop();calls.push(next);
      return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};
    }
  });
  const room={group:new THREE.Group()};
  const pose={x:2,y:1,z:0,yaw:0,time:0,distance:0,paperY:.79,paperZ:.31};
  system.begin();
  assert.equal(system.draw(room,{name:'Mina',zone:'training',activity:'read'},pose),false);
  system.endFrame();
  assert.equal(calls.length,0,'Training must never fetch the pilot');
  const mina={name:'Mina',zone:'library',activity:'read'};
  system.begin();assert.equal(system.draw(room,mina,pose),false);system.endFrame();
  await turn();
  assert.deepEqual(system.status().loaded,['Mina']);
  system.begin();assert.equal(system.draw(room,mina,pose),true);system.endFrame();
  assert.deepEqual(system.status().active,['Mina']);
  assert.equal(room.group.getObjectByName('NPC GLB · Mina').visible,true);
  const rightArm=room.group.getObjectByName('Bip02 R Forearm');
  const q=rightArm.quaternion.clone();
  system.begin();assert.equal(system.draw(room,mina,{...pose,time:2}),true);system.endFrame();
  assert(q.angleTo(rightArm.quaternion)>.01,'Reading pose must animate');
  for(const [u,v] of [[-.087,.041],[.087,.041],[0,-.031]]){
    const l=scrollPoint(.65,.81,.130,-.012),r=scrollPoint(.65,.81,u,v);
    system.begin();
    assert(system.draw(room,mina,{...pose,study:{gaze:0,look:0},studyHands:{l,r}}));
    system.endFrame();
    const contact=system.status().contact.Mina;
    assert(contact.l<.045&&contact.r<.045,'Mina: both actual GLB bones approach shared parchment plane '+JSON.stringify(contact));
    const root=room.group.getObjectByName('NPC GLB · Mina');
    const tip=root.getObjectByName('Bip02 R Finger12').getWorldPosition(new THREE.Vector3());
    assert(tip.distanceTo(root.localToWorld(new THREE.Vector3(...r)))<.045);
  }

  const sami={name:'Sami',zone:'hall',activity:'walk'};
  system.begin();assert.equal(system.draw(room,sami,pose),false);system.endFrame();
  assert.equal(room.group.getObjectByName('NPC GLB · Mina').visible,false);
  await turn();
  system.begin();assert.equal(system.draw(room,sami,pose),true);system.endFrame();
  assert.deepEqual(system.status().active,['Sami']);
  assert.deepEqual(calls,['mina.glb','child-02.glb']);
  system.begin();system.endFrame();
  assert.equal(room.group.getObjectByName('NPC GLB · Sami').visible,false);

  for(const [name,zone,activity,filename] of [['Samir','hall','sit','samir.glb'],['Nour','library','read','nour.glb']]){
    const npc={name,zone,activity};
    system.begin();assert.equal(system.draw(room,npc,pose),false);system.endFrame();
    await turn();
    system.begin();assert.equal(system.draw(room,npc,{...pose,time:1.1}),true);system.endFrame();
    assert.deepEqual(system.status().active,[name]);
    const actor=room.group.getObjectByName('NPC GLB · '+name);
    assert(actor);
    actor.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
    if(name==='Samir'){
      const a=actor.getObjectByName('LeftLeg').getWorldPosition(new THREE.Vector3());
      const b=actor.getObjectByName('LeftFoot').getWorldPosition(new THREE.Vector3());
      assert(a.y>b.y,'The seated knees should be above the ankles');
    }
    assert.equal(calls.at(-1),filename);
  }
  console.log(touch?'touch':'desktop','no training fetch, lazy load, arm motion, room hide; passed');
}
{
 const fall=createImportedResidents(THREE,true,{
  loaderFactory:async()=>({}),assetFetch:async()=>({ok:false,status:404})
 });
 const room={group:new THREE.Group()};
 const pose={x:0,y:0,z:0,yaw:0,time:0,distance:0};
 const mina={name:'Mina',zone:'library',activity:'read'};
 fall.begin();assert.equal(fall.draw(room,mina,pose),false);fall.endFrame();
 await turn();
 assert.deepEqual(fall.status().fallback,['Mina']);
 assert.equal(room.group.children.length,0);
 console.log('file failure leaves the existing procedural resident untouched; passed');
}

const oldPerformance=globalThis.performance;
let stamp=0;
Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>stamp}});
try{
  const room={group:new THREE.Group()}, npc={name:'Nour',zone:'library',activity:'read'};
  const pose={x:2,y:1,z:0,yaw:0,time:0,distance:0,paperY:.79,paperZ:.31};
  let requests=0;
  const options={
    loaderFactory:async()=>({parseAsync:async()=>({scene:skeletalScene(baked.get('nour.glb').model)})}),
    assetFetch:async()=>{ if(++requests===1)throw new DOMException('aborted','AbortError'); return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)}; }
  };
  const sys=createImportedResidents(THREE,true,options);
  assert(!sys.draw(room,npc,pose));await turn();assert.equal(requests,1);
  for(stamp=0;stamp<3001;stamp+=1000)assert(!sys.draw(room,npc,{...pose,distance:16}));
  assert.equal(requests,1);
  stamp=2200;assert(!sys.draw(room,npc,pose));assert.equal(requests,1);
  stamp=8000;assert(!sys.draw(room,{...npc,zone:'training'},pose));assert.equal(requests,1);
  assert(!sys.draw(room,npc,pose));await turn();assert.equal(requests,2);
  assert(sys.draw(room,npc,pose));assert.deepEqual(sys.status().active,['Nour']);
  requests=0;stamp=0;
  const exhausted=createImportedResidents(THREE,true,{...options,assetFetch:async()=>{requests++;return {ok:false,status:503}}});
  for(const now of [0,3001,13002,90000,100000]){stamp=now;assert(!exhausted.draw(room,npc,pose));await turn();}
  assert.equal(requests,3);assert.deepEqual(exhausted.status().fallback,['Nour']);
  requests=0;stamp=0;
  const permanentlyMissing=createImportedResidents(THREE,true,{...options,assetFetch:async()=>{requests++;return {ok:false,status:404}}});
  for(const now of [0,3001,13002,90000]){stamp=now;assert(!permanentlyMissing.draw(room,npc,pose));await turn();}
  assert.equal(requests,1);assert.deepEqual(permanentlyMissing.status().fallback,['Nour']);
  console.log('PASS recovery after abort; old visual retained during cooldown; retry blocked in distant and training rooms; 503 limited to 3 requests; 404 not retried');
}finally{Object.defineProperty(globalThis,'performance',{configurable:true,value:oldPerformance});}
