"""Convert the official Sketchfab Duznot GLB into an animated game asset.
Usage: python scripts/pack-duznot-skeleton.py ORIGINAL.glb KAYKIT.glb SHADOW_STEP.png OUTPUT.glb [SHABTI.glb]
Requires numpy, scipy and Pillow. Recolors only the emissive eye mask.
"""
import io,json,struct,sys
from pathlib import Path
from collections import Counter
import numpy as np
from scipy.spatial.transform import Rotation
from PIL import Image

def load(path):
 data=Path(path).read_bytes()
 assert data[:4]==b'glTF'
 length,kind=struct.unpack_from('<II',data,12)
 assert kind==0x4E4F534A
 return json.loads(data[20:20+length]),data[28+length:]
def matrix(n):
 if 'matrix' in n:return np.asarray(n['matrix']).reshape(4,4).T
 m=np.eye(4);m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
def rot(m):
 a=m[:3,:3];return Rotation.from_matrix(a/np.linalg.norm(a,axis=0))
def floats(j,b,i,n):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 assert a['componentType']==5126 and v.get('byteStride',4*n)==4*n
 return np.frombuffer(b,dtype='<f4',count=int(a['count'])*n,offset=a.get('byteOffset',0)+v.get('byteOffset',0)).reshape(-1,n).copy()
src,sb=load(sys.argv[2]); dst,db=load(sys.argv[1])
pbuf=bytearray(db[:dst['buffers'][0]['byteLength']])
sn=src['nodes'];dn=dst['nodes']; sworld={}; sloc={i:matrix(n) for i,n in enumerate(sn)}
def walk(i,p):
 sworld[i]=p@sloc[i]
 for child in sn[i].get('children',[]):walk(child,sworld[i])
for i in src['scenes'][0]['nodes']:walk(i,np.eye(4))
skin=dst['skins'][0]; jts=skin['joints']; dr=skin['skeleton']
parents={child:i for i,n in enumerate(dn) for child in n.get('children',[])}
dworld={i:np.linalg.inv(a.reshape(4,4).T) for i,a in zip(jts,floats(dst,db,skin['inverseBindMatrices'],16))}
dloc={i:np.linalg.inv(dworld[parents[i]])@dworld[i] if parents.get(i) in dworld else dworld[i] for i in jts}
meshnode=next(i for i,n in enumerate(dn) if n.get('skin')==0)
for i in jts:
 a=dloc[i]
 dn[i].pop('matrix',None);dn[i]['translation']=a[:3,3].tolist();dn[i]['rotation']=rot(a).as_quat().tolist();dn[i]['scale']=np.linalg.norm(a[:3,:3],axis=0).tolist()
dn[dr]['name']='root'
box=dst['accessors'][dst['meshes'][0]['primitives'][0]['attributes']['POSITION']]
assert box['max'][1]>4
scale=1.57/(box['max'][1]-box['min'][1])
dn.append({'name':'DuznotNormalised','children':[dr,meshnode],'scale':[scale]*3,'translation':[0,-scale*box['min'][1],0]})
dst['scenes'][0]['nodes']=[len(dn)-1]
dn[meshnode].pop('matrix',None)
for k in ['translation','scale','rotation']:dn[meshnode].pop(k,None)

mapping={'root':'root','hips':'Hips_01','spine':'Spine_02','chest':'Chest_03','head':'Head_05',
 'upperarm.l':'Left arm_08','lowerarm.l':'Left elbow_09','hand.l':'Left hand_010',
 'upperarm.r':'Right arm_021','lowerarm.r':'Right elbow_022','hand.r':'Right hand_023',
 'upperleg.l':'Left leg_034','lowerleg.l':'Left knee_035','foot.l':'Left ankle_036','toes.l':'Left toe_037',
 'upperleg.r':'Right leg_038','lowerleg.r':'Right knee_039','foot.r':'Right ankle_040','toes.r':'Right toe_041'}
