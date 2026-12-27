import {NYC_ROADBED} from './nyc-street-depth-data.mjs?v=approved-20261227-01';
import {FURNITURE_MESHES} from './nyc-street-furniture-meshes.mjs?v=approved-20261227-01';
import {NYC_HYDRANTS,NYC_WALK_SIGNS} from './nyc-street-furniture-locations.mjs?v=approved-20261227-01';

const bins=new Map(),side=48;
function key(x,z){return Math.floor(x/side)+':'+Math.floor(z/side);}
const rings=NYC_ROADBED.map(([kind,r])=>({kind,r,bb:r[0].reduce(([l,t,h,b],[x,z])=>[Math.min(l,x),Math.min(t,z),Math.max(h,x),Math.max(b,z)],[Infinity,Infinity,-Infinity,-Infinity])}));
for(const feature of rings){
  const [l,t,r,b]=feature.bb;
  for(let i=Math.floor(l/side);i<=Math.floor(r/side);i++)for(let j=Math.floor(t/side);j<=Math.floor(b/side);j++){
    const k=i+':'+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(feature);
  }
}
function contains(x,z,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [u,v]=ring[i],[p,q]=ring[j];
    if((v>z)!==(q>z)&&x<(p-u)*(z-v)/(q-v)+u)inside=!inside;
  }
  return inside;
}
function onRoad(x,z){return (bins.get(key(x,z))??[]).some(({bb:[l,t,r,b],r:loops})=>
  x>=l&&x<=r&&z>=t&&z<=b&&contains(x,z,loops[0])&&!loops.slice(1).some(ring=>contains(x,z,ring)));}
const spacing={signal:13,lamp:21,street:20,stop:16,walk:11,hydrant:5};
export function streetPlacements(){
 const placement=[],meters=(a,b,x,z)=>Math.hypot(a-x,b-z);
 function add(kind,x,z,angle=0){
  if(placement.some(p=>meters(x,z,p.x,p.z)<1.1||p.kind===kind&&meters(x,z,p.x,p.z)<spacing[kind]))return false;
  placement.push({kind,x,z,angle});return true;
 }
 function atSidewalk(x,z,max=3){
  if(!onRoad(x,z))return [x,z];
  for(let d=.55;d<=max;d+=.45)for(let a=0;a<12;a++){
    const u=x+Math.cos(a*Math.PI/6)*d,v=z+Math.sin(a*Math.PI/6)*d;
    if(!onRoad(u,v))return [u,v];
  }
  return null;
 }
 for(const [x,z,a] of NYC_WALK_SIGNS){const p=atSidewalk(x,z,1.8);if(p)add('walk',...p,a);}
 for(const [x,z] of NYC_HYDRANTS){const p=atSidewalk(x,z,2.5);if(p)add('hydrant',...p);}
 for(const [i,{bb:[l,t,r,b],kind}] of rings.entries()){
  const w=r-l,h=b-t;
  if(kind!==350010||w<7||h<7||w>31||h>31)continue;
  const x=(l+r)/2,z=(t+b)/2;
  // Intersection geometry is mapped; pole assignment is stylized (not a signal inventory).
  const planned=(w+h)>=17.5?'signal':i%3===0?'stop':null;
  for(const [j,[dx,dz]] of [[1,1],[-1,-1],[1,-1],[-1,1]].entries()){
   const angle=j*Math.PI/2;
   let selected=null;
   for(let d=.8;d<2.8&&!selected;d+=.45){
    const a=x+dx*(w/2+d),c=z+dz*(h/2+d);
    if(!onRoad(a,c)&&!onRoad(a+.42,c)&&!onRoad(a,c+.42))selected=[a,c];
   }
   if(!selected)continue;
   const [a,c]=selected;
   if(planned&&j===0)add(planned,a,c,Math.atan2(dz,dx)+Math.PI);
   else if((!planned||j>0)&&j<2)add('street',a,c,angle);
   else if(j>=2)add('lamp',a,c,angle);
  }
 }
 return placement;
}
function makeGeometry(THREE,groups){
 const p=[],c=[];
 for(const [rgb,positions] of groups){p.push(...positions);for(let i=0;i<positions.length;i+=3)c.push(...rgb);}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
 g.computeVertexNormals();return g;
}

export function installNYCStreetFurniture({THREE,parent,isTouchDevice=false}){
 const root=new THREE.Group();root.name='NYC · mobiliário viário';parent.add(root);
 const source=streetPlacements(), shared=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
 const selected=source.filter((p,i)=>!isTouchDevice||!['lamp','street','stop'].includes(p.kind)||i%2===0);
 const groups=new Map(),cell=88;
 const sign=[[[.015,.10,.075],[-.22,.85,.035,.22,.85,.035,.22,2.67,.035,-.22,.85,.035,.22,2.67,.035,-.22,2.67,.035,.22,2.67,-.035,.22,2.67,.035,.22,.85,-.035,.22,2.67,.035,.22,.85,.035,.22,.85,-.035]],
 [[.57,.83,.68],[-.172,2.39,.043,.172,2.39,.043,.172,2.51,.043,-.172,2.39,.043,.172,2.51,.043,-.172,2.51,.043]]];
 const geom=Object.fromEntries(Object.entries({...FURNITURE_MESHES,walk:sign}).map(([k,v])=>[k,makeGeometry(THREE,v)]));
 for(const p of selected){
  const x=Math.floor(p.x/cell),z=Math.floor(p.z/cell),key=x+':'+z;
  if(!groups.has(key))groups.set(key,{x:(x+.5)*cell,z:(z+.5)*cell,g:new THREE.Group(),items:{}});
  const b=groups.get(key);(b.items[p.kind]??=[]).push(p);
 }
 const object=new THREE.Object3D();let batches=0;
 for(const b of groups.values()){
  b.g.visible=false;root.add(b.g);
  for(const [kind,objects] of Object.entries(b.items)){
   const m=new THREE.InstancedMesh(geom[kind],shared,objects.length);m.name='NYC · '+kind;
   for(const [i,{x,z,angle}] of objects.entries()){
    object.position.set(x,.119,z);object.rotation.y=angle;object.updateMatrix();m.setMatrixAt(i,object.matrix);
   }
   m.computeBoundingSphere();b.g.add(m);batches++;
  }
 }
 function update(camera,show=true){
  if(!show||!camera||camera.y>(isTouchDevice?52:75)){root.visible=false;return;}
  root.visible=true;
  const radius=isTouchDevice?108:162;
  for(const b of groups.values())b.g.visible=Math.hypot(camera.x-b.x,camera.z-b.z)<radius;
 }
 return {update,stats:()=>({placements:selected.length,hydrants:selected.filter(p=>p.kind==='hydrant').length,
  walkSigns:selected.filter(p=>p.kind==='walk').length,batches,buckets:groups.size,visibleBatches:[...groups.values()].reduce((n,b)=>n+(root.visible&&b.g.visible?b.g.children.length:0),0)})};
}
