import {createSummonHitVisual} from './summon-hit-visual.mjs?v=duel-threat-dec26';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {createFlightAssetBuffer,parseFlightAsset} from './flight-asset-buffer.mjs?v=mobile-flight-prefetch-20261226';

// Sadie's independent staff companion. Approved Restore50-derived kite;
// no dependency on Carter's player flight shell or leopard actor.
export const KITE_ASSET=new URL('../assets/models/sadie/sadie-kite-private-preview.glb?v=sadie-kite-20261226a',import.meta.url);
export const GIANT_KITE_WINGSPAN=4.6;
const CREDIT='Peregrine Falcon In Flight, restore50, CC BY 4.0; adapted into Sadie\'s kite';
const MAX_HEALTH=3;
const MAX_SEEK=24;
const MAX_ACTIVE=24;
const NUMBER_STEPS=1/45;
const vulnerableState=new Set(['hunting','hovering','swooping','recoiling']);
const cleanText=m=>typeof m==='string'?m.replace(/leopardo/gi,'milhafre').replace(/Carter/g,'Sadie'):m;

function revealMaterials(root,uniform){
 root?.traverse(n=>{
  if(!n.isMesh)return;
  for(const m of Array.isArray(n.material)?n.material:[n.material]){
   if(!m?.isMeshStandardMaterial||m.userData.giantKiteReveal)continue;
   m.userData.giantKiteReveal=true;
   const original=m.onBeforeCompile,cache=m.customProgramCacheKey();
   m.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer);
    shader.uniforms.kiteReveal=uniform;
    shader.vertexShader='varying vec3 kiteP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkiteP=position;');
    shader.fragmentShader='uniform float kiteReveal; varying vec3 kiteP;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(kiteReveal<.999){
     if(kiteReveal<.001)discard;
     vec3 q=fract(floor(kiteP*74.)*.1031);
     float n=fract((q.x+q.y)*q.z+dot(q,q.yxz+33.33));
     float cut=1.-kiteReveal;
     if(n<cut)discard;
     totalEmissiveRadiance+=(1.-smoothstep(0.,.105,n-cut))*vec3(2.8,1.55,.38);
    }`);
   };
   m.customProgramCacheKey=()=>cache+':giant-kite-reveal-20261226';m.needsUpdate=true;
  }
 });
}
function disposeSource(root){
 const all=new Set();
 root?.traverse(o=>{if(o.geometry)all.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){all.add(m);for(const x of Object.values(m))if(x?.isTexture)all.add(x);}});
 for(const x of all)x.dispose?.();
}

export function createStaffGiantKite({THREE,scene,colliders=[],deferAssets=false,addInteractable=()=>{},removeInteractable=()=>{},
 getTargets=()=>[],targetVisible=()=>true,attackTarget=()=>null,onDuelMotion=()=>null,onPickup=()=>false,onMessage=()=>{},
 assetUrl=KITE_ASSET.href,loadAsset=null}){
 const loader=new GLTFLoader(),buffer=loadAsset?null:createFlightAssetBuffer(assetUrl,{timeoutMs:60000});
 let loading=null,loadState='unloaded',loadError=null,source=null,sourceClips=[],scale=1,disposed=false;
 let state='idle',stateTime=0,elapsed=0,health=0,hitGrace=0,cooldown=0;
 let zone=null,bounds=null,floor=0,duel=false,lastFree=null,heading=new THREE.Vector3(0,0,1);
 let target=null,noTarget=0,flight=null,bird=null,mixer=null,actions={},activeAction=null,staff=null,pickup=null;
 let returnToHand=false,attack=null,misses=0,summonSerial=0,hitVisual=null,bodyCenter=null;
 const reveal={value:0},staffReveal={value:1};const up=new THREE.Vector3(0,1,0);
 const clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
 const message=m=>{if(m)onMessage(cleanText(m));};
 let motes=null;
 function vfx(){
  if(motes)return motes;
  const geometry=new THREE.BufferGeometry(),positions=new Float32Array(24*3);
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  const material=new THREE.PointsMaterial({color:0xffce7d,size:.075,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const obj=new THREE.Points(geometry,material);obj.name='Sadie · metamorfose do cajado';obj.visible=false;obj.frustumCulled=false;scene.add(obj);
  motes={obj,geometry,material,positions};return motes;
 }
 function pulse(at,p,spread){
  const m=vfx();p=clamp(p,0,1);m.obj.visible=p>.015&&p<.995;m.obj.position.copy(at);
  m.material.opacity=Math.sin(Math.PI*p)*.78;
  for(let i=0;i<24;i++){const a=i*2.399963+p*3.4,r=spread*(.18+.82*((i*17)%24)/24)*(.35+p*.65);
   m.positions[i*3]=Math.cos(a)*r;m.positions[i*3+1]=.12+Math.sin(i*1.4)*r*.34+p*.45;m.positions[i*3+2]=Math.sin(a)*r;}
  m.geometry.attributes.position.needsUpdate=true;
 }
 function hideVfx(){if(motes)motes.obj.visible=false;}
 function prepare(retry=false){
  if(disposed||loadState==='loaded')return Promise.resolve(loadState==='loaded');
  if(loading)return loading;if(loadState==='error'&&!retry)return Promise.resolve(false);
  loadState='loading';loadError=null;
  loading=(async()=>{
   let gltf=null;
   try{
    if(loadAsset)gltf=await loadAsset();else{const bytes=await buffer.take();gltf=await parseFlightAsset(()=>loader.parseAsync(bytes,new URL('.',assetUrl).href));}
    if(disposed){disposeSource(gltf?.scene);return false;}
    const root=gltf.scene,clips=gltf.animations??[];
    const names=new Set(clips.map(c=>c.name.toLowerCase()));
    if(!root||!names.has('fly')||!names.has('glide')||!names.has('land'))throw Error('O modelo aprovado não tem Fly, Glide e Land.');
    const bb=new THREE.Box3().setFromObject(root),width=bb.max.x-bb.min.x;
    if(!Number.isFinite(width)||width<.1)throw Error('Malha da ave inválida.');
    scale=GIANT_KITE_WINGSPAN/width;source=root;sourceClips=clips;
    revealMaterials(source,reveal);loadState='loaded';return true;
   }catch(e){if(gltf?.scene&&gltf.scene!==source)disposeSource(gltf.scene);if(!disposed){loadState='error';loadError=e;message('Não foi possível carregar o milhafre. Tente o cajado novamente.');}return false;}
   finally{loading=null;}
  })();
  return loading;
 }
 if(!deferAssets)void prepare();
 function transition(s){state=s;stateTime=0;}
 function pointClear(p,ext=.1,span=.25,ignore=null){
  if(bounds){const [a,b,c,d]=bounds;if(p.x<a+ext||p.x>b-ext||p.z<c+ext||p.z>d-ext)return false;}
  return !colliders.some(c=>c!==ignore&&p.x>c.minX-ext&&p.x<c.maxX+ext&&p.z>c.minZ-ext&&p.z<c.maxZ+ext&&p.y+span>c.minY&&p.y<c.maxY);
 }
 function flat(v){return v.clone().setY(0);}
 function getDirection(v,fallback=heading){const a=flat(v);return a.lengthSq()>.000001?a.normalize():fallback.clone();}
 function setHeading(d){heading.copy(getDirection(d));if(bird)bird.rotation.y=Math.atan2(heading.x,heading.z);}
 // Check the whole wing corridor when moving/turning, rather than only the
 // staff's tiny center. Wings may overlap the opponent's visual mesh but
 // never the solid scenery; physical hit stays at the beak/body, not span.
 function birdClear(p,d=heading){
  if(!pointClear(p,.34,1.05))return false;
  const side=new THREE.Vector3(-d.z,0,d.x);
  for(const x of [-2.12,-1.15,1.15,2.12]){
   const q=p.clone().addScaledVector(side,x);q.y+=.47;
   if(!pointClear(q,.14,.56))return false;
  }
  return true;
 }
 function grounded(p){const q=p.clone();q.y=floor;return q;}
 function court(a,b,probe=false){return duel?onDuelMotion(grounded(a),grounded(b),{probe}):null;}
 function walkSafe(a,b,d,{probe=false,wing=true}={}){
  const len=a.distanceTo(b),steps=Math.max(1,Math.ceil(len/.20));
  let last=a.clone();
  for(let k=1;k<=steps;k++){
   const q=a.clone().lerp(b,k/steps);
   if(wing?!birdClear(q,d):!pointClear(q,.12,.14))return 'wall';
   const wall=court(last,q,probe);
   if(wall==='return'||wall==='wall')return wall;
   last=q;
  }
  return null;
 }
 function play(name,fade=.15){
  const a=actions[name];if(!a||activeAction===a)return;
  a.reset();a.enabled=true;a.setEffectiveWeight(1);a.setEffectiveTimeScale(1);a.setLoop(THREE.LoopRepeat,Infinity);a.play();
  if(activeAction)activeAction.crossFadeTo(a,fade,false);activeAction=a;
 }
 function attach(p){
  if(!source)return false;
  const model=cloneSkeleton(source);bird=new THREE.Group();bird.name='Milhafre gigante do cajado de Sadie';bird.add(model);
  // Uniform outer scale is independent of native skeleton/wing keyframes.
  bird.scale.setScalar(scale);bird.position.copy(p);setHeading(heading);bird.visible=true;
  model.traverse(n=>{if(n.isMesh){n.frustumCulled=false;n.castShadow=true;n.receiveShadow=true;}});
  scene.add(bird);bodyCenter=model.getObjectByName('BirdBody')??null;
  hitVisual=createSummonHitVisual(THREE,{root:bird,model,height:1.02,width:.65,scale:.23,maxHealth:MAX_HEALTH});
  mixer=new THREE.AnimationMixer(model);actions={};
  for(const clip of sourceClips){const k=clip.name.toLowerCase();if(['fly','glide','land'].includes(k))actions[k]=mixer.clipAction(clip);}
  play('fly');return true;
 }
 function discardBird(){
  if(bird){hitVisual?.dispose();hitVisual=null;bodyCenter=null;scene.remove(bird);mixer?.stopAllAction();for(const action of Object.values(actions))action.stop();mixer?.uncacheRoot(bird.children[0]);}
  bird=null;mixer=null;actions={};activeAction=null;target=null;attack=null;
 }
 function removePickup(){if(pickup){removeInteractable(pickup);pickup=null;}}
 function reset(){
  staffReveal.value=1;reveal.value=0;removePickup();discardBird();hideVfx();staff=null;flight=null;zone=null;bounds=null;duel=false;health=0;returnToHand=false;stateTime=0;elapsed=0;target=null;state='idle';
 }
 function finishHand(){
  // The same held item survives the conjuration; restore its dissolve shader
  // before inventory makes it visible, or an equipped staff is invisible.
  staffReveal.value=1;
  if(onPickup()){message('O milhafre voltou à forma de cajado e retornou à mão de Sadie.');reset();return true;}
  transition('returning-to-hand');return false;
 }
 function beginReturn(toHand=false){
  if(state==='idle'||state==='staff-dropped'||state==='returning-to-hand')return false;
  returnToHand=returnToHand||toHand;target=null;attack=null;flight=null;
  if(bird){transition('transforming-back');play('fly');}
  else if(staff){staff.visible=false;transition('returning-to-hand');}
  return true;
 }
 function placePickup(position){
  discardBird();hideVfx();staffReveal.value=1;staff.visible=true;
  staff.position.copy(position).setY(floor+.055);staff.quaternion.setFromUnitVectors(up,heading);staff.updateMatrixWorld(true);
  transition('staff-dropped');
  pickup={name:'Cajado de Sadie no chão',label:'Cajado branco',description:'O milhafre voltou a ser o cajado. Aproxime-se para recolher.',prompt:'E / INTERAGIR · recolher cajado',position:staff.position,radius:1.85,
   onInteract:()=>{
    if(state!=='staff-dropped'||!staff)return null;
    if(!onPickup())return 'Não foi possível recolher o cajado agora.';
    reset();return 'Cajado de Sadie recolhido.';
   }};
  addInteractable(pickup);message('O milhafre voltou a ser o cajado. Aproxime-se para recolhê-lo.');
 }
 function summon({staff:obj,position,forward,zone:where,floor:base,bounds:limit,duel:match=false}={}){
  if(disposed||state!=='idle'||!obj||!position||!forward||!where)return false;
  if(loadState!=='loaded'){void prepare(true);return false;}
  floor=Number.isFinite(base)?base:position.y;zone=where;bounds=limit??null;duel=match;health=MAX_HEALTH;hitGrace=0;cooldown=0;elapsed=0;noTarget=0;misses=0;returnToHand=false;
  setHeading(forward);lastFree=position.clone().setY(floor+.075);
  // Require a plausible large-wing opening before spending energy or throwing.
  const start=obj.position.clone(),launchPad=start.clone().addScaledVector(heading,1.65);launchPad.y=Math.max(floor+.8,start.y+.15);
  let open=false;for(const shift of [0,.6,1.2]){const q=launchPad.clone().addScaledVector(heading,shift);if(birdClear(q,heading)){open=true;break;}}
  if(!open){zone=null;bounds=null;duel=false;health=0;message('É preciso espaço para abrir as asas do milhafre gigante.');return false;}
  summonSerial++;staff=obj;reveal.value=0;staffReveal.value=1;revealMaterials(staff,staffReveal);staff.visible=true;removePickup();
  flight={position:start,velocity:heading.clone().multiplyScalar(5.5).add(new THREE.Vector3(0,2.25,0)),time:0};
  transition('staff-flight');message('Sadie arremessa o cajado branco.');return true;
 }
 function nearest(p){
  const list=getTargets({position:p.clone(),zone,duelSummon:duel})??[];
  let best=null,dist=MAX_SEEK;
  for(const t of list){if(!t||!targetVisible(t))continue;const q=t.state?.group?.position??t.position;if(!q)continue;
   const dd=Math.hypot(q.x-p.x,q.z-p.z);if(dd<dist){dist=dd;best=t;}}
  return best;
 }
 function moveTo(goal,dt,speed=4.8){
  const p=bird.position,d=getDirection(goal.clone().sub(p));
  const flatDistance=Math.hypot(goal.x-p.x,goal.z-p.z),q=p.clone();
  if(birdClear(p,d))setHeading(d);
  else if(flatDistance>.025){misses+=dt;if(misses>2.1)beginReturn(false);return false;}
  if(flatDistance>.025)q.addScaledVector(d,Math.min(flatDistance,speed*dt));
  q.y+=clamp(goal.y-q.y,-2.8*dt,2.8*dt);
  let result=walkSafe(p,q,heading);
  if(result==='return'){beginReturn(true);return false;}
  if(result==='wall'){
   // Sidestep only into free space; no teleport through furniture or shield.
   const right=new THREE.Vector3(-heading.z,0,heading.x);
   for(const sign of [1,-1]){const alt=p.clone().addScaledVector(heading,.25*speed*dt).addScaledVector(right,sign*.88*speed*dt);
    if(walkSafe(p,alt,heading,{probe:true})==null&&walkSafe(p,alt,heading)==null){bird.position.copy(alt);lastFree=grounded(alt);misses=0;return true;}}
   misses+=dt;if(misses>2.1)beginReturn(false);return false;
  }
  bird.position.copy(q);lastFree=grounded(q);misses=0;return true;
 }
 const targetPoint=t=>t?.state?.group?.position??t?.position;
 function startSwoop(t){target=t;attack={hit:false,origin:bird.position.clone(),p:targetPoint(t)?.clone()};transition('swooping');play('fly');}
 function receiveHit({attacker,zone:where,reach,kind='melee'}={}){
  if(!bird||!vulnerableState.has(state)||hitGrace>0||!attacker||where!==zone||!Number.isFinite(reach)||reach<0)return false;
  if((kind==='melee'&&Math.abs(attacker.y-bird.position.y)>1.05)||Math.hypot(attacker.x-bird.position.x,attacker.z-bird.position.z)>reach)return false;
  health=Math.max(0,health-1);hitGrace=.55;hitVisual?.trigger(attacker);if(health<=0){message('O milhafre perdeu a vitalidade. O cajado retorna à mão.');beginReturn(true);}
  else {target=null;attack=null;transition('recoiling');play('glide',.08);message('O milhafre foi atingido · vitalidade '+health+'/'+MAX_HEALTH);}return true;
 }
 function step(dt,player,forward,where){
  if(state==='idle')return;
  if(where!==zone&&state!=='returning-to-hand'){
   if(state==='transforming-back')returnToHand=true;
   else if(state==='staff-dropped'){removePickup();staff.visible=false;transition('returning-to-hand');}
   else beginReturn(true);
  }
  stateTime+=dt;elapsed+=dt;cooldown=Math.max(0,cooldown-dt);hitGrace=Math.max(0,hitGrace-dt);
  if(state==='returning-to-hand'){finishHand();return;}
  if(state==='staff-dropped')return;
  if(state!=='transforming-back')mixer?.update(dt);
  if(bird)hitVisual?.update(dt,health,duel&&vulnerableState.has(state));
  if(state==='recoiling'){if(stateTime>=.38){transition('hunting');play('fly');}return;}
  if(elapsed>MAX_ACTIVE&&vulnerableState.has(state)){beginReturn(false);return;}
  if(state==='staff-flight'){
   flight.time+=dt;flight.velocity.y-=5.8*dt;const p=flight.position.clone().addScaledVector(flight.velocity,dt);
   const legal=walkSafe(flight.position,p,heading,{probe:true,wing:false});
   if(legal==='return'){beginReturn(true);return;}
   if(legal==='wall'){flight.velocity.x=0;flight.velocity.z=0;flight.velocity.y=Math.min(0,flight.velocity.y);}
   else{flight.position.copy(p);lastFree=grounded(p);}
   staff.position.copy(flight.position);
   if(flight.velocity.lengthSq()>.01)staff.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(up,flight.velocity.clone().normalize()),1-Math.exp(-11*dt));
   pulse(staff.position,clamp(flight.time/.8,.02,.94),.30);
   if(flight.time>=.22&&birdClear(flight.position,heading)&&flight.position.y>floor+.35){
    attach(flight.position);flight=null;transition('materializing');message('O cajado se transforma no milhafre gigante em pleno voo.');return;
   }
   if(flight.time>=.95||flight.position.y<=floor+.055){placePickup(lastFree);return;}
   return;
  }
  if(state==='materializing'){
   const p=smooth(stateTime,0,.48);reveal.value=p;staffReveal.value=1-smooth(p,.10,.75);staff.visible=p<.80;
   pulse(bird.position,p,1.48);if(p>=1){staff.visible=false;reveal.value=1;hideVfx();transition('hunting');}
   return;
  }
  if(state==='hunting'||state==='hovering'){
   if(duel&&court(bird.position,bird.position,true)==='return'){beginReturn(true);return;}
   target=nearest(bird.position);
   if(target){noTarget=0;if(state!=='hunting')transition('hunting');const q=targetPoint(target);
    const dist=Math.hypot(q.x-bird.position.x,q.z-bird.position.z);
    if(dist<=1.70&&cooldown<=0){startSwoop(target);return;}
    const goal=q.clone().addScaledVector(getDirection(bird.position.clone().sub(q)),1.27);goal.y=floor+.83;
    if(dist>1.37){moveTo(goal,dt);play('fly');}else{play('fly');}
   }else{
    noTarget+=dt;if(state!=='hovering')transition('hovering');
    play('fly');
    if(noTarget>=7){beginReturn(false);return;}
    // A soft hover, not translation through the player or an artificial orbit.
    const p=bird.position.clone();p.y=floor+.73+Math.sin(noTarget*3.2)*.10;
    moveTo(p,dt,1.4);
   }return;
  }
  if(state==='swooping'){
   const q=targetPoint(target);
   if(!q||!targetVisible(target)){target=null;transition('hunting');return;}
   const p=clamp(stateTime/.66,0,1),d=getDirection(q.clone().sub(bird.position));
   const goal=q.clone().addScaledVector(d,-1.14);goal.y=floor+.73-Math.sin(p*Math.PI)*.58;
   if(p<.62)moveTo(goal,dt,4.8);else{const retreat=bird.position.clone().addScaledVector(d,-1.6*dt);retreat.y=floor+.83;moveTo(retreat,dt,3.4);}
   if(state!=='swooping')return; // a shield or terrain interrupted before contact
   if(!attack.hit&&p>=.49){
    attack.hit=true;const live=targetPoint(target);const dist=Math.hypot(live.x-bird.position.x,live.z-bird.position.z);
    // A single real physical contact per swoop, never a wing-wide hit.
    if(dist<=1.85&&Math.abs(live.y-bird.position.y)<=1.05&&targetVisible(target)){
      const end=grounded(live),start=grounded(bird.position);let clear=true;
      // Training targets have solid bodies: probe only to 0.4m short of their centers.
      for(let i=1;i<=4;i++){const t=start.clone().lerp(end,i/5);t.y=floor+.25;if(!pointClear(t,.06,.15,target.state?.collider)){clear=false;break;}}
      if(clear)message(attackTarget(target.state??target,heading.clone(),start));
    }
    cooldown=duel?.90:2.30;
   }
   if(p>=1){attack=null;transition('hunting');}return;
  }
  if(state==='transforming-back'){
   const p=smooth(stateTime,0,.72);reveal.value=1-p;pulse(bird.position,p,1.1);
   if(!returnToHand){
    const q=bird.position.clone();q.y=Math.max(floor+.12,q.y-dt*1.8);if(birdClear(q,heading))bird.position.copy(q);
   }
   if(p>=1){const last=lastFree??grounded(bird.position);discardBird();hideVfx();if(returnToHand){staff.visible=false;transition('returning-to-hand');}else placePickup(last);}
  }
 }
 function update(dt,p,forward,where){
  if(disposed||!Number.isFinite(dt)||dt<=0)return;
  // Stable collision and contact timing at phone and slower browser framerates.
  const capped=Math.min(dt,.16);let remaining=capped;
  while(remaining>1e-6){const x=Math.min(NUMBER_STEPS,remaining);step(x,p,forward,where);remaining-=x;}
 }
 return {summon,prepare,update,receiveHit,recall:({toHand=false}={})=>beginReturn(toHand),
  combatPosition(where){return bird&&where===zone&&vulnerableState.has(state)?bird.position.clone():null;},
  combatTarget(where){if(!duel||!bird||where!==zone||!vulnerableState.has(state)||health<=0)return null;
    const chest=bodyCenter?.getWorldPosition(new THREE.Vector3())??bird.position.clone().add(new THREE.Vector3(0,.38,0));
    return {id:'kite-'+summonSerial,kind:'kite',position:bird.position.clone(),chest,radius:.48,health,maxHealth:MAX_HEALTH,engaged:Boolean(target?.waltDuel&&['hunting','swooping'].includes(state)),receiveHit};},
  get pickupInteractable(){return state==='staff-dropped'?pickup:null;},
  get status(){return {state,health,maxHealth:MAX_HEALTH,loadState,loadError,modelUrl:assetUrl,credit:CREDIT,wingspan:GIANT_KITE_WINGSPAN,zone,clip:activeAction?.getClip().name??null,visible:Boolean(bird),position:bird?.position.clone()??null};},
  get active(){return state!=='idle'&&state!=='staff-dropped';},
  dispose(){disposed=true;staffReveal.value=1;buffer?.dispose();removePickup();discardBird();hideVfx();if(motes){scene.remove(motes.obj);motes.geometry.dispose();motes.material.dispose();}if(staff&&state!=='idle')onPickup();disposeSource(source);source=null;}
 };
}
