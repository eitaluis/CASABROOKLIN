const PI=Math.PI,TAU=2*PI,clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const wrapAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const FILIPE_POOL=Object.freeze({
 x:14,z:24,minX:9.52,maxX:18.48,minZ:20.14,maxZ:27.86,
 waterY:13.025,deckY:13.175,length:3.82
});
const W=FILIPE_POOL;
// Short dry run to the adjacent quiet part of the same deck. Keep entirely
// on the existing floor, away from the buffet, glass doors and stair mouths.
const DRY=[
 [14.15,21.8,0],[14.15,20.53,.12],[14.12,19.55,.96],
 [14.15,17.55,1],[15.15,16.95,1],[16.68,17.10,1],
 [17.02,17.78,1],[16.04,18.25,1],[14.67,19.22,1],
 [14.45,20.25,.35],[14.25,21.75,0],
];
const durations=DRY.slice(1).map((q,i)=>Math.hypot(q[0]-DRY[i][0],q[1]-DRY[i][1])/.79);
const dryTotal=durations.reduce((a,b)=>a+b,0);
export function dryRoute(seconds){
 let t=Math.max(0,seconds),i=0;
 while(i<durations.length-1&&t>durations[i])t-=durations[i++];
 const a=DRY[i],b=DRY[i+1],q=clamp(t/durations[i]);
 return {x:mix(a[0],b[0],q),z:mix(a[1],b[1],q),dry:mix(a[2],b[2],ease(q)),yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),done:seconds>=dryTotal};
}
export function swimRoute(phase){
 const x=W.x+.55*Math.sin(phase),z=W.z+1.58*Math.cos(phase);
 return {x,z,yaw:Math.atan2(.55*Math.cos(phase),-1.58*Math.sin(phase))};
}
export function breachMotion(p){
 p=clamp(p);const arch=Math.pow(Math.max(0,Math.sin(PI*p)),1.28);
 return {lift:1.01*arch,lead:1.43*ease(p),pitch:-.29*Math.sin(TAU*p),caught:p>=.53};
}
const RELEASE=.08,CATCH=.53,LEAP=1.10,OPEN_JAW_AT=.77;
const biteRate=p=>p<CATCH?OPEN_JAW_AT/(LEAP*CATCH):(2-OPEN_JAW_AT)/(LEAP*(1-CATCH));
export function baconFlight(progress,start,mouth){
 const t=clamp((progress-RELEASE)/(CATCH-RELEASE));
 return [mix(start[0],mouth[0],t),mix(start[1],mouth[1],t)+1.26*Math.sin(PI*t),mix(start[2],mouth[2],t)];
}
export function installFilipe({THREE,scene,interactables,loader,url}){
 const root=new THREE.Group();root.name='Filipe da Macedônia';root.visible=false;scene.add(root);
 const scale=W.length/.98055877,waterY=W.waterY-scale*.205;
 const baitMat=new THREE.MeshStandardMaterial({color:0xa5482b,roughness:.76});
 const fatMat=new THREE.MeshStandardMaterial({color:0xe7b780,roughness:.81});
 const strip=new THREE.Group();
 for(let i=0;i<4;i++){
  const bite=new THREE.Mesh(new THREE.BoxGeometry(.059,.015,.084),i===1?fatMat:baitMat);
  bite.position.set(0,.008*Math.sin(i*1.7),(i-1.5)*.074);bite.rotation.x=.15*Math.sin(i*1.5);strip.add(bite);
 }
 strip.name='pedaço de bacon';strip.visible=false;scene.add(strip);
 const ringGeo=new THREE.RingGeometry(.86,1,32);
 const rings=Array.from({length:4},(_,i)=>{
  const mat=new THREE.MeshBasicMaterial({color:0xd5f5f4,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
  const mesh=new THREE.Mesh(ringGeo,mat);mesh.visible=false;mesh.rotation.x=-PI/2;mesh.renderOrder=8;mesh.name='ondulação de Filipe';scene.add(mesh);return{mesh,age:10,i};
 });
 let phase=0,state='swim',stateTime=0,activeSeconds=0,nextDry=58,lastFeed=-99,source=[W.minX-.85,14.12,22.23],focusStart=null,mixer=null,skull=null,action=null,actions={},status='idle',request=null,attempted=false,readyFrames=0;
 function splash(x,z,amp){
  x=Math.max(W.minX+amp,Math.min(x,W.maxX-amp));z=Math.max(W.minZ+amp,Math.min(z,W.maxZ-amp));
  rings.forEach(({mesh},i)=>{const r=rings[i];r.age=-i*.105;r.amp=amp;mesh.position.set(x,W.waterY+.009+i*.002,z);mesh.visible=false;});
 }
 function enter(next){state=next;stateTime=0;}
 function play(name,fade=.24){
  const next=actions[name];if(!next||next===action)return;
  if(action)action.fadeOut(fade);
  next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).fadeIn(fade).play();action=next;
 }
 async function load(){
  if(attempted)return request;
  attempted=true;status='loading';
  request=loader.loadAsync(url).then(gltf=>{
   const meshes=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});if(!meshes.length)throw Error('missing skinned meshes');
   const required=['Swim','Walk_HighWalk','Idle_Bask_Gape','Bite_Lunge'];
   if(required.some(n=>!gltf.animations.some(a=>a.name===n)))throw Error('missing required Filipe animations');
   skull=gltf.scene.getObjectByName('Skull');if(!skull)throw Error('missing mouth anchor');
   const figure=gltf.scene;figure.scale.setScalar(scale);root.add(figure);
   mixer=new THREE.AnimationMixer(figure);
   for(const clip of gltf.animations)actions[clip.name]=mixer.clipAction(clip);
   actions.Bite_Lunge.setLoop(THREE.LoopOnce,1);actions.Bite_Lunge.clampWhenFinished=true;
   status='ready';play('Swim',.01);
  }).catch(err=>{status='failed';console.warn('Filipe: modelo indisponível; terraço permanece jogável.',err);});
  return request;
 }
 function feed(player){
  if(status==='idle'){void load();return 'Filipe está chegando à piscina.';}
  if(status!=='ready')return status==='failed'?'Filipe não está na piscina agora.':'Filipe está chegando à piscina.';
  if(state==='dry'||state==='dryReturn'||state==='dryApproach')return 'Filipe está passeando no terraço. Tente quando ele voltar para a água.';
  if(state!=='swim'||activeSeconds-lastFeed<10)return 'Dê um instante para Filipe voltar a nadar.';
  if(!player||Math.abs(player.y-W.deckY)>.55||player.x>W.minX-.43||player.x<W.minX-2.15||Math.abs(player.z-22.23)>1.45)return 'Chegue pela passagem seca, ao lado da borda da piscina.';
  source=[Math.min(W.minX-.30,player.x+.35),player.y+1.1,player.z];focusStart={x:root.position.x,z:root.position.z,yaw:root.rotation.y};lastFeed=activeSeconds;enter('baitApproach');return 'Filipe se aproxima para pegar o bacon.';
 }
 interactables.push({
  name:'Dar bacon ao Filipe',kind:'filipe-feed',label:'Dar bacon ao Filipe',
  description:'Dê um pedaço de bacon a Filipe da Macedônia pela borda seca.',
  position:new THREE.Vector3(W.minX-.60,13.44,22.23),radius:1.65,isAvailable:()=>status==='ready'&&root.visible,onInteract:feed
 });
 const muzzle=new THREE.Vector3(),front=new THREE.Vector3(), localM=new THREE.Vector3();
 function snout(){
  root.updateWorldMatrix(true,true);skull.getWorldPosition(muzzle);
  root.getWorldDirection(front);muzzle.addScaledVector(front,.36);muzzle.y-=.06;
  return scene.worldToLocal(localM.copy(muzzle)).toArray();
 }
 function update(rawDelta,player,active){
  if(!active||!player||Math.abs(player.y-W.deckY)>2.2||Math.hypot(player.x-W.x,player.z-W.z)>18){
   root.visible=false;strip.visible=false;rings.forEach(r=>r.mesh.visible=false);return;
  }
  if(!attempted){void load();return;}
  if(status!=='ready')return;
  const dt=Math.max(0,Math.min(.05,rawDelta||0));root.visible=true;readyFrames++;
  activeSeconds+=dt;stateTime+=dt;let pose,dy=waterY,pitch=0,leap=null;
  if(state==='swim'){
   phase+=dt*.31;pose=swimRoute(phase);dy+=.021*Math.sin(activeSeconds*2.8);play('Swim');
   if(activeSeconds>=nextDry&&Math.hypot(player.x-14.2,player.z-18.2)>3.5){
    focusStart={x:root.position.x,z:root.position.z,yaw:root.rotation.y};enter('dryApproach');
   }
  }else if(state==='baitApproach'){
   const f=ease(stateTime/1.65);
   pose={x:mix(focusStart.x,14.02,f),z:mix(focusStart.z,22.65,f),yaw:focusStart.yaw+wrapAngle(focusStart.yaw,0)*f};
   play('Swim');
   if(f===1){
    enter('leap');play('Bite_Lunge',.07);action?.setEffectiveTimeScale(biteRate(0));
    splash(14.02,23.15,.55);
   }
  }else if(state==='leap'){
   const p=clamp(stateTime/LEAP);leap=p;
   // Original Mandible reaches peak gape at 0.62–0.75s, then snaps at 0.88s.
   // Keep the original clip, but retime after the visible catch so it fits the breach.
   action?.setEffectiveTimeScale(biteRate(p));
   const arc=breachMotion(p);pose={x:14.02,z:22.65+arc.lead,yaw:0};dy+=arc.lift;pitch=arc.pitch;
   if(p===1){splash(14.02,25.0,.87);enter('settle');play('Swim',.16);}
  }else if(state==='settle'){
   const target=swimRoute(phase);const f=ease(stateTime/1.9);
   pose={x:mix(14.02,target.x,f),z:mix(24.08,target.z,f),yaw:wrapAngle(0,target.yaw)*f};if(f===1)enter('swim');
  }else if(state==='dryApproach'){
   const f=ease(stateTime/2.8);
   pose={x:mix(focusStart.x,DRY[0][0],f),z:mix(focusStart.z,DRY[0][1],f),yaw:focusStart.yaw+wrapAngle(focusStart.yaw,PI)*f};
   if(f===1)enter('dry');
  }else if(state==='dry'){
   const next=dryRoute(stateTime);
   if(next.dry>.52&&Math.hypot(next.x-player.x,next.z-player.z)<2.05){stateTime-=dt;pose=dryRoute(stateTime);play('Idle_Bask_Gape');}
   else{pose=next;play(next.dry>.45?'Walk_HighWalk':'Swim');}
   dy=mix(waterY,W.deckY,pose.dry);
   if(pose.done){focusStart={x:pose.x,z:pose.z,yaw:pose.yaw};enter('dryReturn');play('Swim');}
  }else{
   const target=swimRoute(phase);const f=ease(stateTime/2.6);
   pose={x:mix(focusStart.x,target.x,f),z:mix(focusStart.z,target.z,f),yaw:focusStart.yaw+wrapAngle(focusStart.yaw,target.yaw)*f};
   if(f===1){nextDry=activeSeconds+77;enter('swim');}
  }
  if(!pose)return;
  root.position.set(pose.x,dy,pose.z);root.rotation.order='YXZ';
  root.rotation.y+=wrapAngle(root.rotation.y,pose.yaw)*(readyFrames===1?1:1-Math.exp(-8*dt));root.rotation.x=pitch;
  mixer.update(dt);
  strip.visible=leap!==null&&leap>=RELEASE&&leap<CATCH;
  if(strip.visible){strip.position.fromArray(baconFlight(leap,source,snout()));strip.rotation.set(leap*13,leap*7,leap*5);}
  for(const r of rings){
   r.age+=dt;const t=r.age/.88;r.mesh.visible=t>=0&&t<1;
   if(r.mesh.visible){r.mesh.scale.setScalar(r.amp*(.2+.8*ease(t)));r.mesh.material.opacity=.33*(1-t)*(1-t);}
  }
 }
 return {load,update,feed,root,snapshot:()=>({status,state,activeSeconds,food:strip.visible,position:root.position.toArray(),splash:rings.some(r=>r.mesh.visible),clip:action?.getClip().name??null,clips:Object.keys(actions)})};
}
