// Usage: node scripts/validate-house-population.mjs /path/to/three.module.mjs
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHousePopulation } from '../src/house-population.js';

assert(process.argv[2], 'Pass the same Three.js ES module revision as index.html.');
const THREE = await import(pathToFileURL(resolve(process.argv[2])).href);
const rooms = ['library','hall','training'];
const v = new THREE.Vector3();
const m = new THREE.Matrix4();

for (const isTouchDevice of [false,true]) {
  const roomRoots = Object.fromEntries(rooms.map(room=>[room,new THREE.Group()]));
  const interactables = [];
  const house = createHousePopulation({THREE,roomRoots,isTouchDevice,interactables});
  assert.equal(house.getStatus().loadedRooms,0);
  const update=(room,t,status={})=>{
    house.ensure(room);
    house.update(room,t,null,status);
    const active=rooms.filter(k=>roomRoots[k].children[0]?.visible);
    assert.deepEqual(active,status.challengeActive||status.targetPracticeActive ? [] : [room]);
    return new Map(house.getStatus().activities.map(a=>[a.name,a.activity]));
  };
  const item=name=>interactables.find(i=>i.name===name);
  const library=update('library',4);
  assert.equal(library.get('Mina'),'read');
  assert.equal(library.get('Salim'),'read');
  assert.match(item('Mina').onInteract(), /sinais com o dedo/);
  assert.equal(house.getStatus().loadedRooms,1);

  // Read the rendered instance matrices: the child's head remains closer to
  // adult width than it would if this were just a uniform height reduction.
  const round=roomRoots.library.children[0].children.find(o=>o.name.endsWith('round'));
  function head(x,z) {
    const result=[];
    for(let i=0;i<round.count;i++){
      round.getMatrixAt(i,m);
      v.setFromMatrixPosition(m);
      if(Math.abs(v.x-x)<.05 && Math.abs(v.z-z)<.14){
        const y=v.y, width=v.setFromMatrixScale(m).x;
        if(width>.07 && width<.15)result.push({y,width});
      }
    }
    return result.sort((a,b)=>b.y-a.y)[0];
  }
  const child=head(2.35,1.55),adult=head(-1.5,-2.35);
  assert(child&&adult,'child and adult geometry must exist in the library');
  assert(child.y<adult.y-.38,'child should stand meaningfully shorter');
  assert(child.width/adult.width>.87,'head should not be scaled down with total height');

  const hall=update('hall',8);
  assert.equal(hall.get('Samir'),'sit');
  assert.equal(hall.get('Maya'),'sit');
  assert.match(item('Samir').onInteract(),/Maya/);
  assert(!item('Mina').isAvailable(),'library interactions may not follow the player');

  const training=update('training',12);
  assert.equal(training.get('Tariq'),'spar');
  assert.equal(training.get('Yasmin'),'observe');
  assert.match(item('Yasmin').onInteract(),/olhando/);
  assert.equal(update('training',13,{challengeActive:true}).size,0);
  assert.equal(update('training',14,{targetPracticeActive:true}).size,0);
  assert.equal(update('training',15).get('Tariq'),'spar');
  assert.equal(update('hall',16).get('Samir'),'sit');
  assert.equal(update('training',17).get('Yasmin'),'observe');

  const yasmin=new Set();
  for(let t=20;t<900;t+=5){
    for(const rm of rooms){
      const a=update(rm,t);
      if(a.has('Yasmin')) yasmin.add(rm+':'+a.get('Yasmin'));
      for(const mesh of roomRoots[rm].children[0].children){
        assert(mesh.count <= mesh.instanceMatrix.count);
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,m);
          assert(m.elements.every(Number.isFinite));
        }
      }
    }
  }
  for(const activity of ['library:read','hall:listen','training:observe'])assert(yasmin.has(activity),activity);
  console.log(`${isTouchDevice?'touch':'desktop'}: proportions, reading, seated chat, observation loop, practice isolation, and finite instance matrices passed`);
}
