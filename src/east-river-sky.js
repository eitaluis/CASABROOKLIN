// Photo panorama is the CC0 Poly Haven Industrial Sunset (Pure Sky).
// The procedural sky remains a safe fallback while the local texture loads.
// Background only: never changes lights, exposure, fog, water or room geometry.
export function createEastRiverSkyMaterial(THREE,{isTouchDevice=false,panoramaUrl}={}) {
  const size=128;
  const pixels=new Uint8Array(size*size*4);
  // A small periodic noise field is generated only once, then sampled twice.
  // Power-of-two repeat+mips keeps the high viewing angles stable on mobile.
  const smooth=t=>t*t*(3-2*t);
  function grid(n, seed) {
    const values=new Float32Array(n*n);
    for(let i=0;i<values.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;values[i]=seed/4294967296;}
    return (u,v)=>{
      const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
      const read=(x,y)=>values[(y%n)*n+(x%n)];
      return (read(i,j)*(1-a)+read(i+1,j)*a)*(1-b)+(read(i,j+1)*(1-a)+read(i+1,j+1)*a)*b;
    };
  }
  const a=grid(6,18491),b=grid(12,6347),c=grid(28,319),d=grid(8,20663),e=grid(19,1846);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=(y*size+x)*4;
    pixels[i]=Math.round(255*(.59*a(u,v)+.27*b(u,v)+.14*c(u,v)));
    pixels[i+1]=Math.round(255*(.69*d(u,v)+.31*e(u,v)));
    pixels[i+2]=0;pixels[i+3]=255;
  }
  const noise=new THREE.DataTexture(pixels,size,size);
  noise.generateMipmaps=true;
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.magFilter=THREE.LinearFilter;
  noise.minFilter=THREE.LinearMipmapLinearFilter;
  noise.needsUpdate=true;
  const horizon=new THREE.Color(0xbcb5a5);
  const middle=new THREE.Color(0x8da9b4);
  const zenith=new THREE.Color(0x68879b);
  const farHaze=new THREE.Color(0xc9c5b6);
  const cloudLight=new THREE.Color(0xe3e1d9);
  const horizonWarmth=new THREE.Color(0xd6c39e);
  const material=new THREE.ShaderMaterial({
    uniforms:{noiseMap:{value:noise},horizon:{value:horizon},middle:{value:middle},zenith:{value:zenith},
      farHaze:{value:farHaze},cloudLight:{value:cloudLight},horizonWarmth:{value:horizonWarmth},panorama:{value:null},panoramaReady:{value:0}},
    side:THREE.BackSide,depthTest:false,depthWrite:false,toneMapped:true,fog:false,
    vertexShader:`
      varying vec3 domePosition;
      void main(){
        // Remove view translation: the horizon follows orientation, never position.
        domePosition=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*domePosition,1.0);
        gl_Position.z=gl_Position.w*.999999;
      }
    `,
    fragmentShader:`
      precision highp float;
      varying vec3 domePosition;
      uniform sampler2D noiseMap,panorama;
      uniform float panoramaReady;
      uniform vec3 horizon,middle,zenith,farHaze,cloudLight,horizonWarmth;
      // A band has a long soft stem, slight rise, a hooked taper and two
      // different ruptured feather edges; no billboards or ray marching.
      float cirrus(vec2 p,vec2 center,float lengthX,float lift,float widthY,vec2 shape) {
        float u=(p.x-center.x)/lengthX;
        float along=1.0-smoothstep(.18,1.08,abs(u));
        float curl=.012*sin(7.8*u+shape.y*7.3);
        float curve=center.y+lift*u+.017*u*u+curl+(shape.y-.5)*.015;
        float v=p.y-curve;
        float w1=widthY*(.53+.82*shape.x);
        float main=1.0-smoothstep(w1*.24,w1*1.72,abs(v));
        float w2=widthY*(.43+.50*shape.y);
        float tail=1.0-smoothstep(w2*.18,w2*1.56,abs(v+.014+.014*u));
        float top=1.0-smoothstep(w2*.14,w2*1.38,abs(v-.019+.025*u));
        float tooth=.16*sin(12.1*u+11.0*shape.y);
        float gaps=smoothstep(.32,.69,shape.x*.77+shape.y*.23+tooth);
        float fray=smoothstep(.29,.73,shape.y*.68+shape.x*.32-tooth);
        return along*(main*(.10+.68*gaps)+tail*.27*fray+top*.18*fray);
      }
      void main(){
        vec3 ray=normalize(domePosition);
        float altitude=ray.y;
        if (panoramaReady>.5) {
          // The sun sits toward the river/Manhattan (+X); pure sky has no buildings.
          float u=fract(atan(ray.z,ray.x)*.1591549431+.60);
          float v=asin(clamp(altitude,-1.0,1.0))*.3183098862+.50;
          vec3 skyPhoto=texture2D(panorama,vec2(u,v)).rgb;
          // The downloadable texture already has a photographic exposure baked in.
          gl_FragColor=vec4(skyPhoto,1.0);
          #include <colorspace_fragment>
          return;
        }
        float above=max(0.0,altitude);
        vec3 sky=mix(horizon,middle,smoothstep(-.12,.29,altitude));
        sky=mix(sky,zenith,smoothstep(.18,.95,altitude));
        float azimuth=dot(ray.xz,vec2(.72,.37));
        float air=(1.0-smoothstep(-.045,.17,altitude))*(.19+.12*(.5+.5*azimuth));
        sky=mix(sky,farHaze,air);
        float low=(1.0-smoothstep(.008,.102,abs(altitude-.008)))*(.52+.16*azimuth);
        sky=mix(sky,horizonWarmth,low);
        // Separate wind shear and scale keep high filaments from reading as one flat gradient.
        vec2 adv=vec2(dot(ray.xz,vec2(.83,.56)),dot(ray.xz,vec2(-.56,.83)));
        vec2 upper=adv/(.34+above);
        vec2 veil=adv/(.58+above);
        vec2 wispA=texture2D(noiseMap,upper*vec2(.12,.43)+vec2(.28,.16)).rg;
        vec2 wispB=texture2D(noiseMap,veil*vec2(.52,.80)+vec2(.63,.21)).rg;
        float filaments=smoothstep(.41,.76,wispA.r*.71+wispB.g*.29);
        float layerB=smoothstep(.50,.80,wispB.r)*smoothstep(.045,.29,altitude);
        float cloudMask=smoothstep(.035,.19,altitude)*(1.0-.50*smoothstep(.49,1.0,altitude));
        vec2 airCoord=vec2(atan(ray.z,ray.x),altitude);
        // Broad high wisps above the bridge; shorter loose ones to one side.
        float sheets=cirrus(airCoord,vec2(.02,.36),.36,.029,.013,vec2(wispA.r,wispB.g))
          +cirrus(airCoord,vec2(.58,.272),.32,.068,.011,wispB)*.86
          +cirrus(airCoord,vec2(1.20,.345),.40,-.048,.0135,vec2(wispB.r,wispA.g))*.92
          +cirrus(airCoord,vec2(1.57,.190),.24,.009,.009,wispB.gr)*.63
          +cirrus(airCoord,vec2(.24,.42),.22,.037,.007,wispA.gr)*.62
          +cirrus(airCoord,vec2(-2.05,.32),.45,.048,.014,wispA)*.82;
        float cloud=cloudMask*(filaments*.20+layerB*.12+sheets*.83);
        sky=mix(sky,cloudLight,cloud);
        gl_FragColor=vec4(sky,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor.rgb+=(grain-.5)/255.0;
      }
    `
  });
  let disposed=false,skyMap=null;
  const resolution=isTouchDevice?'1024':'2048';
  const url=panoramaUrl??new URL('../assets/textures/industrial-sunset-puresky-'+resolution+'.jpg?v=industrial-pano-01',import.meta.url).href;
  if(typeof document!=='undefined')new THREE.TextureLoader().load(url,map=>{
    if(disposed){map.dispose();return;}
    map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=THREE.RepeatWrapping;
    skyMap=map;material.uniforms.panorama.value=map;material.uniforms.panoramaReady.value=1;
  },undefined,()=>{/* An unavailable sky asset should never block gameplay. */});
  material.addEventListener('dispose',()=>{
    disposed=true;noise.dispose();skyMap?.dispose();material.uniforms.panorama.value=null;
  });
  return material;
}
