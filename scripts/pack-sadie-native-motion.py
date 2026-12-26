import argparse,json,struct,numpy as np,pathlib
p=argparse.ArgumentParser(description='Pack offline approved Sadie clip JSON without reprocessing model geometry');p.add_argument('retargeted_json');p.add_argument('--asset-dir',default='assets/models/sadie');args=p.parse_args()
src=json.load(open(args.retargeted_json));r=pathlib.Path(args.asset_dir)
with (r/'sadie-kane-compact.glb').open('rb') as f:
 f.read(12);length,tag=struct.unpack('<II',f.read(8));native=json.loads(f.read(length))
bones={x['name']:x for x in src['bones']}
nb={x.get('name'):x for x in native['nodes']}
def qmul(a,b):
 x,y,z,w=a;xx,yy,zz,ww=b
 return [w*xx+x*ww+y*zz-z*yy,w*yy-x*zz+y*ww+z*xx,w*zz+x*yy-y*xx+z*ww,w*ww-x*xx-y*yy-z*zz]
chunks=[];offset=0;times_cache={}
def store(a,dedup=False):
 global offset
 a=np.array(a,dtype='<f4');b=a.tobytes()
 if dedup and b in times_cache:return times_cache[b]
 idx=offset;chunks.append(b);offset+=len(a)
 if dedup:times_cache[b]=idx
 return idx
out={'height':src['height'],'clips':{}}
for id,c in src['clips'].items():
 tracks=[]
 for t in c['tracks']:
  name=t['name'];target,prop=name.rsplit('.',1)
  if prop not in ('position','quaternion') and not prop.startswith('araFace'):continue
  if prop in ('position','quaternion'):
   srcb=bones.get(target);dst=nb.get(target) or (nb.get('WeaponR') if target=='WeaponR_model' else None)
   if not srcb or not dst:continue
   name=dst['name']+'.'+prop
  dim={'quaternion':4,'vector':3,'number':1}[t['type']]
  v=np.array(t['values']).reshape(-1,dim)
  if prop=='position':v+=np.array(dst.get('translation',[0,0,0]))-np.array(srcb['p'])
  if prop=='quaternion':
   q=np.array(srcb['q']);q[:3]*=-1;offsetQ=qmul(dst.get('rotation',[0,0,0,1]),q)
   if max(abs(np.array(offsetQ)-[0,0,0,1]))>1e-6:v=np.array([qmul(offsetQ,x) for x in v])
  times=t['times']
  if np.max(np.abs(v-v[0]))<1e-7: v=v[:1];times=times[:1]
  tracks.append([name,t['type'],store(times,True),len(times),store(v.flatten()),t.get('interpolation')])
 out['clips'][id]=[c['name'],c['duration'],tracks]
a=json.dumps(out,separators=(',',':')).encode();pad=(-len(a))%4;a+=b' '*pad
with (r/'sadie-motion-bank.bin').open('wb') as f:f.write(struct.pack('<I',len(a)));f.write(a);f.write(b''.join(chunks))
print('pack',len(out['clips']),offset*4,(r/'sadie-motion-bank.bin').stat().st_size)
