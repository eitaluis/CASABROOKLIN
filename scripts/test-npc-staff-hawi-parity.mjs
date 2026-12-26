import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {createNpcDuelStaff} from '../src/npc-duel-staff.mjs';
import {STAFF_TIP_FROM_GRIP} from '../src/carter-held-aim.mjs';
import {createCircleDuel} from '../src/walt-circle-duel.mjs';
import {HAWI_SPELL} from '../src/hawi-combo.mjs';
import {MAGE_KIT} from '../src/shared-mage-kit.mjs';
import {requiresDuelStaff} from '../src/duel-staff-rules.mjs';
// Read actual existing rig node transforms and skin joint lists, without loading
// textures in node. The scene in the browser uses the same GLB, not this fixture.
function model(name){
 const buf=readFileSync(new URL(`../assets/models/house-npcs/${name}.glb`,import.meta.url));
 const gltf=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString());
 const bones=new Set(gltf.skins.flatMap(s=>s.joints));
 const nodes=gltf.nodes.map((n,i)=>{const o=bones.has(i)?new T.Bone():new T.Group();o.name=n.name??'';if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;});
 for(const [i,n]of gltf.nodes.entries())for(const k of n.children??[])nodes[i].add(nodes[k]);
 const scene=new T.Group();for(const i of gltf.scenes[gltf.scene??0].nodes)scene.add(nodes[i]);return scene;
}
for(const name of ['walt','nadia','amir','leila','ibrahim','omar','hana','salim','rami','tariq','zara','farid','nabil','jaz-bandana','yasmin','layla','maya','mina','child-02','nour','samir']){
 const rig=model(name);const staff=createNpcDuelStaff(T,rig,{load:async()=>new T.Group()});
 assert(!staff.ready());assert.equal(staff.getMuzzle(new T.Vector3()),null);
 staff.equip(true);await new Promise(r=>setTimeout(r,0));assert(staff.ready(),name+': real rig supplies the grip');
 assert(staff.pose('ha-wi',.45));let tip=staff.getMuzzle(new T.Vector3()),prop=rig.getObjectByName('NPC · Rune Staff · approved Vinish');
 assert(tip?.isVector3);assert(Math.abs(tip.distanceTo(prop.getWorldPosition(new T.Vector3()))-STAFF_TIP_FROM_GRIP*prop.getWorldScale(new T.Vector3()).y)<1e-5);
 let prior=tip.clone();rig.position.x+=.2;assert(staff.pose('ha-wi',1.13));assert(staff.getMuzzle(new T.Vector3()).distanceTo(prior)>.19);
 staff.resetPose();assert(staff.pose('a-max',.60));assert(staff.getMuzzle(new T.Vector3()).toArray().every(Number.isFinite));
 staff.equip(false);assert(!staff.ready());assert.equal(staff.getMuzzle(new T.Vector3()),null);staff.dispose();
}
const ctx={zone:'training',alive:true};
const pose={carter:{position:{x:0,y:0,z:4},forward:{x:0,y:0,z:-1}},npc:{position:{x:0,y:0,z:-4},forward:{x:0,y:0,z:1}}};
const rings=Object.fromEntries(Object.entries(pose).map(([n,p])=>[n,{center:p.position,radius:1.4}]));
let equipped=true,ground=true;
function setup(shield=true){
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,insideArena:()=>true,lineOfSight:()=>true,sweepPush:(_,a,b)=>b,spells:{...MAGE_KIT,[HAWI_SPELL.id]:HAWI_SPELL},circleShields:true,npcAI:false,formalHealth:()=>true,sharedMage:true,actorCanCast:(id,spell)=>id!=='npc'||(ground&&(!requiresDuelStaff(spell)||equipped))});
 assert(d.invite('opponent',rings,ctx));assert(d.reply('opponent',true,ctx));assert(d.ready(ctx,pose));if(!shield)for(let i=0;i<351;i++)d.update(.1,ctx,pose);d.drainEvents();return d;
}
const origin={x:0,y:1.2,z:-3.65};
function ticks(d,s,p=pose){const ev=[];for(let i=0;i<Math.ceil(s*60);i++){d.update(1/60,ctx,p);ev.push(...d.drainEvents());}return ev;}
let d=setup(false);
equipped=false;assert(!d.canCast('npc','a-max'));assert(!d.canCast('npc','ha-di'));assert(!d.beginHawi('npc'));assert(d.canCast('npc','protection'));assert(d.canCast('npc','l-mun'));equipped=true;
ground=false;assert(!d.beginHawi('npc'));ground=true;
d=setup();assert(d.beginHawi('npc'));assert.equal(d.snapshot().actors.npc.casting,'ha-wi');assert(!d.beginHawi('npc'));
let ev=[];for(let i=1;i<=4;i++){assert(d.fireHawi(origin,i,'npc'));assert(!d.fireHawi(origin,i,'npc'));ev.push(...d.drainEvents(),...ticks(d,.6));}
assert.equal(ev.filter(e=>e.type==='circle-blocked').length,4);assert(ev.filter(e=>e.type==='projectile-release').every(e=>e.actor==='npc'&&e.target==='carter'));assert.equal(d.snapshot().actors.carter.health,100);assert.equal(d.snapshot().actors.carter.circle.hits,0);
d=setup(false);assert(d.beginHawi('npc'));assert(d.fireHawi(origin,1,'npc'));d.cancelHawi('npc');assert(!d.fireHawi(origin,2,'npc'));ev=ticks(d,1);assert(ev.some(e=>e.type==='push'&&e.actor==='npc'&&e.target==='carter'));assert.equal(d.snapshot().actors.carter.health,94);
d=setup(false);assert(d.cast('carter','protection'));assert(d.beginHawi('npc'));assert(d.fireHawi(origin,1,'npc'));ev=ticks(d,.7);assert(ev.some(e=>e.type==='blocked'&&e.actor==='npc'));assert.equal(d.snapshot().actors.carter.health,100);
d=setup(false);assert(d.beginHawi('npc'));assert(d.fireHawi(origin,1,'npc'));let air=structuredClone(pose);air.carter.position.y=1.8;ev=ticks(d,.7,air);assert(ev.some(e=>e.type==='miss'&&e.actor==='npc'&&e.reason==='evaded'));assert.equal(d.snapshot().actors.carter.health,100);
d=setup(false);assert(d.beginHawi('npc'));assert(d.fireHawi(origin,1,'npc'));assert(d.fireHawi({x:0,y:1.2,z:3.65},1));ev=ticks(d,.7);assert(ev.some(e=>e.type==='push'&&e.actor==='npc'));assert(ev.some(e=>e.type==='push'&&e.actor==='carter'));assert.equal(d.snapshot().actors.carter.health,94);assert.equal(d.snapshot().actors.npc.health,94);
console.log('NPC staff parity: all 21 actual humanoid rig grips, genuine tip, no staff/no projectile, four unique NPC contacts, both directions, shield, ward, air evade, interruption PASS.');
