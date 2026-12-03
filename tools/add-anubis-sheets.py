#!/usr/bin/env python3
# Ergänzt ANUBIS (assets/anubis) um neue Posen-Bögen, OHNE den bestehenden Atlas neu zu bauen (analog tools/add-rabe-sheets.py).
# Alle vorhandenen Frames bleiben an ihrer Stelle, die neuen werden unten an den Atlas angehängt und in meta.json / meta.js eingetragen.
# Wiederholbar: Frames mit den hier vergebenen Präfixen werden vor jedem Lauf wieder entfernt. Sicherung des Originals: assets/anubis/_backup_vor_siegespose/ (nur beim ersten Lauf).
# Aufruf: python3 tools/add-anubis-sheets.py
#
# Bögen (assets/anubis/sheets/, 1536x1024, neongrüner Chroma-Key, 3x2 Posen, Zelle 0 = entspannt stehend = Maßstab-Referenz):
#   siegespose.png -> sv_0-5  Siegespose: entspannt, Muskeln zeigen, Hand an der Hüfte + Handgeste, Hand an der Hüfte + Winken, Arme verschränkt, Hände an den Hüften
# Welche Frames in welcher Animation laufen: src/render/sprites.js (ANUBIS_ANIMS).
import os, sys, json, shutil, importlib.util
import numpy as np
from PIL import Image, ImageDraw

try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
def _load(name, fn):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, fn)); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
A = _load('anubis_imp', 'import-anubis-sheets.py')      # measure() (Körpermitte = blaue Schärpe), Konstanten
R = _load('rabe_imp', 'import-rabe-sheets.py')          # load() (Chroma-Key) + slice_poses() (Raster)
T = A.T
DIR = os.path.join(ROOT, 'assets', 'anubis'); SH = os.path.join(DIR, 'sheets'); BAK = os.path.join(DIR, '_backup_vor_siegespose')
R.SH = SH                                               # R.load() liest sonst aus dem Rabe-Ordner

NEW = [dict(file='siegespose.png', pre='sv', cols=3, rows=2, bg='chroma')]
PRES = tuple(c['pre'] + '_' for c in NEW)

def main():
    notes = []; log = lambda s: (notes.append(s), print(s))
    jp, jsp, ap = [os.path.join(DIR, n) for n in ('meta.json', 'meta.js', 'atlas.webp')]
    if not os.path.isdir(BAK):
        os.makedirs(BAK)
        for n in ('atlas.webp', 'meta.json', 'meta.js'): shutil.copy2(os.path.join(DIR, n), os.path.join(BAK, n))
        log('Sicherung angelegt: ' + os.path.relpath(BAK, ROOT))
    meta = json.load(open(jp)); old = Image.open(ap).convert('RGBA')
    keep = {k: v for k, v in meta['frames'].items() if not k.startswith(PRES)}
    base_h = max(v['y'] + v['h'] for v in keep.values()) + 2
    atlas_old = old.crop((0, 0, old.width, min(old.height, base_h)))
    log(f'Altbestand: {len(keep)} Frames, Atlas-Höhe {atlas_old.height} px')
    frames = {}
    for cfg in NEW:
        path = os.path.join(SH, cfg['file'])
        if not os.path.exists(path): log(f"! {cfg['file']} fehlt - übersprungen"); continue
        imgs = R.slice_poses(R.load(cfg), cfg['cols'], cfg['rows'])
        if imgs is None: log(f"! {cfg['file']}: {cfg['cols'] * cfg['rows']} Posen nicht erkannt"); return 1
        mets = [A.measure(c) for c in imgs]
        if mets[0] is None: log('! Zelle 0 nicht messbar'); return 1
        ref = mets[0]; sc = T.STAND_H / (ref['foot'] - ref['top'])
        log(f"- {cfg['file']}: {len(imgs)} Posen, Maßstab x{sc:.3f} (Zelle 0: {ref['foot'] - ref['top']} px -> {T.STAND_H})")
        for i, (c, m) in enumerate(zip(imgs, mets)):
            if m is None: log(f"  ! {cfg['pre']}_{i}: leer / keine blaue Schärpe gefunden"); continue
            if m['edge']: log(f"  ! {cfg['pre']}_{i}: berührt den Rand (evtl. abgeschnitten)")
            x0, y0, x1, y1 = m['crop']; img = c.crop((x0, y0, x1, y1))
            img = img.resize((max(1, round(img.width * sc)), max(1, round(img.height * sc))), Image.LANCZOS)
            frames[f"{cfg['pre']}_{i}"] = dict(img=img, ox=round((x0 - m['ax']) * sc), oy=round((y0 - m['foot']) * sc))
    AW = atlas_old.width; items = sorted(frames.items(), key=lambda t: -t[1]['img'].height)
    x = 0; y = base_h; rowh = 0; pos = {}
    for n, f in items:
        w, h = f['img'].size
        if x + w > AW: x = 0; y += rowh + 2; rowh = 0
        pos[n] = (x, y); x += w + 2; rowh = max(rowh, h)
    atlas = Image.new('RGBA', (AW, y + rowh + 2), (0, 0, 0, 0)); atlas.paste(atlas_old, (0, 0))
    for n, f in items: atlas.paste(f['img'], pos[n])
    for n, f in frames.items():
        px, py = pos[n]; keep[n] = dict(x=px, y=py, w=f['img'].width, h=f['img'].height, ox=f['ox'], oy=f['oy'])
    meta['frames'] = keep; meta['atlas'] = [atlas.width, atlas.height]
    atlas.save(ap, 'WEBP', quality=92, alpha_quality=100, method=6)
    data = json.dumps(meta); open(jp, 'w').write(data)
    open(jsp, 'w').write("(window.__SPRITES__=window.__SPRITES__||{}).anubis={meta:" + data + "};")
    log(f'Atlas {atlas.width}x{atlas.height}, {round(os.path.getsize(ap) / 1024)} KB, {len(keep)} Frames ({len(frames)} neu)')
    names = list(frames); P = .5; CW = 260; CH = 240; cols = 6; rws = (len(names) + cols - 1) // cols
    pv = Image.new('RGB', (cols * CW, rws * CH), (28, 28, 42)); d = ImageDraw.Draw(pv)
    for k, nm in enumerate(names):
        f = frames[nm]; cx = (k % cols) * CW + CW // 2; base = (k // cols) * CH + CH - 28
        d.line([(cx - CW // 2, base), (cx + CW // 2, base)], fill=(90, 90, 120)); d.line([(cx, base - CH + 40), (cx, base)], fill=(70, 70, 100))
        t = f['img'].resize((max(1, round(f['img'].width * P)), max(1, round(f['img'].height * P))), Image.LANCZOS)
        pv.paste(t, (cx + round(f['ox'] * P), base + round(f['oy'] * P)), t); d.text((cx - CW // 2 + 6, base + 6), nm, fill=(255, 220, 120))
    pv.save(os.path.join(SH, '_vorschau_siegespose.png'))
    open(os.path.join(SH, '_bericht_siegespose.txt'), 'w', encoding='utf-8').write('\n'.join(notes) + '\n')
    return 0

if __name__ == '__main__': sys.exit(main())
