import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export function createHorusAvatarMesh({THREE,root,hero}){
 const loader=new GLTFLoader(), pivot=new THREE.Group(), clip={value:-1};
 pivot.name='Hórus · avatar monumental';pivot.visible=false;root.add(pivot);
 const poses=new Map(),pairs=[],q=new THREE.Quaternion(),z=new THREE.Vector3();
 let ready=false, height=0, width=0, error=null, loading=null;
 hero.traverse(n=>{if(n.isBone)poses.set(n.name,[n,n.quaternion.clone()]);});
 function gold(head){
  const m=new THREE.MeshStandardMaterial({color:0xaa6730,roughness:.75,metalness:0,transparent:true,depthWrite:false,side:THREE.FrontSide,toneMapped:false});
  m.customProgramCacheKey=()=>head?'horus-review-head':'horus-review-body';
  m.onBeforeCompile=s=>{
   s.uniforms.revealY=clip;
   s.vertexShader='varying float modelHeight; varying vec3 modelVertex;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmodelVertex=position;').replace('#include <project_vertex>','modelHeight=(modelMatrix*vec4(transformed,1.)).y;\n#include <project_vertex>');
   s.fragmentShader='varying float modelHeight; varying vec3 modelVertex; uniform float revealY;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float front=1.-smoothstep(revealY-.12,revealY+.15,modelHeight);
    if(front<.006) discard;
    float seam=${head?'smoothstep(.017,.12,modelVertex.y)':'1.-.81*smoothstep(1.665,1.794,modelVertex.y)'};
    float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.02)*seam;
    float eye=${head?'exp(-pow((modelVertex.y-.229)/.049,2.)-pow((abs(modelVertex.x)-.111)/.080,2.)-pow((modelVertex.z-.103)/.125,2.))':'0.'};
    float sweep=exp(-pow((modelHeight-revealY)/.16,2.));
    outgoingLight=outgoingLight*.48+vec3(.76,.28,.042)*.39*seam+vec3(1.,.52,.12)*(rim*1.47+eye*.30+sweep*.8);
    diffuseColor.a=(.28+rim*.48+eye*.20)*mix(.11,1.,seam)*front;
    #include <opaque_fragment>
   `);
  };return m;
 }
 const materials=[gold(false),gold(true)];
 function ensureReady(){
  if(ready)return Promise.resolve(true);
  if(loading)return loading;
  const request=new AbortController();
  const timer=setTimeout(()=>request.abort(),10000);
  error=null;
  const read=async name=>{
    const url=new URL('../assets/models/'+name,import.meta.url);
    const response=await fetch(url,{signal:request.signal});
    if(!response.ok)throw new Error(name+': '+response.status);
    return loader.parseAsync(await response.arrayBuffer(),new URL('./',url).href);
  };
  loading=Promise.all(['horus-ara-silhouette.glb','horus-mint-falcao-head.glb'].map(read)).then(([b,h])=>{
   const B=b.scene,H=h.scene;
   pivot.add(B,H);pivot.updateWorldMatrix(true,true);
   const head=B.getObjectByName('Head');
   if(!head)throw Error('Rig sem osso da cabeça.');
   const rest=pivot.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
   H.position.set(rest.x,1.674,rest.z-.007);H.rotation.x=-.23;H.updateWorldMatrix(true,true);head.attach(H);
   B.traverse(n=>{if(n.isBone&&poses.has(n.name))pairs.push([n,n.quaternion.clone(),...poses.get(n.name)]);
      if(n.isMesh){n.material=n.userData.horusHead?materials[1]:materials[0];n.frustumCulled=false;n.renderOrder=5;
      // Widen the silhouette without changing the source joints.
      if(n.isSkinnedMesh){
       n.geometry=n.geometry.clone();
       const a=n.geometry.attributes.position;
       for(let i=0;i<a.count;i++){
        const x=a.getX(i),y=a.getY(i);
        const deltoid=THREE.MathUtils.smoothstep(Math.abs(x),.13,.33);
        const upper=THREE.MathUtils.smoothstep(y,1.24,1.54)*(1-THREE.MathUtils.smoothstep(y,1.72,1.83));
        a.setX(i,x*(1+.254*deltoid*upper));
       }
       a.needsUpdate=true;n.geometry.computeVertexNormals();n.geometry.computeBoundingBox();
      }
    }});
   H.traverse(n=>{if(n.isMesh){n.material=materials[1];n.frustumCulled=false;n.renderOrder=6;}});
   if(pairs.length!==69)throw Error('Rig incompleto: '+pairs.length);
   ready=true;
   return true;
  }).catch(e=>{
   request.abort();pairs.length=0;pivot.clear();error=e.message;console.warn('Hórus:',error);
   return false;
  }).finally(()=>{clearTimeout(timer);loading=null;});
  return loading;
 }
 return {ensureReady,get ready(){return ready}, get diagnostic(){return {ready,error,height,width,matched:pairs.length}}, update({active,size,reveal}){
   if(!ready)return;
   pivot.visible=active;
   if(!active)return;
   height=size;width=size*.48;
   pivot.quaternion.copy(hero.quaternion);
   pivot.scale.setScalar(height/2.02);
   for(const [b,rest,s,srest] of pairs)b.quaternion.copy(rest).multiply(q.copy(srest).invert().multiply(s.quaternion));
   root.getWorldPosition(z);
   clip.value=z.y+height*reveal;
 }};
}
const hallLevels=[16.875,20.625,24.375];
export function horusCeiling(zone,x,y,z,platforms=[]){
 let solid=Infinity;
 if(zone!=='dock'){
  for(const p of platforms){
   const top=Number(p.height);
   if(top>y+1.12&&x>=p.minX-.60&&x<=p.maxX+.60&&z>=p.minZ-.60&&z<=p.maxZ+.60)
     solid=Math.min(solid,top-.57);
  }
 }
 const roof=roomCap(zone,x,y,z);
 return Math.min(roof,solid);
}
function roomCap(zone,x,y,z){
 if(zone==='bedroom')return 20.625+4.12;
 if(zone==='library')return -6.65;
 if(zone==='hall'){
   const alcove=Math.abs(x)>14.27&&Math.abs(x)<18.05&&[-7,0,7].some(row=>Math.abs(z-row)<2.34);
   if(!alcove)return 28.07;
   const floor=[...hallLevels].reverse().find(f=>f<=y+.45);
   return floor===undefined?16.305:Math.min(28.07,floor+3.39);
 }
 if(zone==='training'){
  if(x> -15.55)return 16.875+3.36;
  return 16.875+3.5+Math.sqrt(Math.max(0,9.70**2-(x+25.35)**2));
 }
 return Infinity;
}
// Parametric segment versus inflated solid; don’t cast recursive render rays per frame.
export function limitHorusCamera(focus,to,zone,zones,colliders,platforms=[],baseY=zones[zone]?.base??focus.y){
 const delta=[to.x-focus.x,to.y-focus.y,to.z-focus.z], a=[focus.x,focus.y,focus.z];
 let limit=1;
 const clamp=v=>Math.max(0,Math.min(1,v));
 const box=zones[zone]?.bounds;
 if(zone!=='dock'&&box){
  for(const [axis,min,max] of [[0,box[0]+.22,box[1]-.22],[2,box[2]+.22,box[3]-.22]]){
   if(delta[axis]>1e-6)limit=Math.min(limit,clamp((max-a[axis])/delta[axis]));
   if(delta[axis]<-1e-6)limit=Math.min(limit,clamp((min-a[axis])/delta[axis]));
  }
 }
 for(const c of colliders){
  const min=[c.minX-.14,c.minY-.13,c.minZ-.14],max=[c.maxX+.14,c.maxY+.13,c.maxZ+.14];
  if(a.every((x,i)=>x>min[i]&&x<max[i])) continue; // focus can fall in climbable/open actor volumes
  let enter=0,exit=limit;
  for(let i=0;i<3&&exit>=enter;i++){
   if(Math.abs(delta[i])<1e-7){if(a[i]<min[i]||a[i]>max[i])exit=-1;continue;}
   const l=(min[i]-a[i])/delta[i],r=(max[i]-a[i])/delta[i];
   enter=Math.max(enter,Math.min(l,r));exit=Math.min(exit,Math.max(l,r));
  }
  if(exit>=enter&&exit>=0)limit=Math.min(limit,Math.max(0,enter-.012));
 }
 for(let i=1;i<=14;i++){
  const t=i*limit/14, x=a[0]+t*delta[0], y=a[1]+t*delta[1], z=a[2]+t*delta[2];
  if(y>horusCeiling(zone,x,baseY,z,platforms)-.24){
    limit=t-limit/14;break;
  }
 }
 to.set(a[0]+delta[0]*limit,a[1]+delta[1]*limit,a[2]+delta[2]*limit);
 return limit;
}
