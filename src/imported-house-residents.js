// Approved, resident-specific 3D pilot. Existing schedules, dialogue and props
// remain authoritative. No GLB is requested or shown in training.
const PILOT = {
  Mina:{room:'library',file:'mina.glb',height:1.22},
  Sami:{room:'hall',file:'child-02.glb',height:1.25},
};
const RIG = {
  head:['head'],
  lUpper:['lupperarm','leftupperarm','leftarm'], rUpper:['rupperarm','rightupperarm','rightarm'],
  lElbow:['lforearm','leftforearm','leftlowerarm'], rElbow:['rforearm','rightforearm','rightlowerarm'],
  lHand:['lhand','lefthand'], rHand:['rhand','righthand'],
  lHip:['lthigh','leftupleg','leftupperleg'], rHip:['rthigh','rightupleg','rightupperleg'],
  lKnee:['lcalf','leftleg','leftlowerleg'], rKnee:['rcalf','rightleg','rightlowerleg'],
  lFoot:['lfoot','leftfoot'], rFoot:['rfoot','rightfoot'],
  lToe:['ltoe0','lefttoebase','lefttoes'], rToe:['rtoe0','righttoebase','righttoes'],
};
const keyOf=name=>name.toLowerCase().replace(/[^a-z]/g,'').replace(/^(bip|mixamorig|armature)+/,'');

