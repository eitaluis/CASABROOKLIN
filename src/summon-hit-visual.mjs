// A local, one-pulse hit response for each summoned actor. No fullscreen flash,
// geometry duplication or per-frame material/texture allocation.
export function createSummonHitVisual(T,{root,model,height=1,width=.48,scale=.14,maxHealth=3}){
 const restPosition=model.position.clone(),restRotation=model.quaternion.clone(),white=new T.Color(0xffffff),
 away=new T.Vector3(),local=new T.Vector3(),axis=new T.Vector3(),q=new T.Quaternion();
 const mats=[...new Set((()=>{const m=[];model.traverse(n=>{if(n.isMesh)for(const a of Array.isArray(n.material)?n.material:[n.material])if(a?.emissive)m.push(a);});return m;})())]
  .map(m=>({m,base:m.emissive.clone(),strength:m.emissiveIntensity??1}));
 let age=Infinity,health=-1,sprite=null,canvas=null,ctx=null,texture=null;
 if(typeof document!=='undefined'){
  canvas=document.createElement('canvas');canvas.width=96;canvas.height=20;ctx=canvas.getContext('2d');
  if(ctx){
   texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
   sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));sprite.name='Vitalidade da invocação';
   sprite.visible=false;root.add(sprite);
   sprite.position.y=height/(root.scale.y||1);sprite.scale.set(width/(root.scale.x||1),width*.208/(root.scale.y||1),1);
  }
 }
 function setHealth(value,visible){
  if(!sprite)return;
  sprite.visible=Boolean(visible&&value>0);
  if(health===value)return;health=value;
  ctx.clearRect(0,0,96,20);
  for(let i=0;i<maxHealth;i++){
   const x=3+i*30;
   ctx.fillStyle='rgba(17,25,35,.90)';ctx.fillRect(x,3,26,14);
   ctx.strokeStyle='rgba(255,242,206,.9)';ctx.lineWidth=1.5;ctx.strokeRect(x+.5,3.5,25,13);
   if(i<value){ctx.fillStyle='#e9c978';ctx.fillRect(x+3,6,20,8);}
  }
  texture.needsUpdate=true;
 }
 function restore(){
  model.position.copy(restPosition);model.quaternion.copy(restRotation);
  for(const {m,base,strength} of mats){m.emissive.copy(base);m.emissiveIntensity=strength;}
 }
 return {
  trigger(attacker){
   if(!attacker)return;
   root.updateWorldMatrix(true,false);local.set(attacker.x,attacker.y,attacker.z);root.worldToLocal(local);
   away.copy(local).negate().setY(0);if(away.lengthSq()<.0001)away.set(0,0,-1);away.normalize();age=0;
  },
  update(dt,hp,visible){
   setHealth(hp,visible);
   if(!Number.isFinite(age))return;
   age+=Math.min(.125,Math.max(0,dt));
   restore();
   if(age>=.38){age=Infinity;return;}
   const recoil=Math.sin(Math.PI*Math.min(1,age/.38))*(1-age/.76);
   const meters=scale/(root.scale.x||1);
   model.position.addScaledVector(away,meters*recoil);
   axis.set(away.z,0,-away.x).normalize();q.setFromAxisAngle(axis,.18*recoil);model.quaternion.premultiply(q);
   const flash=age<.14?Math.sin(Math.PI*age/.14)*.42:0;
   if(flash>0)for(const {m,base,strength} of mats){m.emissive.copy(base).lerp(white,flash);m.emissiveIntensity=Math.max(strength,.68);}
  },
  get active(){return Number.isFinite(age);},
  dispose(){restore();if(sprite){root.remove(sprite);sprite.material.dispose();texture.dispose();}}
 };
}
