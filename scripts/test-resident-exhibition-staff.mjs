import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {createImportedResidents} from '../src/imported-house-residents.js';
import {createResidentExhibition,eligibleExhibitionResident} from '../src/resident-exhibition.mjs';
import {createResidentExhibitionCombat} from '../src/resident-exhibition-combat.mjs';
import {HAWI_STRIKES,HAWI_ACTION} from '../src/hawi-combo.mjs';
import {residentSpellSample} from '../src/resident-spell-timing.mjs';
import {WALT_RINGS} from '../src/walt-escort.mjs';
const floor=WALT_RINGS.carter.center.y,start=[WALT_RINGS.carter.center,WALT_RINGS.npc.center];
const names=['Hana','Rami'],people=names.map((name,i)=>({name,age:'adult',zone:'training',...start[i],yaw:0}));
const player={zone:'training',x:-20,y:floor,z:10};
const fixtureSamples=[],muzzles=[];
function model(file,skinned=true){
 const buf=readFileSync(new URL('../assets/models/'+file,import.meta.url));
 const data=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString());
 const bones=new Set(data.skins?.flatMap(s=>s.joints)??[]);
 const nodes=data.nodes.map((n,i)=>{const o=bones.has(i)?new T.Bone():new T.Group();o.name=n.name??'';if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});
 for(const [i,n]of data.nodes.entries())for(const k of n.children??[])nodes[i].add(nodes[k]);
 const scene=new T.Group();for(const i of data.scenes[data.scene??0].nodes)scene.add(nodes[i]);
 if(skinned){
  const geometry=new T.BoxGeometry(),count=geometry.attributes.position.count;
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(count*4),4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(new Float32Array(count*4),4));
  const mesh=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial());mesh.bind(new T.Skeleton([...bones].map(i=>nodes[i])));scene.add(mesh);
 }
 return scene;
}
let file,loadCount=0;
const imported=createImportedResidents(T,false,{
 movementData:async()=>JSON.parse(readFileSync(new URL('../assets/animations/resident-carter-gait.json',import.meta.url))),
 assetFetch:async url=>{file=url.pathname.split('/').pop();return {ok:true,arrayBuffer:()=>new ArrayBuffer(4)};},
 loaderFactory:async()=>({parseAsync:async()=>({scene:model('house-npcs/'+file)})}),
 staffLoad:async()=>{loadCount++;return model('rune-staff-vinish.glb',false);},
 // Fixture substitutes the animation engine (not the real staff grip or bone
 // tree); verifies exact source clip and marker requested by the host.
 exhibitionRig:{attach:group=>({sample(mode,age){
  fixtureSamples.push({name:group.name.split(' · ').at(-1),mode,age});
  if(mode==='ha-wi')assert.equal(residentSpellSample(mode,age).clip,HAWI_ACTION);
  return true;
 },restore(){}})}
});
const room={group:new T.Group()},turn=()=>new Promise(r=>setTimeout(r,0));
for(const p of people){imported.warmActor(p.name);await turn();}
function draw(n,bout){
 imported.begin();
 for(const p of n){
   const activity=p.activity??'spar';
   assert(imported.draw(room,{...p,activity,bout:p.bout??bout,exhibition:!!(p.bout??bout)},{
    ...p,time:0,distance:1,fireAge:null
   }));
 }
 imported.endFrame();
}
draw(people,{state:'exhibition'});await turn();draw(people,{state:'exhibition'});
assert.equal(loadCount,2);
for(const name of names){
 assert(imported.exhibitionStaffReady(name),name+': actual supplied rig and Rune Staff prepared');
 const actual=imported.loadedActor(name).getObjectByName('NPC · Rune Staff · real tip');
 assert(actual.parent.visible);assert(actual.parent.getObjectByName('VinishRuneStaffGLB'));
}
const host=createResidentExhibition({list:()=>people,plan:(p,i)=>[p,{...start[i],zone:'training'}],secondsBeforeInvite:500,cooldown:500,
 readyActor:()=>true,staffReady:imported.exhibitionStaffReady,
 sampleStaff:(name,mode,age,position,forward)=>{
   const actual=imported.sampleExhibitionStaff(name,mode,age,position,forward);
   if(actual){
    const tip=imported.loadedActor(name).getObjectByName('NPC · Rune Staff · real tip').getWorldPosition(new T.Vector3());
    assert(tip.distanceTo(actual)<1e-7);
    if(mode==='ha-wi'){assert(HAWI_STRIKES.includes(age));muzzles.push({name,age,tip:tip.toArray()});}
   }
   return actual;
 }});
