import assert from 'node:assert/strict';
import {createNpcCombatJump,DUEL_JUMP_PROFILE,NPC_JUMP_CLIPS,npcJumpMotion,npcJumpClipTime} from '../src/npc-combat-jump.mjs';
import {duelArenaHeight} from '../src/duel-airborne.mjs';
import {residentSpellSample,RESIDENT_POSE_CLIPS} from '../src/resident-spell-timing.mjs';
import {duelProjectileHits,duelProjectileImpactAt} from '../src/duel-projectile-dodge.mjs';
const floor=16.875,p=DUEL_JUMP_PROFILE,dt=1/60;
const target={x:0,y:floor,z:0},end=duelProjectileImpactAt(target,'npc');
const a=createNpcCombatJump();assert(a.start(floor));assert(!a.start(floor));assert(!a.boost());
let y=floor,v=p.firstImpulse;for(let i=0;i<13;i++){v-=p.gravity*dt;y+=v*dt;assert(Math.abs(a.advance(dt).height-y)<1e-8);}
assert(a.boost());assert(!a.boost());assert.equal(npcJumpMotion(a.snapshot()),'jump-flip');v=p.secondImpulse;
for(let i=0;i<22;i++){v-=p.gravity*dt;y+=v*dt;assert(Math.abs(a.advance(dt).height-y)<1e-8);}
const height=a.snapshot().height;assert(height-floor>1.52&&height-floor<2.4);assert(!duelProjectileHits({...target,y:height},end));
assert(duelArenaHeight(height,floor,'npc',false,true));assert(!duelArenaHeight(height,floor,'npc',true,false));assert(!duelArenaHeight(floor+2.5,floor,'npc',false,true));
let landed=false;for(let i=0;i<180;i++){const s=a.advance(dt);landed||=s.landed;assert(s.height>=floor);}
assert(landed);assert.equal(a.snapshot().height,floor);assert.equal(a.snapshot().phase,'grounded');assert(a.start(floor));a.reset(floor);assert(!a.airborne());
const times={'jump-normal':1.3333,'jump-flip':.6667,'jump-land':1.2667};
for(const [mode,id] of Object.entries(NPC_JUMP_CLIPS)){assert(RESIDENT_POSE_CLIPS.includes(id));const s=residentSpellSample(mode,.18,{[id]:times[mode]});assert.equal(s.clip,id);assert.equal(s.age,npcJumpClipTime(mode,.18,times[mode]));assert(s.hips);}
assert.equal(residentSpellSample('ha-wi',.5).clip,'carter-moves/sword_heavy_combo');
console.log('NPC normal/double physics exactly matches Carter step integration; confirmed fixed projectile evasion, verified arena jump headroom, one boost, grounded recovery, original shared clips and HA-WI sampling.');
