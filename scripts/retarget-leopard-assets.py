from pathlib import Path
import json,struct,math,numpy as np
from scipy.spatial.transform import Rotation as R,Slerp
from scipy.interpolate import interp1d
from scipy.optimize import least_squares
import sys
P=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path.cwd()
# Run with an input directory containing official leopard-official.glb and snow-leopard-rigged.glb.
# Raw licensed files are not fetched or bundled by this script; outputs are derived locally.
def load(path):
 b=path.read_bytes();l=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+l]),bytearray(b[28+l:])
def ac(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1',5120:'i1'}[a['componentType']]
 count={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
 shape=(a['count'],count);stride=v.get('byteStride',np.dtype(dt).itemsize*count)
 return np.ndarray(shape,dt,b,v.get('byteOffset',0)+a.get('byteOffset',0),strides=(stride,np.dtype(dt).itemsize)).copy()
def parents(j):
 par=[-1]*len(j['nodes'])
 for i,n in enumerate(j['nodes']):
  for x in n.get('children',[]): par[x]=i
 return par
def base(j):
 out=[]
 for n in j['nodes']:
  if 'matrix' in n:
   m=np.array(n['matrix']).reshape(4,4).T;s=np.linalg.norm(m[:3,:3],axis=0);out.append([m[:3,3].copy(),R.from_matrix(m[:3,:3]/s).as_quat(),s])
  else:out.append([np.array(n.get('translation',[0,0,0]),float),np.array(n.get('rotation',[0,0,0,1]),float),np.array(n.get('scale',[1,1,1]),float)])
 return out
def world(j,x):
 p=parents(j);m=[None]*len(x)
 def build(i):
  if m[i] is not None:return m[i]
  t,q,s=x[i];z=np.eye(4);z[:3,:3]=R.from_quat(q).as_matrix()*s;z[:3,3]=t
  m[i]=z if p[i]<0 else build(p[i])@z
  return m[i]
 for i in range(len(x)):build(i)
 return np.array(m)
def read_anim(j,b,a):
 out={}
 for c in a['channels']:
  s=a['samplers'][c['sampler']];ts=ac(j,b,s['input']).flatten();vs=ac(j,b,s['output'])
  prop=c['target']['path'];i=c['target']['node'];out[(i,prop)]=(ts,vs)
 return out
def sample(j,k,t):
 x=base(j)
 for (i,p),(ts,vs) in k.items():
  if p not in ['translation','rotation','scale']:continue
  t1=np.clip(t,ts[0],ts[-1]);idx={'translation':0,'rotation':1,'scale':2}[p]
  if len(ts)==1:x[i][idx]=vs[0]
  elif p=='rotation':x[i][idx]=Slerp(ts,R.from_quat(vs))([t1]).as_quat()[0]
  else:x[i][idx]=np.array([np.interp(t1,ts,vs[:,c]) for c in range(vs.shape[1])])
 return x
def rot(m):
 x=m[:3,:3];return R.from_matrix(x/np.linalg.norm(x,axis=0))
def norm(x):return x/max(1e-8,np.linalg.norm(x))
def align(v,w):
 v=norm(v);w=norm(w);c=np.clip(v@w,-1,1);a=np.cross(v,w)
 if np.linalg.norm(a)<1e-6:
  if c>0:return R.identity()
  a=np.cross(v,[0,0,1] if abs(v[2])<.8 else [0,1,0])
 return R.from_rotvec(norm(a)*np.arccos(c))
def duration(a,k):return max(ts[-1] for ts,v in k.values())
def newaccess(j,b,v,kind):
 v=np.array(v,dtype='<f4'); b.extend(b'\x00'*(-len(b)%4)); off=len(b); b.extend(v.tobytes());idx=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':v.nbytes});a={'bufferView':idx,'componentType':5126,'count':len(v),'type':kind}
 if kind=='SCALAR':a.update(min=[float(v.min())],max=[float(v.max())])
 j['accessors'].append(a);return len(j['accessors'])-1
def save(j,b,path):
 b.extend(b'\x00'*(-len(b)%4));j['buffers'][0]['byteLength']=len(b);d=json.dumps(j,separators=(',',':')).encode();d+=b' '*(-len(d)%4);path.write_bytes(struct.pack('<III',0x46546c67,2,28+len(d)+len(b))+struct.pack('<II',len(d),0x4e4f534a)+d+struct.pack('<II',len(b),0x004e4942)+b)
T,tb=load(P/'leopard-official.glb');S,sb=load(P/'snow-leopard-rigged.glb')
tp=parents(T);t0=base(T);s0=base(S);tm=world(T,t0);sm0=world(S,s0);st=read_anim(T,tb,T['animations'][0])
# Rotating +Z to +X also puts donor left on same side (-Z).
basis=R.from_euler('y',90,degrees=True)
# Target bone and its child -> source bone and its child (actual authored segment directions).
segments={
  12:(13,38,40),13:(14,38,21),14:(15,21,20),15:(16,20,19),16:(17,19,18),17:(18,18,17),
  27:(28,19,4),28:(29,4,3),29:(30,3,1),30:(31,1,0),
  32:(33,19,9),33:(34,9,8),34:(35,8,6),35:(36,6,5),
  41:(42,26,25),42:(43,25,24),43:(44,24,23),
  45:(46,31,30),46:(47,30,29),47:(48,29,28),
  50:(51,37,36),51:(52,36,35),52:(53,35,34)
}
# The source pelvis->trunk vector points forward, not from its spoke joint 40 to rear.
# 38 hips to 40 root spine is authentic forward direction.
# Preserve actual bind/rest local proportions; use world-vector targeting bone by bone.
def rotation_to_dir(x,i,ch,want):
 M=world(T,x);old=tm[ch,:3,3]-tm[i,:3,3];delta=align(old,want)
 target=delta*rot(tm[i]);p=tp[i];x[i][1]=(rot(M[p]).inv()*target).as_quat() if p>=0 else target.as_quat()
def orient_axis(x,i,vec,want):
 M=world(T,x);old=rot(tm[i]).apply(vec);target=align(old,want)*rot(tm[i]);x[i][1]=(rot(M[tp[i]]).inv()*target).as_quat()
def delta_world(x,i,si,sm,base_world=tm):
 M=world(T,x);delta=basis*(rot(sm[si])*rot(sm0[si]).inv())*basis.inv();target=delta*rot(base_world[i]);x[i][1]=(rot(M[tp[i]]).inv()*target).as_quat()
# exact skinned mesh ground and bones
skin=T['skins'][0];joints=skin['joints'];inv=ac(T,tb,skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);p=T['meshes'][0]['primitives'][0]
verts=ac(T,tb,p['attributes']['POSITION']);v4=np.concatenate([verts,np.ones((len(verts),1))],axis=1);ji=ac(T,tb,p['attributes']['JOINTS_0']).astype(int);ww=ac(T,tb,p['attributes']['WEIGHTS_0']);ww/=ww.sum(axis=1,keepdims=True)
def skinverts(M):
 # target native glTF mesh world is identity. Skin world = joint world * inverse bind.
 mats=M[joints]@inv
 return np.einsum('vi,vij,vj->v',ww,mats[ji][:,:,1,:],v4)
def floor(x,dy):
 M=world(T,x);parent=M[tp[11],:3,:3];x[11][0]=x[11][0]+np.linalg.solve(parent,[0,dy,0])
# Native first key has crouched run, but target default pelvis position is previous bind.
# Source pounce root rise has native body timing; remove forward root translation (game controller owns travel).
def derive(name):
 a=next(a for a in S['animations'] if a['name']==name)
 k=read_anim(S,sb,a);D=duration(a,k);ts=np.linspace(0,D,math.ceil(D*30)+1)
 allx=[];floors=[];height=[]
 # get source ground-relative clearance from all four paws; use donor bone proxy only 
 for t in ts:
  sm=world(S,sample(S,k,t));x=base(T)
  # Align trunk along hips→chest, retaining the native vertebral curve instead of reproducing the donor's incompatible intermediate pivots.
  spinevec=norm(basis.apply(sm[19,:3,3]-sm[38,:3,3]));spinevec[1]*=.85
  pelvisY=20.8 if name in ('idle','walk') else (13.8 if name=='sit' else 16.9+3.6*math.sin(math.pi*t/D))
  # native pelvis can rise or fall, using root only and retaining the actual bone lengths
  floor(x,pelvisY-world(T,x)[12,1,3])
  for i,ch in [(12,13),(13,14),(14,15),(15,16)]:
   ref=norm(tm[ch,:3,3]-tm[i,:3,3])
   w=norm(spinevec+np.array([0,ref[1]*.36,ref[2]*.30]))
   rotation_to_dir(x,i,ch,w)
  # Neck should extend forward and slightly up, not reproduce the donor's very different rig neck vertical.
  for i,ch,si,sj in [(16,17,18,17),(17,18,17,16)]:
   ref=norm(tm[ch,:3,3]-tm[i,:3,3]);w=norm(.72*ref+.28*norm(basis.apply(sm[sj,:3,3]-sm[si,:3,3])))
   rotation_to_dir(x,i,ch,w)
  orient_axis(x,18,[1,0,0],norm(.50*np.array([1,0,0])+.50*basis.apply(rot(sm[16]).apply([0,0,1]))))
  # Solve each native 3-link limb with the source's authored paw trajectories and joint angular preferences.
  # Use the target rig's lengths to remove donor proportions and avoid pinched/floating back legs.
  paws=[0,5,22,27];hmin=min(sm[paws,1,3]);scaleleg=19.7
  def solveleg(chain,sjoints,terminal,st,stoe,terminalaxis):
   M=world(T,x);anchor=M[chain[0],:3,3]
   refs=[];lengths=[]
   for i,c,si,sj in zip(chain[:-1],chain[1:],sjoints[:-1],sjoints[1:]):
    lengths.append(np.linalg.norm(M[c,:3,3]-M[i,:3,3]))
    vec=norm(basis.apply(sm[sj,:3,3]-sm[si,:3,3]))
    refs.append(vec)
   refs=np.array(refs);L=np.array(lengths)
   if terminal in (31,36) and name in ('idle','walk','sit'):
    refs[-1]=norm(np.array([max(.3,refs[-1][0]),min(-.15,refs[-1][1]),refs[-1][2]]))
   # Foot joint target relative to its native shoulder, paw height agrees with donor relative clearance.
   sbase=sm[sjoints[0],:3,3];send=sm[st,:3,3];r=basis.apply(send-sbase)
   dx=np.clip(r[0]*scaleleg,-L.sum()*.80,L.sum()*.8)
   dz=np.clip(r[2]*scaleleg,-2.4,2.4)
   y=2.1+max(0,sm[stoe,1,3]-hmin)*scaleleg
   if name=='sit': y=2.5+max(0,sm[stoe,1,3]-hmin)*8.5
   if name=='pounce':y=2.1+max(0,sm[stoe,1,3]-hmin)*scaleleg
   goal=np.array([dx,y-anchor[1],dz])
   gnorm=np.linalg.norm(goal)
   if gnorm>L.sum()*.97:goal*=L.sum()*.97/gnorm
   # Preserve donor lateral alignment, sagittal bend and solve the exact ground-reaching end position.
   z=refs[:,2].copy();z*=.45
   z+= (goal[2]-np.sum(z*L))/L.sum();z=np.clip(z,-.20,.20)
   effective=L*np.sqrt(1-z*z)
   a0=np.arctan2(refs[:,1],refs[:,0])
   # Solve endpoint first while regularizing toward the actual donor articulation.
   def err(a):return np.r_[((np.sum(effective*np.cos(a))-goal[0]),(np.sum(effective*np.sin(a))-goal[1]))*np.array([1.8,1.8]),(a-a0)*.60]
   sol=least_squares(err,a0,max_nfev=40).x
   for n,(i,c) in enumerate(zip(chain[:-1],chain[1:])):
    v=np.array([np.sqrt(1-z[n]*z[n])*np.cos(sol[n]),np.sqrt(1-z[n]*z[n])*np.sin(sol[n]),z[n]])
    rotation_to_dir(x,i,c,v)
   toe=basis.apply(sm[stoe,:3,3]-sm[st,:3,3])
   toe=np.array([toe[0],toe[1]*.25,toe[2]])
   orient_axis(x,terminal,terminalaxis,toe)
  # native shoulder links preserved; native front pastern/finger is one link shorter than the donor.
  # target hand angle and toes follow the final donor foot segment.
  for chain,sj,term,st,stoe,axis in [
    ([28,29,30,31],[4,3,1,0],31,1,0,[1,0,0]),
    ([33,34,35,36],[9,8,6,5],36,6,5,[1,0,0]),
    ([41,42,43,44],[26,25,24,23],44,23,22,[1.36,3.61,0]),
    ([45,46,47,48],[31,30,29,28],48,28,27,[1.36,3.61,0]),
   ]:solveleg(chain,sj,term,st,stoe,axis)
  # Animate facial parts from the source jaw pivot, using its lateral axis.
  q=rot(sm[16]).inv()*rot(sm[15]);q0=rot(sm0[16]).inv()*rot(sm0[15]);aa=(q*q0.inv()).as_rotvec()
  if np.linalg.norm(aa)>1e-6:
   M=world(T,x);waxis=basis.apply(aa);r=R.from_rotvec(waxis)
   x[23][1]=(rot(M[tp[23]]).inv()*r*rot(M[23])).as_quat()
  for i,ch,si,sj in [(50,51,37,36),(51,52,36,35),(52,53,35,34)]:
   desired=norm(basis.apply(sm[sj,:3,3]-sm[si,:3,3]))
   rotation_to_dir(x,i,ch,desired)
  # source final tail bone arc delta
  delta_world(x,53,34,sm)
  # Source bone marker toe height; clip's actual airborne clearance positive, preventing an invented bounce.
  toes=sm[[0,5,22,27],1,3]
  height.append(float(min(toes)))
  allx.append(x)
 # compute ground baseline from source's lowest toe; clip-specific contact source min rather than global rest.
 baseh=min(height);H=np.array(height)-baseh
 # donor fit to target dog dimensions chest/pelvis ratio, target original unit conversion.
 scale=np.linalg.norm(tm[16,:3,3]-tm[12,:3,3])/np.linalg.norm(sm0[19,:3,3]-sm0[38,:3,3])
 # Preserve jump arc but constrain other clips to actual ground with no floor penetration.
 desired=np.maximum(0,H-0.035)*scale if name=='pounce' else np.zeros(len(H))
 for n,x in enumerate(allx):
  gy=float(skinverts(world(T,x)).min());floor(x, float(desired[n]-gy));floors.append(float(skinverts(world(T,x)).min()))
 # root X forward position preserved (game owns horizontal motion), only global Y adjusted
 # add all animated target joint rotations + root translation. static scale stays unchanged.
 tracknodes=[11]+list(segments)+[18,23,31,36,44,48,53]
 aout={'name':name,'channels':[],'samplers':[]}
 timei=newaccess(T,tb,ts,'SCALAR')
 def channel(i,p,v,kind):
  idx=newaccess(T,tb,v,kind);s=len(aout['samplers']);aout['samplers'].append({'input':timei,'output':idx,'interpolation':'LINEAR'});aout['channels'].append({'sampler':s,'target':{'node':i,'path':p}})
 for i in dict.fromkeys(tracknodes):
  vs=np.array([x[i][1] for x in allx])
  for n in range(1,len(vs)):
   if vs[n]@vs[n-1]<0:vs[n]*=-1
  channel(i,'rotation',vs,'VEC4')
 channel(11,'translation',[x[11][0] for x in allx],'VEC3')
 print(name,'secs',D,'source toes range',min(height),max(height),'target ground range',min(floors),max(floors),'ratio',scale)
 T['animations'].append(aout)
 return aout
T['animations'][0]['name']='run'
for name in ['idle','walk','pounce','sit']: derive(name)
T['asset']['copyright']='"Leopard Animation Run" by GremorySaiyan, CC BY 4.0 (https://sketchfab.com/3d-models/leopard-animation-run-5a36868106f843d4a24d87334f1550fe); model unchanged, adapted animation clips from Grab3D Snow Leopard (CC0).'
# The descending part of the same source pounce: no internal world lift while on the thrown object's ballistic arc.
src=next(a for a in T['animations'] if a['name']=='pounce'); k=read_anim(T,tb,src)
aft={'name':'airborne','channels':[],'samplers':[]};ts=np.linspace(0,.4,13);ti=newaccess(T,tb,ts,'SCALAR')
samples=[]
for t in ts:
 x=sample(T,k,.16+t*.72);floor(x,-float(skinverts(world(T,x)).min()));samples.append(x)
for (i,p),(t,v) in k.items():
 data=np.array([x[i][0 if p=='translation' else 1] for x in samples]);ch=len(aft['samplers']);aft['samplers'].append({'input':ti,'output':newaccess(T,tb,data,'VEC3' if p=='translation' else 'VEC4'),'interpolation':'LINEAR'});aft['channels'].append({'sampler':ch,'target':{'node':i,'path':p}})
T['animations'].append(aft)
# Uniform scale and rotation of the whole original scene, never the skin or geom. A native +X forward model becomes +Z forward, 2.0m including tail.
oldRoots=T['scenes'][T['scene']]['nodes']; T['scenes'][T['scene']]['nodes']=[len(T['nodes'])]
T['nodes'].append({'name':'Leopard A · meters, facing +Z','children':oldRoots,'rotation':R.from_euler('y',-90,degrees=True).as_quat().tolist(),'scale':[.0246]*3})
save(T,tb,P/'leopard-gremory-donor.glb')
