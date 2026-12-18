import assert from 'node:assert/strict';
import {createGuardianCombat} from '../src/wax-guardian-combat.mjs';
const P=(x,y=0,z=0)=>({x,y,z});
function test({blocked=false,zone='training',initialHealth=2,travel=0,disappearAt=null,open=true}={}){
 const t={id:1,position:P(2.4),crown:P(2.4,1.62),health:initialHealth,grip:.51,gripHeight:.91,obstacle:{}};
 const ctx={position:P(travel),zone,available:true};
 let clicks=0,phase=[],samples=[],p=P(0);
 const g=createGuardianCombat({floor:(x,z)=>open?0:x<.4?0:undefined,
   clear:(a,b)=>!blocked||Math.max(a.x,b.x)<.42,targets:()=>t.health>0?[t]:[],
   hit:(who,source)=>{
     assert.equal(who.id,t.id);assert.ok(Math.abs(source.y-who.crown.y)<.03);assert.ok(Math.abs(who.position.x-source.x)<.08);
     clicks++;return {remaining:--t.health};
   },clips:{enter:1.5,climb:1.3,strike:.9}});
 for(let frame=0;frame<420;frame++){
  if(g.status().phase===disappearAt)t.health=0;
  const find=g.step(1/60,ctx,p);p=find.position;
  if(phase.at(-1)!==find.phase)phase.push(find.phase);
  samples.push([find.phase,find.lift]);
 }
 return {clicks,phase,samples};
}
const a=test({initialHealth:1});
assert.deepEqual(a.phase,['approach','enter','climb','perch','strike','release','follow']);
assert.equal(a.clicks,1);
assert.ok(a.samples.filter(r=>r[0]==='follow').every(r=>r[1]===0));
const b=test({blocked:true});assert.equal(b.clicks,0);assert.ok(!b.phase.includes('climb'));
const c=test({zone:'hall',travel:4});assert.equal(c.clicks,0);assert.ok(c.samples.every(r=>r[1]===0));
const d=test({disappearAt:'climb'});assert.equal(d.clicks,0);assert.ok(d.phase.includes('release'));
const e=test({open:false});assert.equal(e.clicks,0);assert.ok(!e.phase.includes('climb'));
let g=createGuardianCombat({floor:()=>0,clear:()=>true,targets:()=>[],hit:()=>{throw Error('unexpected hit')},clips:{}});
assert.deepEqual(g.step(.04,{position:P(0),available:false},P(0)),{dismiss:true});
console.log('guardian: phase chain, exactly one contact, targeted defeat/release, blocked path, missing floor, no-target ground follow, context cancellation');
