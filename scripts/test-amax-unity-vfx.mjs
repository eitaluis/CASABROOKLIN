import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createUnityAmaxVfx,unityAmaxCell,amaxImpactKind,UNITY_AMAX_ATLASES} from '../src/amax-unity-vfx.mjs';
const T=await import(pathToFileURL(resolve(process.argv[2])).href);
const root=new T.Group(),camera=new T.PerspectiveCamera(),textures=Object.fromEntries(['glow','spark','burst','flame'].map(k=>[k,new T.Texture()]));
const loader={load(url,done){const t=new T.Texture();done(t);return t;}};
const fx=createUnityAmaxVfx({T,root,camera,textures,loader,touch:true,glyphTexture:new T.Texture()});
const V=(x,y,z)=>new T.Vector3(x,y,z);
for(const {grid,size,frames} of Object.values(UNITY_AMAX_ATLASES)){for(let i=0;i<frames;i++){const c=unityAmaxCell(i,grid,size);assert(c.x>=0&&c.y>=0&&c.x+c.w<=1&&c.y+c.h<=1);}}
assert.equal(amaxImpactKind('blocked'),'ward');assert.equal(amaxImpactKind('miss'),'none');
const warm=fx.prepare();assert.equal(warm.name,'A’MAX · __warm');let origin=V(0,1,0);fx.charge('carter',()=>origin,'training',.6);fx.update(.15,'training');
origin=V(1,2,3);fx.update(.15,'training');const a=root.getObjectByName('A’MAX · carter');assert.equal(a,warm);assert(a.getObjectByName('A’MAX · corpo compacto').position.equals(origin));assert(fx.status().light.intensity>1);assert.deepEqual(fx.status().light.position,origin.toArray());
fx.launch('carter',origin,V(1,2,8),'training',.55);fx.charge('npc',()=>V(2,2,8),'training');fx.update(.15,'training');assert.equal(fx.status().active.length,2);assert.equal(a.getObjectByName('A’MAX · corpo compacto').scale.x,.36);assert(a.getObjectByName('A’MAX · corpo compacto').visible);assert.equal(fx.status().active[0].radius,.36);
fx.update(.15,'training');fx.update(.15,'training');fx.update(.15,'training');assert.equal(fx.status().active[0].phase,'flight');assert(!a.getObjectByName('A’MAX · Unity explosion').visible);
fx.resolve('carter','hit',V(1,2,8),'training');fx.update(.1,'training');assert(a.getObjectByName('A’MAX · Unity explosion').visible);
fx.launch('npc',V(2,2,8),origin,'training',.4);fx.resolve('npc','blocked',origin,'training',V(1,0,0));fx.update(.1,'training');const npc=root.getObjectByName('A’MAX · npc');assert(!npc.getObjectByName('A’MAX · Unity explosion').visible);const ripple=npc.getObjectByName('A’MAX · onda de impacto na parede');assert(ripple.visible);assert(new T.Vector3(0,0,1).applyQuaternion(ripple.quaternion).distanceTo(V(1,0,0))<1e-6);
fx.launch('npc',V(2,2,8),origin,'training',.4);fx.resolve('npc','miss',origin,'training');fx.update(.1,'training');assert.equal(fx.status().active.find(v=>v.actor==='npc').phase,'miss');assert(!npc.getObjectByName('A’MAX · Unity explosion').visible);
fx.update(.1,'hall');assert.equal(fx.status().active.length,0);assert.equal(fx.status().light.intensity,0);assert(!a.visible&&!npc.visible);fx.cancel('npc',true);assert(!root.getObjectByName('A’MAX · npc'));console.log('Unity A’MAX: synchronized atlas, live muzzle, separate casters, true hit/ward/miss, zone teardown verified.');
