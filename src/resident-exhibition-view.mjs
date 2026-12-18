import {cethielCell} from './cethiel-fireball.mjs?v=cethiel-cc0-flight-01';
import {WALT_RINGS} from './walt-escort.mjs?v=walt-natural-gait-01';
import {createDuelBoundaryImpact,createFrontWardVisual} from './ward-field.mjs?v=ward-impact-ripple-20261217';
import {AMAX_DONOR,LMUN_WRAP_RELEASE} from './carter-spell-motion.mjs?v=brooklyn-ritual-real-palm-20261217';
import {QUICK_WARD} from './quick-ward-clock.mjs?v=quick-ward-20261211a';
import {createAmaxFireGlyph} from './amax-fire-glyph.mjs?v=amax-q7-20261217';
import {residentJointId} from './resident-exhibition-rig.mjs?v=brooklyn-shared-npcs-20261217';
const ids=['carter','npc'];
export function createExhibitionView({THREE:T,root,readActor,voicePreview,onHaDiImpact=()=>{},readLocalCombatId=()=>null}){
 const group=new T.Group();group.name='Duelo amigável dos moradores';group.visible=false;root.add(group);
 const geometry=new T.TorusGeometry(1,.018,5,96);
 const ring=ids.map(id=>{
  const r=WALT_RINGS[id],m=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xeaf9fb,transparent:true,opacity:.72,depthWrite:false}));
  m.geometry=geometry.clone();m.rotation.x=-Math.PI/2;m.position.set(r.center.x,r.center.y+.027,r.center.z);m.scale.setScalar(r.radius);group.add(m);return m;
 });
 const ringChips=ids.map(()=>Array.from({length:12},(_,i)=>{
  const chip=new T.Mesh(new T.BoxGeometry(.16,.022,.04),new T.MeshBasicMaterial({color:0xebfbff,transparent:true,depthWrite:false}));
  chip.visible=false;group.add(chip);return {chip,angle:i*Math.PI/6};
 }));
 const wardParents=ids.map(()=>{const w=new T.Group();group.add(w);return w;});
 const wards=wardParents.map((parent,i)=>createFrontWardVisual({THREE:T,parent,color:i===0?0xf1a832:0x429bef}));
 const ripple=createDuelBoundaryImpact({THREE:T,scene:group});
 const handNames=new WeakMap(),fireOrigins=new WeakMap();
 const fireGlyph=ids.map(()=>createAmaxFireGlyph({THREE:T,scene:group}));
 const effectFiles=new URL('../assets/vfx/divine/',import.meta.url), loader=new T.TextureLoader();
 let vaporTexture=null,veilSignTexture=null;
 const veilPuffs=ids.map(()=>Array.from({length:5},()=>{
  const puff=new T.Sprite(new T.SpriteMaterial({color:0x9874c5,transparent:true,depthWrite:false}));
  puff.visible=false;group.add(puff);return puff;
 }));
 const veilSigns=ids.map(()=>{
  const sign=new T.Sprite(new T.SpriteMaterial({color:0xf4dbac,transparent:true,depthWrite:false,toneMapped:false}));
  sign.scale.set(.32,.46,1);sign.visible=false;group.add(sign);return sign;
 });
 const veilState=new Map(),palmTip=new T.Vector3();
 function palm(model,fallback,out){
  let bones=model&&handNames.get(model);
  if(model&&!bones){
   bones={};
   model.traverse(b=>{if(b.isBone){
    const id=residentJointId(b.name);
    if(id==='lefthand')bones.hand=b;if(id==='lefthandindex1')bones.index=b;
   }});
   if(bones.hand)handNames.set(model,bones);
  }
  if(!bones?.hand)return out.set(fallback.x,fallback.y+1.13,fallback.z);
  bones.hand.getWorldPosition(out);
  return bones.index?out.lerp(bones.index.getWorldPosition(palmTip),.72):out;
 }

 const cast=ids.map(()=>{
  const m=new T.Sprite(new T.SpriteMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  group.add(m);return m;
 });
 function fireLook(i){
   const material=cast[i].material;if(material.map)return material.map;
   const source=new URL('../assets/vfx/divine/cethiel-fireball-cc0.webp?v=cethiel-cc0-flight-01',import.meta.url);
   const map=new T.TextureLoader().load(source.href);
   map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
   material.map=map;material.needsUpdate=true;return map;
 }
  const c=document.createElement('canvas');c.width=256;c.height=160;
 const ctx=c.getContext('2d');ctx.textAlign='center';ctx.font='62px "Noto Sans Egyptian Hieroglyphs",sans-serif';ctx.fillStyle='#ffce76';ctx.shadowColor='#ffc343';ctx.shadowBlur=12;ctx.fillText('𓉔𓆓',128,75);ctx.font='20px sans-serif';ctx.fillText('HA-DI',128,110);
 const glyphTex=new T.CanvasTexture(c);
 const glyph=new T.Sprite(new T.SpriteMaterial({map:glyphTex,transparent:true,depthWrite:false}));glyph.scale.set(.94,.58,1);group.add(glyph);
 const temp=new T.Vector3(),handWorld=new T.Vector3(),aim=new T.Vector3();
 const heard=new WeakSet(),seen=new WeakSet();let now=-1;
 return {update(s,visible,dt=1/60){
  const d=s?.duel,live=s?.phase==='exhibition'&&d?.phase==='active',tracing=s?.phase==='preparing'&&s.traceSeconds>0;
  group.visible=visible&&(live||tracing);
  if(!group.visible){now=-1;veilState.clear();return;}
  fireGlyph.forEach(g=>g.hide());veilSigns.forEach(g=>{g.visible=false;});
  veilPuffs.flat().forEach(g=>{g.visible=false;});
  glyph.visible=false;cast.forEach(x=>{x.visible=false;});ringChips.flat().forEach(({chip})=>{chip.visible=false;});
  if(!live){
   ring.forEach((m,i)=>{const u=Math.max(0,Math.min(1,(s.traceSeconds-i*.35)/1.1));m.visible=u>0;m.material.opacity=.92;m.geometry.setDrawRange(0,Math.round(u*480)*6);});
   wards.forEach(w=>w.hide());return;
  }
  if(now>d.now){now=-1;veilState.clear();}
  now=d.now;
  ids.forEach((id,i)=>{
   const a=d.actors[id],b=d.actors[ids[1-i]];
   const model=readActor?.(s.names[i]),locallyControlled=readLocalCombatId()===id;
   const look=d.look[id]??{},hidden=(look.hidden===true||a.hidden===true)&&!locallyControlled;
   if(model?.visible&&hidden)model.visible=false;
   const was=veilState.get(id);
   const cue=[...d.recent].reverse().find(e=>e.type==='veil-change'&&e.actor===id);
   if(cue?.from&&cue!==was?.cue){
    veilState.set(id,{hidden,at:cue.at,position:{...cue.from},show:true,cue});
   }else if(!was){
    veilState.set(id,{hidden,at:d.now,position:{...a.position},show:false,cue});
   }else if(was.hidden!==hidden){
    // When a legacy engine lacks a cast cue, a single fixed smoke pulse is
    // allowed at a visible transition; never attach it to a hidden actor.
    if(cue)was.hidden=hidden;
    else veilState.set(id,{hidden,at:d.now,position:{...a.position},show:true});
   }
   const veil=veilState.get(id),age=d.now-veil.at;
   if(veil.show&&age>=0&&age<.76){
     vaporTexture??=loader.load(new URL('smoke.webp',effectFiles).href);
     veilPuffs[i].forEach((p,j)=>{
       if(!p.material.map){p.material.map=vaporTexture;p.material.needsUpdate=true;}
       p.visible=true;p.material.opacity=(.37-j*.033)*Math.sin(Math.PI*Math.min(1,(age+.05)/.81));
       const spin=j*2.399;
       p.position.set(veil.position.x+Math.cos(spin)*age*.72,veil.position.y+.55+age*(.78+j*.08),veil.position.z+Math.sin(spin)*age*.72);
       p.scale.setScalar(.49+j*.074+age*.74);p.material.rotation=spin+age*.8;
     });
   }
   const r=ring[i];r.visible=a.circle.hits>0;r.geometry.setDrawRange(0,Infinity);
   r.material.opacity=a.circle.seconds<7?.54+Math.sin(d.now*10)**2*.28:.72;
   wardParents[i].position.set(a.position.x,a.position.y,a.position.z);
   if(a.protected&&!hidden){
    const wardAge=look.wardAge??0;
    const yaw=look.forward?Math.atan2(look.forward.x,look.forward.z):Math.atan2(b.position.x-a.position.x,b.position.z-a.position.z);
    wards[i].present(yaw,wardAge*1000,Math.max(0,(look.wardLeft??(QUICK_WARD.windowMs/1000-wardAge)))*1000);
   }
   else wards[i].hide();
  });
  for(const e of d.recent){
   const age=d.now-e.at;
   if(!heard.has(e)&&(e.type==='cast'||e.type==='push')){
      heard.add(e);const actor=e.type==='cast'?e.actor:e.target;
      const name=s.names[ids.indexOf(actor)],p=d.actors[actor]?.position;
      if(name&&p){
         const origin=new T.Vector3(p.x,p.y+1.08,p.z);
         if(e.type==='cast')voicePreview?.spell(e.spell,name,origin);else voicePreview?.breath('recoil',name,origin);
      }
   }
   if(e.type==='circle-blocked'&&e.ring&&!seen.has(e)){
    seen.add(e);ripple.strike({center:e.ring.center,radius:e.ring.radius,point:{x:e.contact.x,y:e.contact.y+.96,z:e.contact.z},color:0xe8f6ff});
   }
   if(e.type==='circle-broken'&&age<.58&&e.ring){
     const r=e.ring;
     for(const {chip,angle} of ringChips[ids.indexOf(e.target)]){
       const d=r.radius+.11+age*1.24;
       chip.visible=true;chip.position.set(r.center.x+Math.cos(angle)*d,r.center.y+.024+Math.sin(age*Math.PI/.58)*.21,r.center.z+Math.sin(angle)*d);
       chip.rotation.y=-angle+Math.PI/2+age;chip.material.opacity=.92*(1-age/.58);
     }
   }
   if(e.type==='push'&&e.spell==='ha-di'&&e.knockdown&&e.mark&&age<.20&&!seen.has(e)){
     seen.add(e);onHaDiImpact(e.mark);
   }
   if(e.type==='hadi-mark'&&age<e.seconds){
    glyph.visible=true;glyph.position.set(e.mark.x,e.mark.y+.94,e.mark.z);
   }
   if(e.type==='cast'&&ids.includes(e.actor)&&e.from&&age>=0){
    const i=ids.indexOf(e.actor),a=d.actors[e.actor],model=readActor?.(s.names[i]);
    if(!(a.hidden||d.look[e.actor]?.hidden)||readLocalCombatId()===e.actor){
     if(e.spell==='a-max'&&age<AMAX_DONOR.release&&e.to){
      aim.set(e.to.x-e.from.x,0,e.to.z-e.from.z).normalize();
      fireGlyph[i].present({elapsed:age,release:AMAX_DONOR.release},palm(model,e.from,handWorld),aim);
     }
     if(e.spell==='l-mun'&&age>=LMUN_WRAP_RELEASE-.23&&age<LMUN_WRAP_RELEASE){
      veilSignTexture??=loader.load(new URL('lmun-a421.svg?v=lmun-glyph-a421-2',effectFiles).href);
      const sign=veilSigns[i];if(!sign.material.map){sign.material.map=veilSignTexture;sign.material.needsUpdate=true;}
      sign.visible=true;sign.material.opacity=.92*T.MathUtils.smoothstep(age,LMUN_WRAP_RELEASE-.23,LMUN_WRAP_RELEASE-.10);
      sign.position.copy(palm(model,e.from,handWorld));sign.position.y+=.16;
     }
    }
   }
   if(e.type==='cast'&&e.spell==='a-max'&&age>=AMAX_DONOR.release&&age<e.impactAfter&&e.from&&e.to){
    const i=ids.indexOf(e.actor),p=cast[i],u=(age-AMAX_DONOR.release)/Math.max(.015,e.impactAfter-AMAX_DONOR.release);
    const map=fireLook(i),cell=cethielCell(u);
    map.offset.set(cell.x,cell.y);map.repeat.set(cell.w,cell.h);
    let origin=fireOrigins.get(e);
    if(!origin){origin=palm(readActor?.(s.names[i]),e.from,handWorld).clone();fireOrigins.set(e,origin);}
    p.visible=true;p.position.copy(origin).lerp(temp.set(e.to.x,e.to.y+1.13,e.to.z),u);
    p.scale.set(.84,.55,1);p.material.opacity=.92;
   }
  }
  ripple.update(dt);
 }};
}
