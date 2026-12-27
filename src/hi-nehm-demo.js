import {canJoin,commitHiNehm,planHiNehm,HI_NEHM} from './hi-nehm.js?v=approved-20261227-01';

const DURATION=1.3, FLOOR_CLEARANCE=.15;
const PIECES=Object.freeze([
  {name:'Body',x:-.24,z:.1,tip:-1.35,delay:.10},
  {name:'Head',x:.70,z:.55,tip:1.50,delay:.24},
  {name:'Right',x:-.64,z:-.72,tip:.92,delay:0},
  {name:'Left',x:.72,z:-.67,tip:-.8,delay:.03},
]);
const E={range:'Chegue mais perto das partes da estatueta.',blocked:'O caminho para as peças está bloqueado.',
  busy:'Termine a aula, o treino ou o duelo antes de reparar a estatueta.',energy:'A magia precisa de 16 pontos de energia.',
  repaired:'A estatueta já está inteira.',cooldown:'Aguarde um instante antes de conjurar.',cancelled:'O reparo foi interrompido. Nenhuma energia foi gasta.'};
function category(node){
  if(node.name==='shabti-sword-arm')return 2;
  if(node.name==='shabti-shield-arm')return 3;
  return node.position.y>=1.7||/nemes|uraeus|orelha|nariz|sobrancelha|barba|olho inciso/.test(node.name)?1:0;
}
const msg=why=>({energy:E.energy,cooldown:E.cooldown,'practice-or-duel-active':E.busy,'out-of-reach':E.range,
  'not-marked-broken':E.repaired})[why]||E.blocked;

