import json
from PIL import Image, ImageDraw
D='/Users/danielpaul/Desktop/hitisop/assets/cyberdemon/'
meta=json.load(open(D+'meta.json'));at=Image.open(D+'atlas.webp').convert('RGBA');fr=meta['frames']
Z=4
tiles=[]
for i in range(8):
    n='e_%d'%i;f=fr[n];im=at.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']))
    x0=int(f['w']*.5);y0=0;x1=f['w'];y1=int(f['h']*.5)
    c=im.crop((x0,y0,x1,y1)).resize(((x1-x0)*Z,(y1-y0)*Z),Image.LANCZOS)
    bg=Image.new('RGB',c.size,(30,36,56));bg.paste(c,(0,0),c);d=ImageDraw.Draw(bg)
    for gx in range((x0//10+1)*10,x1,10):
        X=(gx-x0)*Z;d.line([(X,0),(X,bg.height)],fill=(200,200,70) if gx%50==0 else (70,70,100),width=1)
        if gx%50==0:d.text((X+2,2),str(gx),fill=(255,255,120))
    for gy in range(0,y1,10):
        Y=gy*Z;d.line([(0,Y),(bg.width,Y)],fill=(200,200,70) if gy%50==0 else (70,70,100),width=1)
        if gy%50==0:d.text((2,Y+2),str(gy),fill=(255,255,120))
    d.text((bg.width-40,bg.height-14),n,fill=(255,255,255))
    tiles.append(bg)
for part,(a,b) in enumerate(((0,4),(4,8))):
    ts=tiles[a:b];W=sum(t.width for t in ts);H=max(t.height for t in ts)
    s=Image.new('RGB',(W,H));x=0
    for t in ts:s.paste(t,(x,0));x+=t.width
    s.thumbnail((1700,900));s.save('/Users/danielpaul/Desktop/hitisop/.shots/e_head_%d.jpg'%part,quality=82);print(s.size)
