import numpy as np
from PIL import Image, ImageFilter
from collections import deque
im=Image.open('robom-runner-original.webp').convert('RGB')
A=np.asarray(im).astype(np.int16); H,W,_=A.shape
bg=np.array([254,244,232])
isbg=(np.abs(A-bg).max(-1)<26)|((A.min(-1)>236)&((A.max(-1)-A.min(-1))<20))
yy=np.arange(H)[:,None]
r,g,b=A[...,0],A[...,1],A[...,2]
isbg|=(yy>=968)&(r>195)&(g>140)&(b>95)&((r-g)<70)
X0,Y0,X1,Y1=135,150,1120,1110
# background = bg-like pixels connected to the tile-interior frame
out=np.zeros((H,W),bool); q=deque()
for x in range(X0,X1):
    for y in (Y0,Y1-1):
        if isbg[y,x]: out[y,x]=True; q.append((x,y))
for y in range(Y0,Y1):
    for x in (X0,X1-1):
        if isbg[y,x] and not out[y,x]: out[y,x]=True; q.append((x,y))
while q:
    x,y=q.popleft()
    for nx,ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
        if X0<=nx<X1 and Y0<=ny<Y1 and not out[ny,nx] and isbg[ny,nx]:
            out[ny,nx]=True; q.append((nx,ny))
# enclosed gaps of plain tile colour (e.g. between fist and chin) are background too
dist=np.abs(A-bg).max(-1)
hole=isbg&~out; hole[:Y0]=False; hole[Y1:]=False; hole[:,:X0]=False; hole[:,X1:]=False
seen=np.zeros((H,W),bool)
for y0,x0 in zip(*np.nonzero(hole)):
    if seen[y0,x0]: continue
    comp=[(y0,x0)]; seen[y0,x0]=True; qq=deque([(y0,x0)])
    while qq:
        y,x=qq.popleft()
        for ny,nx in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
            if hole[ny,nx] and not seen[ny,nx]:
                seen[ny,nx]=True; qq.append((ny,nx)); comp.append((ny,nx))
    ys=np.array([p[0] for p in comp]); xs=np.array([p[1] for p in comp])
    if len(comp)>300 and A[ys,xs].min(-1).mean()>232 and ys.mean()>450:
        out[ys,xs]=True; print('gap',len(comp),round(float(dist[ys,xs].mean()),1))
fg=np.zeros((H,W),bool); fg[Y0:Y1,X0:X1]=~out[Y0:Y1,X0:X1]
# drop tiny specks and the cut sparkle touching the right/top frame
from collections import deque as D
lab=np.zeros((H,W),np.int32); keep=np.zeros((H,W),bool); cur=0
for sy in range(Y0,Y1):
    for sx in range(X0,X1):
        if fg[sy,sx] and not lab[sy,sx]:
            cur+=1; comp=[(sx,sy)]; lab[sy,sx]=cur; qq=D([(sx,sy)])
            while qq:
                x,y=qq.popleft()
                for nx,ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if X0<=nx<X1 and Y0<=ny<Y1 and fg[ny,nx] and not lab[ny,nx]:
                        lab[ny,nx]=cur; qq.append((nx,ny)); comp.append((nx,ny))
            xs=[p[0] for p in comp]; ys=[p[1] for p in comp]
            if len(comp)>400 and max(xs)<X1-2 and min(ys)>Y0+1:
                for x,y in comp: keep[y,x]=True
alpha=Image.fromarray((keep*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.0))
cut=im.convert('RGBA'); cut.putalpha(alpha)
bbox=alpha.point(lambda v:255 if v>30 else 0).getbbox(); print('bbox',bbox)
pad=12
cut.crop((bbox[0]-pad,bbox[1]-pad,bbox[2]+pad,bbox[3]+pad)).save('robom-runner-cutout.png')
