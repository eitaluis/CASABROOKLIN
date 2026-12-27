import {NYC_BUILDINGS} from './nyc-footprints-data.mjs?v=approved-20261227-01';
import {EXTERIOR_FLIGHT} from './exterior-flight-altitude.mjs?v=approved-20261227-01';

const freeze=Object.freeze;
const TILE=72;
const BASE=-.047;
export const NYC_DISTRICT=freeze({minX:591.2,maxX:1090,minZ:-148,maxZ:267});
export const NYC_LIMITS=freeze({
  x:freeze([-416,1084]),y:freeze([-.58,EXTERIOR_FLIGHT.carriageCity]),
  z:freeze([-138,254]),assemblyCeiling:EXTERIOR_FLIGHT.carriageCity+EXTERIOR_FLIGHT.assemblyHeadroom,
  manhattan:true,realNYC:true,eastCruiseReference:1030,wideSky:true,returnCruiseY:105
});
export const NYC_FALCON_LIMITS=freeze({
  // The rendered land slabs cover x[-430,1100], z[-150,270]. This margin
  // keeps the bird within the built map, not an artificial river channel.
  minX:-424,maxX:NYC_LIMITS.x[1],minY:-.025,maxY:EXTERIOR_FLIGHT.falconCity,
  minZ:-145,maxZ:265
});
const padding=.25;
const boundsFor=([id,roof,rings])=>{
  const ring=rings[0],x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);
  return freeze({id,minX:Math.min(...x)-padding,maxX:Math.max(...x)+padding,minY:BASE-.04,
    maxY:roof+padding,minZ:Math.min(...z)-padding,maxZ:Math.max(...z)+padding});
};
export function makeNYCCollision(){
  const boxes=freeze(NYC_BUILDINGS.map(boundsFor)), buckets=new Map();
  const tile=x=>Math.floor(x/TILE);
  const visit=(r,fn)=>{
    for(let x=tile(r.minX);x<=tile(r.maxX);x++)
      for(let z=tile(r.minZ);z<=tile(r.maxZ);z++)fn(x+':'+z);
  };
  for(const b of boxes)visit(b,k=>{if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(b);});
  return freeze({boxes,query(region){
    const near=new Set();
    visit(region,k=>{for(const b of buckets.get(k)??[])near.add(b);});
    return [...near];
  }});
}
export const NYC_COLLISIONS=makeNYCCollision();
const intersects=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
// Exact center-path sweep against a box inflated for the bird; unlike just
// intersecting both AABBs it doesn't block an empty diagonal beside a building.
function sweptBirdAgainst(a,b,c,r){
  let t0=0,t1=1;
  for(const [axis,lo,hi] of [
    ['x',c.minX-r,c.maxX+r],['y',c.minY-.64,c.maxY-.12],['z',c.minZ-r,c.maxZ+r]
  ]){
    const d=b[axis]-a[axis];
    if(Math.abs(d)<1e-7){if(a[axis]<=lo||a[axis]>=hi)return false;continue;}
    const p=(lo-a[axis])/d,q=(hi-a[axis])/d;
    t0=Math.max(t0,Math.min(p,q));t1=Math.min(t1,Math.max(p,q));
    if(t0>=t1)return false;
  }
  return true;
}
export function clearNYCFalcon(a,b,existing=[],r=.43,mappedBuildings=true){
  const v=NYC_FALCON_LIMITS;
  if(b.x<v.minX||b.x>v.maxX||b.z<v.minZ||b.z>v.maxZ||b.y<v.minY||b.y>v.maxY)return false;
  const sweep={minX:Math.min(a.x,b.x)-r,maxX:Math.max(a.x,b.x)+r,minY:Math.min(a.y,b.y)+.12,
    maxY:Math.max(a.y,b.y)+.64,minZ:Math.min(a.z,b.z)-r,maxZ:Math.max(a.z,b.z)+r};
  const hit=boxes=>boxes.some(c=>intersects(sweep,c)&&sweptBirdAgainst(a,b,c,r));
  return !hit(existing)&&(!mappedBuildings||!hit(NYC_COLLISIONS.query(sweep)));
}
// Query actual authored meshes once, before view culling changes visibility.
// Know the named physical surfaces, never use a whole group or decorative
// bridge cable AABB as a wall over multiple streets/lanes.
export function collectFalconWaterfrontSolids({THREE,waterfront,bridgeGroup}){
  const out=[],bounds=new THREE.Box3(),inst=new THREE.Matrix4(),matrix=new THREE.Matrix4();
  const isPhysical=/^(?:muro de cais|coroamento de pedra do cais|pilastra de cantaria|fábrica de tijolo|platibanda de fábrica|tabuleiro contínuo da Williamsburg Bridge|base de ancoragem da torre)|(?:pilar retangular de concreto|tabuleiro maciço da pista de aproximação|deck de madeira|estaca|defensas)/i;
  function store(){
    const {min,max}=bounds;
    if(bounds.isEmpty()||max.x<NYC_FALCON_LIMITS.minX||min.x>NYC_FALCON_LIMITS.maxX||
       max.z<NYC_FALCON_LIMITS.minZ||min.z>NYC_FALCON_LIMITS.maxZ)return;
    out.push(freeze({minX:min.x,maxX:max.x,minY:min.y,maxY:max.y,minZ:min.z,maxZ:max.z}));
  }
  for(const root of [waterfront,bridgeGroup]){
    if(!root)continue;
    root.updateWorldMatrix(true,true);
    root.traverse(o=>{
      if(!o.visible||!o.isMesh)return;
      if(o.isInstancedMesh){
        if(o.name!=='treliças estruturais das torres')return;
        o.geometry.computeBoundingBox();
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,inst);matrix.multiplyMatrices(o.matrixWorld,inst);
          bounds.copy(o.geometry.boundingBox).applyMatrix4(matrix);
          if(bounds.max.y-bounds.min.y>30)store();
        }
      }else if(isPhysical.test(o.name)){
        bounds.setFromObject(o);store();
      }
    });
  }
  return freeze(out);
}
export const withinRealNYCCrop=(x,z)=>x>=NYC_DISTRICT.minX&&x<=NYC_DISTRICT.maxX&&z>=NYC_DISTRICT.minZ&&z<=NYC_DISTRICT.maxZ;

