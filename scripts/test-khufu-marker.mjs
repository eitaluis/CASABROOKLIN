import assert from 'node:assert/strict';
import {createKhufuRoute,khufuLeg,khufuBallShot} from '../src/khufu-marker.mjs';

const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const paths=()=>({archive:[[8.45,13.175,-11.8],[8.45,13.175,-16.1],[20.45,-7,-16.1],[20.45,-7,-.5],[10.35,-7,-.5]],
 library:Array.from({length:20},(_,i)=>[10.35,-7-i*10.4/19,-.5])});
assert.equal(khufuLeg('library'),null);
for(const id of ['terrace','training','library','bedroom'])assert(khufuLeg(id,paths()).length>=7);
let busy=false,blocking=false,max=0,last=null;
const log=[], mock=createKhufuRoute({paths,courtFree:()=>!busy,onCue:e=>log.push(e),
 safeStep(a,b){if(last)assert(d(a,last)<1e-6,'no discontinuity'); if(blocking)return 'door'; max=Math.max(max,d(a,b));last=b;return '';}});
let entered=false,retreated=false;
for(let f=0;f<45000;f++){
 const old=mock.get();
 if(!entered&&old.zone==='training'){busy=true;entered=true;}
 if(busy&&entered&&old.zone==='hall'){busy=false;retreated=true;}
 mock.update(.033);
}
assert(retreated&&max<=.09500001);
for(const text of ['Prova o petisco','A bola atravessa o disco','Chama o Filipe','Vira de cabeça para baixo','Inclina a cabeça para escutar'])
 assert(log.some(e=>e.event===text),text);
blocking=true;
for(let f=0;f<200&&mock.get().waiting!=='door';f++)mock.update(.1);
assert.equal(mock.get().waiting,'door');
const stopped=mock.get().point;
for(let f=0;f<200;f++)mock.update(.1);
assert.deepEqual(mock.get().point,stopped);
blocking=false;mock.update(.1);assert(d(stopped,mock.get().point)>.1);
const a={x:-25.35,y:17.9,z:9.15},b={x:-25.35,y:22.8734,z:14.586};
assert(d(khufuBallShot(a,b,0),a)<1e-8);
assert(d(khufuBallShot(a,b,1.34),b)<1e-8);
assert(khufuBallShot(a,b,1.28).y>b.y);
console.log('Khufu marker: all 5 routines, physical route samples, obstacle hold/resume, reserved court retreat and independent ball shot passed.');

let hazard=true;
let terraceOpen=false;
const safer=createKhufuRoute({
 paths,courtFree:()=>true,
 available:to=>to!=='terrace'||terraceOpen,
 obstaclePatience:.4,
 safeStep:(a,b,edge)=>hazard&&edge.next==='training'&&b.z<8.9?'Passagem ocupada':''
});
for(let i=0;i<200;i++)safer.update(.033);
assert(safer.get().next!=='terrace','do not choose a physically closed terrace');
for(let i=0;i<150;i++)safer.update(.033);
assert(safer.get().next!=='training','temporarily blocked route is not retried immediately');
