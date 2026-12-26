import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FREAK_SIZE,FREAK_TOW_ANCHOR,FREAK_TOW_ENVELOPE,freakTowAnchorWorld} from '../src/freak-size.mjs';
import {FREAK_ROOF_BERTH as b} from '../src/freak-roof-berth.mjs';
const raw=readFileSync(new URL('../assets/models/freak-native-fullbody-pigeon-smilodon.glb',import.meta.url));
const j=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());
let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
for(const m of j.meshes)for(const p of m.primitives){const a=j.accessors[p.attributes.POSITION];for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a.min[k]);hi[k]=Math.max(hi[k],a.max[k]);}}
const h=(hi[1]-lo[1])*2.7, span=(hi[0]-lo[0])*2.7;
assert(FREAK_SIZE===1.75);assert(Math.abs(h-1.357)<.02);assert(h*FREAK_SIZE>2.35&&h*FREAK_SIZE<2.45);
assert(span*FREAK_SIZE<2*FREAK_TOW_ENVELOPE.lateral,'flight wing span inside larger envelope');
const p={x:b.puller[0],y:b.puller[1],z:b.puller[2]},tow=freakTowAnchorWorld(p,b.yaw);
assert(Math.abs(tow.y-p.y-FREAK_TOW_ANCHOR.y*FREAK_SIZE)<1e-6);
assert(Math.abs(tow.x-p.x-FREAK_TOW_ANCHOR.z*FREAK_SIZE)<1e-6);
assert(p.x+FREAK_TOW_ENVELOPE.longitudinal<b.deck.maxX&&p.z+FREAK_TOW_ENVELOPE.lateral<b.deck.maxZ&&p.z-FREAK_TOW_ENVELOPE.lateral>b.deck.minZ,'nest rails clear');
console.log('Freak normalized mesh:',h.toFixed(2),'m →',(h*FREAK_SIZE).toFixed(2),'m, wings',(span*FREAK_SIZE).toFixed(2),'m; scaled tow anchor and roof envelope verified.');
