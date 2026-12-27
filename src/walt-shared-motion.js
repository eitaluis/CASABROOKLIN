import {NPC_JUMP_CLIPS} from './npc-combat-jump.mjs?v=approved-20261227-01';
import {HAWI_ACTION} from './hawi-combo.mjs?v=approved-20261227-01';
import {createCharacter} from './character.js?v=approved-20261227-01';

// Existing CC0 Powerlifter rig is invisible: no new body, face or gear.
const SOURCE=new URL('../assets/models/horus-ara-silhouette.glb?v=horus-avatar-c-20261211a',import.meta.url).href;
export const SHARED_WALT_CLIPS=Object.freeze({idle:'idle',walk:'walk',run:'carter-moves/sprint_loop'});
const duelClips=Object.freeze({victory:'formal-duel/celebration',fall:'hadi-knockdown-c6',hit:'hit_front','hit-stomach':'kinemiq/hit_stomach',ready:'fight_idle',guard:'carter-moves/protection_block',cast:'point',summon:'carter-incantations/spell_cast',throw:'carter-moves/overhandthrow','ha-wi':HAWI_ACTION,...NPC_JUMP_CLIPS});
const sides={Right:['RightArm','RightForeArm','RightHand','RightUpLeg','RightLeg','RightFoot','RightToeBase'],
  Left:['LeftArm','LeftForeArm','LeftHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase']};
