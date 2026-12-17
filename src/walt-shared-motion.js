import {createCharacter} from './character.js?v=walt-kinemiq-walk-01';

// Existing CC0 Powerlifter rig is invisible: no new body, face or gear.
const SOURCE=new URL('../assets/models/horus-ara-silhouette.glb?v=horus-avatar-c-20261211a',import.meta.url).href;
const WALK_PACK=new URL('../assets/animations/walt-kinemiq.ara-pack.json?v=walt-kinemiq-walk-01',import.meta.url);
export const SHARED_WALT_CLIPS=Object.freeze({walk:'walt-kinemiq/walk_fwd_loop',run:'carter-moves/sprint_loop',carry:'carter-moves/sprint_shield_loop'});
const duelClips=Object.freeze({ready:'fight_idle',guard:'carter-moves/protection_block',cast:'point',throw:'carter-moves/overhandthrow'});
const sides={Right:['RightArm','RightForeArm','RightHand','RightUpLeg','RightLeg','RightFoot','RightToeBase'],
  Left:['LeftArm','LeftForeArm','LeftHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase']};
export function createWaltSharedMotion({THREE:T,scene,visual,load=createCharacter}){
  const root=new T.Group();root.name='Walt · Fonte de movimento invisível';root.visible=false;scene.add(root);
  const {avatar,body,arms,legs,held,feet}=visual;
  const first=new T.Vector3(),v=new T.Vector3(),tmp=new T.Vector3(),down=new T.Vector3(0,-1,0);
  const q=new T.Quaternion(),inv=new T.Quaternion();
  let actor,bones,mixer,actions,duelActions,blend=0,duelBlend=0,pelvis=0;
  const data={status:'waiting',mode:null,clipName:null,weights:{},error:null,
    tested:Object.fromEntries(Object.keys(SHARED_WALT_CLIPS).map(id=>[id,{frames:0,minimumFoot:null,maximumFoot:null,maxGrip:0}]))};
  async function setup(){
    if(data.status!=='waiting')return;
    data.status='loading';
    try{
      let walkPack=null;
      try {
        const response=await fetch(WALK_PACK,{signal:AbortSignal.timeout(2800)});
        if(response.ok)walkPack=await response.text();
      } catch(error){console.warn('[Caminhada opcional de Walt]',error);}
      actor=await load({scene:root,characterSource:{model:SOURCE,name:'Walt motion rig'},attachCarterAccessories:false,
        characterName:'Walt motion rig',extraMotionPacks:walkPack?[walkPack]:[],extraMotionIds:walkPack?[SHARED_WALT_CLIPS.walk]:[]});
      actor.mixer.stopAllAction();
      const src=actor.ara.scene;
      const ids=[...Object.values(sides).flat(),'WeaponR'];
      const key=n=>String(n).toLowerCase().replace(/[^a-z]/g,'').replace(/^(mixamorig|armature)/,'');
      const rigNodes=new Map();
      src.traverse(node=>{if(node.isBone||key(node.name)==='weaponr')rigNodes.set(key(node.name),node);});
      bones=Object.fromEntries(ids.map(id=>[id,src.getObjectByName(id)||rigNodes.get(key(id))]));
      // With carry:none, Ara may strip the original prop node. Recover the
      // exact vendored glTF socket transform from its original hand parent.
      if(!bones.WeaponR&&bones.RightHand){
        const response=await fetch(SOURCE);
        if(!response.ok)throw Error('Não deu para ler o soquete WeaponR de origem.');
        const bytes=await response.arrayBuffer();
        const len=new DataView(bytes).getUint32(12,true);
        const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)));
        const idx=json.nodes.findIndex(n=>n.name==='WeaponR');
        if(idx<0||!json.nodes.find(n=>n.name==='RightHand')?.children?.includes(idx))throw Error('Soquete WeaponR sem mão no GLB original.');
        const node=json.nodes[idx],socket=new T.Object3D();
        socket.name='WeaponR · encaixe original sem adereço';
        socket.position.fromArray(node.translation);socket.quaternion.fromArray(node.rotation);
        bones.RightHand.add(socket);bones.WeaponR=socket;
      }
      const missing=ids.filter(id=>!bones[id]);
      if(missing.length)throw Error('Juntas faltando: '+missing.join(', '));
      mixer=new T.AnimationMixer(src);
      const clips=Object.fromEntries(Object.entries(SHARED_WALT_CLIPS).map(([k,id])=>[k,actor.ara.clip(id)||(k==='walk'?actor.ara.clip('walk'):null)]));
      if(Object.values(clips).some(c=>!c?.tracks?.length||!c.duration))throw Error('Clipes compartilhados indisponíveis neste rig.');
      actions=Object.fromEntries(Object.entries(clips).map(([k,clip])=>[k,mixer.clipAction(clip).setEffectiveWeight(0).play()]));
      data.clips=Object.fromEntries(Object.entries(clips).map(([k,c])=>[k,{id:k==='walk'&&!actor.ara.clip(SHARED_WALT_CLIPS.walk)?'walk':SHARED_WALT_CLIPS[k],tracks:c.tracks.length,duration:c.duration}]));
      const duelLoaded=Object.fromEntries(Object.entries(duelClips).map(([k,id])=>[k,actor.ara.clip(id)]).filter(([,c])=>c?.tracks?.length&&c.duration));
      duelActions=Object.fromEntries(Object.entries(duelLoaded).map(([k,clip])=>{
        const action=mixer.clipAction(clip).setEffectiveWeight(0).play();
        if(k!=='ready')action.paused=true;
        return [k,action];
      }));
      data.duelClips=Object.fromEntries(Object.entries(duelLoaded).map(([k,c])=>[k,{id:duelClips[k],tracks:c.tracks.length,duration:c.duration}]));
      data.status='ready';
    }catch(error){
      actor?.dispose?.();data.status='fallback';data.error=String(error?.message??error);
      console.warn('[Locomoção do Walt]',error);
    }
  }
  function direction(a,b){return b.getWorldPosition(v).sub(a.getWorldPosition(first)).normalize();}
  function aim(node,a,b,axis){
    const d=direction(a,b);
    node.parent.getWorldQuaternion(inv).invert();
    q.setFromUnitVectors(axis,d.applyQuaternion(inv));
    node.quaternion.slerp(q,blend);node.updateWorldMatrix(false,true);
  }
  function animateDuel(dt,mode,progress){
    const action=duelActions[mode];
    if(!action){
      // No donor guard/point is not allowed to take away the visible fallback.
      duelBlend=0;
      data.mode=mode;data.clipName=null;
      return;
    }
    blend=0;duelBlend=Math.min(.88,duelBlend+dt*8);
    const previous=Object.values(actions);
    for(const a of previous)a.setEffectiveWeight(0);
    for(const [k,a] of Object.entries(duelActions)){
      a.setEffectiveWeight(Number(k===mode));
      if(k===mode&&k!=='ready'){
        const sample=k==='throw'?.03+.43*T.MathUtils.clamp(progress,0,1):k==='guard'?.20+.42*T.MathUtils.smoothstep(progress,0,.5):.18+.53*T.MathUtils.smoothstep(progress,0,.8);
        a.time=a.getClip().duration*sample;
      }
    }
    actor.model.position.copy(avatar.position);
    actor.model.rotation.y=avatar.rotation.y+Math.PI;
    mixer.update(dt);actor.model.updateWorldMatrix(true,true);
    const saved=blend;
    // Keep the procedural arena stance planted and preserve a clear fallback
    // silhouette under the real Carter arm directions.
    blend=duelBlend*(mode==='guard'?.53:mode==='cast'?.55:mode==='throw'?.92:.72);
    for(const [side,i] of [['Right',0],['Left',1]]){
      const [upper,fore,hand]=sides[side].map(k=>bones[k]);
      aim(arms[i],upper,fore,down);
      aim(arms[i].userData.lower,fore,hand,down);
    }
    blend=saved;
    data.mode=mode;data.clipName=duelClips[mode];
  }
  function update(dt,{moving,pace,carrying,speed,track,grade=0,duelMode,duelProgress=0}={}){
    if((track||duelMode)&&data.status==='waiting')void setup();
    data.mode=data.clipName=null;
    if(data.status==='ready'&&duelMode){animateDuel(dt,duelMode,duelProgress);return;}
    duelBlend=0;
    if(duelActions)for(const action of Object.values(duelActions))action.setEffectiveWeight(0);
    if(data.status!=='ready'||!track||!moving||!['walk','run'].includes(pace)){
      blend=Math.max(0,blend-dt*8);pelvis*=Math.exp(-13*dt);return;
    }
    const uphill=Math.abs(grade)>.12;
    const mode=pace==='walk'||uphill?'walk':carrying?'carry':'run';
    blend=Math.min(.96,blend+dt*9);
    actor.model.position.copy(avatar.position);
    // Walt faces local +Z; the source Ara root faces -Z.
    actor.model.rotation.y=avatar.rotation.y+Math.PI;
    for(const [name,a] of Object.entries(actions)){
      a.setEffectiveWeight(T.MathUtils.lerp(a.getEffectiveWeight(),Number(name===mode),Math.min(dt*14,1)));
      a.setEffectiveTimeScale(T.MathUtils.clamp((speed||1.64)/(mode==='walk'?1.64:3.65),.56,1.28));
      data.weights[name]=+a.getEffectiveWeight().toFixed(4);
    }
    mixer.update(dt);actor.model.updateWorldMatrix(true,true);
    for(const [side,i] of [['Right',0],['Left',1]]){
      const [a,b,c,d,e,f,g]=sides[side].map(k=>bones[k]);
      aim(arms[i],a,b,down);aim(arms[i].userData.lower,b,c,down);
      aim(legs[i],d,e,down);aim(legs[i].userData.lower,e,f,down);
      aim(feet[i],f,g,tmp.set(0,0,1));
    }
    if(carrying){
      const socket=bones.WeaponR;
      socket.getWorldPosition(v).sub(bones.RightHand.getWorldPosition(first)).clampLength(0,.043);
      held.parent.getWorldQuaternion(inv).invert();
      held.position.copy(v.applyQuaternion(inv)).add(tmp.set(0,-.233,.021));
      socket.getWorldQuaternion(q);held.parent.getWorldQuaternion(inv).invert();
      held.quaternion.slerp(inv.multiply(q),blend);
    }
    // Preserve the visible shoe's own scale rather than donor limbs/root motion.
    const floorBias=foot=>grade*((foot.x-avatar.position.x)*Math.sin(avatar.rotation.y)+(foot.z-avatar.position.z)*Math.cos(avatar.rotation.y));
    const low=()=>Math.min(...feet.map(f=>{
      const shoe=f.localToWorld(new T.Vector3(0,-.077,.085));return shoe.y-avatar.position.y-floorBias(shoe);
    }));
    avatar.updateWorldMatrix(true,true);
    let clearance=low();
    const highestSupport=mode==='walk'?.041:.126;
    const target=T.MathUtils.clamp(clearance,.016,highestSupport);
    const needed=T.MathUtils.clamp(target-clearance,-.16,.24);
    pelvis+=(needed-pelvis)*(1-Math.exp(-19*dt));
    body.position.y+=Math.max(pelvis,needed>0?needed-.010:-.16);
    avatar.updateWorldMatrix(true,true);clearance=low();
    const stats=data.tested[mode];
    if(data.weights[mode]>.8){
      stats.frames++;
      stats.minimumFoot=+Math.min(stats.minimumFoot??Infinity,clearance).toFixed(4);
      stats.maximumFoot=+Math.max(stats.maximumFoot??-Infinity,clearance).toFixed(4);
      if(carrying){
        const point=held.parent.localToWorld(tmp.set(0,-.233,.021));
        stats.maxGrip=+Math.max(stats.maxGrip,held.getWorldPosition(first).distanceTo(point)).toFixed(4);
      }
    }
    data.mode=mode;data.clipName=data.clips[mode].id;data.terrain=uphill?'stairs':'level';
  }
  return {setup,update,ready:()=>data.status==='ready',snapshot:()=>structuredClone(data)};
}
