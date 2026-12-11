#!/usr/bin/env python3
"""Build asset from official restore50 GLB. Requires Python numpy/pillow and simplify.mjs outputs."""
import copy,io,json,math,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image
src=Path(sys.argv[1] if len(sys.argv)>1 else 'original.glb').read_bytes()
count,=struct.unpack_from('<I',src,12); doc=json.loads(src[20:20+count]); sourceBin=src[28+count:]
bin=bytearray()
compact="--compact" in sys.argv
out={
 'asset':{'version':'2.0','generator':'Casa Brooklin/restore50 wing rig v1', 'copyright':'“Peregrine Falcon In Flight” by restore50, CC BY 4.0. Adapted: rig, wing animation, mesh simplification and texture encoding.','extras':{'source':'https://sketchfab.com/3d-models/peregrine-falcon-in-flight-9edec05e5117454eb74373a6dfdc30e9','license':'https://creativecommons.org/licenses/by/4.0/'}},
 'extensionsUsed':['KHR_texture_transform'],
 'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':[], 'meshes':[], 'skins':[],'animations':[],
 'materials':copy.deepcopy(doc['materials']),
 'textures':copy.deepcopy(doc['textures']), 'samplers':copy.deepcopy(doc['samplers']),
 'images':[],'accessors':[],'bufferViews':[],'buffers':[{}]
}
if compact:
 out["extensionsUsed"].append("KHR_mesh_quantization")
 out["extensionsRequired"]=["KHR_mesh_quantization"]
def align(data):
 while len(bin)%4:bin.append(0)
 n=len(out['bufferViews']);out['bufferViews'].append({'buffer':0,'byteOffset':len(bin),'byteLength':len(data)})
 bin.extend(data);return n
