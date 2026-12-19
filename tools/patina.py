"""Aperture transmission and spatially correlated wear fields. Rebuild with Python, Pillow and NumPy."""
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from pathlib import Path
root=Path('public')
r=np.random.default_rng(254)
# jacaranda crown projections on the plane x=-6.1; 24 x 4 meters
f=Image.new('L',(3072,512),255)
crown=Image.open(root/'outside/jacaranda.webp').getchannel('A')
for z,base,h,flip in [(-11,-4.8,8,1),(-3.3,-5.35,7.4,0),(5,-4.4,7.5,1),(13,-4.4,7.8,0)]:
 a=crown.resize((round(h*128*1.328),round(h*128)),3)
 if flip:a=a.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 f.paste(32,(int((z+12)*128-a.width/2),int((4-base-h)*128)),a)
# penumbra: 0.53 degree sun disk, ~7m throw
f=f.filter(ImageFilter.GaussianBlur(3.0))
f.save(root/'transmission.png')
def field(w,h,num=1024):
 return np.array(Image.fromarray(r.normal(size=(h,w)).astype('f')).resize((num,num),3))
def save(path,t,q=90):Image.fromarray(np.clip(t,0,255).astype('uint8')).save(root/path,quality=q)
# Printed vinyl wainscot. Fine woven look with occasional missing threads.
y,x=np.mgrid[:1024,:1024]
fleck=r.normal(size=(1024,1024))
warp=7*np.sin(x*1.57+field(64,8)*.35)+4*np.sin(y*2.1+.32*field(10,128))
save("weave.jpg",211+warp+fleck*7+field(275,5)*5+field(12,512)*4+field(34,22)*1.8)
# Four scales of fine plaster and crazing. The red channel controls dirt and
# the remaining channels are independent roughness / relief variation.
plaster=field(6,6)*4+field(50,50)*2+field(193,193)*3
paint=field(512,512)*12+fleck*8
traces=Image.new("L",(1024,1024),0)
d=ImageDraw.Draw(traces)
for i in range(95):
 x0,y0=r.uniform(0,1024,2)
 p=r.uniform(0,6.28)
 for k in range(r.integers(1,9)):
  dx,dy=np.array([np.cos(p),np.sin(p)])*r.uniform(1,4)+r.normal(size=2)*.52
  d.line((x0,y0,x0+dx,y0+dy),fill=int(r.uniform(15,96)))
  x0+=dx;y0+=dy;p+=r.normal()*.16
scuff=np.asarray(traces)
save("patina.jpg",np.stack([221+plaster+paint*.39-scuff,146+plaster*2+field(123,113)*8+paint*.89,135+paint+scuff],2),92)
# Polyurethane topcoat: heel arcs and shallow scratches in traffic zones.
scratch=Image.new('L',(2048,2048))
d=ImageDraw.Draw(scratch)
for i in range(3900):
 x0,y0=r.uniform(0,2048,2)
 p=r.uniform(0,6.28)
 ln=r.exponential(32)
 for j in range(r.integers(1,4)):
  off=r.uniform(0,9)
  d.line([x0,y0+off,x0+np.cos(p)*ln,y0+off+np.sin(p)*ln],fill=int(r.uniform(35,115)))
for i in range(100):
 cx,cy=r.uniform(0,2048,2)
 radius=r.uniform(100,760)
 k=r.uniform(0,360)
 for j in range(9):
  v=radius+r.uniform(-26,26)
  d.arc((cx-v,cy-v,cx+v,cy+v),k,k+r.uniform(1,16),fill=int(r.uniform(22,90)),width=r.integers(1,4))
s=np.array(scratch.filter(ImageFilter.GaussianBlur(.48)))
save('varnish.jpg',122+field(8,8,2048)*12+field(28,32,2048)*6+field(234,272,2048)*5+r.normal(size=(2048,2048))*4+s)
