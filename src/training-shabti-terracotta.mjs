import {getKhopeshSwingVfx,sceneOf} from './khopesh-swing-vfx.mjs?v=approved-20261227-01';
import {createSoleContact} from './sole-contact.mjs?v=approved-20261227-01';
import {shabtiHeadClip} from './training-shabti-head.mjs?v=approved-20261227-01';
import {shabtiStomachClip} from './training-shabti-stomach.mjs?v=approved-20261227-01';
import {addClaySwordSculpt,claySwordPalm} from './clay-sword-hand.mjs?v=approved-20261227-01';
import {createSwordGrip} from './sword-grip.mjs?v=approved-20261227-01';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const URL = new globalThis.URL('../assets/models/training-shabti-terracotta.glb', import.meta.url);
// Original Quaternius source frames (30 fps), hand/foot contacts measured on this skin.
const MOVES = {
  fist:{clip:'punch_jab',contact:6/30,start:0,end:26/30,reach:1.03},
  kick:{clip:'kick',contact:16/30,start:0,end:33/30,reach:1.15},
  sword:{clip:'sword_heavy_combo',contact:14/30,start:0,end:35/30,reach:1.45}
};
function ease(t){return t*t*(3-2*t);}
export function shabtiAttack(index, serial) { return ['sword','fist','kick'][(index+serial)%3]; }
export function shabtiAttackReach(name){ return MOVES[name]?.reach??1.45; }
export function shabtiClipAt(s,dt){
  const style=s.modelAttack||'sword', p=MOVES[style];
  if(s.breakTimer>0) return {name:'hit_knockback',phase:1-s.breakTimer/s.breakDuration};
  if(s.hitAt>0) return {name:s.hitKind==='leopardo'?'hit_stomach':s.hitKind==='wax-guardian'?'hit_head':'hit_chest',phase:1-s.hitAt/s.hitDuration};
  switch(s.aiState){
    case 'windup': return {name:p.clip,seconds:p.start+(p.contact-p.start)*.62*ease(1-s.windup/.72),armed:style==='sword'};
    case 'strike': {
      const phase=Math.max(0, 1-s.strike/.42), contact=1-.25/.42;
      const t=phase<contact?
        p.contact*(.62+.38*phase/contact):
        p.contact+(p.end-p.contact)*.62*(phase-contact)/(1-contact);
      return {name:p.clip,seconds:t,armed:style==='sword'};
    }
    case 'recover': return s.attackCooldown>=.90?
      {name:p.clip,seconds:p.contact+(p.end-p.contact)*(.62+.38*ease((1.15-s.attackCooldown)/.25)),armed:style==='sword'}:
      {name:'sword_block',phase:Math.min(1, (.90-s.attackCooldown)/.9),armed:true};
    case 'stumble':
    case 'approach': if(s.modelMoving) {s.modelWalkTime=(s.modelWalkTime||0)+dt;return {name:'walk_formal_loop',seconds:s.modelWalkTime,loop:true,armed:true};} break;
  }
  return {name:'sword_idle',seconds:(s.modelIdleTime=(s.modelIdleTime||0)+dt),loop:true,armed:true};
}
let warriorSource,bladeSource;
export function loadShabtiWarriorSource(){
  return warriorSource??=new GLTFLoader().loadAsync(URL.href).catch(error=>{warriorSource=null;throw error;});
}
function loadApprovedBlade(){
  const url=new globalThis.URL('../assets/models/khopesh-vinish.glb?v=khopesh-local-20261211a',import.meta.url);
  return bladeSource??=new GLTFLoader().loadAsync(url.href);
}
export function installShabtiWarrior(THREE,state,source,{size=2.18}={}){
  const root=clone(source.scene);
  root.name='Shabti terracota — esqueleto original da adaptação'; root.scale.setScalar(size);root.visible=false;
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  const soles=createSoleContact(THREE,root);
  const applyClosedHand=addClaySwordSculpt(THREE,root);
  const hand=root.getObjectByName('hand_r');
  let weapon;
  if(hand){
    weapon=new THREE.Group();weapon.name='khopesh do guerreiro de terracota';
    weapon.position.fromArray(claySwordPalm);
    weapon.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(0,.14,1).normalize());
    const blade=state.swordForearm?.getObjectByName('khopesh de treino do shabti')?.clone(), guard=state.swordForearm?.getObjectByName('guarda da espada curva')?.clone(), grip=state.swordForearm?.getObjectByName('punho da espada curva')?.clone();
    if(blade&&guard&&grip){
      blade.position.set(-.015,.19,0);guard.position.set(0,.17,0);grip.position.set(0,0,0);
      const fallback=new THREE.Group();fallback.rotation.z=-Math.PI*.50;fallback.add(grip,guard,blade);
      weapon.scale.setScalar(1/size);weapon.add(fallback);hand.add(weapon);
    }
    loadApprovedBlade().then(gltf=>{
      const model=gltf.scene.clone(true);
      const pivot=model.getObjectByName('Sword')||model;
      // The published blade extends in +X; Sword is the grip pivot.
      pivot.position.set(0,0,0);
      model.rotation.set(-Math.PI/2,0,0);
      model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
      weapon.clear();weapon.scale.setScalar(1/size);
      weapon.add(model);hand.add(weapon);
    }).catch(error=>console.warn('[shabti retains previous blade]',error));
  }
  // This 23-joint clay rig ends at hand_r: use a closed static sculpt,
  // the calibrated palm-relative hilt and all authored combat motion.
  // Both live warriors and the background practice pair call this adapter.
  const swordGrip=createSwordGrip(THREE,{root,upperArm:root.getObjectByName('upperarm_r'),
    socket:()=>weapon,localForward:[0,0,1],bladeAxis:[1,0,0],yawLimit:Math.PI});
  state.group.add(root);
  const mixer=new THREE.AnimationMixer(root);
  const clips=new Map(source.animations.map(c=>[c.name,c]));
  clips.set('hit_stomach',shabtiStomachClip(THREE));
  clips.set('hit_head',shabtiHeadClip(THREE));
  let previous=null, old=null, elapsed=.1;
  return {root, step(s,dt,override){
    swordGrip.restore();
    const pose=override??shabtiClipAt(s,dt);
    root.position.y=pose.groundY??0;
    const clip=clips.get(pose.name)||clips.get('sword_idle');
    if(!clip) return;
    const action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;
    if(previous!==action){
      if(old) old.stop();
      old=previous;previous=action;elapsed=0;action.reset().play();action.paused=true;
    }
    elapsed=Math.min(.12,elapsed+dt);const mix=ease(elapsed/.12);
    if(old){old.setEffectiveWeight(1-mix);if(mix===1){old.stop();old=null;}}
    action.enabled=true;action.setEffectiveWeight(old?mix:1);
    const t=pose.seconds??clip.duration*(pose.phase??0);
    action.time=pose.loop?t%clip.duration:Math.max(0,Math.min(clip.duration,t));
    if(weapon)weapon.visible=!!pose.armed;
    applyClosedHand(!!weapon&&!!pose.armed);
    mixer.update(0);
    if(['sword_idle','walk_formal_loop','sword_block'].includes(pose.name))root.position.y+=soles.correction(.14);
    swordGrip.apply({equipped:!!pose.armed,armWeight:pose.name==='sword_idle'?1:0});
    // The same actual sword asset is used by both challenge and practice shabtis.
    // No slash on the loading placeholder, fist/kick, block or idle.
    const scene=sceneOf(root);
    if(scene&&weapon)getKhopeshSwingVfx(THREE,scene).sample({owner:weapon,blade:weapon.getObjectByName('Sword'),
      action:pose.name,time:t,enabled:!!pose.armed&&pose.name==='sword_heavy_combo'});
  }};
}
