import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createThirdPersonController } from '../src/third-person.js';

const pack=JSON.parse(readFileSync(new URL('../assets/animations/carter-movement.ara-pack.json',import.meta.url)));
assert.equal(pack.animations.find(a=>a.id==='ninjajump_start').motion.frames,30);
assert.equal(pack.animations.find(a=>a.id==='jump_land').motion.frames,39);
const style=readFileSync(new URL('../src/mobile-hud.css',import.meta.url),'utf8');
assert.match(style, /body\[data-touch-mode="duel"\] #mobile \.actions :is\(\[data-action="run"\],#falconCast\)/);

function eventTarget(fields={}){
  const events={};
  return {...fields,style:{},addEventListener(name,fn){(events[name]??=[]).push(fn);},
    dispatch(name,data){for(const fn of events[name]??[])fn({preventDefault(){},...data});}};
}
for(const touch of [false,true]){
  const button=eventTarget({dataset:{action:'jump'}});
  globalThis.window=eventTarget({innerWidth:touch?780:1100,innerHeight:550,matchMedia:()=>({matches:touch})});
  globalThis.document=eventTarget({getElementById:()=>null,querySelectorAll:()=>[button]});
  const model=new THREE.Object3D(), log=[];
  const character={model,height:1.78,jump(opts){log.push(['jump',opts.nominalAirtime]);return true;},
    land(){log.push(['land',model.position.y]);return true;},updateFallback(){}};
  const zones=Object.fromEntries(Object.entries({dock:.295,hall:13.175,training:16.875})
    .map(([name,y])=>[name,{bounds:[-12,12,-12,12],base:y,pos:[0,y,0]}]));
  const controller=createThirdPersonController({THREE,canvas:eventTarget(),camera:new THREE.PerspectiveCamera(58,1.5),character,zones,colliders:[]});
  const go=()=>touch?button.dispatch('pointerdown',{pointerId:1}):window.dispatch('keydown',{code:'Space',repeat:false});
  for(const [name,z] of Object.entries(zones)){
    controller.teleport(name);
    if(name==='training')controller.setDuelTarget(new THREE.Vector3(0,z.base,-4),true);
    controller.setLocked(true);
    go();assert.equal(log.length,0);
    controller.setLocked(false);
    go();go();assert.equal(log.length,1,'cannot chain a second jump in air');
    let ytop=z.base;
    for(let i=0;i<120;i++){controller.update(1/60);ytop=Math.max(ytop,model.position.y);}
    assert(ytop-z.base>1.03&&ytop-z.base<1.16);
    assert.deepEqual(log.map(c=>c[0]),['jump','land']);
    assert(Math.abs(log[0][1]-2*4.6/9.3)<1e-8);
    assert.equal(log[1][1],z.base);
    window.dispatch('keydown',{code:'Space',repeat:true});
    assert.equal(log.length,2,'holding the key does not bunny-hop');
    log.length=0;
  }
}
console.log('KinemIQ clips present; one jump/landing by Space or touch in dock, hall and training; duel keeps the touch jump; locked controls and key repeat do not trigger a jump.');
