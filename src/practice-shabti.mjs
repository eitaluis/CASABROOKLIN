import {installShabtiWarrior,loadShabtiWarriorSource} from './training-shabti-terracotta.mjs?v=khopesh-arc-20261226';
export function createPracticeShabtis(THREE){
  const models=new Map();
  let source,pending;
  return {
    loaded:name=>models.has(name),
    begin(){for(const m of models.values())m.root.visible=false;},
    draw({name,parent,x,y,z,yaw,bout,time,dt}){
      if(!source){
        pending??=loadShabtiWarriorSource().then(s=>{source=s;}).catch(e=>console.warn('[practice shabti fallback]',e));
        return false;
      }
      let m=models.get(name);
      if(!m){
        m=installShabtiWarrior(THREE,{group:parent},source,{size:1.78});
        m.root.name='Terracota de prática · '+name;
        models.set(name,m);
      }
      m.root.position.set(x,y,z);
      m.root.rotation.y=yaw;
      m.root.visible=true;
      let pose={name:'sword_idle',seconds:time,loop:true,armed:true};
      if(bout?.state==='mage-rehearsal'){
        if(bout.knockdown)pose={name:'hit_knockback',phase:Math.min(1,bout.recoilAge/.72),armed:true};
        else if(bout.recoil)pose={name:'hit_chest',phase:bout.recoilAge/.43,armed:true};
        else if(bout.counter)pose={name:'sword_heavy_combo',seconds:14/30+bout.counterAge*1.52,armed:true};
      }else if(bout?.recoil>.004) pose={name:'hit_chest',phase:(bout.t-(bout.impacts===1?1.23:2.37))/.32,armed:true};
      else if(bout?.counter>.015) pose={name:'sword_heavy_combo',seconds:Math.max(0,14/30+(bout.t-(bout.t<2.35?1.76:2.89))*1.7),armed:true};
      else if(bout?.state==='approach') pose={name:'sword_block',phase:bout.approach,armed:true};
      m.step(null,dt,{...pose,groundY:y});
      return true;
    }
  };
}
