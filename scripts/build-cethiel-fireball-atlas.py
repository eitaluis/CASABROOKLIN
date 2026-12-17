"""Build the A'MAX audition's 28-frame texture from the official CC0 ZIP."""
import sys, io
from zipfile import ZipFile
from pathlib import Path
from PIL import Image
WIDTH,HEIGHT,COLUMNS,ROWS=176,112,7,4
with ZipFile(sys.argv[1]) as z:
 files=sorted(n for n in z.namelist() if n.startswith('Effects_Fire_0_') and n.endswith('.png'))
 assert len(files)==28
 atlas=Image.new('RGBA',(WIDTH*COLUMNS,HEIGHT*ROWS))
 for k,path in enumerate(files):
  frame=Image.open(io.BytesIO(z.read(path))).convert('RGBA')
  assert frame.width in (187,188) and frame.height in (106,107,108)
  frame=frame.crop((21,0,193,108))
  alpha=frame.getchannel('A')
  for x in range(21):
   alpha.paste(alpha.crop((x,0,x+1,108)).point(lambda a:round(a*(x/21)**1.15)),(x,0))
  frame.putalpha(alpha)
  atlas.paste(frame,((k%COLUMNS)*WIDTH+2,(k//COLUMNS)*HEIGHT+2))
out=Path(sys.argv[2]);out.parent.mkdir(parents=True,exist_ok=True);atlas.save(out,lossless=True,method=6)
