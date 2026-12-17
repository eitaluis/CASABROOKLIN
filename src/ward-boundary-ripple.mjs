// Artist reference only, no third-party pixels:
// https://www.particlefx.studio/effects/distortion-shockwave
// Local ripple tangent to the magical perimeter, entirely separate from N'Dah.
const LIFE=.58, SIZE=1.04, MAX_RADIUS=.48, START=.032, SAMPLE=128;
const vertex=`
varying vec2 ringUV;
void main(){
  ringUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const fragment=`
varying vec2 ringUV;
uniform float strength;
uniform float rim;
uniform vec3 pearl;
uniform sampler2D lensPhoto;
uniform vec2 lensLower;
uniform float lensStrength;
void main(){
  vec2 p=(ringUV-.5)*1.04;
  float r=length(p);
  float angle=atan(p.y,p.x);
  float a=.77+.16*sin(angle*2.0-.9)+.07*sin(angle*4.0+.8);
  float core=1.0-smoothstep(.002,.013,abs(r-rim));
  float air=1.0-smoothstep(.006,.042,abs(r-rim-.010));
  float echo=(1.0-smoothstep(.002,.018,abs(r-max(.015,rim-.067))))*smoothstep(.12,.37,rim);
  float flash=(1.0-smoothstep(.009,.103,r))*clamp(1.3-rim*11.0,0.0,1.0);
  float edge=1.0-smoothstep(.467,.513,r);
  float alpha=clamp((.74*core+.25*air+.25*echo)*a+.32*flash,0.0,1.0)*edge*strength;
  float band=(1.0-smoothstep(.003,.025,abs(r-rim+.004)))*lensStrength;
  if(alpha<.005&&band<.005)discard;
  gl_FragColor=vec4(mix(pearl,vec3(1.0,.995,.975),core*.66),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(band>.005){
    vec2 ij=(gl_FragCoord.xy-lensLower)/128.0;
    vec2 shifted=ij + normalize(p+vec2(.0001))*(r>rim?1.0:-1.0)*band*.044;
    vec2 edgeDist=min(shifted,1.0-shifted);
    float inside=smoothstep(.035,.075,min(edgeDist.x,edgeDist.y));
    vec3 refracted=texture2D(lensPhoto,clamp(shifted,0.0,1.0)).rgb;
    float lensAlpha=.61*band*inside;
    float outAlpha=alpha+lensAlpha*(1.0-alpha);
    gl_FragColor=vec4((gl_FragColor.rgb*alpha+refracted*lensAlpha*(1.0-alpha))/max(.001,outAlpha),outAlpha);
  }
}`;
export function createDuelBoundaryRipple({THREE:T,scene,mobile=false}){
  const planes=new T.PlaneGeometry(SIZE,SIZE);
  const world=new T.Vector3(),pixel=new T.Vector2(),size=new T.Vector2();
  const pool=Array.from({length:mobile?2:4},()=>{
    const group=new T.Group();scene.add(group);
    group.name='Duelo · onda local na borda';group.visible=false;
    const lens=mobile?null:new T.FramebufferTexture(SAMPLE,SAMPLE);
    const uniforms={strength:{value:0},rim:{value:START},pearl:{value:new T.Color(0xe8f6ff)},
      lensPhoto:{value:lens},lensLower:{value:new T.Vector2()},lensStrength:{value:0}};
    const shader=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,
      transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false});
    const glow=new T.Mesh(planes,shader);glow.position.z=.012;glow.renderOrder=8;group.add(glow);
    const entry={group,lens,shader,uniforms,age:Infinity};
    if(lens)glow.onBeforeRender=(renderer,_scene,camera)=>{
      const strength=1-T.MathUtils.smoothstep(entry.age,.23,.38);
      uniforms.lensStrength.value=0;
      if(strength<=0||typeof renderer.copyFramebufferToTexture!=='function'||renderer.getRenderTarget())return;
      renderer.getDrawingBufferSize(size);
      if(size.x<SAMPLE||size.y<SAMPLE)return;
      glow.getWorldPosition(world).project(camera);
      if(world.z<-1||world.z>1||Math.abs(world.x)>1.3||Math.abs(world.y)>1.3)return;
      pixel.set(Math.floor((world.x*.5+.5)*size.x-SAMPLE/2),Math.floor((world.y*.5+.5)*size.y-SAMPLE/2));
      pixel.x=T.MathUtils.clamp(pixel.x,0,size.x-SAMPLE);pixel.y=T.MathUtils.clamp(pixel.y,0,size.y-SAMPLE);
      // Copy only a 128×128 rectangle from the already rendered frame: no
      // extra scene pass, no full-screen render target and nothing on touch.
      renderer.copyFramebufferToTexture(lens,pixel);
      uniforms.lensLower.value.copy(pixel);uniforms.lensStrength.value=strength;
    };
    return entry;
  });
  function strike({center,radius,point,color=0xe8f6ff}={}){
    if(![center?.x,center?.y,center?.z,point?.x,point?.z,radius].every(Number.isFinite)||radius<=.15)return false;
    const dx=point.x-center.x,dz=point.z-center.z,d=Math.hypot(dx,dz);
    if(d<.001)return false;
    const e=pool.reduce((a,b)=>a.age>=b.age?a:b);
    const h=Number.isFinite(point.y)?point.y-center.y:1.12;
    const r=radius+.018; // surface separation only; radial center remains on impact bearing
    e.group.position.set(center.x+dx*r/d,center.y+T.MathUtils.clamp(h,.55,1.55),center.z+dz*r/d);
    e.group.rotation.y=Math.atan2(dx,dz);
    e.group.visible=true;e.age=0;
    e.uniforms.pearl.value.set(color);e.uniforms.strength.value=.84;e.uniforms.rim.value=START;
    e.uniforms.lensStrength.value=0;
    return true;
  }
  return {
    strike,
    update(dt){
      if(!Number.isFinite(dt)||dt<=0)return;
      for(const e of pool){
        if(!e.group.visible)continue;
        e.age+=dt;
        if(e.age>=LIFE){e.group.visible=false;continue;}
        const t=e.age/LIFE,dist=START+(MAX_RADIUS-START)*(1-(1-t)**1.36);
        e.uniforms.rim.value=dist;
        e.uniforms.strength.value=(1-T.MathUtils.smoothstep(t,.12,1))*.90;

      }
    },
    dispose(){for(const e of pool){e.group.removeFromParent();e.shader.dispose();e.lens?.dispose();}planes.dispose();}
  };
}
