import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// Contextual decoration only: no doors, combat or save state depend on these props.
// Local Poly Haven source licenses and mobile preparation: docs/HOUSE-LIVED-IN-ASSETS.md.
const crate='wooden_crate_02',pot='planter_pot_clay',lamp='vintage_oil_lamp',bucket='wooden_bucket_02';
export const LIVED_IN_PROPS=Object.freeze({
  dock:[
    [crate,22.31,.295,26.1,.56,.22],[crate,22.42,.295,27.04,.41,-.41],
    [bucket,30.64,.295,28.67,.39,.70]
  ],
  roof:[
    [crate,31.92,13.10,13.37,.57,-.15],[bucket,27.20,13.10,12.91,.40,.4],
    [pot,29.18,13.10,6.28,.43,-.52]
  ],
  hall:[
    [pot,-10.5,13.175,8.53,.59,.62],[pot,13.02,13.175,8.02,.46,-.86],
    [lamp,10.54,13.715,3.63,.29,.11]
  ],
  terrace:[
    [pot,19.84,13.175,31.47,.64,-.50],[pot,3.18,13.175,31.46,.54,.46],
    [lamp,6.81,14.04,30.36,.30,-.36]
  ],
  library:[[lamp,-2.72,-16.24,-.82,.30,-.30]],
  training:[[crate,-34.91,16.875,10.16,.52,-.2],[bucket,-34.93,16.875,-10.21,.32,1.14]],
  bedroom:[[lamp,29.79,21.412,1.64,.29,-.4],[pot,36.89,20.625,-5.35,.45,.28]],
  infirmary:[[pot,-15.99,16.875,-24.16,.38,0.5],[bucket,-23.95,16.875,-26.17,.32,.22]],
  arsenal:[[crate,-24.25,16.875,17.94,.51,-.28],[bucket,-24.25,16.875,20.86,.38,.21]],
});
export function propCompartment(zone,p){
 if(zone==='dock'&&p.y>12.6&&p.x>24&&p.z<14.6)return 'roof';
 if(zone==='hall'&&p.z>12.6&&p.y<14.4)return 'terrace';
 return zone;
}

export function createLivedInDressing({THREE,rootFor}){
 const loader=new GLTFLoader(),resources=new Map(),pending=new Map();
 let since=0,selected=null,inFlight=false,lastCheck=0;
 function get(key){
   if(!resources.has(key)){
     const url=new URL('../assets/models/house-props/'+key+'.glb?v=diffuse-512-01',import.meta.url);
     resources.set(key,loader.loadAsync(url.href).then(({scene})=>{
       const bounds=new THREE.Box3().setFromObject(scene),center=bounds.getCenter(new THREE.Vector3());
       const extent=bounds.getSize(new THREE.Vector3());
       const normalized=new THREE.Group();
       scene.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));normalized.add(scene);
       scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
       return {root:normalized,height:extent.y};
     }).catch(()=>null));
   }
   return resources.get(key);
 }
 function update(now,zone,p){
   if(now-lastCheck<260)return;
   lastCheck=now;
   const place=propCompartment(zone,p);
   if(place!==selected){selected=place;since=now;}
   if(now-since<1350||inFlight||!LIVED_IN_PROPS[place]||document.hidden)return;
   const host=rootFor(place);
   if(!host)return;
   const list=pending.get(place)||LIVED_IN_PROPS[place].slice();
   const index=list.findIndex(([,x,y,z])=>Math.abs(p.y-y)<4.4&&Math.hypot(p.x-x,p.z-z)<(place==='dock'?15:23));
   if(index<0)return;
   const [[key,x,y,z,height,yaw]]=list.splice(index,1);
   pending.set(place,list);
   inFlight=true;
   void get(key).then(src=>{
     if(!src||src.height<.01)return;
     const item=src.root.clone(true);item.name='Objetos de uso · '+place+' · '+key;
     item.position.set(x,y,z);item.scale.setScalar(height/src.height);item.rotation.y=yaw;host.add(item);
   }).finally(()=>{inFlight=false;});
 }
 return {update};
}
