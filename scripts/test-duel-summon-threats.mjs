import assert from 'node:assert/strict';
import {createCircleDuel} from '../src/walt-circle-duel.mjs';
import {MAGE_KIT} from '../src/shared-mage-kit.mjs';
import {HAWI_SPELL} from '../src/hawi-combo.mjs';
import {haDiTargetInMark} from '../src/hadi-impact.mjs';
import {chooseSummonThreat,summonAim,snapshotSummon,summonImpactHits} from '../src/duel-summon-targets.mjs';
const p=(x,y,z)=>({x,y,z}),frame={carter:{position:p(0,0,5),forward:p(0,0,-1)},npc:{position:p(0,0,-4),forward:p(0,0,1)}};
const rings=Object.fromEntries(Object.entries(frame).map(([id,x])=>[id,{center:x.position,radius:1.4}])),ctx={zone:'training',alive:true};
function make({kind='leopard',npcAI=false,hide=false}={}){
 let rows=[],hits=[],releases=[],misses=[],focus=null;
 let target={id:kind+'-1',kind,position:p(0,kind==='kite'?.82:0,0),chest:p(0,kind==='kite'?1.24:kind==='wax'?.13:.45,0),health:3,maxHealth:3,radius:kind==='wax'?.12:.45,engaged:true};
 rows.push(target);
 const live=id=>rows.find(t=>t.id===id&&t.health>0);
 const see=()=>true;
 const getFocus=()=>focus&&live(focus.id);
 const alt=(id,s,sample)=>id==='npc'&&summonAim(sample.npc,getFocus(),s,{visible:see})?snapshotSummon(getFocus()):null;
 const d=createCircleDuel({arenaAvailable:()=>true,npcEligible:()=>true,ringLayoutClear:()=>true,insideArena:()=>true,lineOfSight:see,sweepPush:(_i,_a,b)=>b,
  spells:{...MAGE_KIT,[HAWI_SPELL.id]:HAWI_SPELL},sharedMage:true,formalHealth:()=>true,npcAI,tactical:true,circleShields:true,
  hidden:id=>hide&&id==='carter',npcFocus:getFocus,alternateTarget:alt,
  refreshAlternate:(id,s,a,b)=>id==='npc'&&summonAim(b.npc,live(a.id),s,{visible:see,ignoreFacing:true})?snapshotSummon(live(a.id)):null,
  projectileRelease:s=>s.id==='a-max'?.46:null,projectileTravel:()=>.58,startNpcHawi:()=>true,
  alternateImpact:(id,s,b,a)=>{
   if(id!=='npc'||!a?.alternate?.exclusive)return false;
   const t=live(a.alternate.id),source=a.source??b.npc.position,point=a.projectileAim??a.alternate.chest;
   if(t&&(!s.fixedImpact||a.mark)&&summonImpactHits(t,point,source,{spell:s,mark:a.mark,haDiTargetInMark,lineOfSight:see})){
    t.health--;hits.push({id:t.id,spell:s.id,point});if(!t.health)focus=null;
   }else misses.push({id:a.alternate.id,spell:s.id,point});
   return true;
  }});
 assert(d.invite('Rival',rings,ctx));assert(d.reply('Rival',true,ctx));assert(d.ready(ctx,frame));d.drainEvents();
 focus=chooseSummonThreat(rows,frame.npc.position,frame.carter.position,{playerVisible:!hide,lineOfSight:see});
 assert.equal(focus?.id,target.id);
 const advance=(seconds)=>{const all=[];for(let t=0;t<seconds;t+=1/60){d.update(1/60,ctx,frame);const ev=d.drainEvents();all.push(...ev);releases.push(...ev.filter(e=>e.type==='projectile-release'));}return all;};
 return {d,target,hits,misses,releases,advance,focus:()=>getFocus(),setFocus:x=>{focus=x;},rows};
}
for(const kind of ['leopard','kite','wax','bone']){
 const q=make({kind});
 assert(q.d.cast('npc','a-max'));
 q.advance(.48);assert.equal(q.releases[0].alternate.id,q.target.id);
 assert.deepEqual(q.releases[0].point,q.target.chest);
 // Moving after release means a miss; no projectile changes endpoint or player damage.
 const original={...q.releases[0].point};q.target.position.x=2;q.target.chest.x=2;
 q.advance(1);assert.equal(q.hits.length,0);assert.equal(q.misses.length,1);assert.deepEqual(q.misses[0].point,original);
 assert.equal(q.d.snapshot().actors.carter.health,100);assert.equal(q.d.snapshot().actors.carter.circle.hits,4);
 q.target.position.x=0;q.target.chest.x=0;q.advance(1.2);
 for(let i=0;i<3;i++){assert(q.d.cast('npc','a-max'));q.advance(3);assert.equal(q.target.health,2-i);}
 assert.equal(q.focus(),null);assert.equal(q.d.snapshot().actors.carter.health,100);assert.equal(q.d.snapshot().actors.carter.circle.hits,4);
 assert(q.d.cast('npc','a-max'));q.advance(1.3);
 assert.equal(q.d.snapshot().actors.carter.circle.hits,3,'after defeat rival resumes target player');
 console.log(kind, 'fixed endpoint, 3 hits, no player damage, resumes player');
}
{
 const q=make();assert(q.d.beginHawi('npc'));assert(q.d.fireHawi(p(0,1,-3.8),1,'npc'));
 q.advance(.90);assert.equal(q.hits[0].spell,'ha-wi');assert.equal(q.releases[0].alternate.id,q.target.id);assert.equal(q.d.snapshot().actors.carter.circle.hits,4);
}
{
 const q=make();assert(q.d.cast('npc','ha-di'));q.advance(.49);q.target.position.x=2;q.target.chest.x=2;q.advance(.6);
 assert.equal(q.misses[0].spell,'ha-di');assert.equal(q.d.snapshot().actors.carter.health,100);
}
{
 const q=make({npcAI:true,hide:true});const events=q.advance(4);
 assert(events.some(e=>e.type==='cast'&&e.actor==='npc'&&e.alternate?.id===q.target.id),'concealed player does not make summons untargetable');
}
{
 const far={id:'far',kind:'wax',health:3,position:p(0,0,4),chest:p(0,.12,4),engaged:false};
 assert.equal(chooseSummonThreat([far],p(0,0,0),p(0,0,1)),null);
 assert.equal(chooseSummonThreat([{...far,health:0}],p(0,0,0),p(0,0,5)),null);
 assert.equal(chooseSummonThreat([far],p(0,0,0),p(0,0,5),{lineOfSight:()=>false}),null);
}
console.log('Summon-targeted HA-WI/HA-DI and AI focusing verified.');
