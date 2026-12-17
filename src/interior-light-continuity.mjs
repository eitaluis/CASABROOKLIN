// Keep the same shader light count on a doorway crossing. Static authored
// lamps become position/intensity sources, while gameplay lights remain owned
// by their effects. Six finite-range actual lights move only after fading.
export function createInteriorLightContinuity({THREE,scene,count=6}){
  const samples=[],known=new Set(), p=new THREE.Vector3();
  const lights=Array.from({length:count},()=>{
    const light=new THREE.PointLight(0xffdcc0,0,12,1.65);
    scene.add(light);return {light,source:null};
  });
  function register(root){
    root?.updateMatrixWorld(true);
    root?.traverse(light=>{
      if(!(light.isPointLight||light.isSpotLight||light.isHemisphereLight)||known.has(light)||!light.visible)return;
      known.add(light);light.visible=false;
      if(light.isHemisphereLight)return; // the shared world hemisphere remains stable
      samples.push({light,position:light.getWorldPosition(new THREE.Vector3()),range:Math.max(5,light.distance||10)});
    });
  }
  function update(player,inside,dt){
    p.copy(player);p.y+=1.5;
    const allowed=samples.filter(a=>inside&&p.distanceToSquared(a.position)<a.range*a.range)
      .sort((a,b)=>score(b)-score(a)).slice(0,count);
    function score(a){
      const d=p.distanceToSquared(a.position);
      const held=lights.some(s=>s.source===a)?1.19:1;
      return held*(d<a.range*a.range?1:0)*Math.min(5,a.light.intensity)/(3+d*.23);
    }
    const free=allowed.filter(a=>!lights.some(s=>s.source===a));
    const ease=1-Math.exp(-Math.max(0,Math.min(.1,dt))*13);
    for(const slot of lights){
      if(!allowed.includes(slot.source)&&slot.light.intensity<.014){
        slot.source=free.shift()??null;
        if(slot.source){
          slot.light.position.copy(slot.source.position);slot.light.color.copy(slot.source.light.color);
          slot.light.distance=slot.source.range;slot.light.decay=slot.source.light.decay;
        }
      }
      const target=allowed.includes(slot.source)?Math.min(5,slot.source.light.intensity):0;
      slot.light.intensity+=ease*(target-slot.light.intensity);
      if(target)slot.light.color.lerp(slot.source.light.color,ease);
    }
  }
  return {register,update,stats:()=>({sources:samples.length,shaderCount:lights.length,
    energy:lights.reduce((v,s)=>v+s.light.intensity,0)})};
}
