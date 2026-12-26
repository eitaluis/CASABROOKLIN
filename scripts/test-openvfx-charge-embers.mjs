import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createOpenVfxSpellLayer,spellAtlasCell,reclaimOpenVfxSpellAtlases,openVfxAtlasStatus} from '../src/openvfx-charge-embers.mjs?v=mobile-duel-20261226';
import {createHadiChargeVfx} from '../src/hadi-charge-vfx.mjs';
for(const name of ['arcane.wands','fire.arcing-embers']){
 const f=new URL('../assets/vfx/openvfx/'+name+'.json',import.meta.url),j=JSON.parse(readFileSync(f));
 const digest=createHash('sha256').update(readFileSync(new URL('../assets/vfx/openvfx/'+name+'.png',import.meta.url))).digest('hex');
 assert.equal(digest,j.sha256);assert.equal(j.license,'Zlib');
 for(let i=0;i<j.frames;i++){const [x,y,w,h]=spellAtlasCell(i);assert(x>=0&&y>=0&&x+w<=1&&y+h<=1);}
}
let reads=0;const loader={load(url,done){reads++;done();return new T.Texture();}};
const root=new T.Group(),camera=new T.PerspectiveCamera(),point=new T.Vector3(2,3,4);
const a=createOpenVfxSpellLayer({T,root,camera,id:'motes',tint:0xffa32d,loader});
const b=createOpenVfxSpellLayer({T,root,camera,id:'motes',tint:0xffd982,loader});
assert.equal(reads,1);assert(a.paint({point,progress:.6,size:3.65,maxFrame:24}));
assert(b.paint({point:new T.Vector3(0,1,2),progress:.3,size:3.8,maxFrame:24}));assert(a.mesh.position.equals(point));
assert(!a.mesh.material.uniforms.tint.value.equals(b.mesh.material.uniforms.tint.value));assert(!a.mesh.material.uniforms.cell.value.equals(b.mesh.material.uniforms.cell.value));
const h=createHadiChargeVfx({T,root,camera,loader,applySpark:()=>{}});assert(h.present('opponent',point,.2));assert.equal(reads,1);
const group=root.getObjectByName('HA-DI · partículas douradas convergentes · opponent');assert(group.position.equals(point));assert(group.getObjectByName('OpenVFX · motes').visible);
h.resetNpc();assert(!group.visible);
const embers=createOpenVfxSpellLayer({T,root,camera,id:'embers',loader});assert.equal(reads,2);assert(embers.paint({point,progress:.2,size:3.8}));
embers.hide();assert(!embers.mesh.visible);a.dispose();assert(!root.children.includes(a.mesh));assert(b.mesh.visible);
b.hide();assert.equal(reclaimOpenVfxSpellAtlases(T,performance.now()+16000),2);assert(openVfxAtlasStatus(T).every(a=>a.reclaimed));assert(b.paint({point,progress:.3,size:3.8}));assert.equal(reads,2);assert.equal(openVfxAtlasStatus(T).find(a=>a.id==='motes').reclaimed,false);assert.equal(reclaimOpenVfxSpellAtlases(T,performance.now()+100),0);
console.log('Original OpenVFX atlases sha256 verified; shared texture, independently tinted/timed charge, true staff center, embers and cleanup PASS.');
