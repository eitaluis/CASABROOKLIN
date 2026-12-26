import assert from 'node:assert/strict';
import * as T from 'three';
import {trimMobileResidentMaps,residentTextureLimit,canLoadMobileResident,chooseDormantResident} from '../src/ios-resident-memory.mjs';
import {installIOSSharedTextureSources} from '../src/ios-shared-texture-sources.mjs';
const group=new T.Group();let closed=0;
const image=(size)=>({width:size,height:size,close:()=>closed++});
const map=(size)=>new T.Texture(image(size));
const face=map(384),cloth=map(384),hair=map(384),micro=map(384),normal=map(512),shared=map(384);
for(const mat of [
 new T.MeshStandardMaterial({name:'Skin',map:face}),
 new T.MeshStandardMaterial({name:'Tank top',map:cloth,normalMap:normal}),
 new T.MeshStandardMaterial({name:'Hair',map:hair}),
 new T.MeshStandardMaterial({name:'Eyebrows',map:micro}),
 new T.MeshStandardMaterial({name:'Eyes',map:shared}),
 new T.MeshStandardMaterial({name:'Trousers',map:shared.clone()})
])group.add(new T.Mesh(new T.BoxGeometry(),mat));
const dims=[];const stats=trimMobileResidentMaps(group,{makeCanvas:()=>({getContext:()=>({drawImage(...args){dims.push(args.slice(-2));}})})});
assert.deepEqual(dims.sort((a,b)=>a[0]-b[0]),[[128,128],[256,256]]);
assert.equal(face.image.width,384);assert.equal(cloth.image.width,384);assert.equal(hair.image.width,384);assert.equal(shared.image.width,384);
assert.equal(closed,2);assert.equal(stats.originalBytes-stats.retainedBytes,(384**2-128**2+512**2-256**2)*4);
assert(canLoadMobileResident(20,true,false));assert(canLoadMobileResident(20,false,true));assert(!canLoadMobileResident(20,false,false));
const entries=new Map(Array.from({length:12},(_,i)=>['npc'+i,{state:'ready',seen:i===0,group:{visible:i===1},lastWanted:i*100}]));
assert.equal(chooseDormantResident(entries,50000,{protectedNames:new Set(['npc2'])}),'npc3');
assert.equal(chooseDormantResident(entries,20000),null);
assert.equal(chooseDormantResident(new Map([...entries].slice(0,8)),50000),null);
class Loader{load(url,onLoad){const t=new T.Texture({src:url,width:1024,height:1024});onLoad(t);return t;}}
const mock={TextureLoader:Loader},read=installIOSSharedTextureSources(mock);
const loader=new Loader(),u='https://example.test/assets/textures/wood-walnut/normal.webp';
const a=loader.load(u);a.repeat.set(2,3);
const b=loader.load(u);b.repeat.set(5,6);
const c=loader.load(u+'?v=new');
assert.equal(a.source,b.source);assert.notEqual(a.source,c.source);assert.equal(a.repeat.x,2);assert.equal(b.repeat.x,5);
assert.equal(read().shared,1);assert.equal(read().estimatedDuplicateBytesAvoided,4*1024*1024);
const fx='https://example.test/assets/vfx/divine/unity-fireball02-cc0.webp';
const one=loader.load(fx),two=loader.load(fx);assert.equal(one.source,two.source);
const blob='blob:https://example.test/generated';assert.notEqual(loader.load(blob).source,loader.load(blob).source);
console.log('Full face and costumes unchanged, micro texture shrink + hidden cache cap, pinned active residents safe, same immutable image source with independent UVs PASS',stats,read());
