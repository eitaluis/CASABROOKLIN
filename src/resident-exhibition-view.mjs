import {cethielCell} from './cethiel-fireball.mjs?v=cethiel-cc0-flight-01';
import {WALT_RINGS} from './walt-escort.mjs?v=walt-natural-gait-01';
import {createDuelBoundaryImpact,createFrontWardVisual} from './ward-field.mjs?v=ward-impact-ripple-20261217';
import {AMAX_DONOR} from './carter-spell-motion.mjs?v=brooklyn-ritual-shabti-mini-20261217';
const ids=['carter','npc'];
export function createExhibitionView({THREE:T,root,readActor}){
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
 const wards=wardParents.map(parent=>createFrontWardVisual({THREE:T,parent}));
 const ripple=createDuelBoundaryImpact({THREE:T,scene:group});
 const handNames=new WeakMap();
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
 const temp=new T.Vector3(),handWorld=new T.Vector3();
 const seen=new WeakSet();let now=-1;
 return {update(s,visible,dt=1/60){
  const d=s?.duel,live=s?.phase==='exhibition'&&d?.phase==='active',tracing=s?.phase==='preparing'&&s.traceSeconds>0;
  group.visible=visible&&(live||tracing);if(!group.visible){now=-1;return;}
  glyph.visible=false;cast.forEach(x=>{x.visible=false;});ringChips.flat().forEach(({chip})=>{chip.visible=false;});
  if(!live){
   ring.forEach((m,i)=>{const u=Math.max(0,Math.min(1,(s.traceSeconds-i*.35)/1.1));m.visible=u>0;m.material.opacity=.92;m.geometry.setDrawRange(0,Math.round(u*480)*6);});
   wards.forEach(w=>w.hide());return;
  }
  if(now>d.now)now=-1;
  now=d.now;
  ids.forEach((id,i)=>{
   const a=d.actors[id],b=d.actors[ids[1-i]];
   const r=ring[i];r.visible=a.circle.hits>0;r.geometry.setDrawRange(0,Infinity);
   r.material.opacity=a.circle.seconds<7?.54+Math.sin(d.now*10)**2*.28:.72;
   wardParents[i].position.set(a.position.x,a.position.y,a.position.z);
   if(a.protected){const yaw=Math.atan2(b.position.x-a.position.x,b.position.z-a.position.z);wards[i].present(yaw,d.look[id].wardAge*1000,Math.max(0,.82-d.look[id].wardAge)*1000);}
   else wards[i].hide();
  });
  for(const e of d.recent){
   const age=d.now-e.at;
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
   if(e.type==='hadi-mark'&&age<e.seconds){
    glyph.visible=true;glyph.position.set(e.mark.x,e.mark.y+.94,e.mark.z);
   }
   if(e.type==='cast'&&e.spell==='a-max'&&age>=AMAX_DONOR.release&&age<e.impactAfter&&e.from&&e.to){
    const i=ids.indexOf(e.actor),p=cast[i],u=(age-AMAX_DONOR.release)/Math.max(.015,e.impactAfter-AMAX_DONOR.release);
    const map=fireLook(i),cell=cethielCell(u);
    map.offset.set(cell.x,cell.y);map.repeat.set(cell.w,cell.h);
    if(!e.origin){
      const model=readActor?.(s.names[i]);let hand=model&&handNames.get(model);
      if(model&&!hand){
       model.traverse(b=>{if(b.isBone&&/^(mixamorig)?(?:lefthand|lhand)$/.test(b.name.toLowerCase().replace(/[^a-z]/g,'')))hand=b;});
       if(hand)handNames.set(model,hand);
      }
      e.origin=hand?hand.getWorldPosition(handWorld).clone():new T.Vector3(e.from.x,e.from.y+1.13,e.from.z);
    }
    p.visible=true;p.position.copy(e.origin).lerp(temp.set(e.to.x,e.to.y+1.13,e.to.z),u);
    p.scale.set(.84,.55,1);p.material.opacity=.92;
   }
  }
  ripple.update(dt);
 }};
}
