import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const threePath=process.argv[2];
if(!threePath)throw Error('Pass the Three.js 0.165.0 ES module as the first argument.');
const real=await import(pathToFileURL(resolve(threePath)));
const THREE={...real,TextureLoader:class{
  load(_url,onLoad){onLoad(new real.Texture());}
}};
let delivered,newScene,holdAsset=false;
class GLTFLoader{
  load(_url,onLoad){
    const deliver=()=>onLoad({scene:newScene(),animations:[]});
    if(holdAsset)delivered=deliver;
    else queueMicrotask(deliver);
  }
}
const rig=new URL('../src/staff-leopard.js',import.meta.url);
const original=await readFile(rig,'utf8');
globalThis.__staffValidation={GLTFLoader};
const source=original
 .replace(/^import .*\n/gm,'')
 .replaceAll('import.meta.url',JSON.stringify(rig.href));
const arcModule=new URL('../src/staff-throw-arc.mjs',import.meta.url).href;
const shaftModule=new URL('../src/staff-shaft-axis.mjs',import.meta.url).href;
const hitModule=new URL('../src/summon-hit-visual.mjs',import.meta.url).href;
const harness=`import {createSummonHitVisual} from '${hitModule}';import {createStaffShaftAim} from '${shaftModule}';import {createStaffThrowArc,sampleStaffThrowArc,crossedStaffThrowApex,staffThrowForwardSpeed} from '${arcModule}';const {GLTFLoader}=globalThis.__staffValidation;const cloneSkeleton=model=>model.clone(true);\n`;
const {createStaffLeopard}=await import('data:text/javascript;base64,'+Buffer.from(harness+source).toString('base64'));
const realFetch=globalThis.fetch;
globalThis.fetch=async()=>new Response('test-texture');

const name='Leopardo invocado do cajado de Carter';
const frame=()=>new Promise(r=>setImmediate(r));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const mesh=()=>new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.2),new THREE.MeshStandardMaterial());
newScene=()=>{const g=new THREE.Group();g.add(mesh());return g;};
function revealed(node){
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>'};
  let material;
  node.traverse(child=>{if(child.isMesh&&!material)material=child.material;});
  material.onBeforeCompile(shader,null);
  return shader.uniforms.staffReveal?.value;
}
async function setup({zone,floor,wall,isLate}){
  holdAsset=isLate;
  const scene=new THREE.Scene(), staff=newScene(), position=V(0,floor,0),forward=V(0,0,1);
  const bounds=[-10,10,-10,10];
  const colliders=wall?[{minX:-1,maxX:1,minY:floor,maxY:floor+5,minZ:1.8,maxZ:2.2}]:[];
  let hit=0;
  let picked=0;
  const flight=zone==='dock'?7.4:5.2;
  const target={position:V(0,floor,flight*.7+1.15)};
  const spell=createStaffLeopard({THREE,scene,colliders,
    getTargets:()=>wall||hit>0?[]:[target],
    attackTarget:()=>{hit++;},
    onPickup:()=>{picked++;return true;}
  });
  await frame();
  staff.position.set(0,floor+1.13,.25);
  scene.add(staff);
  assert(spell.summon({staff,position,forward,zone,floor,bounds}));
  const tick=(dt)=>spell.update(dt,position,forward,zone);
  return {spell,staff,scene,tick,hit:()=>hit,picked:()=>picked};
}
try{
 for(const [zone,floor,dt,wall] of [['dock',0,1/60,false],['dock',0,.04,true],['training',13,1/30,false],['training',13,.04,true]]){
  const {spell,staff,scene,tick,hit,picked}=await setup({zone,floor,wall});
  let overlap=false,finishedInAir=false,landing=false;
  for(let i=0;i<100;i++){
    tick(dt);
    const cat=scene.getObjectByName(name);
    if(cat&&spell.status.state==='staff-flight'){
      assert.deepEqual(cat.scale.toArray(),[1,1,1]);
      assert.ok(Math.abs(spell.status.flight.morphAt-spell.status.flight.apex)<1e-9);
      assert.ok(spell.status.flight.shaft.dot>.99999);
      assert(staff.position.distanceTo(cat.position)<1e-7);
      const phase=revealed(cat),outgoing=revealed(staff);
      const vfx=scene.getObjectByName('Transição cajado-leopardo');
      if(phase>.1&&phase<.8&&outgoing>.1&&outgoing<.9){
        overlap=true;
        assert(vfx.visible && vfx.position.distanceTo(cat.position)<1e-7);
        assert(vfx.getObjectByName('Poeira do cajado').material.opacity>.03);
      }
      if(phase===1&&cat.position.y>floor+.24) finishedInAir=true;
      if(wall) assert(cat.position.z<1.8-.22);
    }
    if(!cat&&spell.status.flight){assert.ok(spell.status.flight.elapsed<=spell.status.flight.apex+1e-8);}
    if(cat&&spell.status.state==='hunting'){
      assert.equal(cat.position.y,floor);
      landing=true;
      break;
    }
  }
  assert(overlap && finishedInAir && landing,`Airborne reveal failed in ${zone} with dt ${dt}`);
  for(let i=0;i<340;i++)tick(.04);
  assert.equal(hit(),wall?0:1);
  assert.equal(spell.status.state,'staff-dropped');
  assert.equal(revealed(staff),1);
  assert(spell.pickupInteractable.onInteract());
  assert.equal(picked(),1);
  assert.equal(spell.status.state,'idle');
  console.log('PASS',zone,dt,wall?'wall':'clear');
 }
 {
  const {spell,scene,tick}=await setup({zone:'dock',floor:0,wall:false,isLate:true});
  for(let i=0;i<80;i++)tick(.04);
  assert.equal(spell.status.state,'staff-dropped');
  delivered();
  for(let i=0;i<80;i++)tick(.04);
  assert.equal(spell.status.state,'staff-dropped');
  assert(!scene.getObjectByName(name));
  assert(spell.pickupInteractable);
  console.log('PASS late GLB remains reclaimable, without a ground spawn');
 }
}finally{
 globalThis.fetch=realFetch;
 delete globalThis.__staffValidation;
}
