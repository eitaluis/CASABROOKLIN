"""Three approved open data exports, no HTTP/runtime retrieval.
Pass the already clipped Manhattan/Brooklyn Roadbed GeoJSON and Building Footprint skyline GeoJSON."""
from hashlib import sha256
from pathlib import Path
from math import sqrt
import json,sys
mn,bk,sky=[Path(n) for n in sys.argv[1:4]]
def coords(p):
    lon,lat=p[:2]
    return [round(590+(-73.9761-lon)*50610,2), round(140+(lat-40.7147)*66660,2)]
def polys(shape):
    if shape.get('type') == 'Polygon': return [shape['coordinates']]
    if shape.get('type') == 'MultiPolygon': return shape['coordinates']
    return []
def rings(p):
    out=[]
    for raw in p:
        r=[]
        for x in raw:
            q=coords(x)
            if not r or q!=r[-1]: r.append(q)
        if len(r)>1 and r[-1]==r[0]: r.pop()
        if len(r)>=3:out.append(r)
    return out
def area(r):
    return .5*abs(sum(x*r[(i+1)%len(r)][1]-z*r[(i+1)%len(r)][0] for i,(x,z) in enumerate(r)))
def records(path):
    return json.loads(path.read_text())['features']
road=[]
for p in [mn,bk]:
    for f in records(p):
        typ=f['properties']['SUB_FEATURE_CODE']
        for poly in polys(f['geometry']):
            r=rings(poly)
            if r and area(r[0])>3:road.append([typ,r])
dest={}
for f in records(sky):
    prop=f['properties']; h=prop.get('HEIGHTROOF',0)*.3048
    for poly in polys(f['geometry']):
        if not (r:=rings(poly)):continue
        x,z=zip(*r[0]); x0,x1,z0,z1=min(x),max(x),min(z),max(z); a,b=(x0+x1)*.5,(z0+z1)*.5
        if a<1030 and -171<b<287 or a<690 or area(r[0])<40:continue
        if x1-x0>125 or z1-z0>140:continue
        sc=(int(a//42),int(b//42))
        rank=h+.12*sqrt(area(r[0]))
        entry=[round(a,1),round(b,1),round(x1-x0,1),round(z1-z0,1),round(h,1),prop['BIN']]
        if sc not in dest or rank>dest[sc][0]:dest[sc]=(rank,entry)
skyline=[v[1] for v in sorted(dest.values(),reverse=True)[:520]]
compact=lambda a:json.dumps(a,separators=(',',':'))
source="// NYC OTI Roadbed i36f-5ih7 + Building Footprints 5zhs-2jue. Dec 17, 2026. Locally projected/cropped.\n"
source+="// Staged input SHA-256: "+", ".join(sha256(p.read_bytes()).hexdigest() for p in [mn,bk,sky])+"\n"
Path(sys.argv[4]).write_text(source+"export const NYC_ROADBED="+compact(road)+";\nexport const NYC_DISTANT="+compact(skyline)+";\n")
print("Road polygons",len(road),"distant silhouette cells",len(skyline))
