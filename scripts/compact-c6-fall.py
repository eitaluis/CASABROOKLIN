"""Build animation-only C6 from the authorized KinemIQ GLB (no mesh/textures)."""
import base64
import json
import struct
import sys

src=open(sys.argv[1],'rb').read()
magic,version,_,size,_=struct.unpack_from('<5I',src)
assert magic==0x46546c67 and version==2
g=json.loads(src[20:20+size])
binary=src[28+size:]
def vals(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]
    assert a['componentType']==5126 and not v.get('byteStride')
    n={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; off=v.get('byteOffset',0)+a.get('byteOffset',0)
    return [struct.unpack_from('<'+'f'*n,binary,off+n*4*j) for j in range(a['count'])]
nodes=g['nodes']; names=[n.get('name','') for n in nodes]
m={'pelvis':'Hips','spine_01':'Spine','spine_02':'Spine1','spine_03':'Spine2','neck_01':'Neck','Head':'Head'}
for suff,side in [('l','Left'),('r','Right')]:
    for srcnm,to in [('clavicle','Shoulder'),('upperarm','Arm'),('lowerarm','ForeArm'),('hand','Hand'),('thigh','UpLeg'),('calf','Leg'),('foot','Foot'),('ball','ToeBase')]:
        m[srcnm+'_'+suff]=side+to
    for finger in ['index','middle','ring','pinky','thumb']:
        for i in range(1,4):m[f'{finger}_{i:02}_{suff}']=side+'Hand'+finger.title()+str(i)
skin=g['skins'][0]; bind=dict(zip(skin['joints'],vals(skin['inverseBindMatrices'])))
parents={child:i for i,node in enumerate(nodes) for child in node.get('children',[])}
anim=g['animations'][0]; out=[]
for ch in anim['channels']:
    j=ch['target']['node']; path=ch['target']['path']; n=names[j]
    if path=='translation' and n!='pelvis' or path=='rotation' and n not in m or path not in ['translation','rotation']: continue
    samp=anim['samplers'][ch['sampler']]; times=vals(samp['input']); samples=vals(samp['output'])
    assert times[0][0]==0 and abs(times[-1][0]-2.7)<1e-5 and samp.get('interpolation','LINEAR')=='LINEAR'
    if path=='translation':
        # Root's -90° X maps donor pelvis local Z to world height.
        h={'times':[round(t[0],6) for t in times],'worldY':[round(a[2],6) for a in samples]}
    else:
        raw=b''.join(struct.pack('<4h',*[round(x*32767) for x in a]) for a in samples)
        out.append(dict(id=m[n],inv=[round(x,7) for x in bind[j]],parent=[round(x,7) for x in bind[parents[j]]],times=[round(t[0],6) for t in times],quat=base64.b64encode(raw).decode()))
print(len(out),len(h['times']),file=sys.stderr)
json.dump({'id':'hadi-knockdown-c6','duration':2.7,'source':'KinemIQ C6 / Felipe Gabriel / Open Motion Project (ACCAD, The Ohio State University)','license':'CC BY 4.0','hips':h,'bones':out},open(sys.argv[2],'w'),separators=(',',':'))
