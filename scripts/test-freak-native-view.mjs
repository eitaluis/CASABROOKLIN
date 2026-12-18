import * as T from 'three';
import assert from 'node:assert/strict';
import {createFreakNativeView,nativeFreakClip} from '../src/freak-native-view.mjs';
const root=new T.Group();let loads=0;
const required=['Wing_Arm_L','Wing_Arm_R','Spine','Chest','Neck1','Neck2','Head','Tail','Tail4','Leg_FL','Leg_FR','Shin_FL','Shin_FR','Hind_Upper_L','Hind_Upper_R','Hind_Paw_L','Hind_Paw_R'];
const mk=()=>{const scene=new T.Group();
 const mesh=new T.SkinnedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());scene.add(mesh);
 for(const name of required){const bone=new T.Bone();bone.name=name;scene.add(bone);}
 const angles=[new T.Quaternion(),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.1)];
 const animations=['Pigeon_StandingIdle','Pigeon_Takeoff','Pigeon_Flapping','Pigeon_Gliding','Pigeon_Landing','Smilodon_Idle','Smilodon_Walk','Smilodon_Run','Smilodon_Jump','Smilodon_Bite','Smilodon_Death'].map(name=>new T.AnimationClip(name,1,required.filter(n=>name!=='Pigeon_Gliding'||n!=='Chest').map(n=>new T.QuaternionKeyframeTrack(n+'.quaternion',[0,1],angles.flatMap(q=>q.toArray())))));
 return {scene,animations};};
const ready=new Promise(r=>setTimeout(r,0));
const opts={THREE:T,root,loader:{loadAsync(){loads++;return Promise.resolve(mk());}}};
const off=createFreakNativeView(opts);off.prepare();assert.equal(loads,0);assert(!off.play());
const on=createFreakNativeView({...opts,enabled:true});on.prepare();on.prepare();assert.equal(loads,1);await ready;
assert(on.ready);assert(!on.snapshot().visible);
for(const [phase,motion,label] of [['boarded',null,'Smilodon_Idle'],['takeoff','flap','Pigeon_Takeoff'],['flight','flap','Pigeon_Flapping'],['flight','glide','Pigeon_Gliding'],['landing','flap','Pigeon_Landing'],['boarded',null,'Smilodon_Idle']]){
 assert.equal(nativeFreakClip(phase,motion),label);assert(on.play(phase,motion,.5,.04,true,.56));assert.equal(on.snapshot().mode,label);
 if(['takeoff','landing'].includes(phase))assert(Math.abs(on.snapshot().time-.56)<.001);
 assert.deepEqual(root.position.toArray(),[0,0,0]);
}
assert(on.play('ground','walk',0,.04));assert.equal(on.snapshot().mode,'Smilodon_Walk');
for(let i=0;i<200;i++)on.play('ground','run',0,.016);
assert(on.snapshot().runSeamFades>=3);
assert.equal(on.snapshot().mode,'Smilodon_Run');
on.play('takeoff','flap',0,.016,true,.3);assert.equal(on.snapshot().bodyOverlay,null);assert.equal(on.snapshot().bodyMotion,'baked-pigeon-smilodon-fullbody');
on.play('flight','flap',0,.016);assert.equal(on.snapshot().bodyOverlay,null);
assert.equal(on.snapshot().clips.length,11);
for(let i=0;i<60;i++)on.play('flight','glide',.5,1/60);
const banked=on.snapshot();
assert.equal(banked.mode,'Pigeon_Gliding');
assert(banked.wingBeats>6&&banked.streamline>.95);
const forwardHead=root.getObjectByName('Neck1').quaternion.clone();
for(let i=0;i<60;i++)on.play('landing','flap',.5,1/60,true,.7);
assert(on.snapshot().streamline<.01);
assert.equal(on.snapshot().wingBeats,0);
assert(forwardHead.angleTo(root.getObjectByName('Neck1').quaternion)>.15);
on.hide();assert(!on.snapshot().visible);on.dispose();assert(!on.ready);
console.log('native rig gate, exact physics-to-clip phases, phase synchronization, no displacement, disposal pass.');
