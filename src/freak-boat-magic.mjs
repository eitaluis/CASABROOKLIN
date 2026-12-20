import {freakLaunchProfile} from './freak-launch-profile.mjs?v=freak-three-deep-pulls-20261219';
const VFX=new URL('../assets/vfx/freak/',import.meta.url);
const MAX=19,LIFE=.41;
const mask=(T,x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export function createFreakBoatMagic(T,scene,boat){
 let readyTrail=false,readySparkle=false,disposed=false,n=0,time=0,emission=0;
 const loader=new T.TextureLoader();
 const trailMap=loader.load(new URL('vinish-trail-gradient.png?v=freak-magic-20261219',VFX).href,()=>{if(!disposed)readyTrail=true;});
 const sparkleMap=loader.load(new URL('vinish-sparkle-twinkle.png?v=freak-magic-20261219',VFX).href,()=>{if(!disposed)readySparkle=true;});
 trailMap.colorSpace=sparkleMap.colorSpace=T.SRGBColorSpace;
 sparkleMap.repeat.set(1/8,1/8);
 sparkleMap.generateMipmaps=false;sparkleMap.minFilter=T.LinearFilter;
 const xyz=new T.BufferAttribute(new Float32Array(MAX*6),3).setUsage(T.DynamicDrawUsage);
 const uv=new T.BufferAttribute(new Float32Array(MAX*4),2).setUsage(T.DynamicDrawUsage);
 const geometry=new T.BufferGeometry();
 const index=[];for(let i=0;i<MAX-1;i++){const j=i*2;index.push(j,j+1,j+2,j+2,j+1,j+3);}
 geometry.setAttribute('position',xyz);geometry.setAttribute('uv',uv);geometry.setIndex(index);geometry.setDrawRange(0,0);
 const material=new T.MeshBasicMaterial({color:0xffc970,map:trailMap,side:T.DoubleSide,transparent:true,depthTest:true,
  depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:0});
 const trail=new T.Mesh(geometry,material);
 trail.name='Freak · rastro mágico da popa · Vinish';
 trail.renderOrder=3;trail.frustumCulled=false;trail.visible=false;scene.add(trail);
 const sparkleMaterial=new T.SpriteMaterial({map:sparkleMap,color:0xffdfa7,transparent:true,depthTest:true,
  depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:0});
 const sparkles=[[-1.04,.11,-1.82],[1.04,.11,-1.82],[-.96,.14,1.88],[.96,.14,1.88]].map(([x,y,z],i)=>{
   const s=new T.Sprite(sparkleMaterial);
   s.name='Freak · faísca na borda inferior · Vinish';
   s.position.set(x,y,z);s.scale.setScalar(i<2?.65:.52);s.renderOrder=4;s.visible=false;boat.add(s);
   return s;
 });
 const showSparkles=visible=>{for(const s of sparkles)s.visible=visible;};
 const samples=Array.from({length:MAX},()=>({p:new T.Vector3(),age:0}));
 const head=new T.Vector3(),side=new T.Vector3();
 function clear(){n=0;emission=0;trail.visible=false;showSparkles(false);}
 function update(dt,phase,progress,bank){
  if(disposed)return;
  dt=Math.max(0,Math.min(dt,.12));time+=dt;
  if(phase!=='takeoff'&&phase!=='flight'){clear();return;}
  const pull=phase==='takeoff'&&Number.isFinite(progress)?freakLaunchProfile(progress).impulse:0;
  const turn=phase==='flight'?mask(T,Math.abs(bank),.06,.195):0;
  const wanted=Math.max(pull,turn*.64);
  emission+=(wanted-emission)*(1-Math.exp(-dt*(wanted>emission?15:7)));
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const weight=emission*(reduced?.56:1);
  if(readySparkle){
    // Original flipbook on the outside of both lower gunwales.
    const i=Math.floor(time*30+19)%64;
    sparkleMap.offset.set(i%8/8,(7-Math.floor(i/8))/8);
    sparkleMaterial.opacity=Math.min(.72,.28+weight*.44)*(reduced?.75:1);
    showSparkles(true);
  }else showSparkles(false);
  if(!readyTrail){trail.visible=false;return;}
  boat.localToWorld(head.set(0,-.075,-2.96));
  while(n&&(time-samples[n-1].age>LIFE||samples[n-1].p.distanceToSquared(head)>81))n--;
  if(weight>.06&&(!n||samples[0].p.distanceToSquared(head)>.027)){
    for(let i=Math.min(n,MAX-1);i>0;i--){samples[i].p.copy(samples[i-1].p);samples[i].age=samples[i-1].age;}
    samples[0].p.copy(head);samples[0].age=time;n=Math.min(n+1,MAX);
  }
  trail.visible=n>1&&weight>.026;
  if(!trail.visible)return;
  material.opacity=weight*.64;
  for(let i=0;i<n;i++){
    const {p}=samples[i],a=samples[Math.max(0,i-1)].p,b=samples[Math.min(n-1,i+1)].p;
    side.subVectors(a,b).set(side.z,0,-side.x).normalize().multiplyScalar(.10+.15*(1-i/(n-1)));
    xyz.setXYZ(i*2,p.x+side.x,p.y,p.z+side.z);
    xyz.setXYZ(i*2+1,p.x-side.x,p.y,p.z-side.z);
    const u=1-i/(n-1);
    uv.setXY(i*2,u,0);uv.setXY(i*2+1,u,1);
  }
  geometry.setDrawRange(0,(n-1)*6);xyz.needsUpdate=uv.needsUpdate=true;
 }
 return {update,clear,snapshot:()=>({readyTrail,readySparkle,trail:trail.visible,sparkle:sparkles[0].visible,sparklePositions:sparkles.map(s=>s.position.toArray())}),
   dispose(){disposed=true;clear();scene.remove(trail);boat.remove(...sparkles);geometry.dispose();material.dispose();sparkleMaterial.dispose();trailMap.dispose();sparkleMap.dispose();}};
}
