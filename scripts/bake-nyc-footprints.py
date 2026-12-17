"""Reduce the public NYC OTI footprint download to a pinned Lower East Side tile.
Usage: python3 scripts/bake-nyc-footprints.py input.geojson output.mjs
No HTTP in the game. Coordinates and height datum are documented in the output.
"""
from pathlib import Path
import hashlib
import json
import sys

raw = Path(sys.argv[1]).read_bytes()
src = json.loads(raw)
# Local tangent scale, with two game-space anchors: east quay x=590 and
# Williamsburg bridge Manhattan approach z=140. Game bridge scale is authored.
def convert(point):
    lon, lat = point[:2]
    return [round(590 + (-73.9761-lon)*84350*.60, 1),
            round(140 + (lat-40.7147)*111100*.60, 1)]

items = []
for feature in src['features']:
    p = feature['properties']
    if p['FEAT_CODE'] not in (2100, 1004, 5110):
        continue
    geom = feature.get('geometry')
    if not geom:
        continue
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    height = float(p['HEIGHTROOF'])*.3048
    for polygon in polys:
        rings = []
        for ring in polygon:
            points = []
            for point in ring:
                q = convert(point)
                if not points or q != points[-1]:
                    points.append(q)
            if points and points[0] == points[-1]:
                points.pop()
            if len(points) >= 3:
                rings.append(points)
        if not rings or height < 3.4:
            continue
        ring = rings[0]
        a, b = [(min(q[i] for q in ring), max(q[i] for q in ring)) for i in range(2)]
        # Exclude buildings on water / across the authored texture crop.
        if a[0] < 591.2 or a[1] > 1090 or b[0] < -148 or b[1] > 267:
            continue
        # Build wall prisms from the existing land mesh. Roof elevation preserves
        # measured height plus the local ground datum, not a detailed terrain map.
        y = round(height + max(0, (float(p.get('GROUNDELEV') or 0)-7)*.3048), 1)
        items.append([str(p['BIN']), y, rings])
items.sort()
assert 100 <= len(items) <= 700, len(items)
out = "// Generated from NYC OTI GIS Building Footprints, not a joined survey model. Feet→meters.\n"
out += "// https://data.cityofnewyork.us/d/5zhs-2jue · related public map FeatureServer, retrieved 2026-12-17.\n"
out += "// Source request WGS84 envelope [-73.989,40.704,-73.971,40.721], tolerance .0000026°, 680 source features.\n"
out += f"// Source response SHA-256: {hashlib.sha256(raw).hexdigest()}\n"
out += "// Schema: [borough building ID, roof Y, [exterior ring, optional holes]].\n"
out += "export const NYC_BUILDINGS = " + json.dumps(items, ensure_ascii=False, separators=(",", ":")) + ";\n"
Path(sys.argv[2]).write_text(out)
print(len(items), len(out))
