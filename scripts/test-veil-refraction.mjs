import assert from 'node:assert/strict';
import {createVeilRefraction} from '../src/veil-refraction.mjs';
class Base {constructor(o){Object.assign(this,o);} dispose(){this.disposed=true;}}
class Physical extends Base {}
class Basic extends Base {}
const T={MeshBasicMaterial:Basic,MeshPhysicalMaterial:Physical,FrontSide:0};
const skinMat=new Base({name:'Skin',map:{}}),eyeMat=new Base({name:'Eyes',map:{}});
const skin={isMesh:true,material:skinMat,castShadow:true},eye={isMesh:true,material:eyeMat};
const veil=createVeilRefraction(T,{traverseVisible:fn=>[skin,eye].forEach(fn)});
assert.equal(veil.status(),'off');
veil.update(true,true);
const physical=skin.material;
assert(physical instanceof Physical);
assert.equal(physical.transmission,1);
assert.equal(physical.opacity,1);
assert.equal(physical.map,undefined);
assert.equal(physical.onBeforeCompile,undefined);
assert.equal(eye.material.visible,false);
assert.equal(skin.castShadow,false);
veil.update(true,false);
assert.equal(veil.status(),'simple');
assert(physical.disposed);
assert(skin.material instanceof Basic);
assert.equal(skin.material.opacity,.16);
veil.update(false,false);
assert.equal(veil.status(),'off');
assert.equal(skin.material,skinMat);
assert.equal(eye.material,eyeMat);
assert(skin.castShadow);
console.log('Native-only transmission, no mapped face, reduced fallback and exact material restoration.');
