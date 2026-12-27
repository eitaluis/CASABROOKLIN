// Decorative props only. Reuse approved room meshes, equipment and effects;
// never register any resident, score target, door, or walkable surface.
import { HI_NEHM } from './hi-nehm.js?v=approved-20261227-01';
const REPAIR_COST = HI_NEHM.cost;
const LIFT_COST = 10;
const LIFT_TIME = 2.7;
const REPAIR_TIME = 1.1;
const reach = 3.2;

export function createSpellProps({
  THREE, roomRoots, outdoors, zones, colliders, interactables, crateModels, readPlayer,
  lineClear, spendEnergy, canSpendEnergy, blocked, onMessage
}) {
  const built = new Set();
  const registry = new Map();
  const direction = new THREE.Vector3();
  let staged = [], active = [];
  const sm = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t));
  const intact = p => p.phase === 'intact' || p.phase === 'levitating';
  const repairable = p => p.phase === 'broken' || p.phase === 'burn-fragments' && p.elapsed >= .38;
  function collision(p, enabled) {
    if (!p.collider) return;
    const i = colliders.indexOf(p.collider);
    if (enabled && i < 0) colliders.push(p.collider);
    if (!enabled && i >= 0) colliders.splice(i, 1);
  }
  function occupied(p, player) {
    const b = p.collider;
    return b && player.zone === p.zone &&
      player.position.x + .42 > b.minX && player.position.x - .42 < b.maxX &&
      player.position.z + .42 > b.minZ && player.position.z - .42 < b.maxZ;
  }
  function clear(p, player, radius, aim) {
    if (!player || player.zone !== p.zone || blocked() || player.position.distanceTo(p.anchor) > radius) return false;
    if (aim) {
      direction.copy(p.anchor).sub(player.position).setY(0);
      if (direction.lengthSq() < .10 || direction.normalize().dot(player.forward) < .59) return false;
    }
    // Self-collision must not block the spell ray. Other furniture still occludes.
    return lineClear(player.position, p.center, p.collider ? colliders.filter(c => c !== p.collider) : colliders);
  }
  function add(zone, id, name, model, solid = false, fragmentParent=roomRoots[zone]) {
    if (!model || registry.has(id)) return;
    model.updateWorldMatrix(true,true);
    const bounds = new THREE.Box3().setFromObject(model);
    if (bounds.isEmpty()) return;
    const center = bounds.getCenter(new THREE.Vector3());
    const anchor = new THREE.Vector3(center.x, bounds.min.y, center.z);
    const size = bounds.getSize(new THREE.Vector3());
    const p = {
      id, zone, name, model, anchor, size, center, fragmentParent, rest: model.position.clone(),
      rotation: model.rotation.clone(), phase:'intact', elapsed:0, pieces:null, version:0,
      collider: solid ? {minX:bounds.min.x,maxX:bounds.max.x,minY:bounds.min.y,
        maxY:bounds.max.y,minZ:bounds.min.z,maxZ:bounds.max.z} : null
    };
    registry.set(id,p);
    collision(p,true);
    interactables.push({
      kind:'spell-prop', zone, name, position:anchor, radius:reach,
      isAvailable:() => (p.phase === 'intact' || repairable(p)) && clear(p,readPlayer(),reach,true),
      prompt:() => repairable(p) ? `${name} · E / INTERAGIR · HI-NEHM (16)` :
        `${name} · E / INTERAGIR · LEVITAR (10) · G · HA-DI`,
      onInteract:() => interact(p)
    });
  }
  function crate(zone, id, x, z, scale=.68) {
    if (!crateModels?.length) return;
    const home = crateModels[0].position;
    const root = new THREE.Group();
    root.name = 'Caixote de suprimentos';
    for (const source of crateModels) {
      const copy = source.clone();
      copy.position.sub(home);
      copy.position.y += .55;
      copy.castShadow = false;
      root.add(copy);
    }
    root.scale.setScalar(scale);
    root.position.set(x,zones[zone].base,z);
    // Keep lazy room boundaries, stairs and transit paths unobstructed.
    const probe = new THREE.Box3().setFromObject(root);
    if(colliders.some(c=>probe.min.x<c.maxX&&probe.max.x>c.minX&&
      probe.min.y+.04<c.maxY&&probe.max.y>c.minY&&probe.min.z<c.maxZ&&probe.max.z>c.minZ)) return;
    roomRoots[zone].add(root);
    add(zone,id,'Caixote de suprimentos',root,true);
  }
  function registerByName(zone, allowed) {
    const counts = new Map();
    roomRoots[zone].traverse(model=>{
      if(!model.isMesh || !allowed.has(model.name))return;
      const name=model.name, count=counts.get(name)??0;
      counts.set(name,count+1);
      add(zone,zone+'-loose-'+allowed.get(name)+'-'+count,name,model);
    });
  }
  function ensure(zone) {
    if (!(zone==='dock'?outdoors:roomRoots[zone]) || built.has(zone)) return;
    built.add(zone);
    if (zone === 'dock') {
      const loose=[...outdoors.children];
      const families=[
        {name:'Caixote do cais',key:'dock-crate',body:'caixote industrial de madeira',matches:m=>m.name==='travessa do caixote',z:(a,b)=>b.position.z>a.position.z&&b.position.z-a.position.z<.84},
        {name:'Tambor solto do cais',key:'dock-barrel',body:'corpo de tambor industrial',matches:m=>/^aro .* do tambor$/.test(m.name),z:(a,b)=>Math.abs(a.position.z-b.position.z)<.015}
      ];
      for(const family of families)loose.filter(n=>n.name===family.body).forEach((body,i)=>{
        const group=new THREE.Group();group.name=family.name;outdoors.add(group);
        [body,...loose.filter(n=>family.matches(n)&&n.parent===outdoors&&Math.abs(n.position.x-body.position.x)<.015&&family.z(body,n))].forEach(n=>group.attach(n));
        add(zone,family.key+'-'+i,family.name,group,false,outdoors);
      });
    } else if (zone === 'hall') {
      crate(zone,'hall-supply-crate-east',3.45,6.85);
      crate(zone,'hall-supply-crate-west',-4.86,8.55,.6);
    } else if (zone === 'library') {
      add(zone,'library-study-papyrus','Papiro de trabalho',roomRoots.library.getObjectByName('papiro aberto de trabalho'));
      add(zone,'library-work-rolls','Rolos de papiro',roomRoots.library.getObjectByName('rolos de papiro sobre a mesa'));
      add(zone,'library-work-ink','Recipiente de tinta',roomRoots.library.getObjectByName('pequeno recipiente de tinta'));
      crate(zone,'library-supply-crate',5.1,1.8,.6);
    } else if (zone === 'bedroom') {
      add(zone,'bedroom-ginger-ale','Lata da bancada',roomRoots.bedroom.getObjectByName('lata de ginger ale de Carter'));
      add(zone,'bedroom-chocolate','Embalagem de chocolate',roomRoots.bedroom.getObjectByName('embalagem de chocolate Twix'));
      add(zone,'bedroom-candy','Pacote de doces',roomRoots.bedroom.getObjectByName('pacote de Skittles'));
    } else if (zone === 'infirmary') {
      // Decoration only. Ward's potion pickup, lamps, linens and furniture remain intact.
      registerByName(zone,new Map([['Frasco de tintura','tincture']]));
    } else if (zone === 'arsenal') {
      registerByName(zone,new Map([['Rolo de papiro em uso','work-roll'],['Papiros de reserva','reserve-roll']]));
    } else if (zone === 'training') {
      crate(zone,'training-supply-crate',-20.45,6.2,.64);
    }
  }
  function findHaDiTarget(player) {
    let best = null, bestDistance = Infinity;
    for (const p of registry.values()) {
      if (!intact(p) || !clear(p,player,5.6,true)) continue;
      const d = player.position.distanceToSquared(p.center);
      if (d < bestDistance) {best = p;bestDistance = d;}
    }
    if (!best) return null;
    return {kind:'spell-prop',zone:best.zone,id:best.id,version:best.version,
      position:best.center.clone().add(best.model.position).sub(best.rest),
      impactFloor:best.anchor.y};
  }
  function fragments(p) {
    if (p.pieces) return p.pieces;
    const models = [];
    p.model.traverse(m => {if(m.isMesh)models.push(m);});
    if (!models.length) return null;
    const root = new THREE.Group();
    root.name = p.id + ' · fragmentos';
    root.position.copy(p.anchor);
    p.fragmentParent.add(root);
    const sx=Math.max(.10,p.size.x), sy=Math.max(.05,p.size.y), sz=Math.max(.10,p.size.z);
    const chips = Array.from({length:4},(_,i)=>{
      // Same materials/meshes as the game object; compact pieces with no shadows,
      // added physics, texture, network request, or separate asset download.
      const chip = models[i % models.length].clone();
      chip.castShadow = false;chip.receiveShadow = false;
      chip.scale.multiplyScalar(.26+(i%2)*.065);
      const rest = new THREE.Vector3((i%2===0?-1:1)*sx*.19,sy*(.27+i*.10),(i<2?-1:1)*sz*.12);
      const angle = .55+i*1.58;
      const landed = new THREE.Vector3(Math.cos(angle)*Math.min(.46,sx*.6), Math.max(.028,sy*.17), Math.sin(angle)*Math.min(.40,sz*.56));
      root.add(chip);
      return {mesh:chip, rest, landed, angle:chip.rotation.clone(), spin:.65+i*.46};
    });
    return p.pieces = {root,chips};
  }
  function poseFragments(p,t,joining=false) {
    if (!p.pieces) return;
    for (const {mesh,rest,landed,angle,spin} of p.pieces.chips) {
      const u=joining?1-sm(t):sm(t);
      mesh.position.lerpVectors(rest,landed,u);
      mesh.position.y += Math.sin(Math.PI*u) * (joining?.30:.18);
      mesh.rotation.set(angle.x+spin*u,angle.y+spin*.67*u,angle.z-spin*.45*u);
    }
  }
  function fireTargets(zone){
    return [...registry.values()].filter(p=>p.zone===zone&&intact(p)).map(p=>({
      kind:'prop',key:p.id,position:p.anchor,collider:p.collider,hitRadius:Math.max(.21,Math.min(.8,p.size.length()*.40)),
      aim:()=>p.center.clone().add(p.model.position).sub(p.rest),
      alive:()=>intact(p)||p.phase==='burning',follow:()=>p.anchor.clone().add(p.model.position).sub(p.rest),
      onFire:()=>{
        if(!intact(p))return null;
        if(p.phase==='levitating'){p.model.position.copy(p.rest);p.model.rotation.copy(p.rotation);collision(p,true);}
        p.phase='burning';p.elapsed=0;
        if(!active.includes(p))active.push(p);
        return p.name+' pegou fogo.';
      }
    }));
  }
  function applyHaDi(target) {
    const p = registry.get(target.id), player = readPlayer();
    if (!p || !intact(p) || p.version !== target.version || !clear(p,player,5.6,false) || !fragments(p)) return false;
    collision(p,false);
    p.model.visible = false;
    p.model.position.copy(p.rest);
    p.model.rotation.copy(p.rotation);
    p.pieces.root.visible = true;
    p.phase='shattering';p.elapsed=0;++p.version;
    poseFragments(p,0);
    if (!active.includes(p)) active.push(p);
    return true;
  }
  function getHiNehmTargets(caster) {
    return [...registry.values()].filter(p=>repairable(p)&&clear(p,caster,HI_NEHM.range,true))
      .map(p=>({prop:p,id:p.id,version:p.version,position:p.center.clone()}));
  }
  function beginRepair(p,player,radius) {
    const deny=message=>({ok:false,message});
    if (!p || !repairable(p) || !clear(p,player,radius,true))
      return deny('Fique de frente para os fragmentos próximos para recompor.');
    if (!canSpendEnergy(REPAIR_COST)) return deny('HI-NEHM precisa de 16 pontos de energia.');
    if (occupied(p,player)) return deny('Afaste-se um passo para deixar espaço para o reparo.');
    p.burnRepairElapsed=p.phase==='burn-fragments'?p.elapsed:null;
    p.pieces.root.visible=true;p.phase='repairing';p.elapsed=0;p.repairRadius=radius;
    if(!active.includes(p))active.push(p);
    return {ok:true,message:'HI-NEHM! Os pedaços voltam a se juntar.'};
  }
  function applyHiNehm(target, caster) {
    const p=registry.get(target?.id);
    if (!p || p!==target.prop || p.version!==target.version)
      return {ok:false,message:'Os fragmentos já não estão disponíveis.'};
    return beginRepair(p,caster,HI_NEHM.range);
  }
  function interact(p) {
    const player = readPlayer();
    if (repairable(p)) return beginRepair(p,player,reach).message;
    if (!clear(p,player,reach,true)) return 'Fique de frente para o objeto próximo para conjurar.';
    if (p.phase !== 'intact') return 'O objeto já está sob o efeito de um feitiço.';
    if (!spendEnergy(LIFT_COST)) return 'Levitar precisa de 10 pontos de energia.';
    collision(p,false);p.phase='levitating';p.elapsed=0;active.push(p);
    return 'O objeto se ergue e volta devagar ao lugar.';
  }
  function restore(p) {
    p.model.position.copy(p.rest);
    p.model.rotation.copy(p.rotation);
    p.model.visible=true;
    if (p.pieces) p.pieces.root.visible=false;
    p.phase='intact';p.elapsed=0;++p.version;
    collision(p,true);
  }
  function abortRepair(p) {
    poseFragments(p,1);
    if(p.burnRepairElapsed!==null){
      p.phase='burn-fragments';p.elapsed=p.burnRepairElapsed;p.burnRepairElapsed=null;
      return true;
    }
    p.phase='broken';return false;
  }
  function update(dt) {
    if (!active.length || !Number.isFinite(dt) || dt <= 0) return;
    const player=readPlayer();
    staged.length=0;
    for (const p of active) {
      p.elapsed+=dt;
      if (p.phase==='burning'){
        if(p.elapsed<3.2){staged.push(p);continue;}
        if(!p.collider||!fragments(p)){restore(p);continue;}
        collision(p,false);p.model.visible=false;p.pieces.root.visible=true;
        p.phase='burn-fragments';p.elapsed=0;++p.version;poseFragments(p,0);staged.push(p);
      }else if(p.phase==='burn-fragments'){
        poseFragments(p,Math.min(1,p.elapsed/.38));
        if(p.elapsed>=5&&!occupied(p,player)) restore(p); else staged.push(p);
      }else if (p.phase==='shattering') {
        const t=Math.min(1,p.elapsed/.38);
        poseFragments(p,t);
        if(t<1)staged.push(p);
        else p.phase='broken';
      } else if (p.phase==='repairing') {
        if (!clear(p,player,p.repairRadius,false) || !canSpendEnergy(REPAIR_COST) || occupied(p,player)) {
          if(abortRepair(p))staged.push(p);continue;
        }
        const t=Math.min(1,p.elapsed/REPAIR_TIME);
        poseFragments(p,t,true);
        if(t<1) staged.push(p);
        else if(spendEnergy(REPAIR_COST)){restore(p);onMessage(p.name+' em perfeito estado!');}
        else if(abortRepair(p))staged.push(p);
      } else if (p.phase==='levitating') {
        if(player.zone!==p.zone || (p.elapsed>=LIFT_TIME && !occupied(p,player))) {restore(p);continue;}
        const t=p.elapsed;
        const lift=sm(t/.48) * (occupied(p,player)?1:1-sm((t-1.85)/.85));
        p.model.position.y=p.rest.y+lift*(.84+.055*Math.sin(t*5));
        p.model.rotation.y=p.rotation.y+.09*Math.sin(t*3)*lift;
        staged.push(p);
      }
    }
    [active,staged]=[staged,active];
  }
  return {ensure,findHaDiTarget,applyHaDi,getHiNehmTargets,applyHiNehm,fireTargets,update,status:()=>[...registry.values()].map(p=>({
    id:p.id,zone:p.zone,phase:p.phase,version:p.version,anchor:p.anchor.toArray(),
    solid:p.collider?colliders.includes(p.collider):null,lift:p.model.position.y-p.rest.y
  }))};
}
