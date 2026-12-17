import assert from 'node:assert/strict';
import {createVeilRefraction} from '../src/veil-refraction.mjs';
class Base {constructor(o){Object.assign(this,{userData:{},visible:true,opacity:1},o);} clone(){return new Base({...this,userData:{}});} dispose(){this.disposed=true;}}
class Physical extends Base {}
class Basic extends Base {}
const T={MeshBasicMaterial:Basic,MeshPhysicalMaterial:Physical,FrontSide:0};
const skinMat=new Base({name:'Skin',map:{}}),eyeMat=new Base({name:'Eyes',map:{}});
const skin={isMesh:true,material:skinMat,castShadow:true},eye={isMesh:true,material:eyeMat};
const veil=createVeilRefraction(T,{traverseVisible:fn=>[skin,eye].forEach(fn)});
assert.equal(veil.status(),'off');
veil.update(.23,true);
assert.equal(skin.material.transmission,.23);assert.equal(eye.material.opacity,1-.23*1.7);assert(skin.castShadow);
veil.update(1,true);
const physical=skin.material;
assert(physical instanceof Physical);
assert.equal(physical.transmission,1);
assert.equal(physical.opacity,1);
assert.equal(physical.map,skinMat.map);
assert.equal(typeof physical.onBeforeCompile,"function");
const stub={fragmentShader:"#include <map_fragment>",uniforms:{}};physical.onBeforeCompile(stub);
assert(stub.fragmentShader.includes("mix(diffuseColor.rgb,vec3(1.),uVeilShade)"));assert.equal(stub.uniforms.uVeilShade.value,1);
assert.equal(eye.material.visible,false);
assert.equal(skin.castShadow,false);
veil.update(true,false);
assert.equal(veil.status(),'simple');
assert(physical.disposed);
assert(skin.material instanceof Base);
assert(Math.abs(skin.material.opacity-.16)<1e-8);
veil.update(false,false);
assert.equal(veil.status(),'off');
assert.equal(skin.material,skinMat);
assert.equal(eye.material,eyeMat);
assert(skin.castShadow);
console.log('Native-only transmission, no mapped face, reduced fallback and exact material restoration.');
