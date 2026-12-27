import {createOpenVfxSpellLayer} from './openvfx-charge-embers.mjs?v=approved-20261227-01';
// Presentation only. Uses existing Kenney particle textures; bounded mobile pool.
// Never applies damage or modifies room geometry, and never spawns on block/miss.
const ROOT=new URL('../assets/vfx/divine/',import.meta.url);
export const SPELL_RESIDUE=Object.freeze({life:4.8,emberLife:1.65,maxMobile:4,maxDesktop:8});
const cap=x=>Math.max(0,Math.min(1,x));
export function residueFade(t,life=SPELL_RESIDUE.life){return cap(t/.12)*(1-cap((t-life*.43)/(life*.57)))**1.6;}
export function amaxExposure(current,active,dt){return current+((active?.84:1.18)-current)*(1-Math.exp(-Math.max(0,dt)*(active?10:7)));}
export function createSpellImpactResidue({T,scene,mobile=false,readFloor,camera=null,loader=new T.TextureLoader()}){
 const root=new T.Group();root.name='HA-DI / A’MAX · vestígios temporários';scene.add(root);
 let smoke,spark;const pool=[],active=[];const geometry=new T.PlaneGeometry(1,1);
 const seed=i=>((Math.sin(i*78.25+17.4)*43758.54)%1+1)%1;
 function make(){
  if(!smoke){smoke=loader.load(new URL('smoke.webp',ROOT).href);spark=loader.load(new URL('spark.webp',ROOT).href);for(const t of [smoke,spark]){t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;}}
  const group=new T.Group();root.add(group);group.visible=false;
  const decal=new T.Mesh(geometry,new T.MeshBasicMaterial({map:smoke,color:0x211810,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false}));
  decal.name='Marca de impacto no chão';decal.rotation.x=-Math.PI/2;decal.renderOrder=24;group.add(decal);
  const glow=new T.Mesh(geometry,new T.MeshBasicMaterial({map:smoke,color:0xff9b42,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3}));
  glow.rotation.x=-Math.PI/2;glow.renderOrder=25;group.add(glow);
  const sparks=Array.from({length:mobile?6:10},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:spark,color:0xffa446,opacity:0,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));group.add(s);s.renderOrder=64;return s;});
  const wisps=Array.from({length:2},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:smoke,color:0x74665b,opacity:0,transparent:true,depthWrite:false,toneMapped:false}));group.add(s);return s;});
  const embers=camera?createOpenVfxSpellLayer({T,root:group,camera,id:"embers",tint:0xff9d33,loader}):null;
  return {group,decal,glow,sparks,wisps,embers,point:new T.Vector3(),body:new T.Vector3(),ground:null,age:0,follow:null};
 }
 function clear(r){r.group.visible=false;r.follow=null;const i=active.indexOf(r);if(i>=0)active.splice(i,1);}
 function hit({point,zone,spell,follow=null,floor=null,kind='hit',fractured=false}){
  if(!point||!['hit','solid'].includes(kind)||!['a-max','ha-di'].includes(spell))return false;
  const max=mobile?SPELL_RESIDUE.maxMobile:SPELL_RESIDUE.maxDesktop;let r=pool.find(x=>!x.group.visible);
  if(!r){if(pool.length<max){r=make();pool.push(r);}else{r=active[0];clear(r);}}
  r.point.copy(point);r.body.copy(point);r.zone=zone;r.spell=spell;r.follow=follow;
  r.ground=Number.isFinite(floor)?floor:readFloor?.(point,zone)??null;r.age=0;r.group.visible=true;active.push(r);
  const isFire=spell==='a-max',size=isFire?2.15:2.75;r.markSize=size;
  for(const m of [r.decal,r.glow]){m.visible=Number.isFinite(r.ground)&&!fractured;m.position.set(point.x,(r.ground??point.y)+.027,point.z);m.scale.set(size,size,1);m.rotation.z=seed(pool.indexOf(r)+3)*Math.PI*2;}
  r.decal.material.color.setHex(isFire?0x20130e:0x473728);r.glow.material.color.setHex(isFire?0xff7521:0xd8ae57);
  r.sparks.forEach(s=>s.material.color.setHex(isFire?0xff9b38:0xffd995));r.wisps.forEach(s=>s.material.color.setHex(isFire?0x64584c:0xb19a78));
  updateOne(r,0);return true;
 }
 function updateOne(r,dt){
  r.age+=dt;const t=r.age,u=cap(t/SPELL_RESIDUE.emberLife),fade=1-u;
  if(t>=SPELL_RESIDUE.life){clear(r);return;}
  const p=r.follow?.();if(p?.isVector3)r.body.copy(p);
  const native=r.spell==='a-max'&&t<1.42&&r.embers?.paint({point:r.body,progress:t/1.42,size:2.8,opacity:.94});if(!native)r.embers?.hide();
  const spread=cap(t/.40),size=r.markSize*spread*spread*(3-2*spread);
  r.decal.scale.set(size,size,1);r.glow.scale.set(size,size,1);
  r.decal.material.opacity=.72*residueFade(t)*(.45+.55*spread);
  r.glow.material.opacity=.34*(1-cap(t/.95))**2;
  for(let i=0;i<r.sparks.length;i++){
   const a=i*2.39996+t*.7,rad=(.20+.55*seed(i))*fade+.22;
   const s=r.sparks[i];
   s.visible=fade>.01&&(!native||i<2);s.position.set(r.body.x+Math.cos(a)*rad,r.body.y+(seed(i+12)-.45)*.74+u*.86,r.body.z+Math.sin(a)*rad);
   const size=(.085+.115*seed(i+22))*(.75+.25*fade);s.scale.set(size,size,1);s.material.opacity=fade*(.45+.55*Math.sin(t*11+i)**2);
  }
  r.wisps.forEach((s,i)=>{s.visible=u<1;s.position.set(r.body.x+(i-.5)*.45+Math.sin(t+i)*.12,r.body.y+.26+u*1.15,r.body.z+.12*Math.cos(t+i));const k=.55+u*.85;s.scale.set(k,k,1);s.material.opacity=.22*fade;});
 }
 function update(dt,zone){for(const r of [...active]){if(r.zone!==zone)clear(r);else updateOne(r,Math.min(.15,Math.max(dt,0)));}}
 return {hit,update,status:()=>({active:active.map(r=>({spell:r.spell,age:r.age,ground:r.ground,mark:r.decal.visible,markSize:r.decal.scale.x,opacity:r.decal.material.opacity,point:r.point.toArray()})),pool:pool.length})};
}
