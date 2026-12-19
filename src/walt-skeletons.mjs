import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {createDuatShadowStep} from './duat-shadow-step.mjs?v=duat-hand-visible-01';

export const BONES=Object.freeze({id:'walt-skeletons',cost:32,windup:1.65,recover:2.55,lifetime:12,damage:7});
const clips={idle:'Idle_Combat',rise:'Spawn_Ground_Skeletons',walk:'Walking_D_Skeletons',
 jab:'punch_jab',kick:'kick',guard:'sword_block',hit:'hit_chest',fall:'hit_knockback',death:'Death_C_Skeletons'};
export const SHABTI_UNARMED=Object.freeze({jab:{contact:6/30,duration:26/30,reach:1.03},kick:{contact:16/30,duration:33/30,reach:1.15}});
const ROOT=/^(root|armature)\.(?:position|quaternion)$/i;
const asset=new URL('../assets/models/house-npcs/walt-skeleton-duznot.glb?v=duznot-shabti-combat-02',import.meta.url);
// KayKit now supplies only the hidden caster motion, not the visible enemies.
const casterAsset=new URL('../assets/models/house-npcs/walt-skeleton-minion.glb?v=kaykit-duel-bones-01',import.meta.url);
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

export function createWaltSkeletons({THREE:T,root,canStand,allowed,hit,onHit=()=>{},leopard=()=>null,hitLeopard=()=>false,intercept=()=>null,lineOfSight=()=>true}){
 let preparation=null,party=[],age=0,maxActive=0,source=null,status='idle',windup=0;
 const shell=new T.Group();shell.name='Invocação do Walt · três esqueletos';shell.visible=false;
 let loaded=null,donor=null;
 const v0=new T.Vector3(),v1=new T.Vector3(),dir=new T.Vector3(),down=new T.Vector3(0,-1,0),axisY=new T.Vector3(0,1,0);
 const parentQ=new T.Quaternion(),aimQ=new T.Quaternion();
 const key=name=>String(name).toLowerCase().replace(/[^a-z]/g,'');
 function prepare(){
  if(preparation)return preparation;
  status='loading';
  preparation=Promise.all([new GLTFLoader().loadAsync(asset.href),new GLTFLoader().loadAsync(casterAsset.href).catch(()=>null)]).then(async ([model,casterModel])=>{
   loaded=model;
   const byName=new Map(model.animations.map(c=>[c.name,c]));
   const native=Object.fromEntries(Object.entries(clips).map(([name,id])=>{
    const c=byName.get(id);if(!c?.tracks.length)throw Error('Clipe ausente: '+id);
    // Keep the authored hips/joints; AI alone controls world root travel.
    return [name,new T.AnimationClip(c.name,c.duration,name==='rise'?c.tracks:c.tracks.filter(t=>!ROOT.test(t.name)))];
   }));
   const summonClip=casterModel?.animations?.find(c=>c.name==='Spellcast_Summon');
   if(summonClip?.tracks.length){
    const caster=clone(casterModel.scene),joints=new Map();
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
    body.add(modelGroup);shell.add(body);
    body.visible=false;
    modelGroup.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=false;if(n.isSkinnedMesh)n.frustumCulled=false;}});
    const mixer=new T.AnimationMixer(modelGroup),actions=Object.fromEntries(Object.entries(native).map(([k,c])=>[k,mixer.clipAction(c)]));
    const portal=createDuatShadowStep(T,shell,1.84,{ground:true});
    party.push({body,modelGroup,mixer,actions,portal,portalStarted:false,phase:'idle',clock:0,attackHit:false,strikes:0,index:i,hp:2,burn:0,by:null});
   }
   if(!(await Promise.all(party.map(a=>a.portal.prepare()))).every(Boolean))throw Error('Shadow Step indisponível');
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
   const p=source[i];a.mixer.stopAllAction();a.phase='waiting';a.clock=a.strikes=0;a.attackHit=false;a.hp=2;a.burn=0;a.by=null;a.targetKind=null;
   a.body.visible=false;a.body.position.set(p.x,p.y,p.z);a.modelGroup.position.y=0;
   a.portal.stop();a.portalStarted=false;a.portal.object.position.set(p.x,p.y+.022,p.z);
   a.body.rotation.y=Math.atan2(carter.x-p.x,carter.z-p.z);
  }
  return true;
 }
 function reset(){
  shell.visible=false;source=null;age=0;
  if(status==='active')status='ready';
  for(const a of party){a.body.visible=false;a.portal.stop();a.mixer.stopAllAction();a.phase='waiting';}
 }
 function update(dt,carter,visible){
  if(status!=='active')return;
  age+=dt;
  if(age>BONES.lifetime+2){reset();return;}
  for(const [i,a] of party.entries()){
   const lift=windup+.40+i*.16,local=age-lift;
   if(local>=-.43&&!a.portalStarted){a.portalStarted=true;a.portal.play();}
   a.portal.advance(dt);
   if(local<0)continue;
   if(a.phase==='waiting'){play(a,'rise');a.body.visible=true;}
   a.clock+=dt;a.mixer.update(dt);
   if(a.phase==='rise'){
    // Native KayKit root rises from beneath the portal to exactly floor height.
    if(local>=a.actions.rise.getClip().duration/2)play(a,'walk');
    continue;
   }
   if(a.phase==='death'){if(a.clock>1.65)a.body.visible=false;continue;}
   if(age>=BONES.lifetime){play(a,'death');continue;}
   if(a.burn>0){a.burn=Math.max(0,a.burn-dt);if(!a.burn&&a.hp>0)hurt(a,'ember',a.by,1);}
   if(a.phase==='hit'||a.phase==='fall'){
    if(a.clock<(a.phase==='fall'?.89:.55))continue;
    play(a,a.hp>0?'guard':'death');continue;
   }
   if(a.phase==='guard'){
    if(a.clock<.42)continue;
    play(a,'walk');
   }
   const p=a.body.position,cat=leopard();
   const dist=q=>q?Math.hypot(q.x-p.x,q.z-p.z):Infinity;
   const useCat=SHABTI_UNARMED[a.phase]?a.targetKind==='leopard':
    dist(cat)<5.2&&(!visible||dist(cat)+.18<dist(carter));
   const target=useCat?cat:visible?(intercept(p,carter)||carter):null;
   const dx=(target?.x??p.x)-p.x,dz=(target?.z??p.z)-p.z,d=Math.hypot(dx,dz);
   const strike=SHABTI_UNARMED[a.phase];
   if(strike){
    if(!a.attackHit&&a.clock>=strike.contact){
     a.attackHit=true;
     const facing=d<.05||(Math.sin(a.body.rotation.y)*dx+Math.cos(a.body.rotation.y)*dz)/d>.54;
     if(target&&facing&&d<=strike.reach+.10&&lineOfSight(p,target)){
      if(useCat)hitLeopard(p,strike.reach+.10);
      else hit(p,a.phase);
     }
    }
    if(a.clock>=strike.duration){a.strikes++;play(a,'guard');}
    continue;
   }
   if(!target||d<.05){play(a,'idle');continue;}
   a.body.rotation.y=Math.atan2(dx,dz);
   const next=(a.index+a.strikes)%2?'kick':'jab';
   const reach=SHABTI_UNARMED[next].reach;
   if(d<=reach-.08){play(a,next);a.attackHit=false;a.targetKind=useCat?'leopard':'carter';continue;}
   const move=Math.min(d-(reach-.16),dt*2.05);
   const q={x:p.x+dx*move/d,y:p.y,z:p.z+dz*move/d};
   if(canStand(q,.18)&&party.every(b=>b===a||!live(b)||dist(b.body.position)>.52||Math.hypot(q.x-b.body.position.x,q.z-b.body.position.z)>dist(b.body.position))){
    play(a,'walk');p.set(q.x,q.y,q.z);
   }else play(a,'idle');
  }
  maxActive=Math.max(maxActive,party.filter(x=>x.body.visible).length);
 }
 const live=a=>status==='active'&&a.body.visible&&a.hp>0&&!['rise','waiting','death'].includes(a.phase);
 const get=id=>party.find(a=>a.index===Number(id));
 const chest=a=>a.body.position.clone().add(new T.Vector3(0,.97,0));
 function hurt(a,kind,from,amount=1){
  if(!a||!live(a)||((a.phase==='hit'||a.phase==='fall')&&kind!=='ember'))return null;
  const p=a.body.position, delta=from?v1.subVectors(p,from).setY(0):v1.set(0,0,0);
  if(delta.lengthSq()>.01)a.body.rotation.y=Math.atan2(-delta.x,-delta.z);
  a.attackHit=true;
  if(kind==='fire'){a.burn=2.15;a.by=from?{x:from.x,y:from.y,z:from.z}:null;amount=0;}
  a.hp=Math.max(0,a.hp-amount);
  if(kind==='ha-di'&&delta.lengthSq()>.01){
   delta.normalize();const q=p.clone();
   for(let i=0;i<9;i++){
    q.addScaledVector(delta,.13);
    if(!canStand(q,.25))break;
    p.copy(q);
   }
  }
  if(kind==='ember'&&a.hp>0){onHit(chest(a),kind);return {remaining:a.hp,kind};}
  play(a,a.hp<=0||kind==='ha-di'?'fall':'hit');
  onHit(chest(a),kind);
  return {remaining:a.hp,kind};
 }
 const targets=()=>party.filter(live).map(a=>({id:a.index,position:a.body.position,
   chest:()=>chest(a),alive:()=>live(a),crown:a.body.position.clone().add(new T.Vector3(0,1.52,0)),
   health:a.hp,recoiling:a.phase==='hit'||a.phase==='fall',grip:.41}));
 function targetAlong(position,forward,{minRange=0,maxRange=11,minFacing=.79,radius=.45,limit=Infinity}={}){
  const d=Math.hypot(forward.x,forward.z);
  if(!d)return null;
  const fx=forward.x/d,fz=forward.z/d;
  return targets().map(a=>{
   const x=a.position.x-position.x,z=a.position.z-position.z,len=Math.hypot(x,z);
   return {a,len,along:fx*x+fz*z,offset:Math.abs(fz*x-fx*z)};
  }).filter(k=>k.len>=minRange&&k.len<=maxRange&&k.along>0&&k.along<limit+.01&&k.along/k.len>=minFacing&&k.offset<=radius&&
   Math.abs(k.a.position.y-position.y)<.65&&lineOfSight(position,k.a.position)).sort((a,b)=>a.along-b.along)[0]?.a??null;
 }
 function affect(id,kind,from,amount){return hurt(get(id),kind,from,amount);}
 function blast(mark,source,contains){
  const impacts=[];
  for(const a of party)if(live(a)&&contains(a.body.position,mark)&&lineOfSight(source,a.body.position)){
   const from=Math.hypot(a.body.position.x-mark.x,a.body.position.z-mark.z)>.12?mark:source;
   const hit=hurt(a,'ha-di',from,1);if(hit)impacts.push(a.index);
  }
  return impacts;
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
 return {prepare,canSummon,summon,reset,update,sampleCaster,targets,targetAlong,affect,blast, snapshot:()=>({status,age,winding:status==='active'&&age<windup,
  maxActive,poses:party.map(a=>a.phase),health:party.map(a=>a.hp),visible:party.filter(a=>a.body.visible).length})};
}
