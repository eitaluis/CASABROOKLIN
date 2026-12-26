import {createUnityAmaxVfx} from './amax-unity-vfx.mjs?v=mobile-duel-20261226';
import {createAmaxContactGlyphTexture} from './amax-fire-glyph.mjs?v=unity-amax-20261226';
import {cethielCell,cethielProjection} from './cethiel-fireball.mjs?v=cethiel-cc0-flight-01';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VolumetricFire} from './vendor/volumetric-fire.js?v=mit-volumetric-fire-webgl2-20261126a';
const ROOT=new URL('../assets/vfx/divine/',import.meta.url);
const FIRE=new URL('../assets/fire/',import.meta.url);
const profiles={
 ember:{duration:1.32,tint:0xff8a23},still:{duration:1.36,tint:0x8dcaff},peace:{duration:1.42,tint:0xf6be63},
 staff:{duration:1.17,tint:0xffcf7d},veil:{duration:1.49,tint:0xa592ea},opening:{duration:1.24,tint:0x70f2ca},
 bind:{duration:1.42,tint:0xffb957},strike:{duration:1.03,tint:0x73bdff},fist:{duration:1.12,tint:0x65c9ff},
 knot:{duration:1.40,tint:0xfa98dd}
};
export function createDivineCinematics({T,scene,camera,touch=false}){
 const root=new T.Group();root.name='Grimório · efeitos cinemáticos';scene.add(root);
 const loader=new T.TextureLoader(),textures={}; let loaded=0,closedFist=null;
 const tex=(key,base,file,repeat=false)=>{
  const t=loader.load(new URL(file,base).href,()=>loaded++);t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;
  t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;return textures[key]=t;
 };
 for(const name of ['smoke','mist','spark','glow','trace','burst','flame'])tex(name,ROOT,name+'.webp');
 let projectileAtlasReady=false,projectileAtlas=null;
 function prepareProjectileAtlas(){
  if(projectileAtlas)return;
  projectileAtlas=loader.load(new URL('cethiel-fireball-cc0.webp?v=cethiel-cc0-flight-01',ROOT).href,()=>{projectileAtlasReady=true;},undefined,()=>{});
  projectileAtlas.colorSpace=T.SRGBColorSpace;projectileAtlas.generateMipmaps=false;
  projectileAtlas.minFilter=projectileAtlas.magFilter=T.LinearFilter;
 }
 const unityAmax=createUnityAmaxVfx({T,root,camera,touch,textures,loader,glyphTexture:createAmaxContactGlyphTexture(T)});
 const projectileDirection=new T.Vector3(),eyeRight=new T.Vector3(),eyeUp=new T.Vector3();
 const fireNoise=tex('fireNoise',FIRE,'nzw.png',true),fireProfile=tex('fireProfile',FIRE,'firetex.png');
 const TAU=Math.PI*2,F=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0);
 const seed=i=>((Math.sin(i*127.13+52.62)*43687.18)%1+1)%1;
 const ease=t=>t*t*(3-2*t),cap=(t)=>Math.max(0,Math.min(1,t));
 const tick=(t,beg,end)=>cap((t-beg)/(end-beg));
 const clampAlpha=(m,a)=>{m.opacity=cap(a);};
 const add=(p,x,y,z)=>p.clone().add(new T.Vector3(x,y,z));
 const shardGeo=new T.CylinderGeometry(0,.19,.62,5,1);
 const shardMat=new T.MeshStandardMaterial({color:0x96d7fc,emissive:0x4eaad9,emissiveIntensity:.58,roughness:.27,metalness:.38,transparent:true,opacity:.84,depthWrite:false});
 const pulseLight=new T.PointLight(0xffffff,0,5,2.1),emberLight=new T.PointLight(0xff8e32,0,4.6,2.1);
 root.add(pulseLight,emberLight);
 new GLTFLoader().load(new URL('fist.glb',ROOT).href,gltf=>{
  gltf.scene.updateMatrixWorld(true);let mesh;gltf.scene.traverse(n=>{if(n.isMesh&&!mesh)mesh=n;});
  if(!mesh)return;
  const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();
  const center=geo.boundingBox.getCenter(new T.Vector3()),size=geo.boundingBox.getSize(new T.Vector3());
  geo.translate(-center.x,-center.y,-center.z);geo.rotateX(Math.PI/2);geo.scale(1.36/size.y,1.36/size.y,1.36/size.y);
  closedFist=geo;mesh.geometry.dispose();mesh.material.dispose();
 },undefined,()=>{ /* The pressure plume fallback remains available without the optional model. */ });

 const halo=new T.TorusGeometry(1,.042,touch?6:9,touch?33:54);
 const fires=new Map(),veils=new Map();let current=null,protectedCircle=null,veilGlyph=null;
 const veilGlyphMap=loader.load(new URL('lmun-a421.svg?v=lmun-glyph-a421-2',ROOT).href);
 const spriteCache=new Map();let spriteAllocations=0,spriteReuse=0;
 function particle(parent,type,color,glow=true){
  const key=type+":"+Number(glow);
  let s=spriteCache.get(key)?.pop();
  if(s)spriteReuse++;
  if(!s){spriteAllocations++;
  const mat=new T.SpriteMaterial({map:textures[type],color,transparent:true,opacity:0,depthWrite:false,toneMapped:false,
    blending:glow?T.AdditiveBlending:T.NormalBlending});
  s=new T.Sprite(mat);s.userData.type=type;s.userData.fxPool=key;s.renderOrder=glow?62:61;
  }
  s.material.color.setHex(color);s.material.opacity=0;s.material.rotation=0;s.visible=false;
  parent.add(s);return s;
 }
 function put(s,p,w,h,a,spin=0){s.position.copy(p);const size=s.parent?.name==='Braseiro · chama e calor'?1:1.65;s.scale.set(w*size,h*size,1);s.material.rotation=spin;clampAlpha(s.material,a);s.visible=a>.008;}
 function recycleSprite(sprite){
   const key=sprite.userData.fxPool;if(!key)return false;
   const bin=spriteCache.get(key)??[];if(!spriteCache.has(key))spriteCache.set(key,bin);
   sprite.removeFromParent();sprite.visible=false;
   if(bin.length<(touch?12:20))bin.push(sprite);else sprite.material.dispose();
   return true;
 }
 function drop(group){
   if(!group)return;
   const sprites=[];
   group.traverse(n=>{
     if(n.userData.fxPool)sprites.push(n);
     else if(n.isSprite||n.userData.ownedMaterial)n.material.dispose();
     if(n.userData.ownedGeometry)n.geometry.dispose();
   });
   for(const s of sprites)recycleSprite(s);
   group.removeFromParent();
 }
 let warmStarted=false;
 const idle=()=>new Promise(done=>{
   if(typeof requestIdleCallback==='function')requestIdleCallback(done,{timeout:850});
   else setTimeout(done,45);
 });
 async function prepare(renderer,canWarm=()=>true){
   if(warmStarted||!renderer||!camera)return false;warmStarted=true;
   const valid=()=>!renderer.getContext().isContextLost();
   const wait=async()=>{for(let retry=0;retry<8&&valid();retry++){await idle();if(canWarm()&&!current&&!protectedCircle&&!veils.size)return true;}return false;};
   if(!(await wait())){warmStarted=false;return false;}
   const warm=new T.Scene(), samples=[], counts={smoke:[2,0],mist:[2,4],spark:[0,12],glow:[0,9],trace:[0,9],burst:[0,2],flame:[0,2]};
   for(const [type,slots] of Object.entries(counts)){
     for(let glow=0;glow<=1;glow++)for(let i=0;i<slots[glow];i++)samples.push(particle(warm,type,0xffffff,Boolean(glow)));
   }
   try{await renderer.compileAsync?.(warm,camera,scene);}
   finally{for(const s of samples)recycleSprite(s);}
   for(const texture of [...Object.values(textures),projectileAtlas,veilGlyphMap].filter(Boolean)){
     if(!(await wait())||!valid())break;
     if(texture.image?.naturalWidth||texture.image?.width)renderer.initTexture?.(texture);
   }
   return true;
 }
 function volume(parent,origin,size){
  if(!camera)return null;
  const v=new VolumetricFire({camera,textureNoise:fireNoise,textureProfile:fireProfile,width:size*.82,height:size,depth:size*.53,
     sliceSpacing:touch?.105:.071,segments:touch?14:23});
  v.name='A’MAX · chama volumétrica da mesma família da lareira';
  v.material.uniforms.magnitude.value=1.42;
  v.material.uniforms.noiseScale.value.set(1.35,2.45,1.0,.65);
  v.material.uniforms.lacunarity.value=2.05;v.material.uniforms.gain.value=.54;
  const Q=new T.Quaternion();
  v.setControlPoints([
   {pos:new T.Vector3(0,-.49*size,0),scale:new T.Vector3(.79*size,1,.48*size),rot:Q},
   {pos:new T.Vector3(-.033*size,-.18*size,0),scale:new T.Vector3(.77*size,1,.47*size),rot:Q},
   {pos:new T.Vector3(.08*size,.19*size,0),scale:new T.Vector3(.56*size,1,.37*size),rot:Q},
   {pos:new T.Vector3(.035*size,.50*size,0),scale:new T.Vector3(.12*size,1,.08*size),rot:Q},
  ]);
  v.position.copy(origin);v.renderOrder=60;parent.add(v);return v;
 }
 // One world-space cloud from the existing smoke textures. No flash, emission trail or actor follow.
 function endVeilGlyph(){
  if(!veilGlyph)return;
  veilGlyph.sprite.removeFromParent();veilGlyph.sprite.material.dispose();veilGlyph=null;
 }
 function startVeilGlyph(p,zone){
  endVeilGlyph();
  const m=new T.SpriteMaterial({map:veilGlyphMap,color:0xf4dbac,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
  const sprite=new T.Sprite(m);sprite.name='L’MUN · A421 jmn';sprite.position.copy(p());sprite.renderOrder=64;
  sprite.scale.set(.16,.22,1);root.add(sprite);veilGlyph={sprite,zone,t:0,anchor:p};
 }
 function runVeilGlyph(dt,zone){
  if(!veilGlyph)return;
  const g=veilGlyph;g.t+=dt;
  if(g.zone!==zone||g.t>=.37){endVeilGlyph();return;}
  g.sprite.material.opacity=.95*ease(tick(g.t,0,.085))*(1-ease(tick(g.t,.205,.37)));
  g.sprite.position.copy(g.anchor());
  const grow=1+.06*ease(tick(g.t,0,.16));g.sprite.scale.set(.16*grow*1.65,.22*grow*1.65,1);
 }
 function veilAt(key,p,zone){
  const prev=veils.get(key);if(prev)drop(prev.group);
  const group=new T.Group();group.name='L’MUN · nuvem violeta';root.add(group);
  const wisps=Array.from({length:touch?6:9},(_,i)=>{
   const core=i<3, color=core?[0x7752ae,0xa37ad3,0x8c63c1][i]:i%2?0x9976c9:0x7152a2;
   return {sprite:particle(group,core?'smoke':'mist',color,false),core,a:i*2.39996,delay:i*.025,drift:seed(i+16)};
  });
  veils.set(key,{group,wisps,p:p.clone(),zone,t:0});
 }
 function updateVeils(dt,zone){
  for(const [key,v] of veils){
   v.t+=dt;
   if(v.t>=1.12||zone!==v.zone){drop(v.group);veils.delete(key);continue;}
   v.wisps.forEach(({sprite,core,a,delay,drift},i)=>{
    const u=cap((v.t-delay)/(1.12-delay)), spread=ease(tick(u,0,.67));
    const rise=u*.62+.12*Math.sin(u*Math.PI), angle=a+(.35+drift*.36)*u;
    const fade=ease(tick(u,0,core?.26:.34))*(1-ease(tick(u,core?.24:.35,1)));
    const r=(core?.09:.20)+spread*(core?.49:.91)*( .72+drift*.32);
    put(sprite,add(v.p,Math.cos(angle)*r,(core?.66+i*.19:.51+drift*.97)+rise,Math.sin(angle)*r),
     (core?1.04:.81)+spread*(core?1.19:1.02),(core?1.27:.92)+spread*(core?1.11:1.00),
     fade*(core?.88:.60),(i%2?1:-1)*(.5+a*.16+u*.95));
   });
  }
 }
 function fireRecord(key,p){
  let f=fires.get(key);if(f)return f;
  const g=new T.Group();g.name='Braseiro · chama e calor';root.add(g);
  const center=add(p,0,.68,0),v=typeof key==='string'&&['hall','library','training','bedroom','dock'].includes(key)?volume(g,center,1.30):null,fallback=particle(g,'flame',0xffa744);
  const s=Array.from({length:touch?4:7},()=>particle(g,'spark',0xffb85b));
  const smoke=particle(g,'smoke',0x54403a,false);
  const light=emberLight;
  f={g,v,fallback,s,smoke,light,center,t:0};fires.set(key,f);return f;
 }
 function clearFire(key){
  const f=fires.get(key);if(!f)return;
  if(f.v){f.v.geometry.dispose();f.v.material.dispose();}
  drop(f.g);fires.delete(key);
 }
 function fire(key,p,active,dt){
  let f=fires.get(key);
  if(!active){if(f)f.g.visible=false;return;}
  f=fireRecord(key,p);f.g.visible=true;f.t+=dt;f.center.copy(add(p,0,.68,0));f.v?.position.copy(f.center);const t=f.t;
  if(f.v&&loaded>=9){f.v.visible=true;f.v.scale.set(1,1+Math.sin(t*10.7)*.09,1);camera?.updateMatrixWorld(true);f.v.updateMatrixWorld(true);f.v.update(t*1.12);f.fallback.visible=false;}
  else put(f.fallback,f.center,.59,.92,.85,.08*Math.sin(t*7));
  f.light.position.copy(f.center);f.light.intensity=2.7+1.2*Math.sin(t*19)**2;
  put(f.smoke,add(f.center,.22*Math.sin(t*1.4),.61,0),.73,.92,.34,t*.21);
  f.s.forEach((s,i)=>{const a=(t*(.44+seed(i)*.44)+seed(i+12))%1;
    put(s,add(f.center,(seed(i+4)-.5)*(.31+a*.76),a*1.06,(seed(i+9)-.5)*.4),.07*(1-a)+.03,.15*(1-a)+.04,(1-a)*.94,seed(i+32)*TAU);
  });
 }
 function fist(parent){
    if(!closedFist)return null;
  const g=new T.Group();g.name='Punho · malha tridimensional CC0';parent.add(g);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{gain:{value:0},clock:{value:0},mask:{value:textures.smoke}},vertexShader:`
    varying vec3 vn;varying vec3 vp;varying vec2 st;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);vn=normalize(normalMatrix*normal);vp=-p.xyz;st=vec2(position.x*.58+.5,position.z*.72+.48);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float gain;uniform float clock;uniform sampler2D mask;varying vec3 vn;varying vec3 vp;varying vec2 st;void main(){
       float edge=pow(1.-abs(dot(normalize(vn),normalize(vp))),2.);
       float pool=texture2D(mask,fract(st+vec2(.08*clock,-.21*clock))).a;
       float pulse=.67+.33*sin(st.y*39.+st.x*16.-clock*14.);
       vec3 c=mix(vec3(.03,.17,.40),vec3(.48,.85,1.),edge*.82+pool*.12);
       gl_FragColor=vec4(c,gain*(.17+edge*.53+pool*.24)*(.83+pulse*.17));}`});
  const modeled=new T.Mesh(closedFist,m);
  modeled.renderOrder=64;g.add(modeled);
  g.userData.ownedMaterial=true;g.material=m;return g;
 }
 function start(spec,{origin,end,forward,base,zone,targetKind,flightTime}){
  // A recast always replaces the short foreground layer; the zone-bound ward and brazier are separate.
  if(current){if(current.fire){current.fire.geometry.dispose();current.fire.material.dispose();}drop(current.group);}
  const {tint,duration:standardTime}=profiles[spec.mode];const duration=flightTime?flightTime+.65:standardTime;const group=new T.Group();group.name=spec.name+' · VFX';
  root.add(group);
  const layers=['mist','glow','trace','burst','smoke','flame'].reduce((m,k)=>(m[k]=particle(group,k,tint,!['smoke','mist'].includes(k)),m),{});
  layers.mist.material.color.setHex(spec.mode==='veil'?0x654f9c:tint);
  layers.smoke.material.color.setHex(spec.mode==='ember'?0x513230:spec.mode==='veil'?0x392955:tint);
  const dust=Array.from({length:touch?13:22},(_,i)=>particle(group,i%4===0?'trace':i%3===0?'glow':'spark',i%6===0?0xfff4e1:tint));
  const extra=Array.from({length:touch?4:7},(_,i)=>particle(group,['opening','bind','knot'].includes(spec.mode)?'trace':i%2?'glow':'mist',tint,!['veil','peace','still'].includes(spec.mode)));
  current={spec,group,origin,end,forward,base,zone,targetKind,duration,flightTime,layers,dust,extra,t:0,light:pulseLight};
  if(spec.mode==='ember'&&flightTime)prepareProjectileAtlas();
  if(spec.mode==='ember'&&flightTime&&projectileAtlasReady){
    const m=new T.SpriteMaterial({map:projectileAtlas,transparent:true,depthWrite:false,toneMapped:false});
    const sprite=new T.Sprite(m);sprite.name='A’MAX · Fireball Effect (Cethiel · CC0)';
    sprite.center.set(.70,.47);sprite.renderOrder=63;sprite.visible=false;group.add(sprite);
    current.projectile=sprite;current.projectileFrame=-1;current.projectileAngle=0;
  }
  pulseLight.color.setHex(tint);
  if(spec.mode==='fist'){current.fist=fist(group);current.fist?.quaternion.setFromUnitVectors(F,forward);}
  if(spec.mode==='still'){
    current.shards=Array.from({length:touch?7:11},(_,i)=>{const a=i*TAU/(touch?7:11),r=.56+seed(i+31)*.45,s=new T.Mesh(shardGeo,shardMat);
      s.position.copy(add(base,Math.cos(a)*r,.18+.13*seed(i+11),Math.sin(a)*r));
      s.rotation.set(.27*Math.sin(a),2.89*a,.28*Math.cos(a));group.add(s);return s;
    });
  }
  if(spec.mode==='bind'){
    const ropes=[];for(let j=0;j<2;j++){
      const curves=Array.from({length:58},(_,i)=>{
        const t=i/57,a=t*TAU*2.16+j*.24,r=.6+.057*Math.sin(t*20.7);
        return new T.Vector3(base.x+Math.sin(a)*r,base.y+.13+t*.56+(j-.5)*.04,base.z+Math.cos(a)*r);
      });
      const geo=new T.TubeGeometry(new T.CatmullRomCurve3(curves),54,j?.033:.047,5,false);
      const m=new T.MeshStandardMaterial({color:j?0xd1974a:0x694b26,emissive:j?0xffbf5b:0x9f6735,emissiveIntensity:j?1.22:.37,metalness:.22,roughness:.52,transparent:true,depthWrite:false});
      const mesh=new T.Mesh(geo,m);mesh.userData.ownedMaterial=true;mesh.userData.ownedGeometry=true;
      group.add(mesh);ropes.push(mesh);
    }
    current.ropes=ropes;
  }
  if(spec.mode==='ember'&&!['beacon','miss','duel','solid'].includes(targetKind))current.fire=volume(group,add(end,0,.20,0),1.67);
  run(current,0);
 }
 function directionAngle(from,to){
  if(!camera)return 0;
  const world=to.clone().sub(from).normalize(),right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),
    V=up.clone().applyQuaternion(camera.quaternion);
  return Math.atan2(world.dot(V),world.dot(right));
 }
 function run(f,dt){
  f.t+=dt;
  const {duration,dust,extra,layers:L,origin,end,forward,base,light,spec}=f;
  const u=cap(f.t/duration),impact=f.flightTime?f.flightTime/duration:spec.mode==='strike'||spec.mode==='fist'?.27:.32,
   flight=tick(u,0,impact),b=tick(u,impact,1),hit=cap(1-b),
   flash=hit*cap(b*9+.16),side=new T.Vector3(forward.z,0,-forward.x),
   pad=end.clone().setY(base.y+.13),p=origin.clone().lerp(end,ease(flight)),angle=directionAngle(origin,end);
  let lightP=p,lighting=5*flash*flash;
  for(const s of Object.values(L))s.visible=false;
  for(const s of extra)s.visible=false;
  switch(spec.mode){
   case 'ember':
    if(f.targetKind==='miss'&&u>=impact){light.intensity=0;return false;}
    if(f.projectile){
      f.projectile.visible=u<impact;
      if(f.projectile.visible){
        const cell=cethielCell(flight);
        if(f.projectileFrame!==cell.frame){
          projectileAtlas.offset.set(cell.x,cell.y);projectileAtlas.repeat.set(cell.w,cell.h);
          projectileAtlas.updateMatrix();f.projectileFrame=cell.frame;
        }
        projectileDirection.copy(end).sub(origin).normalize();
        eyeRight.set(1,0,0);eyeUp.set(0,1,0);
        if(camera){eyeRight.applyQuaternion(camera.quaternion);eyeUp.applyQuaternion(camera.quaternion);}
        const view=cethielProjection(projectileDirection.dot(eyeRight),projectileDirection.dot(eyeUp),f.projectileAngle);
        f.projectileAngle=view.angle;
        put(f.projectile,p,1.26*view.width,.79, f.targetKind==='miss'?.94-.65*tick(flight,.82,1):.94,view.angle);
      }
    }
    if(!f.projectile||u>=impact)put(L.flame,add(p,0,u<impact?0:.42,0),.58+.79*b,.62+1.26*b,u<impact?.98:hit*.67,Math.sin(u*20)*.23-.2);
    put(L.glow,p,.60+.88*b,.60+.88*b,u<impact?(f.projectile?.46:.88):flash*.94);
    put(L.smoke,add(p,.19*b,.70+1.05*b,.05),1.4+1.1*b,1.8+.9*b,flash*.75,u*.86);
    if(f.fire){f.fire.visible=u>=impact&&b<.87&&loaded>=9;f.fire.scale.setScalar(.60+.46*flash);f.fire.updateMatrixWorld(true);if(f.fire.visible)f.fire.update(f.t*2.0);}
    lighting=flash*10;break;
   case 'still':
    put(L.mist,add(end,0,.01,0),2.25+b*.85,1.59+.22*b,flash*.93,Math.sin(u*2)*.48);
    put(L.glow,add(end,0,.17,0),1.97,1.57,flash*.86);
    f.shards.forEach((s,i)=>{
      const g=cap((b-.012*i)*8);
      s.scale.set((.54+seed(i)*.67)*g*1.65,(.32+seed(i+4)*1.25)*g*(1-b*.42)*1.65,g*1.65);
      s.visible=u>=impact&&b<.84;
    });
    shardMat.opacity=hit*.81;
    extra.forEach((s,i)=>{const a=i*TAU/extra.length;put(s,add(end,Math.cos(a)*(.66+b*.25),Math.sin(a*2)*.13,Math.sin(a)*.66),.62,.91,flash*.38,a);});break;
   case 'peace':
    put(L.glow,add(end,0,1.11-b,0),2.05-b*.23,2.92,flash*.94);
    put(L.mist,add(end,0,.55-b*.44,0),1.92+b,1.68+b*.51,flash*.75,b*.66);
    extra.forEach((s,i)=>{const a=i*2.4-b*2.1;put(s,add(end,Math.sin(a)*(.67+b*.32),.94-b*1.60+i*.093,Math.cos(a)*.73),.82,.73,flash*.52,a);});break;
   case 'staff':
    put(L.burst,add(end,0,.06,0),1.03+.76*b,1.42+.55*b,flash*.39,b*2.5);
    put(L.glow,add(end,.15,.05,0),1.47,1.42,flash*.91);
    extra.forEach((s,i)=>{const a=i*TAU/extra.length+flight*2.4;put(s,add(end,Math.cos(a)*(.20+.63*hit),(-i/extra.length+.5)*(1.3+b*.37),Math.sin(a)*.82),.68,1.06,flash*.58,a);});break;
   case 'veil':
    put(L.smoke,add(end,0,-.24+.44*b,0),2.38+b*1.13,2.82+b*.99,flash*.99,u*1.90);
    put(L.mist,add(end,0,.19,0),1.83+1.16*b,2.76,flash*.51,-u*1.62);
    put(L.glow,add(end,0,-.11,0),2.16,2.31,flash*.86);
    extra.forEach((s,i)=>{const a=i*2.4+b*2.5;put(s,add(end,Math.cos(a)*(.63+b*.84),Math.sin(a*2)*.48,Math.sin(a)*1.09),1.76,1.89,flash*.95,a);});break;
   case 'opening':
    put(L.trace,p,1.65,.34,.84*(1-u),angle);
    put(L.burst,end,1.13+.76*b,.96+b*.95,flash*.99,b*2.8);
    put(L.glow,end,1.66+b*.57,1.96,flash*.81);
    extra.forEach((s,i)=>{const n=(i-(extra.length-1)/2);put(s,end.clone().addScaledVector(side,n*(.10+b*.28)),.85,1.32,flash*.38,Math.PI/2+n*.19);});break;
   case 'bind':
    put(L.glow,add(pad,0,.34,0),1.52,1.42,flash*.86);
    put(L.mist,pad,2.1,1.13,flash*.72,b*.32);
    f.ropes.forEach(r=>{
      r.geometry.setDrawRange(0,Math.floor(r.geometry.index.count*cap(b*7+.23)/3)*3);
      r.material.opacity=hit*.91;
    });
    extra.forEach((s,i)=>{const a=i*.87+u*7;put(s,add(pad,Math.sin(a)*(.87-i*.051),i*.137,Math.cos(a)*.78),1.24,.28,flash*.80,a*.22);});break;
   case 'strike':
    put(L.trace,p,1.90+.8*flight,.34,.97*(1-b),angle);
    put(L.burst,end,1.25+b*.88,1.63+b*.6,flash*.97,.60+u*1.61);
    put(L.smoke,add(end,0,-.16,0),1.6+b*1.45,1.52+b*.62,flash*.57,b*1.81);
    break;
   case 'fist':{
    if(!f.fist&&closedFist){f.fist=fist(f.group);f.fist.quaternion.setFromUnitVectors(F,forward);}
    if(f.fist){f.fist.position.copy(p);f.fist.scale.setScalar(1.65*(.69+Math.sin(Math.PI*flight*.51)*.77+b*.28));
      f.fist.material.uniforms.gain.value=(.51+.63*flight)*(1-b*.90);f.fist.material.uniforms.clock.value=f.t;}
    else put(L.trace,p,1.73,.82,(1-b)*.9,angle);
    put(L.mist,add(p,0,-.04,0),1.92+b,1.46+b*.63,(1-b)*.66,u);
    put(L.glow,p,1.57,1.0,Math.max(1-flight,.53)*.75*(1-b));put(L.burst,end,2.23+b*.45,1.56+b*.74,flash*.72);
    break;
   }
   case 'knot':
    lightP=base;lighting=1.8*flash;
    put(L.mist,pad,4.81+b*.52,1.24,flash*.50,.26*u);
    extra.forEach((s,i)=>{const a=i*TAU/extra.length;put(s,add(pad,Math.sin(a)*(1.80+.7*u),.11+i*.047,Math.cos(a)*(1.80+.7*u)),1.22,.38,flash*.72,a-b*.7);});break;
  }
  light.position.copy(lightP);light.intensity=lighting;
  dust.forEach((s,i)=>{
   const a=seed(i+74)*TAU,vel=.36+seed(i+21)*1.17,delay=seed(i+2)*.22,t=cap((b-delay)/(1-delay)),m=end.clone();
   if(u<impact&&f.projectile){s.visible=false;return;}
   if(u<impact&&['strike','ember','opening','fist'].includes(spec.mode))m.copy(origin).lerp(p,Math.max(0,1-(i+1)*.055));
   const r=t*vel;
   m.x+=Math.cos(a)*r;m.z+=Math.sin(a)*r;
   m.y+=spec.mode==='peace'?(.92-1.28*t):spec.mode==='ember'?(.12+1.4*t*vel):spec.mode==='bind'?(-.57+seed(i+9)*.48):(seed(i+44)-.29)*r+.14*Math.sin(t*Math.PI);
   put(s,m,.11+seed(i+1)*.18,.065+seed(i+5)*.12,(1-t)*(.84-.38*seed(i+87)),a+t*3.4);
  });
  return u<1;
 }
 function wardAt(base,zone){
  clearWard();const group=new T.Group();group.name='Nó de Ísis · Névoa e selo no chão';root.add(group);
  const strands=Array.from({length:touch?15:24},(_,i)=>particle(group,i%3?'trace':'mist',i%3?0xff9cd5:0xa1509e,i%3!==0));
  const m=new T.MeshBasicMaterial({map:textures.trace,color:0xe869c8,transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending});
  const ring=new T.Mesh(halo,m);ring.rotation.x=-Math.PI/2;ring.scale.setScalar(2.53);ring.renderOrder=60;group.add(ring);ring.userData.ownedMaterial=true;
  const cloth=new T.Mesh(new T.PlaneGeometry(3.15,3.15),new T.MeshBasicMaterial({map:textures.tyet,color:0xf292d8,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending}));cloth.rotation.x=-Math.PI/2;cloth.position.y=-.022;cloth.userData.ownedMaterial=true;group.add(cloth);group.position.copy(add(base,0,.078,0));
  protectedCircle={group,strands,cloth,ring,zone,t:0};
 }
 function clearWard(){if(protectedCircle){protectedCircle.cloth.geometry.dispose();drop(protectedCircle.group);protectedCircle=null;}}
 // The motif is an original knot drawn as textured light, not a book illustration or an imported symbol.
 const cn=document.createElement('canvas');cn.width=cn.height=192;const ctx=cn.getContext('2d');
 ctx.translate(96,96);ctx.strokeStyle='white';ctx.lineWidth=5;ctx.shadowBlur=12;ctx.shadowColor='#e671cd';
 ctx.beginPath();ctx.moveTo(0,12);ctx.bezierCurveTo(-41,-20,-34,-61,0,-67);ctx.bezierCurveTo(34,-61,41,-20,0,12);ctx.bezierCurveTo(-58,27,-69,67,-78,53);ctx.moveTo(0,12);ctx.bezierCurveTo(58,27,69,67,78,53);ctx.moveTo(-12,22);ctx.bezierCurveTo(-31,89,31,89,12,22);ctx.stroke();
 textures.tyet=new T.CanvasTexture(cn);
 function update(dt,zone){
  runVeilGlyph(dt,zone);updateVeils(dt,zone);unityAmax.update(dt,zone);
  if(current||protectedCircle){root.updateMatrixWorld(true);camera?.updateMatrixWorld(true);}
  emberLight.intensity=0;
  if(current&&(current.zone!==zone||!run(current,dt))){pulseLight.intensity=0;if(current.fire){current.fire.geometry.dispose();current.fire.material.dispose();}drop(current.group);current=null;}
  if(protectedCircle){const w=protectedCircle;w.t+=dt;if(w.zone!==zone)clearWard();
    else{w.ring.material.opacity=.24+.25*Math.sin(w.t*4.1)**2;w.cloth.material.opacity=.58+.25*Math.sin(w.t*3)**2;
      w.strands.forEach((s,i)=>{const a=i/ w.strands.length*TAU+w.t*.17,r=2.50+.05*Math.sin(w.t*8+i);
        put(s,new T.Vector3(r*Math.cos(a),.11+.17*Math.sin(w.t*6+i)**2,r*Math.sin(a)),.39+seed(i)*.42,.13+seed(i+1)*.31,.39+.34*Math.sin(w.t*4+i)**2,a*1.34);
      });
    }
  }
 }
 return {start,update,prepare,unityAmax,fire,clearFire,wardAt,clearWard,veilAt,startVeilGlyph,endVeilGlyph,status:()=>({unityAmax:unityAmax.status(),spriteAllocations,spriteReuse,mode:current?.spec.mode??(veils.size?'veil':null),veils:veils.size,veilGlyph:Boolean(veilGlyph),elapsed:current?.t??null,loaded,projectileAtlasReady,projectileFrame:current?.projectile?.visible?current.projectileFrame:null,projectileVisible:Boolean(current?.projectile?.visible),realFist:!!closedFist,ward:!!protectedCircle,fireRenderer:camera?'volumetric-hearth':'textured-fallback',layers:current?current.group.children.filter(n=>n.visible).length:0})};
}
