import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

export const BONES=Object.freeze({id:'walt-skeletons',cost:32,windup:1.65,recover:2.55,lifetime:12,damage:7});
const clips={idle:'Idle_Combat',rise:'Spawn_Ground_Skeletons',walk:'Walking_D_Skeletons',
 attack:'Unarmed_Melee_Attack_Punch_A',death:'Death_C_Skeletons'};
const ROOT=/^(root|armature)\.(?:position|quaternion)$/i;
const asset=new URL('../assets/models/house-npcs/walt-skeleton-minion.glb?v=kaykit-duel-bones-01',import.meta.url);
const portalAsset=new URL('../assets/vfx/kenney-circle-03.png.b64',import.meta.url);
const smokeAsset=new URL('../assets/vfx/kenney-smoke-03.png.b64',import.meta.url);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function skeletonSpawns(origin,opponent,canStand,allowed=()=>true){
 const yaw=Math.atan2(opponent.x-origin.x,opponent.z-origin.z);
 const result=[];
 for(const side of [-1,0,1]){
  let chosen=null;
  for(const [depth,width] of [[2.05,1.15],[1.65,1.38],[1.35,.94],[2.5,1.6]]){
   const forward=depth-(side?0:.35),lateral=side*width;
   const q={x:origin.x+Math.sin(yaw)*forward+Math.cos(yaw)*lateral,y:origin.y,
      z:origin.z+Math.cos(yaw)*forward-Math.sin(yaw)*lateral};
   if(canStand(q,.4)&&allowed(q)&&result.every(p=>Math.hypot(q.x-p.x,q.z-p.z)>.70)){chosen=q;break;}
  }
  if(!chosen)return null;
  result.push(chosen);
 }
 return result;
}