export function createWaltSharedMotion({THREE:T,scene,visual,load=createCharacter}){
  const root=new T.Group();root.name='Walt · Fonte de movimento invisível';root.visible=false;scene.add(root);
  const {avatar,body,arms,legs,held,feet}=visual;
  const first=new T.Vector3(),v=new T.Vector3(),tmp=new T.Vector3(),down=new T.Vector3(0,-1,0);
  const q=new T.Quaternion(),inv=new T.Quaternion();
  let actor,bones,mixer,gaitMixer,actions,duelActions,gait,rigPose=null,bindPose=null,blend=0,duelBlend=0,gaitWeight=0;
  const data={status:'waiting',mode:null,clipName:null,weights:{},error:null,
    tested:Object.fromEntries(Object.keys(SHARED_WALT_CLIPS).map(id=>[id,{frames:0,minimumFoot:null,maximumFoot:null,maxGrip:0}]))};
  async function setup(){
    if(data.status!=='waiting')return;
    data.status='loading';
    try{
      actor=await load({scene:root,characterSource:{model:SOURCE,name:'Walt motion rig'},attachCarterAccessories:false,characterName:'Walt motion rig'});
      actor.mixer.stopAllAction();
      const src=actor.ara.scene;
      const ids=[...Object.values(sides).flat(),'WeaponR'];
      rigPose=new Map();src.traverse(o=>{if(o.isBone)rigPose.set(o.name,o);});
      bindPose=new Map(Array.from(rigPose,([k,n])=>[k,{inv:n.quaternion.clone().invert(),position:n.position.clone()}]));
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
      mixer=new T.AnimationMixer(src);gaitMixer=new T.AnimationMixer(src);
      const clips=Object.fromEntries(Object.entries(SHARED_WALT_CLIPS).map(([k,id])=>[k,actor.ara.clip(id)]));
      if(Object.values(clips).some(c=>!c?.tracks?.length||!c.duration))throw Error('Clipes compartilhados indisponíveis neste rig.');
      actions=Object.fromEntries(Object.entries(clips).map(([k,clip])=>[k,gaitMixer.clipAction(clip)]));
      data.clips=Object.fromEntries(Object.entries(clips).map(([k,c])=>[k,{id:SHARED_WALT_CLIPS[k],tracks:c.tracks.length,duration:c.duration}]));
      const duelLoaded=Object.fromEntries(Object.entries(duelClips).map(([k,id])=>[k,k==='fall'?actor.haDiFallClip:k==='victory'?actor.formalCelebrationClip:k==='hit-stomach'?actor.amaxBodyHitClip:actor.ara.clip(id)]).filter(([,c])=>c?.tracks?.length&&c.duration));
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
    if(gait){gait.stop();gaitMixer.stopAllAction();gait=null;}
    for(const [k,a] of Object.entries(duelActions)){
      a.setEffectiveWeight(Number(k===mode));
      if(k===mode&&k!=='ready'){
        const sample=k==='victory'?T.MathUtils.clamp(progress,0,.999):k==='fall'||k==='hit'||k==='hit-stomach'||k==='ha-wi'||NPC_JUMP_CLIPS[k]?T.MathUtils.clamp(progress,0,1):k==='summon'?T.MathUtils.clamp(progress,0,.999):k==='throw'?.03+.43*T.MathUtils.clamp(progress,0,1):k==='guard'?.20+.42*T.MathUtils.smoothstep(progress,0,.5):.18+.53*T.MathUtils.smoothstep(progress,0,.8);
        a.time=a.getClip().duration*sample;
      }
    }
    actor.model.position.copy(avatar.position);
    actor.model.rotation.y=avatar.rotation.y+Math.PI;
    mixer.update(dt);actor.model.updateWorldMatrix(true,true);
    if(mode==='fall'||mode==='hit'||mode==='hit-stomach'||mode==='victory'||mode==='ha-wi'||NPC_JUMP_CLIPS[mode]){data.mode=mode;data.clipName=duelClips[mode];return;}
    const saved=blend;
    // Keep the procedural arena stance planted and preserve a clear fallback
    // silhouette under the real Carter arm directions.
    blend=duelBlend*(mode==='guard'?.53:mode==='summon'?.90:mode==='cast'?.55:mode==='throw'?.92:.72);
    for(const [side,i] of [['Right',0],['Left',1]]){
      const [upper,fore,hand]=sides[side].map(k=>bones[k]);
      aim(arms[i],upper,fore,down);
      aim(arms[i].userData.lower,fore,hand,down);
    }
    blend=saved;
    data.mode=mode;data.clipName=duelClips[mode];
  }
  function update(dt,{moving,pace,carrying,speed,track,grade=0,stairSupport,duelMode,duelProgress=0}={}){
    if((track||duelMode)&&data.status==='waiting')void setup();
    data.mode=data.clipName=null;data.directPose=false;
    if(data.status==='ready'&&duelMode){gaitWeight=0;animateDuel(dt,duelMode,duelProgress);return {rig:rigPose,rest:bindPose,weight:1,stair:false,grade:0,fall:duelMode==='fall'};}
    duelBlend=0;
    if(duelActions)for(const action of Object.values(duelActions))action.setEffectiveWeight(0);
    if(data.status!=='ready'||!track){
      if(gait){gait.stop();gaitMixer.stopAllAction();gait=null;}
      gaitWeight=0;return null;
    }
    const stair=!!stairSupport;
    const mode=!moving?'idle':pace==='walk'||stair?'walk':'run';
    if(!gait){
      if(gait)gait.stop();
      gait=actor.ara.locomotion(gaitMixer,{idle:SHARED_WALT_CLIPS.idle,walk:SHARED_WALT_CLIPS.walk,
        run:SHARED_WALT_CLIPS.run,smoothing:.18});
    }
    gaitWeight+=(1-gaitWeight)*(1-Math.exp(-dt*16));
    const paceSpeed=Math.max(0,speed||0);
    // Actual route speeds stay unchanged; only feed the equivalent animation speed
    // into Carter’s own regular idle/walk/sprint mixer, preserving stride phase.
    gait.speed=mode==='idle'?0:mode==='walk'?gait.walkSpeed*Math.min(1,paceSpeed/(stair?1.38:1.64)):
      gait.runSpeed; // actual sprint action, not a mostly-walk blend at tactical speed
    gaitMixer.update(dt);
    actor.model.updateWorldMatrix(true,true);
    data.weights=Object.fromEntries(Object.entries(actions).map(([id,a])=>[id,a.isRunning()?+a.getEffectiveWeight().toFixed(4):0]));
    data.mode=mode;data.clipName=data.clips[mode].id;data.terrain=stair?'stairs':'level';data.directPose=true;
    data.speed=paceSpeed;data.mixerSpeed=gait.speed;
    if(data.weights[mode]>.80)data.tested[mode].frames++;
    return {rig:rigPose,rest:bindPose,weight:gaitWeight,stair,grade,stairSupport,speed:paceSpeed};
  }
  return {setup,update,ready:()=>data.status==='ready',snapshot:()=>structuredClone(data)};
}
