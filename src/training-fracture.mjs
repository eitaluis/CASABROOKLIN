// Original presentation-only shallow fractures for the training room.
// No colliders, walkable surfaces, gameplay health or architectural transforms change.
export const FRACTURE=Object.freeze({life:8,restore:1.25,opening:.40,mobileCap:3,desktopCap:6,mobileDebris:8,desktopDebris:12,debrisLife:2.5,floorAmax:1.45,floorHaDi:1.90,floorStorm:1.10,wallAmax:.91,edgeGuard:1.84});
const PI2=Math.PI*2;
const floorName='piso de madeira da sala de treinamento';
const westName='parede oeste da sala de treinamento';
const sideRegex=/^(?:paredes de fundo segmentadas|Calcário opaco) • (norte|sul)$/;
// Intentionally uneven quadrants and a few splintered notches; avoid the
// regular sin-wave 'flower crater'. Shader uses the same table and ellipse.
const EDGE=[.93,.80,.98,1.07,.88,.68,.84,.98,1.04,.85,.73,.94,1.09,.96,.72,.85];
export function radialBoundary(a){const u=((a/PI2)%1+1)%1*16;const i=Math.floor(u);return EDGE[i]+(EDGE[(i+1)%16]-EDGE[i])*(u-i);}
export function fractureScale(age){const r=Math.max(0,Math.min(1,(FRACTURE.life-age)/FRACTURE.restore));return r*r*(3-2*r);}
export function openingFractions(age){
 const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
 // Radius opens first. The substrate falls away just behind it, and outer
 // fissures propagate off the freshly torn rim rather than appearing as a print.
 return {radius:ease(age/.34),depth:ease((age-.026)/.34),cracks:ease((age-.075)/.325)};
}
export function eligibleTrainingSurface(name,normal,{isFloor=false}={}){
 if(!normal)return null;
 if(isFloor&&name===floorName&&normal.y>.90)return 'wood';
 if(name===westName&&normal.x>.90&&Math.abs(normal.y)<.15)return 'stone';
 const side=sideRegex.exec(name)?.[1];
 if(side&&Math.abs(normal.y)<.15&&(side==='norte'?normal.z>.90:normal.z<-.90))return 'stone';
 return null;
}
export function impactIntent({zone,spell,kind='hit',point,surface,groundContact=false}={}){
 if(zone!=='training'||!point)return null;
 if(spell==='amos-storm')return kind==='ground'&&groundContact?'floor':null;
 if(!['ha-di','a-max'].includes(spell)||!['hit','solid'].includes(kind))return null;
 if(kind==='solid')return spell==='a-max'&&surface?.mesh&&surface?.point&&surface?.normal?'solid':null;
 return spell==='ha-di'||groundContact?'floor':null;
}
const fractureDepth=(kind,r)=>kind==='wood'?Math.min(.27,.12+r*.085):Math.min(.235,.17+r*.072);
const random=(i)=>{const x=Math.sin(i*78.233+23.71)*43758.5453;return x-Math.floor(x);};

