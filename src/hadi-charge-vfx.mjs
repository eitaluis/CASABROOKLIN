import {createOpenVfxSpellLayer} from './openvfx-charge-embers.mjs?v=approved-20261227-01';
// One local, bounded presentation pool for the approved golden HA-DI charge.
// Existing Kenney spark texture and exact player timing/color/geometry, not a new effect.
export const HA_DI_CHARGE_SECONDS=.52;
export const HA_DI_CHARGE_ACTORS=Object.freeze(['player','opponent','exhib-0','exhib-1']);
export function createHadiChargeVfx({T,root,applySpark,camera=null,loader}){
 const pool=new Map();
 function ensure(id){
  if(pool.has(id))return pool.get(id);
  const group=new T.Group();group.name='HA-DI · partículas douradas convergentes · '+id;group.visible=false;root.add(group);
  const sprites=Array.from({length:7},()=>{const material=new T.SpriteMaterial({color:0xffdc83,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});applySpark(material);const sprite=new T.Sprite(material);group.add(sprite);return sprite;});
  const motes=camera?createOpenVfxSpellLayer({T,root:group,camera,id:"motes",tint:0xffd982,loader}):null;
  const entry={group,sprites,motes};pool.set(id,entry);return entry;
 }
 function hide(id){const a=pool.get(id);if(a)a.group.visible=false;}
 function present(id,hand,t){
  if(!HA_DI_CHARGE_ACTORS.includes(id))return false;
  if(!hand||![hand.x,hand.y,hand.z,t].every(Number.isFinite)||t<0||t>=HA_DI_CHARGE_SECONDS){hide(id);return false;}
  const {group,sprites,motes}=ensure(id),u=T.MathUtils.clamp(t/.52,0,1),g=u*u*(3-2*u);
  group.visible=true;group.position.copy(hand);
  const usingMotes=motes?.paint({point:new T.Vector3(),progress:u,size:3.8,opacity:.98,maxFrame:24});
  sprites.forEach((sprite,i)=>{const a=i*2.39996+t*8,r=(.83-.75*g)*(.75+.25*Math.sin(i*14)**2);
   sprite.position.set(Math.cos(a)*r,Math.sin(a*1.33)*r*.62,Math.sin(a)*r);
   const size=.09+.07*g;sprite.scale.set(size,size,1);sprite.material.opacity=(.35+.62*g)*(1-T.MathUtils.smoothstep(t,.42,.54));sprite.visible=!usingMotes||i<3;});
  return true;
 }
 // Before each frame's actor poses are sampled, clear NPC layers: no stale
 // charge on missing/hidden staff, leaving the arena, interruption or defeat.
 function resetNpc(){for(const id of HA_DI_CHARGE_ACTORS.slice(1))hide(id);}
 return {present,hide,resetNpc,status:()=>[...pool].map(([id,a])=>({id,visible:a.group.visible,position:a.group.position.toArray(),sprites:a.sprites.length}))};
}
export function presentExhibitionHadiCharges({T,s,visible,readActor,onCharge}){
 const d=s?.duel;if(!visible||s.phase!=='exhibition'||d?.phase!=='active')return 0;
 let count=0;
 for(const [i,id] of ['carter','npc'].entries()){
  const actor=d.actors[id],look=d.look[id];if(actor?.casting!=='ha-di'||actor.hidden||look?.hidden||look?.fall||look?.hit||look?.jumpMotion)continue;
  const ev=[...d.recent].reverse().find(e=>e.type==='cast'&&e.actor===id&&e.spell==='ha-di'),age=ev?d.now-ev.at:Infinity;
  if(age<0||age>=HA_DI_CHARGE_SECONDS)continue;
  const model=readActor(s.names[i]),tip=model?.getObjectByName('NPC · Rune Staff · real tip');
  if(!model?.visible||!tip?.parent?.visible)continue;
  onCharge('exhib-'+i,tip.getWorldPosition(new T.Vector3()),age);count++;
 }
 return count;
}
