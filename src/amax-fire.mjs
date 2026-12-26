// Gameplay timing and transient fire, independent of render rate and asset loading.
export const AMAX_RANGE = 11;
export const AMAX_BURN = 3.2;
export const amaxFlight = distance => Math.min(.76, Math.max(.22, distance / 15));
export function createAmaxTimeline({impact,burn,endBurn,zoneOf}){
  let shot=null;
  const fires=new Map();
  function ignite(target,duration=AMAX_BURN){
    const id=target.key;
    if(!id)return;
    let f=fires.get(id);
    if(!f){
      if(fires.size>=8){const [old,e]=fires.entries().next().value;endBurn(old,e.target);fires.delete(old);}
      fires.set(id,f={target,left:0});
    }
    f.target=target;f.left=duration;
  }
  function launch(data){shot={...data,left:data.duration};}
  function update(dt){
    const zone=zoneOf();
    if(shot){
      if(shot.zone!==zone)shot=null;
      else if((shot.left-=dt)<=1e-7){const s=shot;shot=null;impact(s);}
    }
    for(const [key,f] of fires){
      f.left-=dt;
      if(f.left<=0 || !f.target.alive?.()){
        endBurn(key,f.target);fires.delete(key);
      }else burn(key,f.target,f.target.zone===zone,dt);
    }
  }
  return {ignite,launch,update,status:()=>({inFlight:!!shot,burning:[...fires.values()].map(f=>f.target.kind)})};
}
// Scope the broad ray to tangible, visible scene meshes. Roof/floor/wall still
// collide with the shot, but are never removed or left burning.
export function makeFireSurfacePicker(T,root){
  const ray=new T.Raycaster(),direction=new T.Vector3(),n=new T.Vector3(),size=new T.Vector3(),normalMatrix=new T.Matrix3();
  const decoration=/coluna|estante|mesa|cadeira|banco|tapete|tecido|livro|papiro|caix|vas[oo]|barril|wooden crate|urn|shelf|table|chair|book|barrel|cart|basket/i;
  const frame=/calcário opaco|parede|wall|porta|door|escada|stair|piso|floor|fundação|alvenaria|solo|ground|telhado|roof|ponte|bridge|grade|rail/i;
  const skip=/grimório · efeitos|carter ara|player model|névoa|spark|particle|fire renderer|sky|atmosfera|câmera|círculos ·|occlusion collider|invisible/i;
  const ignored=new Set();
  return function pick(origin,forward,distance=AMAX_RANGE){
    const scope=typeof root==='function'?root():root;
    if(!scope)return null;
    const meshes=[];ignored.clear();
    scope.traverseVisible(o=>{
      if(!o.isMesh || !o.material || o.isInstancedMesh || o.isSkinnedMesh ||
         [].concat(o.material).every(m=>!m.visible || (m.transparent&&m.opacity<.04)))return;
      for(let p=o;p&&p!==scope;p=p.parent)if(skip.test(p.name)){ignored.add(o);break;}
      if(!ignored.has(o))meshes.push(o);
    });
    direction.copy(forward).normalize();ray.set(origin,direction);ray.near=.18;ray.far=distance;
    const hit=ray.intersectObjects(meshes,false)[0];
    if(!hit)return null;
    const {point,object,face}=hit;
    const names=[]; for(let p=object;p&&p!==scope;p=p.parent)names.push(p.name);
    if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
    const scale=object.getWorldScale(new T.Vector3());
    object.geometry.boundingBox.getSize(size).multiply(scale.set(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z)));
    const big=[size.x,size.y,size.z].filter(x=>x>6).length>=2;
    if(face)n.copy(face.normal).applyNormalMatrix(normalMatrix.getNormalMatrix(object.matrixWorld));
    else n.copy(direction).negate();
    const contact=point.clone().addScaledVector(n,.085);
    return {key:'surface:'+object.uuid,point:contact,mesh:object,surfacePoint:point.clone(),normal:n.clone(),solid:names.some(x=>frame.test(x)) || (big&&!names.some(x=>decoration.test(x))),
      alive:()=>Boolean(object.parent)&&object.visible, follow:()=>contact};
  };
}

// Actor auto-aim should be forgiving in front, never find something through a
// floor or wall. Measured chest distance decides ties, not registry insertion.
// Return only physical contacts in the fixed hand-origin ray. No homing when
// a person is off-axis, and no hidden camera vector changes the strike.
export function amaxLane(origin,direction,point){
  const offset=point.clone().sub(origin),along=offset.dot(direction);
  return {along,error:offset.addScaledVector(direction,-along).length()};
}
// Unlike repair sight (feet + fixed offsets), fire checks its actual height.
// Low furniture cannot block a shot that passes above it, but solid walls do.
export function amaxSegmentClear(start,end,colliders=[],ignore=null){
  for(const box of colliders){
    if(box===ignore)continue;
    let entry=.025,exit=.995;
    for(const axis of ['x','y','z']){
      const capital=axis.toUpperCase(),a=start[axis],delta=end[axis]-a,lo=box['min'+capital],hi=box['max'+capital];
      if(!Number.isFinite(lo)||!Number.isFinite(hi)){entry=2;break;}
      if(Math.abs(delta)<1e-8){if(a<lo||a>hi){entry=2;break;}continue;}
      const t0=(lo-a)/delta,t1=(hi-a)/delta;
      entry=Math.max(entry,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
      if(entry>exit)break;
    }
    if(entry<=exit)return false;
  }
  return true;
}
export function chooseAmaxChest({origin,direction,range,targets,clear}){
  let best=null;
  for(const target of targets){
    const chest=target.chest?.();
    if(!chest||target.alive?.()===false)continue;
    const d=chest.clone().sub(origin),distance=d.length();
    const facing=d.x*direction.x+d.z*direction.z, horizontal=Math.hypot(d.x,d.z)*Math.hypot(direction.x,direction.z);
    if(distance<=.12||distance>range||horizontal<1e-6||facing/horizontal<.79||Math.abs(d.y)>2.75||!clear(target,chest,distance))continue;
    if(!best||distance<best.distance)best={target,chest,distance};
  }
  return best;
}
