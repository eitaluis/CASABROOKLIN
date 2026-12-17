import {NYC_LAND} from './nyc-land-data.mjs?v=city-road-depth-01';
import {NYC_ROADBED,NYC_DISTANT} from './nyc-street-depth-data.mjs?v=city-road-depth-01';

const ID_CROSSING=350010, ROAD_Y=.098, CURB_Y=.117;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function contains([x,z],ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
function signedArea(r){
  return r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-p[1]*q[0];},0);
}
function addTriangle(target,a,b,c,y,color){
  const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(Math.abs(cross)<.004)return;
  for(const [x,z] of cross<0?[a,b,c]:[a,c,b]){
    target.position.push(x,y,z);target.color.push(color.r,color.g,color.b);
  }
}
function addQuad(target,a,b,c,d,y,color){
  addTriangle(target,a,b,c,y,color);addTriangle(target,a,c,d,y,color);
}
function mesh(THREE,batch,material,name){
  const g=new THREE.BufferGeometry();
  for(const key of ['position','color'])g.setAttribute(key,new THREE.Float32BufferAttribute(batch[key],3));
  g.computeVertexNormals();g.computeBoundingSphere();
  const m=new THREE.Mesh(g,material);m.name=name;m.receiveShadow=true;return m;
}

export function installNYCStreetDepth({THREE,parent,isTouchDevice=false}){
  const root=new THREE.Group();root.name='NYC · leito das ruas e três planos';parent.add(root);
  const roads=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0});
  // Scale micropattern in world metres; soften before it starts to alias.
  const asphaltDetail={value:new THREE.Texture()},asphaltReady={value:0};
  if(typeof document!=='undefined')new THREE.TextureLoader().load(new URL('../assets/textures/nyc/asphalt-detail-512.jpg?v=city-road-depth-01',import.meta.url).href,map=>{
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=isTouchDevice?2:4;asphaltDetail.value=map;asphaltReady.value=1;
  },undefined,()=>{});
  roads.onBeforeCompile=s=>{
    s.uniforms.asphaltDetail=asphaltDetail;s.uniforms.asphaltReady=asphaltReady;
    s.vertexShader='varying vec3 vRoadWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoadWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    s.fragmentShader='varying vec3 vRoadWorld;\nuniform sampler2D asphaltDetail;\nuniform float asphaltReady;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vRoadWorld.xz;
      float distanceToRoad=distance(cameraPosition,vRoadWorld);
      float fine=fract(sin(dot(floor(p*9.0),vec2(57.3,171.2))) * 13617.14);
      float broad=sin(p.x*.79+p.y*.32)*cos(p.y*.76-p.x*.23);
      diffuseColor.rgb*=1.0+.065*broad+(.13*fine-.065)*(1.0-smoothstep(35.0,105.0,distanceToRoad));
      if(asphaltReady>.5){
        float wearing=texture2D(asphaltDetail,p*.21).r;
        diffuseColor.rgb*=mix(1.0,.62+wearing, .54*(1.0-smoothstep(60.0,270.0,distanceToRoad)));
      }
    `);
  };
  const stone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});
  const markings=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84});
  const batch=()=>({position:[],color:[]});
  const region=()=>({roads:batch(),curbs:batch(),paint:batch()});
  const land=batch(),town=new THREE.Color(0x666664),farGround=new THREE.Color(0x849299);
  for(const input of NYC_LAND){
    const loops=input.map(r=>r.map(([u,v])=>new THREE.Vector2(u,v))), points=input.flat();
    for(const tri of THREE.ShapeUtils.triangulateShape(loops[0].slice(),loops.slice(1).map(r=>r.slice()))){
      const a=tri.map(k=>points[k]);
      const edge=Math.max(0,(a.reduce((q,p)=>q+p[0],0)/3-910)/1200);
      addTriangle(land,...a,-.028,town.clone().lerp(farGround,Math.min(.68,edge)));
    }
  }
  const urbanGround=mesh(THREE,land,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),'Terreno urbano · contorno costeiro NYC');
  root.add(urbanGround);
  const sides=[region(),region()];
  let intersectionStamps=0;
  for(const [type,input] of NYC_ROADBED){
    const outer=input[0],side=outer[0][0]>500?1:0,{roads,curbs,paint}=sides[side];
    const loops=input.map(r=>r.map(([u,v])=>new THREE.Vector2(u,v))), points=input.flat();
    // The city's roadbed provides real road/intersection footprints, not lane paint.
    const asphalt=new THREE.Color(type===ID_CROSSING?0x303339:0x292e34);
    const edge=new THREE.Color(0x86847d);
    const line=new THREE.Color(0xe4dbbf);
    for(const tri of THREE.ShapeUtils.triangulateShape(loops[0].slice(),loops.slice(1).map(r=>r.slice()))){
      addTriangle(roads,...tri.map(k=>points[k]),ROAD_Y,asphalt);
    }
    const cw=signedArea(outer)<0;
    if(type!==ID_CROSSING)for(let i=0;i<outer.length;i++){
      const a=outer[i],b=outer[(i+1)%outer.length],l=dist(a,b);
      if(l<.75)continue;
      const sign=cw?-1:1, ox=(b[1]-a[1])/l*sign*.43,oz=-(b[0]-a[0])/l*sign*.43;
      addQuad(curbs,a,b,[b[0]+ox,b[1]+oz],[a[0]+ox,a[1]+oz],CURB_Y,edge);
    }
    if(type!==ID_CROSSING||outer.length<4||outer.length>32)continue;
    const x=outer.map(p=>p[0]),z=outer.map(p=>p[1]);
    const cx=(Math.min(...x)+Math.max(...x))/2,cz=(Math.min(...z)+Math.max(...z))/2;
    const w=Math.max(...x)-Math.min(...x),h=Math.max(...z)-Math.min(...z);
    if(w<5||h<5||w>28||h>28||Math.min(w,h)/Math.max(w,h)<.40)continue;
    let made=false;
    // Stylized, short, clipped near-side crosswalk. Never put paint on the sidewalk.
    for(let q=-3;q<=3;q++){
      const a=[cx+q*.55-.14,cz-h*.19],b=[a[0]+.28,a[1]];
      const c=[b[0],b[1]+1.7],d=[a[0],a[1]+1.7];
      if([a,b,c,d].every(p=>contains(p,outer)&&!input.slice(1).some(r=>contains(p,r)))){
        addQuad(paint,a,b,c,d,CURB_Y+.014,line);made=true;
      }
    }
    if(made)intersectionStamps++;
  }
  for(const [i,b] of sides.entries()){
    const suffix=i?'Manhattan':'Brooklyn';
    root.add(mesh(THREE,b.roads,roads,'Asfalto · '+suffix),mesh(THREE,b.curbs,stone,'Meios-fios · '+suffix),mesh(THREE,b.paint,markings,'Travessias · '+suffix));
  }

  // Real georeferenced heights in the distance; mixed toward the approved sky
  // rather than ending in an abrupt grey wall. No fake collision beyond pilot.
  const block=new THREE.BoxGeometry(1,1,1);
  const matt=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95});
  matt.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vSkylineWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vSkylineWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;`);
    s.fragmentShader='varying vec3 vSkylineWorld;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
      float aerial=clamp(.28+.59*smoothstep(420.0,2240.0,distance(vSkylineWorld,cameraPosition)),0.0,.88);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.63,.69,.73),aerial);`);
  };
  const far=NYC_DISTANT.slice(0,isTouchDevice?360:520);
  const skyline=new THREE.InstancedMesh(block,matt,far.length);
  const dummy=new THREE.Object3D(),color=new THREE.Color(),palette=[0x858e90,0xaeb0a5,0x8c9b9c,0x748996];
  skyline.name='Manhattan · bairros distantes em névoa';skyline.castShadow=false;skyline.receiveShadow=false;
  for(const [i,[x,z,w,d,h,id]] of far.entries()){
    // Compress only the nonplayable backdrop to keep the silhouette behind
    // the active district inside the original camera's far plane.
    const sx=1080+Math.max(0,x-1080)*.55+Math.min(0,x-1080);
    const sz=Math.sign(z-60)*(Math.min(250,Math.abs(z-60))+Math.max(0,Math.abs(z-60)-250)*.57)+60;
    dummy.position.set(sx,h*.5-.1,sz);dummy.scale.set(w*.94,h,d*.94);dummy.updateMatrix();
    skyline.setMatrixAt(i,dummy.matrix);skyline.setColorAt(i,color.setHex(palette[id%palette.length]));
  }
  skyline.instanceMatrix.needsUpdate=true;skyline.computeBoundingSphere();root.add(skyline);
  return {root,stats:()=>({streetPolygons:NYC_ROADBED.length,distantBuildings:far.length,intersectionStamps,
    streetDrawCalls:6,skylineDrawCalls:1,landDrawCalls:1})};
}
