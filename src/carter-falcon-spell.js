import {createFlightAssetBuffer,parseFlightAsset} from './flight-asset-buffer.mjs?v=mobile-flight-prefetch-20261226';
import {PIGEON_SOURCE,PIGEON_FULL_BODY_SOURCE,PIGEON_POWER_PHASE_OFFSET,createDudeconPeregrineClips} from './carter-pigeon-motion.mjs?v=pigeon-fullbody-tail-01';
import { bindPeregrineVerticalPose,createPeregrineVerticalEnvelope } from './peregrine-vertical-pose.mjs?v=falcon-wing-boost-20261217';
import { peregrineModelEuler } from './falcon-view-controls.mjs?v=falcon-body-flight-20261217w';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createCarterFalconFlight} from './carter-falcon-flight.mjs?v=flight-speed-hull-wave-20261219';

const key = name => name.toLowerCase().replace(/[^a-z]/g,'');
const finite = v => Number.isFinite(v) ? v : 0;

function installReveal(THREE, root, uniform) {
  root.traverse(child => {
    if (!child.isMesh) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      if (!material?.isMeshStandardMaterial || material.userData.falconMorph) continue;
      material.userData.falconMorph = true;
      const previous = material.onBeforeCompile;
      const cacheKey = material.customProgramCacheKey();
      material.onBeforeCompile = function(shader, renderer) {
        previous.call(this, shader, renderer);
        shader.uniforms.falconReveal = uniform;
        shader.vertexShader = 'varying vec3 falconMorphP;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\nfalconMorphP = position;');
        shader.fragmentShader = `
          uniform float falconReveal;
          varying vec3 falconMorphP;
          ` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          if(falconReveal < .999) {
            if(falconReveal < .001) discard;
            vec3 q=fract(floor(falconMorphP*64.)*.1031);
            float n=fract((q.x+q.y)*q.z+dot(q, q.yxz+33.33));
            float cut=1.-falconReveal;
            if(n<cut) discard;
            totalEmissiveRadiance+=(1.-smoothstep(0.,.13,n-cut))*vec3(2.9,1.5,.30);
          }`);
      };
      material.customProgramCacheKey = () => cacheKey + ':falcon-reveal-v1';
      material.needsUpdate = true;
    }
  });
}

function createFlightMotes(THREE,scene,actorLabel='Carter') {
  const count=20, p=new THREE.Vector3(), q=new THREE.Quaternion(), s=new THREE.Vector3(), m=new THREE.Matrix4();
  const geometry=new THREE.PlaneGeometry(.062,.16);
  geometry.translate(0,.055,0);
  const material=new THREE.MeshBasicMaterial({color:0xffcc80,opacity:.8,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  const mesh=new THREE.InstancedMesh(geometry,material,count);
  mesh.name=actorLabel+' · partículas da transfiguração';
  mesh.frustumCulled=false;
  mesh.visible=false;
  const x=new THREE.Vector3(1,0,0);
  const y=new THREE.Vector3(0,1,0);
  const ages=[];
  let t=1;
  scene.add(mesh);
  return {
    pulse(at,kind) {
      t=0;
      mesh.position.set(at.x,at.y,at.z);
      mesh.visible=true;
      for(let i=0;i<count;i++)ages[i]=(i*19%23)/23;
      material.color.setHex(kind==='land'?0xffd598:0xffc372);
    },
    update(dt) {
      if(!mesh.visible)return;
      t+=dt;
      if(t>.66){mesh.visible=false;return;}
      material.opacity=.78*(1-t/.66);
      for(let i=0;i<count;i++){
        const a=i*2.399963,dr=(.42+ages[i]*.86)*t;
        p.set(Math.cos(a)*dr, (.6+ages[i])*t-1.36*t*t, Math.sin(a)*dr);
        q.setFromAxisAngle(y,a+t*1.8).multiply(new THREE.Quaternion().setFromAxisAngle(x,1.3+t*(1+ages[i])));
        s.setScalar(.66+ages[i]*.5);
        mesh.setMatrixAt(i,m.compose(p,q,s));
      }
      mesh.instanceMatrix.needsUpdate=true;
    },
    hide(){mesh.visible=false;},
    dispose(){scene.remove(mesh);geometry.dispose();material.dispose();}
  };
}

// Pure input ownership is provided by the game adapter. Nothing starts or owns
// normal controls if the explicitly approved, animated local bird is unavailable.
export function createCarterFalconSpell({
  THREE, scene,camera,character, assetUrl,
  getGroundedContext, getLandingPoint, sweptClear,safeLanding,
  claimControls=()=>false, releaseControls=()=>{}, placeHuman=()=>{},
  isAllowed=()=>true, onMessage=()=>{}, onState=()=>{}, onPose=()=>{},
  loadBird=null,dudeconPreview=false,dudeconFullBody=false,
  actorLabel='Carter',birdLabel='falcão',birdScale=1
}) {
  const loader = new GLTFLoader();
  const motionUrl=(dudeconFullBody?PIGEON_FULL_BODY_SOURCE:PIGEON_SOURCE).href;
  const birdBuffer=loadBird?null:createFlightAssetBuffer(assetUrl,{timeoutMs:60000});
  const motionBuffer=dudeconPreview?createFlightAssetBuffer(motionUrl,{timeoutMs:60000}):null;
  let measuredLoad={parseMs:null,prepareMs:null};
  let actor=null,mixer=null,actions=null,running=null,verticalPose=null;
  const verticalMotion=createPeregrineVerticalEnvelope();
  let verticalWeights={climb:0,dive:0,recovery:0,clock:0};
  let busy=null,loadState='unloaded',disposed=false,owned=false,pendingTakeoff=false;
  let phaseName='human', phaseTime=0, approachSpan=0, home=null, savedVisibility=true, wasCameraFlying=false;
  const shell=new THREE.Group();
  shell.name=actorLabel==='Carter'&&birdLabel==='falcão'?'Carter · peregrino em voo':actorLabel+' · '+birdLabel+' em voo';
  shell.scale.setScalar(Number.isFinite(birdScale)&&birdScale>0?birdScale:1);
  shell.rotation.order='YXZ';
  shell.visible=false;
  scene.add(shell);
  const birdReveal={value:0},humanReveal={value:1};
  const cameraTarget=new THREE.Vector3();
  const cameraAnchor=new THREE.Vector3();
  const lookAt=new THREE.Vector3();
  const motes=createFlightMotes(THREE,scene,actorLabel);
  const flight=createCarterFalconFlight({
    isReady:()=>loadState==='ready'&&(owned||isAllowed()),
    sweptClear,safeLanding
  });
  function disposeActor(root) {
    const meshes=new Set(),textures=new Set(),materials=new Set();
    root?.traverse(node=>{
      if(node.geometry)meshes.add(node.geometry);
      for(const mat of Array.isArray(node.material)?node.material:[node.material]) {
        if(!mat)continue;
        materials.add(mat);
        for(const j of Object.values(mat))if(j?.isTexture)textures.add(j);
      }
    });
    for(const val of [...meshes,...materials,...textures])val.dispose();
  }

  async function prefetchAssets() {
    if(disposed)return false;
    if(loadState==='ready')return true;
    if(busy)return busy;
    // Two small transfers may overlap; only their bytes are retained.
    const parts=[birdBuffer,motionBuffer].filter(Boolean);
    if(!parts.length)return false;
    return (await Promise.all(parts.map(part=>part.prefetch()))).every(Boolean);
  }
  async function ensureBird() {
    if(disposed)return false;
    if(loadState==='ready')return true;
    if(busy)return busy;
    loadState='loading';
    const abort=new AbortController();
    const timer=setTimeout(()=>abort.abort(),60000);
    const start=performance.now();
    busy=(async()=>{
      let working;
      try {
        // Download the GLB and its unchanged motion JSON together. Wait for
        // bytes before entering the shared (serial) decode lane.
        const [bird,motion]=await Promise.all([
          birdBuffer?birdBuffer.take():loadBird(abort.signal),
          motionBuffer?motionBuffer.take():null
        ]);
        if(disposed){if(loadBird)disposeActor(bird?.scene);return false;}
        const parseStart=performance.now();
        const gltf=loadBird?bird:await parseFlightAsset(()=>{if(disposed)throw Error('Falcão descartado');return loader.parseAsync(bird,new URL('.',assetUrl).href);});
        working=gltf.scene;
        if(disposed){disposeActor(working);return false;}
        let clips=new Map((gltf.animations||[]).map(clip=>[key(clip.name),clip]));
        if(dudeconPreview)clips=createDudeconPeregrineClips(THREE,working,JSON.parse(new TextDecoder().decode(motion)),{fullBody:dudeconFullBody});
        measuredLoad.parseMs=performance.now()-parseStart;
        if(disposed){disposeActor(working);return false;}
        if(!working||!clips.has('fly')||!clips.has('glide')||!clips.has('land')) {
          throw Error('Faltam os clipes Fly, Glide e Land no modelo aprovado.');
        }
        const bounds=new THREE.Box3().setFromObject(working);
        if(bounds.isEmpty()||!Number.isFinite(bounds.max.x))throw Error('GLB do falcão sem malha.');
        actor=working;
        working=null;
        mixer=new THREE.AnimationMixer(actor);
        verticalPose=dudeconPreview?null:bindPeregrineVerticalPose(THREE,actor);
        actions={};
        for(const action of (dudeconPreview?['takeoff','fly','glide','land','idle']:['fly','glide','land']))actions[action]=mixer.clipAction(clips.get(action));
        for(const node of [actor])installReveal(THREE,node,birdReveal);
        shell.add(actor);
        loadState='ready';measuredLoad.prepareMs=performance.now()-start;
        return true;
      } catch(error) {
        if(working)disposeActor(working);
        if(!disposed) {
          loadState='unavailable';
          onMessage(actorLabel==='Carter'&&birdLabel==='falcão'?'Não consegui carregar o falcão. Toque em Falcão para tentar novamente.':'Não consegui carregar o '+birdLabel+'. Tente a transformação novamente.');
          console.warn('[Falcão] Modelo de voo não disponível.',error);
        }
        return false;
      } finally{clearTimeout(timer);busy=null;}
    })();
    return busy;
  }

  function playBird(name) {
    const next=actions?.[name];
    if(!next||running===next)return;
    next.reset();
    next.enabled=true;
    next.setEffectiveWeight(1);
    next.setLoop(['land','takeoff'].includes(name)?THREE.LoopOnce:THREE.LoopRepeat,Infinity);
    next.clampWhenFinished=['land','takeoff'].includes(name);
    next.setEffectiveTimeScale(1);
    next.play();
    if(running){running.paused=false;running.crossFadeTo(next,.13,false);}
    running=next;
  }
  function noteEvents(events,state) {
    for(const type of events) {
      if(type==='spell-start') {
        onPose('spell-start');
        motes.pulse({...state.position,y:state.position.y+1.02},'start');
      } else if(type==='takeoff') {
        onPose('takeoff');
        motes.pulse({...state.position,y:state.position.y+1.05},'launch');
      } else if(type==='falcon-reveal') {
        playBird('fly');
        motes.pulse(state.position,'launch');
      } else if(type==='jump-landing') {
        playBird(dudeconPreview?'idle':'land');
        placeHuman(state.position,state.yaw);
        onPose('jump-landing');
        motes.pulse({...state.position,y:state.position.y+.36},'land');
      } else if(type==='landing-unavailable') {
        onMessage('Procure um ponto livre na doca para pousar.');
      }
    }
  }
  function finish(state) {
    character.model.visible=savedVisibility;
    humanReveal.value=1;
    birdReveal.value=0;
    shell.visible=false;
    verticalPose?.restore();
    if(verticalPose)verticalWeights=verticalMotion.update(0,{phase:'human'});
    mixer?.stopAllAction();
    running=null;
    if(owned){owned=false;releaseControls();}
    phaseTime=0;
    wasCameraFlying=false;
    if(state&&phaseName!=='human')onState('human');
    phaseName='human';
  }

  async function handleToggle() {
    if(disposed)return false;
    let state=flight.snapshot();
    if(state.phase==='human') {
      if(!isAllowed())return false;
      let ctx=getGroundedContext?.();
      if(!ctx?.grounded){onMessage('Use a transformação com '+actorLabel+' no chão da doca.');return false;}
      if(loadState!=='ready') {
        if(pendingTakeoff)return false;
        pendingTakeoff=true;
        onMessage('Carregando o '+birdLabel+'…');
        try{
          if(!await ensureBird()||disposed||!isAllowed()||flight.snapshot().phase!=='human')return false;
          ctx=getGroundedContext?.();
          if(!ctx?.grounded){onMessage('Use a transformação com '+actorLabel+' no chão da doca.');return false;}
        }finally{pendingTakeoff=false;}
      }
      if(!flight.toggle(ctx)) {onMessage('Afaste-se da parede para abrir espaço para a transformação.');return false;}
      if(claimControls()!==true){flight.reset();return false;}
      home={...ctx.position,yaw:ctx.yaw};
      savedVisibility=character.model.visible;
      installReveal(THREE,character.model,humanReveal);
      owned=true;
      state=flight.snapshot();
      phaseName=state.phase;
      phaseTime=0;
      onState(phaseName);
      noteEvents(flight.drainEvents(),state);
      return true;
    }
    const landingPoint=getLandingPoint?.(state.position,state.zone);
    const result=flight.toggle({landingPoint});
    const next=flight.snapshot();
    noteEvents(flight.drainEvents(),next);
    if(next.phase==='human')finish(next);
    return result;
  }
  function update(dt,input={}) {
    motes.update(dt);
    if(!owned)return false;
    const state=flight.update(dt,input);
    const changed=phaseName!==state.phase;
    if(changed){phaseName=state.phase;phaseTime=0;approachSpan=state.landingDistance??0;onState(state.phase);}else phaseTime+=dt;
    noteEvents(flight.drainEvents(),state);
    if(state.phase==='human'){finish();return false;}
    if(state.phase==='takeoff') {
      humanReveal.value=1-THREE.MathUtils.smoothstep(phaseTime,.09,.43);
      if(dudeconPreview){
        playBird('takeoff');
        const progress=THREE.MathUtils.clamp(phaseTime/.42,0,1);
        shell.visible=true;
        shell.position.set(state.position.x,state.position.y+.95*THREE.MathUtils.smoothstep(progress,.48,1),state.position.z);
        shell.rotation.set(0,peregrineModelEuler(state).y,0,'YXZ');
        birdReveal.value=THREE.MathUtils.smoothstep(progress,.20,.80);
        if(running){running.paused=true;running.time=progress*(running.getClip().duration-.0001);}
        mixer?.update(dt);
      }
    } else if(state.phase==='flight'||state.phase==='landing'||state.phase==='reverting') {
      shell.visible=true;
      shell.position.set(state.position.x,state.position.y,state.position.z);
      const modelRotation=peregrineModelEuler(state);
      if(verticalPose)verticalWeights=verticalMotion.update(dt,state);
      const expression=verticalWeights.dive*.19-verticalWeights.climb*.09;
      shell.rotation.set(modelRotation.x+expression,modelRotation.y,modelRotation.z,'YXZ');
      if(!wasCameraFlying)cameraAnchor.copy(shell.position);
      if(state.phase==='reverting') {
        character.model.visible=true;
        humanReveal.value=THREE.MathUtils.smoothstep(phaseTime,.04,.36);
        birdReveal.value=1-THREE.MathUtils.smoothstep(phaseTime,.09,.42);
        if(dudeconPreview)playBird('idle');
      } else {
        character.model.visible=false;
        if(!wasCameraFlying){birdReveal.value=dudeconPreview?Math.max(.28,birdReveal.value):.28;wasCameraFlying=true;}
        birdReveal.value=Math.min(1,birdReveal.value+dt*5.4);
        playBird(state.phase==='landing'?'land':state.wingMotion==='glide'?'glide':'fly');
      }
      verticalPose?.restore();
      if(running){
        const inFlap=state.phase==='flight'&&running===actions?.fly;
        if(dudeconPreview&&state.phase==='landing'&&approachSpan>.008){
          running.paused=true;
          running.time=THREE.MathUtils.clamp(1-state.landingDistance/approachSpan,0,1)*(running.getClip().duration-.0001);
        }else if(dudeconPreview&&inFlap&&state.boost>.04){
          running.paused=true;
          running.time=((state.beatClock+PIGEON_POWER_PHASE_OFFSET)%1)*running.getClip().duration;
        }else{
          if(dudeconPreview)running.paused=false;
          running.setEffectiveTimeScale(inFlap&&!dudeconPreview?1+state.boost*.52:1);
        }
      }
      mixer?.update(dt);
      if(state.phase==='flight')verticalPose?.apply({...verticalWeights,boost:state.boost,beatClock:state.beatClock});
      const viewYaw=Number.isFinite(input.cameraYaw)?input.cameraYaw:state.yaw;
      const viewPitch=finite(input.cameraPitch);
      const forwardX=-Math.sin(viewYaw),forwardZ=-Math.cos(viewYaw);
      const cameraDistance=state.phase==='reverting'?3.7:3.65;
      cameraAnchor.lerp(shell.position,1-Math.exp(-12*Math.max(0,finite(dt))));
      cameraTarget.set(cameraAnchor.x-forwardX*cameraDistance,
        Math.max(.32,cameraAnchor.y+1.11-Math.sin(viewPitch)*.88),cameraAnchor.z-forwardZ*cameraDistance);
      camera.position.copy(cameraTarget);
      lookAt.set(cameraAnchor.x+forwardX*1.05,cameraAnchor.y+.64+Math.tan(viewPitch)*2.65,cameraAnchor.z+forwardZ*1.05);
      camera.lookAt(lookAt);
    } else {
      character.model.visible=savedVisibility;
      humanReveal.value=1;
    }
    return true;
  }
  function abort({restore=true}={}) {
    if(!owned)return false;
    const st=flight.snapshot();
    if(restore&&home)placeHuman(home,home.yaw);
    motes.hide();
    flight.reset();
    finish(st);
    return true;
  }
  return {
    handleToggle,update,abort,ensureBird,prefetchAssets,
    loadingStatus:()=>({state:loadState,...measuredLoad,model:birdBuffer?.status()??null,motion:motionBuffer?.status()??null}),
    get active(){return owned;},
    get phase(){return flight.snapshot().phase;},
    get loadState(){return loadState;},
    getFlightState(){return flight.snapshot();},
    getVerticalPresentation(){return {...verticalWeights};},
    motionStatus(){return {variant:dudeconPreview?'dudecon':'original',clip:running?.getClip().name??null,time:running?.time??null,visible:shell.visible};},
    dispose(){disposed=true;birdBuffer?.dispose();motionBuffer?.dispose();abort();motes.dispose();mixer?.stopAllAction();disposeActor(actor);scene.remove(shell);}
  };
}
