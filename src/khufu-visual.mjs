import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const KHUFU_PACE=.49;
const assetUrl=new URL('../assets/models/khufu/khufu-private-v2.glb?v=khufu-moves-20261217a',import.meta.url);
const clips={idle:'Khufu_idle_test',walk:'Khufu_walk_grounded',run:'Khufu_run_trot'};

export async function loadKhufuVisual(THREE,parent,loader=new GLTFLoader()){
 const gltf=await loader.loadAsync(assetUrl.href);
 const animal=gltf.scene;
 const idle=gltf.animations.find(c=>c.name===clips.idle),walk=gltf.animations.find(c=>c.name===clips.walk);
 const run=gltf.animations.find(c=>c.name===clips.run);
 let skin=false;animal.traverse(o=>{if(o.isSkinnedMesh){skin=true;o.frustumCulled=false;}});
 if(!skin||!idle||!walk)throw Error('Malha animada ou clips da prévia não encontrados.');
 const axis=new THREE.Group();axis.name='Khufu visual pilot';axis.add(animal);parent.add(axis);
 const mixer=new THREE.AnimationMixer(animal);
 const wait=mixer.clipAction(idle).play();
 const move=mixer.clipAction(walk).play();
 const trot=run?mixer.clipAction(run).play():null;
 if(trot){trot.setEffectiveWeight(0);trot.paused=true;}
 const head=animal.getObjectByName('Head');
 const pitchAxis=new THREE.Vector3(),yawAxis=new THREE.Vector3(),parQ=new THREE.Quaternion(),q=new THREE.Quaternion();
 move.enabled=true;move.setEffectiveWeight(0);move.paused=true;
 let blend=0,turned=false,running=0;
 function update(dt,state,distance,react={}){
  dt=Math.min(Math.max(dt,0),.10);
  const target=distance>1e-5&&dt>0?1:0;
  blend=THREE.MathUtils.damp(blend,target,13,dt);
  if(turned)axis.rotation.y+=Math.atan2(Math.sin(state.heading-axis.rotation.y),Math.cos(state.heading-axis.rotation.y))
   *(1-Math.exp(-14*dt));
  else {axis.rotation.y=state.heading;turned=true;}
  // Advance the walk by distance, not game time. This avoids pedaling against a door or live player.
  const phase=move.time=(move.time+Math.max(0,distance)/.368*walk.duration)%walk.duration;
  const demand=trot?THREE.MathUtils.smoothstep(react.pace??.49,.58,.99):0;
  running=THREE.MathUtils.damp(running,demand,13,dt);
  if(trot)trot.time=(trot.time+Math.max(0,distance)/.419*run.duration)%run.duration;
  wait.setEffectiveWeight(1-blend);
  move.setEffectiveWeight(blend*(1-running));
  if(trot)trot.setEffectiveWeight(blend*running);
  const sample=phase/walk.duration*(floor.length-1);
  const i=Math.floor(sample);
  const sole=THREE.MathUtils.lerp(floor[i],floor[Math.min(i+1,floor.length-1)],sample-i);
  const trotSample=trot?trot.time/run.duration*(runFloor.length-1):0;
  const ri=Math.floor(trotSample);
  const trotSole=THREE.MathUtils.lerp(runFloor[ri],runFloor[Math.min(ri+1,runFloor.length-1)],trotSample-ri);
  axis.position.y=-THREE.MathUtils.lerp(sole,trotSole,running)*blend+(react.hop??0)-(react.anticipation??0);
  axis.rotation.x=(react.anticipation??0)*2.0-(react.hop??0)*.29;
  mixer.update(dt);
  if(head&&react.look>.001){
   head.parent?.getWorldQuaternion(parQ).invert();
   pitchAxis.set(Math.cos(axis.rotation.y),0,-Math.sin(axis.rotation.y)).applyQuaternion(parQ);
   yawAxis.set(0,1,0).applyQuaternion(parQ);
   head.quaternion.premultiply(q.setFromAxisAngle(pitchAxis,-react.look*.40));
   head.quaternion.premultiply(q.setFromAxisAngle(yawAxis,(react.lookYaw??0)*react.look*.74));
  }
 }
 return {update,pace:KHUFU_PACE};
}

// Minimum evaluated sole-height per walk frame, sampled in Blender.
const floor=[-0.00044,-0.00058,-0.0006,-0.00059,-0.00055,0.00292,0.00998,0.01914,0.02373,0.02366,0.02361,0.02358,0.02358,0.02355,0.02354,0.02355,0.01675,0.01145,0.00802,0.00503,0.00194,0.00042,-9e-05,-5e-05,3e-05,0.00025,0.00026,0.00011,7e-05,-0.00019,-0.00039,-0.00044,-0.00044];

const runFloor=[0.00305,0.02061,0.02465,0.02436,0.02411,0.02392,0.02379,0.02372,0.0237,0.02374,0.02386,0.02862,0.0257,0.02563,0.02551,0.0184,0.0085,0.00174,0.00011,0.00074,0.00262,0.00513,0.00528,0.0037,0.00305];
