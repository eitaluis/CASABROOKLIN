import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export async function attachWaltAppearance(T, visual){
  const {body,head,arms,legs,feet,held,cuffs}=visual;
  const {scene}=await new GLTFLoader().loadAsync(new URL('../assets/models/house-npcs/walt.glb?v=walt-casual-06-20261215',import.meta.url).href);
  scene.name="Walt · Ara A"; const rig={};scene.traverse(o=>{if(o.isBone)rig[o.name]=o;if(o.isSkinnedMesh)o.frustumCulled=false;});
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
  const rest=limbs.map(([a,b])=>({q:a.quaternion.clone(),direction:b.position.clone().normalize()}));
  const headQ=rig.Head.quaternion.clone(), palm=rig.RightHand;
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
  function sync(){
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
    amulet.visible=held.visible;
    
    // The driver's original charm remains a pose reference, not a second model.
    held.layers.disableAll();
  }
  function getSpellSocket(out){
    // Read the same weighted, visible right hand carrying the charm, not a
    // hard-coded NPC position or the invisible motion donor's hand.
    return carry.getWorldPosition(out);
  }
  return {sync,getSpellSocket,snapshot:()=>({visible:scene.visible,grip:amulet.visible,offset:carry.position.length(),chestFit,source:'Ara The Basketball Player, 16 years'})};
}