// Each 72m block uses one batch per visible LOD. Collision is compiled
// separately and remains valid when a tile is back-facing, far, or hidden.
export function createNYCFlyover({THREE, waterfront, isTouchDevice=false}){
  const root=new THREE.Group();root.name='Lower East Side · NYC OTI';
  waterfront.add(root);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
  // Only footprints and roof heights are municipal. This inexpensive, stylized
  // facade treatment gives windows/floor lines without asserting exact fenestration.
  const brick={value:new THREE.Texture()},brickReady={value:0};
  if(typeof document!=='undefined')new THREE.TextureLoader().load(new URL('../assets/textures/nyc/brick-detail-512.jpg?v=city-road-depth-01',import.meta.url).href,map=>{
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=isTouchDevice?2:4;brick.value=map;brickReady.value=1;
  },undefined,()=>{});
  // Rendered roof materials are artist interpretation over municipal footprints.
  // Same vertices, draw calls, collision bounds and map texture as the facade pass.
  mat.customProgramCacheKey=()=> 'nyc-weathered-roofs-01';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.nycBrick=brick;shader.uniforms.nycBrickReady=brickReady;
    shader.vertexShader='varying vec3 vNycWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvNycWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader='varying vec3 vNycWorld;\nuniform sampler2D nycBrick;\nuniform float nycBrickReady;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 axis=normalize(cross(dFdx(vNycWorld),dFdy(vNycWorld)));
      if(abs(axis.y)>.83){
        vec2 plan=vNycWorld.xz;
        float distanceToRoof=length(vNycWorld-cameraPosition);
        float roofDetail=1.0-smoothstep(52.0,128.0,distanceToRoof);
        if(roofDetail>.006){
          // Offset rows of bitumen membrane and broad roof-weathering, with
          // antialias at a grazing camera angle and no distant shimmer.
          float roofKey=dot(diffuseColor.rgb,vec3(.31,.51,.18));
          float direction=step(.111,roofKey);
          vec2 roofUV=mix(plan,plan.yx,direction)/vec2(3.65,1.42);
          float row=floor(roofUV.y);
          roofUV.x+=mod(row,2.0)*.5;
          vec2 edge=abs(fract(roofUV)-.5);
          vec2 pixel=max(fwidth(roofUV),vec2(.006));
          vec2 seams=smoothstep(vec2(.5)-vec2(.032,.038)-pixel,vec2(.5)-pixel*.18,edge);
          float joint=max(seams.y,seams.x*.61);
          float slab=.92+.13*fract(sin(floor(roofUV.x)*13.71+row*3.71+roofKey*8.0)*4451.25);
          float broad=.5+.5*sin(plan.x*.18+plan.y*.104+sin(plan.y*.22)*1.4);
          float soft=.5+.5*sin(plan.x*.64-plan.y*.46+sin(plan.x*.28)*1.2);
          float grain=.5;
          if(nycBrickReady>.5){
            // The existing locally cached diffuse is sampled just as fine
            // luminance grain here; actual brick joints are not reused.
            grain=texture2D(nycBrick,plan/3.12+vec2(.17,.29)).r;
          }
          vec3 tar=diffuseColor.rgb*(.84+.25*broad+.10*soft)*(1.0+(grain-.5)*.14);
          vec3 seamTone=tar*.74+vec3(.012,.014,.015);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(tar*slab,seamTone,joint*.77),roofDetail);
        }
      }else if(abs(axis.y)<.35){
        vec2 plan=vec2(vNycWorld.x,vNycWorld.z);
        float span=dot(plan,normalize(vec2(-axis.z,axis.x)));
        float facadeDist=length(vNycWorld-cameraPosition);
        float detail=1.0-smoothstep(125.0,235.0,facadeDist);
        float facadeKey=step(.0,sin(dot(diffuseColor.rgb,vec3(187.0,113.0,67.0))));
        float floorH=mix(3.11,3.52,facadeKey);float bay=mix(2.31,3.14,facadeKey);
        vec2 uv=vec2(span/bay,vNycWorld.y/floorH);
        vec2 coord=abs(fract(uv)-vec2(.5));
        float opening=(1.0-smoothstep(.27,.37,coord.x))*(1.0-smoothstep(.26,.37,coord.y));
        float core=(1.0-smoothstep(.21,.28,coord.x))*(1.0-smoothstep(.20,.28,coord.y));
        float openings=opening-core;
        float ledge=smoothstep(.414,.448,coord.y)*(1.0-smoothstep(.468,.492,coord.y));
        float rowTone=.92+.08*sin(floor(uv.y)*4.1);
        float sunPane=.09+.11*max(dot(axis,normalize(vec3(-.32,.12,1.0))),0.0);
        float glassDivide=(1.0-smoothstep(.014,.033,coord.x))*.6;
        vec3 glass=vec3(.066,.112,.143)*rowTone+vec3(sunPane*.24,sunPane*.30,sunPane*.34)*(1.0-coord.y);
        glass=mix(glass,vec3(.065,.061,.052),glassDivide*.62);
        vec3 brickB=diffuseColor.rgb;
        if(nycBrickReady>.5){
          float mapSample=texture2D(nycBrick,vec2(span,vNycWorld.y)/mix(2.6,4.35,facadeKey)).r;
          float brickRange=1.0-smoothstep(35.0,155.0,facadeDist);
          brickB*=mix(1.0,(.57+mapSample)*(.92+.08*facadeKey),brickRange*.58);
        }
        float isBase=1.0-smoothstep(3.58,3.96,vNycWorld.y);
        float stoneCourse=smoothstep(.83,.97,fract(vNycWorld.y/.57));
        brickB=mix(brickB,brickB*.73+vec3(.032,.029,.025),isBase*.75*detail);
        brickB*=1.0-isBase*stoneCourse*.13*detail;
        brickB=mix(brickB,brickB*1.15,ledge*.55*detail);
        brickB=mix(brickB,brickB*.51,openings*.74*detail);
        diffuseColor.rgb=mix(brickB,glass,core*detail*.86);
      }`);
  };
  const roofColors=[0x586467,0x6b6d64,0x79776f,0x9b8d7d,0x576568];
  const facadeColors=[0xa49380,0x847a6d,0x916f5e,0xb39a81,0x768a8e,0x8ca4a6];
  const cells=new Map();
  function paint(o,points,color,normal){
    for(const p of points){
      o.pos.push(...p);o.col.push(color.r,color.g,color.b);o.norm.push(...normal);
    }
  }
  function rows(item,bounds,out,lod){
    const [id,h,input]=item;
    const [x0,x1,z0,z1]=[bounds.minX+.25,bounds.maxX-.25,bounds.minZ+.25,bounds.maxZ-.25];
    const rings=lod?[[[x0,z0],[x0,z1],[x1,z1],[x1,z0]]]:input;
    const shell=rings[0],wallCW=shell.reduce((sum,p,j)=>{const q=shell[(j+1)%shell.length];return sum+p[0]*q[1]-q[0]*p[1];},0)<0,loops=rings.map(r=>r.map(p=>new THREE.Vector2(p[0],p[1])));
    const points=loops.flat(), [outer,...holes]=loops;
    const index=Number(id)%facadeColors.length;
    const wall=new THREE.Color(facadeColors[index]),roof=new THREE.Color(roofColors[(index+Math.floor(h))%roofColors.length]);
    const choose=(p,y)=>[p.x,y,p.y];
    for(const tri of THREE.ShapeUtils.triangulateShape(outer.slice(),holes.map(a=>a.slice()))){
      let [a,b,c]=tri.map(k=>points[k]);
      if((b.x-a.x)*(c.y-a.y)>(b.y-a.y)*(c.x-a.x))[b,c]=[c,b];
      paint(out,[choose(a,h),choose(b,h),choose(c,h)],roof,[0,1,0]);
    }
    for(const ring of rings){
      const cw=wallCW;
      for(let j=0;j<ring.length;j++){
        const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length],dx=u-x,dz=v-z;
        const len=Math.hypot(dx,dz);if(len<.03)continue;
        const dir=cw?-1:1,n=[dir*dz/len,0,-dir*dx/len];
        const a=[x,BASE,z],b=[u,BASE,v],c=[u,h,v],d=[x,h,z];
        paint(out,cw?[a,b,c,a,c,d]:[a,c,b,a,d,c],wall,n);
      }
    }
  }
  function mesh(rows,name,center){
    const g=new THREE.BufferGeometry();
    for(const [k,arr] of [['position',rows.pos],['normal',rows.norm],['color',rows.col]])g.setAttribute(k,new THREE.Float32BufferAttribute(arr,3));
    g.translate(-center[0],0,-center[1]);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mat);m.position.set(center[0],0,center[1]);m.name=name;
    m.renderOrder=0;m.receiveShadow=true;root.add(m);return m;
  }
  for(let i=0;i<NYC_BUILDINGS.length;i++){
    const b=NYC_COLLISIONS.boxes[i],x=Math.floor((b.minX+b.maxX)/2/TILE),z=Math.floor((b.minZ+b.maxZ)/2/TILE),key=x+':'+z;
    if(!cells.has(key))cells.set(key,{key,center:[(x+.5)*TILE,(z+.5)*TILE],near:{pos:[],col:[],norm:[]},far:{pos:[],col:[],norm:[]}});
    const c=cells.get(key),item=NYC_BUILDINGS[i];
    rows(item,b,c.near,false);rows(item,b,c.far,true);
  }
  for(const c of cells.values()){
    c.meshNear=mesh(c.near,'NYC · detalhe '+c.key,c.center);
    c.meshFar=mesh(c.far,'NYC · silhueta '+c.key,c.center);
    c.near=c.far=null;
  }
  const close=isTouchDevice?137:200;
  const update=(camera,enabled=true)=>{
    root.visible=enabled;
    if(!enabled)return;
    for(const c of cells.values()){
      const d=Math.hypot(camera.x-c.center[0],camera.z-c.center[1],camera.y*.28);
      c.meshNear.visible=d<close;
      c.meshFar.visible=d>=close&&d<1150;
    }
  };
  return {root,update,stats:()=>({buildings:NYC_BUILDINGS.length,tiles:cells.size,
    visibleNear:[...cells.values()].filter(c=>c.meshNear.visible).length,
    visibleFar:[...cells.values()].filter(c=>c.meshFar.visible).length})};
}

// Block the short camera sight line as well as the aircraft so an outside face
// cannot occlude the whole view when turning beside a building.
export function clampNYCCamera(camera,target){
  const eye=camera.position,r=.18,start={...target,y:target.y+1.44};
  const ray={minX:Math.min(start.x,eye.x)-r,maxX:Math.max(start.x,eye.x)+r,
    minZ:Math.min(start.z,eye.z)-r,maxZ:Math.max(start.z,eye.z)+r};
  let best=1;
  for(const b of NYC_COLLISIONS.query(ray)){
    let entry=0,leave=1;
    for(const axis of ['x','y','z']){
      const k=axis.toUpperCase(),d=eye[axis]-start[axis],lo=b['min'+k]-r,hi=b['max'+k]+r;
      if(Math.abs(d)<1e-7){if(start[axis]<lo||start[axis]>hi){entry=2;break;}continue;}
      const t1=(lo-start[axis])/d,t2=(hi-start[axis])/d;
      entry=Math.max(entry,Math.min(t1,t2));leave=Math.min(leave,Math.max(t1,t2));
    }
    if(entry>0&&entry<=leave&&entry<best)best=entry;
  }
  if(best===1)return false;
  // 0.4m separation avoids chatter against a face without moving the vehicle.
  const fraction=Math.max(0,best-.40/Math.hypot(eye.x-start.x,eye.y-start.y,eye.z-start.z));
  eye.set(start.x+(eye.x-start.x)*fraction,start.y+(eye.y-start.y)*fraction,start.z+(eye.z-start.z)*fraction);
  camera.lookAt(start.x,start.y,start.z);
  return true;
}
