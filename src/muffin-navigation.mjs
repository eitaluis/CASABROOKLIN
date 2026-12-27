// A small, physically grounded quadruped navigation search. It uses the same
// walk platforms / ramps / stair curves and solid door leaves as the player.
// No graph shortcuts across walls, different levels or unloaded geometry.
const CELL=.46, EDGE=.55, BODY=.34, RAD=.115;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
export const MUFFIN_HOME=Object.freeze({x:7.0,y:13.175,z:7.7});
export const MUFFIN_TRAINING_WAIT=Object.freeze({x:-17.4,y:16.875,z:0});
// The magical archive overlaps the ordinary warehouse in X/Z. The player
// also ignores unrelated industrial colliders when standing on that spiral.
export function muffinRoomAt(p){
 if(p.y<-7.10)return 'library';
 if(p.y<12.75||p.y<=13.5&&p.z<-16.05)return 'archive';
 if(p.y>19.8&&p.x>15.0)return 'bedroom';
 if(p.y>16.45&&p.y<17.35&&p.x<-15.45)return p.z<-16.45?'infirmary':p.z>15.5?'arsenal':'training';
 return 'hall';
}
export const isMuffinHouse=zone=>['hall','training','library','archive','bedroom','infirmary','arsenal','terrace'].includes(zone);
const bin=(x,z)=>Math.floor(x/2.5)+':'+Math.floor(z/2.5);
class Heap {
 constructor(){this.a=[];}
 push(x){const a=this.a;let i=a.length;a.push(x);while(i){const p=(i-1)>>1;if(a[p].f<=x.f)break;a[i]=a[p];i=p;}a[i]=x;}
 pop(){const a=this.a,top=a[0],tail=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let k=i*2+1;if(k+1<a.length&&a[k+1].f<a[k].f)k++;if(a[k].f>=tail.f)break;a[i]=a[k];i=k;}a[i]=tail;}return top;}
}
function index(items){
 const result=new Map();for(const item of items){
  for(let x=Math.floor((item.minX-.24)/2.5);x<=Math.floor((item.maxX+.24)/2.5);x++)for(let z=Math.floor((item.minZ-.24)/2.5);z<=Math.floor((item.maxZ+.24)/2.5);z++){
   const id=x+':'+z;let cell=result.get(id);if(!cell)result.set(id,cell=[]);cell.push(item);
  }
 }return result;
}
export function createMuffinNavigation({platforms=()=>[],ramps=()=>[],curves=()=>[],colliders=()=>[],libraryReady=()=>false}={}){
 let supportIndex=new Map(),solidIndex=new Map(),revision=null,hasArchive=false;
 function refresh(){
  const p=platforms(),r=ramps(),c=curves(),solids=colliders();
  // Doors swap one collider for another. Even when count matches, preserve
  // the live door object identity for the next route and the current step.
  if(revision&&revision.p===p.length&&revision.r===r.length&&revision.c===c.length&&revision.solids.length===solids.length&&solids.every((s,i)=>s===revision.solids[i])&&revision.library===libraryReady())return;
  const tiles=p.map(q=>({...q,type:'flat'}));
  for(const a of r)if(a.width>0&&a.startZ!==a.endZ)tiles.push({type:'ramp',r:a,minX:a.centerX-a.width/2,maxX:a.centerX+a.width/2,minZ:Math.min(a.startZ,a.endZ),maxZ:Math.max(a.startZ,a.endZ)});
  for(const a of c)for(let i=1;i<(a.points?.length??0);i++){
   const b=a.points[i-1],d=a.points[i],h=(a.width??2.4)/2;tiles.push({type:'curve',a:b,b:d,h,minX:Math.min(b.x,d.x)-h,maxX:Math.max(b.x,d.x)+h,minZ:Math.min(b.z,d.z)-h,maxZ:Math.max(b.z,d.z)+h});
  }
  // The circular archive's lowest floor is not one of the stair landings.
  // Its visible cylinder is the actual walkable floor; no upper disc fills the void.
  if(libraryReady())tiles.push({type:'disc',height:-17.4,radius:13.1,cx:0,cz:-.5,minX:-13.1,maxX:13.1,minZ:-13.6,maxZ:12.6});
  hasArchive=c.some(c=>c.followCenterline&&c.points?.[0]?.y>12&&c.points?.at(-1)?.y< -5);supportIndex=index(tiles);solidIndex=index(solids);revision={p:p.length,r:r.length,c:c.length,solids:[...solids],library:libraryReady()};
 }
 function surfaces(x,z,y,limit=EDGE){
  const values=[];for(const q of supportIndex.get(bin(x,z))??[]){
   if(x<q.minX-.035||x>q.maxX+.035||z<q.minZ-.035||z>q.maxZ+.035)continue;
   let h=q.height;
   if(q.type==='disc'&&Math.hypot(x-q.cx,z-q.cz)>q.radius-RAD)continue;
   if(q.type==='ramp'){
    const r=q.r,t=(z-r.startZ)/(r.endZ-r.startZ);if(t<-.015||t>1.015||Math.abs(x-r.centerX)>r.width/2-RAD)continue;h=r.bottomY+(r.topY-r.bottomY)*Math.max(0,Math.min(1,t));
   }
   if(q.type==='curve'){
    const {a,b}=q,dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;if(len<1e-5)continue;
    const raw=((x-a.x)*dx+(z-a.z)*dz)/len;if(raw<-.30||raw>1.30)continue;const t=Math.max(0,Math.min(1,raw));
    if(Math.hypot(x-a.x-dx*t,z-a.z-dz*t)>q.h-RAD)continue;h=a.y+(b.y-a.y)*t;
   }
   if(Number.isFinite(h)&&Math.abs(h-y)<=limit&&!values.some(v=>Math.abs(v-h)<.045))values.push(h);
  }
  return values.sort((a,b)=>Math.abs(a-y)-Math.abs(b-y));
 }
 function clearPoint(p){
  const zone=hasArchive?muffinRoomAt(p):null;
  for(const c of solidIndex.get(bin(p.x,p.z))??[]){
   if(zone==='archive'&&c.walkingCollisionClass!=='archive')continue;
   if(zone&&c.walkingZones&&!c.walkingZones.includes(zone))continue;
   if(c.maxY<=p.y+.025||c.minY>=p.y+BODY)continue;
   if(p.x+RAD>c.minX&&p.x-RAD<c.maxX&&p.z+RAD>c.minZ&&p.z-RAD<c.maxZ)return false;
  }return true;
 }
 function clearSegment(a,b){
  const zone=hasArchive?muffinRoomAt(mix(a,b,.5)):null;
  // Continuous expanded slab intersection; discrete checks alone can miss a
  // very narrow baluster exactly between two samples at a diagonal turn.
  const tested=new Set();
  for(let x=Math.floor((Math.min(a.x,b.x)-RAD)/2.5);x<=Math.floor((Math.max(a.x,b.x)+RAD)/2.5);x++)for(let z=Math.floor((Math.min(a.z,b.z)-RAD)/2.5);z<=Math.floor((Math.max(a.z,b.z)+RAD)/2.5);z++)for(const c of solidIndex.get(x+':'+z)??[]){
   if(tested.has(c))continue;tested.add(c);
   if(zone==='archive'&&c.walkingCollisionClass!=='archive'||zone&&c.walkingZones&&!c.walkingZones.includes(zone))continue;
   if(c.minX>=Math.max(a.x,b.x)+RAD||c.maxX<=Math.min(a.x,b.x)-RAD||c.minZ>=Math.max(a.z,b.z)+RAD||c.maxZ<=Math.min(a.z,b.z)-RAD||c.minY>=Math.max(a.y,b.y)+BODY||c.maxY<=Math.min(a.y,b.y)+.025)continue;
   let enter=0,exit=1,possible=true;
   for(const [k,lo,hi] of [['x',c.minX-RAD,c.maxX+RAD],['z',c.minZ-RAD,c.maxZ+RAD],['y',c.minY-BODY,c.maxY-.025]]){
    const d=b[k]-a[k];if(Math.abs(d)<1e-9){if(a[k]<=lo||a[k]>=hi){possible=false;break;}continue;}
    const f=(lo-a[k])/d,t=(hi-a[k])/d;enter=Math.max(enter,Math.min(f,t));exit=Math.min(exit,Math.max(f,t));if(enter>=exit-1e-8){possible=false;break;}
   }
   if(possible)return false;
  }
  const count=Math.max(1,Math.ceil(distance(a,b)/.14));
  for(let i=1;i<=count;i++){const p=mix(a,b,i/count);
   const floor=surfaces(p.x,p.z,p.y,.26)[0];if(floor==null||!clearPoint(p))return false;
  }return true;
 }
 function nearest(p,radius=.85){
  for(const rad of [0,.24,.46,.69,radius])for(let i=0;i<(rad?12:1);i++){
   const x=p.x+Math.cos(i*Math.PI/6)*rad,z=p.z+Math.sin(i*Math.PI/6)*rad;
   for(const y of surfaces(x,z,p.y,.30)){const q={x,y,z};if(clearPoint(q))return q;}
  }return null;
 }
 function search(start,goal){
  if(!valid(start)||!valid(goal))return null;refresh();
  const end=nearest(goal);if(!end)return null;
  const initial={...start};if(!nearest(initial,.34))return null;
  if(distance(initial,end)<.55&&clearSegment(initial,end))return {step:()=>({status:'complete',path:[end]})};
  const heap=new Heap(),seen=new Map();let done=null,expanded=0;
  const score=p=>Math.hypot(p.x-end.x,p.z-end.z)+Math.abs(p.y-end.y)*2.05;
  const point=(i,j,y)=>({x:i*CELL,y,z:j*CELL});
  const id=(i,j,y)=>i+':'+j+':'+Math.round(y/.11);
  function push(i,j,p,back,g){const key=id(i,j,p.y);if(seen.get(key)?.g<=g)return;
   const node={p,i,j,key,back,g,f:g+score(p)*1.17};seen.set(key,node);heap.push(node);
  }
  const si=Math.round(start.x/CELL),sj=Math.round(start.z/CELL);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const y of surfaces((si+i)*CELL,(sj+j)*CELL,start.y)){
   const p=point(si+i,sj+j,y);if(clearPoint(p)&&clearSegment(initial,p))push(si+i,sj+j,p,null,distance(initial,p));
  }
  const cap=19000;
  function finish(n){const out=[end];for(let k=n;k;k=k.back)out.push(k.p);out.reverse();
   // Shortcuts only across nearly level segments. Preserve the actual sampled
   // ascending treads/turns rather than a smooth diagonal across stair voids.
   if(out.length>130)return {status:'complete',path:out,expanded};
   const simplified=[];let here=initial;
   for(let i=0;i<out.length;){let best=i;for(let j=Math.min(i+8,out.length-1);j>i;j--){if(Math.abs(out[j].y-here.y)<.22&&clearSegment(here,out[j])){best=j;break;}}
    here=out[best];simplified.push(here);i=best+1;
   }return {status:'complete',path:simplified,expanded};
  }
  return {step(budget=210,milliseconds=Infinity){if(done)return done;const deadline=performance.now()+milliseconds;for(let i=0;i<budget&&heap.a.length&&expanded<cap;i++){
   if(i>0&&i%10===0&&performance.now()>deadline)break;
   const h=heap.pop();if(seen.get(h.key)!==h)continue;expanded++;
   if(gap(h.p,end)<.75&&Math.abs(h.p.y-end.y)<.29&&clearSegment(h.p,end))return done=finish(h);
   for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)if(x||z){const a=h.i+x,b=h.j+z;
    for(const y of surfaces(a*CELL,b*CELL,h.p.y)){const p=point(a,b,y);
     if(clearPoint(p)&&clearSegment(h.p,p))push(a,b,p,h,h.g+gap(h.p,p)+Math.abs(y-h.p.y)*1.32);
    }
   }
  }return heap.a.length&&expanded<cap?{status:'searching',expanded}:done={status:'blocked',expanded};}};
 }
 return {refresh,search,clearSegment,nearest,surfaces,clearPoint};
}

