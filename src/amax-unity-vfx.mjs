import {createOpenVfxSpellLayer} from './openvfx-charge-embers.mjs?v=approved-20261227-01';
// Unity Labs Paris / Thomas Iché, 2016 CC0 flipbooks, plus original magical embers.
// FX state is keyed by caster. Only an authoritative contact event starts an explosion.
const ROOT=new URL('../assets/vfx/divine/',import.meta.url);
export const UNITY_AMAX_ATLASES=Object.freeze({
 flame:{file:'unity-fireball02-cc0.webp',grid:8,frames:64,size:1024},
 core:{file:'unity-fireball03-cc0.webp',grid:8,frames:64,size:1024},
 explosion:{file:'unity-explosion02-cc0.webp',grid:5,frames:25,size:1020}
});
export const AMAX_VISUAL_SCALE=2.40;
const cap=x=>Math.max(0,Math.min(1,x));
export function unityAmaxCell(frame,grid,size){
 const k=Math.max(0,Math.min(grid*grid-1,Math.floor(frame))),unit=1/grid,margin=1/size;
 return {x:k%grid*unit+margin,y:1-(Math.floor(k/grid)+1)*unit+margin,w:unit-2*margin,h:unit-2*margin};
}
export function amaxImpactKind(outcome){return outcome==='hit'||outcome==='solid'?'explosion':outcome==='blocked'?'ward':'none';}
export function createUnityAmaxVfx({T,root,camera,touch=false,textures,loader,glyphTexture=null}){
 const atlas={},ready={};let loaded=false,gpuIdle=0,reclaimed=false;
 const planeGeometry=new T.PlaneGeometry(1,1),orbGeometry=new T.SphereGeometry(1,touch?22:36,touch?14:22),records=new Map(),p=new T.Vector3(),q=new T.Vector3(),dir=new T.Vector3(),side=new T.Vector3();
 const light=new T.PointLight(0xffa04c,0,8.2,2);root.add(light);light.name='A’MAX · iluminação dinâmica no corpo e chão';light.userData.iosPriorityLight=true;
 const forward=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0),normal=new T.Vector3(),surfaceTangent=new T.Vector3(),surfaceUp=new T.Vector3(),viewDirection=new T.Vector3(),inverseCamera=new T.Quaternion();
 const hash=i=>((Math.sin(i*127.13+48.6)*43687.18)%1+1)%1;
 function lazy(){
  if(loaded)return;loaded=true;
  for(const [k,info] of Object.entries(UNITY_AMAX_ATLASES)){
   atlas[k]=loader.load(new URL(info.file+'?v=unity-amax-20261226',ROOT).href,()=>ready[k]=true,undefined,()=>ready[k]=false);
   atlas[k].colorSpace=T.SRGBColorSpace;atlas[k].generateMipmaps=false;atlas[k].minFilter=atlas[k].magFilter=T.LinearFilter;
  }
 }
 function flipbook(group,k,additive){
  const m=new T.ShaderMaterial({uniforms:{atlas:{value:atlas[k]},cell:{value:new T.Vector4(0,0,1,1)},strength:{value:0}},
   vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D atlas; uniform vec4 cell; uniform float strength; varying vec2 vUv;
    void main(){vec4 c=texture2D(atlas,cell.xy+vUv*cell.zw);gl_FragColor=vec4(c.rgb,c.a*strength);
    #include <colorspace_fragment>
    }`,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,blending:additive?T.AdditiveBlending:T.NormalBlending});
  const mesh=new T.Mesh(planeGeometry,m);mesh.name='A’MAX · Unity '+k;mesh.renderOrder=k==='explosion'?65:64;mesh.visible=false;group.add(mesh);return mesh;
 }

 // Contact ripple adapted from gennai, Energy Shield with Hit Ripple (MIT).
 // The flame is projected onto the barrier's tangent plane rather than the actor.
 function ripple(group){
  const mat=new T.ShaderMaterial({uniforms:{progress:{value:0},warm:{value:new T.Color(0xffa34a)},shield:{value:new T.Color(0xffe5a5)}},
  vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv; uniform float progress; uniform vec3 warm; uniform vec3 shield;
    void main(){
      vec2 p=(vUv-.5)*2.; float d=length(p);float t=clamp(progress,0.,1.);
      float fade=(1.-t)*(1.-t);
      float ring=exp(-pow((d-t*.94)/.067,2.))*fade;
      float echo=exp(-pow((d-max(.012,t*.94-.17))/.044,2.))*fade*.43;
      float core=exp(-d*8.)*pow(1.-t,4.);
      float alpha=(ring+echo+core*.8)*(1.-smoothstep(.89,1.,d));
      gl_FragColor=vec4(mix(warm,shield,clamp(ring+.42,0.,1.)),clamp(alpha,0.,1.));
      #include <colorspace_fragment>
    }`,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending});
  const mesh=new T.Mesh(planeGeometry,mat);mesh.name='A’MAX · onda de impacto na parede';mesh.renderOrder=68;mesh.visible=false;group.add(mesh);return mesh;
 }
 function particle(group,type,color,order=64,blend=T.AdditiveBlending){
  const s=new T.Sprite(new T.SpriteMaterial({map:textures[type],color,transparent:true,depthWrite:false,toneMapped:false,opacity:0,blending:blend}));
  s.renderOrder=order;s.visible=false;group.add(s);return s;
 }
 // Original compact spell VFX, user-approved variant A. Source Unity CC0 flipbooks and
 // impact path stay unchanged. New body is an actual 3D shader mesh.
 function makeCompactOrb(group){
  const mat=new T.ShaderMaterial({uniforms:{uTime:{value:0},uFade:{value:1}},
   vertexShader:`
   uniform float uTime;varying vec3 vDir,vWorld,vNormal;
   void main(){vec3 d=normalize(position);float a=.012;
    float noise=sin(d.x*12.+uTime*10.)*sin(d.y*13.-uTime*8.)+sin(d.z*19.+uTime*11.)*.45;
    vec3 p=d*(1.+a*noise);vDir=d;vWorld=(modelMatrix*vec4(p,1.)).xyz;
    vNormal=normalize(mat3(modelMatrix)*d);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
   `,
   fragmentShader:`
   uniform float uTime,uFade;varying vec3 vDir,vWorld,vNormal;
   float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   float noise(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);}
   void main(){float facing=max(.0,dot(normalize(vNormal),normalize(cameraPosition-vWorld)));
    vec3 p=vDir*6.+vec3(0.,-uTime*2.,uTime*.35);float n=noise(p)*.65+noise(p*2.2)*.24+noise(p*4.7)*.11;
    vec3 color;
     float core=smoothstep(.16,.88,facing),hot=clamp(core*.74+n*.26,0.,1.);
     color=mix(vec3(.96,.09,.005),vec3(1.,.39,.025),smoothstep(.05,.55,hot));
     color=mix(color,vec3(1.,.91,.48),smoothstep(.45,.98,hot));color*=.86+.14*n;
    gl_FragColor=vec4(color,uFade);
    }
   `,transparent:true,depthWrite:true,toneMapped:false});
  const orb=new T.Mesh(orbGeometry,mat);orb.visible=false;orb.renderOrder=63;orb.name='A’MAX · corpo compacto';group.add(orb);return orb;
 }
 function compactBody(a,pos,radius,opacity,age){
  a.compactOrb.position.copy(pos);a.compactOrb.scale.setScalar(radius);
  const u=a.compactOrb.material.uniforms;u.uTime.value=age;u.uFade.value=opacity;a.compactOrb.visible=opacity>.012;
 }
 function make(key){
  lazy();const group=new T.Group();group.name='A’MAX · '+key;root.add(group);
  const a={key,group,compactOrb:makeCompactOrb(group),phase:'idle',age:0,zone:null,
    explosion:flipbook(group,'explosion',false),glow:particle(group,'glow',0xffb54c),fallback:particle(group,'flame',0xffa34a),
    ward:ripple(group),surfaceFire:flipbook(group,'explosion',true),tailFire:Array.from({length:touch?1:2},()=>flipbook(group,'flame',true)),normal:new T.Vector3(0,0,1),sparks:Array.from({length:touch?7:11},(_,i)=>particle(group,'spark',i%3===0?0xfff1c0:0xff9b24)),
    glyph:glyphTexture?new T.Sprite(new T.SpriteMaterial({map:glyphTexture,color:0xff3e25,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,opacity:0})):null,hitPoint:new T.Vector3()};
  if(a.glyph){a.glyph.renderOrder=67;group.add(a.glyph);a.glyph.visible=false;}
  a.motes=createOpenVfxSpellLayer({T,root:group,camera,id:'motes',tint:0xffa32d,loader});
  group.visible=false;records.set(key,a);return a;
 }
 function state(key){const owned=records.get(key);if(owned)return owned;const idle=records.get('__warm');if(idle){records.delete('__warm');idle.key=key;idle.group.name='A’MAX · '+key;records.set(key,idle);return idle;}return make(key);}
 function clear(a){a.group.visible=false;a.phase='idle';a.age=0;a.originFn=null;a.wardContact=null;a.start=a.end=null;}
 function allhide(a){for(const ch of a.group.children)ch.visible=false;}
 function show(s,pos,size,opacity,angle=0){
  s.position.copy(pos);s.scale.set(size*AMAX_VISUAL_SCALE,size*AMAX_VISUAL_SCALE,1);s.visible=opacity>.012;s.material.opacity=cap(opacity);s.material.rotation=angle;
 }
 function book(s,k,frame,pos,size,alpha,twist=0){
  const info=UNITY_AMAX_ATLASES[k];if(!ready[k]||alpha<.01)return;
  const c=unityAmaxCell(frame,info.grid,info.size);
  s.material.uniforms.cell.value.set(c.x,c.y,c.w,c.h);s.material.uniforms.strength.value=cap(alpha);
  s.position.copy(pos);s.scale.set(size*AMAX_VISUAL_SCALE,size*AMAX_VISUAL_SCALE,1);if(camera){s.quaternion.copy(camera.quaternion);s.rotateZ(twist);}s.visible=true;
 }
 function charge(key,originFn,zone,duration=.57){
  const a=state(key);allhide(a);Object.assign(a,{phase:'charge',age:0,zone,originFn,duration});a.group.visible=true;
 }
 function launch(key,origin,end,zone,duration,wardContact=null){
  if(!origin||!end)return;const a=state(key);allhide(a);Object.assign(a,{phase:'flight',age:0,zone,start:origin.clone(),end:end.clone(),wardContact,duration:Math.max(.10,duration??.5)});
  a.group.visible=true;
 }
 function resolve(key,outcome,point,zone,surfaceNormal=null){
  const a=state(key),kind=amaxImpactKind(outcome);
  const wasFlight=a.phase==='flight';a.hitPoint.copy(point??a.end??a.start??a.hitPoint);
  if(kind==='none'&&!wasFlight){clear(a);return;}
  if(kind==='ward'){if(surfaceNormal)a.normal.copy(surfaceNormal);else if(a.start)a.normal.copy(a.start).sub(a.hitPoint);a.normal.y=0;if(a.normal.lengthSq()<.001)a.normal.set(0,0,1);a.normal.normalize();}
  a.phase=kind==='none'?'miss':kind;a.age=0;a.zone=zone;a.group.visible=true;
 }
 function cancel(key,forget=false){
  const a=records.get(key);if(!a)return;clear(a);
  // Exhibition keys are unique per bout. Reclaim their own materials/groups,
  // but never dispose the shared plane geometry or atlas textures.
  if(forget){a.motes.dispose();for(const ch of a.group.children)ch.material?.dispose?.();a.group.removeFromParent();records.delete(key);}
 }
 function cancelCharges(){for(const a of records.values())if(a.phase==='charge')clear(a);}
 function update(dt,zone){
  dt=Math.max(0,Math.min(.15,dt));let brightest=0;light.intensity=0;let any=false;
  for(const a of records.values()){
   if(a.phase==='idle')continue;
   if(a.zone!==zone){clear(a);continue;}any=true;a.age+=dt;allhide(a);
   if(a.phase==='charge'){
    const origin=a.originFn?.();
    if(a.age>a.duration+.27){clear(a);continue;}if(!origin)continue;
    const u=cap(a.age/a.duration),g=u*u*(3-2*u);
    compactBody(a,origin,.045+.30*g,.98,a.age);
    a.motes.paint({point:origin,progress:u,size:2.15,opacity:.64,maxFrame:24});
    for(let i=0;i<a.sparks.length;i++){
     if(a.motes.ready()&&i>=3)continue;
     const phase=i*6.283/a.sparks.length+a.age*(7+hash(i)*4),
       r=(1.08-.96*g)*(.74+hash(i+12)*.35);
     p.copy(origin);p.x+=Math.cos(phase)*r;p.z+=Math.sin(phase)*r;p.y+=Math.sin(phase*1.4+i)*r*.54;
     show(a.sparks[i],p,.05+hash(i)*.055,(.57+.40*g)*Math.min(1,a.age*10));
    }
    const chargeLight=9.5*g*(.90+.10*Math.sin(a.age*37));
    if(chargeLight>brightest){brightest=chargeLight;light.position.copy(origin);}
   }else if(a.phase==='flight'||a.phase==='miss'){
    if(!a.start||!a.end){clear(a);continue;}
    const missed=a.phase==='miss',u=missed?1:cap(a.age/a.duration),fade=missed?1-cap(a.age/.22):a.age>a.duration?1-cap((a.age-a.duration)/.18):1;
    if(fade<=0){clear(a);continue;}
    dir.subVectors(a.end,a.start).normalize();
    p.copy(a.start).lerp(a.end,u);
    if(!missed){const ward=a.wardContact?.();if(ward){const along=q.copy(ward).sub(a.start).dot(dir)-.09;const distance=a.start.distanceTo(p);if(along>.06&&distance>along)p.copy(a.start).addScaledVector(dir,along);}}
    if(missed)p.addScaledVector(dir,a.age*3.4);
    const frame=(a.age*30)%64,radius=.36;
    compactBody(a,p,radius,fade,a.age);
    const traveled=a.start.distanceTo(p);side.set(dir.z,0,-dir.x);
    let tailAngle=0,screenProjection=0;if(camera){viewDirection.copy(dir).applyQuaternion(inverseCamera.copy(camera.quaternion).invert());screenProjection=Math.hypot(viewDirection.x,viewDirection.y);tailAngle=Math.atan2(viewDirection.y,viewDirection.x);}
    // Short detached authored CC0 flame lick behind the compact orb;
    // not the previous long diffuse string of glow sprites.
    for(let i=0;i<a.tailFire.length;i++){const lag=.39+.19*i;if(lag>traveled)continue;
     q.copy(p).addScaledVector(dir,-lag);const sizeTail=(radius*1.02-i*.055)/AMAX_VISUAL_SCALE;
     book(a.tailFire[i],'flame',(frame+17+i*13)%64,q,sizeTail,fade*.48*(1-i*.30),tailAngle);
     a.tailFire[i].scale.set(sizeTail*AMAX_VISUAL_SCALE*(1+.62*screenProjection),sizeTail*AMAX_VISUAL_SCALE*.78,1);}
    for(let i=0;i<Math.min(5,a.sparks.length);i++){const lag=.31+(i+1)*.105;if(lag>traveled)continue;
     q.copy(p).addScaledVector(dir,-lag).addScaledVector(side,Math.sin(i*1.7+a.age*10)*.13);q.y+=Math.cos(i+a.age*12)*.10;
     show(a.sparks[i],q,.027+hash(i)*.026,fade*(.81-.12*i));}
    const flightLight=11*fade*(.93+.07*Math.sin(a.age*53));if(flightLight>brightest){brightest=flightLight;light.position.copy(p);}
   }else if(a.phase==='explosion'){
    const u=cap(a.age/.83);
    if(u>=1){clear(a);continue;}
    const center=a.hitPoint,fl=1-cap(a.age/.26);
    book(a.explosion,'explosion',u*25,center,1.45+.70*Math.min(1,u*2),1-cap((u-.68)/.32),0);
    if(!ready.explosion)show(a.fallback,center,1.4+.60*u,1-u);
    show(a.glow,center,1.4+.65*u,fl*.86);
    if(a.glyph&&a.age<.24){p.copy(center);p.y+=.55;show(a.glyph,p,.37,.86*(1-cap(a.age/.24)));}
    for(let i=0;i<a.sparks.length;i++){
     const r=u*(1.20+hash(i)*1.15),angle=i*2.4;
     p.copy(center);p.x+=Math.cos(angle)*r;p.y+=Math.sin(angle+1)*r*.57+.32*u;p.z+=Math.sin(angle)*r;
     show(a.sparks[i],p,.085+hash(i)*.052,(1-u)*.98,angle);
    }
    const hitLight=24*fl+4*(1-u);if(hitLight>brightest){brightest=hitLight;light.position.copy(center);}
   }else if(a.phase==='ward'){
    const u=cap(a.age/.64);
    if(u>=1){clear(a);continue;}
    const contact=a.hitPoint,n=a.normal;
    surfaceTangent.crossVectors(up,n).normalize();surfaceUp.crossVectors(n,surfaceTangent).normalize();
    // Offset a few centimetres out of the shield so the fire never appears on its protected side.
    p.copy(contact).addScaledVector(n,.035);
    a.ward.position.copy(p);a.ward.scale.set(3.75,3.75,1);
    a.ward.quaternion.setFromUnitVectors(forward,n);a.ward.material.uniforms.progress.value=u;a.ward.visible=true;
    if(u<.74){
      book(a.surfaceFire,'explosion',u/.74*25,p,.78+1.16*u,1-cap((u-.36)/.38));
      a.surfaceFire.quaternion.setFromUnitVectors(forward,n);
      a.surfaceFire.scale.set((.86+1.56*u)*1.4,(.72+1.18*u)*1.4,1);
      a.surfaceFire.visible=ready.explosion===true;
      if(!ready.explosion)show(a.fallback,p,.84+u*.48,(1-u)*.7);
    }
    for(let i=0;i<a.sparks.length;i++){
      const angle=i*2.39996,rad=(.09+u*(1.28+.68*hash(i)));
      p.copy(contact).addScaledVector(surfaceTangent,Math.cos(angle)*rad).addScaledVector(surfaceUp,Math.sin(angle)*rad).addScaledVector(n,.04+.17*u);
      show(a.sparks[i],p,.06+hash(i)*.055,(1-u)*.85,angle);
    }
    const blockLight=18*(1-u)**2;if(blockLight>brightest){brightest=blockLight;light.position.copy(contact).addScaledVector(n,.12);}

   }
  }
  light.intensity=brightest*(touch ? .82 : 1);
  if(any){gpuIdle=0;reclaimed=false;}else if(loaded&&!reclaimed&&zone!=='training'){
   gpuIdle+=dt;if(gpuIdle>10){for(const t of Object.values(atlas))t.dispose();reclaimed=true;}
  }
 }
 return {prepare(){return (records.get('__warm')??make('__warm')).group;},charge,launch,resolve,cancel,cancelCharges,update,flightActive:()=>[...records.values()].some(a=>a.phase==='flight'),status:()=>({atlasReady:{...ready},light:{intensity:light.intensity,position:light.position.toArray()},active:[...records.values()].filter(a=>a.phase!=='idle').map(a=>({actor:a.key,phase:a.phase,age:a.age,visible:a.group.children.filter(n=>n.visible).length,body:a.compactOrb.visible?a.compactOrb.position.toArray():null,radius:a.compactOrb.visible?a.compactOrb.scale.x:0}))})};
}
