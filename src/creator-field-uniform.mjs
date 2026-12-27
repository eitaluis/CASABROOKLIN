// Tailored field uniform fitted to the selected native Ara body, not a static
// character model. Overlay panels derive their interpolation and skin weights
// from the garment they sit on. No new avatar GLBs or per-frame mesh rebuilds.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const textureURL=n=>new URL('../assets/textures/creator-uniform/'+n,import.meta.url).href;
const pouchURL=new URL('../assets/models/carter/innerscene-crossbody-bag-mobile.glb',import.meta.url).href;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function clip(poly,values){
 const val=b=>b[0]*values[0]+b[1]*values[1]+b[2]*values[2],out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],av=val(a),bv=val(b),inside=av>=0;
  if(inside)out.push(a);if(inside!==(bv>=0)){const t=av/(av-bv);out.push(a.map((v,j)=>v+(b[j]-v)*t));}
 }return out;
}
function faceWeight(g,ids,bc){
 const j=g.attributes.skinIndex,w=g.attributes.skinWeight,combined=new Map();
 for(let k=0;k<3;k++)for(let n=0;n<4;n++){
  const id=j.getComponent(ids[k],n),v=bc[k]*w.getComponent(ids[k],n);combined.set(id,(combined.get(id)||0)+v);
 }
 const sorted=[...combined].sort((a,b)=>b[1]-a[1]).slice(0,4);while(sorted.length<4)sorted.push([0,0]);
 const sum=sorted.reduce((a,b)=>a+b[1],0)||1;return [sorted.map(x=>x[0]),sorted.map(x=>x[1]/sum)];
}
function attr3(T,a,i){return new T.Vector3(a.getX(i),a.getY(i),a.getZ(i));}
function buildPanels(T,mesh,k,bones,h,materials,resources){
 const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,index=g.index;
 if(!p||!n||!index||!g.attributes.skinIndex||!g.attributes.skinWeight)return {};
 const s=h/1.65,coords=[],normals=[],uv=[],joints=[],weights=[],indices=[],panels={};
 const active=Array.from(new Set(index.array));let lo=Infinity,hi=-Infinity;
 for(const i of active){lo=Math.min(lo,p.getY(i));hi=Math.max(hi,p.getY(i));}
 const shoulder=(Math.abs(bones.LeftArm.x)+Math.abs(bones.RightArm.x))/2;
 const width=clamp(shoulder*.79,.10*s,.155*s),zfront=.035*s;
 const legCenter=(bones.LeftLeg.y+bones.RightLeg.y)/2;
 // Only modify the native fitted shell geometry, keeping skin indices, weights,
 // UVs and facial morphs untouched. Indexed compaction must have run first.
 const newpos=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=clamp((y-lo)/Math.max(.01,hi-lo)),torso=clamp((.28*s-Math.abs(x))/(.09*s));let offset=0,yy=y;
  if(k==='shirt'){
   offset=(.002+.0025*Math.sin(Math.PI*f)**2*torso+.002*clamp((Math.abs(x)-.17*s)/(.15*s)))*s;
   for(const side of ['Left','Right']){const e=bones[side+'ForeArm'],d=Math.hypot(x-e.x,y-e.y,z-e.z);if(Math.sign(x)===Math.sign(e.x))offset+=.0014*s*clamp(1-d/(.14*s))*Math.sin((y-e.y)/(.012*s)+z*23/s);}
   offset+=.0013*s*Math.exp(-(((f-.17)/.22)**2))*torso*Math.sin((y-lo)/(.017*s)+x*17/s);yy-=.005*s*(1-f)**5*torso;
  }else if(k==='pants'){
   offset=(.002+.0025*Math.sin(Math.PI*f)**2)*s;
   for(const side of ['Left','Right']){const e=bones[side+'Leg'];if(Math.sign(x)===Math.sign(e.x))offset+=.0018*s*clamp(1-Math.abs(y-e.y)/(.10*s))*Math.sin((y-e.y)/(.021*s)*Math.PI+x*8/s);}
  }
  newpos[i*3]=x+n.getX(i)*offset;newpos[i*3+1]=yy+n.getY(i)*offset;newpos[i*3+2]=z+n.getZ(i)*offset;
 }
 g.setAttribute('position',new T.BufferAttribute(newpos,3));g.computeBoundingBox();g.computeBoundingSphere();
 const pp=g.attributes.position;
 function addRegion(ids,v,nn,conditions,uvmap,tag,offset=.0016*s){
  let poly=[[1,0,0],[0,1,0],[0,0,1]];for(const values of conditions){poly=clip(poly,values);if(poly.length<3)return;}
  const from=coords.length/3,begin=indices.length;
  for(const bc of poly){
   let pos=new T.Vector3(),normal=new T.Vector3();for(let q=0;q<3;q++){pos.addScaledVector(v[q],bc[q]);normal.addScaledVector(nn[q],bc[q]);}
   normal.normalize();uv.push(...uvmap(pos));pos.addScaledVector(normal,offset);coords.push(...pos.toArray());normals.push(...normal.toArray());
   const [j,w]=faceWeight(g,ids,bc);joints.push(...j);weights.push(...w);
  }
  for(let i=1;i<poly.length-1;i++)indices.push(from,from+i,from+i+1);
  let prior=panels[tag];if(!prior)panels[tag]=prior=[];prior.push([begin,indices.length-begin]);
 }
 function circleUV(v,center,axis,mid,bw){
  let ref=new T.Vector3(0,0,1);ref.addScaledVector(axis,-ref.dot(axis)).normalize();const right=new T.Vector3().crossVectors(axis,ref),d=v.clone().sub(center);
  return [(Math.atan2(d.dot(right),d.dot(ref))+Math.PI)/(2*Math.PI)*3.2,(d.dot(axis)-mid+bw)/(2*bw)];
 }
 for(let i=0;i<index.count;i+=3){
  let ids=[index.getX(i),index.getX(i+1),index.getX(i+2)],v=ids.map(id=>attr3(T,pp,id)),nn=ids.map(id=>attr3(T,n,id));
  let xs=v.map(a=>a.x),ys=v.map(a=>a.y),zs=v.map(a=>a.z);
  if(k==='shirt'){
   if(Math.max(...zs)>zfront&&Math.max(...ys)>hi-.22*s&&Math.min(...xs.map(Math.abs))<width+.04*s){
    for(const level of [.10,.129,.158]){
     const mid=hi-level*s,bw=.008*s,d=v.map(a=>a.y-mid-.021*s*(a.x/width)**2);
     addRegion(ids,v,nn,[xs.map(x=>x+width),xs.map(x=>width-x),zs.map(z=>z-zfront),d.map(a=>a+bw),d.map(a=>bw-a)],a=>[a.x/(.082*s),(a.y-mid-.021*s*(a.x/width)**2+bw)/(2*bw)],'gold');
    }
   }
   // Both front and back X harnesses follow the same shirt skinning as the
   // linen underneath. The original freestanding straps lift off the back
   // when the arm reaches forward. These narrow leather bands stay fitted.
   if(Math.min(...ys)<hi-.025*s&&Math.max(...ys)>lo+.009*s&&Math.min(...xs.map(Math.abs))<width+.02*s){
    const top=hi-.026*s,bottom=lo+.012*s,extent=width*.95,bw=.014*s,center=y=>extent*(2*clamp((y-bottom)/(top-bottom))-1);
    for(const side of [-1,1])for(const face of [-1,1]){
     const dist=v.map(a=>a.x-side*center(a.y)),f=face>0?zs.map(z=>z-.021*s):zs.map(z=>.015*s-z);
     addRegion(ids,v,nn,[ys.map(y=>y-bottom),ys.map(y=>top-y),dist.map(a=>a+bw),dist.map(a=>bw-a),f],a=>[(a.x-side*center(a.y)+bw)/(2*bw),a.y/(.08*s)],'strap',(.0038+(side>0?.0009:0))*s);
    }
   }
   if(Math.max(...ys)>hi-.035*s&&Math.min(...xs.map(Math.abs))<.09*s){
    const mid=hi-.009*s,bw=.0032*s,d=ys.map(y=>y-mid);
    addRegion(ids,v,nn,[xs.map(x=>x+.08*s),xs.map(x=>.08*s-x),d.map(a=>a+bw),d.map(a=>bw-a)],a=>[(Math.atan2(a.x,a.z-.025*s)+Math.PI)/(2*Math.PI)*3.8,(a.y-mid+bw)/(2*bw)],'gold');
   }
   for(const side of ['Left','Right'])for(const [a,b,f,r] of [['Arm','ForeArm',.58,.13],['ForeArm','Hand',.87,.11]]){
    const start=bones[side+a],dir=bones[side+b].clone().sub(start),length=dir.length(),axis=dir.normalize(),mid=length*f,bw=.010*s,dp=v.map(x=>x.clone().sub(start)),t=dp.map(x=>x.dot(axis)),dist=dp.map((x,i)=>x.addScaledVector(axis,-t[i]).length());
    if(Math.max(...t)<mid-bw||Math.min(...t)>mid+bw)continue;
    addRegion(ids,v,nn,[t.map(x=>x-mid+bw),t.map(x=>mid+bw-x),dist.map(x=>r*s-x)],x=>circleUV(x,start,axis,mid,bw),'gold');
   }
  }else if(k==='pants'){
   for(const side of ['Left','Right']){
    const knee=bones[side+'Leg'],sgn=Math.sign(knee.x),mid=knee.y+.035*s,bw=.0012*s,d=ys.map(x=>x-mid);
    if(Math.min(...d)<=bw&&Math.max(...d)>=-bw)addRegion(ids,v,nn,[d.map(x=>x+bw),d.map(x=>bw-x),xs.map(x=>sgn*x-.018*s)],x=>[x.x*10/s,.5],'seam');
    // Fitted calf-high leather shell from native trouser skin. Stop below knee
    // and overlap the existing low combat boot shaft, leaving all ankle joints.
    const cuff=knee.y-.065*s,base=bones[side+'Foot'].y+.075*s,dist=ys.map(x=>x-cuff);
    if(Math.min(...ys)<cuff&&Math.max(...ys)>base){
     addRegion(ids,v,nn,[ys.map(y=>y-base),ys.map(y=>cuff-y),xs.map(x=>sgn*x-.012*s)],x=>[x.x*8/s,x.y*8/s],'leather',.004*s);
     const band=cuff-.013*s,w=.011*s,t=ys.map(y=>y-band);
     addRegion(ids,v,nn,[t.map(x=>x+w),t.map(x=>w-x),xs.map(x=>sgn*x-.012*s)],x=>[(Math.atan2(x.x-knee.x,x.z-knee.z)+Math.PI)/(2*Math.PI)*3.8,(x.y-band+w)/(2*w)],'bootGold',.006*s);
    }
   }
  }
 }
 let stats={};
 // Each panel has its own small indexed geometry and shares skeleton/bind matrix.
 for(const [tag,groups] of Object.entries(panels)){
  const ids=groups.flatMap(([start,count])=>indices.slice(start,start+count));const geo=new T.BufferGeometry(),map=new Map(),verts=[],ns=[],uvs=[],js=[],ws=[],ix=[];
  for(const i of ids){if(!map.has(i)){map.set(i,map.size);verts.push(...coords.slice(i*3,i*3+3));ns.push(...normals.slice(i*3,i*3+3));uvs.push(...uv.slice(i*2,i*2+2));js.push(...joints.slice(i*4,i*4+4));ws.push(...weights.slice(i*4,i*4+4));}ix.push(map.get(i));}
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(js,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(ws,4));geo.setIndex(ix);geo.computeBoundingSphere();
  const panel=new T.SkinnedMesh(geo,materials[tag]||materials.gold);panel.name='Creator field uniform '+tag;panel.position.copy(mesh.position);panel.rotation.copy(mesh.rotation);panel.scale.copy(mesh.scale);panel.bindMode=mesh.bindMode;panel.bind(mesh.skeleton,mesh.bindMatrix);panel.frustumCulled=false;mesh.parent.add(panel);resources.nodes.push(panel);resources.geometries.add(geo);stats[tag]=ix.length/3;
 }
 return stats;
}
async function loadTextures(T,resources){
 const loader=new T.TextureLoader();const names=['linen-dark.jpg','linen-normal.jpg','gold-stitch.png'];
 // allSettled means even a partial failed texture download has finished;
 // release successful siblings instead of retaining orphan GPU textures.
 const loaded=await Promise.allSettled(names.map((name,i)=>loader.loadAsync(textureURL(name)).then(tex=>{
  tex.colorSpace=i===1?T.NoColorSpace:T.SRGBColorSpace;tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;resources.textures.add(tex);return tex;
 })));
 const failure=loaded.find(x=>x.status==='rejected');if(failure)throw failure.reason;
 return loaded.map(x=>x.value);
}
function material(T,resources,props){const m=new T.MeshStandardMaterial(props);resources.materials.add(m);return m;}
function attachProp(T,root,holder,bone,position){root.add(holder);holder.position.copy(root.worldToLocal(position.clone()));holder.updateMatrixWorld(true);bone.attach(holder);}
async function accessories(T,root,mesh,h,res){
 const hip=root.getObjectByName('Hips'),thigh=root.getObjectByName('RightUpLeg'),knee=root.getObjectByName('RightLeg');if(!hip||!thigh||!knee)return;
 const scale=h/1.65,wp=o=>o.getWorldPosition(new T.Vector3()),ref=root.getWorldPosition(new T.Vector3());
 const leather=material(T,res,{color:'#654b37',roughness:.82,metalness:0,side:T.DoubleSide}),gold=material(T,res,{color:'#b99556',roughness:.52,metalness:.42}),ivory=material(T,res,{color:'#e5d3a6',roughness:.6});
 const holder=new T.Group();holder.name='Creator field belt pouch';res.nodes.push(holder);
 try{
  const g=await new GLTFLoader().loadAsync(pouchURL),bag=g.scene,straps=[];bag.traverse(n=>{if(/shoulder strap/i.test(n.name))straps.push(n);if(n.isMesh){res.geometries.add(n.geometry);res.materials.add(n.material);for(const v of Object.values(n.material))if(v?.isTexture)res.textures.add(v);if(/leather/i.test(n.material.name))n.material.color.set('#715747');}});
  for(const z of straps)z.removeFromParent();bag.updateMatrixWorld(true);const b=new T.Box3().setFromObject(bag,true);bag.position.sub(b.getCenter(new T.Vector3()));holder.add(bag);holder.scale.setScalar(.57*scale);holder.rotation.y=Math.PI-.08;
  let belt=null;root.traverse(n=>{if(n.isSkinnedMesh&&/^Belt$/i.test(n.material.name))belt=n;});let y=belt?new T.Box3().setFromObject(belt,true).getCenter(new T.Vector3()).y:wp(hip).y+.1*scale;
  const by=wp(hip);by.x+=.105*scale;by.y=y-.035*scale;by.z-=.09*scale;
  attachProp(T,root,holder,hip,by);
 }catch{holder.removeFromParent();}
 // Skin-sampled thigh strap + sheath keep native limb axis. No shared carry
 // collider: these are decorative only and don't change combat/inventory.
 const start=wp(thigh),end=wp(knee),axis=end.clone().sub(start).normalize(),mid=start.clone().lerp(end,.4);
 let side=new T.Vector3(Math.sign(start.x-ref.x)||-1,0,0).normalize();side.addScaledVector(axis,-side.dot(axis)).normalize();const front=new T.Vector3().crossVectors(axis,side).normalize();
 const station=new T.Group();station.name='Creator field wand sheath';res.nodes.push(station);root.add(station);station.updateMatrixWorld(true);
 const ray=new T.Raycaster();mesh.skeleton.update();function sample(c,d){ray.set(c.clone().addScaledVector(d,.25*scale),d.clone().negate());ray.far=.32*scale;const hit=ray.intersectObject(mesh,false)[0];return hit?hit.point.clone().addScaledVector(d,.004*scale):c.clone().addScaledVector(d,.086*scale);}
 const ps=[],ix=[];for(let i=0;i<32;i++){const a=2*Math.PI*i/32,d=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(front,Math.sin(a));for(const v of [-.012,.012])ps.push(...station.worldToLocal(sample(mid.clone().addScaledVector(axis,v*scale),d)).toArray());const j=(i+1)%32;ix.push(i*2,j*2,i*2+1,i*2+1,j*2,j*2+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setIndex(ix);geo.computeVertexNormals();res.geometries.add(geo);station.add(new T.Mesh(geo,leather));
 const anchor=sample(mid,side).addScaledVector(side,.016*scale);
 for(const [r1,r2,hh,mat,shift] of [[.015,.012,.18,leather,.045],[.016,.016,.013,gold,-.043],[.009,.007,.09,ivory,-.09],[.010,.010,.012,gold,-.132]]){
  const g=new T.CylinderGeometry(r1*scale,r2*scale,hh*scale,10);res.geometries.add(g);const o=new T.Mesh(g,mat);o.position.copy(station.worldToLocal(anchor.clone().addScaledVector(axis,shift*scale)));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);station.add(o);
 }
 station.updateMatrixWorld(true);thigh.attach(station);
}
export async function applyCreatorFieldUniform(T,root){
 if(root.userData.creatorFieldUniform)return root.userData.creatorFieldUniform;
 const resources={nodes:[],geometries:new Set(),materials:new Set(),textures:new Set()};const metrics={panels:{},accessories:0};
 let disposed=false;const result={metrics,dispose(){if(disposed)return;disposed=true;for(const n of resources.nodes)n.removeFromParent();for(const g of resources.geometries)g.dispose();for(const m of resources.materials)m.dispose();for(const t of resources.textures)t.dispose();delete root.userData.creatorFieldUniform;}};
 root.updateMatrixWorld(true);
 const targets=[];let pants=null;root.traverse(n=>{if(n.isSkinnedMesh){const k=n.material?.name?.toLowerCase();if(k==='uniform shirt'||k==='uniform trousers')targets.push(n);if(k==='uniform trousers')pants=n;}});
 if(targets.length!==2)return result;
 // Load all three tiny textures before touching native garments; clean fallback
 // if offline. Each selected character owns its resources for serial disposal.
 let tex;try{tex=await loadTextures(T,resources);}catch{result.dispose();return {metrics:{fallback:true},dispose(){}};}
 const height=new T.Box3().setFromObject(root,true).getSize(new T.Vector3()).y;
 const [linen,normal,goldMap]=tex;
 const gold=material(T,resources,{name:'Field uniform woven embroidery',map:goldMap,metalness:.18,roughness:.72,side:T.DoubleSide});
 const seam=material(T,resources,{name:'Field uniform tailoring',color:'#38383b',roughness:.96,side:T.DoubleSide});
 const boot=material(T,resources,{name:'Field calf boot leather',color:'#202125',roughness:.72,metalness:.02,side:T.DoubleSide});
 const strap=material(T,resources,{name:'Field uniform fitted leather harness',color:'#6b4c35',roughness:.82,metalness:0,side:T.DoubleSide});
 const materials={gold,bootGold:gold,seam,leather:boot,strap};
 for(const mesh of targets){
  const p=mesh.geometry.attributes.position;const k=/shirt/i.test(mesh.material.name)?'shirt':'pants';const inv=mesh.matrixWorld.clone().invert(),bones={};
  for(const side of ['Left','Right'])for(const name of ['Arm','ForeArm','Hand','Leg','Foot']){const bone=root.getObjectByName(side+name);if(!bone){result.dispose();return {metrics:{fallback:true},dispose(){}};}bones[side+name]=bone.getWorldPosition(new T.Vector3()).applyMatrix4(inv);}
  const m=mesh.material.clone();m.color.set('#ffffff');m.map=linen;m.normalMap=normal;m.normalScale.set(.40,.40);m.roughness=.88;m.metalness=0;m.side=T.DoubleSide;mesh.material=m;resources.materials.add(m);
  metrics.panels[k]=buildPanels(T,mesh,k,bones,height,materials,resources);
 }
 root.traverse(n=>{if(!n.isSkinnedMesh)return;const k=n.material?.name;if(k==='Brass'||k==='Crossed straps')n.visible=false;else if(k==='Buckle'||k==='Epaulettes'||k==='Crossed straps'||k==='Belt'||k==='Boot shafts'||k==='Shoes'){
  const m=n.material.clone();if(/Buckle|Epaulettes/.test(k)){m.color.set('#bb985a');m.metalness=.38;m.roughness=.58;}else if(/Crossed straps|Belt/.test(k)){m.color.multiplyScalar(.69);m.roughness=.82;}else{m.color.set('#27282b');m.roughness=.78;}n.material=m;resources.materials.add(m);
 }});
 root.updateMatrixWorld(true);if(pants)await accessories(T,root,pants,height,resources);metrics.accessories=resources.nodes.filter(x=>x.isGroup).length;
 root.userData.creatorFieldUniform=result;return result;
}
