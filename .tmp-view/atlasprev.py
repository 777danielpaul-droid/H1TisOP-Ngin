import json, io, base64, sys
from PIL import Image, ImageDraw
import numpy as np
T='/Users/danielpaul/Desktop/hitisop/assets/tiger/'
meta=json.load(open(T+'meta.json'));atlas=Image.open(T+'atlas.webp').convert('RGBA')
fr=meta['frames']
def comp(names,cell=150,sc=.42,ox0=75,oy0=128):
    W=cell*len(names);img=Image.new('L',(W,cell),255);d=ImageDraw.Draw(img)
    for i,n in enumerate(names):
        f=fr[n];crop=atlas.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']))
        a=np.array(crop)[...,3]>60
        m=Image.fromarray((~a*255).astype('uint8')).convert('L')
        m=m.resize((max(1,int(m.width*sc)),max(1,int(m.height*sc))),Image.LANCZOS)
        px=i*cell+ox0+int(f['ox']*sc);py=oy0+int(f['oy']*sc)
        img.paste(m.point(lambda v:0 if v<128 else 255),(px,py),Image.fromarray((np.array(m)<128).astype('uint8')*255))
        d.line([(i*cell,oy0),(i*cell+cell,oy0)],fill=128);d.line([(i*cell+ox0,oy0-6),(i*cell+ox0,oy0+6)],fill=128)
        d.line([(i*cell,0),(i*cell,cell)],fill=170)
        d.text((i*cell+3,2),n.replace('t_','').replace('special_','sp').replace('hyper_','hy').replace('win_pose_','win'),fill=0)
    return img
rows=[
 ['t_special_%02d'%i for i in range(1,7)],
 ['t_hyper_%02d'%i for i in range(1,8)],
 ['t_down_%02d'%i for i in range(1,6)],
 ['t_win_pose_%02d'%i for i in range(0,6)],
]
Wmax=150*7;out=Image.new('L',(Wmax,150*len(rows)),255)
for r,names in enumerate(rows): out.paste(comp(names),(0,150*r))
out=out.convert('1')
out.save('/tmp/atlas_prev.png',optimize=True)
b=open('/tmp/atlas_prev.png','rb').read();print(out.size,len(b),len(base64.b64encode(b)))
print(base64.b64encode(b).decode())
