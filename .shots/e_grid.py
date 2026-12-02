import json, sys
from PIL import Image, ImageDraw
D='/Users/danielpaul/Desktop/hitisop/assets/cyberdemon/'
meta=json.load(open(D+'meta.json'));at=Image.open(D+'atlas.webp').convert('RGBA')
fr=meta['frames']
print('standH',meta['standH'])
for n in ['i_0','s_0','a_3']+['e_%d'%i for i in range(8)]:
    f=fr[n];print(n,{k:f[k] for k in f if k in('x','y','w','h','ox','oy')})
names=['e_%d'%i for i in range(8)]
Z=2;pad=24
cells=[]
for n in names:
    f=fr[n];im=at.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']));cells.append((n,im))
W=max(im.width for n,im in cells)*Z+pad;H=max(im.height for n,im in cells)*Z+pad
sheet=Image.new('RGB',(W*4,H*2),(30,36,56));d=ImageDraw.Draw(sheet)
for i,(n,im) in enumerate(cells):
    cx,cy=(i%4)*W,(i//4)*H
    big=im.resize((im.width*Z,im.height*Z),Image.LANCZOS)
    sheet.paste(big,(cx+pad,cy+pad),big)
    for gx in range(0,im.width,20):
        d.line([(cx+pad+gx*Z,cy+pad),(cx+pad+gx*Z,cy+pad+im.height*Z)],fill=(90,90,120) if gx%100 else (180,180,60),width=1)
        if gx%100==0:d.text((cx+pad+gx*Z+2,cy+2),str(gx),fill=(255,255,120))
    for gy in range(0,im.height,20):
        d.line([(cx+pad,cy+pad+gy*Z),(cx+pad+im.width*Z,cy+pad+gy*Z)],fill=(90,90,120) if gy%100 else (180,180,60),width=1)
        if gy%100==0:d.text((cx+2,cy+pad+gy*Z+2),str(gy),fill=(255,255,120))
    d.text((cx+pad+4,cy+pad+4),n,fill=(255,255,255))
sheet.save('/Users/danielpaul/Desktop/hitisop/.shots/e_grid.png')
sheet.crop((0,0,W*4,H)).save('/Users/danielpaul/Desktop/hitisop/.shots/e_grid_top.jpg',quality=82)
sheet.crop((0,H,W*4,H*2)).save('/Users/danielpaul/Desktop/hitisop/.shots/e_grid_bot.jpg',quality=82)
print('sheet',sheet.size)
