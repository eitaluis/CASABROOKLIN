import assert from 'node:assert/strict';
import {createKhufuMotion,KHUFU_WALK} from '../src/khufu-movement.mjs';
const samples=[],heard=[];
const m=createKhufuMotion({onSound:(...a)=>heard.push(a)});
const p={x:3,y:13.175,z:14.05},state={point:p,heading:Math.PI/2,moving:true,zone:'hall',waiting:''};
for(let i=0;i<140;i++){
 p.x=Math.min(8.7,p.x+.026);
 samples.push(m.update(1/30,state,{visible:true,player:{x:12,y:13.175,z:12}}));
}
assert(samples.some(r=>r.mode==='trot'&&r.pace>.87));
assert.equal(m.update(.04,state,{visible:true,player:{x:p.x+1,y:p.y,z:p.z}}).pace,KHUFU_WALK+.012);
p.y+=.2;assert(m.update(.04,state,{visible:true,player:{x:20,y:p.y,z:p.z}}).pace<=.502);
state.moving=false;
const calm=[];
for(let i=0;i<100;i++)calm.push(m.update(1/30,state,{visible:true,clear:false,player:{x:p.x+2,y:p.y,z:p.z}}));
assert(calm.some(r=>r.look>.6));assert(!calm.some(r=>r.hop>0));
assert.equal(heard.filter(x=>x[0]==='khufu-greet').length,1);
const m2=createKhufuMotion();
const hop=[];
for(let i=0;i<130;i++)hop.push(m2.update(1/30,state,{visible:true,clear:true,player:{x:p.x+2,y:p.y,z:p.z}}));
assert(hop.some(r=>r.hop>.17));assert.equal(hop.at(-1).hop,0);
console.log('Khufu: paced trot, walking near Carter/ramps, restrained head look, optional safe hop and no greeting spam passed.');
