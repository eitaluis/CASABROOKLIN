const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=t=>t*t*(3-2*t);
export function formalVictoryShot(state,player,opponent,playerForward,aspect=16/9){
 if(state?.phase!=='outro'||state.resultReason!=='ko'||!['player','opponent'].includes(state.outcome)||!player||!opponent)return null;
 const isPlayer=state.outcome==='player',actor=isPlayer?player:opponent,rival=isPlayer?opponent:player;
 const raw=isPlayer&&playerForward?playerForward:{x:rival.x-actor.x,z:rival.z-actor.z};
 const length=Math.hypot(raw.x,raw.z),fx=length>.001?raw.x/length:0,fz=length>.001?raw.z/length:1;
 const t=smooth(clamp((state.phaseSeconds??0)/.95,0,1));
 const portrait=clamp((1.16-aspect)/.65,0,1);
 const d=2.68-.81*t+.14*portrait;
 const h=isPlayer?1.49:1.59;
 // Waist-level lens rises only a touch during the push; aim up at the upper torso.
 const elevation=(isPlayer?1.03:1.10)+.05*t;
 const target={x:actor.x,y:actor.y+h,z:actor.z};
 const views=[1,-1].map(side=>({
  x:actor.x+d*(fx*.83+fz*.56*side),y:actor.y+elevation,z:actor.z+d*(fz*.83-fx*.56*side)
 }));
 return {target,views,fov:42-7*t+15*portrait};
}
