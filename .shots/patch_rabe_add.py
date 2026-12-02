p='/Users/danielpaul/Desktop/hitisop/tools/add-rabe-sheets.py'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("dict(file='energie.png', pre='en', cols=3, rows=2, bg='chroma')]",
    "dict(file='energie.png', pre='en', cols=3, rows=2, bg='chroma'),\n       dict(file='7lufttreffer.png', pre='bl', cols=3, rows=2, bg='chroma'),   # bl_0-5 Luft-Treffer (Rückstoß): Stand, Kippen, Flug, Flug, Flug, liegend; bl_<i>a = an der Körpermitte verankert (Luft)\n       dict(file='7siegespose.png', pre='bv', cols=3, rows=2, bg='chroma')]   # bv_0-5 Siegespose: Stand, Pose, Doppel-Bizeps mit Schwingen, Faust hoch, Arme verschränkt, Schwingen weit offen")
rep("            frames[f\"{cfg['pre']}_{i}\"] = dict(img=img, ox=round((x0 - m['ax']) * sc), oy=round((y0 - m['foot']) * sc))\n",
    "            frames[f\"{cfg['pre']}_{i}\"] = dict(img=img, ox=round((x0 - m['ax']) * sc), oy=round((y0 - m['foot']) * sc))\n            frames[f\"{cfg['pre']}_{i}\"]['air'] = round((y0 - m['ay']) * sc) - T.AIR_CENTER   # y-Versatz für die Luft-Variante (Körpermitte statt Fußlinie)\n")
rep("keep[n] = dict(x=px, y=py, w=f['img'].width, h=f['img'].height, ox=f['ox'], oy=f['oy'])",
    "keep[n] = dict(x=px, y=py, w=f['img'].width, h=f['img'].height, ox=f['ox'], oy=f['oy'])\n        if n.startswith('bl_'): keep[n + 'a'] = dict(keep[n], oy=f['air'])   # Lufttreffer: gleiche Pixel, an der Körpermitte verankert")
open(p,'w',encoding='utf-8').write(s);print('ok')
