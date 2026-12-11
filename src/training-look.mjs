// Approved B2 Training-room light and material treatment. Existing lights,
// geometry, textures and passes only. Activates exclusively inside Training.
export function createTrainingLook({THREE,room,hemi,sun,renderer}){
  const strength={value:0}, mats=new Map(), lights=new Map();
  let lighting=null, active=false;
  const contact=new Map();
  const surfaces=new Map();
  function matFor(mesh){
    if(!mesh.isMesh||Array.isArray(mesh.material)||!mesh.material?.color)return;
    const n=mesh.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    let type;
    if (/abobada afrescada/.test(n))type='vault';
    else if (/parede oeste da sala|parede de fundo .*calcario|face interna opaca|frontao opaco/.test(n))type='stone';
    else if (/piso.*(madeira|nogueira)|quadra de nogueira/.test(n)&&mesh.geometry?.type==='BoxGeometry')type='floor';
    else if (/nervura de bronze|friso de bronze|filete de bronze|capitel de bronze|braco curvo de bronze/.test(n))type='bronze';
    else if (/inscricao vertical do shabti|lapis|incrustacao solar|filete colorido do colar/.test(n))type='accent';
    if(type&&!surfaces.has(mesh.material))surfaces.set(mesh.material,type);
  }
  room.traverse(node=>{
    matFor(node);
    if(node.isPointLight){
      let mode;
      if(Math.abs(node.intensity-.95)<.004&&Math.abs(node.distance-9.5)<.04)mode='sconce';
      else if(Math.abs(node.intensity-1.15)<.004&&Math.abs(node.distance-30)<.04)mode='ceiling';
      else if(Math.abs(node.intensity-.42)<.004&&Math.abs(node.distance-24)<.04)mode='cool';
      if(mode)lights.set(node,{mode,intensity:node.intensity,color:node.color.getHex()});
    }
  });
  for(const [m,type] of surfaces){
    mats.set(m,{type,color:m.color.getHex(),emissive:m.emissive?.getHex(),emissiveIntensity:m.emissiveIntensity,roughness:m.roughness,bump:m.bumpScale});
    if(!['stone','floor','vault','bronze'].includes(type))continue;
    const old=m.onBeforeCompile, key=m.customProgramCacheKey, prefix=key.call(m);
    function patched(shader,r){
      old.call(this,shader,r);
      if(!shader.vertexShader.includes('#include <project_vertex>')||
         !shader.fragmentShader.includes('#include <color_fragment>'))return;
      shader.uniforms.trainingContact=strength;
      shader.vertexShader='varying vec3 vTrainingStage;\n'+shader.vertexShader
        .replace('#include <project_vertex>','vTrainingStage=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
      const expression={
        stone:`
          float trainingFoot=1.-smoothstep(.05,1.60,vTrainingStage.y-16.875);
          float trainingLampY=1.-smoothstep(.14,2.55,abs(vTrainingStage.y-19.52));
          diffuseColor.rgb*=1.-trainingContact*trainingFoot*.43;
          diffuseColor.rgb+=trainingContact*trainingLampZ*trainingLampY*vec3(.30,.115,.035);
        `,
        floor:`
          float trainingRail=min(9.55-abs(vTrainingStage.x+25.35),15.6-abs(vTrainingStage.z+.5));
          float trainingFoot=1.-smoothstep(.14,1.35,trainingRail);
          float trainingPool=1.-smoothstep(.8,5.1,trainingRail);
          diffuseColor.rgb*=1.-trainingContact*trainingFoot*.32;
          diffuseColor.rgb+=trainingContact*(.25+.75*trainingLampZ)*trainingPool*vec3(.106,.039,.009);
        `,
        vault:`
          float trainingUp=smoothstep(20.50,25.25,vTrainingStage.y);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.64,1.00,1.23),trainingUp*trainingContact*.66);
        `,
        bronze:`
          float trainingCatch=trainingLampZ*(.45+.55*smoothstep(18.,21.,vTrainingStage.y));
          diffuseColor.rgb+=trainingContact*trainingCatch*vec3(.116,.040,.011);
        `
      }[type];
      // Contact and adjacent glow use four existing sconce locations, not
      // another light or shadow. No sampled noise, textures, blur or pass.
      shader.fragmentShader='uniform float trainingContact;\nvarying vec3 vTrainingStage;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          float tz=vTrainingStage.z;
          float trainingLampZ=1.-smoothstep(.16,2.80,min(min(abs(tz+11.),abs(tz+5.5)),min(abs(tz-5.),abs(tz-11.))));
          ${expression}`);
    };
    contact.set(m,{old,key,patched,programKey:()=>prefix+'|training-look-b2-'+type});
  }
  function restore(){
    strength.value=0;
    hemi.intensity=lighting.hemi;hemi.color.setHex(lighting.hemiColor);sun.intensity=lighting.sun;renderer.toneMappingExposure=lighting.exposure;
    for(const [m,b] of mats){
      m.color.setHex(b.color); if(m.emissive&&b.emissive!=null)m.emissive.setHex(b.emissive);
      if(b.emissiveIntensity!=null)m.emissiveIntensity=b.emissiveIntensity;if(b.roughness!=null)m.roughness=b.roughness;if(b.bump!=null)m.bumpScale=b.bump;
    }
    for(const [l,b] of lights){l.intensity=b.intensity;l.color.setHex(b.color);}
  }
  function apply(){
    strength.value=1;
    // Lower flat fill; base exposure and gameplay lights elsewhere untouched.
    hemi.intensity=lighting.hemi*.80;hemi.color.setHex(0xa4c2ce);sun.intensity=lighting.sun*.67;
    renderer.toneMappingExposure=lighting.exposure*.985;
    const bronze=new THREE.Color(0xbb8651), wall=new THREE.Color(0xf2ca96);
    for(const [m,b] of mats){
      if(b.type==='stone'){m.color.lerp(wall,.60);if(m.bumpMap)m.bumpScale*=1.12;}
      if(b.type==='vault'){m.color.lerp(new THREE.Color(0x8aa5af),.26);m.emissive?.setHex(0x354d64);m.emissiveIntensity=.22;}
      if(b.type==='floor'){m.color.lerp(wall,.14);m.roughness=Math.max(.31,m.roughness*.88);}
      if(b.type==='bronze'){m.color.lerp(bronze,.52);m.roughness=Math.max(.23,m.roughness*.76);m.emissive?.setHex(0x432711);m.emissiveIntensity=.58;}
      if(b.type==='accent'){m.color.lerp(new THREE.Color(0x347c79),.48);if(m.emissive){m.emissive.setHex(0x15514a);m.emissiveIntensity=.34;}}
    }
    for(const [l,b] of lights){
      if(b.mode==='sconce'){l.color.setHex(0xffb26a);l.intensity=3.12;}
      if(b.mode==='ceiling'){l.color.setHex(0xffd4a3);l.intensity=1.52;}
      if(b.mode==='cool'){l.color.setHex(0x8dc4d2);l.intensity=1.00;}
    }
  }
  function setActive(next) {
    next=Boolean(next);
    if(next===active)return;
    if(next){
      // Snapshot at entry so a different room's own settings stay its baseline.
      lighting={hemi:hemi.intensity,hemiColor:hemi.color.getHex(),sun:sun.intensity,exposure:renderer.toneMappingExposure};
      for(const [m,s] of contact){
        m.onBeforeCompile=s.patched;m.customProgramCacheKey=s.programKey;m.needsUpdate=true;
      }
      apply();
    }else{
      restore();
      // Some portal trim is intentionally visible from Hall. Return the
      // original shader there too, not just a zeroed effect uniform.
      for(const [m,s] of contact){
        m.onBeforeCompile=s.old;m.customProgramCacheKey=s.key;m.needsUpdate=true;
      }
      lighting=null;
    }
    active=next;
  }
  return {setActive,isActive:()=>active,
    budget:()=>({existingLights:lights.size,existingMaterials:mats.size,contactPrograms:contact.size,
      extraGeometry:0,extraTextures:0,extraTargets:0,extraPasses:0,extraUniformsPerContactProgram:1})};
}
