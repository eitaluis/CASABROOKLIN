// A rigid closed-sculpt fallback for the original Terracotta Shabti (hand_r
// does not have child finger joints). Unlike the human donor, this is one
// held pose, not animated knuckles. Preserve original UVs, weights and body.
const geometryByBase=new WeakMap();
const tag='ClaySwordClosedHand';
export const claySwordPalm=Object.freeze([-.019,.067,.002]);
export function addClaySwordSculpt(THREE,root){
  const hands=[];
  root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    const hand=mesh.skeleton.bones.findIndex(b=>b.name==='hand_r');
    if(hand<0)return;
    let geometry=geometryByBase.get(mesh.geometry);
    if(!geometry){
      const source=mesh.geometry, pos=source.getAttribute('position'), j=source.getAttribute('skinIndex'), w=source.getAttribute('skinWeight');
      if(!pos||!j||!w||!source.getAttribute('normal')||source.morphAttributes.position?.length)return;
      const toHand=mesh.skeleton.boneInverses[hand].clone().multiply(mesh.bindMatrix);
      const fromHand=toHand.clone().invert(), sculpt=source.clone(), dst=sculpt.getAttribute('position');
      const a=new THREE.Vector3(),b=new THREE.Vector3(), weight=new THREE.Vector4(), indices=new THREE.Vector4();
      const smooth=THREE.MathUtils.smoothstep,changed=new Set();
      for(let i=0;i<pos.count;i++){
        weight.fromBufferAttribute(w,i);indices.fromBufferAttribute(j,i);let handWeight=0;
        for(let k=0;k<4;k++)if(indices.getComponent(k)===hand)handWeight+=weight.getComponent(k);
        if(handWeight<.55)continue;
        a.fromBufferAttribute(pos,i).applyMatrix4(toHand);
        if(a.y<.057||Math.abs(a.x)>.035||Math.abs(a.z)>.046||a.y>.137)continue;
        const thumb=smooth(a.z,.012,.028)*(1-smooth(a.y,.082,.097))*(1-smooth(a.x,-.014,-.003));
        const r=.0245,y0=.060,t=THREE.MathUtils.clamp((a.y-y0)/r,0,2.66);
        const inner=.008-.40*Math.max(0,a.y-.085), cross=a.x-inner;
        const flex=smooth(a.y,.057,.073)*(1-thumb)*smooth(handWeight,.55,.99);
        b.set(.008-r*(1-Math.cos(t))+cross*Math.cos(t),y0+r*Math.sin(t)+cross*Math.sin(t),a.z);
        b.lerp(a,1-flex);
        // Soft opposition of the existing thumb, with the wrist/palm intact.
        const oppose=thumb*smooth(a.y,.044,.066)*smooth(handWeight,.55,.99);
        b.x-=.004*oppose;b.y-=.009*oppose;b.z-=.007*oppose;
        b.applyMatrix4(fromHand);
        if(b.distanceToSquared(a.fromBufferAttribute(pos,i))<1e-10)continue;
        dst.setXYZ(i,b.x,b.y,b.z);changed.add(i);
      }
      if(!changed.size)return;
      sculpt.computeVertexNormals();
      const dPos=new Float32Array(pos.count*3),dNorm=new Float32Array(pos.count*3),before=source.getAttribute('normal'),after=sculpt.getAttribute('normal');
      for(const i of changed){
        a.fromBufferAttribute(dst,i).sub(b.fromBufferAttribute(pos,i)).toArray(dPos,i*3);
        a.fromBufferAttribute(after,i).sub(b.fromBufferAttribute(before,i)).toArray(dNorm,i*3);
      }
      geometry=source.clone();sculpt.dispose();
      const shape=new THREE.Float32BufferAttribute(dPos,3);shape.name=tag;
      const normals=new THREE.Float32BufferAttribute(dNorm,3);normals.name=tag;
      geometry.morphAttributes.position=[shape];geometry.morphAttributes.normal=[normals];geometry.morphTargetsRelative=true;
      geometryByBase.set(source,geometry);
    }
    mesh.geometry=geometry;mesh.updateMorphTargets();
    if(mesh.morphTargetDictionary?.[tag]!=null)hands.push(mesh);
  });
  return armed=>{for(const mesh of hands)mesh.morphTargetInfluences[mesh.morphTargetDictionary[tag]]=armed?1:0;};
}
