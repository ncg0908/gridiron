import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
src,dst,prev=sys.argv[1:4]
im=np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H,W,_=im.shape
# background colour from the border strip
b=np.concatenate([im[:20].reshape(-1,3),im[-20:].reshape(-1,3),im[:,:20].reshape(-1,3),im[:,-20:].reshape(-1,3)])
bg=np.median(b,axis=0)
lum=im.mean(axis=2)
dist=np.abs(im-bg).max(axis=2)
# candidate background: close to bg colour; the white outline blocks the flood
cand=~(im.min(axis=2)>170)
lab,_=nd.label(cand)
edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
bgm=np.isin(lab,list(edge))
fg=~bgm
fl,n=nd.label(fg)
if n>1:
    sz=nd.sum(fg,fl,range(1,n+1));keep=[i+1 for i,v in enumerate(sz) if v>=0.02*sz.max()]
    fg=np.isin(fl,keep)
fg=nd.binary_fill_holes(fg)  # keep anything enclosed by the sticker
# soft edge: in a 2px band outside fg, alpha from brightness toward white
band=nd.binary_dilation(fg,iterations=2)&~fg
blum=bg.mean()
a=np.zeros((H,W),np.float32); a[fg]=1
a[band]=np.clip((lum[band]-blum)/(255-blum),0,1)
rgb=im.copy(); rgb[band]=255
out=np.dstack([rgb,a*255]).clip(0,255).astype(np.uint8)
img=Image.fromarray(out,'RGBA')
bb=img.getchannel('A').point(lambda v:255 if v>128 else 0).getbbox()
img=img.crop(bb)
w,h=img.size;s=max(w,h);pad=int(s*0.01);S=s+2*pad
sq=Image.new('RGBA',(S,S),(0,0,0,0));sq.paste(img,((S-w)//2,(S-h)//2))
sq=sq.resize((512,512),Image.LANCZOS)
sq.save(dst,'WEBP',quality=88,method=6)
