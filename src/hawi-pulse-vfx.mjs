// OpenVFX Sword Wave (Zlib), recentered original flight frames; Vinish.dev arcs/impact CC BY 4.0.
// Presentation receives authoritative collision events; it never computes or applies damage.
const ROOT=new URL('../assets/vfx/hawi/',import.meta.url);
export const HAWI_ATLASES=Object.freeze({
  wave:'openvfx-crescent-flight-centered.png', arc:'sword_slash_arc_sheet_1024.png', impact:'impact_ring_sheet_512.png'
});
export const HAWI_VISUAL_SCALE=2.35;
export const HAWI_OPACITY=Object.freeze({flight:.68,release:.28,impact:.66,miss:.50});
const clamp=x=>Math.max(0,Math.min(1,x));
export function hawiAtlasCell(frame,dimension,grid=8,frames=grid*grid){
  const k=Math.max(0,Math.min(frames-1,Math.floor(frame))),margin=1/dimension;
  return [k%grid/grid+margin,1-(Math.floor(k/grid)+1)/grid+margin,1/grid-2*margin,1/grid-2*margin];
}
export function createHawiPulseVfx({T,root,camera,mobile=false,loader=new T.TextureLoader()}){
  const atlas={},pool=[],live=new Map(),temp=new T.Vector3(),view=new T.Vector3(),inv=new T.Quaternion(),normal0=new T.Vector3(0,0,1);
  const geometry=new T.PlaneGeometry(1,1);
  const group=new T.Group();group.name='HA-WI · pressão mágica';root.add(group);
  let loaded=false,epoch=0;
  function prepare(){
    if(loaded)return;
    loaded=true;let batch=++epoch;
    for(const [id,file] of Object.entries(HAWI_ATLASES)){
      atlas[id]=loader.load(new URL(file+'?v=single-wave-20261226',ROOT).href, texture=>{
        if(batch!==epoch){texture.dispose();return;}
        texture.userData.hawiReady=true;
      },undefined,()=>{});
      atlas[id].colorSpace=T.SRGBColorSpace;atlas[id].generateMipmaps=false;
      atlas[id].minFilter=atlas[id].magFilter=T.LinearFilter;
    }
  }
  function sprite(id){
    const material=new T.ShaderMaterial({
      uniforms:{atlas:{value:atlas[id]},cell:{value:new T.Vector4(0,0,1,1)},strength:{value:0}},
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform sampler2D atlas; uniform vec4 cell; uniform float strength; varying vec2 vUv;
      void main(){vec4 c=texture2D(atlas,cell.xy+vUv*cell.zw);float l=max(c.r,max(c.g,c.b));
      vec3 col=mix(vec3(.16,.52,.90),vec3(.92,.99,1.),smoothstep(.25,.94,l));
      float opacity=c.a*strength*smoothstep(.025,.20,l)*mix(.38,.91,l);
      gl_FragColor=vec4(col,opacity);
      #include <colorspace_fragment>
      }`,transparent:true,blending:T.NormalBlending,depthWrite:false,depthTest:true,toneMapped:false,side:T.DoubleSide
    });
    const mesh=new T.Mesh(geometry,material);mesh.name='HA-WI · '+id;mesh.visible=false;mesh.renderOrder=66;group.add(mesh);return mesh;
  }
  function make(){
    const rec={wave:sprite('wave'),arc:sprite('arc'),impact:sprite('impact'),origin:new T.Vector3(),end:new T.Vector3(),direction:new T.Vector3(),contact:new T.Vector3(),normal:new T.Vector3(),busy:false};
    pool.push(rec);return rec;
  }
  function hide(rec){rec.wave.visible=rec.arc.visible=rec.impact.visible=false;}
  function free(rec){hide(rec);rec.busy=false;rec.wardContact=null;live.delete(rec.id);}
  function borrow(id){
    const old=live.get(id);if(old)return old;
    let r=pool.find(p=>!p.busy);
    if(!r&&pool.length<(mobile?6:10))r=make();
    if(!r){r=live.values().next().value;free(r);}
    r.id=id;r.busy=true;live.set(id,r);hide(r);return r;
  }
  function paint(mesh,id,frame,point,width,height,alpha,angle=0,n=null){
    if(!atlas[id]?.userData.hawiReady||alpha<=0){mesh.visible=false;return;}
    const uniforms=mesh.material.uniforms;uniforms.atlas.value=atlas[id];
    uniforms.cell.value.set(...(id==='wave'?hawiAtlasCell(frame,640,5,13):hawiAtlasCell(frame,id==='impact'?512:1024)));uniforms.strength.value=alpha;
    mesh.position.copy(point);
    if(n)mesh.quaternion.setFromUnitVectors(normal0,n);
    else{mesh.quaternion.copy(camera.quaternion);mesh.rotateZ(angle);}
    mesh.scale.set(width*HAWI_VISUAL_SCALE,height*HAWI_VISUAL_SCALE,1);mesh.visible=true;
  }
  function event(phase,data){
    if(data?.id==null)return;
    if(phase==='launch'){
      if(!data.origin||!data.point)return;prepare();
      const r=borrow(data.id);r.origin.copy(data.origin);r.end.copy(data.point);r.direction.subVectors(r.end,r.origin).normalize();
      r.wardContact=data.wardContact??null;r.age=0;r.launchAge=0;r.duration=Math.max(.07,data.duration||.4);r.phase='flight';r.swing=data.swing||1;
    }else{
      const r=live.get(data.id);if(!r)return;
      if(!['impact','blocked','miss'].includes(phase))return;
      r.phase=phase;r.age=0;r.contact.copy(data.point||r.end);r.normal.copy(data.normal||r.direction.clone().negate()).normalize();
    }
  }
  function clear(){for(const r of [...live.values()])free(r);}
  function release(){
    clear();epoch++;loaded=false;for(const a of Object.values(atlas))a.dispose();
    for(const r of pool){for(const m of [r.wave,r.arc,r.impact])m.material.uniforms.atlas.value=null;}
    for(const key of Object.keys(atlas))delete atlas[key];
  }
  function update(dt,active=true,retain=false){
    if(!active&&!retain){if(loaded)release();return;}
    const d=Math.max(0,Math.min(.12,dt));
    for(const r of live.values()){
      r.age+=d;r.launchAge+=d;hide(r);
      view.copy(r.direction).applyQuaternion(inv.copy(camera.quaternion).invert());
      const angle=Math.hypot(view.x,view.y)>.10?Math.atan2(view.y,view.x):Math.PI/6;
      if(r.launchAge<.27){
        const u=clamp(r.launchAge/.27),twist=r.swing%2===0?-.52:.48;
        paint(r.arc,'arc',6+29*u,r.origin,.81,.81,(1-u*.75)*HAWI_OPACITY.release,angle+twist);
      }
      if(r.phase==='flight'){
        const u=clamp(r.age/r.duration);temp.copy(r.origin).lerp(r.end,u);
        const ward=r.wardContact?.();if(ward){const along=ward.clone().sub(r.origin).dot(r.direction)-.08,travel=temp.distanceTo(r.origin);if(along>.05&&travel>along)temp.copy(r.origin).addScaledVector(r.direction,along);}
        // One authored crescent per physical release. No loop, afterimages or repeating wave trains.
        const grow=1.68+.36*u;
        paint(r.wave,'wave',u*12,temp,grow,grow,HAWI_OPACITY.flight,angle);
        if(r.age>r.duration+.65)free(r);  // bounded even if interrupted or an event is lost
      }else if(r.phase==='miss'){
        const u=clamp(r.age/.20);temp.copy(r.contact).addScaledVector(r.direction,.55*u);
        paint(r.wave,'wave',12,temp,2.04,2.04,(1-u)*HAWI_OPACITY.miss,angle);
        if(u>=1)free(r);
      }else {
        const u=clamp(r.age/(r.phase==='blocked'?.34:.28));
        temp.copy(r.contact);if(r.phase==='blocked')temp.addScaledVector(r.normal,.034);
        const size=(r.phase==='blocked'?1.05:.66)+u*.22;
        paint(r.impact,'impact',u*42,temp,size,size,(1-u)*HAWI_OPACITY.impact,0,r.phase==='blocked'?r.normal:null);
        if(u>=1)free(r);
      }
    }
  }
  return {prepareGpu(){prepare();const r=pool[0]??make();for(const [id,m] of [['wave',r.wave],['arc',r.arc],['impact',r.impact]])m.material.uniforms.atlas.value=atlas[id];return group;},event,prepare,update,clear,release,snapshot:()=>({loaded,live:[...live.values()].map(r=>({id:r.id,phase:r.phase,age:r.age,position:(r.phase==='flight'?r.wave.position:r.impact.position).toArray()})),pool:pool.length})};
}
