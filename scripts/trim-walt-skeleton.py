"""Pack the licensed KayKit GLB with only the duel's native clips; no SDK required."""
import json, struct, sys
from pathlib import Path
source,out=map(Path,sys.argv[1:])
data=source.read_bytes()
assert data[:4]==b'glTF' and struct.unpack_from('<I',data,4)[0]==2
size,kind=struct.unpack_from('<II',data,12)
assert kind==0x4E4F534A
j=json.loads(data[20:20+size])
old=data[28+size:]
assert len(j['buffers'])==1 and not j.get('extensionsUsed')
keep={'Spawn_Ground_Skeletons','Walking_D_Skeletons','Unarmed_Melee_Attack_Punch_A','Death_C_Skeletons','Idle_Combat','Spellcast_Summon'}
j['animations']=[a for a in j['animations'] if a['name'] in keep]
assert {a['name'] for a in j['animations']}==keep
used=set()
def visit(k,parent):
 if k in parent:used.add(parent[k])
for m in j['meshes']:
 for p in m['primitives']:
  visit('indices',p);used.update(p['attributes'].values())
  for t in p.get('targets',[]):used.update(t.values())
for skin in j['skins']:visit('inverseBindMatrices',skin)
for a in j['animations']:
 for s in a['samplers']:used.update((s['input'],s['output']))
mapping={i:n for n,i in enumerate(sorted(used))}
def remap(k,parent,m):
 if k in parent:parent[k]=m[parent[k]]
for m in j['meshes']:
 for p in m['primitives']:
  remap('indices',p,mapping)
  for a in [p['attributes'],*p.get('targets',[])]:
   for k in a:remap(k,a,mapping)
for s in j['skins']:remap('inverseBindMatrices',s,mapping)
for a in j['animations']:
 for s in a['samplers']:
  for k in ('input','output'):remap(k,s,mapping)
j['accessors']=[j['accessors'][i] for i in sorted(used)]
views=[*j['accessors'],*j.get('images',[])]
for a in j['accessors']:
 assert not a.get('sparse')
selected=sorted({a['bufferView'] for a in views if 'bufferView' in a})
view_map={i:n for n,i in enumerate(selected)}
packed=bytearray(); new_views=[]
for i in selected:
 v=dict(j['bufferViews'][i]); offset=v.get('byteOffset',0)
 packed.extend(b'\0'*(-len(packed)%4));v['byteOffset']=len(packed)
 packed.extend(old[offset:offset+v['byteLength']]);new_views.append(v)
for a in views:remap('bufferView',a,view_map)
j['bufferViews']=new_views;j['buffers'][0]['byteLength']=len(packed)
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
packed.extend(b'\0'*(-len(packed)%4))
out.parent.mkdir(parents=True,exist_ok=True)
out.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(packed))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(packed),0x004E4942)+packed)
print(f'{out}: {out.stat().st_size} bytes')
