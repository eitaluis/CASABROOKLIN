// Original analytical 3D visual; no vendor pixels. Design reference: Pipoya
// FREE VFX HEX Shield (see docs/FRONT-WARD-VISUAL.md).
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const WIDTH=1.61,HEIGHT=1.54,RADIUS=.91;
const vertex=`
varying vec2 shieldUv;
varying vec3 shieldNormal;
varying vec3 shieldView;
void main(){
  shieldUv=uv;
  vec4 view=modelViewMatrix*vec4(position,1.0);
  shieldNormal=normalize(normalMatrix*normal);
  shieldView=-view.xyz;
  gl_Position=projectionMatrix*view;
}`;
const fragment=`
varying vec2 shieldUv;
varying vec3 shieldNormal;
varying vec3 shieldView;
uniform vec3 gold;
uniform float amount;
uniform float materialize;
uniform float age;
uniform float hitAmount;
uniform vec2 contact;
vec2 hexNearest(vec2 p){
  vec2 grid=vec2(1.0,1.7320508);
  vec2 a=mod(p,grid)-grid*.5;
  vec2 b=mod(p-grid*.5,grid)-grid*.5;
  return dot(a,a)<dot(b,b)?a:b;
}
void main(){
  vec2 p=(shieldUv-.5)*2.0;
  float r=length(p);
  if(r>1.0||amount<=.001)discard;
  float edge=1.0-smoothstep(.965,1.0,r);
  float lip=smoothstep(.882,.958,r)*(1.0-smoothstep(.974,1.0,r));
  float ring=(1.0-smoothstep(.004,.022,abs(r-.887)))*.56;
  float outerGlow=smoothstep(.64,.955,r)*.19;
  vec2 h=abs(hexNearest(p*5.65+vec2(.5,.8660254)));
  float metric=max(h.x,h.x*.5+h.y*.8660254);
  float border=smoothstep(.454,.494,metric);
  float bead=smoothstep(.475,.5,metric)*(.83+.17*sin(p.y*7.2-age*6.0));
  float facets=.035+.035*sin(floor((p.y+1.4)*6.0)*3.2+floor((p.x+1.4)*6.0)*4.1);
  float fresnel=pow(1.0-abs(dot(normalize(shieldNormal),normalize(shieldView))),2.5);
  float d=length(p-contact);
  float burst=exp(-d*d*27.0)*hitAmount;
  float radius=.06+(.33*(1.0-hitAmount));
  float impactRing=(1.0-smoothstep(.009,.045,abs(d-radius)))*hitAmount*(1.0-smoothstep(.28,.54,d));
  float forming=(1.0-smoothstep(.01,.13,abs(r-materialize)))*(1.0-materialize)*.46;
  float bloom=burst*.95+impactRing*.47;
  float reveal=1.0-smoothstep(materialize*.98,materialize*1.26+.12,r);
  float alpha=(.075+facets+border*.20+bead*.12+lip*.62+ring*.26+outerGlow+fresnel*.11+forming)*reveal;
  alpha+=(burst*.52+impactRing*.49)*reveal;
  vec3 base=mix(vec3(.30,.062,.008),gold,.78);
  vec3 warm=mix(base,vec3(1.0,.84,.47),clamp(border*.50+lip*.81+ring*.62+forming*.8,0.0,1.0));
  vec3 color=mix(warm,vec3(1.0,.96,.79),clamp(bloom+lip*.14,0.0,1.0));
  gl_FragColor=vec4(color,clamp(alpha*amount*edge,0.0,.94));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function frontWardContactUV(angle,height,halfAngle,heightScale=1){
  if(!Number.isFinite(angle))return [0,0];
  const x=clamp(Math.sin(angle)/Math.sin(halfAngle),-1,1);
  const y=clamp(2*(Number.isFinite(height)?height:0)/(HEIGHT*heightScale),-.95,.95);
  const cap=Math.max(1,Math.hypot(x,y)/.91);
  return [x/cap,y/cap];
}
// Actual visual front-disc surface, for contact-only projectile effects.
export function frontWardSurface(pos,yaw,source,halfAngle,heightScale=1,height=0){
 const dx=source.x-pos.x,dz=source.z-pos.z,angle=Math.atan2(dx*Math.cos(yaw)-dz*Math.sin(yaw),dx*Math.sin(yaw)+dz*Math.cos(yaw));
 if(Math.abs(angle)>halfAngle+1e-6)return null;
 const [x,y]=frontWardContactUV(angle,height,halfAngle,heightScale);
 const px=x*WIDTH*heightScale*.5,pz=(RADIUS+.075-.22*x*x-.084*y*y)*heightScale;
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 return {point:{x:pos.x+px*cos+pz*sin,y:pos.y+(1.12+y*HEIGHT*.5)*heightScale,z:pos.z-px*sin+pz*cos},normal:{x:sin,y:0,z:cos},angle};
}
function shallowDisc(T,scale){
  const geo=new T.PlaneGeometry(WIDTH*scale,HEIGHT*scale,26,26);
  const xyz=geo.getAttribute('position');
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i)/(WIDTH*scale*.5),y=xyz.getY(i)/(HEIGHT*scale*.5);
    xyz.setZ(i,(RADIUS+.075-.22*x*x-.084*y*y)*scale);
  }
  xyz.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
  return geo;
}
export function createGoldHexFrontWard({THREE:T,parent,heightScale=1,color=0xf1a832,halfAngle}){
  const geometry=shallowDisc(T,heightScale);
  const u={gold:{value:new T.Color(color)},amount:{value:0},materialize:{value:0},age:{value:0},
    hitAmount:{value:0},contact:{value:new T.Vector2(0,0)}};
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:u,side:T.DoubleSide,
    transparent:true,depthWrite:false,toneMapped:false});
  const node=new T.Mesh(geometry,material);
  node.name='N’Dah · disco hexagonal dourado frontal';
  node.position.y=1.12*heightScale;node.renderOrder=6;node.visible=false;parent.add(node);
  return {
    mesh:node,
    present(yaw,elapsed,remaining){
      node.visible=true;node.rotation.y=yaw;
      u.age.value=elapsed/1000;
      u.materialize.value=T.MathUtils.smoothstep(elapsed,0,135);
      u.amount.value=T.MathUtils.smoothstep(elapsed,0,90)*T.MathUtils.smoothstep(remaining,0,148);
    },
    hit(angle,height,ratio){
      u.hitAmount.value=clamp(ratio);
      if(Number.isFinite(angle))u.contact.value.set(...frontWardContactUV(angle,height,halfAngle,heightScale));
    },
    hide(){
      node.visible=false;u.amount.value=0;u.hitAmount.value=0;
    },
    dispose(){node.removeFromParent();geometry.dispose();material.dispose();}
  };
}
