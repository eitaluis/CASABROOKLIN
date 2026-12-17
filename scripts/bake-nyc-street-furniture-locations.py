"""Project clipped official hydrant and WalkNYC exports into pilot coordinates."""
import json,math,sys
from pathlib import Path
from hashlib import sha256
h,s,out=map(Path,sys.argv[1:])
def features(p):
 return json.loads(p.read_text())['features']
def coord(f):
 lon,lat=f['geometry']['coordinates']
 return [round(590+(-73.9761-lon)*50610,2),round(140+(lat-40.7147)*66660,2)]
def valid(x,z):
 return (x>=650 and x<=1087 and -85<=z<=287) or (x>=-81 and x<=228 and -45<=z<=138)
hyd=sorted([pt for f in features(h) if valid(*(pt:=coord(f)))])
sign=sorted([[*pt,round(math.radians(float(f['properties'].get('angle') or 0)),3)] for f in features(s) if valid(*(pt:=coord(f)))])
assert hyd and sign,(len(hyd),len(sign))
fmt=lambda v:json.dumps(v,separators=(',',':'))
out.write_text('// Official DEP hydrants 5bgh-vtsn and DOT WalkNYC ns8x-qshd; small playable subset.\n// Source subset SHA256 '+', '.join(sha256(f.read_bytes()).hexdigest() for f in (h,s))+'\nexport const NYC_HYDRANTS='+fmt(hyd)+';\nexport const NYC_WALK_SIGNS='+fmt(sign)+';\n')
print('Hydrants and WalkNYC signs',len(hyd),len(sign))
