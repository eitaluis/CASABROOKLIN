import assert from 'node:assert/strict';
import * as T from 'three';
import {createTrainingHawi} from '../src/training-hawi.mjs';
import {HAWI_ACTION,HAWI_STRIKES} from '../src/hawi-combo.mjs';
const v=(...x)=>new T.Vector3(...x);
const caster={active:true,zone:'training',position:v(0,0,0),forward:v(1,0,0),grounded:true,blocked:false,staffReady:true,action:null,actionAge:0};
const t={id:'training-shabti-0',position:v(5,0,0),chest:v(5,1,0),radius:.88,alive:true};let energy=100,wall=false,contacts=[],events=[];
const h=createTrainingHawi({T,readCaster:()=>caster,readTargets:()=>[t],lineClear:()=>!wall,canSpendEnergy:x=>energy>=x,spendEnergy:x=>(energy-=x,true),beginCombo:()=>(caster.action=HAWI_ACTION,true),getMuzzle:()=>({origin:v(0,1,0),direction:v(1,0,0)}),onContact:req=>(contacts.push(req),{kind:'impact',point:req.point}),onEffect:(phase,d)=>events.push({phase,...d})});
assert(h.cast().ok);assert(!h.cast().ok);
for(const age of HAWI_STRIKES){caster.actionAge=age;for(let i=0;i<5;i++)h.update(.12);}
assert.equal(events.filter(e=>e.phase==='launch').length,4);assert.equal(contacts.length,4);assert.equal(energy,84);assert.equal(new Set(events.filter(e=>e.phase==='launch').map(e=>e.id)).size,4);
caster.action=null;h.update(.12);assert(!h.active());caster.actionAge=0;
assert(h.cast().ok);caster.actionAge=HAWI_STRIKES[0];h.update(.02);t.chest.x=10;h.update(.12);h.update(.12);h.update(.12);assert.equal(contacts.length,4);
caster.active=false;h.update(.12);assert(!h.active());
console.log('PASS training pulse four authored releases, energy paid per swing, original target endpoint and cancellation.');
