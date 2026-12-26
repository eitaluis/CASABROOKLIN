import assert from 'node:assert/strict';
import {createResidentCourtRoute} from '../src/resident-court-route.mjs';
import {createResidentExhibition,eligibleExhibitionResident} from '../src/resident-exhibition.mjs';
const npc=(name,zone,age,x,y,z)=>({name,zone,age,x,y,z,yaw:0});
const people=[npc('Hana','library','adult',7,-17.4,1),npc('Leila','hall','adult',-6,13.175,5),
 npc('Rami','training','teen',-22,16.875,3),npc('Mina','library','child',1,-17.4,1),npc('Training dummy','training','shabti',-21,16.875,1)];
const route=createResidentCourtRoute({readCurves:()=>[
 {followCenterline:true,points:[{x:8.45,y:13.175,z:-11.8},{x:8.45,y:13.175,z:-16.1},{x:20.45,y:6.45,z:-16.1},{x:20.45,y:-7,z:-.5},{x:10.35,y:-7,z:-.5}]},
 {points:Array.from({length:101},(_,i)=>({x:10.35*Math.cos(.02*Math.PI*i),y:-7-i*.104,z:-.5+10.35*Math.sin(.02*Math.PI*i)}))}
]});
assert.equal(people.filter(eligibleExhibitionResident).length,3);
const physically=route.plan(people[0]), reversed=route.plan(people[1],1);
assert(physically.some(p=>p.zone==='archive'&&p.y===6.45));
assert(physically.some(p=>p.zone==='hall'&&p.y===13.175));
assert(reversed.some(p=>p.zone==='hall'&&p.y===16.875));
assert.equal(createResidentCourtRoute({clear:(a,b)=>a.zone!=='bedroom'&&b.zone!=='bedroom'}).plan(npc('Adult','bedroom','adult',20,20.625,0)),null);
let held=new Set(), events=[];
const e=createResidentExhibition({staffReady:()=>true,list:()=>people,plan:route.plan,hold:n=>held.add(n),release:n=>held.delete(n),
 onInvite:n=>events.push(['invite',n]),onRound:n=>events.push(['round',n]),onFinish:n=>events.push(['finish',n]),
 secondsBeforeInvite:0,cooldown:4});
const player={x:5,y:13.175,z:10,zone:'hall'};
const step=(n,o={})=>{for(let i=0;i<n;i++)e.update(.05,{player,...o});};
step(22,{blocked:true});assert.equal(e.state().phase,'idle');
assert.equal(e.start(player,['Mina','Leila']),false);
assert(e.start(player,['Hana','Leila']));
assert.deepEqual([...held].sort(),['Hana','Leila']);
let run=false,archive=false,prior=e.state().positions;
for(let i=0;i<4600&&e.state().phase!=='exhibition';i++){
 step(1);
 const s=e.state();
 for(const p of s.positions){
  const o=prior.find(x=>x.name===p.name);
  assert(Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z)<.153);
  if(p.zone==='archive')archive=true;
 }
 if([...e.occupants.values()].some(n=>n.activity==='run'))run=true;
 prior=s.positions;
}
assert.equal(e.state().phase,'exhibition');
assert(run&&archive);
assert(e.state().duel.seconds>179.8&&e.state().duel.seconds<=180);
assert(e.state().duel.actors.carter.circle.hits===4&&e.state().duel.actors.npc.circle.hits===4);
const eventsInCombat=new Map();
for(let i=0;i<840;i++){
 step(1);
 for(const j of e.state().duel.recent)eventsInCombat.set(j.at+'/'+j.type,j);
}
const duelEvents=[...eventsInCombat.values()];
assert.equal(duelEvents.filter(j=>j.type==='circle-blocked').length,8);
assert(duelEvents.some(j=>j.type==='circle-broken')&&duelEvents.some(j=>j.type==='hadi-mark'));
assert(duelEvents.some(j=>j.type==='blocked'&&j.spell==='ha-di'));
assert(duelEvents.some(j=>j.type==='push'&&j.knockdown));
assert(duelEvents.some(j=>j.type==='cast'&&j.spell==='protection'));
assert([...e.occupants.values()].some(n=>n.bout.motion));
step(1,{blocked:true});assert.equal(e.state().phase,'returning');assert(e.occupants.size===2);
for(let i=0;i<5200&&e.state().phase!=='idle';i++)step(1,{blocked:true});
assert.equal(held.size,0,JSON.stringify(e.state()));assert.equal(e.occupants.size,0);
assert.deepEqual(events.map(v=>v[0]),['invite','round','finish']);
console.log('Nonlethal exhibition, no child slots, continuous archive-to-training, sprint speed, arena priority, physical safe return.');
