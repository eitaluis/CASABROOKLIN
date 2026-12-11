import fs from 'node:fs';
import {MeshoptSimplifier as M} from './package/meshopt_simplifier.js';
await M.ready;
const b=fs.readFileSync(process.argv[2]||'original.glb'); const n=b.readUInt32LE(12), doc=JSON.parse(b.subarray(20,20+n));const bin=b.subarray(28+n);
function a(i){const x=doc.accessors[i],v=doc.bufferViews[x.bufferView], off=bin.byteOffset+(v.byteOffset||0)+(x.byteOffset||0);return new (x.componentType===5126?Float32Array:Uint32Array)(bin.buffer,off,x.count*(x.type==='VEC2'?2:x.type==='VEC3'?3:x.type==='VEC4'?4:1));}
for(let i=0;i<2;i++){
 const {attributes:t,indices:id}=doc.meshes[i].primitives[0],norm=a(t.NORMAL),p=a(t.POSITION),uv=a(t.TEXCOORD_0),idx=a(id);
 const more=new Float32Array(p.length/3*5);for(let j=0;j<p.length/3;j++){more[j*5]=norm[j*3];more[j*5+1]=norm[j*3+1];more[j*5+2]=norm[j*3+2];more[j*5+3]=uv[j*2]*16;more[j*5+4]=uv[j*2+1]*16;}
 const target=Math.round(idx.length*.19/3)*3;
 const [f,error]=M.simplifyWithAttributes(idx,p,3,more,5,[.07,.07,.07,.14,.14],null,target,.025,['Permissive']);
 fs.writeFileSync('indices'+i+'.bin',Buffer.from(f.buffer,f.byteOffset,f.byteLength));console.log(i,idx.length/3,'→',f.length/3,'error',error);
}
