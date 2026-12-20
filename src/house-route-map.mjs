// Route diagram, not an architectural floor plan. Levels refer to the mansion,
// not the industrial floors of the warehouse underneath.
const rows=Object.freeze([
 ['quarter','3º','ALA DOS QUARTOS','GALERIA LESTE'],
 ['training','2º','TREINO','GALERIA OESTE · ANEXOS'],
 ['hall','1º','GRANDE SALÃO','ESCADAS AO FUNDO · TERRAÇO LESTE'],
 ['library','↓','BIBLIOTECA','PORTA DO OLHO NO FUNDO DO SALÃO']
]);
export function houseMapRow(zone,p){
 if(zone==='archive'||zone==='library')return 'library';
 if(['training','infirmary','arsenal'].includes(zone))return 'training';
 if(zone==='bedroom')return 'quarter';
 if(zone!=='hall')return null;
 if(p.y>19.45)return 'quarter';
 if(p.y>15.75)return 'training';
 return 'hall';
}
export function drawHouseRouteMap(ctx,zone,p){
 const selected=houseMapRow(zone,p);
 if(!selected)return false;
 ctx.save();
 ctx.clearRect(0,0,264,216);
 ctx.fillStyle='#172326';ctx.fillRect(0,0,264,216);
 ctx.fillStyle='#d9ba83';
 ctx.font='600 10px system-ui';ctx.fillText('ANDAR DA MANSÃO',15,20);
 ctx.strokeStyle='#695942';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(31,39);ctx.lineTo(31,166);ctx.stroke();
 rows.forEach(([id,level,name,route],i)=>{
  const active=id===selected, y=32+i*39;
  if(active){ctx.fillStyle='#2b3d40';ctx.fillRect(10,y-2,244,36);}
  ctx.fillStyle=active?'#f0d7a0':'#2a383a';
  ctx.beginPath();ctx.arc(31,y+16,10,0,2*Math.PI);ctx.fill();
  ctx.strokeStyle=active?'#f0d7a0':'#878479';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle=active?'#182426':'#e6d8ba';ctx.textAlign='center';
  ctx.font='700 11px system-ui';ctx.fillText(level,31,y+19.8);
  ctx.textAlign='left';ctx.fillStyle='#eee5cf';ctx.font='650 14px system-ui';ctx.fillText(name,49,y+13);
  ctx.fillStyle=active?'#f2ce8d':'#abb8b2';ctx.font='550 10px system-ui';ctx.fillText(route,50,y+26);
 });
 ctx.fillStyle='#b7b8a9';ctx.font='500 9.5px system-ui';ctx.fillText('ENTRADA DA DOCA PELO PASSADIÇO',15,204);
 ctx.restore();return true;
}
