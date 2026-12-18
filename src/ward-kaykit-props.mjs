import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const assets=new URL('../assets/decor/ward-kaykit/',import.meta.url);
const templates=new Map();
const statueUrl=new URL('../assets/decor/ward-sekhmet/sekhmet-limestone.glb',import.meta.url).href;

function load(kind){
  if(!templates.has(kind)){
    templates.set(kind,new GLTFLoader().loadAsync(new URL(kind+'.gltf',assets).href).then(v=>v.scene).catch(error=>{
      console.warn('[Enfermaria] móvel opcional manteve a versão geométrica:',kind,error?.message);return null;
    }));
  }
  return templates.get(kind);
}
// Native fixtures remain usable offline. Exact approved models occupy the same volume.
export async function addWardKayKitProps(ward,anchors){
  const result=await Promise.all(anchors.map(async ({kind,position,scale,yaw=0,hide=[]})=>{
    if(!['cabinet_small','table_small'].includes(kind))return false;
    const template=await load(kind);
    if(!template||!ward)return false;
    const model=template.clone(true);
    model.name='KayKit Furniture Bits · '+kind;
    model.position.set(...position);model.scale.set(...scale);model.rotation.y=yaw;
    model.traverse(obj=>{if(obj.isMesh)obj.receiveShadow=true;});
    ward.add(model);
    for(const part of hide)if(part)part.visible=false;
    return true;
  }));
  return result.every(Boolean);
}

export async function addWardSekhmet(ward,{position,scale=1,hide}){
  try{
    const {scene}=await new GLTFLoader().loadAsync(statueUrl);
    scene.position.set(...position);scene.scale.setScalar(scale);scene.rotation.y=Math.PI;
    scene.name='Sekhmet · Museu de Minneapolis';
    ward.add(scene);
    for(const part of hide)part.visible=false;
    return true;
  }catch(error){
    console.warn('[Enfermaria] Sekhmet manteve a figura provisória:',error?.message);
    return false;
  }
}