lookup={n['name']:i for i,n in enumerate(dn)}
dhips=lookup['Hips_01']; dx={i:lookup[mapping[n['name']]] for i,n in enumerate(sn) if n['name'] in mapping}
def append_view(data):
 pbuf.extend(b'\0'*(-len(pbuf)%4))
 v=len(dst['bufferViews']);dst['bufferViews'].append({'buffer':0,'byteOffset':len(pbuf),'byteLength':len(data)})
 pbuf.extend(data);return v
def append_accessor(a):
 a=np.asarray(a,dtype='<f4');size=a.shape[1]
 out={'bufferView':append_view(a.tobytes()),'componentType':5126,'count':len(a),'type':{1:'SCALAR',3:'VEC3',4:'VEC4'}[size]}
 if size==1:out.update(min=[float(a.min())],max=[float(a.max())])
 dst['accessors'].append(out);return len(dst['accessors'])-1

dst['animations']=[]
for clip in src['animations']:
 if clip['name']=='Spellcast_Summon' or (len(sys.argv)>5 and clip['name']=='Unarmed_Melee_Attack_Punch_A'):continue
 channels=[]; samplers=[];times={}
 for item in clip['channels']:
  c=item['target'];i=c['node'];path=c['path']
  if i not in dx or path not in ['rotation','translation']:continue
  si=clip['samplers'][item['sampler']];ti=dx[i]
  if path=='translation':
   if ti==dr and clip['name']=='Spawn_Ground_Skeletons':
    output=floats(src,sb,si['output'],3);v=output-sloc[i][:3,3]
    # Preserve the original upward emergence; x/z belong to combat navigation.
    output=np.column_stack((np.zeros(len(v)),v[:,1]/scale,np.zeros(len(v))))+dloc[ti][:3,3]
   elif ti==dhips:
    v=floats(src,sb,si['output'],3)-sloc[i][:3,3]
    output=rot(dworld[dr]).inv().apply(v)/scale+dloc[ti][:3,3]
   else:continue
  else:
   ds=rot(sworld[i]);dt=rot(dworld[ti]);bs=rot(sloc[i]);bt=rot(dloc[ti])
   a=dt.inv()*ds
   output=(bt*a*bs.inv()*Rotation.from_quat(floats(src,sb,si['output'],4))*a.inv()).as_quat()
   for k in range(1,len(output)):
    if np.dot(output[k-1],output[k])<0:output[k]*=-1
  if si['input'] not in times:times[si['input']]=append_accessor(floats(src,sb,si['input'],1))
  sampler=len(samplers);samplers.append({'input':times[si['input']],'output':append_accessor(output),'interpolation':'LINEAR'})
  channels.append({'sampler':sampler,'target':{'node':ti,'path':path}})
 assert len(channels)>=15
 dst['animations'].append({'name':clip['name'],'channels':channels,'samplers':samplers})
