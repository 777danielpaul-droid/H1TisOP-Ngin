import os, sys, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT='/Users/danielpaul/Desktop/hitisop'
SRC=os.path.join(ROOT,'assets','tiger','new sheets')
print('Atlas mtime', os.path.getmtime(os.path.join(ROOT,'assets','tiger','atlas.webp')), 'meta.json', os.path.getmtime(os.path.join(ROOT,'assets','tiger','meta.json')), 'siegespose', os.path.getmtime(os.path.join(SRC,'siegespose.jpg')))
meta=json.load(open(os.path.join(ROOT,'assets','tiger','meta.json')))
print('anims:',{k:(len(v['frames']),v['frames'][:3]) for k,v in meta['anims'].items() if k in('win','special','hyper','airhit','hit','kd')})
GRID={'energie-special.png':(4,2),'hyper-special.png':(4,2),'knockdown.png':(3,2),'treffer.png':(3,2),'siegespose.jpg':(3,2)}
for fn,(cols,rows) in GRID.items():
    im=np.array(Image.open(os.path.join(SRC,fn)).convert('RGB')).astype(int)
    H,W,_=im.shape
    R,G,B=im[...,0],im[...,1],im[...,2]
    bg=(G>R+45)&(G>B+45)&(G>120)
    fg=~bg
    # dünne schwarze Rasterlinien raus: sehr dunkle Pixel in Linien ignorieren (Spalten/Zeilen mit fast nur dunklen Pixeln)
    dark=(R<40)&(G<40)&(B<40)
    colsdark=np.where(dark.mean(axis=0)>.6)[0]; rowsdark=np.where(dark.mean(axis=1)>.6)[0]
    fg2=fg.copy(); fg2[:,colsdark]=False; fg2[rowsdark,:]=False
    lab,n=ndi.label(ndi.binary_dilation(fg2,iterations=6))
    objs=ndi.find_objects(lab)
    boxes=[]
    for i,sl in enumerate(objs):
        m=(lab[sl]==i+1)&fg2[sl]
        a=m.sum()
        if a<4000: continue
        y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
        boxes.append((y0,x0,y1,x1,int(a)))
    boxes.sort(key=lambda b:(round(b[0]/ (H/rows/1.5)),b[1]))
    print('\n==',fn,'%dx%d'%(W,H),'angenommen',cols,'x',rows,'| dunkle Rasterlinien x=',list(colsdark)[:6],'y=',list(rowsdark)[:6])
    print('  Zellbreite %.1f Zellhöhe %.1f'%(W/cols,H/rows))
    for k,(y0,x0,y1,x1,a) in enumerate(boxes):
        print('  Blob %2d: x %4d-%4d (w %3d)  y %4d-%4d (h %3d)  Fläche %6d  Mitte x=%.0f -> Spalte %.2f, Zeile %.2f'%(k,x0,x1,x1-x0,y0,y1,y1-y0,a,(x0+x1)/2,(x0+x1)/2/(W/cols),(y0+y1)/2/(H/rows)))
