const EDGE=8, FRAMES=64, FPS=30;
export const SHADOW_STEP_DURATION=FRAMES/FPS;
const asset=new URL('../assets/vfx/duat-shadow-step-vinish-512.png?v=duat-original-20261219',import.meta.url);
export function shadowStepFrame(seconds){
 if(!Number.isFinite(seconds)||seconds<0||seconds>=SHADOW_STEP_DURATION)return null;
 const frame=Math.floor(seconds*FPS);
 return {frame,x:(frame%EDGE)/EDGE,y:1-(Math.floor(frame/EDGE)+1)/EDGE};
}
// Author's PNG (no change in pixels, colors, channel blend, frame order or rate).
// This animation has its own clock and does not change the character's gesture.
let atlas=null;
export function createDuatShadowStep(T,anchor,unit=1,{ground=false}={}){
 const options={color:0xffffff,transparent:true,depthTest:ground,depthWrite:false,blending:T.NormalBlending,toneMapped:false};
 const material=ground?new T.MeshBasicMaterial({...options,side:T.DoubleSide}):new T.SpriteMaterial(options);
 const sprite=ground?new T.Mesh(new T.PlaneGeometry(1,1),material):new T.Sprite(material);
 if(ground){sprite.rotation.x=-Math.PI/2;sprite.renderOrder=2;}else sprite.renderOrder=12;
 sprite.name='Duat · Shadow Step (Vinish.Dev)';sprite.visible=false;sprite.scale.setScalar(.88*unit);
 anchor.add(sprite);
 let texture=null,pending=null,age=Infinity,clockRunning=false,shown=-1;
 function prepare(){
  if(pending)return pending;
  atlas??=new T.TextureLoader().loadAsync(asset.href).then(map=>{
   map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=map.magFilter=T.LinearFilter;
   map.repeat.set(1/EDGE,1/EDGE);return map;
  });
  pending=atlas.then(original=>{
   const map=original.clone();map.needsUpdate=true;texture=map;
   material.map=map;material.needsUpdate=true;return true;
  }).catch(()=>{atlas=null;pending=null;if(clockRunning)stop();return false;});
  return pending;
 }
 function stop(){clockRunning=false;age=Infinity;shown=-1;sprite.visible=false;}
 function play(){clockRunning=true;age=0;shown=-1;sprite.visible=false;void prepare();}
 function advance(dt){
  if(!clockRunning)return;
  if(!texture){age+=dt;if(age>4)stop();return;}
  if(shown<0)age=0;
  const tile=shadowStepFrame(age);
  if(!tile){stop();return;}
  if(tile.frame!==shown){texture.offset.set(tile.x,tile.y);shown=tile.frame;}
  sprite.visible=true;age+=dt;
 }
 return {object:sprite,prepare,play,stop,advance,snapshot:()=>({ready:Boolean(texture),frame:shown,visible:sprite.visible})};
}
