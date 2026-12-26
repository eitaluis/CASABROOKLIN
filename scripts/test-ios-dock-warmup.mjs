import assert from 'node:assert/strict';
import {createIOSDockWarmup,withIOSLocalLights} from '../src/ios-dock-warmup.mjs';

const nodes=Array.from({length:12},(_,i)=>({i,layers:{mask:i%2?1:3}}));
const base=nodes.map(n=>n.layers.mask);
const drawn=[];
let allowed=false;
const w=createIOSDockWarmup({
 collect:()=>nodes.map(n=>({node:n,rank:n.i,cost:n.i===11?100:1})),
 draw:()=>drawn.push(nodes.filter(n=>n.layers.mask).map(n=>n.i)),
 canWarm:()=>allowed,ticketsPerFrame:4
});
assert.equal(w.step().paused,true);
assert.equal(drawn.length,0);allowed=true;
let result=w.step();
assert.deepEqual(drawn[0],[0,1,2,3]);
assert.deepEqual(nodes.map(n=>n.layers.mask),base);
assert.equal(result.done,false);
for(let i=0;i<20&&!result.done;i++)result=w.step();
assert.equal(result.done,true);
assert.deepEqual(drawn.at(-1),nodes.map(x=>x.i));
assert.deepEqual(nodes.map(n=>n.layers.mask),base);
const f=createIOSDockWarmup({
 collect:()=>nodes.map(n=>({node:n,rank:n.i,cost:1})),ticketsPerFrame:1,
 draw(){throw Error('simulated rendering exception');}
});
assert.throws(()=>f.step(),/rendering exception/);
assert.deepEqual(nodes.map(n=>n.layers.mask),base);
console.log('Dock warmup admits bounded cohorts, preserves dry-run scene masks and restores masks on render error.');

const lights=Array.from({length:12},(_,i)=>({
 layers:{mask:1,test:()=>true},isPointLight:i<9,isSpotLight:i>=9,intensity:i===0?0:1,distance:12,
 getWorldPosition(v){v.d=i;}
}));
const scene={traverseVisible:fn=>lights.forEach(fn)};
const cam={layers:{mask:1},position:{}};
const pt={distanceTo(){return this.d}};
withIOSLocalLights(scene,cam,pt,stat=>{
 assert.deepEqual(stat,{available:12,active:8});
 assert(!lights[0].layers.mask&&!lights[7].layers.mask&&!lights[11].layers.mask);
 assert(lights[1].layers.mask&&lights[9].layers.mask);
});
assert(lights.every(l=>l.layers.mask===1));
console.log('WebKit local light budget caps without changing the scene.');
lights[8].userData={iosPriorityLight:true};
withIOSLocalLights(scene,cam,pt,stat=>{assert.equal(stat.active,8);assert(lights[8].layers.mask);assert(!lights[6].layers.mask);});
assert(lights.every(l=>l.layers.mask===1));


const skinned=[{isSkinnedMesh:true,layers:{mask:1}},{isSkinnedMesh:true,layers:{mask:1}},{layers:{mask:1}}];
const counts=[];
const isolated=createIOSDockWarmup({
 collect:()=>skinned.map((node,rank)=>({node,rank,cost:1})),
 draw:()=>counts.push(skinned.filter(n=>n.layers.mask).length)
});
isolated.step();isolated.step();isolated.step();
assert.deepEqual(counts,[1,2,3]);
const {collectIOSSkinnedTextures}=await import('../src/ios-dock-warmup.mjs');
const texture={isTexture:true,image:{width:512,height:256}};
const unread={isTexture:true,image:{width:0,height:256}};
assert.deepEqual(collectIOSSkinnedTextures({
 traverseVisible(fn){
   fn({isSkinnedMesh:true,material:{map:texture,roughnessMap:texture,normalMap:unread}});
   fn({material:{map:{isTexture:true,image:{width:512,height:512}}}});
 }
}),[texture]);
console.log('Skin upload path: unique initialized textures and one rigged mesh admitted per frame.');

const isolatedDraws=[];
const hidden=createIOSDockWarmup({cohortOnly:true,ticketsPerFrame:3,minimumFrames:3,
 collect:()=>nodes.map(n=>({node:n,rank:n.i,cost:1})),
 draw:()=>isolatedDraws.push(nodes.filter(n=>n.layers.mask).map(n=>n.i))});
let q=hidden.step();assert.deepEqual(isolatedDraws[0],[0,1,2]);
q=hidden.step();assert.deepEqual(isolatedDraws[1],[3,4,5]);
for(let i=0;i<20&&!q.done;i++)q=hidden.step();
assert.equal(q.done,true);assert.deepEqual(isolatedDraws.at(-1),nodes.map(n=>n.i));assert.deepEqual(nodes.map(n=>n.layers.mask),base);
console.log('Room loading draws only new cohorts behind the loading overlay, then complete scene.');
