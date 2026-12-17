import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const JAGUAR_RULES=Object.freeze({cost:32,windup:.72,minRange:3,maxRange:10.8,life:4.8});
const meshUrl=name=>new URL('../assets/models/'+name,import.meta.url).href;
export function createWaltJaguar({THREE:T,root,canStand,hand,contact,load=url=>new GLTFLoader().loadAsync(url)}){
  const dir=new T.Vector3(), point=new T.Vector3(), from=new T.Vector3(), start=new T.Vector3(), aim=new T.Vector3();
  const burst=new T.Mesh(new T.SphereGeometry(.23,10,7),new T.MeshBasicMaterial({color:0xffca73,transparent:true,depthWrite:false}));
  burst.visible=false;root.add(burst);
  let staff,cat,mixer,idle,run,loadFailed=false,pending,phase='off',age=0,blocked=false;
  const ready=()=>!!(staff&&cat&&idle&&run)&&!loadFailed;
  function prepare(){
    return pending??=Promise.all([load(meshUrl('rune-staff-vinish.glb')),load(meshUrl('jaguar-vinish.glb'))]).then(([s,g])=>{
      const i=g.animations.find(c=>c.name==='Idle'),r=g.animations.find(c=>c.name==='Run');
      if(!i||!r)throw Error('Clipes nativos da onça ausentes');
      staff=new T.Group();s.scene.position.y=-.91;staff.add(s.scene);staff.name='Cajado próprio de Walt';staff.visible=false;root.add(staff);
      cat=g.scene;cat.name='Onça-pintada · Vinish';cat.visible=false;cat.traverse(o=>{if(o.isMesh)o.castShadow=true;});root.add(cat);
      mixer=new T.AnimationMixer(cat);
      const planted=clip=>{const copy=clip.clone();for(const tr of copy.tracks){if(!/(^|[/.])Root.position$/i.test(tr.name))continue;for(let i=0;i<tr.values.length;i+=3){tr.values[i]=tr.values[0];tr.values[i+2]=tr.values[2];}}return copy;};
      idle=mixer.clipAction(planted(i));run=mixer.clipAction(planted(r));return true;
    }).catch(error=>{loadFailed=true;console.warn('[Onça-pintada de Walt]',error);return false;});
  }
  function reset(){phase='off';age=0;blocked=false;if(cat)cat.visible=false;if(staff)staff.visible=false;burst.visible=false;mixer?.stopAllAction();}
  function summon(){if(!ready()||phase!=='off')return false;phase='tell';age=0;blocked=false;staff.visible=true;return true;}
  function update(dt,owner,target){
    if(!ready()||phase==='off')return;
    age+=dt;const floor=owner.y;
    if(phase==='tell'){
      staff.position.copy(hand());staff.rotation.set(.90-age*1.4,0,-.63);
      burst.position.copy(staff.position);burst.visible=true;burst.material.opacity=.32+age*.6;
      if(age<JAGUAR_RULES.windup)return;
      start.copy(staff.position);dir.copy(target).sub(owner).setY(0).normalize();
      aim.copy(owner);aim.y=floor;
      for(let i=1;i<=22;i++){point.copy(owner).addScaledVector(dir,i*.10);point.y=floor;if(!canStand(point,.34))break;aim.copy(point);}
      phase='toss';age=0;return;
    }
    if(phase==='toss'){
      const f=Math.min(1,age/.64), arc=Math.sin(f*Math.PI)*.68;
      staff.position.copy(start).lerp(aim,f);staff.position.y+=arc;staff.rotation.z+=dt*7.5;
      burst.position.copy(staff.position);burst.material.opacity=.59;
      if(f===1){cat.position.copy(aim);cat.rotation.y=Math.atan2(dir.x,dir.z);cat.visible=true;idle.reset().play();phase='morph';age=0;}
      return;
    }
    if(phase==='catch'){staff.position.copy(hand());if(age>.24)reset();return;}
    if(phase==='morph'){
      const f=Math.min(1,age/.31);cat.scale.setScalar(.82+.18*f);
      burst.position.copy(cat.position).y+=.37;burst.scale.setScalar(1+2.2*f);burst.material.opacity=.7*(1-f);
      staff.visible=f<.38;mixer.update(dt);
      if(f===1){phase='run';age=0;burst.visible=false;idle.stop();run.reset().play();}
      return;
    }
    if(phase==='run'||phase==='stand'){
      mixer.update(dt);
      if(phase==='run'){
        from.copy(cat.position);dir.copy(target).sub(from).setY(0);const range=dir.length();
        if(range<=.85||age>JAGUAR_RULES.life){phase='return';age=0;start.copy(cat.position);return;}
        dir.normalize();point.copy(from).addScaledVector(dir,Math.min(.22,dt*3.4,range-.72));
        const hit=contact(from,point);
        if(hit){blocked=true;phase='stand';age=0;run.stop();idle.reset().play();return;}
        if(!canStand(point,.34)){phase='stand';age=0;run.stop();idle.reset().play();return;}
        cat.position.copy(point);cat.rotation.y=Math.atan2(dir.x,dir.z);
      }else if(age>.40){phase='return';age=0;start.copy(cat.position);}
      return;
    }
    const f=Math.min(1,age/.62);cat.visible=f<.27;cat.scale.setScalar(1-.35*f);
    burst.visible=f<1;burst.position.copy(start).lerp(hand(),f);burst.position.y+=Math.sin(Math.PI*f)*.68;
    burst.material.opacity=.75*(1-f);burst.scale.setScalar(1.15);
    if(f===1){staff.position.copy(hand());staff.visible=true;phase='catch';age=0;}
  }
  return {prepare,ready,summon,update,reset,snapshot:()=>({ready:ready(),phase,age,blocked,position:cat?.visible?cat.position.toArray():null})};
}
