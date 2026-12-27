"""Losslessly pack approved runtime Carter snapshot: strip zero-only morphs,
deduplicate identical skin payloads/views; never edit geometry or colors."""
import argparse,struct,json,hashlib
from pathlib import Path
import numpy as np
a=argparse.ArgumentParser();a.add_argument('source',type=Path);a.add_argument('output',type=Path);args=a.parse_args()
buf=args.source.read_bytes();n=struct.unpack_from('<I',buf,12)[0];j=json.loads(buf[20:20+n]);raw=memoryview(buf)[28+n:]
assert not j.get('animations'),'Snapshot is visual only'
views=j['bufferViews'];acc=j['accessors']
def payload(i):
 v=views[i];o=v.get('byteOffset',0);return raw[o:o+v['byteLength']]
def zero_target(i):
 a=acc[i];assert a['componentType']==5126
 if 'bufferView' not in a:return True
 v=views[a['bufferView']]
 dims={'VEC3':3,'VEC2':2,'SCALAR':1,'VEC4':4}[a['type']]
 assert v.get('byteStride',dims*4)==dims*4
 ar=np.frombuffer(payload(a['bufferView']),dtype='<f4',count=a['count']*dims,offset=a.get('byteOffset',0))
 return not np.any(ar)
stripped=0;zero_accessors=set()
for mesh in j['meshes']:
 for prim in mesh['primitives']:
  ts=prim.get('targets')
  if not ts:continue
  alltargets=[i for t in ts for i in t.values()];zeros={i for i in alltargets if zero_target(i)}
  if len(zeros)==len(set(alltargets)):
   del prim['targets'];mesh.pop('weights',None);mesh.get('extras',{}).pop('targetNames',None);stripped+=1
  else:zero_accessors.update(zeros)
for i in zero_accessors:
 acc[i].pop('bufferView',None);acc[i].pop('byteOffset',None)
used=set()
for mesh in j['meshes']:
 for prim in mesh['primitives']:
  used.update(prim['attributes'].values())
  if 'indices' in prim:used.add(prim['indices'])
  for ts in prim.get('targets',[]):used.update(ts.values())
# Deduplicate genuinely identical joint/inverse-bind data; don't merge
# differently oriented/translated meshes' skins.
skin_map={};skins=[];skin_remap={}
for k,s in enumerate(j['skins']):
 i=s.get('inverseBindMatrices')
 data=acc[i] if i is not None else None
 b=payload(data['bufferView']) if data and 'bufferView' in data else b''
 key=(tuple(s['joints']),s.get('skeleton'),hashlib.sha256(b).digest())
 if key not in skin_map:skin_map[key]=len(skins);skins.append(s);used.add(i)
 skin_remap[k]=skin_map[key]
for node in j['nodes']:
 if 'skin' in node:node['skin']=skin_remap[node['skin']]
j['skins']=skins
used.discard(None);ar={k:i for i,k in enumerate(sorted(used))}
j['accessors']=[acc[i] for i in sorted(used)]
for mesh in j['meshes']:
 for prim in mesh['primitives']:
  prim['attributes']={k:ar[v] for k,v in prim['attributes'].items()}
  if 'indices' in prim:prim['indices']=ar[prim['indices']]
  if 'targets' in prim:prim['targets']=[{k:ar[v] for k,v in t.items()} for t in prim['targets']]
for s in skins:
 if 'inverseBindMatrices' in s:s['inverseBindMatrices']=ar[s['inverseBindMatrices']]
used_views={a['bufferView'] for a in j['accessors'] if 'bufferView' in a}
used_views.update(im['bufferView'] for im in j.get('images',[]) if 'bufferView' in im)
pieces=[];offset=0;vr={};seen={};new=[]
for i in sorted(used_views):
 v=views[i];b=payload(i);key=(hashlib.sha256(b).digest(),v.get('target'),v.get('byteStride'),v['byteLength'])
 if key in seen:vr[i]=seen[key];continue
 vr[i]=len(new);seen[key]=vr[i];new.append({**v,'byteOffset':offset})
 pieces.append(bytes(b));pad=(-len(b))%4;pieces.append(b'\0'*pad);offset+=len(b)+pad
for a in j['accessors']:
 if 'bufferView' in a:a['bufferView']=vr[a['bufferView']]
for im in j.get('images',[]):
 if 'bufferView' in im:im['bufferView']=vr[im['bufferView']]
j['bufferViews']=new;j['buffers'][0]['byteLength']=offset
jsonbuf=json.dumps(j,separators=(',',':')).encode();jsonbuf+=b' '*((-len(jsonbuf))%4)
binary=b''.join(pieces)
args.output.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(jsonbuf)+8+len(binary))+struct.pack('<I4s',len(jsonbuf),b'JSON')+jsonbuf+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
print('Zero-morph-only primitives removed',stripped,'zero accessor buffers stripped',len(zero_accessors),'skin count',len(skins),'bytes',len(buf),'→',args.output.stat().st_size)