export function createWaltSkeletons({THREE:T,root,canStand,allowed,hit,intercept=()=>null,lineOfSight=()=>true}){
 let preparation=null,party=[],age=0,maxActive=0,source=null,status='idle',windup=0;
 const shell=new T.Group();shell.name='Invocação do Walt · três esqueletos';shell.visible=false;
 let buffer=null,portalMap=null,smokeMap=null,loaded=null,donor=null;
 const v0=new T.Vector3(),v1=new T.Vector3(),dir=new T.Vector3(),down=new T.Vector3(0,-1,0),axisY=new T.Vector3(0,1,0);
 const parentQ=new T.Quaternion(),aimQ=new T.Quaternion();
 const key=name=>String(name).toLowerCase().replace(/[^a-z]/g,'');
 async function texture(url){
  const response=await fetch(url);if(!response.ok)throw Error('Portal indisponível.');
  return new T.TextureLoader().loadAsync('data:image/png;base64,'+(await response.text()).trim());
 }
 function prepare(){
  if(preparation)return preparation;
  status='loading';
  preparation=Promise.all([new GLTFLoader().loadAsync(asset.href),texture(portalAsset),texture(smokeAsset)]).then(([model,ring,smoke])=>{
   loaded=model;portalMap=ring;smokeMap=smoke;buffer=new T.PlaneGeometry(1,1);
   const byName=new Map(model.animations.map(c=>[c.name,c]));
   const native=Object.fromEntries(Object.entries(clips).map(([name,id])=>{
    const c=byName.get(id);if(!c?.tracks.length)throw Error('Clipe ausente: '+id);
    // Keep the authored hips/joints; AI alone controls world root travel.
    return [name,new T.AnimationClip(c.name,c.duration,name==='rise'?c.tracks:c.tracks.filter(t=>!ROOT.test(t.name)))];
   }));
   const summonClip=byName.get('Spellcast_Summon');
   if(summonClip?.tracks.length){
    const caster=clone(loaded.scene),joints=new Map();
    caster.traverse(node=>{if(node.isBone)joints.set(key(node.name),node);});
    caster.updateMatrixWorld(true);
    const foot=joints.get('footl'),toe=joints.get('toesl');
    const f=foot&&toe?toe.getWorldPosition(v1).sub(foot.getWorldPosition(v0)):null;
    const localYaw=f&&f.x*f.x+f.z*f.z>.00001?Math.atan2(f.x,f.z):0;
    const mixer=new T.AnimationMixer(caster),action=mixer.clipAction(summonClip);
    action.play();action.paused=true;
    donor={caster,joints,localYaw,mixer,action};
   }
   for(let i=0;i<3;i++){
    const body=new T.Group(),modelGroup=clone(loaded.scene);
    modelGroup.scale.setScalar(.84);body.add(modelGroup);shell.add(body);
    body.visible=false;
    modelGroup.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=false;if(n.isSkinnedMesh)n.frustumCulled=false;}});
    const mixer=new T.AnimationMixer(modelGroup),actions=Object.fromEntries(Object.entries(native).map(([k,c])=>[k,mixer.clipAction(c)]));
    const fxMat=(map,color)=>new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,side:T.DoubleSide});
    const portal=new T.Mesh(buffer,fxMat(portalMap,0xb985ff));portal.rotation.x=-Math.PI/2;
    const smoke=new T.Mesh(buffer,fxMat(smokeMap,0x9f77cc));smoke.rotation.x=-Math.PI/2;
    portal.renderOrder=2;smoke.renderOrder=3;shell.add(portal,smoke);
    party.push({body,modelGroup,mixer,actions,portal,smoke,phase:'idle',clock:0,attackHit:false,strikes:0});
   }
   root.add(shell);status='ready';return true;
  }).catch(()=>{status='unavailable';return false;});
  return preparation;
 }
 function play(a,phase){
  if(a.phase===phase)return;
  const old=a.actions[a.phase],next=a.actions[phase];
  old?.fadeOut(.10);
  a.phase=phase;a.clock=0;
  if(!next)return;
  const repeat=phase==='idle'||phase==='walk';
  next.reset().setEffectiveWeight(1).setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1);
  next.clampWhenFinished=!repeat;
  next.setEffectiveTimeScale(phase==='rise'?2.0:1).fadeIn(.10).play();
 }
 function canSummon(walt,carter){
  return status==='ready'&&Boolean(skeletonSpawns(walt,carter,canStand,allowed));
 }
 function summon(walt,carter,beat=BONES.windup){
  if(!canSummon(walt,carter))return false;
  source=skeletonSpawns(walt,carter,canStand,allowed);shell.visible=true;status='active';age=0;windup=beat;
  for(const [i,a] of party.entries()){
   const p=source[i];a.mixer.stopAllAction();a.phase='waiting';a.clock=a.strikes=0;a.attackHit=false;
   a.body.visible=false;a.body.position.set(p.x,p.y,p.z);a.modelGroup.position.y=0;
   a.portal.visible=a.smoke.visible=false;a.portal.position.set(p.x,p.y+.022,p.z);a.smoke.position.set(p.x,p.y+.038,p.z);
   a.body.rotation.y=Math.atan2(carter.x-p.x,carter.z-p.z);
  }
  return true;
 }
 function reset(){
  shell.visible=false;source=null;age=0;
  if(status==='active')status='ready';
  for(const a of party){a.body.visible=a.portal.visible=a.smoke.visible=false;a.mixer.stopAllAction();a.phase='waiting';}
 }
 function update(dt,carter,visible){
  if(status!=='active')return;
  age+=dt;
  if(age>BONES.lifetime+2){reset();return;}
  for(const [i,a] of party.entries()){
   const lift=windup+.23+i*.16, local=age-lift, opening=clamp((local+.32)/.28,0,1);
   const pp=opening*clamp((2.1-local)/.56,0,1);
   a.portal.visible=a.smoke.visible=pp>.01;
   if(a.portal.visible){a.portal.material.opacity=pp*.88;a.smoke.material.opacity=pp*.31;
    a.portal.scale.setScalar((.18+opening*1.48)*(1+.05*Math.sin(age*10+i)));
    a.smoke.scale.setScalar(.4+opening*1.65);a.smoke.rotation.z=age*(i%2?-.7:.6);}
   if(local<0)continue;
   if(a.phase==='waiting'){play(a,'rise');a.body.visible=true;}
   a.clock+=dt;a.mixer.update(dt);
   if(a.phase==='rise'){
    // Native KayKit root rises from beneath the portal to exactly floor height.
    if(local>=a.actions.rise.getClip().duration/2)play(a,'walk');
    continue;
   }
   if(age>=BONES.lifetime||a.strikes>=2){
    play(a,'death');if(a.clock>1.65)a.body.visible=false;continue;
   }
   const p=a.body.position,target=visible?(intercept(p,carter)||carter):carter;
   const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
   if(a.phase==='attack'){
    if(!a.attackHit&&a.clock>=.66){a.attackHit=true;if(visible&&d<1.18&&lineOfSight(p,target)){hit(p);a.strikes++;}}
    if(a.clock>=1.38)play(a,'walk');
    continue;
   }
   if(!visible||d<.05){play(a,'idle');continue;}
   a.body.rotation.y=Math.atan2(dx,dz);
   if(d<=.94){play(a,'attack');a.attackHit=false;continue;}
   const move=Math.min(d-.84,dt*2.05);
   const q={x:p.x+dx*move/d,y:p.y,z:p.z+dz*move/d};
   if(canStand(q,.18)){play(a,'walk');p.set(q.x,q.y,q.z);}else play(a,'idle');
  }
  maxActive=Math.max(maxActive,party.filter(x=>x.body.visible).length);
 }
 function sampleCaster(visual){
  if(!donor||status!=='active'||age>windup)return false;
  const {caster,joints,localYaw,mixer,action}=donor;
  action.time=Math.min(.999,age/windup)*action.getClip().duration;
  mixer.update(0);caster.updateMatrixWorld(true);
  visual.avatar.updateMatrixWorld(true);
  const facing=visual.avatar.rotation.y - localYaw;
  for(const [side,arm] of [['r',visual.arms[0]],['l',visual.arms[1]]]){
   for(const [from,to,part] of [['upperarm','lowerarm',arm],['lowerarm','hand',arm.userData.lower]]){
    const a=joints.get(from+side),b=joints.get(to+side);if(!a||!b||!part)return false;
    dir.subVectors(b.getWorldPosition(v1),a.getWorldPosition(v0)).normalize().applyAxisAngle(axisY,facing);
    part.parent.getWorldQuaternion(parentQ).invert();dir.applyQuaternion(parentQ);
    part.quaternion.slerp(aimQ.setFromUnitVectors(down,dir),.96);part.updateWorldMatrix(false,true);
   }
  }
  return true;
 }
 return {prepare,canSummon,summon,reset,update,sampleCaster, snapshot:()=>({status,age,winding:status==='active'&&age<windup,
  maxActive,poses:party.map(a=>a.phase),visible:party.filter(a=>a.body.visible).length})};
}
