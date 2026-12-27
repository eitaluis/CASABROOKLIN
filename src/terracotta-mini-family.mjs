import {bindTerracottaGait,loadTerracottaGait} from './terracotta-gait-study.mjs?v=approved-20261227-01';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {widenMiniShabti} from './shabti-mini-proportions.mjs?v=approved-20261227-01';
import {loadShabtiWarriorSource} from './training-shabti-terracotta.mjs?v=approved-20261227-01';
const file=new URL('../assets/models/ritual-shabti-terracotta-mini.glb?v=ritual-shabti-closed-01',import.meta.url);
let pending;
export const TERRACOTTA_ID='Malha de terracota do shabti combatente';
export function loadTerracottaMini(){
 return pending??=new GLTFLoader().loadAsync(file.href).then(({scene})=>scene)
   .catch(e=>{pending=null;throw e;});
}
function ground(T,model,height){
 model.updateMatrixWorld(true);
 let box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
 if(size.y>.0001)model.scale.multiplyScalar(height/size.y);
 model.updateMatrixWorld(true);
 box=new T.Box3().setFromObject(model);
 const middle=box.getCenter(new T.Vector3());
 model.position.sub(new T.Vector3(middle.x,box.min.y,middle.z));
 return model;
}
export function placeTerracottaMini(T,source,height,{wide=true,shadow=false}={}){
 const model=source.clone(true);
 model.name='Shabti de terracota · miniatura nativa';
 model.userData.terracottaId=TERRACOTTA_ID;
 if(wide)widenMiniShabti(model.scale);
 ground(T,model,height);
 model.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=shadow;}});
 return model;
}
export function loadTerracottaServiceRig(T,height){
 return loadShabtiWarriorSource().then(source=>{
   const model=clone(source.scene);
   ground(T,model,height);model.name='Pequeno servo · rig nativo da terracota';
   model.userData.terracottaId=TERRACOTTA_ID;
   model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false;}});
   const mixer=new T.AnimationMixer(model);
   const walk=source.animations.find(c=>c.name==='walk_formal_loop');
   const idle=source.animations.find(c=>c.name==='sword_idle');
   const actions={walk:walk&&mixer.clipAction(walk),idle:idle&&mixer.clipAction(idle)};
   let current,action,gait;
   void loadTerracottaGait().then(data=>{gait=bindTerracottaGait(T,model,data);model.userData.gaitReady=!!gait;}).catch(error=>{model.userData.gaitError=String(error?.message??error);console.warn('[gait terracota]',error);});
   return {model,step(dt,moving,pace=1,speed=pace){
     if(moving&&gait){
       if(current!=='gait'){mixer.stopAllAction();current='gait';}
       model.userData.gait=gait.step(dt,speed>1.85?'run':'walk',speed,height);return;
     }
     if(current==='gait'){gait.reset();model.userData.gait=null;current=null;}
     const key=moving?'walk':'idle';
     if(key!==current){action?.fadeOut(.12);action=actions[key];action?.reset().fadeIn(.12).play();current=key;}
     if(action)action.timeScale=moving?Math.max(.75,Math.min(1.65,pace)):1;
     mixer.update(dt);
   }};
 });
}
