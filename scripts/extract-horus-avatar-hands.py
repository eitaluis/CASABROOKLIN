"""Create the normal-density hand donor from the existing licensed Ara source."""
import json,re,struct,sys
from collections import OrderedDict
from pathlib import Path
src,dest=map(Path,sys.argv[1:3]);data=src.read_bytes()
ln=struct.unpack_from('<I',data,12)[0]; j=json.loads(data[20:20+ln]);start=28+ln
prim=j['meshes'][0]['primitives'][0];names=[j['nodes'][i].get('name','').lower() for i in j['skins'][0]['joints']]
comb={5121:'B',5123:'H',5125:'I',5126:'f'}
dim={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def take(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];key='<'+comb[a['componentType']]*dim[a['type']]
 size=struct.calcsize(key); stride=v.get('byteStride',size)
 offset=start+v.get('byteOffset',0)+a.get('byteOffset',0)
 return a,[struct.unpack_from(key,data,offset+z*stride) for z in range(a['count'])]
joints=take(prim['attributes']['JOINTS_0'])[1];weights=take(prim['attributes']['WEIGHTS_0'])[1]
ids=take(prim['indices'])[1];mapped=OrderedDict();tri=[];sourceCount=[]
for side in ('left','right'):
 match=re.compile(side+r'hand(?:thumb|index|middle|ring|pinky|[0-9]|$)')
 valid={i:sum(w for bone,w in zip(a,b) if match.search(names[bone])) for i,(a,b) in enumerate(zip(joints,weights))}
 hits=0
 for u in range(0,len(ids),3):
  t=[i[0] for i in ids[u:u+3]]; scores=[valid[i] for i in t]
  if min(scores)<.007 or max(scores)<.13:continue
  for q in t:
   if q not in mapped:mapped[q]=len(mapped)
   tri.append((mapped[q],))
  hits+=1
 sourceCount.append(hits)
assert min(sourceCount)>900,sourceCount
binary=bytearray(); views=[];access=[]
def add(a,values,target=None):
 key='<'+comb[a['componentType']]*dim[a['type']]
 blob=b''.join(struct.pack(key,*x) for x in values)
 v={'buffer':0,'byteOffset':len(binary),'byteLength':len(blob)}
 if target:v['target']=target
 views.append(v);binary.extend(blob);binary.extend(bytes(-len(binary)%4))
 q={'bufferView':len(views)-1,'componentType':a['componentType'],'count':len(values),'type':a['type']}
 if a.get('normalized'):q['normalized']=True
 if a['type'] in ('VEC3','SCALAR'):
  q['min']=[min(p) for p in zip(*values)];q['max']=[max(p) for p in zip(*values)]
 access.append(q);return len(access)-1
attrs={}
for key in ['POSITION','NORMAL','JOINTS_0','WEIGHTS_0']:
 a,val=take(prim['attributes'][key]);attrs[key]=add(a,[val[i] for i in mapped],34962)
outIdx=add({'componentType':5123,'type':'SCALAR'},tri,34963)
s=j['skins'][0];a,val=take(s['inverseBindMatrices']);s['inverseBindMatrices']=add(a,val)
j['meshes']=[{'name':'Ara Hórus · mãos originais de alta densidade','primitives':[{'attributes':attrs,'indices':outIdx}]}]
j={k:j[k] for k in ['asset','scene','scenes','nodes','skins','meshes']}; j['accessors']=access;j['bufferViews']=views;j['buffers']=[{'byteLength':len(binary)}]
j['asset']['extras']={'source':'Ara / MakeHuman CC0 The Powerlifter, original donor of the in-game Hórus avatar, before silhouette decimation','changes':'Only original hand triangles retained; inverse binds, normals and original vertex weights retained; no textures, clothes or geometry outside the hand region.'}
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
dest.write_bytes(struct.pack('<III',0x46546c67,2,28+len(js)+len(binary))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(binary),0x004e4942)+binary)
print('hand triangles',sourceCount,'vertices',len(mapped),'bytes',dest.stat().st_size)
