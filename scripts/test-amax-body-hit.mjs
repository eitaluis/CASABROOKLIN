import assert from 'node:assert/strict';
import * as T from 'three';
import {STOMACH_SOURCE} from '../src/kinemiq-resident-summon-hits.mjs';
import {AMAX_BODY_HIT_ID,AMAX_BODY_HIT_MODE,buildResidentImpact,residentImpactSeconds} from '../src/resident-chest-hit.mjs';
import {residentSpellSample} from '../src/resident-spell-timing.mjs';
import {readFileSync} from 'node:fs';
const model=new T.Group();for(const b of STOMACH_SOURCE.bones){const bone=new T.Bone();bone.name=b.id;model.add(bone);}
const clip=buildResidentImpact(T,model,AMAX_BODY_HIT_MODE);
assert.equal(clip.name,AMAX_BODY_HIT_ID);assert.equal(clip.duration,STOMACH_SOURCE.duration);
assert.equal(clip.tracks.length,STOMACH_SOURCE.bones.length);
assert(clip.tracks.every(t=>t.name.endsWith('.quaternion')&&t.values.every(Number.isFinite)),'no position/root tracks');
const m=new T.AnimationMixer(model),action=m.clipAction(clip);action.play();m.update(0);
const hips=model.getObjectByName('Hips'),head=model.getObjectByName('Head'),torso=model.getObjectByName('Spine2');const initial=[hips,head,torso].map(n=>n.quaternion.clone());m.update(.16);assert(head.quaternion.angleTo(initial[1])>.4,'immediate head recoil');m.update(.32);assert(hips.quaternion.angleTo(initial[0])>.20&&torso.quaternion.angleTo(initial[2])>.09,'authored body fold/recovery');
const options={'hit-stomach':clip.duration};assert.equal(residentSpellSample(AMAX_BODY_HIT_MODE,0,options).weight,0);assert(residentSpellSample(AMAX_BODY_HIT_MODE,.25,options).weight>.99);assert.equal(residentSpellSample(AMAX_BODY_HIT_MODE,residentImpactSeconds(AMAX_BODY_HIT_MODE),options).weight,0);
const pilot=readFileSync(new URL('../src/walt-pilot.js',import.meta.url),'utf8');
const startPush=pilot.indexOf("if(e.type==='push'){");const endPush=pilot.indexOf("if(e.type==='result'){",startPush);assert(startPush>0&&endPush>startPush);
const push=pilot.slice(startPush,endPush);assert(push.includes("if(e.spell==='a-max'){if(!e.terminal){npcFireHitAt=clock;npcImpactMode=AMAX_BODY_HIT_MODE;}"));assert(push.includes("if(e.spell==='a-max'){if(!e.terminal)character.playAmaxHit?.();"));assert(!pilot.slice(0,startPush).includes('playAmaxHit?.()'));assert(!pilot.slice(endPush).includes('playAmaxHit?.()'));
const carter=readFileSync(new URL('../src/character.js',import.meta.url),'utf8');assert.match(carter,/playAmaxHit\(\)\{[\s\S]*?if\(disposed\|\|jumping\|\|sitting\|\|currentAction===AMAX_BODY_HIT_ID\)return false;/);
console.log('A’MAX exact CC0 stomach-hit rotation tracks, torso bend, shared resident timing and confirmed push-only / airborne guard verified.');
