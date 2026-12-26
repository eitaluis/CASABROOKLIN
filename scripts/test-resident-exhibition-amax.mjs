import assert from 'node:assert/strict';
import * as T from 'three';
import {createExhibitionAmaxBridge} from '../src/resident-exhibition-amax.mjs';
import {createUnityAmaxVfx} from '../src/amax-unity-vfx.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z),root=new T.Group();
const fx=createUnityAmaxVfx({T,root,camera:new T.PerspectiveCamera(),touch:true,
 textures:Object.fromEntries(['glow','spark','flame'].map(x=>[x,new T.Texture()])),
 loader:{load(url,done){const t=new T.Texture();done(t);return t;}}});
const models={Hana:new T.Group(),Rami:new T.Group()};
for(const [name,model] of Object.entries(models)){
 const prop=new T.Group(),tip=new T.Object3D();tip.name='NPC · Rune Staff · real tip';tip.position.set(.3,1.6,0);
 model.position.set(name==='Hana'?0:4,0,0);model.add(prop);prop.add(tip);
}
const assertVector=(actual,expect)=>assert(actual.distanceTo(expect)<1e-7);
const seen=[],burns=[];
const bridge=createExhibitionAmaxBridge({T,readActor:n=>models[n],onFire:(phase,p)=>{
 seen.push({phase,p});const key='duel-'+p.actor;assert.equal(p.zone,'training');
 if(phase==='conjure')fx.charge(key,p.origin,p.zone,p.duration);
 if(phase==='launch')fx.launch(key,p.origin(),p.chest(),p.zone,p.duration,p.wardContact);
 if(phase==='cancel')fx.cancel(key,p.forget);
 if(phase==='impact'){fx.resolve(key,'hit',p.point,p.zone);if(p.alive)burns.push(p);}
 if(phase==='blocked')fx.resolve(key,'blocked',p.point,p.zone,p.normal);
 if(phase==='miss')fx.resolve(key,'miss',p.point,p.zone);
}});
const s={phase:'exhibition',exhibitionSerial:1,names:['Hana','Rami'],duel:{phase:'active',now:0,recent:[],actors:{
 carter:{position:V(0,0,0),casting:'a-max',health:100},npc:{position:V(4,0,0),casting:null,health:100}
},rings:{carter:{center:V(0,0,0)},npc:{center:V(4,0,0)}},look:{carter:{forward:V(1,0,0)},npc:{forward:V(-1,0,0)}}}};
function ev(type,actor,extra={},dt=.05){
 s.duel.now+=dt;
 s.duel.recent.push({type,actor,spell:'a-max',at:s.duel.now,...extra});bridge.update(s,true);
 return seen.at(-1);
}
const fire=(id)=>root.getObjectByName('A’MAX · duel-exhib-'+s.exhibitionSerial+'-'+id);
let reply=ev('cast','carter');
assert.equal(reply.phase,'conjure');
assertVector(reply.p.origin(),V(.3,1.6,0));
models.Hana.position.x=.5;assertVector(reply.p.origin(),V(.8,1.6,0)); // actual held staff follows skeleton
models.Hana.visible=false;assert.equal(reply.p.origin(),null);models.Hana.visible=true;
const origin=V(.8,1.6,0),aim=V(4,1.12,0);
reply=ev('projectile-release','carter',{target:'npc',origin,point:aim,from:V(0,0,0),seconds:.5});
assert.equal(reply.phase,'launch');
models.Hana.position.x=3;models.Rami.position.x=5;
assertVector(reply.p.origin(),origin);assertVector(reply.p.chest(),aim); // fixed release, never live retarget
s.duel.actors.npc.protected=true;
assert(reply.p.wardContact().x<4);
reply=ev('blocked','carter',{target:'npc',source:V(0,0,0)});
assert.equal(reply.phase,'blocked');assert(reply.p.point.x<4);assertVector(reply.p.normal,V(-1,0,0));
fx.update(.1,'training');assert(fire('carter').getObjectByName('A’MAX · onda de impacto na parede').visible);assert(!fire('carter').getObjectByName('A’MAX · Unity explosion').visible);assert.equal(burns.length,0);
s.duel.actors.npc.casting='a-max';ev('cast','npc');
ev('projectile-release','npc',{target:'carter',origin:V(4.3,1.6,0),point:V(1,1.14,0),seconds:.5,from:V(4,0,0)});
reply=ev('circle-blocked','npc',{target:'carter',contact:V(1,0,0)});
assertVector(reply.p.point,V(1,1.12,0));assertVector(reply.p.normal,V(1,0,0));
ev('cast','npc');ev('projectile-release','npc',{target:'carter',origin:V(4.3,1.6,0),point:V(0,1.14,0),seconds:.5});
reply=ev('miss','npc',{target:'carter',reason:'evaded',point:V(0,1.14,0)});
assert.equal(reply.phase,'miss');fx.update(.1,'training');assert(!fire('npc').getObjectByName('A’MAX · Unity explosion').visible);assert.equal(burns.length,0);
s.duel.actors.npc.protected=false;
models.Hana.position.x=0;models.Rami.position.x=4;
ev('cast','carter');ev('projectile-release','carter',{target:'npc',origin:V(.3,1.6,0),point:aim,seconds:.5});
reply=ev('push','carter',{target:'npc',from:V(4,0,0),to:V(4.5,0,0)});
assert.equal(reply.phase,'impact');assert.equal(reply.p.key,'exhib-1-burn-Rami');assertVector(reply.p.point,aim);
fx.update(.1,'training');assert(fire('carter').getObjectByName('A’MAX · Unity explosion').visible);
assert(burns[0].alive());assertVector(burns[0].chest(),aim);
s.duel.actors.npc.position.x=4.5;assertVector(burns[0].chest(),V(4.5,1.12,0));
fx.charge('duel-carter',()=>V(9,1,9),'training'); // player pool remains independent
bridge.update(s,false);
assert.equal(burns[0].alive(),false);assert(!burns[0].chest());
assert(!fire('carter')&&!fire('npc'));assert(root.getObjectByName('A’MAX · duel-carter'));
const before=seen.length;bridge.update(s,true);assert.equal(seen.length,before,'offscreen stale events must not replay');
s.exhibitionSerial=2;
s.duel.recent=[];s.duel.actors.carter.casting='a-max';
models.Hana.getObjectByName('NPC · Rune Staff · real tip').parent.visible=false;
const old=seen.length;ev('cast','carter');assert.equal(seen.filter(e=>e.phase==='conjure').length,2+2); // no new charge, no Carter fallback
assert(seen.length>=old);models.Hana.getObjectByName('NPC · Rune Staff · real tip').parent.visible=true;
ev('projectile-release','carter',{target:'npc',point:aim,seconds:.5});assert(!fire('carter'),'missing authentic staff origin prevents launch');
ev('projectile-release','carter',{target:'npc',origin,point:aim,seconds:.5});assert(fire('carter'));
s.phase='returning';bridge.update(s,true);assert(!fire('carter'));
console.log('Exhibition Unity A’MAX: independent actor keys, real moving staff charge, frozen trajectory, physical gold ward/ring contact, real hit only burn, miss, stale event rejection and offscreen/session cleanup PASS.');
