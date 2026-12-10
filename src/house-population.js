// Ambient residents: lightweight articulated silhouettes, shared instanced geometry,
// no extra models, lights, combat targets, colliders or per-character animation mixers.
export function createHousePopulation({ THREE, roomRoots, isTouchDevice = false, interactables = [] }) {
  const palette = {
    linen:0xd9c8a7, indigo:0x30475d, teal:0x366c68, ochre:0xb58b50,
    plum:0x704d58, olive:0x6a7253, charcoal:0x373c40, gold:0xbc975a,
    ink:0x302b24, paper:0xe6cc95, bronze:0x876b43, clay:0x387c78
  };
  const p = palette;
  const person = (name, age, x,y,z,yaw, activity, skin, hair, clothes, extras={}) =>
    ({name,age,x,y,z,yaw,activity,skin,hair,clothes,...extras});
  const bench = (name,angle,skin,hair,clothes,age='adult') => person(name,age,
    Math.sin(angle)*3.34,13.66,-.5+Math.cos(angle)*3.34,angle+Math.PI,'sit',skin,hair,clothes);
  const specs = {
    hall:[
      bench('Nadia',.84,0x8b573b,0x211c1a,p.teal),
      bench('Amir',1.10,0xbb8761,0x3a261b,p.linen,'teen'),
      bench('Maya',4.12,0xa56d4c,0x251c19,p.plum),
      bench('Samir',5.36,0xd3a77f,0x433227,p.indigo,'teen'),
      person('Leila','adult',-6.1,13.175,3.9,Math.PI/2,'talk',0x754a35,0x211a16,p.olive,{hairStyle:'bun'}),
      person('Ibrahim','adult',-4.75,13.175,3.9,-Math.PI/2,'listen',0xc08b66,0x47352b,p.ochre),
      person('Yasmin','child',5.6,13.175,3.7,.5,'read',0xb77c53,0x201915,p.plum,{hairStyle:'long'}),
      person('Omar','teen',6.9,13.175,4.8,-2.1,'walk',0x87553d,0x241e19,p.teal,{path:.65})
    ],
    library:[
      person('Hana','adult',-2.2,-17.4,1.3,Math.PI,'read',0xb78260,0x241c18,p.indigo,{hairStyle:'bun'}),
      person('Nour','teen',.5,-17.4,1.3,Math.PI,'read',0x845038,0x241b16,p.teal),
      person('Mina','child',2.35,-17.4,1.55,Math.PI,'read',0xcb926b,0x35251d,p.plum,{hairStyle:'long'}),
      person('Salim','adult',-1.5,-17.4,-2.35,0,'read',0x976349,0x29221c,p.linen),
      person('Amina','teen',5.6,-17.4,2.8,Math.PI/2,'talk',0x73472e,0x211b17,p.olive,{hairStyle:'long'}),
      person('Rami','teen',6.85,-17.4,2.8,-Math.PI/2,'listen',0xd5a17d,0x573c28,p.ochre),
      person('Lina','child',-5.7,-17.4,2.9,-.5,'walk',0xa66e4c,0x2e2119,p.teal,{hairStyle:'bun',path:.5})
    ],
    training:[
      person('Tariq','teen',-30.1,16.875,-6.7,0,'spar',0x8b563b,0x241b18,p.indigo),
      person('Shabti de prática A','shabti',-30.1,16.875,-5.1,Math.PI,'shabti',p.clay,p.indigo,p.clay),
      person('Zara','adult',-20.5,16.875,-6.7,0,'spar',0xbc865e,0x33241c,p.teal,{hairStyle:'bun'}),
      person('Shabti de prática B','shabti',-20.5,16.875,-5.1,Math.PI,'shabti',p.clay,p.indigo,p.clay),
      person('Farid','adult',-32.1,16.875,-3.1,2.35,'listen',0x77503a,0x25201c,p.linen),
      person('Layla','teen',-31.1,16.875,-3.8,-.75,'talk',0xca9871,0x3a2c21,p.plum,{hairStyle:'long'}),
      person('Nabil','teen',-19.5,16.875,8.1,Math.PI,'spar',0xa16a45,0x241d18,p.ochre),
      person('Shabti de prática C','shabti',-19.5,16.875,6.5,0,'shabti',p.clay,p.indigo,p.clay)
    ]
  };
  const geometries = {
    round:new THREE.SphereGeometry(1,12,9),
    tube:new THREE.CylinderGeometry(1,1,1,10,1),
    taper:new THREE.CylinderGeometry(.72,1,1,10,1),
    box:new THREE.BoxGeometry(1,1,1)
  };
  const material = new THREE.MeshStandardMaterial({color:0xffffff,roughness:.83,metalness:.03});
  const rooms = new Map();
  const pos = new THREE.Vector3(), scale = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const q = new THREE.Quaternion(), yawQ = new THREE.Quaternion(), localQ = new THREE.Quaternion();
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), axis = new THREE.Vector3();
  let activeName = '', lastTick = -Infinity, visibleCount = 0, wasAllowed = false;
  function ensure(name) {
    if (!specs[name] || rooms.has(name)) return;
    const group = new THREE.Group(); group.name = 'Moradores da Casa · '+name;
    roomRoots[name].add(group);
    const people = specs[name].slice();
    // Mobile uses the same residents and layouts, with fewer background walkers/observers.
    if (isTouchDevice) {
      const omit = name==='hall' ? ['Omar','Samir'] : name==='library' ? ['Lina'] : ['Farid','Layla','Nabil','Shabti de prática C'];
      for(let i=people.length-1;i>=0;i--) if(omit.includes(people[i].name)) people.splice(i,1);
    }
    const batches={};
    for (const [key,geo] of Object.entries(geometries)) {
      const mesh=new THREE.InstancedMesh(geo,material,people.length*48);
      mesh.name='NPC batch · '+key; mesh.count=0; mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow=false; mesh.receiveShadow=false; group.add(mesh); batches[key]=mesh;
    }
    const room={group,people,batches}; rooms.set(name,room);
    for(const npc of people) {
      if(npc.age==='shabti'||npc.activity==='walk') continue;
      const lines={
        read:'Estou tentando decifrar estes hieróglifos. Cada palavra tem seu próprio poder.',
        talk:'A Casa está cheia de aprendizes hoje. Ainda temos muito a estudar.',
        listen:'Os magos mais experientes dizem que a prática exige paciência.',
        sit:'Descansar também faz parte do treinamento de um mago.',
        spar:'Treino com um shabti de prática. A prova oficial começa no quadro da aula.'
      };
      interactables.push({kind:'house-resident',zone:name,name:npc.name,label:'Conversar com '+npc.name,
        prompt:'E / INTERAGIR · Conversar com '+npc.name,
        position:new THREE.Vector3(npc.x,npc.y+(npc.activity==='sit'?-.48:0),npc.z),radius:1.3,
        isAvailable:()=>room.group.visible && activeName===name,
        onInteract:()=>npc.name+': '+lines[npc.activity]});
    }
  }
  function drawRoom(room,time,player) {
    const {batches}=room;
    const counts={round:0,tube:0,taper:0,box:0};
    visibleCount=0;
    for(let i=0;i<room.people.length;i++){
      const n=room.people[i], phase=i*1.71;
      if(player && Math.hypot(n.x-player.x,n.z-player.z)>27) continue;
      visibleCount++;
      const child=n.age==='child', teen=n.age==='teen', sh=n.age==='shabti';
      const h=child?.66:teen?.87:sh?1.05:1;
      const sit=n.activity==='sit', reading=n.activity==='read', walking=n.activity==='walk';
      const spar=n.activity==='spar'||sh, talk=n.activity==='talk';
      const t=time+phase;
      // Smooth alternating blows and blocks, shared phase between each pair.
      const duelTime=time*1.55+(n.x<-25?0:1.6)+(n.z>0?2:0)+(sh?Math.PI:0);
      const strike=Math.pow(Math.max(0,Math.sin(duelTime)),3);
      const walkPhase=t*2.5;
      const walkOrbit=t*.65;
      const dx=walking?Math.sin(walkOrbit)*(n.path||.6):0;
      const dz=walking?Math.cos(walkOrbit)*.36:spar?Math.cos(duelTime)*.08:0;
      const yaw=walking?Math.atan2(Math.cos(walkOrbit)*(n.path||.6),-Math.sin(walkOrbit)*.36):n.yaw;
      yawQ.setFromAxisAngle(up,yaw);
      const originX=n.x+dx, originY=n.y, originZ=n.z+dz;
      const breath=Math.sin(t*2.0)*.009;
      const hip=sit?.11:.86+breath-(spar?.055:0);
      const shoulder=hip+.45, neck=shoulder+.10, headY=neck+.14;
      const body=n.clothes, trim=sh?p.gold:(i%2?p.ochre:p.linen);
      const skin=n.skin, pants=sh?0x306763:(i%3===0?0x51534b:0x353b40);
      const width=child?.90:teen?.95:1;
      function part(kind,c,x,y,z,sx,sy,sz,rotation=null){
        const mesh=batches[kind], index=counts[kind]++;
        if(index>=mesh.instanceMatrix.count) return;
        pos.set(x*h,y*h,z*h).applyQuaternion(yawQ);
        pos.x+=originX;pos.y+=originY;pos.z+=originZ;
        scale.set(sx*h,sy*h,sz*h);
        q.copy(yawQ);if(rotation)q.multiply(rotation);
        matrix.compose(pos,q,scale);mesh.setMatrixAt(index,matrix);
        mesh.setColorAt(index,color.setHex(c));
      }
      function orb(c,x,y,z,sx,sy,sz){part('round',c,x,y,z,sx,sy,sz);}
      function limb(c,a,b,r,tip=r){
        axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        const len=axis.length(); if(len<.001)return;
        localQ.setFromUnitVectors(up,axis.multiplyScalar(1/len));
        part('taper',c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len+.018,tip,localQ);
      }
      // Sculpted overlapping volumes, layered cloth, belt, collar and cuffs.
      orb(body,0,hip+.13,0,.183*width,.19,.116);
      part('taper',body,0,hip+.25,0,.218*width,.42,.14);
      orb(body,0,shoulder-.075,0,.238*width,.15,.13);
      part('tube',trim,0,hip+.065,0,.188*width,.045,.123);
      orb(trim,0,neck-.04,0,.128,.038,.109);
      orb(skin,0,neck+.006,0,.07,.09,.065);
      const nod=reading?-.045:Math.sin(t*.85)*.017;
      const headZ=reading?.055:0;
      orb(skin,0,headY+nod,headZ,.117*(child?1.15:1),.158,.115);
      orb(skin,0,headY-.075+nod,headZ+.018,.091,.073,.092);
      orb(n.hair,0,headY+.078+nod,headZ-.025,.125,.102,.116);
      orb(n.hair,0,headY+.01+nod,headZ-.079,.12,.114,.065);
      if(n.hairStyle==='bun') orb(n.hair,0,headY+.10+nod,headZ-.115,.067,.067,.065);
      if(n.hairStyle==='long') {
        for(const s of [-1,1]) orb(n.hair,s*.10,headY-.04,headZ-.065,.048,.17,.067);
      }
      for(const s of [-1,1]){
        orb(skin,s*.116,headY-.018+nod,headZ,.023,.038,.025);
        orb(sh?0xe0d29a:0x2b211c,s*.046,headY+.012+nod,headZ+.104,.018,.011,.010);
        orb(n.hair,s*.046,headY+.037+nod,headZ+.104,.026,.005,.009);
      }
      orb(skin,0,headY-.021+nod,headZ+.119,.019,.028,.024);
      orb(0x785349,0,headY-.069+nod,headZ+.100,.036,.007,.009);
      if(sh){
        for(const s of [-1,1]){
          part('taper',p.indigo,s*.11,headY-.06,-.005,.059,.27,.078);
          part('tube',p.gold,s*.11,headY-.13,.025,.061,.025,.079);
        }
        orb(p.gold,0,headY+.12,.073,.027,.054,.019);
      }
      for(const s of [-1,1]){
        const x=s*.105*width;
        let knee,ankle;
        if(sit){
          knee=[x,hip-.08,.37];ankle=[x,-.37,.42];
        }else{
          const step=walking?Math.sin(walkPhase+s*Math.PI/2)*.16:0;
          knee=[x,.43,step*.50+(spar?.055:0)];
          ankle=[x,.075+Math.max(0,step)*.18,step];
        }
        limb(pants,[x,hip,0],knee,.085);
        orb(pants,...knee,.071,.075,.071);
        limb(pants,knee,ankle,.061);
        orb(0x302b28,ankle[0],ankle[1]-.023,ankle[2]+.045,.077,.052,.139);
        const start=[s*.227*width,shoulder-.015,0];
        let elbow=[s*.26,hip+.19,.025], hand=[s*.24,hip+.015,.06];
        if(reading){elbow=[s*.23,hip+.18,.17];hand=[s*.155,hip+.30,.37];}
        else if(sit){elbow=[s*.24,hip+.19,.16];hand=[s*.12,hip+.10,.33];}
        else if(spar){
          elbow=[s*.27,hip+.27,.12+strike*.12];
          hand=s===1?[s*(.20-.04*strike),hip+.34+strike*.13,.29+strike*.32]:
            [s*.19,hip+.39,.27];
        }else if(talk&&s===1){
          const g=.5+.5*Math.sin(t*2.1);elbow=[.25,hip+.27,.1];hand=[.19+g*.08,hip+.31+g*.15,.20+g*.1];
        }else if(walking){hand[2]=Math.sin(walkPhase-s*Math.PI/2)*.16;}
        orb(body,...start,.085,.092,.09);
        limb(body,start,elbow,.074);
        orb(body,...elbow,.058,.065,.061);
        limb(skin,elbow,hand,.048);
        orb(skin,...hand,.051,.061,.043);
        if(spar&&s===1){
          const end=[hand[0]+.06,hand[1]+.35-strike*.20,hand[2]+.10+strike*.35];
          limb(sh?p.bronze:0x826341,hand,end,.027);
          if(sh){
            const curve=[end[0]+.055,end[1]+.07,end[2]+.075];
            const tip=[curve[0]+.09,curve[1]+.015,curve[2]+.055];
            limb(p.gold,end,curve,.032);limb(p.bronze,curve,tip,.024);
          }else orb(0xb69b65,...end,.035,.035,.035);
        }
        if(sh&&s===-1){
          orb(p.gold,hand[0],hand[1],hand[2]+.07,.15,.21,.047);
          orb(p.clay,hand[0],hand[1],hand[2]+.105,.128,.183,.033);
          orb(p.gold,hand[0],hand[1],hand[2]+.14,.038,.038,.027);
        }
      }
      if(reading){
        const scrollY=hip+.30;
        localQ.setFromAxisAngle(new THREE.Vector3(1,0,0),-.65);
        part('box',p.paper,0,scrollY+.012,.365,.34,.20,.016,localQ);
        for(const s of [-1,1]) part('tube',0xc3a16a,s*.17,scrollY+.012,.365,.024,.23,.024,localQ);
        for(let j=0;j<4;j++)part('box',p.ink,-.015,scrollY+.065-j*.028,.381+j*.02,.18-(j%2)*.034,.006,.005);
      }
    }
    for(const [key,mesh] of Object.entries(batches)){
      mesh.count=Math.min(counts[key],mesh.instanceMatrix.count);
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  function update(name,time,player,trainingStatus){
    const room=rooms.get(name);
    const allowed=!!room && !(name==='training' && (trainingStatus?.challengeActive||trainingStatus?.targetPracticeActive));
    for(const [key,r] of rooms)r.group.visible=key===name&&allowed;
    if(!allowed){visibleCount=0;activeName=name;wasAllowed=false;return;}
    if(!wasAllowed || activeName!==name || time-lastTick>=1/(isTouchDevice?12:20)){
      drawRoom(room,time,player);lastTick=time;
    }
    activeName=name;wasAllowed=true;
  }
  return {ensure,update,getStatus:()=>({room:activeName,visible:visibleCount,loadedRooms:rooms.size})};
}
