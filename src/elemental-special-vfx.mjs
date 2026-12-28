// Private prototype: original 3D visual interpretation of earth.spikes/fissure
// and electric arc/storm field concepts. Uses existing CC0 Kenney smoke
// texture, approved Vinish storm cloud/sky strike (CC BY 4.0). Rendering
// follows elemental-specials events; never decides a collision.
export const ELEMENTAL_TINTS=Object.freeze({blue:{core:0xf2fbff,glow:0x72bfff,cloud:0x657c91},set:{core:0xffdc9b,glow:0xff5340,cloud:0x78656a}});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u);};
const rand=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
export function createElementalSpecialVfx({T,scene,mobile=false,loader=new T.TextureLoader(),readCeiling=()=>Infinity,readRoomBounds=()=>null,readFloorMesh=()=>null,stormCloudAtlas=new URL('../assets/vfx/elementals/storm-cloud.png',import.meta.url).href,stormBoltAtlas=new URL('../assets/vfx/elementals/sky-strike.png',import.meta.url).href,reducedMotion=()=>false,tint='blue'}){
 const pool=[],live=new Map(),max=mobile?2:4,spikes=mobile?8:12,earthSpikes=mobile?19:28,bolts=mobile?16:28;
 let theme=ELEMENTAL_TINTS[tint]??ELEMENTAL_TINTS.blue,smoke=null,bankMap=null,boltMap=null;
 function atlasMap(url){const tx=loader.load(url);tx.colorSpace=T.SRGBColorSpace;tx.repeat.set(.125,.125);tx.offset.set(0,.875);tx.minFilter=T.LinearFilter;tx.generateMipmaps=false;return tx;}
 const atlasFrame=(map,frame)=>map.offset.set((frame%8)/8,1-(Math.floor(frame/8)+1)/8);
 function cloudMap(){if(bankMap)return bankMap;if(stormCloudAtlas){bankMap=loader.load(stormCloudAtlas);bankMap.colorSpace=T.SRGBColorSpace;bankMap.repeat.set(.125,.125);bankMap.offset.set(.125, .875);bankMap.minFilter=T.LinearFilter;bankMap.generateMipmaps=false;return bankMap;}const n=128,data=new Uint8Array(n*n*4),blobs=Array.from({length:12},(_,i)=>({x:.14+.72*rand(i+120),y:.19+.62*rand(i+217),r:.12+.17*rand(i+31)}));for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5)/n,y=(j+.5)/n;let d=0;for(const b of blobs){const q=((x-b.x)**2+(y-b.y)**2)/(b.r*b.r);d+=Math.exp(-q*3.7);}const edge=smooth(Math.min(x,1-x,y,1-y)*7.5);const noise=.82+.07*Math.sin(x*27+y*18)*Math.cos(y*31-x*11)+.11*Math.sin(x*17-y*23)*Math.sin(x*15+y*13);const alpha=smooth((d*noise-.09)*2.6)*edge,light=.51+.37*smooth(y)+.09*Math.sin(x*21+y*17)*Math.cos(y*16-x*7);const k=(j*n+i)*4;data[k]=255*light;data[k+1]=255*light;data[k+2]=255*light;data[k+3]=255*alpha;}bankMap=new T.DataTexture(data,n,n,T.RGBAFormat);bankMap.needsUpdate=true;bankMap.minFilter=T.LinearFilter;bankMap.magFilter=T.LinearFilter;bankMap.generateMipmaps=false;bankMap.colorSpace=T.SRGBColorSpace;return bankMap;}
 const group=new T.Group();group.name='Especialidades · terra e tempestade';scene.add(group);
 const upright=new T.Vector3(0,1,0),x=new T.Vector3(),d=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),q=new T.Quaternion(),dummy=new T.Object3D();
 const spiral=Array.from({length:57},(_,i)=>{const t=i/56,rad=.13+Math.pow(t,.72)*.88,angle=t*Math.PI*3.8;return new T.Vector3(Math.cos(angle)*rad,t,Math.sin(angle)*rad);});
 const windGeo=new T.TubeGeometry(new T.CatmullRomCurve3(spiral),mobile?42:64,.012,4,false);
 const quakeCells=mobile?64:148, tileGeo=new T.BoxGeometry(1,1,1), stormWindGeo=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:28},(_,i)=>{const t=i/27,th=t*Math.PI*.83;return new T.Vector3(Math.cos(th),t*.20,Math.sin(th));})),mobile?20:30,.017,4,false);
 const slabGeo=new T.DodecahedronGeometry(1,0),debrisGeo=new T.IcosahedronGeometry(1,0),beamGeo=new T.CylinderGeometry(1,1,1,5),ringGeo=new T.RingGeometry(.90,1,48);
 function smokeMap(){
  if(!smoke){smoke=loader.load(new URL('../assets/vfx/divine/smoke.webp',import.meta.url).href);smoke.colorSpace=T.SRGBColorSpace;smoke.generateMipmaps=false;smoke.minFilter=T.LinearFilter;}
  return smoke;
 }
 function prepareStorm(r){if(r.stormReady)return;r.stormReady=true;const clouds=cloudMap();for(const m of r.cloud){m.material.map=clouds;m.material.needsUpdate=true;}
  if(stormBoltAtlas){if(!boltMap)boltMap=atlasMap(stormBoltAtlas);r.authoredBolt=new T.Sprite(new T.SpriteMaterial({map:boltMap,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));r.group.add(r.authoredBolt);r.authoredBolt.visible=false;for(let i=0;i<(mobile?2:3);i++){const tx=boltMap.clone();tx.needsUpdate=true;const m=new T.Sprite(new T.SpriteMaterial({map:tx,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));m.visible=false;r.group.add(m);r.groundBolts.push(m);}}
 }
 function inst(geo,mat,n,parent){const m=new T.InstancedMesh(geo,mat,n);m.count=0;m.frustumCulled=false;m.visible=false;parent.add(m);m.instanceMatrix.setUsage(T.DynamicDrawUsage);return m;}
 function make(){
  const r={group:new T.Group(),owner:null,age:0,marks:new Map(),strike:null,path:[],origin:new T.Vector3(),point:new T.Vector3(),forward:new T.Vector3(),ground:new T.Vector3()};
  group.add(r.group);r.group.visible=false;
  r.stones=inst(slabGeo,new T.MeshStandardMaterial({color:0x927154,roughness:.88,flatShading:true}),earthSpikes,r.group);
  r.chips=inst(debrisGeo,new T.MeshStandardMaterial({color:0xb99a74,roughness:.97,flatShading:true}),earthSpikes*2,r.group);
  r.cracks=inst(beamGeo,new T.MeshBasicMaterial({color:0x4a3021,transparent:true,opacity:.87,depthWrite:false}),earthSpikes*2,r.group);
  r.core=inst(beamGeo,new T.MeshBasicMaterial({color:theme.core,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),bolts,r.group);
  r.glow=inst(beamGeo,new T.MeshBasicMaterial({color:theme.glow,transparent:true,opacity:.50,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),bolts,r.group);
  r.ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:theme.glow,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));r.ring.rotation.x=-Math.PI/2;r.ring.visible=false;r.group.add(r.ring);
  r.dust=Array.from({length:mobile?6:12},()=>{const m=new T.Sprite(new T.SpriteMaterial({map:smokeMap(),color:0x9d7953,transparent:true,opacity:0,depthWrite:false}));m.visible=false;r.group.add(m);return m;});
  r.cloud=Array.from({length:mobile?11:22},(_,i)=>{const m=new T.Sprite(new T.SpriteMaterial({map:smokeMap(),color:theme.cloud,transparent:true,opacity:0,depthWrite:false}));m.renderOrder=32+i;m.visible=false;r.group.add(m);return m;});
  r.wind=new T.Group();r.wind.visible=false;r.group.add(r.wind);
  for(let i=0;i<3;i++){const m=new T.Mesh(windGeo,new T.MeshBasicMaterial({color:theme.glow,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));m.rotation.y=i*Math.PI*2/3;r.wind.add(m);}
  r.authoredBolt=null;r.groundStrikes=new Map();r.groundBolts=[];r.groundMarks=[];
  for(let i=0;i<3;i++){const m=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xdbe5ed,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));m.rotation.x=-Math.PI/2;m.visible=false;r.group.add(m);r.groundMarks.push(m);}
  r.roomWind=new T.Group();r.group.add(r.roomWind);r.roomWind.visible=false;
  for(let i=0;i<(mobile?6:11);i++){let m=new T.Mesh(stormWindGeo,new T.MeshBasicMaterial({color:0xc3d6dc,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));r.roomWind.add(m);}
  r.quakeTiles=null;r.quakeSurface=new Float32Array(quakeCells*10);r.quakeSurfaceCount=0;r.balancePoints=[];
  r.light=new T.PointLight(theme.glow,0,7,2);r.light.castShadow=false;r.group.add(r.light);
  pool.push(r);return r;
 }
 const beam=(mesh,index,p1,p2,radius)=>{
  d.subVectors(p2,p1);const length=d.length();dummy.position.copy(p1).add(p2).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(upright,d.normalize());dummy.scale.set(radius,length,radius);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
 };
 const flush=(m,n)=>{m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;};
 function hide(r){for(const m of [r.stones,r.chips,r.cracks,r.core,r.glow])flush(m,0);for(const m of [...r.dust,...r.cloud,r.ring])m.visible=false;r.light.intensity=0;r.wind.visible=false;r.roomWind.visible=false;for(const m of [...r.groundBolts,...r.groundMarks])m.visible=false;if(r.authoredBolt)r.authoredBolt.visible=false;if(r.quakeTiles)flush(r.quakeTiles,0);}
 function free(r){if(r.owner!=null)live.delete(r.owner);hide(r);r.owner=null;r.group.visible=false;r.marks.clear();r.groundStrikes.clear();r.strike=null;r.balancePoints=[];}
 function borrow(id){let r=live.get(id);if(r)return r;r=pool.find(p=>p.owner==null);if(!r&&pool.length<max)r=make();if(!r){r=[...live.values()][0];free(r);}r.owner=id;r.group.visible=true;r.age=0;r.formAge=0;live.set(id,r);return r;}
 function setColor(r){r.core.material.color.setHex(theme.core);r.glow.material.color.setHex(theme.glow);r.ring.material.color.setHex(theme.glow);r.light.color.setHex(theme.glow);for(const m of r.cloud)m.material.color.setHex(theme.cloud);for(const m of r.wind.children)m.material.color.setHex(theme.glow);}
 function setTheme(id){theme=ELEMENTAL_TINTS[id]??ELEMENTAL_TINTS.blue;for(const r of pool)setColor(r);}
 function event(phase,e){
  if(e?.id==null)return;
  if(phase==='charge'){const r=borrow(e.id);r.spell=e.spell;r.zone=e.zone;r.phase='charge';r.point.copy(e.point);r.origin.copy(e.origin??e.point);r.forward.copy(e.forward??new T.Vector3(0,0,1));r.radius=e.radius??2.65;if(r.spell==='amos-storm')prepareStorm(r);setColor(r);return;}
  if(phase==='cancel'||phase==='end'){const r=live.get(e.id);if(r){if(phase==='end'){r.phase='ending';r.endAge=0;}else free(r);}return;}
  const r=live.get(e.id)??borrow(e.id);r.spell=e.spell;r.zone=e.zone;setColor(r);
  if(phase==='release'){
   if(r.spell==='amos-storm')prepareStorm(r);r.phase='release';r.age=0;r.origin.copy(e.origin);r.point.copy(e.point);r.forward.copy(e.forward);r.path=e.path??[];r.length=e.length??0;r.earthStep=Math.max(.47,r.length/earthSpikes);r.progress=0;r.travel=e.travel??.13;r.radius=e.radius??2.65;r.duration=e.duration??2.95;
  }else if(phase==='quake-travel'){r.quakeTravelPoint=e.point?.clone();}else if(phase==='quake-arrive'){r.quakeTravelPoint=null;}else if(phase==='balance-points'){r.balancePoints=e.points??[];}else if(phase==='progress'){r.progress=e.distance??r.progress;r.length=e.length??r.length;}
  else if(phase==='warning'){r.marks.set(e.strike,{point:e.point.clone(),age:0,duration:e.duration??.36,radius:e.radius??.8,environment:Boolean(e.environment)});}
  else if(phase==='strike'){r.marks.delete(e.strike);if(e.kind!=='miss')r.strike={point:e.point.clone(),impact:e.impact?.clone()??e.point.clone(),kind:e.kind,age:0,vertical:true};}
  else if(phase==='ground-strike'){r.marks.delete(e.strike);r.groundStrikes.set(e.strike,{point:e.point.clone(),age:0});}
  else if(phase==='ground-skip'){r.marks.delete(e.strike);}
  else if(['impact','blocked','miss'].includes(phase)){r.strike={point:e.point.clone(),impact:e.point.clone(),kind:phase,age:0,vertical:false};if(r.spell==='amos-lightning')r.point.copy(e.point);}
 }
 function surfaceAt(r,along){
  if(r.path.length<2)return r.origin;
  const j=Math.min(r.path.length-2,Math.floor(along/.20)),p=r.path[j],next=r.path[j+1];return x.copy(p).lerp(next,clamp((along-j*.20)/.20));
 }
 function earth(r){
  let n=0,ch=0,cr=0;
  right.copy(r.forward).cross(upright).normalize();
  const step=r.earthStep??Math.max(.47,r.length/earthSpikes),bound=Math.min(r.progress,r.length);
  for(let i=0;i<earthSpikes;i++){
   const along=.32+i*step;if(along>bound+.005)break;
   const point=surfaceAt(r,along).clone(),seed=r.owner*19+i*37,age=r.age-along/8.4;
   const rise=smooth(age/.15),fall=1-smooth((age-.95)/.60),amount=rise*fall;if(amount<.005)continue;
   const h=(.40+1.15*clamp(along/Math.max(.1,r.length)))*(.78+.4*rand(seed+1))*amount,w=.22+.16*rand(seed+2),offset=(rand(seed+3)-.5)*.46;
   dummy.position.copy(point).addScaledVector(right,offset);dummy.position.y+=h*.49-.10;
   dummy.rotation.set(.12*(rand(seed+4)-.5),rand(seed+5)*Math.PI, (rand(seed+6)-.5)*.28);
   dummy.scale.set(w,h*.68,w*.80);dummy.updateMatrix();r.stones.setMatrixAt(n++,dummy.matrix);
   const start=a.copy(surfaceAt(r,Math.max(0,along-step*.34))).addScaledVector(right,offset*.8);start.y+=.025;
   const end=b.copy(surfaceAt(r,Math.min(bound,along+step*.44))).addScaledVector(right,-offset*.8);end.y+=.025;
   beam(r.cracks,cr++,start,end,.016+.014*amount);
   if(age<.55)for(let j=0;j<2;j++){
    const t=clamp(age/.55),side=j?1:-1;
    dummy.position.copy(point).addScaledVector(right,offset+side*t*.54).addScaledVector(r.forward,(rand(seed+j+7)-.5)*t*.44);
    dummy.position.y+=.10+Math.max(0,1.85*age-3.8*age*age);dummy.rotation.set(age*6+j,age*4,age*3);
    dummy.scale.setScalar((.055+.075*rand(seed+j+8))*(1-t*.4));dummy.updateMatrix();r.chips.setMatrixAt(ch++,dummy.matrix);
   }
  }
  flush(r.stones,n);flush(r.chips,ch);flush(r.cracks,cr);
  for(let i=0;i<r.dust.length;i++){
   const sprite=r.dust[i],along=bound-i*.42,age=r.age-along/8.4;
   if(along<.15||age<0||age>.65){sprite.visible=false;continue;}
   sprite.material.color.setHex(0x9d7953);sprite.visible=true;sprite.position.copy(surfaceAt(r,along)).addScaledVector(right,Math.sin(i*2.2)*.30);sprite.position.y+=.15+age*.30;
   sprite.scale.setScalar(.48+age*.80);sprite.material.opacity=.25*(1-age/.65);
  }
 }
 function quake(r){
  const f=readFloorMesh(r.zone),age=r.age,duration=r.duration??4.8,decay=1-smooth((age-(duration-1.0))/1.0);
  const bounds=f?new T.Box3().setFromObject(f):null;
  if(!r.quakeTiles){const mat=new T.MeshStandardMaterial({color:f?.material?.color??0x98775b,map:f?.material?.map??null,roughness:.78,flatShading:true});r.quakeTiles=inst(tileGeo,mat,quakeCells,r.group);}
  const tmat=r.quakeTiles.material;if(f?.material?.map&&tmat.map!==f.material.map){tmat.map=f.material.map;tmat.needsUpdate=true;}
  const grid=mobile?10:14,side=2*r.radius/grid,seed=r.owner*13,nudge=.06;
  let n=0,ch=0;r.quakeSurfaceCount=0;const tileUp=new T.Vector3(),tileTop=new T.Vector3();
  for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
   const ix=(i+.5-grid*.5)*side,iz=(j+.5-grid*.5)*side,dist=Math.hypot(ix,iz),k=j*grid+i;
   if(dist>r.radius*(.88+.18*rand(k+seed))||n>=quakeCells)continue;
   const px=r.point.x+ix,pz=r.point.z+iz;
   if(bounds&&(px-side*.57<bounds.min.x||px+side*.57>bounds.max.x||pz-side*.57<bounds.min.z||pz+side*.57>bounds.max.z))continue;
   // Actual tile patches rise at different times rather than a circular mark.
   // Their bottom never changes the collision floor; troughs are the original floor.
   const t=age-dist*.12-.05*rand(k+seed);
   if(t<0)continue;
   const activation=smooth(t/.10)*decay;
   const wave=Math.max(0,.50+.50*Math.sin(t*9.5-dist*.38+rand(k+seed+5)*1.6));
   // Keep the visible body/feet clear of presentation-only raised boards
   // under the real caster and hit victim; the rest of the wave stays intense.
   const casterGap=Math.hypot(px-r.point.x,pz-r.point.z);const victim=r.strike?.kind==='impact'?r.strike.point:null;const victimGap=victim?Math.hypot(px-victim.x,pz-victim.z):Infinity;
   let balanceGap=Infinity;
   for(const p of r.balancePoints??[])balanceGap=Math.min(balanceGap,Math.hypot(px-p.x,pz-p.z));
   const clearance=Math.min(.12+.88*smooth((casterGap-.35)/.85),.08+.92*smooth((victimGap-.50)/1.0),.28+.72*smooth((balanceGap-.28)/.63));
   const h=activation*wave*(.22+.42*rand(k+seed+9))*clearance;
   if(h<.025)continue;
   dummy.position.set(px,r.point.y+h*.49,pz);
   dummy.rotation.set(.27*activation*wave*clearance*Math.sin(k*3.1+t*10),0,.24*activation*wave*clearance*Math.cos(k*2.9+t*11));dummy.scale.set(side*.98,Math.max(.08,h),side*.98);dummy.updateMatrix();r.quakeTiles.setMatrixAt(n++,dummy.matrix);
   // Real geometric top plane for visual foot contact, sampled by the host
   // after update. It is never a collision/route edit.
   const up=tileUp.set(0,1,0).applyQuaternion(dummy.quaternion);
   const top=tileTop.copy(dummy.position).addScaledVector(up,dummy.scale.y*.5);
   const base=(r.quakeSurfaceCount++)*10,buf=r.quakeSurface;
   buf[base]=px;buf[base+1]=pz;buf[base+2]=side*.49;buf[base+3]=top.x;buf[base+4]=top.y;buf[base+5]=top.z;buf[base+6]=up.x;buf[base+7]=up.y;buf[base+8]=up.z;buf[base+9]=r.point.y;
   if(ch<spikes*2&&k%7===0&&((t%1.12)<.55)){
    const hop=t%1.12;dummy.position.set(px+(rand(k+4)-.5)*side,r.point.y+h+.06+Math.max(0,hop*1.7-hop*hop*3.2),pz+(rand(k+6)-.5)*side);dummy.rotation.set(t*5,k,t*4);dummy.scale.setScalar(.055+rand(k)*.08);dummy.updateMatrix();r.chips.setMatrixAt(ch++,dummy.matrix);
   }
  }
  flush(r.quakeTiles,n);flush(r.chips,ch);
  for(let i=0;i<r.dust.length;i++){
   const th=i*2.399,distance=r.radius*(.2+.65*rand(i+seed)),s=r.dust[i],t=age-distance*.12;s.visible=t>0&&t<duration;
   if(!s.visible)continue;s.material.color.setHex(0xa58a69);s.position.copy(r.point).add(new T.Vector3(Math.cos(th)*distance,.15+t*.3,Math.sin(th)*distance));s.scale.setScalar(.55+Math.min(1.3,t*.75));s.material.opacity=decay*.20*smooth(t/.16)*(.44+.56*Math.sin(t*2.8+i)**2);
  }
 }
 function bolt(r,start,end,age,total=.30){
  if(age<0||age>total){flush(r.core,0);flush(r.glow,0);return;}
  const len=start.distanceTo(end);if(len<.02)return;
  d.subVectors(end,start).normalize();right.crossVectors(d,upright);if(right.lengthSq()<.01)right.set(1,0,0);else right.normalize();up.crossVectors(right,d).normalize();
  const main=mobile?9:13,reduced=reducedMotion(),wide=Boolean(r.strike?.vertical),seed=r.owner*91+(r.strike?.vertical?17:0);
  const pts=[];for(let i=0;i<=main;i++){
   const t=i/main,amp=Math.min(wide?.46:.29,len*.13)*Math.sin(t*Math.PI);
   const p=start.clone().lerp(end,t);if(i>0&&i<main)p.addScaledVector(right,(rand(seed+i*3)-.5)*amp*2).addScaledVector(up,(rand(seed+i*3+1)-.5)*amp*1.5);
   pts.push(p);
  }
  // Branches terminate off the main channel, but never fly independently.
  let n=0;for(let i=1;i<pts.length;i++){beam(r.core,n,pts[i-1],pts[i],wide?.078:.028);beam(r.glow,n,pts[i-1],pts[i],wide?.23:.078);n++;}
  for(let i=3;i<main-1&&n+2<bolts;i+=3){
   const p=pts[i],q=p.clone().lerp(pts[i+1],.9).addScaledVector(right,(i%2?1:-1)*Math.min(wide?.76:.38,len*.18)),
    e=q.clone().lerp(pts[i+2],.46).addScaledVector(up,(rand(seed+i)-.5)*.32);
   beam(r.core,n,p,q,.012);beam(r.glow,n,p,q,.035);n++;beam(r.core,n,q,e,.008);beam(r.glow,n,q,e,.025);n++;
  }
  const fade=(1-smooth((age-.07)/Math.max(.08,total-.07)))*(reduced?.68:1);
  r.core.material.opacity=.97*fade;r.glow.material.opacity=.43*fade;flush(r.core,n);flush(r.glow,n);
  r.light.position.copy(end);r.light.intensity=(reduced?0:6)*fade;
 }
 function storm(r){
  const bounds=readRoomBounds(r.zone),room=!!bounds;
  const minX=bounds?.min?.x??r.point.x-6,maxX=bounds?.max?.x??r.point.x+6,minZ=bounds?.min?.z??r.point.z-5,maxZ=bounds?.max?.z??r.point.z+5;
  const centerX=(minX+maxX)*.5,centerZ=(minZ+maxZ)*.5,halfX=Math.min(12,(maxX-minX)*.5-.55),halfZ=Math.min(7.8,(maxZ-minZ)*.5-.55);
  const ceiling=Math.min(r.point.y+5.4,(readCeiling(r.point,r.zone)??Infinity)-.30);
  const h=ceiling-r.point.y,fade=r.phase==='ending'?1-smooth(r.endAge/.42):1,opening=smooth(r.formAge/3.1)*fade,activeStrike=Boolean(r.strike&&r.strike.age<.33)||[...r.groundStrikes.values()].some(s=>s.age<.25);
  if(h>1.25)for(let i=0;i<r.cloud.length;i++){
   const s=r.cloud[i],theta=i*2.39996,rad=i===0?0:Math.sqrt(i/(r.cloud.length-1))*.72;
   const px=centerX+Math.cos(theta)*halfX*rad*opening,pz=centerZ+Math.sin(theta)*halfZ*rad*opening;
   const top=Math.min(ceiling,(readCeiling(new T.Vector3(px,r.point.y,pz),r.zone)??Infinity)-.26);
   const cloudH=Math.min(2.05,Math.max(.65,h*.39));
   s.visible=top-r.point.y>1.4;
   s.position.set(px,top-cloudH*.52-(i%3)*.15,pz);
   const width=Math.min(Math.max(3.7,halfX*.72),Math.max(.4,2*Math.min(px-minX,maxX-px,pz-minZ,maxZ-pz)));
   s.scale.set(width*opening,cloudH*opening,1);
   s.material.color.setHex(stormCloudAtlas?(activeStrike?0xddd6d0:0xb5c1c8):(activeStrike?(i%3?0x8d8c91:theme.cloud):(i%4?0x424b54:0x69727b)));s.material.opacity=(i%3?.93:.98)*opening;
  }
  if(stormCloudAtlas&&bankMap){const frame=activeStrike?Math.min(10,6+Math.floor((r.strike?.age??0)*18)):(Math.floor(r.formAge*4)%5);bankMap.offset.set((frame%8)/8,1-(Math.floor(frame/8)+1)/8);}
  const open=smooth((r.formAge-.10)/2.85)*fade;
  if(h>1.25&&open>.01){
   r.roomWind.visible=true;
   const cx=centerX*.45+r.point.x*.55,cz=centerZ*.45+r.point.z*.55;
   r.roomWind.position.set(cx,r.point.y+.07,cz);
   const speed=reducedMotion()?.7:2.7; r.roomWind.rotation.y=r.formAge*speed;

   const rx=Math.max(1.5,Math.min(halfX*.84,cx-minX,maxX-cx,cz-minZ,maxZ-cz)-.28);
   for(let i=0;i<r.roomWind.children.length;i++){const m=r.roomWind.children[i],t=i/(r.roomWind.children.length-1);
    const rad=rx*(.42+.58*Math.sin(t*Math.PI*.8))*open;
    m.position.set(0,(.22+t*(h-1.1))*open,0);m.rotation.y=i*2.399+Math.sin(t*5+r.formAge)*.18;m.scale.set(rad,Math.min(.8,h*.14),rad);m.material.opacity=open*(activeStrike?.08:.05);m.material.color.setHex(0xb7c8cd);
   }
   for(let i=0;i<r.dust.length;i++){
    const t=(r.formAge*.40+i/r.dust.length)%1,angle=r.formAge*2.2+i*2.399,rad=rx*(.36+.64*t);
    const w=r.dust[i];w.visible=true;w.material.color.setHex(0xa5aeb2);w.material.opacity=open*(.17+.26*Math.sin(t*Math.PI));
    w.position.set(cx+Math.cos(angle)*rad,r.point.y+.18+(h-.76)*t,cz+Math.sin(angle)*rad);
    w.scale.set(2.4+3.0*t,.46+.75*t,1);
   }
  }
  let markIndex=0;
  for(const mark of r.marks.values()){
   if(markIndex>=1+r.groundMarks.length)break;const m=markIndex++===0?r.ring:r.groundMarks[markIndex-2];
   m.position.copy(mark.point).add(new T.Vector3(0,.035,0));m.scale.setScalar(mark.radius*(1.28-.28*smooth(mark.age/mark.duration)));m.material.color.setHex(mark.environment?0xc9e9f7:theme.glow);
   m.material.opacity=.63*smooth(mark.age/.07)*fade;m.visible=true;
  }
  let k=0;
  for(const strike of r.groundStrikes.values()){
   if(strike.age>.62)continue;
   const m=r.groundBolts[k++];if(!m)break;const top=Math.min(ceiling,(readCeiling(strike.point,r.zone)??Infinity)-.28)-.80,base=strike.point.y;
   const span=Math.max(.8,top-base);m.position.copy(strike.point);m.position.y=base+span*.50; m.scale.set(Math.min(3.0,span*.8),span*1.22,1);
   const frame=Math.min(16,Math.floor(strike.age*30));atlasFrame(m.material.map,frame);m.material.opacity=(1-smooth((strike.age-.22)/.40))*fade;m.visible=true;
  }
  if(r.strike&&r.strike.age<.33){
   const from=r.strike.point.clone().setY(ceiling-.86),end=r.strike.impact;
   // Barrier projection returns the real blocked contact rather than the body.
   if(r.authoredBolt){const m=r.authoredBolt;atlasFrame(boltMap,Math.min(8,Math.floor(r.strike.age*30)));m.position.copy(end).lerp(from,.50);m.scale.set(2.6,Math.max(1.15,from.y-end.y+.75),1);m.material.opacity=1-smooth((r.strike.age-.13)/.19);m.visible=true;r.light.position.copy(end);r.light.intensity=reducedMotion()?0:5*m.material.opacity;}else bolt(r,from,end,r.strike.age,.30);
  }
 }
 function update(dt,zone){
  const delta=Math.min(.12,Math.max(0,Number.isFinite(dt)?dt:0));
  for(const r of live.values()){
   if(r.zone!==zone){free(r);continue;}
   r.age+=delta;r.formAge+=delta;if(r.strike)r.strike.age+=delta;for(const m of r.marks.values())m.age+=delta;for(const [key,s] of r.groundStrikes){s.age+=delta;if(s.age>.65)r.groundStrikes.delete(key);}
   hide(r);
   if(r.phase==='ending'){r.endAge+=delta;if(r.spell==='amos-storm'&&r.endAge<.42){storm(r);continue;}if(r.endAge>.42||r.spell!=='amos-storm'&&r.endAge>.14)free(r);continue;}
   if(r.phase==='charge'){if(r.spell==='amos-storm'){storm(r);continue;}r.light.position.copy(r.origin).add(new T.Vector3(0,.85,0));r.light.intensity=reducedMotion()?0:2*smooth(r.age/.40);continue;}
   if(r.spell==='alyssa-earth')earth(r);
   else if(r.spell==='alyssa-quake'){
    const age=r.age,rad=r.radius,center=r.point.clone();
    if(age<(r.travel??0)){
      const p=r.quakeTravelPoint??r.origin.clone().lerp(center,age/Math.max(.01,r.travel));r.point.copy(p);
      r.radius=1.65+smooth(age/Math.max(.01,r.travel))*.48;r.age=Math.max(.20,age+.17);quake(r);
    }else{r.age=age-(r.travel??0);quake(r);}
    r.point.copy(center);r.radius=rad;r.age=age;
   }
   else if(r.spell==='amos-lightning')bolt(r,r.origin,r.origin.clone().lerp(r.point,smooth(r.age/r.travel)),r.age,.32);
   else if(r.spell==='amos-storm')storm(r);
  }
 }
 function quakeSurfaceOffset(point,zone){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return 0;
  let lift=0;
  for(const r of live.values()){
   if(r.zone!==zone||r.spell!=='alyssa-quake'||r.phase==='charge'||r.phase==='ending')continue;
   const buf=r.quakeSurface;
   for(let i=0;i<(r.quakeSurfaceCount??0)*10;i+=10){
    const dx=point.x-buf[i],dz=point.z-buf[i+1];if(Math.abs(dx)>buf[i+2]||Math.abs(dz)>buf[i+2])continue;
    const nx=buf[i+6],ny=buf[i+7],nz=buf[i+8];if(ny<.6)continue;
    const y=buf[i+4]-(nx*(point.x-buf[i+3])+nz*(point.z-buf[i+5]))/ny;
    lift=Math.max(lift,Math.min(.78,y-buf[i+9]));
   }
  }
  return lift;
 }
 return {prepare(id){const r=pool.find(p=>p.owner==null)??(pool.length<max?make():null);if(!r)return null;if(id==='amos-storm')prepareStorm(r);return r.group;},event,update,setTheme,quakeSurfaceOffset,clear(){for(const r of [...live.values()])free(r);},status:()=>({pool:pool.length,tint:theme===ELEMENTAL_TINTS.set?'set':'blue',active:[...live.values()].map(r=>({spell:r.spell,phase:r.phase,stones:r.stones.count,tiles:r.quakeTiles?.count??0,bolts:r.core.count,warning:r.ring.visible,cloud:r.cloud.filter(m=>m.visible).length,wind:r.roomWind.visible,groundBolts:r.groundBolts.filter(m=>m.visible).length}))})};
}
