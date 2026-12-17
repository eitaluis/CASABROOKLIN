import {CARTER_SPELL_MOTIONS} from './carter-spell-motion.mjs?v=amax-upright-free-flight-20261217';
import {AMAX_RANGE,AMAX_BURN,amaxFlight,createAmaxTimeline,makeFireSurfacePicker} from './amax-fire.mjs?v=amax-upright-free-flight-20261217';
import {createDivineCinematics} from "./divine-cinematics.mjs?v=amax-upright-free-flight-20261217";
// Original procedural presentation; documented textual references in docs/DIVINE-WORDS.md.
export const DIVINE_WORDS=Object.freeze([
  ['a-max','A’MAX','Queimar',17,AMAX_RANGE,'ember',0xff8946,'Arremessa uma bola de fogo. Objetos compatíveis podem pegar fogo.'],
  ['hah-ri','HAH-RI','Silenciar',13,8,'still',0xb9dbfd,'Imobiliza um shabti por pouco tempo.'],
  ['ha-tep','HA-TEP','Pacificar',12,7,'peace',0xffd9a0,'Desarma a intenção de atacar, sem prender as pernas.'],
  ['heqat','HEQAT','Convocar',5,0,'staff',0xffd48c,'Traz às mãos o cajado guardado.'],
  ['l-mun','L’MUN','Ocultar',14,0,'veil',0xa68be4,'Quebra a perseguição por instantes; atacar desfaz o véu.'],
  ['w-peh','W’PEH','Abrir',8,7,'opening',0x8ae8df,'Abre fechaduras encantadas e as portas de vidro do terraço.'],
  ['tas','TAS','Atar',16,9,'bind',0xffcb69,'Laços prendem os pés de um shabti; ainda pode golpear ao alcance.'],
  ['ha-wi','HA-WI','Golpear',19,10,'strike',0x83caff,'Um golpe à distância abre a guarda e causa dano.'],
  ['khefa','KHEFA','Punho de Hórus',25,4.4,'fist',0x8be5ff,'Punho de energia de curto alcance: golpe forte.'],
  ['tyet','TYET','Nó de Ísis',22,0,'knot',0xf4aaff,'Um selo no chão protege contra investidas dos shabtis.']
].map(([id,name,short,cost,range,mode,color,blurb])=>Object.freeze({id,name,short,cost,range,mode,color,blurb})));
const aimed=(THREE,c,p,r,min=.61)=>{
  const d=p.clone().sub(c.position), dy=d.y;
  d.y=0;
  return d.length()<=r && Math.abs(dy)<2.4 && d.lengthSq()>.08 && d.normalize().dot(c.forward)>=min;
};
export function createDivineWords({THREE,scene,camera,touch,readCaster,interactables,colliders,lineClear,training,inventory,blocked,canSpend,spend,toast,gesture,onDamage,fireRoot,fireProps,actorFireTargets=()=>[],handOrigin,beginAmaxMotion,stopAmaxMotion,amaxBlocked=()=>false}){
  const zoneStore=new Map(), clock=new Map();
  const cinematics=createDivineCinematics({T:THREE,scene,camera,touch});
  const firePick=makeFireSurfacePicker(THREE,fireRoot);
  const fire=createAmaxTimeline({zoneOf:()=>readCaster().zone,impact:s=>fireImpact(s),
    burn:(k,t,visible,dt)=>cinematics.fire(k,t.follow(),visible,dt),
    endBurn:k=>cinematics.clearFire(k)});
  let pendingAmax=null;
  const geo=new THREE.TorusGeometry(.55,.023,6,38);
  const gold=new THREE.MeshStandardMaterial({color:0x90684c,roughness:.88});
  const paper=new THREE.MeshStandardMaterial({color:0xceaa74,roughness:.9});
  let veil=0, hold=0, ward=null, lastCast=null;
  const emissive=(color,opacity=.92)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
  function point(p,x,y,z){return p.clone().add(new THREE.Vector3(x,y,z));}
  function installZone(zone,root,positions){
    if(zoneStore.has(zone))return;
    const [bx,by,bz]=positions.beacon,[cx,cy,cz]=positions.cache;
    const group=new THREE.Group();group.name='Objetos do Grimório';root.add(group);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.39,.27,.29,8),gold);
    base.position.set(bx,by+.145,bz);group.add(base);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.33,.055,5,18),gold);
    rim.rotation.x=Math.PI/2;rim.position.set(bx,by+.3,bz);group.add(rim);
    const cacheRoot=new THREE.Group();cacheRoot.position.set(cx,cy,cz);group.add(cacheRoot);
    const trunk=new THREE.Mesh(new THREE.BoxGeometry(.78,.39,.50),gold);trunk.position.y=.2;cacheRoot.add(trunk);
    const hinge=new THREE.Group();hinge.position.set(0,.4,-.23);cacheRoot.add(hinge);
    const lid=new THREE.Mesh(new THREE.BoxGeometry(.80,.10,.51),paper);lid.position.z=.24;hinge.add(lid);
    const seal=new THREE.Mesh(new THREE.OctahedronGeometry(.101),emissive(0x75d4c5));seal.position.set(0,.34,.27);cacheRoot.add(seal);
    const scroll=new THREE.Mesh(new THREE.CylinderGeometry(.063,.063,.44,7),paper);
    scroll.rotation.z=Math.PI/2;scroll.position.set(0,.46,.05);scroll.visible=false;cacheRoot.add(scroll);
    const state={group,beacon:new THREE.Vector3(bx,by,bz),cache:new THREE.Vector3(cx,cy,cz),hinge,seal,scroll,opened:false,lit:0,sentinel:null};
    zoneStore.set(zone,state);
    interactables.push(
      {kind:'word-brazier',zone,position:state.beacon,radius:2.35,isAvailable:()=>readCaster().zone===zone,description:'Braseiro de prática · use A’MAX pelo Grimório.'},
      {kind:'word-cache',zone,position:state.cache,radius:2.25,isAvailable:()=>readCaster().zone===zone,description:'Fecho de prática · escolha W’PEH no Grimório.'});
    if(positions.sentinel){
      const [x,y,z]=positions.sentinel,home=new THREE.Vector3(x,y,z);
      const model=claySentinel();model.position.copy(home);model.visible=false;group.add(model);
      const pad=new THREE.Mesh(geo,emissive(0xc0a37c,.6));pad.rotation.x=-Math.PI/2;pad.position.copy(point(home,0,.035,0));pad.scale.setScalar(1.28);group.add(pad);
      const sentinel=state.sentinel={kind:'word-sentinel',model,home,zone,health:3,awake:false,hush:0,peace:0,bind:0,hit:0,ember:0,attack:0,windup:0};
      interactables.push({kind:'word-wake',zone,position:home,radius:2.4,isAvailable:()=>readCaster().zone===zone&&!sentinel.awake,
        prompt:'E / INTERAGIR · despertar o shabti de prática',onInteract(){
          if(sentinel.awake)return;
          Object.assign(sentinel,{health:3,awake:true,hush:0,peace:0,bind:0,hit:0,ember:0,attack:.7,windup:0});
          model.position.copy(home);model.visible=true;return 'O shabti de prática desperta. Abra o Grimório (B).';
        }});
    }
  }
  function claySentinel(){
    const g=new THREE.Group();g.name='Shabti de prática independente';
    const clay=new THREE.MeshStandardMaterial({color:0x9b674c,roughness:.95});
    const belt=new THREE.MeshStandardMaterial({color:0x385b54,roughness:.93});
    const glow=new THREE.MeshBasicMaterial({color:0xdbbd73});
    const simple=(shape,mat,x,y,z,parent=g)=>{
      const m=new THREE.Mesh(shape,mat);m.position.set(x,y,z);parent.add(m);return m;
    };
    simple(new THREE.CylinderGeometry(.29,.23,.68,7),clay,0,.91,0);
    simple(new THREE.CylinderGeometry(.25,.28,.14,8),belt,0,.62,0);
    simple(new THREE.SphereGeometry(.222,9,6),clay,0,1.40,.01).scale.set(.83,1.21,.85);
    simple(new THREE.CylinderGeometry(.13,.24,.26,8),belt,0,1.57,-.028);
    simple(new THREE.SphereGeometry(.026,5,4),glow,-.068,1.44,.18);
    simple(new THREE.SphereGeometry(.026,5,4),glow,.068,1.44,.18);
    const arms=[], legs=[];
    for(const sign of [-1,1]){
      const arm=new THREE.Group();arm.position.set(sign*.29,1.16,0);g.add(arm);
      simple(new THREE.CapsuleGeometry(.085,.4,2,6),clay,sign*.04,-.21,0,arm);arms.push(arm);
      const leg=new THREE.Group();leg.position.set(sign*.14,.59,0);g.add(leg);
      simple(new THREE.CapsuleGeometry(.091,.30,2,6),clay,0,-.22,0,leg);
      simple(new THREE.BoxGeometry(.20,.11,.34),belt,0,-.51,.07,leg);legs.push(leg);
      if(sign>0){const rod=simple(new THREE.CylinderGeometry(.045,.048,.77,7),belt,.08,-.39,.18,arm);rod.rotation.x=.58;}
    }
    g.userData.legs=legs;g.userData.arms=arms;
    return g;
  }
  function clear(c,p,ignore=null){
    return lineClear(c.position,p,ignore?colliders.filter(x=>x!==ignore):colliders);
  }
  function resolve(spec,c){
    const z=zoneStore.get(c.zone);
    if(spec.mode==='staff')return inventory.canWordSummon()?{kind:'self',position:c.position}:null;
    if(spec.mode==='veil')return veil<=0?{kind:'self',position:c.position}:null;
    if(spec.mode==='knot')return !ward?{kind:'self',position:c.position}:null;
    if(spec.mode==='opening'){
      if(z&&!z.opened&&aimed(THREE,c,z.cache,spec.range)&&clear(c,z.cache))return {kind:'cache',z,position:z.cache};
      if(c.zone==='hall'){
        const door=interactables.find(item=>item.kind==='hall-terrace-door'&&item.prompt?.().startsWith('Abrir'));
        if(door&&aimed(THREE,c,door.position,spec.range,.68)&&clear(c,door.position,door.wordCollider))return {kind:'door',door,position:door.position};
      }
      return null;
    }
    const targets=training.getLeopardTargets(c).map(t=>({...t,kind:'lesson'}));
    const can=z?.sentinel;
    if(can?.awake)targets.push({kind:'word-sentinel',state:can,position:can.model.position});
    const target=targets.filter(t=>!(['strike','fist'].includes(spec.mode) && t.kind==='lesson' && t.state.hitAt>.02))
      .filter(t=>aimed(THREE,c,t.position,spec.range)&&clear(c,t.position,t.state.collider))
      .sort((a,b)=>a.position.distanceToSquared(c.position)-b.position.distanceToSquared(c.position))[0];
    if(target)return target;
    return null;
  }
  function magicEffect(spec,c,target){
    const base=target.position.clone(),origin=point(c.position,0,1.27,0).addScaledVector(c.forward,.55);
    const end=target.kind==='self'?point(c.position,0,spec.mode==='knot'?.10:1.30,0)
      :point(target.position,0,['ember','opening'].includes(spec.mode)?.36:.78,0);
    cinematics.start(spec,{origin,end,forward:c.forward.clone(),base,zone:c.zone,targetKind:target.kind});
  }
  function fireOrigin(c){return handOrigin?.('Right') ?? point(c.position,0,1.27,0).addScaledVector(c.forward,.55);}
  function shootFire(spec,c){
    const origin=fireOrigin(c), direction=c.aim?.clone()??c.forward.clone();
    const zone=c.zone,z=zoneStore.get(zone);
    const targets=training.getLeopardTargets(c).map(t=>({...t,kind:'lesson',
      key:t.state,alive:()=>t.state.active,follow:()=>point(t.position,0,.35,0)}));
    if(z?.sentinel?.awake){
      const s=z.sentinel;
      targets.push({state:s,kind:'word-sentinel',position:s.model.position,key:s,alive:()=>s.awake,follow:()=>point(s.model.position,0,.35,0)});
    }
    if(z)targets.push({kind:'beacon',position:z.beacon,z});
    targets.push(...(fireProps?.(zone)??[]),...actorFireTargets(zone));
    // Controlled aim assist; its reach tapers at distance and cannot penetrate walls.
    const sight=firePick(origin,direction,spec.range);
    const blocker=sight?.point.distanceTo(origin)??spec.range;
    const equipped=targets.map(t=>{
      const end=t.aim?.()??point(t.position,0,t.kind==='beacon'?.35:1,0);
      const vec=end.clone().sub(origin), along=vec.dot(direction);
      return {t,end,along,error:vec.addScaledVector(direction,-along).length()};
    }).filter(({t,along,error})=>along>.07&&along<=spec.range&&along<=blocker+(t.hitRadius??.56)&&
      error<=(t.hitRadius??.55)+along*.035 && clear(c,t.position,t.collider??t.state?.collider))
      .sort((a,b)=>a.along-b.along||a.error-b.error)[0];
    const target=equipped?.t??(sight&&!sight.solid?{...sight,kind:'surface',zone}:null);
    const end=equipped?.end??sight?.point??origin.clone().addScaledVector(direction,spec.range);
    const duration=amaxFlight(end.distanceTo(origin));
    fire.launch({target,zone,duration,forward:c.forward.clone(),end});
    cinematics.start(spec,{origin,end,forward:direction,base:end.clone().setY(end.y-.55),zone,targetKind:target?.kind??(sight?.solid?'solid':'miss'),flightTime:duration});
  }
  function fireImpact({target:t,zone,forward,end}){
    if(!t||t.alive?.()===false){toast('A’MAX · bola de fogo lançada.');return;}
    if(['lesson','word-sentinel','actor'].includes(t.kind)&&t.follow().distanceTo(end)>1.48){
      toast('A’MAX · o alvo desviou da bola de fogo.');return;
    }
    if(t.kind==='beacon'){t.z.lit=14;toast('A’MAX! O braseiro se acende.');return;}
    let message=t.kind==='lesson'||t.kind==='word-sentinel'
      ?targetImpact({mode:'ember'},t,{forward})
      :t.onFire?.();
    fire.ignite({...t,zone},AMAX_BURN);
    toast('A’MAX! '+(message ?? 'O alvo fica em chamas por instantes.'));
  }
  function sentinelDamage(s,damage){
    s.health-=damage;s.hit=.5;s.windup=0;
    if(s.health<=0){s.awake=false;s.model.visible=false;return 'O shabti de prática desaba. Pode despertar outro no selo.';}
    return 'A faiança estala, mas o shabti segue inteiro.';
  }
  function targetImpact(spec,target,c){
    const {state:s}=target,mode=spec.mode;
    const values={ember:2.15,still:2.6,peace:4.1,bind:3.5};
    if(target.kind==='lesson')return training.applyDivineWord(s,mode,c.forward,values[mode]);
    if(!s.awake)return null;
    if(mode==='ember'){s.ember=values.ember;s.hit=.5;s.windup=0;return 'A faiança ficou em brasa.';}
    if(mode==='still'){s.hush=values.still;s.windup=0;return 'O shabti parou por instantes.';}
    if(mode==='peace'){s.peace=values.peace;s.windup=0;return 'O shabti abaixa a guarda.';}
    if(mode==='bind'){s.bind=values.bind;return 'Laços luminosos prenderam os pés do shabti.';}
    return sentinelDamage(s,mode==='fist'?2:1);
  }
  function cast(id){
    const spec=DIVINE_WORDS.find(s=>s.id===id),c=readCaster();
    const fail=message=>({ok:false,message});
    if(!spec)return fail('Feitiço não encontrado.');
    if(blocked())return fail('O Grimório não está disponível nesse movimento.');
    if(hold>0||pendingAmax||clock.has(id))return fail('Aguarde um instante para conjurar novamente.');
    if(spec.mode==='ember'){
      if(amaxBlocked())return fail('Aguarde a ação de Carter terminar para conjurar.');
      if(!canSpend(spec.cost))return fail(`Energia insuficiente. ${spec.name} custa ${spec.cost}.`);
      beginAmaxMotion?.();pendingAmax={spec,zone:c.zone,left:CARTER_SPELL_MOTIONS.ember.release};
      return {ok:true,message:'Preparando A’MAX…'};
    }
    const target=resolve(spec,c);
    if(!target)return fail(spec.range?'Aponte para um alvo válido, livre e dentro do alcance.':'O efeito já está ativo ou o cajado não pode ser convocado agora.');
    if(!canSpend(spec.cost))return fail(`Energia insuficiente. ${spec.name} custa ${spec.cost}.`);
    if(!spend(spec.cost))return fail('Energia insuficiente.');
    gesture?.();hold=.42;clock.set(id,spec.mode==='knot'?7:1.35);lastCast=id;
    if(spec.mode!=='veil')veil=0;
    magicEffect(spec,c,target);
    let message;
    if(target.kind==='beacon'){target.z.lit=14;message='O braseiro se acende.';}
    else if(target.kind==='cache'){Object.assign(target.z,{opened:true});message='O fecho cedeu. Um pergaminho está à vista.';}
    else if(target.kind==='door'){message=target.door.onInteract(c.position);}
    else if(spec.mode==='staff'){inventory.equip('staff');message='Carter convoca o cajado guardado.';}
    else if(spec.mode==='veil'){veil=4;message='Os shabtis perdem Carter de vista por alguns segundos.';}
    else if(spec.mode==='knot'){
      cinematics.wardAt(c.position,c.zone);
      ward={until:5,zone:c.zone,position:c.position.clone()};message='O Nó de Ísis protege o círculo por cinco segundos.';
    }else message=targetImpact(spec,target,c);
    return {ok:true,message:`${spec.name}! ${message??spec.short}`};
  }
  function cancelAmax(){
    if(!pendingAmax)return false;
    pendingAmax=null;stopAmaxMotion?.();return true;
  }
  function insideWard(c,p){
    if(!ward||ward.zone!==c.zone)return false;
    return p.distanceToSquared(ward.position)<2.55*2.55;
  }
  function update(dt){
    if(!(dt>0))return;
    dt=Math.min(.15,dt);
    const c=readCaster();
    cinematics.update(dt,c.zone);
    hold=Math.max(0,hold-dt);veil=Math.max(0,veil-dt);
    for(const [k,time] of clock){if(time<=dt)clock.delete(k);else clock.set(k,time-dt);}
    fire.update(dt);
    if(pendingAmax){
      const cast=pendingAmax;
      if(c.zone!==cast.zone||blocked()||amaxBlocked()){cancelAmax();toast('Conjuração interrompida.');}
      else if((cast.left-=dt)<=1e-7){
        pendingAmax=null;
        if(spend(cast.spec.cost)){veil=0;hold=.25;clock.set(cast.spec.id,1.35);lastCast=cast.spec.id;shootFire(cast.spec,c);}
        else{stopAmaxMotion?.();toast('Energia insuficiente para concluir A’MAX.');}
      }
    }
    if(ward){
      ward.until-=dt;
      if(ward.until<=0||ward.zone!==c.zone){cinematics.clearWard();ward=null;}
    }
    for(const [zone,z] of zoneStore){
      const active=zone===c.zone;
      z.group.visible=active;
      z.lit=Math.max(0,z.lit-dt);cinematics.fire(zone,z.beacon,active&&z.lit>0,dt);
      if(z.opened){z.hinge.rotation.x=Math.max(-1.04,z.hinge.rotation.x-2.1*dt);z.seal.visible=false;z.scroll.visible=true;}
      const s=z.sentinel;
      if(!active||!s?.awake){if(s?.awake)s.windup=0;continue;}
      for(const timer of ['hush','peace','bind','hit','attack'])s[timer]=Math.max(0,s[timer]-dt);
      if(s.ember>0){s.ember=Math.max(0,s.ember-dt);if(s.ember===0)toast(sentinelDamage(s,1));}
      if(!s.awake)continue;
      const p=s.model.position;
      const to=c.position.clone().sub(p).setY(0),d=to.length(),height=Math.abs(c.position.y-p.y);
      const armed=d<11&&height<1.7&&veil<=0&&!insideWard(c,p)&&clear(c,p);
      const steps=armed&&d>1.45&&s.hush===0&&s.bind===0&&s.hit===0 && d>1e-4;
      if(steps){
        const next=p.clone().addScaledVector(to.normalize(),Math.min(dt*1.25,d-1.42));
        if(next.distanceToSquared(s.home)<=7.5**2 && !colliders.some(b=>next.x+.32>b.minX&&next.x-.32<b.maxX&&next.z+.32>b.minZ&&next.z-.32<b.maxZ&&next.y+1.5>b.minY&&next.y+.10<b.maxY))p.copy(next);
        s.model.rotation.y=Math.atan2(to.x,to.z);
      }
      const gait=steps?Math.sin(performance.now()*.012)*.53:0;
      s.model.userData.legs[0].rotation.x=gait;s.model.userData.legs[1].rotation.x=-gait;
      if(armed&&s.hush===0&&s.peace===0&&s.hit===0&&d<=1.9&&!insideWard(c,c.position)){
        s.model.rotation.y=Math.atan2(to.x,to.z);
        if(s.attack===0)s.windup+=dt;
        if(s.windup>=.65){onDamage?.(8,p);s.attack=1.4;s.windup=0;}
      }else s.windup=0;
      s.model.userData.arms[1].rotation.x=-s.windup*2.1-gait;
      s.model.rotation.z=s.hit>0?Math.sin((.5-s.hit)*6)*.23:0;
    }
  }
  return {installZone,cast,update,cancelAmax,breakVeil:()=>{veil=0;},veiled:()=>veil>0,
    sanctuary:p=>insideWard(readCaster(),p),
    status:()=>({lastCast,cast:pendingAmax?{id:pendingAmax.spec.id,left:pendingAmax.left}:null,fire:fire.status(),veil,vfx:cinematics.status(),ward:ward?.until??0,zones:[...zoneStore].map(([zone,s])=>({zone,lit:s.lit,opened:s.opened,sentinel:s.sentinel?{awake:s.sentinel.awake,hp:s.sentinel.health,position:s.sentinel.model.position.toArray(),hush:s.sentinel.hush,peace:s.sentinel.peace,bind:s.sentinel.bind}:null}))})};
}
