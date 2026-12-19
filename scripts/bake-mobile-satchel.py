"""Bake lower-resolution copies of the approved CC0 Innerscene texture pixels only."""
import io
import json
from pathlib import Path
import struct
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'assets/models/carter'
src = root / 'innerscene-crossbody-bag.glb'
dst = root / 'innerscene-crossbody-bag-mobile.glb'
blob = src.read_bytes()
assert struct.unpack_from('<4sII', blob) == (b'glTF', 2, len(blob))
size, = struct.unpack_from('<I', blob, 12)
data = json.loads(blob[20:20+size])
raw = blob[28+size:]
assert len(data['buffers']) == 1 and blob[24+size:28+size] == b'BIN\0'
images = {entry['bufferView']: entry for entry in data['images']}
assert len(images) == 5
repacked = bytearray()
for index, view in enumerate(data['bufferViews']):
    assert view.get('buffer', 0) == 0
    off = view.get('byteOffset', 0)
    payload = raw[off:off+view['byteLength']]
    if index in images:
        source = Image.open(io.BytesIO(payload))
        assert source.size == (2048, 2048) and source.format in {'PNG', 'JPEG'}
        image = source.resize((1024, 1024), Image.Resampling.LANCZOS)
        stream = io.BytesIO()
        image.save(stream, source.format, **({'quality': 93, 'subsampling': 0} if source.format == 'JPEG' else {'optimize': True}))
        payload = stream.getvalue()
    view['byteOffset'] = len(repacked)
    view['byteLength'] = len(payload)
    repacked.extend(payload)
    repacked.extend(b'\0' * (-len(repacked) % 4))

data['buffers'][0]['byteLength'] = len(repacked)
doc = json.dumps(data, separators=(',', ':')).encode()
doc += b' ' * (-len(doc) % 4)
dst.write_bytes(struct.pack('<4sII', b'glTF', 2, 28+len(doc)+len(repacked))+
                struct.pack('<I4s', len(doc), b'JSON')+doc+
                struct.pack('<I4s', len(repacked), b'BIN\0')+repacked)
print(f'{src.stat().st_size:,} → {dst.stat().st_size:,} bytes; 5 textures 2048² → 1024², geometry streams unchanged.')
