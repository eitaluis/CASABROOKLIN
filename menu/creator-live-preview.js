import * as THREE from 'three';
import {createCharacter as createAraCharacter} from 'ara3d';
import {toAraCreatorSource,customAppearanceKey,normalizeAppearance,configureCreatorGlasses,configureCreatorHair,createAppearancePreviewQueue} from '../src/custom-character-profile.mjs?v=approved-20261227-01';
import {compactIOSSkinnedMeshes} from '../src/ios-indexed-skin.mjs?v=approved-20261227-01';
import {applyCreatorFieldUniform} from '../src/creator-field-uniform.mjs?v=approved-20261227-01';
import {trimIOSActorTextures} from '../src/ios-gpu-budget.mjs?v=approved-20261227-01';

// One actual selected Ara rig. This studio is isolated from world/gameplay.
// No save writes, equipment, spells, class restrictions or game entry.
export function createLiveAppearancePreview(){
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<950;
 const scene=new THREE.Scene();
 // Local original studio artwork: diffuse teal atmospheric vignette with a
 // restrained architectural arch. No room assets or environment maps loaded.
 const backdrop=document.createElement('canvas');backdrop.width=backdrop.height=512;
 const bg=backdrop.getContext('2d'),gradient=bg.createRadialGradient(256,196,15,256,280,325);
 gradient.addColorStop(0,'#496b68');gradient.addColorStop(.42,'#2d4c4c');gradient.addColorStop(.8,'#132e35');gradient.addColorStop(1,'#091c24');
 bg.fillStyle=gradient;bg.fillRect(0,0,512,512);
 bg.strokeStyle='rgba(218,189,121,.13)';bg.lineWidth=1.2;
 for(const margin of [70,100,130]){bg.beginPath();bg.moveTo(margin,485);bg.lineTo(margin,185);bg.quadraticCurveTo(margin,82,256,49+margin*.24);bg.quadraticCurveTo(512-margin,82,512-margin,185);bg.lineTo(512-margin,485);bg.stroke();}
 const background=new THREE.CanvasTexture(backdrop);background.colorSpace=THREE.SRGBColorSpace;scene.background=background;
 const stage=new THREE.Group();scene.add(stage);
 scene.add(new THREE.HemisphereLight('#fff2dd','#4b6568',1.9));
 const keyLight=new THREE.DirectionalLight('#fff1db',2.8);keyLight.position.set(3,4,5);scene.add(keyLight);
 const rim=new THREE.DirectionalLight('#d7e9ff',1.5);rim.position.set(-3,2,-4);scene.add(rim);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(.71,48),new THREE.MeshStandardMaterial({color:'#254449',roughness:.78,metalness:.15}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.006;scene.add(floor);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.655,.697,64),new THREE.MeshBasicMaterial({color:'#9b8359',side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=-.003;scene.add(ring);
 const renderer=new THREE.WebGLRenderer({antialias:!mobile,alpha:false,powerPreference:'low-power',precision:'highp'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const canvas=renderer.domElement;canvas.className='creator-preview-canvas';canvas.setAttribute('aria-label','Modelo 3D do personagem selecionado');canvas.setAttribute('role','img');
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.05,30);
 const PENDING_TEXT='Preparando seu modelo…';
 let host=null,key=null,readyKey=null,requestedKey=null,current=null,desired=null,debounce=null,raf=null,previous=0,angle=.20,drag=null,failed=false,closed=false,buildSerial=0;
 let mode='loading',detail=PENDING_TEXT;
 function updateStatus(state,message){
  mode=state;detail=message;
  if(!host)return;
  host.dataset.previewState=state;
  const b=host.querySelector('[data-live-title]'),s=host.querySelector('[data-live-detail]'),retry=host.querySelector('[data-preview-retry]');
  if(b)b.textContent=state==='ready'?'Modelo 3D ao vivo':state==='error'?'Referência de uniforme':'Criando personagem';
  if(s)s.textContent=message;
  if(retry)retry.hidden=state!=='error';
  canvas.hidden=state!=='ready';
 }
 function size(){
  if(!host||closed)return;
  const rect=host.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height)-(host.closest('.stage-appearance')?0:mobile?33:45));
  const ratio=Math.min(mobile?1.2:1.7,devicePixelRatio||1,Math.sqrt((mobile?185000:420000)/(w*h)));
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);canvas.style.height=h+'px';
  // Fixed vertical scale preserves perceptible height differences and avoids
  // snapping the framing each time a custom body changes.
  const half=mobile?1.04:1.00;camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
 }
 function frame(timestamp){
  raf=null;if(!host?.isConnected||closed||!current||mode!=='ready'||document.hidden)return;
  if(timestamp-previous>=1000/(mobile?24:30)){
   const dt=previous?Math.min(.06,(timestamp-previous)/1000):0;previous=timestamp;
   current.mixer.update(dt);current.hero.update(dt);stage.rotation.y=angle;
   camera.position.set(0,1.23,4.4);camera.lookAt(0,.94,0);renderer.render(scene,camera);
  }
  raf=requestAnimationFrame(frame);
 }
 function tick(){if(raf==null&&host?.isConnected&&current&&mode==='ready'&&!document.hidden){previous=0;raf=requestAnimationFrame(frame);}}
 function stop(){if(raf!==null)cancelAnimationFrame(raf);raf=null;}
 const resizeObserver=new ResizeObserver(()=>{size();tick();});
 function discard(actor){
  if(!actor)return;actor.root.removeFromParent();actor.mixer.stopAllAction();actor.mixer.uncacheRoot(actor.root);
  const skeletons=new Set();actor.root.traverse(node=>{if(node.isSkinnedMesh&&node.skeleton)skeletons.add(node.skeleton);});for(const skeleton of skeletons)skeleton.dispose();
  actor.outfit?.dispose();actor.hero.dispose();
  renderer.renderLists.dispose();
  if(current===actor)current=null;
 }
 const queue=createAppearancePreviewQueue({
  build:async profile=>{
   // Only the default idle clip; no gameplay motion banks or rooms.
   const started=++buildSerial;
   let outfit=null;const hero=await createAraCharacter(toAraCreatorSource(profile), {carry:'none',rootMotion:false,animations:['idle'],detail:'low',onProgress:(label,fraction)=>{
    if(customAppearanceKey(profile)!==key)return;const pct=Number.isFinite(fraction)?Math.max(0,Math.min(100,Math.round(fraction*100))):null;
    updateStatus('loading',pct===null?PENDING_TEXT:'Preparando seu modelo… '+pct+'%');
   }});
   try{
    configureCreatorHair(hero.scene,profile);configureCreatorGlasses(hero.scene,profile.glasses);
    const budget=compactIOSSkinnedMeshes(THREE,hero.scene,{includeHidden:true});
    outfit=await applyCreatorFieldUniform(THREE,hero.scene);
    const textures=mobile?trimIOSActorTextures(hero.scene,{limit:768}):null;
    const root=hero.scene;root.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(root,true);
    if(!Number.isFinite(box.min.y)||!Number.isFinite(box.max.y))throw Error('Modelo sem dimensões válidas');
    root.position.y-=box.min.y;root.position.x-=(box.min.x+box.max.x)/2;root.position.z-=(box.min.z+box.max.z)/2;
    const mixer=new THREE.AnimationMixer(root),clip=hero.clip('idle');if(clip)mixer.clipAction(clip).play();
    return {hero,root,mixer,outfit,profile,key:customAppearanceKey(profile),budget,textures,serial:started,height:box.max.y-box.min.y};
   }catch(error){outfit?.dispose();hero.dispose();throw error;}
  },
  dispose:discard,
  onLoading(profile){stop();readyKey=null;updateStatus('loading',PENDING_TEXT);},
  onReady(actor){
   if(closed||actor.key!==key){return;}
   current=actor;readyKey=actor.key;failed=false;stage.add(actor.root);size();
   updateStatus('ready',Object.keys(actor.outfit?.metrics?.panels??{}).length===2?'Uniforme refinado · arraste para girar':'Uniforme base · arraste para girar');if(host){host.dataset.modelKey=actor.key;host.dataset.modelHeight=actor.height.toFixed(3);host.dataset.buildSerial=String(actor.serial);host.dataset.uniformReady=String(Boolean(Object.keys(actor.outfit?.metrics?.panels??{}).length===2));}
   tick();
  },
  onError(error,profile){
   if(customAppearanceKey(profile)!==key)return;
   failed=true;stop();updateStatus('error','A visualização 3D falhou. Tente novamente.');console.warn('[Criador] Preview indisponível',error);
  }
 });
 function schedule(profile){
  desired=normalizeAppearance(profile);const next=customAppearanceKey(desired);
  if(next===key&&!failed)return;
  key=next;failed=false;stop();if(host){delete host.dataset.modelKey;delete host.dataset.modelHeight;}
  updateStatus('loading',PENDING_TEXT);clearTimeout(debounce);
  debounce=setTimeout(()=>{if(closed)return;requestedKey=key;queue.request(desired);},450);
 }
 function mount(nextHost,profile){
  if(closed)return;
  if(host!==nextHost){
   if(host)resizeObserver.unobserve(host);host=nextHost;
   if(!host){stop();return;}
   host.prepend(canvas);resizeObserver.observe(host);size();updateStatus(mode,detail);
   if(current&&readyKey===key){host.dataset.modelKey=readyKey;host.dataset.modelHeight=current.height.toFixed(3);host.dataset.buildSerial=String(current.serial);host.dataset.uniformReady=String(Boolean(Object.keys(current.outfit?.metrics?.panels??{}).length===2));tick();}
  }
  if(profile)schedule(profile);
 }
 canvas.addEventListener('pointerdown',event=>{drag={id:event.pointerId,x:event.clientX,angle};canvas.setPointerCapture?.(event.pointerId);});
 canvas.addEventListener('pointermove',event=>{if(drag?.id!==event.pointerId)return;angle=drag.angle+(event.clientX-drag.x)*.013;tick();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,event=>{if(drag?.id===event.pointerId)drag=null;});
 function onVisibility(){if(document.hidden)stop();else tick();}
 document.addEventListener('visibilitychange',onVisibility);
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();failed=true;updateStatus('error','Renderizador indisponível; reabra a prévia.');});
 return {mount,retry(){if(desired){failed=true;schedule(desired);}},close(){if(closed)return;closed=true;clearTimeout(debounce);stop();resizeObserver.disconnect();queue.close();document.removeEventListener('visibilitychange',onVisibility);background.dispose();floor.geometry.dispose();floor.material.dispose();ring.geometry.dispose();ring.material.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();host=null;},get state(){return {mode,key,readyKey,requestedKey,serial:buildSerial,busy:queue.busy,hasActor:Boolean(current)};}};
}
