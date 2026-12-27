import {createMuffinFollower,createMuffinNavigation,isMuffinHouse,muffinRoomAt} from './muffin-navigation.mjs?v=approved-20261227-01';
const ASSET=new URL('../assets/models/muffin/muffin-mint-bengal.glb?v=canon-gold-20261226',import.meta.url).href;
// Median backward speed of the four source paws while planted, sampled
// directly from Mint’s native in-place tracks.
const normalSpeeds={walk:.179,trot:.51,run:1.20};
export function createMuffinCompanion({THREE:T,scene,platforms,ramps,curves,colliders,libraryReady,readVisible,allowLoad=()=>true,readStair=()=>null,readCamera=()=>null}){
 const navigation=createMuffinNavigation({platforms,ramps,curves,colliders,libraryReady}),follower=createMuffinFollower({navigation});
 const root=new T.Group();root.name='Muffin · companheira de Sadie';root.visible=false;scene.add(root);
 let model=null,mixer=null,actions={},mode=null,loadState='unloaded',loadPromise=null,visible=false,loadError=null,
  stillTime=0,clock=0,loadRetry=0,previousPosition=null,groundY=null,grade=0;
 const forward=new T.Vector3(),aim=new T.Vector3();
 const makeCollar=neck=>{
  if(!neck)return;
  // Cat-sized dark leather ring, following the imported neck bone; the
  // silver ankh pendant is original local geometry, under the throat.
  const collar=new T.Group();collar.name='Muffin · coleira com pingente de prata';neck.add(collar);collar.position.set(0,-.021,-.004);collar.rotation.x=-.46;
  const leather=new T.MeshStandardMaterial({color:0x332b25,roughness:.82,metalness:.05});
  const band=new T.Mesh(new T.TorusGeometry(.064,.0038,6,28),leather);band.scale.y=1.12;collar.add(band);
  const silver=new T.MeshStandardMaterial({color:0xdadce0,metalness:.72,roughness:.35});
  const shape=new T.Group();shape.position.set(0,-.079,.009);shape.rotation.x=.36;collar.add(shape);
  const loop=new T.Mesh(new T.TorusGeometry(.0056,.00165,5,14),silver);loop.position.y=.004;loop.scale.y=1.37;shape.add(loop);
  const bar=new T.Mesh(new T.BoxGeometry(.0030,.0145,.0025),silver);bar.position.y=-.0074;shape.add(bar);
  const cross=new T.Mesh(new T.BoxGeometry(.0150,.0030,.0025),silver);cross.position.y=-.001;shape.add(cross);
 };
 async function prepare(){
  if(model)return model;if(loadPromise)return loadPromise;loadState='loading';
  loadPromise=(async()=>{
   try{
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
    const gltf=await new GLTFLoader().loadAsync(ASSET);const map=new Map(gltf.animations.map(c=>[c.name.toLowerCase(),c]));
    for(const name of ['idle','lookaround','walk','trot','run'])if(!map.has(name))throw Error('native feline clip missing: '+name);
    let skin=0;gltf.scene.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton?.bones?.length)skin++;if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false;}});
    if(!skin)throw Error('Muffin must retain its actual feline skeleton');
    model=gltf.scene;root.add(model);makeCollar(model.getObjectByName('Neck'));
    mixer=new T.AnimationMixer(model);for(const [name,clip] of map)actions[name]=mixer.clipAction(clip);
    loadState='loaded';mode=null;play('idle');return model;
   }catch(e){loadError=String(e.message??e);loadState='retry';loadRetry=clock+12;return null;}
  })().finally(()=>{loadPromise=null;});return loadPromise;
 }
 function play(name,speed=0){
  if(!mixer)return;const clip=actions[name]??actions.idle;
  if(mode!==name){actions[mode]?.fadeOut(.17);clip.reset().setEffectiveWeight(1).setLoop(T.LoopRepeat,Infinity).fadeIn(.17).play();mode=name;}
  clip.setEffectiveTimeScale(normalSpeeds[name]?Math.max(.63,Math.min(2.00,speed/normalSpeeds[name])):1);
 }
 function update(dt,ctx){
  clock+=dt;
  if(!ctx.active)return;
  const s=follower.tick(dt,ctx);
  if(!s.position){root.visible=false;return;}
  // Do not load a mesh, compile materials or sustain a mixer while Sadie
  // is still loading the mansion, or riding/flying beyond the house.
  if(!model&&isMuffinHouse(ctx.zone)&&allowLoad()&&clock>=loadRetry)void prepare();
  if(!model)return;
  const p=s.position;forward.set(Math.sin(s.yaw),0,Math.cos(s.yaw));aim.set(p.x,p.y,p.z);
  let support=s.speed>.12?readStair(aim,forward):null;
  const actual=support?.floorAt?.(p.x,p.z)??p.y;
  if(groundY==null||Math.abs(groundY-actual)>.65)groundY=actual;
  groundY+=(actual-groundY)*(1-Math.exp(-dt*24));
  const slope=support?.grade??0;
  grade+=(Math.atan(slope)*-.55-grade)*(1-Math.exp(-dt*12));
  root.position.set(p.x,groundY,p.z);root.rotation.y=s.yaw;
  model.rotation.x=grade; // smooth native gait along genuine supported treads
  const room=muffinRoomAt(p),camera=readCamera();
  visible=Boolean(readVisible(room)&&!ctx.riding&&!ctx.airborne&&(!camera||camera.position.distanceTo(root.position)<23));
  root.visible=visible;
  if(!visible)return;
  if(s.speed>.1){stillTime=0;play(s.mode,s.speed);}
  else{
   stillTime+=dt;const attentive=s.reason==='duel-wait'||s.reason==='away'||Math.floor(stillTime/6)%2===1;
   play(attentive?'lookaround':'idle');
  }
  mixer.update(Math.min(dt,.07));
  previousPosition=p;
 }
 function dispose(){mixer?.stopAllAction();mixer?.uncacheRoot(model);root.traverse(o=>{o.geometry?.dispose?.();if(o.isMesh){const mat=Array.isArray(o.material)?o.material:[o.material];for(const m of mat){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});scene.remove(root);}
 return {prepare,update,dispose,snapshot:()=>({...follower.state(),room:root.visible?muffinRoomAt(follower.state().position):null,visible:root.visible,mode,loadState,loadError,asset:ASSET})};
}
