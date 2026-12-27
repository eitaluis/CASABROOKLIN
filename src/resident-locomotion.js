import {createStairGait} from './stair-gait.mjs?v=approved-20261227-01';
// Motion-only samples of the actual shared Carter clips. No donor avatar loaded.
const url = new URL('../assets/animations/resident-carter-gait.json?v=resident-shared-gait-20261217a', import.meta.url);
const modes = {walk:'walk',run:'carter-moves/sprint_loop'};
const idleModes={idle:'idle',alert:'carter-idle-relaxed/relaxed'};
const idleUrl=new URL('../assets/animations/resident-natural-idles.json?v=approved-20261227-01',import.meta.url);
let loadingIdle;
const getDefaultIdle=()=>loadingIdle||=(fetch(idleUrl,{signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error('idle donors '+r.status);return r.json();}));
const normalize = n => n.toLowerCase().replace(/[^a-z]/g,'').replace(/^(bip|mixamorig|armature)+/,'');
const legacy = {hips:'pelvis',leftshoulder:'lclavicle',leftarm:'lupperarm',leftforearm:'lforearm',lefthand:'lhand',
  rightshoulder:'rclavicle',rightarm:'rupperarm',rightforearm:'rforearm',righthand:'rhand',
  leftupleg:'lthigh',leftleg:'lcalf',leftfoot:'lfoot',lefttoebase:'ltoe',
  rightupleg:'rthigh',rightleg:'rcalf',rightfoot:'rfoot',righttoebase:'rtoe'};
