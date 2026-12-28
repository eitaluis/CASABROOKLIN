import {createAmaxFireGlyph} from './amax-fire-glyph.mjs?v=approved-20261227-01';
import {HI_NEHM} from './hi-nehm.js?v=approved-20261227-01';
import {AMAX_DONOR,CARTER_SPELL_MOTIONS} from './carter-spell-motion.mjs?v=approved-20261227-01';
import {AMAX_RANGE,AMAX_BURN,amaxFlight,createAmaxTimeline,makeFireSurfacePicker,chooseAmaxChest,amaxLane,amaxSegmentClear} from './amax-fire.mjs?v=approved-20261227-01';
import {createDivineCinematics} from "./divine-cinematics.mjs?v=solo-recovery-dec28";
// Original procedural presentation; documented textual references in docs/DIVINE-WORDS.md.
export const DIVINE_WORDS=Object.freeze([
  ['a-max','A’MAX','Queimar',17,AMAX_RANGE,'ember',0xff8946,'Arremessa uma bola de fogo. Objetos compatíveis podem pegar fogo.'],
  ['hah-ri','HAH-RI','Silenciar',13,8,'still',0xb9dbfd,'Imobiliza um shabti por pouco tempo.'],
  ['ha-tep','HA-TEP','Pacificar',12,7,'peace',0xffd9a0,'Desarma a intenção de atacar, sem prender as pernas.'],
  ['hi-nehm','HI-NEHM','Recompor',HI_NEHM.cost,HI_NEHM.range,'repair',0xffd48c,'Reúne fragmentos de shabtis e objetos quebráveis.'],
  ['l-mun','L’MUN','Ocultar',14,0,'veil',0xa68be4,'Oculta Carter por até 10 segundos; atacar desfaz o véu.'],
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
export function createDivineWords({THREE,scene,camera,touch,playerName='Carter',readCaster,interactables,colliders,lineClear,training,inventory,blocked,canSpend,spend,toast,onDamage,fireRoot,fireProps,repairProps,actorFireTargets=()=>[],handOrigin,staffMuzzle,beginSpellMotion,readSpellMotion,stopSpellMotion,amaxBlocked=()=>false,onAmaxAudio,onSpellAudio,onVeilSound,stealth,onSpellResidue}){
  const zoneStore=new Map(), clock=new Map();
  const cinematics=createDivineCinematics({T:THREE,scene,camera,touch});
  const castingGlyph=createAmaxFireGlyph({THREE,scene});
  const firePick=makeFireSurfacePicker(THREE,fireRoot);
  const fire=createAmaxTimeline({zoneOf:()=>readCaster().zone,impact:s=>fireImpact(s),
    burn:(k,t,visible,dt)=>cinematics.fire(k,t.chest?point(t.chest(),0,-.68,0):t.follow(),visible,dt),
    endBurn:k=>cinematics.clearFire(k)});
  let pendingCast=null,arenaVeilGlyph=false;
  const geo=new THREE.TorusGeometry(.55,.023,6,38);
  const gold=new THREE.MeshStandardMaterial({color:0x90684c,roughness:.88});
  const paper=new THREE.MeshStandardMaterial({color:0xceaa74,roughness:.9});
  let veil=0;
  const veiled=()=>stealth?stealth.isHidden('carter'):veil>0;
  const breakVeil=()=>stealth?stealth.reveal('carter'):(veil=0);
  let hold=0, ward=null, lastCast=null;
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
          Object.assign(sentinel,{health:3,awake:true,hush:0,peace:0,bind:0,hit:0,fireRecoil:false,ember:0,attack:.7,windup:0});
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
    if(spec.mode==='ember')return {kind:'fire-shot',position:c.position};
    if(spec.mode==='repair'){
      const rubble=[...(training.getHiNehmTargets?.(c)??[]),...(repairProps?.getHiNehmTargets(c)??[])].filter(t=>aimed(THREE,c,t.position,spec.range,.62)&&clear(c,t.position))
        .sort((a,b)=>a.position.distanceToSquared(c.position)-b.position.distanceToSquared(c.position))[0];
      return rubble?{...rubble,kind:'repair'}:null;
    }
    if(spec.mode==='staff')return inventory.canWordSummon()?{kind:'self',position:c.position}:null;
    if(spec.mode==='veil')return !(stealth?stealth.active('carter'):veiled())?{kind:'self',position:c.position}:null;
    if(spec.mode==='knot')return !ward?{kind:'self',position:c.position}:null;
    if(spec.mode==='opening'){
      if(z&&!z.opened&&aimed(THREE,c,z.cache,spec.range)&&clear(c,z.cache))return {kind:'cache',z,position:z.cache};
      if(c.zone==='hall'){
        const door=interactables.find(item=>item.kind==='hall-terrace-door'&&item.prompt?.().startsWith('Abrir'));
        if(door&&aimed(THREE,c,door.position,spec.range,.68)&&clear(c,door.position,door.wordCollider))return {kind:'door',door,position:door.position};
      }
      return null;
    }
    const staffTargeted=!CARTER_SPELL_MOTIONS[spec.mode]?.exact&&inventory.usesStaffChannel?.(spec.mode);
    const targets=training.getLeopardTargets(c).map(t=>({...t,kind:'lesson'}));
    const can=z?.sentinel;
    if(can?.awake)targets.push({kind:'word-sentinel',state:can,position:can.model.position});
    const target=targets.filter(t=>!(['strike','fist'].includes(spec.mode) && t.kind==='lesson' && t.state.hitAt>.02))
      .filter(t=>{
        if(!aimed(THREE,c,t.position,spec.range,staffTargeted?.93:.61)||!clear(c,t.position,t.state.collider))return false;
        if(!staffTargeted)return true;
        const offset=t.position.clone().sub(c.position).setY(0);
        const along=offset.dot(c.forward);
        return along>.3&&offset.addScaledVector(c.forward,-along).length()<.65;
      })
      .sort((a,b)=>a.position.distanceToSquared(c.position)-b.position.distanceToSquared(c.position))[0];
    if(target)return target;
    return null;
  }
  function magicEffect(spec,c,target){
    const base=target.position.clone(),source=spellSource(spec,c),origin=source.origin;
    const end=target.kind==='self'?point(c.position,0,spec.mode==='knot'?.10:1.30,0)
      :point(target.position,0,['ember','opening'].includes(spec.mode)?.36:.78,0);
    cinematics.start(spec,{origin,end,forward:source.staff?source.direction:c.forward.clone(),base,zone:c.zone,targetKind:target.kind});
  }
  function fireOrigin(c,side='Right'){return handOrigin?.(side) ?? point(c.position,0,1.32,0).addScaledVector(c.forward,.54);}
  function spellSource(spec,c){
    const pose=readSpellMotion?.();
    if(spec?.mode==='ember'&&pose?.mode==='ember'&&pose.staff)
      return staffMuzzle?.('ember')??null;
    if(CARTER_SPELL_MOTIONS[spec?.mode]?.exact)return {origin:fireOrigin(c,AMAX_DONOR.side),direction:c.forward.clone().setY(0).normalize()};
    return staffMuzzle?.(spec?.mode)??{origin:fireOrigin(c),direction:c.forward.clone().setY(0).normalize()};
  }
  function shootFire(spec,c,muzzle){
    const {origin,direction}=muzzle;
    const zone=c.zone,z=zoneStore.get(zone);
    const actorTargets=training.getLeopardTargets(c).map(t=>({...t,kind:'lesson',
      key:t.state,alive:()=>t.state.active,chest:()=>point(t.state.group?.position??t.position,0,1.18*(t.state.fullScale??1),0)}));
    if(z?.sentinel?.awake){
      const s=z.sentinel;
      actorTargets.push({state:s,kind:'word-sentinel',position:s.model.position,key:s,alive:()=>s.awake,chest:()=>point(s.model.position,0,1.08,0)});
    }
    actorTargets.push(...actorFireTargets(zone));
    const sight=firePick(origin,direction,spec.range);
    const blocker=sight?.point.distanceTo(origin)??spec.range;
    const snap=chooseAmaxChest({origin,direction,range:spec.range,targets:actorTargets,
      clear:(t,chest,distance)=>{
        const {along,error}=amaxLane(origin,direction,chest);
        if(along<=.12||error>(t.hitRadius??.52)||sight?.solid&&along>blocker+.06)return false;
        // The true projectile remains level. Check static envelopes along
        // that exact lane, not a diagonal to the center of the hurt area:
        // a padded bench box may contain the chest while the shot clears it.
        const laneEnd=origin.clone().addScaledVector(direction,along);
        if(!amaxSegmentClear(origin,laneEnd,colliders,t.collider??t.state?.collider))return false;
        const probe=firePick(origin,chest.clone().sub(origin).normalize(),distance);
        return !probe||(!probe.solid&&probe.point.distanceTo(chest)<.57);
      }});
    const props=[...(fireProps?.(zone)??[]),...(z?[{kind:'beacon',position:z.beacon,z}]:[])];
    const equipped=!snap?props.map(t=>{
      const end=t.aim?.()??point(t.position,0,.35,0);
      const vec=end.clone().sub(origin),along=vec.dot(direction);
      return {t,end,along,error:vec.addScaledVector(direction,-along).length()};
    }).filter(({t,along,error})=>along>.07&&along<=spec.range&&along<=blocker+(sight?.solid?.05:(t.hitRadius??.56))&&
      error<=(t.hitRadius??.55)+along*.035&&clear(c,t.position,t.collider))
      .sort((a,b)=>a.along-b.along||a.error-b.error)[0]:null;
    const target=snap?.target??equipped?.t??(sight&&!sight.solid?{...sight,kind:'surface',zone}:null);
    const contact=snap?.chest??equipped?.end??sight?.point;
    const travel=contact?Math.max(.16,contact.clone().sub(origin).dot(direction)):spec.range;
    const end=origin.clone().addScaledVector(direction,Math.min(travel,spec.range));
    const duration=amaxFlight(end.distanceTo(origin));
    fire.launch({target,zone,duration,forward:c.forward.clone(),end,origin,actorContactOnly:!!snap,solidHit:!target&&Boolean(sight?.solid),solidSurface:!target&&sight?.solid?sight:null});
    onAmaxAudio?.('release',origin);
    cinematics.unityAmax.launch('explore',origin,end,zone,duration);
  }
  function fireImpact({target:t,zone,forward,end,origin,actorContactOnly,solidHit,solidSurface}){
    if(!t||t.alive?.()===false){
      // A genuine stationary solid contact, not a projected floor mark or a door
      // that moved out of the flight lane between release and impact.
      const probe=solidHit&&solidSurface&&origin?firePick(origin,end.clone().sub(origin).normalize(),origin.distanceTo(end)+.22):null;
      const hit=Boolean(probe?.solid&&probe.mesh===solidSurface.mesh&&probe.surfacePoint.distanceTo(solidSurface.surfacePoint)<.20);
      cinematics.unityAmax.resolve('explore',hit?'solid':'miss',end,zone);
      if(hit){onAmaxAudio?.('impact',end);onSpellResidue?.({point:end,zone,spell:'a-max',kind:'solid',
        surface:{mesh:probe.mesh,point:probe.surfacePoint,normal:probe.normal}});}
      toast('A’MAX · bola de fogo lançada.');return;
    }
    if(actorContactOnly){
      const close=t.chest().distanceTo(end)<.75;
      const probe=origin&&firePick(origin,end.clone().sub(origin).normalize(),origin.distanceTo(end));
      if(!close||probe?.solid||origin&&!amaxSegmentClear(origin,end,colliders,t.collider??t.state?.collider)){
        cinematics.unityAmax.resolve('explore','miss',end,zone);toast('A’MAX · o alvo saiu da trajetória.');return;
      }
    }
    cinematics.unityAmax.resolve('explore','hit',end,zone);
    onSpellResidue?.({point:end,zone,spell:'a-max',follow:t.chest,groundContact:!!actorContactOnly});
    onAmaxAudio?.('impact',end);
    if(t.kind==='beacon'){t.z.lit=14;toast('A’MAX! O braseiro se acende.');return;}
    const message=t.kind==='lesson'||t.kind==='word-sentinel'?targetImpact({mode:'ember'},t,{forward}):t.onFire?.();
    fire.ignite({...t,zone},AMAX_BURN);
    toast('A’MAX! '+(message??'O alvo fica em chamas por instantes.'));
  }
  function sentinelDamage(s,damage,react=true){
    s.health-=damage;if(react){s.hit=.5;s.windup=0;}
    if(s.health<=0){s.awake=false;s.model.visible=false;return 'O shabti de prática desaba. Pode despertar outro no selo.';}
    return 'A faiança estala, mas o shabti segue inteiro.';
  }
  function targetImpact(spec,target,c){
    const {state:s}=target,mode=spec.mode;
    const values={ember:2.15,still:2.6,peace:4.1,bind:3.5};
    if(target.kind==='lesson')return training.applyDivineWord(s,mode,c.forward,values[mode]);
    if(!s.awake)return null;
    if(mode==='ember'){s.ember=values.ember;s.hit=.5;s.fireRecoil=true;s.windup=0;return 'A faiança ficou em brasa.';}
    if(mode==='fist')onSpellAudio?.('punch',target.position);
    if(mode==='strike')onSpellAudio?.('impact',target.position);
    if(mode==='still'){s.hush=values.still;s.windup=0;return 'O shabti parou por instantes.';}
    if(mode==='peace'){s.peace=values.peace;s.windup=0;return 'O shabti abaixa a guarda.';}
    if(mode==='bind'){s.bind=values.bind;return 'Laços luminosos prenderam os pés do shabti.';}
    return sentinelDamage(s,mode==='fist'?2:1);
  }
  function prepareVeilCue(c,quiet=false){
    cinematics.startVeilGlyph(()=>{
      const now=readCaster();
      return fireOrigin(now,'Left').addScaledVector(now.forward,.17).add(new THREE.Vector3(0,.08,0));
    },c.zone);
    if(!quiet)onVeilSound?.(c.position);
  }
  function targetKey(t){return t?.state??t?.prop??t?.rubble??t?.door??t?.z??t?.kind;}
  function cast(id){
    const spec=DIVINE_WORDS.find(s=>s.id===id),c=readCaster();
    const fail=message=>({ok:false,message});
    if(!spec)return fail('Feitiço não encontrado.');
    if(blocked(id)||amaxBlocked())return fail('O Grimório não está disponível nesse movimento.');
    if(hold>0||pendingCast||clock.has(id))return fail('Aguarde um instante para conjurar novamente.');
    const target=resolve(spec,c);
    if(!target)return fail(spec.mode==='repair'?'Mire nos fragmentos de um shabti ou de um objeto quebrável, de perto e sem obstáculos.':(['still','peace','bind'].includes(spec.mode)?'Mire em um shabti ativo, à frente e sem obstáculos.':spec.range?'Aponte para um alvo válido, livre e dentro do alcance.':'O efeito já está ativo.'));
    if(!canSpend(spec.cost))return fail(`Energia insuficiente. ${spec.name} custa ${spec.cost}.`);
    const plan=CARTER_SPELL_MOTIONS[spec.mode];
    const needsStaff=spec.mode==='ember'&&inventory.equipped==='staff';
    if(needsStaff&&!inventory.usesStaffChannel?.('ember'))return fail('O cajado ainda não está pronto para conjurar.');
    const started=beginSpellMotion?.(spec.mode);
    if(plan.exact&&beginSpellMotion&&!started)return fail('Aguarde a animação de conjuração.');
    if(spec.mode==='veil'&&!started)return fail('L’MUN ainda está preparando o gesto.');
    pendingCast={spec,target,zone:c.zone,left:spec.mode==='veil'?(readSpellMotion?.()?.release??plan.release):plan.release,veilCued:false,needsStaff};
    if(spec.mode==='ember'){const source=spellSource(spec,c);if(source)onAmaxAudio?.('conjure',source.origin);cinematics.unityAmax.charge('explore',()=>spellSource(spec,readCaster())?.origin,c.zone,plan.release);}
    else if(spec.mode!=='veil')onSpellAudio?.('conjure',point(c.position,0,1.1,0));
    return {ok:true,message:`Preparando ${spec.name}…`};
  }
  function cancelAmax(){
    if(!pendingCast)return false;
    if(pendingCast.spec.mode==='veil')cinematics.endVeilGlyph();
    if(pendingCast.spec.mode==='ember')cinematics.unityAmax.cancel('explore');
    pendingCast=null;stopSpellMotion?.();castingGlyph.hide();return true;
  }
  function release(cast,c){
    const {spec}=cast,target=resolve(spec,c);
    if(!target||targetKey(target)!==targetKey(cast.target)||(target.kind==='repair'&&(target.rubble!==cast.target.rubble||target.version!==cast.target.version))){
      stopSpellMotion?.();toast('O alvo saiu do alcance da conjuração.');return;
    }
    if(spec.mode==='repair'){
      const result=target.prop ? repairProps?.applyHiNehm(target,c) : training.applyHiNehm?.(target);
      if(result?.ok){hold=.42;clock.set(spec.id,HI_NEHM.cooldown);lastCast=spec.id;onSpellAudio?.('release',target.position);}
      toast(result?.message??'Não foi possível remontar esses fragmentos.');return;
    }
    const muzzle=spellSource(spec,c);
    if(!muzzle||cast.needsStaff&&!muzzle.staff){stopSpellMotion?.();toast('O cajado deixou de estar disponível.');return;}
    if(muzzle.staff){
      const palm=fireOrigin(c), shaft=muzzle.origin.clone().sub(palm), len=shaft.length();
      if(len>.18&&firePick(palm,shaft.normalize(),len)?.solid){
        stopSpellMotion?.();toast('Afaste a ponta do cajado do obstáculo.');return;
      }
    }
    if(!spend(spec.cost)){stopSpellMotion?.();toast('Energia insuficiente para concluir.');return;}
    hold=spec.mode==='ember'?.25:.42;clock.set(spec.id,spec.mode==='knot'?7:1.35);lastCast=spec.id;
    if(['ember','strike','fist','bind','peace','still'].includes(spec.mode))breakVeil();
    if(spec.mode==='ember'){shootFire(spec,c,muzzle);return;}
    if(spec.mode!=='veil')onSpellAudio?.('release',spellSource(spec,c).origin);
    if(spec.mode!=='veil'||!stealth)magicEffect(spec,c,target);
    let message;
    if(target.kind==='cache'){Object.assign(target.z,{opened:true});message='O fecho cedeu. Um pergaminho está à vista.';}
    else if(target.kind==='door')message=target.door.onInteract(c.position);
    else if(spec.mode==='veil'){if(stealth)stealth.hide('carter');else veil=10;message=playerName+' fica sob o véu por até 10 segundos.';}
    else if(spec.mode==='knot'){
      cinematics.wardAt(c.position,c.zone);
      ward={until:5,zone:c.zone,position:c.position.clone()};message='O Nó de Ísis protege o círculo por cinco segundos.';
    }else message=targetImpact(spec,target,c);
    toast(`${spec.name}! ${message??spec.short}`);
  }
  function duelFire(phase,p){
    const spec=DIVINE_WORDS[0],c=readCaster();
    const actor=p.actor??(p.requiredStaff?'carter':p.origin?'npc':p.key==='carter-duel-chest'?'npc':'carter');
    const key='duel-'+actor,zone=p.zone??c.zone;
    // A supplied NPC socket may be temporarily unavailable; never silently
    // substitute Carter's palm, and never relocate another room's effect.
    const originFn=()=>typeof p.origin==='function'?p.origin():(p.requiredStaff?staffMuzzle?.('ember')?.origin:spellSource(spec,readCaster())?.origin);
    if(phase==='conjure'){
      const origin=originFn();if(origin)onAmaxAudio?.('conjure',origin);
      cinematics.unityAmax.charge(key,originFn,zone,p.duration??AMAX_DONOR.release);return;
    }
    if(phase==='launch'){
      const origin=originFn(),end=p.chest?.();
      if(!origin||!end){cinematics.unityAmax.cancel(key);return;}
      onAmaxAudio?.('release',origin);cinematics.unityAmax.launch(key,origin,end,zone,p.duration,p.wardContact);return;
    }
    if(phase==='cancel'){cinematics.unityAmax.cancel(key,p.forget===true);return;}
    if(phase==='miss'){cinematics.unityAmax.resolve(key,'miss',p.point,zone);return;}
    const pointOfImpact=p.point??p.chest?.();
    if(!pointOfImpact)return;
    if(phase==='impact'){
      cinematics.unityAmax.resolve(key,'hit',pointOfImpact,zone);
      onSpellResidue?.({point:pointOfImpact,zone,spell:'a-max',follow:p.chest,groundContact:true});
      onAmaxAudio?.('impact',pointOfImpact);
      if(p.chest&&p.alive)fire.ignite({key:p.key??'walt-duel-chest',kind:'actor',zone,chest:p.chest,alive:p.alive},2.25);
    }else if(phase==='blocked'){
      cinematics.unityAmax.resolve(key,'blocked',pointOfImpact,zone,p.normal);
      onAmaxAudio?.('impact',pointOfImpact);
    }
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
    if(pendingCast){
      const cast=pendingCast;
      if(c.zone!==cast.zone||blocked(cast.spec.id)||amaxBlocked()){cancelAmax();toast('Conjuração interrompida.');}
      else if(CARTER_SPELL_MOTIONS[cast.spec.mode]?.exact&&readSpellMotion){
        const motion=readSpellMotion();
        if(!motion?.exact||motion.mode!==cast.spec.mode){cancelAmax();toast('Conjuração interrompida.');}
        else if(motion.elapsed>=motion.release){pendingCast=null;release(cast,c);}
      }else if(cast.spec.mode==='veil'&&readSpellMotion){
        const pose=readSpellMotion();
        if(pose?.mode!=='veil'){cancelAmax();toast('Conjuração interrompida.');}
        else{
          cast.left=Math.max(0,pose.release-pose.elapsed);
          if(cast.left<=.22&&!cast.veilCued){cast.veilCued=true;prepareVeilCue(c);}
          if(cast.left<=1e-7){pendingCast=null;release(cast,c);}
        }
      }else{
        cast.left-=dt;
        if(cast.spec.mode==='veil'&&cast.left<=.22&&!cast.veilCued){cast.veilCued=true;prepareVeilCue(c);}
        if(cast.left<=1e-7){pendingCast=null;release(cast,c);}
      }
    }
    // Both the normal Grimoire and Carter's duel cast expose this
    // same living donor pose. Walt's fire uses a different animator.
    const pose=readSpellMotion?.();
    if(pose?.mode==='veil'&&pose.elapsed<pose.release&&!pendingCast){
      // Carter's formal engine owns timing, voice and acquisition; follow its
      // live pose only for the small physical hand cue, without another sound.
      if(!arenaVeilGlyph&&pose.elapsed>=pose.release-.22){arenaVeilGlyph=true;prepareVeilCue(c,true);}
    }else if(pose?.mode!=='veil'||pose.elapsed<.12)arenaVeilGlyph=false;
    const source=pose?.exact&&pose.mode==='ember'&&pose.elapsed<pose.release?spellSource(DIVINE_WORDS[0],c):null;
    if(source)castingGlyph.present(pose,source.origin,source.direction);
    else castingGlyph.hide();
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
      if(s.ember>0){s.ember=Math.max(0,s.ember-dt);if(s.ember===0)toast(sentinelDamage(s,1,false));}
      if(!s.awake)continue;
      const p=s.model.position;
      const to=c.position.clone().sub(p).setY(0),d=to.length(),height=Math.abs(c.position.y-p.y);
      const armed=d<11&&height<1.7&&!veiled()&&!insideWard(c,p)&&clear(c,p);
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
      const recoil=s.hit>0?Math.sin((.5-s.hit)*Math.PI/.5):0;
      s.model.rotation.z=recoil*.19;
      s.model.rotation.x=s.fireRecoil?recoil*-.24:0;
      if(s.fireRecoil&&s.hit===0)s.fireRecoil=false;
    }
  }
  function hitHorusFists(context,range){
    const spec={id:'khefa',mode:'fist',range};
    const target=resolve(spec,context);
    if(!target)return {ok:false};
    breakVeil();
    const message=targetImpact(spec,target,context);
    if(message)toast('KHEFA · '+message);
    return {ok:Boolean(message),message};
  }
  return {prepareAmax:()=>cinematics.unityAmax.prepare(),installZone,cast,update,cancelAmax,duelFire,amaxInFlight:()=>cinematics.unityAmax.flightActive(),breakVeil,veiled,hitHorusFists,
    prepare:(renderer,canWarm)=>cinematics.prepare(renderer,()=>!pendingCast&&hold<=0&&canWarm()),veilEffect:(actor,p,zone)=>cinematics.veilAt(actor,p,zone),
    sanctuary:p=>insideWard(readCaster(),p),
    status:()=>({lastCast,cast:pendingCast?{id:pendingCast.spec.id,left:pendingCast.left}:null,fire:fire.status(),veil:stealth?.left('carter')??veil,vfx:cinematics.status(),ward:ward?.until??0,zones:[...zoneStore].map(([zone,s])=>({zone,lit:s.lit,opened:s.opened,sentinel:s.sentinel?{awake:s.sentinel.awake,hp:s.sentinel.health,position:s.sentinel.model.position.toArray(),hush:s.sentinel.hush,fireRecoil:s.sentinel.fireRecoil&&s.sentinel.hit>0,peace:s.sentinel.peace,bind:s.sentinel.bind}:null}))})};
}
