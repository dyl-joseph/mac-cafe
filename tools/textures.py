# The repository includes the original CC0 oak image. Run from the repository root.
from PIL import Image,ImageFilter
import numpy as np
np.random.seed(47)
def save(a,n,q=90):
 Image.fromarray(np.uint8(np.clip(a,0,255))).save('public/'+n+'.jpg',quality=q)
oak=np.array(Image.open('tools/assets/oak_veneer_01.jpg').rotate(90).convert('L'),float)
save(229+(oak-oak.mean())*1.3,'oak')
# Office carpet tiles, low-contrast narrow stripes and flecked yarn
a=np.zeros((2048,2048))
def noise(h,w,scale):
 return np.array(Image.fromarray(np.random.randn(h,w).astype('float32')).resize((256,256),3))*scale
for j in range(8):
 for i in range(8):
  s=np.mgrid[:256,:256][0]
  t=118+noise(256,256,21)+noise(120,70,9)+noise(52,3,4)+noise(48,1,4)+np.random.randn()*7+7*np.sin(s*3)
  t[0]-=14;t[:,0]-=17
  a[j*256:j*256+256,i*256:i*256+256]=t if (i+j)%2 else t.T
save(np.stack((a*.956,a*.976,a*1.0),2),'carpet',87)
save(142+np.random.randn(512,512)*19,'paint')
