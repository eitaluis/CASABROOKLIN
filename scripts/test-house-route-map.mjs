import assert from 'node:assert/strict';
import {drawHouseRouteMap,houseMapRow} from '../src/house-route-map.mjs';
const texts=[];
const ctx={save(){},restore(){},clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},fillText(s){texts.push(s);}};
assert.equal(houseMapRow('dock',{y:13.175}),null);assert.equal(drawHouseRouteMap(ctx,'dock',{y:13.175}),false);
for(const [zone,y,wanted] of [['hall',13.175,'hall'],['hall',16.875,'training'],['hall',20.625,'quarter'],['training',16.875,'training'],['bedroom',20.625,'quarter'],['archive',12,'library'],['library',-7,'library']]){
 assert.equal(houseMapRow(zone,{y}),wanted);
 assert(drawHouseRouteMap(ctx,zone,{y}));
}
assert(texts.includes('OLHO DE HÓRUS · DESCER')&&texts.includes('GALERIA OESTE')&&texts.includes('GALERIA LESTE')&&texts.includes('ENTRADA DA DOCA PELO PASSADIÇO'));
console.log('Physical route labels agree with three galleries, archive stair, and draft leaves the flyover map unchanged.');
