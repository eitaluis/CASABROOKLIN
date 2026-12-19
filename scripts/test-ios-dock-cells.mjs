import assert from 'node:assert/strict';
import {createVisibilityStreaming} from '../src/visibility-streaming.js';
class Vector3 {
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
}
class Box3 {
 constructor(){this.x=Infinity;this.end=-Infinity;}
 setFromObject(o){this.x=o.pos;this.end=o.pos+1;return this;}
 isEmpty(){return false;}
 getSize(out){out.x=this.end-this.x;out.y=out.z=1;}
 getCenter(out){out.x=(this.x+this.end)/2;out.z=0;}
 union(b){this.x=Math.min(this.x,b.x);this.end=Math.max(this.end,b.end);return this;}
 copy(b){this.x=b.x;this.end=b.end;return this;}
 expandByScalar(n){this.x-=n;this.end+=n;return this;}
 distanceToPoint(p){return Math.max(0,this.x-p.x,p.x-this.end);}
}
class Group {children=[]; add(n){this.children.push(n);}}
class Frustum {setFromProjectionMatrix(){} intersectsBox(){return true;}}
class Matrix4 {multiplyMatrices(){}}
const THREE={Vector3,Box3,Group,Frustum,Matrix4};
const close={isMesh:true,geometry:{type:'BoxGeometry'},visible:true,pos:35,name:'dock building'};
const far={isMesh:true,geometry:{type:'BoxGeometry'},visible:true,pos:155,name:'river detail'};
const sky={isMesh:true,geometry:{type:'SphereGeometry'},visible:true,pos:0,name:'abóbada atmosférica'};
const root=new Group();root.add(close);root.add(far);root.add(sky);
const camera={x:0,updateMatrixWorld(){},getWorldPosition(v){v.x=this.x;}};
const s=createVisibilityStreaming({THREE,camera,root,cellSize:32});
assert.equal(s.indexed,false);
s.update(0,{distanceLimit:88});
assert.equal(s.indexed,true);
assert.equal(root.children.filter(g=>g instanceof Group&&g.visible).length,1);
assert.equal(root.children.find(g=>g instanceof Group&&g.children.includes(far)).visible,false);
assert.equal(sky.visible,true);
camera.x=110;s.update(1.1,{distanceLimit:88});
assert.equal(root.children.find(g=>g instanceof Group&&g.children.includes(far)).visible,true);
camera.x=0;s.update(2.2);
assert.equal(root.children.filter(g=>g instanceof Group&&g.visible).length,2);
console.log('Static dock cells: exclude only distant indexed scenery, restore it on approach or normal flight budget.');
