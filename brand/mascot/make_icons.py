from PIL import Image, ImageDraw, ImageFilter
import os
os.makedirs('out',exist_ok=True)
cut=Image.open('robom-runner-cutout.png')
CREAM=(254,244,232,255)
def bgsq(n):
    im=Image.new('RGBA',(n,n),CREAM)
    # soft centre glow like the original tile
    g=Image.new('L',(n,n),0); ImageDraw.Draw(g).ellipse((n*0.1,n*0.05,n*0.9,n*0.85),fill=90)
    g=g.filter(ImageFilter.GaussianBlur(n*0.12))
    im.paste(Image.new('RGBA',(n,n),(255,250,243,255)),(0,0),g)
    return im
def icon(n, frac, dy=0.0, shadow=True):
    im=bgsq(n)
    w=int(n*frac); h=int(cut.size[1]*w/cut.size[0])
    c=cut.resize((w,h),Image.LANCZOS)
    x=(n-w)//2; y=int((n-h)/2 - n*0.03 + n*dy)
    if shadow:
        sh=Image.new('RGBA',(n,n),(0,0,0,0)); d=ImageDraw.Draw(sh)
        cx=x+w*0.52; cy=y+h+n*0.035
        d.ellipse((cx-w*0.30,cy-n*0.025,cx+w*0.30,cy+n*0.025),fill=(214,160,120,150))
        sh=sh.filter(ImageFilter.GaussianBlur(n*0.012))
        im.alpha_composite(sh)
    im.alpha_composite(c,(x,y))
    return im
master=icon(1024,0.84)
master.convert('RGB').save('out/robom-icon-1024.png')
for n in (512,192,180,152,120,96):
    master.resize((n,n),Image.LANCZOS).convert('RGB').save(f'out/robom-icon-{n}.png')
icon(512,0.64).convert('RGB').save('out/robom-icon-maskable-512.png')
icon(192,0.64).convert('RGB').save('out/robom-icon-maskable-192.png')
# tiny sizes: always the WHOLE character group (never a face crop)
def fav(n):
    big=1024
    im=icon(big,0.94,dy=0.02,shadow=False)
    msk=Image.new('L',(big,big),0); ImageDraw.Draw(msk).rounded_rectangle((0,0,big-1,big-1),radius=int(big*0.22),fill=255)
    im.putalpha(msk)
    return im.resize((n,n),Image.LANCZOS)
fbig=fav(512); fbig.save('out/robom-favicon-512.png')
for n in (96,48,32,16): fav(n).save(f'out/favicon-{n}.png')
fav(48).save('out/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
# v2 틀 1차(12/11): 윗줄 로고 다시 자르기 — 예전 robom-logo-96/192 는 왼쪽(노란 잔상·속도선)이 잘려 있었다.
# 러너 + 잔상 + 속도선 + 반짝 줄 "통째로"(memory: 어디서든 통째로), 투명 바탕, 둘레 3% 여백. 높이 기준(96·192 = 화면 48·96 의 1x/2x).
bbox=cut.getchannel('A').point(lambda a: 255 if a>24 else 0).getbbox()
whole=cut.crop(bbox)
def logo(h):
    pad=int(round(h*0.03)); inner=h-2*pad
    w=int(round(whole.size[0]*inner/whole.size[1]))
    im=Image.new('RGBA',(w+2*pad,h),(0,0,0,0))
    im.alpha_composite(whole.resize((w,inner),Image.LANCZOS),(pad,pad))
    return im
for h in (96,192):
    lg=logo(h); lg.save(f'out/robom-logo-{h}.png'); lg.save(f'out/robom-logo-{h}.webp',quality=90,method=6)
# 작은 탭 아이콘(16·32·48): 바탕 타일 없이 투명, 통째로를 칸에 꽉 차게(가로가 길어 가운데 정렬) + 아주 약한 선명하게.
def tab(n):
    big=512; w=big; h=int(round(whole.size[1]*big/whole.size[0]))
    im=Image.new('RGBA',(big,big),(0,0,0,0))
    im.alpha_composite(whole.resize((w,h),Image.LANCZOS),(0,(big-h)//2))
    small=im.resize((n,n),Image.LANCZOS)
    return small.filter(ImageFilter.UnsharpMask(radius=0.6,percent=60,threshold=2)) if n<=32 else small
for n in (16,32,48,96): tab(n).save(f'out/tab-icon-{n}.png')
tab(48).save('out/tab-icon.ico',sizes=[(16,16),(32,32),(48,48)])
# hi-res mascot (transparent) for in-app use
cut.save('out/robom-mascot.png')
cut.resize((cut.size[0]*2,cut.size[1]*2),Image.LANCZOS).save('out/robom-mascot@2x.png')
cut.resize((cut.size[0]//2,cut.size[1]//2),Image.LANCZOS).save('out/robom-mascot-sm.png')
# preview sheet
sheet=Image.new('RGB',(1100,560),(42,58,77))
sheet.paste(master.resize((360,360),Image.LANCZOS).convert('RGB'),(30,30))
x=420
for n in (180,120,96,60):
    sheet.paste(master.resize((n,n),Image.LANCZOS).convert('RGB'),(x,30)); x+=n+24
x=420
for n in (96,48,32,16):
    f=fbig.resize((n,n),Image.LANCZOS); sheet.paste(f,(x,260),f); x+=n+30
sheet.paste(Image.open('out/robom-icon-maskable-512.png').resize((160,160)),(900,330))
sheet.save('out/icon-sheet.png')