export function createTrainingFractures({T,scene,mobile=false,readFloorMesh,readRoomRoot}){
 const cap=mobile?FRACTURE.mobileCap:FRACTURE.desktopCap;
 const piecesPer=mobile?FRACTURE.mobileDebris:FRACTURE.desktopDebris;
 const root=new T.Group();root.name='Treino · fraturas temporárias';root.visible=false;scene.add(root);
 const slotCount=cap,slots=[],records=new Map(),ray=new T.Raycaster();
 const up=new T.Vector3(0,1,0),zUp=new T.Vector3(0,0,1),tmp=new T.Vector3(),down=new T.Vector3(0,-1,0),u=new T.Vector3(),v=new T.Vector3(),basis=new T.Matrix4();
 const dummy=new T.Object3D(),zero=new T.Matrix4().makeScale(0,0,0);
 let sequence=0,disposed=false,geometry=null,materials=null,debrisMeshes=null,fragmentGeo=null,detailTextures=null;
 function prepare(){
  if(geometry)return;
  geometry={wood:makeCavity(T,'wood'),stone:makeCavity(T,'stone')};
  detailTextures={wood:makeDetailTexture(T,'wood'),stone:makeDetailTexture(T,'stone')};
  materials={wood:new T.MeshStandardMaterial({vertexColors:true,map:detailTextures.wood,bumpMap:detailTextures.wood,bumpScale:.018,roughness:.94,metalness:0,side:T.DoubleSide}),
   stone:new T.MeshStandardMaterial({vertexColors:true,map:detailTextures.stone,bumpMap:detailTextures.stone,bumpScale:.026,roughness:.98,metalness:0,side:T.DoubleSide})};
  // One shared source per debris material, fixed slots (never allocate a new GPU buffer per blast).
  fragmentGeo={wood:makeSplinter(T),stone:new T.DodecahedronGeometry(1,0)};
  debrisMeshes={};
  for(const kind of ['wood','stone']){
   const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.96});
   const im=new T.InstancedMesh(fragmentGeo[kind],m,cap*piecesPer);im.name='Treino · lascas físicas '+kind;im.frustumCulled=false;im.castShadow=false;im.receiveShadow=true;
   im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.visible=false;
   for(let i=0;i<cap*piecesPer;i++){im.setMatrixAt(i,zero);im.setColorAt(i,new T.Color(kind==='wood'?0x9b6a43:0xc2b098));}
   im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;root.add(im);debrisMeshes[kind]=im;
  }
  for(let i=0;i<slotCount;i++){
   const mesh=new T.Mesh(geometry.wood,materials.wood);mesh.visible=false;mesh.name='Cavidade rasa de impacto '+i;mesh.receiveShadow=true;mesh.castShadow=false;root.add(mesh);
   slots.push({i,mesh,active:false,position:new T.Vector3(),normal:new T.Vector3(),U:new T.Vector3(),V:new T.Vector3(),angle:0,radius:0,depth:0,startRadius:0,startDepth:0,startCracks:0,age:0,order:0,layers:[],pieces:[]});
  }
 }
 function visible(o){for(let a=o;a;a=a.parent)if(!a.visible)return false;return true;}
 function insideRoot(o,room){for(let a=o;a;a=a.parent)if(a===room)return true;return false;}
 function boxFor(mesh){mesh.updateWorldMatrix(true,false);if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);}
 function extents(box,p,n){
  const axes=n.y>.8?['x','z']:Math.abs(n.x)>.8?['y','z']:['x','y'];
  return Math.min(...axes.flatMap(a=>[p[a]-box.min[a],box.max[a]-p[a]]));
 }
 function floorAt(point,expected,floorMesh,room){
  if(!floorMesh||!insideRoot(floorMesh,room)||!visible(floorMesh))return null;
  floorMesh.updateWorldMatrix(true,false);ray.set(tmp.copy(point).addScaledVector(up,.08),down);ray.near=0;ray.far=2.55;
  const h=ray.intersectObject(floorMesh,false)[0];if(!h||point.y-h.point.y>2.15||point.y<h.point.y-.11)return null;
  if(Number.isFinite(expected)&&Math.abs(expected-h.point.y)>.21)return null;
  return {mesh:floorMesh,point:h.point.clone(),normal:up.clone()};
 }
 function surfaceInfo(data){
  const intent=impactIntent(data),room=readRoomRoot?.(),floorMesh=readFloorMesh?.();
  if(!intent||!room||!visible(room)||!floorMesh)return null;
  const surface=intent==='solid'?data.surface:floorAt(data.point,data.floor,floorMesh,room);
  if(!surface?.mesh?.isMesh||!insideRoot(surface.mesh,room)||!visible(surface.mesh))return null;
  const {mesh}=surface,p=surface.point.clone(),normal=surface.normal.clone().normalize();
  const kind=eligibleTrainingSurface(mesh.name,normal,{isFloor:mesh===floorMesh});
  if(!kind||!Number.isFinite(p.x+p.y+p.z+normal.x+normal.y+normal.z))return null;
  const layers=[mesh],wall=sideRegex.exec(mesh.name)?.[1];
  // These end walls are constructed twice: true backing plus opaque inner face.
  // Remove the same small region from both; otherwise the backing still looks flat.
  if(wall){
   room.traverse(o=>{
    if(o===mesh||!o.isMesh||!visible(o)||sideRegex.exec(o.name)?.[1]!==wall)return;
    const b=boxFor(o),axis='z';const dist=Math.min(Math.abs(p[axis]-b.min[axis]),Math.abs(p[axis]-b.max[axis]));
    if(dist<.085&&extents(b,p,normal)>.08)layers.push(o);
   });
  }
  let margin=Infinity;
  for(const layer of layers)margin=Math.min(margin,extents(boxFor(layer),p,normal));
  // Never chew through an architectural edge or gate jamb. No tiny unreadable craters.
  const desired=kind==='wood'?(data.spell==='ha-di'?FRACTURE.floorHaDi:data.spell==='amos-storm'?FRACTURE.floorStorm:FRACTURE.floorAmax):FRACTURE.wallAmax;
  const radius=Math.min(desired,(margin-.12)/FRACTURE.edgeGuard);
  if(!Number.isFinite(radius)||radius<.32)return null;
  const floorY=boxFor(floorMesh).max.y;
  return {kind,p,normal,layers,radius,depth:fractureDepth(kind,radius),floorY};
 }
 function makeBinding(mesh){
  let r=records.get(mesh);if(r)return r;
  const original=mesh.material,base=Array.isArray(original)?original:[original];
  const centers=Array.from({length:cap},()=>new T.Vector4(0,0,0,0)),normals=Array.from({length:cap},()=>new T.Vector4(0,1,0,0));
  const originalShaders=base.map(m=>m?.onBeforeCompile);
  const clones=base.map((m,j)=>{
   if(!m?.clone)return m;
   const copy=m.clone(),key=m.customProgramCacheKey?.()??'';
   copy.onBeforeCompile=function(shader,renderer){
    originalShaders[j]?.call(this,shader,renderer);
    shader.uniforms.trainFractureCenters={value:centers};shader.uniforms.trainFractureNormals={value:normals};
    shader.vertexShader='varying vec3 trainFractureWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\ntrainFractureWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader=`
    varying vec3 trainFractureWorld;
    uniform vec4 trainFractureCenters[${cap}];
    uniform vec4 trainFractureNormals[${cap}];
    float trainEdge(float j){
      j=mod(j,16.);
      if(j<.5)return .93; if(j<1.5)return .80; if(j<2.5)return .98; if(j<3.5)return 1.07;
      if(j<4.5)return .88; if(j<5.5)return .68; if(j<6.5)return .84; if(j<7.5)return .98;
      if(j<8.5)return 1.04; if(j<9.5)return .85; if(j<10.5)return .73; if(j<11.5)return .94;
      if(j<12.5)return 1.09; if(j<13.5)return .96; if(j<14.5)return .72; return .85;
    }
    `+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    for (int i=0; i<${cap}; i++) {
      vec4 c=trainFractureCenters[i];
      if(c.w>0.0){
        vec3 n=trainFractureNormals[i].xyz;
        vec3 d=trainFractureWorld-c.xyz;
        if(abs(dot(d,n))<.087){
          vec3 U=abs(n.y)>.8?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),n));
          vec3 V=cross(n,U);
          vec2 q=vec2(dot(d,U),dot(d,V));
          float ca=cos(trainFractureNormals[i].w),sa=sin(trainFractureNormals[i].w);
          vec2 f=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y)/vec2(1.16,.90);
          float cell=mod(atan(f.y,f.x)/6.28318530718+2.,1.)*16.;
          float edge=mix(trainEdge(floor(cell)),trainEdge(floor(cell)+1.),fract(cell));
          if(length(f)<c.w*edge)discard;
        }
      }
    }`);
   };
   copy.customProgramCacheKey=()=>key+':training-fracture-'+cap;copy.needsUpdate=true;return copy;
  });
  mesh.material=Array.isArray(original)?clones:clones[0];
  r={mesh,original,clones,centers,normals,slots:new Set()};records.set(mesh,r);return r;
 }
 function restoreBinding(r){
  if(r.mesh.material===r.clones[0]||(Array.isArray(r.mesh.material)&&r.mesh.material===r.clones))r.mesh.material=r.original;
  for(const m of r.clones)if(m&&!(Array.isArray(r.original)?r.original:[r.original]).includes(m))m.dispose();
  records.delete(r.mesh);
 }
 function appearance(s){
  const f=fractureScale(s.age),g=openingFractions(s.age);
  return {radius:(s.startRadius+(s.radius-s.startRadius)*g.radius)*f,
   depth:(s.startDepth+(s.depth-s.startDepth)*g.depth)*f,
   cracks:s.startCracks+(1-s.startCracks)*g.cracks};
 }
 function presentCavity(s){
  const a=appearance(s);
  s.mesh.visible=a.radius>.001;
  s.mesh.scale.set(a.radius,a.radius,Math.max(.0001,a.depth));
  if(s.mesh.morphTargetInfluences)s.mesh.morphTargetInfluences[0]=1-a.cracks;
 }
 function presentBindings(){
  for(const r of records.values()){
   let k=0;
   for(const s of r.slots){if(!s.active)continue;const a=appearance(s);r.centers[k].set(s.position.x,s.position.y,s.position.z,a.radius);
    r.normals[k].set(s.normal.x,s.normal.y,s.normal.z,s.angle);k++;}
   for(;k<cap;k++)r.centers[k].set(0,0,0,0);
  }
 }
 function clear(s){
  if(!s.active)return;
  s.mesh.visible=false;s.active=false;
  for(const m of s.layers){const r=records.get(m);if(r){r.slots.delete(s);if(!r.slots.size)restoreBinding(r);}}
  s.layers=[];s.pieces=[];
  for(const kind of ['wood','stone']){const im=debrisMeshes[kind];for(let i=0;i<piecesPer;i++)im.setMatrixAt(s.i*piecesPer+i,zero);im.instanceMatrix.needsUpdate=true;}
 }
 function setBasis(s){
  const n=s.normal;
  u.copy(Math.abs(n.y)>.8?new T.Vector3(1,0,0):up.clone().cross(n).normalize());v.copy(n).cross(u).normalize();
  s.U.copy(u);s.V.copy(v);basis.makeBasis(u,v,n);
  s.mesh.quaternion.setFromRotationMatrix(basis).multiply(new T.Quaternion().setFromAxisAngle(zUp,s.angle));
 }
 function birthPieces(s){
  s.pieces=[];
  const hot=s.spell==='a-max',force=T.MathUtils.clamp(.92+s.radius*.24,1.05,1.42),pieceScale=T.MathUtils.clamp(Math.sqrt(s.radius/.70),.82,1.68);
  for(let i=0;i<piecesPer;i++){
   const seed=s.order*37+i*11+6,theta=random(seed)*PI2;
   const side=s.U.clone().multiplyScalar(Math.cos(theta)).addScaledVector(s.V,Math.sin(theta));
   const localRadius=.12+.46*random(seed+1);
   const p=s.position.clone().addScaledVector(side,s.radius*localRadius).addScaledVector(s.normal,.025);
   const velocity=side.multiplyScalar((.82+1.80*random(seed+2))*force).addScaledVector(s.normal,(1.55+1.60*random(seed+3))*force);velocity.y+=.72*random(seed+4);
   const r=new T.Vector3(random(seed+5)*PI2,random(seed+6)*PI2,random(seed+7)*PI2);
   const angular=new T.Vector3(3+random(seed+8)*7,-5+random(seed+9)*10,3+random(seed+10)*7);
   const size=s.kind==='wood'?.042+.066*random(seed+11):.042+.055*random(seed+11);
   const dims=(s.kind==='wood'?new T.Vector3(size*(1.65+.95*random(seed+12)),size*.42,size*.52):new T.Vector3(size,size*(.62+.38*random(seed+12)),size*.78)).multiplyScalar(pieceScale);
   const color=new T.Color(s.kind==='wood'?(hot?0x916340:0xbc8652):(hot?0xb4a081:0xd4c1a2)).multiplyScalar(.72+.30*random(seed+13));
   const k=s.i*piecesPer+i;debrisMeshes[s.kind].setColorAt(k,color);
   // Release only once the propagating cavity gets to this birth point.
   let lo=0,hi=.34;
   for(let k=0;k<10;k++){const mid=(lo+hi)*.5;if(openingFractions(mid).radius<localRadius/.64)lo=mid;else hi=mid;}
   const delay=hi+.008*random(seed+14);
   s.pieces.push({p,velocity,r,angular,dims,delay,rest:false});
  }
  debrisMeshes[s.kind].instanceColor.needsUpdate=true;
 }
 function animatePieces(s,dt){
  const im=debrisMeshes[s.kind],other=debrisMeshes[s.kind==='wood'?'stone':'wood'];
  for(let i=0;i<piecesPer;i++){
   const idx=s.i*piecesPer+i;if(s.age>=FRACTURE.debrisLife||!s.pieces[i]){im.setMatrixAt(idx,zero);other.setMatrixAt(idx,zero);continue;}
   const f=s.pieces[i];
   if(s.age<f.delay){im.setMatrixAt(idx,zero);other.setMatrixAt(idx,zero);continue;}
   const d=Math.min(Math.max(dt,0),s.age-f.delay);
   if(!f.rest){
    f.velocity.y-=9.81*d;f.p.addScaledVector(f.velocity,d);f.r.addScaledVector(f.angular,d);
    // Small debris can fall/bounce visually, never becomes a walkable or collision object.
    const below=s.kind==='stone'?s.normal.dot(tmp.copy(f.p).sub(s.position))<.025:false;
    if(below){const offset=s.normal.dot(tmp.copy(f.p).sub(s.position));f.p.addScaledVector(s.normal,.025-offset);const speed=f.velocity.dot(s.normal);if(speed<0)f.velocity.addScaledVector(s.normal,-1.30*speed);}
    if(f.p.y<s.floorY+.025){f.p.y=s.floorY+.025;if(f.velocity.y<-.6)f.velocity.y*=-.28;else{f.velocity.y=0;f.rest=true;}f.velocity.x*=.58;f.velocity.z*=.58;f.angular.multiplyScalar(.50);}
   }
   const fade=1-T.MathUtils.smoothstep(s.age,FRACTURE.debrisLife-.65,FRACTURE.debrisLife);
   dummy.position.copy(f.p);dummy.rotation.set(f.r.x,f.r.y,f.r.z);dummy.scale.copy(f.dims).multiplyScalar(fade);dummy.updateMatrix();im.setMatrixAt(idx,dummy.matrix);other.setMatrixAt(idx,zero);
  }
  im.instanceMatrix.needsUpdate=true;other.instanceMatrix.needsUpdate=true;
 }
 function hit(data){
  if(disposed)return false;
  const info=surfaceInfo(data);if(!info)return false;
  prepare();root.visible=true;
  // Refresh an overlapping crater instead of having two bowls and two masks intersect.
  let s=slots.find(x=>x.active&&x.kind===info.kind&&x.normal.dot(info.normal)>.99&&x.layers.some(m=>info.layers.includes(m))&&x.position.distanceTo(info.p)<(x.radius+info.radius)*1.04);
  if(s){
   const margin=Math.min(...s.layers.map(m=>extents(boxFor(m),s.position,s.normal)));
   const growth=Math.min(info.radius,(margin-.12)/FRACTURE.edgeGuard);
   const shown=appearance(s);
   s.radius=Math.max(s.radius,growth);s.depth=fractureDepth(s.kind,s.radius);
   s.startRadius=Math.min(shown.radius,s.radius);s.startDepth=Math.min(shown.depth,s.depth);s.startCracks=shown.cracks;
   s.age=0;s.order=++sequence;s.spell=data.spell;presentCavity(s);birthPieces(s);animatePieces(s,0);presentDebris();presentBindings();return true;
  }
  s=slots.find(x=>!x.active)??slots.reduce((a,b)=>a.order<b.order?a:b);
  if(s.active)clear(s);
  s.active=true;s.age=0;s.order=++sequence;s.kind=info.kind;s.spell=data.spell;s.position.copy(info.p);s.normal.copy(info.normal);s.radius=info.radius;s.depth=info.depth;s.startRadius=0;s.startDepth=0;s.startCracks=0;s.floorY=info.floorY;
  s.angle=random(s.order*51.7)*PI2;s.layers=info.layers;
  s.mesh.geometry=geometry[s.kind];s.mesh.material=materials[s.kind];s.mesh.position.copy(s.position);s.mesh.updateMorphTargets();setBasis(s);presentCavity(s);
  for(const m of s.layers)makeBinding(m).slots.add(s);
  birthPieces(s);animatePieces(s,0);presentDebris();presentBindings();return true;
 }
 function presentDebris(){
  if(!debrisMeshes)return;
  for(const kind of ['wood','stone']){
   let count=0;for(const s of slots)if(s.active&&s.kind===kind&&s.age<FRACTURE.debrisLife)count=Math.max(count,(s.i+1)*piecesPer);
   debrisMeshes[kind].count=count;debrisMeshes[kind].visible=count>0;
  }
 }
 function reset(){if(geometry){for(const s of slots)clear(s);for(const r of [...records.values()])restoreBinding(r);presentDebris();}root.visible=false;}
 function update(dt,zone){
  if(disposed||!geometry)return;
  if(zone!=='training'){reset();return;}
  const room=readRoomRoot?.();
  const d=Math.min(.12,Math.max(0,Number.isFinite(dt)?dt:0));
  for(const s of slots){
   if(!s.active)continue;
   if(!room||!s.layers.every(m=>insideRoot(m,room)&&visible(m))){clear(s);continue;}
   s.age+=d;
   if(s.age>=FRACTURE.life){clear(s);continue;}
   presentCavity(s);animatePieces(s,d);
  }
  presentDebris();presentBindings();root.visible=slots.some(s=>s.active);
 }
 function dispose(){
  if(disposed)return;reset();disposed=true;scene.remove(root);
  if(geometry){for(const g of Object.values(geometry))g.dispose();for(const m of Object.values(materials))m.dispose();for(const t of Object.values(detailTextures))t.dispose();
   for(const g of Object.values(fragmentGeo))g.dispose();for(const m of Object.values(debrisMeshes)){m.material.dispose();m.dispose?.();}}
 }
 return {hit,update,reset,dispose,status:()=>({cap,active:slots.filter(x=>x.active).map(s=>({kind:s.kind,point:s.position.toArray(),normal:s.normal.toArray(),...appearance(s),targetRadius:s.radius,targetDepth:s.depth,activePieces:s.age<FRACTURE.debrisLife?s.pieces.filter(p=>s.age>=p.delay).length:0,age:s.age,layers:s.layers.map(x=>x.name)})),bindings:records.size,pool:slots.length,pieces:slots.filter(s=>s.active&&s.age<FRACTURE.debrisLife).length*piecesPer})};
}
function makeCavity(T,kind){
 const positions=[],colors=[],uvs=[],closedCracks=[];const n=64,wood=kind==='wood';
 // The bottom is an uneven, broad layer of substrate, not a funnel fading
 // to black. The exposed cut side is narrow and freshly split at the lip.
 const colorHex=wood?[0x8f6a49,0xa67d56,0x755338,0x4d3c2d,0x574433]:[0xb49f82,0xc9b392,0x8f7b61,0x6e5d48,0x73614d];
 const color=(ring,i)=>new T.Color(colorHex[ring]).multiplyScalar(.83+.30*random(i*15.7+ring*11));
 const rings=[{r:1.013,z:.001},{r:.955,z:-.11},{r:.82,z:-.67},{r:.64,z:-.95},{r:.026,z:-1.0}];
 const pt=(j,i)=>{
  const a=i/n*PI2,ring=rings[j],r=radialBoundary(a)*ring.r;
  const z=ring.z+(j===0||j>=3?0:(random(i*8.3+j*2)-.5)*.11);
  return [r*Math.cos(a)*1.16,r*Math.sin(a)*.90,z];
 };
 function tri(a,b,c,ca,cb=ca,cc=ca,crack=false){
  positions.push(...a,...b,...c);
  for(const p of [a,b,c]){
   uvs.push(p[0]*.52+.5,p[1]*.52+.5);
   if(!crack){closedCracks.push(0,0,0);continue;}
   const x=p[0]/1.16,y=p[1]/.90,scale=Math.min(1,radialBoundary(Math.atan2(y,x))/Math.max(.001,Math.hypot(x,y)));
   closedCracks.push(p[0]*(scale-1),p[1]*(scale-1),0);
  }
  colors.push(ca.r,ca.g,ca.b,cb.r,cb.g,cb.b,cc.r,cc.g,cc.b);
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
  const a=pt(j,i),b=pt(j,i+1),c=pt(j+1,i+1),d=pt(j+1,i);
  if(j<2){const shade=color(j+1,i);tri(a,b,c,shade);tri(a,c,d,shade);}
  else{const shade=new T.Color(colorHex[3]).multiplyScalar(j===2?.99:1.02);tri(a,b,c,shade);tri(a,c,d,shade);}
 }
 for(let i=0;i<n;i++)tri(pt(4,i),pt(4,i+1),[0,0,-1.0],new T.Color(colorHex[3]).multiplyScalar(1.02));
 // A handful of torn ends on the rim, each a 3D irregular plank/chip, not
 // repeating petals. Long grain direction runs along local X for wood.
 for(const k of (wood?[2,13,28,43,56]:[5,21,32,49,61])){
  const a=pt(0,k),b=pt(0,k+2),ang=(k+1)/n*PI2,r=radialBoundary(ang)*(.79+.10*random(k+1));
  const inner=[r*Math.cos(ang)*1.16,r*Math.sin(ang)*.90,-.01],tip=[inner[0]+(wood?.055*Math.sign(Math.cos(ang)):0),inner[1],wood?.09:.055];
  const c=new T.Color(wood?0xb48b60:0xc4b39a).multiplyScalar(.83+.21*random(k));
  tri(a,b,tip,c);tri(a,tip,pt(1,k),c.clone().multiplyScalar(.85));tri(b,pt(1,k+2),tip,c.clone().multiplyScalar(.80));
 }
 // Thin, angular fissures continuing from several broken board/stone edges.
 // They sit on this same surface only, not arbitrary world decals.
 const crackColor=new T.Color(wood?0x735033:0x8d775b);
 for(const [j,k] of (wood?[2,13,24,37,49,57]:[5,18,31,44,57]).entries()){
  const a=pt(0,k),ang=k/n*PI2,rad=radialBoundary(ang);
  const C=(scale,delta)=>[Math.cos(ang+delta)*rad*1.16*scale,Math.sin(ang+delta)*rad*.90*scale,.009];
  const m=C(1.10,.015*(j%2?1:-1)),b=C(1.29,.060*(j%2?1:-1)),tip=C(1.42,.027*(j%2?1:-1));
  const edge=(p,w)=>[p[0]+w*Math.sin(ang),p[1]-w*Math.cos(ang),p[2]];
  const lw=wood?.013:.010;
  tri(a,edge(a,lw),m,crackColor,crackColor,crackColor,true);tri(edge(a,lw),edge(m,lw*.7),m,crackColor,crackColor,crackColor,true);
  tri(m,edge(m,lw*.7),b,crackColor,crackColor,crackColor,true);tri(edge(m,lw*.7),edge(b,lw*.35),b,crackColor,crackColor,crackColor,true);tri(b,edge(b,lw*.35),tip,crackColor,crackColor,crackColor,true);
 }
 // Real broken board ends and little detached pieces in the depression.
 for(let i=0;i<(wood?8:12);i++){
  const a=random(i*17+4)*PI2,rad=.12+.43*random(i*17+5),cx=Math.cos(a)*rad,cy=Math.sin(a)*rad;
  const theta=wood?(random(i*17+6)-.5)*1.6:random(i*17+6)*PI2;
  const l=.07+(wood?.13:.07)*random(i*17+7),w=.025+.055*random(i*17+8),z=-.91+.16*random(i*17+9);
  const P=(x,y,dz=0)=>[cx+x*Math.cos(theta)-y*Math.sin(theta),cy+x*Math.sin(theta)+y*Math.cos(theta),z+dz];
  const c=new T.Color(wood?0x785639:0x8f7a5e).multiplyScalar(.85+.22*random(i*17+10));
  const p=P(-l,-w),q=P(l,-w*.6),r=P(l*.67,w),s=P(-l*.7,w*.85);
  const upper=P(l*.15,0,.13+.09*random(i*17+11));
  tri(p,q,upper,c);tri(q,r,upper,c.clone().multiplyScalar(.79));tri(r,s,upper,c);tri(s,p,upper,c.clone().multiplyScalar(.86));
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.morphAttributes.position=[new T.Float32BufferAttribute(closedCracks,3)];g.morphTargetsRelative=true;g.computeVertexNormals();return g;
}
function makeDetailTexture(T,kind){
 const N=128,data=new Uint8Array(N*N*4),wood=kind==='wood';
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const grain=wood?(Math.sin(y*.85+.40*Math.sin(x*.053))*.07+Math.sin(y*2.7+.30*Math.cos(x*.10))*.055):
    (.065*Math.sin(x*.22+y*.17)+.045*Math.sin(y*.37-x*.24));
  const speck=(random(x*73.1+y*213.9)-.5)*(wood?.12:.20);
  const c=Math.round(255*Math.max(.59,Math.min(1,.90+grain+speck))),i=(y*N+x)*4;data[i]=data[i+1]=data[i+2]=c;data[i+3]=255;
 }
 const t=new T.DataTexture(data,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
function makeSplinter(T){
 const vs=[-1,-.32,-.22, .78,-.36,-.28, 1,.15,-.10, .37,.40,.30, -1,.27,.22, -.65,-.20,.32];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex([0,1,2,0,2,4,1,3,2,2,3,4,0,4,5,0,5,1,1,5,3,3,5,4]);g.computeVertexNormals();return g;
}
