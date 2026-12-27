// Optional victim-only camera presentation. No world movement and no HUD flash.
export function createQuakeCameraTremor({camera,reducedMotion=()=>false}){
 let active=false,weight=0,clock=0;
 return {set(value){active=Boolean(value);},update(dt){clock+=Math.max(0,Math.min(.12,dt||0));const aim=active&&!reducedMotion()?1:0;weight+=(aim-weight)*(1-Math.exp(-dt*9));},draw(render){if(weight<.001)return render();
 const position=camera.position.clone(),q=camera.quaternion.clone();
 camera.position.x+=Math.sin(clock*32.1)*.018*weight;
 camera.position.y+=Math.sin(clock*28.4+.9)*.012*weight;
 camera.rotateZ(Math.sin(clock*24.7)*.0032*weight);camera.updateMatrixWorld(true);
 try{return render();}finally{camera.position.copy(position);camera.quaternion.copy(q);camera.updateMatrixWorld(true);}},reset(){active=false;weight=0;},status:()=>({active,weight})};
}
