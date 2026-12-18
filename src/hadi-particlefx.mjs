const FRAME_END_MS=Object.freeze([30,70,100,130,170,200,230,270,300,330,370,400,430,470,500,530,570,600,630,670,700,730,770,800,830,870,900,930,970,1000,1030,1070,1100,1130,1170,1200,1230,1270,1300,1330,1370,1400]);
export const SHOCKWAVE_SECONDS=1.4;
export function shockwaveFrame(seconds){
 const at=Math.max(0,seconds*1000);
 if(at>=1400)return null;
 return FRAME_END_MS.findIndex(end=>at<end);
}
export function shockwaveCell(frame){
 const col=frame%7,row=Math.floor(frame/7);
 return {x:(col*566+2.5)/3962,y:1-(row*424+421.5)/2544,w:561/3962,h:419/2544};
}
export function createParticleFXShockwave(T){
 const texture=new T.TextureLoader().load(new URL('../assets/vfx/particlefx-shockwave-explosion.webp?v=pfx-original-01',import.meta.url).href,()=>{ready=true;},undefined,()=>{});
 texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xffffff,transparent:true,depthWrite:false,toneMapped:false,alphaTest:.015}));
 sprite.name='HA-DI · ParticleFX Studio Shockwave Explosion original';
 sprite.center.set(.5,.25);sprite.scale.set(5.6,5.6*420/562,1);sprite.renderOrder=65;sprite.visible=false;
 let ready=false,current=null;
 function update(age){
  const frame=shockwaveFrame(age);
  sprite.visible=ready&&frame!=null;
  if(!sprite.visible||frame===current)return false;
  current=frame;const f=shockwaveCell(frame);
  texture.offset.set(f.x,f.y);texture.repeat.set(f.w,f.h);
  texture.updateMatrix();return true;
 }
 return {sprite,texture,update,ready:()=>ready,frame:()=>current};
}