if len(sys.argv)>5:
 sj,sbytes=load(sys.argv[5]); sjn=sj['nodes'];local={i:matrix(n) for i,n in enumerate(sjn)}; world={}
 def visit(i,p):
  world[i]=p@local[i]
  for child in sjn[i].get('children',[]):visit(child,world[i])
 for i in sj['scenes'][0]['nodes']:visit(i,np.eye(4))
 snames={n['name']:i for i,n in enumerate(sjn)}
 smap={'pelvis':'Hips_01','spine_01':'Spine_02','spine_03':'Chest_03','neck_01':'Neck_04','Head':'Head_05',
       'clavicle_l':'Left shoulder_07','upperarm_l':'Left arm_08','lowerarm_l':'Left elbow_09','hand_l':'Left hand_010',
       'clavicle_r':'Right shoulder_020','upperarm_r':'Right arm_021','lowerarm_r':'Right elbow_022','hand_r':'Right hand_023',
       'thigh_l':'Left leg_034','calf_l':'Left knee_035','foot_l':'Left ankle_036','ball_l':'Left toe_037',
       'thigh_r':'Right leg_038','calf_r':'Right knee_039','foot_r':'Right ankle_040','ball_r':'Right toe_041'}
 torso=snames['spine_02']
 for clip in sj['animations']:
  if clip['name'] not in {'punch_jab','kick','sword_block','hit_chest','hit_knockback'}:continue
  channels=[];samplers=[];times={}
  rotations={c['target']['node']:clip['samplers'][c['sampler']] for c in clip['channels'] if c['target']['path']=='rotation'}
  for name,target in smap.items():
   ni=snames[name];ti=lookup[target];ss=rotations.get(ni)
   if ss is None:continue
   source_times=floats(sj,sbytes,ss['input'],1).ravel()
   local_anim=Rotation.from_quat(floats(sj,sbytes,ss['output'],4));baseline=rot(local[ni])
   if name=='spine_03' and torso in rotations:
    t=rotations[torso]; at=floats(sj,sbytes,t['input'],1).ravel(); ar=Rotation.from_quat(floats(sj,sbytes,t['output'],4))
    from scipy.spatial.transform import Slerp
    local_anim=Slerp(at,ar)(np.clip(source_times,at[0],at[-1]))*local_anim
    baseline=rot(local[torso])*baseline
   a=rot(dworld[ti]).inv()*rot(world[ni])
   output=(rot(dloc[ti])*a*baseline.inv()*local_anim*a.inv()).as_quat()
   for k in range(1,len(output)):
    if np.dot(output[k-1],output[k])<0:output[k]*=-1
   if ss['input'] not in times:times[ss['input']]=append_accessor(source_times.reshape(-1,1))
   sampler=len(samplers);samplers.append({'input':times[ss['input']],'output':append_accessor(output),'interpolation':'LINEAR'})
   channels.append({'sampler':sampler,'target':{'node':ti,'path':'rotation'}})
  assert len(channels)>=19
  dst['animations'].append({'name':clip['name'],'channels':channels,'samplers':samplers})
assert len(dst['animations'])==(9 if len(sys.argv)>5 else 5)
# Re-map the eye emission, not the bone albedo, normals or authored intensity.
orig=Image.open(sys.argv[3]).convert('RGBA')
purple=Counter((r,g,b) for r,g,b,a in orig.getdata() if a>142 and b>100 and r>g*1.2 and b>g*1.35).most_common(1)[0][0]
m=dst['materials'][0]; eye=dst['images'][dst['textures'][m['emissiveTexture']['index']]['source']]
old=dst['bufferViews'][eye['bufferView']];p=old.get('byteOffset',0)
red=np.asarray(Image.open(io.BytesIO(db[p:p+old['byteLength']])).convert('RGB'))[:,:,0]
strength=red.astype(np.float32)/max(1,np.max(red)); tint=np.rint(strength[...,None]*purple).astype(np.uint8)
png=io.BytesIO();Image.fromarray(tint).save(png,format='PNG',optimize=True)
eye['bufferView']=append_view(png.getvalue())
# Repack all views referenced by accessors/images, stripping the old red-eye image.
for a in dst['accessors']:assert not a.get('sparse')
views=[*dst['accessors'],*dst['images']]
oldviews=dst['bufferViews'];vmap={};final=bytearray();dst['bufferViews']=[]
for i in sorted({x['bufferView'] for x in views if 'bufferView' in x}):
 v=dict(oldviews[i]);offset=v.get('byteOffset',0)
 final.extend(b'\0'*(-len(final)%4));v['byteOffset']=len(final);final.extend(pbuf[offset:offset+v['byteLength']])
 vmap[i]=len(dst['bufferViews']);dst['bufferViews'].append(v)
for a in views:
 if 'bufferView' in a:a['bufferView']=vmap[a['bufferView']]
dst['buffers'][0]['byteLength']=len(final)
j=json.dumps(dst,separators=(',',':')).encode();j+=b' '*(-len(j)%4);final.extend(b'\0'*(-len(final)%4))
Path(sys.argv[4]).write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(final))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(final),0x004E4942)+final)
print('Rig retarget:',len(dst['animations']),'clips, eye tone',purple,'bytes',Path(sys.argv[4]).stat().st_size)