export function createMuffinFollower({navigation,home=MUFFIN_HOME,trainingWait=MUFFIN_TRAINING_WAIT}={}){
 let position=null,yaw=0,mode='idle',path=[],search=null,goal=null,replan=0,refresh=0,wait=0,aim=null,lastInside=null,speed=0,lastReason='away',lastZone=null;
 const state=()=>({position:position?{...position}:null,yaw,mode,speed,path:path.length,searching:Boolean(search),reason:lastReason,goal:goal?{...goal}:null});
 function resetRoute(){path=[];search=null;goal=null;}
 function tick(dt,{active,zone,player,forward,grounded=true,combat=false,riding=false,airborne=false}={}){
  dt=Math.min(.1,Math.max(dt,0));replan-=dt;refresh-=dt;
  if(refresh<=0){navigation.refresh();refresh=.25;}
  // No travel behind a player outside the residence, in a boat, or in flight.
  const inside=active&&isMuffinHouse(zone)&&!riding&&!airborne;
  if(!position){if(!inside)return state();position=navigation.nearest(home,1.2);if(!position)return state();}
  if(inside&&grounded&&valid(player)&&!combat)lastInside={...player};
  let dest=null,reason='away';
  if(inside&&combat){reason='duel-wait';if(zone==='training'&&position.x<-18.2&&Math.abs(position.y-16.875)<.6)dest=trainingWait;}
  else if(inside&&!combat&&lastInside){
   reason='following';const direct=gap(position,lastInside),vertical=Math.abs(position.y-lastInside.y);
   if(direct<1.20&&vertical<.37)reason='beside';
   else if(direct<3.4&&vertical<.37&&forward){const desired={x:lastInside.x-forward.x*.72,y:lastInside.y,z:lastInside.z-forward.z*.72};dest=navigation.nearest(desired,.57)??lastInside;}
   else dest=lastInside;
  }
  if(reason!==lastReason||(inside&&zone!==lastZone)){resetRoute();replan=0;lastReason=reason;}
  lastZone=inside?zone:null;
  if(!dest){speed=0;mode=reason==='duel-wait'||reason==='away'?'sit':'idle';return state();}
  const remaining=distance(position,dest);
  if(remaining<.47){speed=0;mode=reason==='duel-wait'?'sit':'idle';return state();}
  // In a small nearby open space the cat follows directly. Otherwise update a
  // bounded incremental A*; it cannot starve rendering on a phone.
  if(remaining<3.2&&navigation.clearSegment(position,dest)){path=[{...dest}];search=null;goal={...dest};}
  else if(replan<=0&&(!goal||(!path.length&&!search)||(!search&&distance(goal,dest)>2.2&&distance(position,goal)<5.0))){
   search=navigation.search(position,dest);goal={...dest};path=[];replan=search?.step?0.35:0.9;
  }
  if(search){const s=search.step(145,2.8);if(s.status==='complete'){path=s.path;search=null;}else if(s.status==='blocked'){search=null;replan=.8;}}
  // Finish tight stair/door waypoints exactly; skipping the last 9 cm can
  // cut the corner across the rail and strand the cat on a valid landing.
  while(path.length&&distance(position,path[0])<.002)path.shift();
  aim=path[0];if(!aim||!navigation.clearSegment(position,aim)){if(aim){resetRoute();replan=.2;}speed=0;mode='idle';return state();}
  const d=distance(position,aim),walk=remaining<2.05?.27:remaining<3.8?.78:2.28;
  speed+=(walk-speed)*(1-Math.exp(-dt*11));
  const stride=Math.min(d,speed*dt),next=stride>=d?{...aim}:mix(position,aim,stride/d);
  const surface=navigation.surfaces(next.x,next.z,next.y,.28)[0];
  if(surface==null||!navigation.clearPoint(next)){resetRoute();speed=0;mode='idle';return state();}
  const wanted=Math.atan2(aim.x-position.x,aim.z-position.z);yaw+=Math.atan2(Math.sin(wanted-yaw),Math.cos(wanted-yaw))*Math.min(1,dt*12);
  // The path interpolates between exact floor-supported waypoint elevations;
  // choosing the nearest overlapped flat platform here would trap ascending
  // creatures at the ramp foot. Physics follows the validated slope.
  position=next;mode=speed>1.16?'run':speed>.47?'trot':'walk';
  return state();
 }
 return {tick,state};
}
