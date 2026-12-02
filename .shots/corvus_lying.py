import json
from PIL import Image
D='/Users/danielpaul/Desktop/hitisop/assets/rabe/'
meta=json.load(open(D+'meta.json'));at=Image.open(D+'atlas.webp').convert('RGBA');fr=meta['frames']
names=['bt_3','bu_0','bu_1','bu_2','bu_3','bu_4','bu_5','f_3','u_0']
ims=[];
for n in names:
    f=fr[n];im=at.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']))
    bg=Image.new('RGBA',(max(im.width,10),max(im.height,10)),(40,60,90,255));bg.alpha_composite(im);ims.append((n,bg.convert('RGB'),f))
    import numpy as np
    a=np.array(im)[:,:,3];print(n,im.size,'alpha<250 & >10 anteil %.2f'%(((a>10)&(a<250)).sum()/max(1,(a>10).sum())),'mean alpha(opaque px) %.0f'%a[a>10].mean())
H=max(i[1].height for i in ims)
W=sum(i[1].width for i in ims)+10*len(ims)
s=Image.new('RGB',(W,H),(20,20,30));x=0
from PIL import ImageDraw
d=ImageDraw.Draw(s)
for n,im,f in ims:
    s.paste(im,(x,0));d.text((x+4,4),n,fill=(255,255,0));x+=im.width+10
s.thumbnail((1700,500));s.save('/Users/danielpaul/Desktop/hitisop/.shots/corvus_lying.jpg',quality=85);print(s.size)
