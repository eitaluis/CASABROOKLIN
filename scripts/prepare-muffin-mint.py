"""Prepare only the user-approved original CC0 Mint Bengal asset; local file input.
Preserves all geometry, skins, native clip names and animation accessor bytes.
"""
import argparse,hashlib,io,json,struct
from pathlib import Path
from PIL import Image
import numpy as np
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);args=p.parse_args()
b=args.source.read_bytes();assert hashlib.sha256(b).hexdigest()=='d0b5fd2e15074954abf422a81478365e6cf213b148a41f2ef8d4bfb7ae7d4d17','unexpected original source SHA'
n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);src=b[20+n+8:];assert g['asset']['copyright']=='CC0 1.0';replace={}
for i,image in enumerate(g['images']):
 v=g['bufferViews'][image['bufferView']];offset=v.get('byteOffset',0);im=Image.open(io.BytesIO(src[offset:offset+v['byteLength']])).convert('RGB');
 if i==0:
  # Precisely isolate the two original iris UV islands by hue and atlas region.
  # Do not alter pupils, highlights, coat, lashes, nose or other markings.
  hsv=np.array(im.convert('HSV'));y,x=np.ogrid[:im.height,:im.width];
  mask=(((x-1110)**2/(53**2)+(y-388)**2/(54**2)<1)|((x-1871)**2/(51**2)+(y-208)**2/(51**2)<1))&(hsv[:,:,0]>48)&(hsv[:,:,0]<150)&(hsv[:,:,1]>52)
  hsv[:,:,0][mask]=35;hsv[:,:,1][mask]=np.minimum(hsv[:,:,1][mask],205);im=Image.fromarray(hsv,'HSV').convert('RGB');print('iris pixels',int(mask.sum()));im=im.resize((1024,1024),Image.Resampling.LANCZOS)
 else:im=im.resize((512,512),Image.Resampling.LANCZOS)
 out=io.BytesIO();im.save(out,'JPEG',quality=92 if i==0 else 85,subsampling=0 if i==0 else 2,optimize=True);replace[image['bufferView']]=out.getvalue();
new=bytearray()
for i,v in enumerate(g['bufferViews']):
 old=src[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];part=replace.get(i,old)
 while len(new)%4:new.append(0)
 v['byteOffset']=len(new);v['byteLength']=len(part);new+=part
while len(new)%4:new.append(0)
g['buffers'][0]['byteLength']=len(new);g['asset']['extras']={'source':'https://mint.gg/free-3d-models/bengal-cat','license':'CC0 1.0 Universal','sourceSHA256':hashlib.sha256(b).hexdigest(),'adaptation':'yellow iris/portable texture resolution; same rig geometry and all source clips'}
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
body=struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(new),0x004e4942)+new
args.output.write_bytes(struct.pack('<4sII',b'glTF',2,len(body)+12)+body)
print('output',len(body)+12,hashlib.sha256(args.output.read_bytes()).hexdigest())
