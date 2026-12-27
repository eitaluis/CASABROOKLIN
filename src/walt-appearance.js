import {dressResident} from './resident-field-uniform.mjs?v=approved-20261227-01';
import {createNpcDuelStaff} from './npc-duel-staff.mjs?v=approved-20261227-01';
import {createSoleContact} from './sole-contact.mjs?v=approved-20261227-01';
import {createStairGait} from './stair-gait.mjs?v=approved-20261227-01';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export async function attachWaltAppearance(T, visual,combatRig){
  const {body,head,arms,legs,feet,held,cuffs}=visual;
  const {scene}=await new GLTFLoader().loadAsync(new URL('../assets/models/house-npcs/walt.glb?v=walt-casual-06-20261215',import.meta.url).href);
  scene.name="Walt · Ara A"; await dressResident(T,scene); const rig={};scene.traverse(o=>{if(o.isBone)rig[o.name]=o;if(o.isSkinnedMesh)o.frustumCulled=false;});
  const limbs=['Right','Left'].map((s,i)=>[
    [rig[s+'Arm'],rig[s+'ForeArm'],arms[i],arms[i].userData.lower],
    [rig[s+'ForeArm'],rig[s+'Hand'],arms[i].userData.lower,null],
    [rig[s+'UpLeg'],rig[s+'Leg'],legs[i],legs[i].userData.lower],
    [rig[s+'Leg'],rig[s+'Foot'],legs[i].userData.lower,feet[i]],
    [rig[s+'Foot'],rig[s+'ToeBase'],feet[i],null]
  ]).flat();
  if(!rig.Head||!rig.RightHand||!rig.RightHandMiddle1||!rig.Spine2||limbs.some(([a,b])=>!a||!b))throw Error('Rig visível de Walt incompleto');
  const keep=new Set([held]);
  body.traverse(o=>{if(o.isMesh&&!keep.has(o))o.visible=false;});
  body.add(scene);
  const staff=createNpcDuelStaff(T,scene,{forward:()=>new T.Vector3(Math.sin(visual.avatar?.rotation.y??body.parent.rotation.y),0,Math.cos(visual.avatar?.rotation.y??body.parent.rotation.y))});
  const sharedCombat=combatRig?.attach(scene);
  const stairGait=createStairGait(T,scene,1);
  const rest=limbs.map(([a,b])=>({q:a.quaternion.clone(),direction:b.position.clone().normalize()}));
  const soles=createSoleContact(T,scene);
  const inverseScene=scene.getWorldQuaternion(new T.Quaternion()).invert();
  const feetRest=['Right','Left'].map(side=>({foot:rig[side+'Foot'],toe:rig[side+'ToeBase'],
    orientation:inverseScene.clone().multiply(rig[side+'Foot'].getWorldQuaternion(new T.Quaternion())),
    toeRest:rig[side+'ToeBase'].quaternion.clone()}));
  const bind=new Map(Object.entries(rig).map(([name,bone])=>[name,bone.quaternion.clone()]));
  const hipsRest=rig.Hips.position.clone(),headQ=rig.Head.quaternion.clone(),palm=rig.RightHand;
  const u=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3(),rot=new T.Quaternion(),local=new T.Quaternion();
  // The gameplay loop still poses the tested procedural motion driver. Transfer
  // its exact directions onto the approved skinned mesh, after shared clip mixing.
  const carry=new T.Group();
  palm.add(carry);
  carry.position.copy(rig.RightHandMiddle1.position).multiplyScalar(.72);
  // Both neck amulets and their full cords are part of the weighted GLB.
  // The following charm is separate, and appears only when handled.
  const adornments=new Set();
  scene.traverse(o=>{if(o.isMesh){for(const m of [].concat(o.material??[]))
    if(m.name.startsWith('Walt - '))adornments.add(m.name);}});
  const chestFit=adornments.size>=2;
  const amulet=new T.Mesh(held.geometry,held.material);
  amulet.scale.set(.032,.041,.039);carry.add(amulet);
  // The near edge of the loop meets the hand instead of floating at a world offset.
  let directCount=0,pelvis=0;
  function sync(motion,dt=1/60,plantFeet=false){
    sharedCombat?.restoreBrace?.();staff.resetPose();
    stairGait.restore();
    for(const [name,q] of bind)rig[name].quaternion.copy(q);
    rig.Hips.position.copy(hipsRest);scene.position.y=0;directCount=0;
    body.updateWorldMatrix(true,true);
    limbs.forEach(([a,b,from,to],i)=>{
      if(to)v.copy(to.getWorldPosition(v)).sub(from.getWorldPosition(u)).normalize();
      else v.set(0,0,from===feet[0]||from===feet[1]?1:0).add(new T.Vector3(0,from===feet[0]||from===feet[1]?0:-1,0)).applyQuaternion(from.getWorldQuaternion(rot)).normalize();
      a.parent.getWorldQuaternion(rot).invert();
      axis.copy(rest[i].direction).applyQuaternion(rest[i].q);
      local.setFromUnitVectors(axis,v.applyQuaternion(rot));
      a.quaternion.copy(rest[i].q).premultiply(local);
      a.updateWorldMatrix(false,true);
    });
    rig.Head.quaternion.copy(headQ).multiply(head.quaternion);
    if(motion?.rig&&motion.rest){
      for(const [name,base] of bind){
        const source=motion.rig.get(name),origin=motion.rest.get(name);
        if(!source||!origin)continue;
        // Apply the real animation relative to each skeleton’s authored bind;
        // preserve Walt’s own limb lengths, weights, clothes and hand socket.
        local.copy(base).multiply(origin.inv).multiply(source.quaternion).normalize();
        rig[name].quaternion.slerp(local,motion.weight);directCount++;
      }
      const donorHips=motion.rig.get('Hips'),hipBind=motion.rest.get('Hips');
      if(motion.fall){
        if(donorHips&&hipBind)rig.Hips.position.y+=(donorHips.position.y-hipBind.position.y)*hipsRest.y/Math.max(.3,hipBind.position.y);
        pelvis=0;scene.updateWorldMatrix(true,true);amulet.visible=held.visible&&!staff.ready();held.layers.disableAll();
        return;
      }
      if(donorHips&&hipBind)rig.Hips.position.y+=T.MathUtils.clamp(donorHips.position.y-hipBind.position.y,-.11,.13)*motion.weight;
      scene.updateWorldMatrix(true,true);
      const sole=['Right','Left'].map(side=>{
        const foot=rig[side+'Foot'].getWorldPosition(u),toe=rig[side+'ToeBase'].getWorldPosition(v);
        const nearest=foot.y<toe.y?foot:toe;
        const slope=motion.grade*((nearest.x-body.parent.position.x)*Math.sin(body.parent.rotation.y)
          +(nearest.z-body.parent.position.z)*Math.cos(body.parent.rotation.y));
        return nearest.y-body.parent.position.y-slope-.032;
      });
      const lowest=Math.min(...sole),wanted=T.MathUtils.clamp(.018-lowest,-.12,.18);
      pelvis+=(wanted-pelvis)*(1-Math.exp(-dt*18));
      scene.position.y=motion.stairSupport?0:Math.max(pelvis,wanted>0?wanted-.028:-.12)*motion.weight;
      scene.updateWorldMatrix(true,true);
    }else pelvis=0;
    if(plantFeet&&!motion?.fall&&!motion?.stairSupport){
      const sceneQ=scene.getWorldQuaternion(new T.Quaternion());
      for(const f of feetRest){
        f.foot.parent.getWorldQuaternion(rot).invert();
        f.foot.quaternion.copy(rot.multiply(sceneQ).multiply(f.orientation));
        f.toe.quaternion.copy(f.toeRest);
        f.foot.updateWorldMatrix(false,true);
      }
      // Stationary crafting/waiting is the original flat shoe rest, not a
      // horizontal ankle-to-toe direction. Cancel visual driver bob at contact.
      scene.position.y+=soles.correction()-body.position.y-scene.position.y;
    }
    stairGait.apply(dt,{support:motion?.stairSupport,speed:motion?.speed});
    amulet.visible=held.visible&&!staff.ready();
    
    // The driver's original charm remains a pose reference, not a second model.
    held.layers.disableAll();
  }
  function getSpellSocket(out,side='Right'){
    if(side==='Left'&&rig.LeftHand){rig.LeftHand.getWorldPosition(out);return rig.LeftHandIndex1?out.lerp(rig.LeftHandIndex1.getWorldPosition(new T.Vector3()),.72):out;}
    // Read the same weighted, visible right hand carrying the charm, not a
    // hard-coded NPC position or the invisible motion donor's hand.
    return carry.getWorldPosition(out);
  }
  return {sync,equipStaff:staff.equip,staffReady:staff.ready,poseStaff:staff.pose,getStaffMuzzle:staff.getMuzzle,sampleCombat:(mode,age)=>{const applied=sharedCombat?.sample(mode,age,{staff:staff.ready()})??false;if(applied&&['ha-wi','a-max','quake-balance'].includes(mode)){scene.position.y=soles.correction(.65)-body.position.y;scene.updateWorldMatrix(true,true);}return applied;},show:value=>{scene.visible=value;},getSpellSocket,snapshot:()=>({visible:scene.visible,grip:amulet.visible,offset:carry.position.length(),chestFit,directCount,stair:stairGait.snapshot(),source:'Ara The Basketball Player, 16 years'})};
}
