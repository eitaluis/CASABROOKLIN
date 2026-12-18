import {createDivineCinematics} from './divine-cinematics.mjs?v=brooklyn-lmun-glyph-sound-20261217';
import {createFrontWardVisual} from './ward-field.mjs?v=ward-impact-ripple-20261217';
import {DIVINE_WORDS} from './divine-words.mjs?v=brooklyn-lmun-glyph-sound-20261217';
import {AMAX_DONOR,LMUN_WRAP_RELEASE} from './carter-spell-motion.mjs?v=brooklyn-ritual-shabti-mini-20261217';
const FIRE=DIVINE_WORDS.find(spell=>spell.id==='a-max');
export function createPracticeMageView(T,parent,{touch,readActor,voicePreview}){
 const layer=new T.Group();layer.name='Ensaios mágicos dos moradores';parent.add(layer);
 const wardLayer=new T.Group();layer.add(wardLayer);
 const ward=createFrontWardVisual({THREE:T,parent:wardLayer});
 let cinematic,marked,owner=null,last=0,launched=null,concealed=null;
 function mark(){
   if(marked)return marked;
   const c=document.createElement('canvas');c.width=128;c.height=96;const x=c.getContext('2d');
   x.font='48px "Noto Sans Egyptian Hieroglyphs",sans-serif';x.textAlign='center';x.shadowBlur=11;x.shadowColor=x.fillStyle='#ffcf76';x.fillText('𓉔𓆓',64,56);
   const map=new T.CanvasTexture(c);
   marked=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));marked.scale.set(.78,.58,1);layer.add(marked);return marked;
 }
 return {update(frame,name,dt,generation){
   if(!frame){layer.visible=false;ward.hide();cinematic?.update(dt,'inactive');owner=null;return;}
   cinematic??=createDivineCinematics({T,scene:layer,touch});
   if(owner!==generation){owner=generation;last=0;launched=concealed=null;cinematic.update(0,'inactive');}
   layer.visible=true;
   if(marked)marked.visible=false;
   const {cast,human,shabti,events,t}=frame,age=cast?t-cast.at:-1;
   const yaw=Math.atan2(shabti.x-human.x,shabti.z-human.z);
   if(frame.protected){
      const elapsed=Math.max(0,t-(events.findLast(e=>e.spell==='protection'&&e.type==='cast')?.time??t))*1000;
      wardLayer.position.set(human.x,human.y,human.z);ward.present(yaw,elapsed,Math.max(0,820-elapsed));
   }else ward.hide();
   for(const e of events){
      if(e.type==='hadi-mark'&&t-e.time<e.seconds){
         const m=mark();m.visible=true;m.position.set(e.mark.x,e.mark.y+.94,e.mark.z);
      }
      if(e.serial<=last)continue;
      last=e.serial;
      if(e.type==='cast'&&e.actor==='carter')voicePreview?.spell(e.spell,name,new T.Vector3(human.x,human.y+1.1,human.z));
      if(e.type==='melee-contact')voicePreview?.breath('recoil',name,new T.Vector3(human.x,human.y+1.1,human.z));
      if(e.type==='veil-change'&&!e.hidden){cinematic.veilAt(name,new T.Vector3(human.x,human.y,human.z),'training');}
   }
   if(cast?.spell==='l-mun'&&age>=LMUN_WRAP_RELEASE&&concealed!==cast){
      concealed=cast;cinematic.veilAt(name,new T.Vector3(human.x,human.y,human.z),'training');
   }
   if(cast?.spell==='a-max'&&age>=AMAX_DONOR.release&&age<cast.impact&&launched!==cast){
      launched=cast;let hand=null;
      readActor(name)?.traverse(b=>{if(b.isBone&&/^(mixamorig)?(?:lefthand|lhand)$/.test(b.name.toLowerCase().replace(/[^a-z]/g,'')))hand=b;});
      const origin=hand?hand.getWorldPosition(new T.Vector3()):new T.Vector3(human.x,human.y+1.12,human.z);
      const end=new T.Vector3(shabti.x,shabti.y+1.1,shabti.z);
      cinematic.start(FIRE,{origin,end,forward:end.clone().sub(origin).normalize(),base:end.clone().add(new T.Vector3(0,-.5,0)),
         zone:'training',targetKind:'duel',flightTime:Math.max(.04,cast.impact-age)});
   }
   cinematic.update(dt,'training');
 }};
}