const expected = ['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
let loading;
const getDefault = () => loading ||= fetch(url,{signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error('locomoção HTTP '+r.status);return r.json();});
export function createResidentMotionBank(THREE,{getData=getDefault,getIdleData=typeof window==='undefined'?null:getDefaultIdle}={}){
  let state='waiting',clips=null,error,idles=null,idleState='waiting';
  function start(){
    if(state!=='waiting')return;
    state='loading';
    Promise.resolve().then(getData).then(data=>{
      if(data.names?.join()!==expected.join()||Object.entries(modes).some(([mode,id])=>{
        const c=data.clips?.[mode];
        return c?.id!==id||!c.duration||!c.tracks||c.data.length<12||c.data.some(r=>r.length!==1+expected.length*4||r.some(x=>!Number.isFinite(x)));
      }))throw Error('Clipes de caminhada/corrida incompatíveis.');
      clips=data.clips;state='ready';
    }).catch(e=>{error=String(e?.message||e);state='fallback';console.warn('[Locomoção dos moradores]',e);});
  }
  function startIdle(){
    if(idleState!=='waiting'||!getIdleData)return;idleState='loading';
    Promise.resolve().then(getIdleData).then(data=>{
      if(data.names?.join()!==expected.join()||Object.entries(idleModes).some(([mode,id])=>{const c=data.clips?.[mode];return c?.id!==id||!c.duration||!c.tracks||c.data.length<12||c.data.some(r=>r.length!==1+expected.length*4||r.some(x=>!Number.isFinite(x)));}))throw Error('idle donors invalid');
      idles=data.clips;idleState='ready';
    }).catch(()=>{idleState='fallback';});
  }
  function attach(group){
    group.updateWorldMatrix(true,true);
    const byName=new Map();
    group.traverse(o=>{if(o.isBone)byName.set(normalize(o.name),o);});
    const gq=new THREE.Quaternion(),inv=new THREE.Quaternion();
    group.getWorldQuaternion(inv).invert();
    const joints=expected.map((n,i)=>{
      const k=normalize(n),b=byName.get(k)||byName.get(legacy[k]);
      return b?{b,i,local:b.quaternion.clone(),rest:inv.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion()))}:null;
    }).filter(Boolean);
    if(joints.length<18)return null;
    const stairGait=createStairGait(THREE,group,1);
    const shoes=joints.filter(j=>[16,17,20,21].includes(j.i)).map(j=>j.b);
    const pa=new THREE.Vector3(),pb=new THREE.Vector3(),root=new THREE.Vector3(),forward=new THREE.Vector3();
    const qp=new THREE.Quaternion(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion();
    let phase=0,lastT=NaN,prior=null,blend=1,previousRow=null;
    const readFloor=(grade=0)=>{
      group.getWorldPosition(root);
      forward.set(0,0,1).applyQuaternion(gq);
      return Math.min(...shoes.map(b=>{b.getWorldPosition(pa);pb.copy(pa).sub(root);return pb.y-(pb.x*forward.x+pb.z*forward.z)*grade;}));
    };
    group.getWorldQuaternion(gq);
    const restFloor=readFloor();
    function reset(){
      stairGait.reset();
      if(prior===null)return;
      for(const j of joints)j.b.quaternion.copy(j.local);
      prior=null;lastT=NaN;blend=1;previousRow=null;
    }
    function draw(mode,pose,h){
      stairGait.restore();
      if(pose.stair)mode='walk';
      const idle=Boolean(idleModes[mode]);
      if(!idle&&!modes[mode]){reset();return null;}
      if(idle){startIdle();if(!idles){reset();return null;}}else{start();if(!clips)return null;}
      const clip=(idle?idles:clips)[mode],t=Number(pose.time)||0;
      const dt=Number.isFinite(lastT)?Math.min(.12,Math.max(0,t-lastT)):.016;
      if(prior!==mode){blend=prior?0:1;lastT=t;prior=mode;if(idle)phase=Number(pose.idleSeed)||0;}
      lastT=t;
      const pace=mode==='run'?3.65:1.45;
      const speed=Number.isFinite(pose.speed)?Math.max(0,pose.speed):pace;
      if(idle)phase=((t/clip.duration)+(Number(pose.idleSeed)||0))%1;
      else phase=(phase+(dt/clip.duration)*THREE.MathUtils.clamp(speed/pace,.60,1.25))%1;
      blend=Math.min(1,blend+dt*9);
      const u=phase*clip.data.length,k=Math.floor(u),a=clip.data[k],b=clip.data[(k+1)%clip.data.length];
      const f=u-k,row=new Array(a.length);
      row[0]=THREE.MathUtils.lerp(a[0],b[0],f);
      const grade=THREE.MathUtils.clamp(Number(pose.grade)||0,-.8,.8);
      const dy=THREE.MathUtils.clamp(row[0]*h/1.60,-.07,.12);
      group.position.set(pose.x,pose.y+(pose.stair?0:dy),pose.z);group.rotation.y=pose.yaw;
      group.updateWorldMatrix(true,true);group.getWorldQuaternion(gq);
      for(const j of joints){
        const p=1+j.i*4;
        q1.fromArray(a,p).slerp(q2.fromArray(b,p),f).normalize();
        if(previousRow&&blend<1){
          q1.slerp(q2.fromArray(previousRow,p),1-blend);
        }
        q1.toArray(row,p);
        j.b.parent.getWorldQuaternion(qp).invert();
        j.b.quaternion.copy(qp.multiply(gq).multiply(q1).multiply(j.rest));
        j.b.updateWorldMatrix(false,true);
      }
      previousRow=row;
      const actual=readFloor(grade)+dy-restFloor;
      const correction=THREE.MathUtils.clamp(-actual,-.10,.17);
      // Keep the normal walk planted; preserve an airborne sprint beat, while
      // preventing its stance shoe from dipping below the route's surface.
      if(!pose.stair)group.position.y+=mode==='walk'||idle?correction:Math.max(correction,-.058);
      group.updateWorldMatrix(true,true);
      if(!idle)stairGait.apply(dt,{support:pose.stair,speed});
      const residual=readFloor(grade)+group.position.y-pose.y-restFloor;
      return {action:mode,stair:stairGait.snapshot(),clip:clip.id,tracks:clip.tracks,mapped:joints.length,footClearance:+residual.toFixed(4)};
    }
    return {draw,reset};
  }
  return {attach,ready:()=>state==='ready',idleReady:()=>idleState==='ready',snapshot:()=>({state,error,idleState,clips:[...Object.values(clips||{}),...Object.values(idles||{})].map(c=>c.id)})};
}