assert(host.start(player,names));
const events=new Map(),published=new Map(names.map(n=>[n,[]]));
for(let i=0;i<3500;i++){
 host.update(.05,{player});
 const s=host.state();
 if(s.phase==='exhibition'){
  for(const e of s.duel.recent)events.set([e.at,e.actor,e.type,e.id??e.spell].join('/'),e);
  for(const n of host.occupants.values())published.get(n.name).push(n.bout.motion);
 }
 const actors=[...host.occupants.values()];
 if(actors.length)draw(actors);
 if(s.phase==='idle')break;
}
const all=[...events.values()],pulses=all.filter(e=>e.type==='projectile-release'&&e.spell==='ha-wi');
for(const [i,name] of names.entries()){
 const who=i?'npc':'carter',own=pulses.filter(e=>e.actor===who);
 assert(own.length>=4,name+' released '+own.length);
 assert(published.get(name).includes('ha-wi'),name+' visibly requested approved combo');
 for(const e of own){
  assert.equal(e.target,i?'carter':'npc');
  assert(muzzles.some(m=>m.name===name&&m.age===HAWI_STRIKES[e.swing-1]&&m.tip.every((v,i)=>Math.abs(v-[e.origin.x,e.origin.y,e.origin.z][i])<1e-7)));
  const impact=all.find(x=>x.id===e.id&&x.type!=='projectile-release');
  if(impact)assert.deepEqual(impact.point,e.point,'authoritative endpoint remains fixed');
 }
 assert(new Set(own.map(e=>e.id)).size===own.length);
 assert(own.some(e=>e.swing===4),name+' never completed the 4 authored contacts');
}
assert(all.some(e=>e.spell==='ha-wi'&&e.type==='circle-blocked'));
assert(all.some(e=>e.spell==='ha-wi'&&e.type==='push'));
assert(all.some(e=>e.spell==='ha-wi'&&['blocked','miss'].includes(e.type)));
draw(people.map(p=>({...p,activity:'observe'})),null);
for(const name of names){
 assert(!imported.exhibitionStaffReady(name));
 assert(!imported.loadedActor(name).getObjectByName('NPC · Rune Staff · real tip').parent.visible);
 assert.equal(imported.sampleExhibitionStaff(name,'ha-wi',HAWI_STRIKES[0],people[0],{x:0,z:1}),null);
}
// No staff readiness = no projected casts or damage, even if a sample callback exists.
const noStaff=createResidentExhibitionCombat(()=>true,{staffReady:()=>false,sampleStaff:()=>{throw Error('must never sample missing staff');}});
assert(noStaff.start(start));for(let i=0;i<900;i++){
 const s=noStaff.update(.05);assert(s.recent.every(e=>!(e.type==='cast'&&['a-max','ha-di','ha-wi'].includes(e.spell))));
}
console.log('Exhibition: actual imported Hana/Rami rig grip and same Rune Staff fixture; both actors release all four authored HA-WI contacts; frozen endpoints, collision/ward/dodge, no staff=no projectile, staff hidden after return.',JSON.stringify({pulses:pulses.length,types:Object.fromEntries([...new Set(all.filter(e=>e.spell==='ha-wi').map(e=>e.type))].map(t=>[t,all.filter(e=>e.spell==='ha-wi'&&e.type===t).length]))}));
