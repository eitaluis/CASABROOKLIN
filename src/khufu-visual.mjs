import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const KHUFU_PACE=.49;
const assetUrl=new URL('../assets/models/khufu/khufu-private-v2.glb',import.meta.url);
const clips={idle:'Khufu_idle_test',walk:'Khufu_walk_grounded'};

export async function loadKhufuVisual(THREE,parent,loader=new GLTFLoader()){
 const gltf=await loader.loadAsync(assetUrl.href);
 const animal=gltf.scene;
 const idle=gltf.animations.find(c=>c.name===clips.idle),walk=gltf.animations.find(c=>c.name===clips.walk);
 let skin=false;animal.traverse(o=>{if(o.isSkinnedMesh){skin=true;o.frustumCulled=false;}});
 if(!skin||!idle||!walk)throw Error('Malha animada ou clips da prévia não encontrados.');
 const axis=new THREE.Group();axis.name='Khufu visual pilot';axis.add(animal);parent.add(axis);
 const mixer=new THREE.AnimationMixer(animal);
 const wait=mixer.clipAction(idle).play();
 const move=mixer.clipAction(walk).play();
 move.enabled=true;move.setEffectiveWeight(0);move.paused=true;
 let blend=0, turned=false;
 function update(dt,state,distance){
  dt=Math.min(Math.max(dt,0),.10);
  const target=distance>1e-5&&dt>0?1:0;
  blend=THREE.MathUtils.damp(blend,target,13,dt);
  if(turned)axis.rotation.y+=Math.atan2(Math.sin(state.heading-axis.rotation.y),Math.cos(state.heading-axis.rotation.y))
   *(1-Math.exp(-14*dt));
  else {axis.rotation.y=state.heading;turned=true;}
  // Advance the walk by distance, not game time. This avoids pedaling against a door or live player.
  const phase=move.time=(move.time+Math.max(0,distance)/.368*walk.duration)%walk.duration;
  wait.setEffectiveWeight(1-blend);
  move.setEffectiveWeight(blend);
  const sample=phase/walk.duration*(floor.length-1);
  const i=Math.floor(sample);
  const sole=THREE.MathUtils.lerp(floor[i],floor[Math.min(i+1,floor.length-1)],sample-i);
  axis.position.y=-sole*blend;
  mixer.update(dt);
 }
 return {update,pace:KHUFU_PACE};
}

// Minimum evaluated sole-height per walk frame, sampled in Blender.
const floor=[-0.00044,-0.00058,-0.0006,-0.00059,-0.00055,0.00292,0.00998,0.01914,0.02373,0.02366,0.02361,0.02358,0.02358,0.02355,0.02354,0.02355,0.01675,0.01145,0.00802,0.00503,0.00194,0.00042,-9e-05,-5e-05,3e-05,0.00025,0.00026,0.00011,7e-05,-0.00019,-0.00039,-0.00044,-0.00044];
