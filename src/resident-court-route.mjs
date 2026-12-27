import {HALL_HQ as plan,firstHallStairAnchors} from './hall-hq-plan.mjs?v=approved-20261227-01';
import {INFIRMARY_RECOVERY} from './physical-house-additions.mjs?v=approved-20261227-01';
// Authored traversable spines, with actual library/approach curve points supplied
// by the house. Each segment is checked against the live collision host.
const H=13.175,T=16.875,B=20.625;
const V=(x,y,z,zone)=>({x,y,z,zone});
const hall=(x,y,z)=>V(x,y,z,'hall'), train=(x,z)=>V(x,T,z,'training');
export const EXHIBITION_RINGS=Object.freeze([train(-26.05,5.1),train(-26.05,-4.9)]);
const tip=stage=>[
 train(-16.63,0),train(-18.80,0),train(-23.65,.35),train(-26.05,.35),stage
];
const ws=firstHallStairAnchors(-1),es=firstHallStairAnchors(1);
const west=[hall(...ws.foot),hall(...ws.start),hall(...ws.top),hall(...ws.landing),
 hall(-8.3,T,plan.crossZ),hall(-8.3,T,0),hall(-12.38,T,0),hall(-15.44,T,0)];
const high=[
 hall(12.55,B,0),hall(12.55,B,-.53),hall(8.3,B,-.53),hall(8.3,B,4.91),
 hall(7.24,B,4.91),hall(7.24,B,8.25),hall(10.02,B,8.27),hall(10.02,B,7.67),
 hall(10.02,T,1.20),hall(8.3,T,1.20),hall(8.3,T,plan.crossZ),
 hall(...es.landing),hall(...es.top),hall(...es.start),hall(...es.foot)
];
const archMouth=[hall(plan.library.x,H,plan.library.mouthZ),hall(plan.library.x,H,plan.library.doorZ+1.95)];
const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const same=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.z-b.z)<.025;
const seq=(points,zone)=>points.map(p=>V(p.x,p.y,p.z,zone));
function access(points,from,clear){
 let best=null;
 for(const route of points){
  let a=from,total=0,valid=true;
  for(const b of route){if(!clear(a,b)){valid=false;break;}total+=d2(a,b);a=b;}
  if(valid&&(!best||total<best.total))best={route,total};
 }
 return best?.route??null;
}
export function createResidentCourtRoute({readCurves=()=>[],clear=()=>true}={}){
 // Rare/cached bounded fallback on the *existing* ground floor. Every edge
 // remains below the same walkable roof and is checked by live solids.
 const floorCache=new Map();
 function groundToWest(start){
   const goal=west[0], key=start.x+':'+start.z;
   if(floorCache.has(key))return floorCache.get(key);
   if(clear(start,goal)){const r=[goal];floorCache.set(key,r);return r;}
   const cell=.68,s=rootS(start),g=rootS(goal);
   function rootS(v){return [Math.round(v.x/cell),Math.round(v.z/cell)];}
   const world=(i,j)=>hall(i*cell,H,j*cell),id=(i,j)=>i+','+j;
   const open=[], seen=new Map();
   const score=(p)=>Math.hypot(p.x-goal.x,p.z-goal.z);
   function push(i,j,prev,d){
     const k=id(i,j),p=world(i,j);
     if(p.x<-13.1||p.x>13.1||p.z<plan.rear+.15||p.z>9.46||seen.get(k)?.d<=d)return;
     const here={p,i,j,d,prev,s:d+score(p)};open.push(here);seen.set(k,here);
   }
   for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
    const v=world(s[0]+di,s[1]+dj);
    if(clear(start,v))push(s[0]+di,s[1]+dj,null,d2(start,v));
   }
   let route=null;
   for(let cap=0;cap<610&&open.length;cap++){
    open.sort((a,b)=>b.s-a.s);
    const h=open.pop(); if(seen.get(id(h.i,h.j))!==h)continue;
    if(Math.abs(h.i-g[0])<=2&&Math.abs(h.j-g[1])<=2&&clear(h.p,goal)){
      const back=[goal];for(let a=h;a;a=a.prev)back.push(a.p);route=back.reverse();break;
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j){
     const v=world(h.i+i,h.j+j);
     if(clear(h.p,v))push(h.i+i,h.j+j,h,h.d+cell*Math.hypot(i,j));
    }
   }
   // Only cache valid checked paths; closed doors never manufacture a route.
   if(route){
     const simplified=[];let from=start;
     for(let i=0;i<route.length;){
       let last=i;
       for(let j=Math.min(i+11,route.length-1);j>i;j--)if(clear(from,route[j])){last=j;break;}
       from=route[last];simplified.push(from);i=last+1;
     }
     route=simplified;floorCache.set(key,route);
   }
   return route;
 }

 function plan(from,ring=0){
  const dest=EXHIBITION_RINGS[ring]??EXHIBITION_RINGS[0];
  if(!from?.zone)return null;
  const p=V(from.x,from.seatFloorY??from.y,from.z,from.zone);let nodes=null;
  if(p.zone==='infirmary'){
   const crossing=INFIRMARY_RECOVERY.courtRoute.slice(0,3).reverse().map((point,i)=>V(...point,i===2?'training':'infirmary'));
   nodes=access([[...crossing,train(-19.2,-9.5),train(-24.5,-6.8),dest]],p,clear);
  }else if(p.zone==='training'){
   const frontage=[train(-18.8,0),train(-19.45,p.z),train(-23.65,.35),train(-26.05,.35)];
   nodes=access([[dest],...frontage.map(a=>[a,dest]),[frontage[1],frontage[2],frontage[3],dest]],p,clear);
  }else if(p.zone==='hall'&&Math.abs(p.y-H)<.27){
   // Prefer longitudinal side aisles around Thoth, chairs and the hearth.
   const choices=[[],[hall(-5.65,H,p.z)],[hall(p.x,H,8.72)],[hall(p.x,H,7.62),hall(-5.65,H,8.65)],
    [hall(5.65,H,p.z),hall(5.65,H,8.68)]];
   nodes=access(choices.map(x=>[...x,...west,...tip(dest)]),p,clear);
  }else if(p.zone==='hall'&&Math.abs(p.y-T)<.27){
   nodes=access(west.slice(3).map((a,i)=>[...west.slice(3+i),...tip(dest)]).concat([[...high.slice(9),...tip(dest)]]),p,clear);
  }else if(p.zone==='bedroom'||p.zone==='hall'&&Math.abs(p.y-B)<.27){
   // Only enter/leave the residential wing through its true corridor opening.
   // Room interiors behind closed side doors are not magically bypassed.
   const q=(x,z)=>V(x,B,z,'bedroom');
   const wing=p.zone==='bedroom'?[q(17.15,p.z),q(17.15,0),q(15.13,0),hall(14.66,B,0)]:[];
   const zOptions=[4.91,5.08,4.74,5.30,4.52];
   const lower=groundToWest(high.at(-1));
   if(lower)nodes=access(zOptions.map(z=>[...wing,...high.map(a=>Math.abs(a.z-4.91)<.001?{...a,z}:a),...lower,...west.slice(1),...tip(dest)]),p,clear);
  }else if(p.zone==='library'||p.zone==='archive'){
   const curves=readCurves();
   const spiral=curves.find(c=>c.points?.length>38&&c.points[0].y< -5.5&&c.points.at(-1).y< -16.2);
   const archive=curves.find(c=>c.followCenterline&&c.points?.[0]?.y>12&&c.points.at(-1).y< -5);
   if(!archive)return null;
   const arch=seq([...archive.points].reverse(),'archive');
   let entry=[];
   if(p.zone==='library'){
    if(p.y< -16.9&&spiral){
     const helix=seq([...spiral.points].reverse(),'library');
     const bottom=helix[0];
     const first=access([[bottom],[V(7.2,p.y,2.38,'library'),bottom],[V(p.x,p.y,2.38,'library'),V(7.2,p.y,2.38,'library'),bottom]],p,clear);
     if(!first)return null; entry=[...first,...helix.slice(1)];
    }else if(p.y< -6.8&&spiral){
     const helix=seq(spiral.points,'library'), i=helix.reduce((j,q,i)=>Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<Math.hypot(helix[j].x-p.x,helix[j].y-p.y,helix[j].z-p.z)?i:j,0);
     if(Math.hypot(helix[i].x-p.x,helix[i].y-p.y,helix[i].z-p.z)>1.1)return null;
     entry=helix.slice(0,i+1).reverse();
    }
   }else{
    const i=arch.reduce((j,q,i)=>Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<Math.hypot(arch[j].x-p.x,arch[j].y-p.y,arch[j].z-p.z)?i:j,0);
    if(Math.hypot(arch[i].x-p.x,arch[i].y-p.y,arch[i].z-p.z)>1.6)return null;
    arch.splice(0,i);
   }
   const lower=groundToWest(archMouth.at(-1));
   if(lower)nodes=access([[...entry,...arch,...archMouth,...lower,...west.slice(1),...tip(dest)]],p,clear);
  }
  if(!nodes)return null;
  const all=[p,...nodes];
  return all.filter((b,i)=>i===0||!same(b,all[i-1])||b.zone!==all[i-1].zone);
 }
 return {plan};
}