def accessor(data, width, dtype='<f4', bounds=False, target=None, mode=None):
 a=np.asarray(data,dtype=dtype).reshape(-1,width)
 if target==34962 and a.strides[0]%4:
  stride=(a.strides[0]+3)//4*4
  padded=np.zeros((a.shape[0],stride),dtype='u1');padded[:,:a.strides[0]]=a.view('u1').reshape(a.shape[0],-1)
  view=align(padded.tobytes());out['bufferViews'][view]['byteStride']=stride
 else:view=align(a.tobytes())
 if target:out['bufferViews'][view]['target']=target
 fmt={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[width]
 rec={'bufferView':view,'componentType':{'<f4':5126,'<u2':5123,'u1':5121,'<u4':5125,'<i2':5122}[dtype],'count':a.shape[0],'type':fmt}
 if bounds:rec.update({'min':a.min(0).tolist(),'max':a.max(0).tolist()})
 if mode:rec['normalized']=True
 out['accessors'].append(rec)
 return len(out['accessors'])-1
def old_acc(i):
 a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 return np.frombuffer(sourceBin,dtype={5126:'<f4',5125:'<u4'}[a['componentType']],offset=v.get('byteOffset',0)+a.get('byteOffset',0),count=a['count']*w).reshape(-1,w)
meshX=np.vstack([old_acc(0),old_acc(9)])
rootMat=doc['nodes'][4]['matrix']; scale=rootMat[0]; bias=np.asarray(rootMat[12:15])
evaluated=meshX*scale+bias
center=np.array([(evaluated[:,0].max()+evaluated[:,0].min())/2,evaluated[:,1].min(),0])
normalize=1.2/(evaluated[:,0].max()-evaluated[:,0].min())
norm=lambda p:(np.asarray(p)-center)*normalize
out['nodes']=[{'name':'PeregrineFlightMesh','mesh':0,'skin':0},{'name':'BirdBody'}]
anchors=[np.zeros(3)]
B={'body':0}
def bone(name, pos,parent=0):
 idx=len(anchors);p=norm(pos);B[name]=idx;anchors.append(p)
 out['nodes'].append({'name':name,'translation':(p-anchors[parent]).tolist()})
 out['nodes'][parent+1].setdefault('children',[]).append(idx+1)
 return idx
for name,sign in [('L',-1),('R',1)]:
 shoulder=bone('Shoulder_'+name,(sign*.135,.113,.073))
 elbow=bone('Elbow_'+name,(sign*.405,.168,.092),shoulder)
 bone('Wrist_'+name,(sign*.650,.179,.075),elbow)
bone('Tail',(0,-.073,-.208))
Bms=[]
for a in anchors:
 m=np.eye(4);m[:3,3]=-a;Bms.append(m.T.flatten())
out['skins']=[{'name':'Peregrine Native Mesh Wing Rig','skeleton':1,'joints':list(range(1,1+len(anchors))), 'inverseBindMatrices':accessor(Bms,16)}]
def ease(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
prims=[]
for n,m in enumerate(doc['meshes']):
 p=m['primitives'][0];at=p['attributes']
 idx=np.fromfile(f'indices{n}.bin',dtype='<u4'); used,unique=np.unique(idx,return_inverse=True)
 old=old_acc(at['POSITION'])[used]*scale+bias;x=abs(old[:,0]-center[0]);y,z=old[:,1],old[:,2]
 wing=ease(.098,.232,x)*ease(-.04,.115,y)*ease(-.255,-.135,z)*(1-ease(.24,.34,z))
 elbow=ease(.29,.48,x); wrist=ease(.53,.72,x)
 t=np.zeros((len(used),8),dtype=np.float32); t[:,0]=1-wing
 for side,mask in [('L',old[:,0]<center[0]),('R',old[:,0]>=center[0])]:
  t[:,B['Shoulder_'+side]]=mask*wing*(1-elbow)
  t[:,B['Elbow_'+side]]=mask*wing*elbow*(1-wrist)
  t[:,B['Wrist_'+side]]=mask*wing*elbow*wrist
 tail=(1-ease(.115,.22,x))*(1-ease(-.32,-.23,z))
 t[:,0]-=t[:,0]*tail;t[:,7]+=tail*(1-wing)
 joints=np.argsort(t,axis=1)[:,-4:][:,::-1]; weights=np.take_along_axis(t,joints,axis=1)
 weights/=weights.sum(1,keepdims=True)
 uv=old_acc(at['TEXCOORD_0'])[used]
 for q in range(1,5):
  assert np.array_equal(uv,old_acc(at[f'TEXCOORD_{q}'])[used]),'source UV sets diverged'
 assert len(used)<65536
 def narrow(v):return np.rint(np.clip(v,-1,1)*32767)
 for data in [old_acc(at['NORMAL'])[used],old_acc(at['TANGENT'])[used]]: assert np.abs(data).max()<=1.000001
 if compact: assert uv.min()>=0 and uv.max()<=1,(uv.min(),uv.max())
 qw=np.rint(weights*255).astype(int); qw[:,0]+=255-qw.sum(1); assert qw.min()>=0 and qw.max()<=255
 attrs={'POSITION':accessor(norm(old),3,bounds=True,target=34962),
 'NORMAL':accessor(narrow(old_acc(at['NORMAL'])[used]),3,'<i2',target=34962,mode=True) if compact else accessor(old_acc(at['NORMAL'])[used],3,target=34962),
 'TANGENT':accessor(narrow(old_acc(at['TANGENT'])[used]),4,'<i2',target=34962,mode=True) if compact else accessor(old_acc(at['TANGENT'])[used],4,target=34962),
 'TEXCOORD_0':accessor(np.rint(uv*65535),2,'<u2',target=34962,mode=True) if compact else accessor(uv,2,target=34962),
 'JOINTS_0':accessor(joints,4,dtype='u1',target=34962),
 'WEIGHTS_0':accessor(qw,4,'u1',target=34962,mode=True) if compact else accessor(weights,4,target=34962)}
 prims.append({'attributes':attrs,'indices':accessor(unique,1,'<u2',target=34963),'material':0,'mode':4})
 print('primitive',n,len(idx)//3,'triangles',len(used),'vertices')
out['meshes']=[{'name':'Restore50 Peregrine (original plumage)','primitives':prims}]
for x in out['materials']:
 for q in [x['emissiveTexture'],x['normalTexture'],x['pbrMetallicRoughness']['baseColorTexture'],x['pbrMetallicRoughness']['metallicRoughnessTexture']]:
  q.pop('texCoord',None)
for i,o in enumerate(doc['images']):
 v=doc['bufferViews'][o['bufferView']]; image=sourceBin[v['byteOffset']:v['byteOffset']+v['byteLength']];mime='image/png'
 if i in (0,1,3):
  source=Image.open(io.BytesIO(image)).convert('RGB'); buf=io.BytesIO();quality={0:93,1:94,3:95}[i]
  source.save(buf,'JPEG',quality=quality,subsampling=0,optimize=True)
  encoded=buf.getvalue()
  if len(encoded)<len(image):
   again=Image.open(io.BytesIO(encoded)); mse=np.mean((np.asarray(source,dtype=float)-np.asarray(again,dtype=float))**2)
   print('texture',i,'jpeg PSNR',round(10*math.log10(255**2/max(mse,1e-9)),2),len(image),'→',len(encoded))
   image=encoded;mime='image/jpeg'
 out['images'].append({'bufferView':align(image),'mimeType':mime})
def quat(axis,x):
 a=math.radians(x)*.5
 return [math.sin(a)*e for e in axis]+[math.cos(a)]
def qmul(a,b):
 x,y,z,w=a;u,v,t,r=b
 return [w*u+x*r+y*t-z*v,w*v-x*t+y*r+z*u,w*t+x*v-y*u+z*r,w*r-x*u-y*v-z*t]
def build(name,time,profile):
 record={'name':name,'samplers':[],'channels':[]}; ti=accessor(time,1,bounds=True)
 for joint in B:
  vals=[]
  for shoulder,elbow,wrist, sweep, body, tail in profile:
   if joint=='body':rotation=quat((1,0,0),body)
   elif joint=='Tail':rotation=quat((1,0,0),tail)
   else:
    p,d=joint.split('_');sign=-1 if d=='L' else 1
    roll={'Shoulder':shoulder,'Elbow':elbow,'Wrist':wrist}[p]*sign
    yaw={'Shoulder':sweep*.2,'Elbow':sweep*.6,'Wrist':sweep}[p]*sign
    rotation=qmul(quat((0,0,1),roll),quat((0,1,0),yaw))
   vals.append(rotation)
  index=len(record['samplers'])
  record['samplers'].append({'input':ti,'output':accessor(vals,4),'interpolation':'LINEAR'})
  record['channels'].append({'sampler':index,'target':{'node':B[joint]+1,'path':'rotation'}})
 out['animations'].append(record)
fly=[
 (.0, (1,-3,-13,3,1,-1)),
 (.08,(-22,-7,1,-5,-1,5)),
 (.17,(-31,-9,-4,-8,-2,5)),
 (.26,(-14,5,20,1,0,1)),
 (.35,(21,18,19,11,3,-4)),
 (.45,(35,12,7,10,4,-5)),
 (.52,(23,5,-14,4,2,-3)),
 (.58,(1,-3,-13,3,1,-1)),
]
glide=[(0,(0,0,0,0,0,0)),(.8,(1,-2,2,1,-.8,.7)),(1.6,(-1,1,-2,-1,.8,-.7)),(2.4,(0,0,0,0,0,0))]
land=[(0,(0,0,0,0,0,0)),(.12,(18,10,6,4,-6,9)),(.27,(25,9,-10,-4,-9,14)),(.43,(-15,-7,4,-6,-5,10)),(.59,(11,5,-3,5,-2,4)),(.72,(2,2,-1,0,0,0))]
for name,clip in [('Fly',fly),('Glide',glide),('Land',land)]:
 build(name,[t for t,_ in clip],[p for _,p in clip])
while len(bin)%4:bin.append(0)
out['buffers'][0]['byteLength']=len(bin)
header=json.dumps(out,separators=(',',':'),ensure_ascii=False).encode()
header+=b' '*((-len(header))%4)
target=Path(sys.argv[2] if len(sys.argv)>2 else 'restore50-peregrine-rig.glb')
target.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(header)+len(bin),len(header),0x4E4F534A)+header+struct.pack('<II',len(bin),0x004E4942)+bin)
print(target,len(target.read_bytes()),normalize)