export function createImportedResidents(THREE, isTouchDevice, {assetFetch, loaderFactory} = {}){
  const enabled=!!loaderFactory||typeof window!=='undefined';
  const entries=new Map();
  let inFlight=false, loader=null;
  const V=()=>new THREE.Vector3(), Q=()=>new THREE.Quaternion();
  const p=V(), at=V(), end=V(), goal=V(), old=V(), forward=V();
  const worldQ=Q(), parentQ=Q(), delta=Q(), headQ=Q();
  const axisX=new THREE.Vector3(1,0,0);
  const load=assetFetch||(async url=>{
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),8500);
    try{
      const response=await fetch(url,{signal:ctrl.signal});
      const content=response.ok?await response.arrayBuffer():null;
      return {ok:response.ok,status:response.status,arrayBuffer:()=>content};
    }finally{clearTimeout(timer);}
  });

  function dispose(model){
    model?.traverse(o=>{
      o.geometry?.dispose?.();
      for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        if(!m)continue;
        for(const value of Object.values(m))if(value?.isTexture)value.dispose();
        m.dispose?.();
      }
    });
  }
  async function request(name,entry){
    inFlight=true;entry.state='loading';
    const spec=PILOT[name];
    let model;
    try{
      if(!loader){
        if(loaderFactory)loader=await loaderFactory();
        else {
          const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
          loader=new GLTFLoader();
        }
      }
      const url=new URL('../assets/models/house-npcs/'+spec.file+'?v=rocketbox-pilot-20261211a',import.meta.url);
      const response=await load(url);
      if(!response.ok)throw Error('GLB HTTP '+response.status);
      const {scene}=await loader.parseAsync(await response.arrayBuffer(),new URL('.',url).href);
      if(!scene)throw Error('missing scene');
      model=scene;
      const byName=new Map();
      let skinCount=0;
      model.traverse(o=>{
        if(o.isBone)byName.set(keyOf(o.name),o);
        if(o.isSkinnedMesh){
          const a=o.geometry?.attributes;
          if(!a?.position?.count||!a.skinWeight||!a.skinIndex||!o.skeleton?.bones?.length)return;
          skinCount++;
          o.castShadow=false;o.receiveShadow=false;
          o.frustumCulled=false; // wrapper is gated by the existing room/distance profiles
        }
      });
      const bones={};
      for(const [id,aliases] of Object.entries(RIG)){
        bones[id]=aliases.map(alias=>byName.get(alias)).find(Boolean);
      }
      if(!skinCount||['lUpper','rUpper','lElbow','rElbow','lHand','rHand','lHip','rHip','lKnee','rKnee','lFoot','rFoot'].some(id=>!bones[id])){
        throw Error('invalid skinned humanoid rig');
      }
      // Baked FBX exports are normalized to standing on y=0 and face +Z.
      const group=new THREE.Group();group.name='NPC GLB · '+name;group.visible=false;group.add(model);
      entry.group=group;entry.bones=bones;
      entry.rest=[...new Set(Object.values(bones).filter(Boolean))].map(b=>[b,b.quaternion.clone()]);
      entry.state='ready';
    }catch(error){
      dispose(model);
      entry.state='fallback';
      console.warn('[Moradores] Sem modelo 3D para '+name+'; visual existente mantido.',error.message);
    }finally{inFlight=false;}
  }

  function aim(group,bone,next,x,y,z){
    if(!bone||!next)return;
    bone.getWorldPosition(at);next.getWorldPosition(end);
    old.subVectors(end,at);
    goal.set(x,y,z);group.localToWorld(goal);forward.subVectors(goal,at);
    if(old.lengthSq()<1e-8||forward.lengthSq()<1e-8)return;
    delta.setFromUnitVectors(old.normalize(),forward.normalize());
    bone.getWorldQuaternion(worldQ);
    bone.parent.getWorldQuaternion(parentQ);
    bone.quaternion.copy(parentQ.invert().multiply(delta).multiply(worldQ));
    bone.updateWorldMatrix(false,true);
  }
  function toeAim(group,foot,toe){
    if(!foot||!toe)return;
    foot.getWorldPosition(p);
    group.worldToLocal(p);
    aim(group,foot,toe,p.x,p.y-.015,p.z+.10);
  }
  function draw(room,n,pose){
    if(!enabled)return false;
    const spec=PILOT[n.name];
    if(!spec||spec.room!==n.zone||!['read','walk','listen','talk'].includes(n.activity))return false;
    const distance=pose.distance;
    if(distance>(isTouchDevice?13:17))return false;
    let entry=entries.get(n.name);
    if(!entry){
      entry={state:'idle',seen:false};
      entries.set(n.name,entry);
    }
    if(entry.state==='idle'&&!inFlight)void request(n.name,entry);
    if(entry.state!=='ready')return false;
    entry.seen=true;
    const group=entry.group,b=entry.bones,h=spec.height,t=pose.time;
    if(group.parent!==room.group)room.group.add(group);
    group.visible=true;
    const walking=n.activity==='walk',reading=n.activity==='read',talk=n.activity==='talk';
    const phase=t*(walking?6.5:1.6),swing=walking?Math.sin(phase):0;
    group.position.set(pose.x,pose.y+(walking?Math.abs(swing)*.028:Math.sin(phase)*.004),pose.z);
    group.rotation.y=pose.yaw;
    for(const [joint,q] of entry.rest)joint.quaternion.copy(q);
    group.updateWorldMatrix(true,true);
    for(const side of ['l','r']){
      const sign=side==='l'?1:-1,step=swing*sign;
      const knee=b[side+'Knee'],foot=b[side+'Foot'];
      knee.getWorldPosition(p);group.worldToLocal(p);
      const kneeY=p.y;
      aim(group,b[side+'Hip'],knee,p.x,kneeY+Math.max(0,step)*.035,step*.088);
      foot.getWorldPosition(p);group.worldToLocal(p);
      aim(group,knee,foot,p.x,Math.max(.045,p.y+Math.max(0,step)*.029),step*.16);
      toeAim(group,foot,b[side+'Toe']);
      const elbow=b[side+'Elbow'],hand=b[side+'Hand'];
      if(reading){
        const trace=(.5-.5*Math.cos(t*1.9)),row=.5+.5*Math.sin(t*.89);
        const line=.041-.085*row;
        aim(group,b[side+'Upper'],elbow,sign*.18,h*.58,.095);
        if(side==='r')aim(group,elbow,hand,-.067+.137*trace,pose.paperY+line*.645,pose.paperZ-line*.490);
        else aim(group,elbow,hand,.127,pose.paperY-.015,pose.paperZ-.004);
      }else{
        const gesture=talk&&side==='r'?(.5+.5*Math.sin(phase))*h*.13:0;
        aim(group,b[side+'Upper'],elbow,sign*.155,h*.67+gesture*.25,-step*.055);
        aim(group,elbow,hand,sign*.138,h*.48+gesture,-step*.12+gesture*.48);
      }
    }
    if(b.head&&reading){
      // Apply a visual nod around the actor’s lateral axis, not the FBX bone's arbitrary local axes.
      group.getWorldQuaternion(worldQ);
      forward.copy(axisX).applyQuaternion(worldQ);
      headQ.setFromAxisAngle(forward,.14+Math.sin(t*.87)*.045);
      b.head.getWorldQuaternion(worldQ);
      b.head.parent.getWorldQuaternion(parentQ);
      b.head.quaternion.copy(parentQ.invert().multiply(headQ).multiply(worldQ));
    }
    return true;
  }
  function begin(){for(const entry of entries.values())entry.seen=false;}
  function endFrame(){
    for(const entry of entries.values())if(entry.group&&!entry.seen)entry.group.visible=false;
  }
  function status(){
    return {loaded:[...entries].filter(([,e])=>e.state==='ready').map(([n])=>n),
      active:[...entries].filter(([,e])=>e.group?.visible&&e.seen).map(([n])=>n),
      fallback:[...entries].filter(([,e])=>e.state==='fallback').map(([n])=>n)};
  }
  return {draw,begin,endFrame,status};
}