export function createHiNehmDemo({
  THREE, room, sourceTemplate, position, interactables=[], readCaster, readActivity, lineOfSight,
  spendEnergy, cloneGoldSpark, camera, onMessage=()=>{}
}={}){
  if(!THREE||!room||!sourceTemplate||!position||!readCaster||!readActivity||!lineOfSight||!spendEnergy) return null;
  const root=new THREE.Group();
  root.name='HI-NEHM · estatueta inerte de demonstração';
  const clone=sourceTemplate.clone(true);
  const groups=PIECES.map(p=>{const g=new THREE.Group();g.name='HiNehm part '+p.name;root.add(g);return g;});
  for(const node of [...clone.children]){
    if(!node.visible)continue; // no authored damage-overlay meshes
    groups[category(node)].add(node);
  }
  if(groups.some(g=>!g.children.length))return null;
  for(const g of groups)g.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=false;}});
  const mounts=groups.map((g,i)=>{
    const part=PIECES[i],box=new THREE.Box3().setFromObject(g);
    if(box.isEmpty())return null;
    const rest=box.getCenter(new THREE.Vector3());
    for(const child of g.children)child.position.sub(rest);
    g.position.set(part.x,0,part.z);
    g.rotation.set(part.tip,i%2?.40:-.32,part.tip*.22);
    g.updateWorldMatrix(true,true);
    const floor=new THREE.Box3().setFromObject(g).min.y;
    g.position.y=FLOOR_CLEARANCE-floor;
    return {rest,start:g.position.clone(),spin:g.quaternion.clone()};
  });
  if(mounts.some(x=>!x))return null;
  root.position.copy(position);root.scale.setScalar(.57);
  room.add(root);
  const pos=root.getWorldPosition(new THREE.Vector3());
  const object={id:'training-inert-hi-nehm-shabti',version:0,kind:'practice-dummy',dummyRole:'inert-demo',
    exercisePhase:'finished',repairable:true,isActor:false,isLive:false,isScored:false,resultBound:false,
    condition:'broken',pieceCount:groups.length,zone:'training',position:pos};
  let elapsed=0, moment=0, pending=null, nextHiNehm=0, disposed=false, spark=null;
  const aim=new THREE.Quaternion(), rootQ=new THREE.Quaternion();
  const chip=new THREE.Object3D();
  const normal=new THREE.Quaternion();
  const localClock=()=>Number.isFinite(moment)?moment:0;
  const args=()=>{
    const raw=readCaster();
    return {caster:raw&&{...raw,role:'carter',id:'carter',nextHiNehm},object,
      context:{...readActivity(),time:localClock()},lineOfSight};
  };
  function spawnSparks(){
    if(spark||!cloneGoldSpark)return spark;
    const material=cloneGoldSpark();
    if(!material)return null; // no fallback/new spark artwork
    const plane=new THREE.PlaneGeometry(1,1);
    const mesh=new THREE.InstancedMesh(plane,material,8);
    mesh.name='HI-NEHM · faíscas douradas reaproveitadas';mesh.frustumCulled=false;mesh.visible=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(mesh);spark=mesh;return mesh;
  }
  function pose(t){
    for(let i=0;i<groups.length;i++){
      const part=PIECES[i],g=groups[i];
      const u=THREE.MathUtils.clamp((t-part.delay)/(1-part.delay),0,1);
      const eased=1-Math.pow(1-u,3), lift=Math.sin(Math.PI*u)*.43;
      const {start,rest,spin}=mounts[i];
      g.position.lerpVectors(start,rest,eased);
      g.position.y+=lift;
      g.quaternion.slerpQuaternions(spin,normal,eased);
    }
    if(!spark)return;
    spark.visible=t>.04&&t<1&&!!pending;
    if(!spark.visible)return;
    root.getWorldQuaternion(rootQ);camera?.getWorldQuaternion(aim);
    aim.premultiply(rootQ.invert());
    spark.material.opacity=0.66*Math.sin(Math.PI*t);
    for(let k=0;k<8;k++){
      const a=k*2.399963, r=.19+(1-t)*(.52+((k*7)%4)*.07);
      chip.position.set(Math.cos(a)*r,.38+t*.98+(k%3)*.14,Math.sin(a)*r);
      chip.quaternion.copy(aim);chip.scale.setScalar(.09+(k%3)*.026);chip.updateMatrix();
      spark.setMatrixAt(k,chip.matrix);
    }
    spark.instanceMatrix.needsUpdate=true;
  }
  function getAvailable(){
    const c=readCaster();
    if(disposed||pending||c?.zone!=='training'||object.condition!=='broken')return false;
    const status=canJoin(args());
    return status.ok||status.reason==='energy'||status.reason==='cooldown';
  }
  function onInteract(){
    if(disposed)return 'A demonstração foi encerrada.';
    if(pending)return 'As partes já estão se juntando…';
    const result=planHiNehm(args());
    if(!result.ok)return msg(result.reason);
    pending=result.intent;elapsed=0;spawnSparks();
    return 'HI-NEHM! As partes da estatueta começam a se reunir.';
  }
  const item={kind:'hi-nehm-demo',zone:'training',name:'Estatueta separada de demonstração',
    label:'HI-NEHM',position:pos,radius:HI_NEHM.range,
    prompt:'E / INTERAGIR · HI-NEHM (16 de energia)',isAvailable:getAvailable,onInteract};
  interactables.push(item);
  pose(0);
  function cancel(){
    if(!pending)return;
    pending=null;elapsed=0;pose(0);onMessage(E.cancelled);
  }
  function update(dt){
    if(disposed||!Number.isFinite(dt)||dt<=0)return;
    const step=Math.min(dt,.12);
    moment+=step;
    if(!pending)return;
    const now=args();
    if(!canJoin(now).ok){cancel();return;}
    elapsed+=step;
    if(elapsed+1e-8<DURATION){pose(elapsed/DURATION);return;}
    const applied=commitHiNehm(pending,now);
    if(!applied.ok||spendEnergy(HI_NEHM.cost)!==true){cancel();return;}
    Object.assign(object,applied.objectPatch);
    nextHiNehm=applied.casterPatch.nextHiNehm;
    pending=null;pose(1);
    onMessage('A mesma estatueta se recompôs. Ela continua inerte.');
  }
  function dispose(){
    disposed=true;pending=null;room.remove(root);
    const index=interactables.indexOf(item);if(index>=0)interactables.splice(index,1);
    spark?.geometry.dispose();spark?.material.dispose(); // shared sprite/figure material/geometry are not owned
  }
  return { root,item,update,dispose,getStatus:()=>({id:object.id,condition:object.condition,version:object.version,repairing:!!pending,elapsed,pieces:groups.length}) };
}

// Fail-closed, inexpensive target LOS independent of dynamic shabti methods.
// Caller should pass existing room colliders (not scene lighting or decoration).
export function repairLineClear(from,to,colliders=[]){
  const a=[from.x,from.y+1.12,from.z],b=[to.x,to.y+.60,to.z];
  for(const c of colliders){
    if(![c.minX,c.minY,c.minZ,c.maxX,c.maxY,c.maxZ].every(Number.isFinite))continue;
    let enter=0,leave=1;
    for(const [i,axis] of ['X','Y','Z'].entries()){
      const d=b[i]-a[i], lo=c['min'+axis],hi=c['max'+axis];
      if(Math.abs(d)<1e-8){if(a[i]<lo||a[i]>hi){enter=2;break;} continue;}
      const c0=(lo-a[i])/d,c1=(hi-a[i])/d;
      enter=Math.max(enter,Math.min(c0,c1));leave=Math.min(leave,Math.max(c0,c1));
      if(enter>leave)break;
    }
    if(enter<=leave&&leave>.03&&enter<.98)return false;
  }
  return true;
}
