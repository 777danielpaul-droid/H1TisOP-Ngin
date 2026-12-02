#!/usr/bin/env python3
# Ergänzt CORVUS (assets/rabe) um neue Posen-Bögen, OHNE den bestehenden Atlas neu zu bauen.
# Grund: tools/import-rabe-sheets.py braucht ALLE Quellbögen (kampf.png, fall.png, sprung.png …) – die liegen nicht mehr im Ordner, ein Neulauf würde scheitern.
# Dieses Script lässt alle vorhandenen Frames an ihrer Stelle, hängt die neuen unten an den Atlas an und trägt sie in meta.json / meta.js ein.
# Wiederholbar: Frames mit den hier vergebenen Präfixen werden vor jedem Lauf wieder entfernt (Atlas wird auf den Altbestand gekürzt).
# Sicherung des Originals: assets/rabe/_backup_vor_neuen_bloecken/ (wird nur beim allerersten Lauf angelegt).
# Aufruf: python3 tools/add-rabe-sheets.py
#
# Bögen (assets/rabe/sheets/, je 1536x1024, grüner Chroma-Key, 3x2 Posen, Zelle 0 = aufrecht stehend = Maßstab-Referenz):
#   rabe_block.png        -> bd_0-5  Verteidigung: Stand, Arme vor Kopf, Faustdeckung, Rückbeuge, Deckung hoch, Stand
#   rabe_treffer.png      -> bt_0-5  Trefferreaktion: Stand, Aufschrei (Treffer), Zucken, Rückbeuge, Ausweichschritt, Stand
#   rabe_deckung_mix.png  -> bm_0-5  Mischbogen: Stand, Deckung, Faustdeckung, Rückbeuge mit Kralle, Deckung, Stand
#   rabe_aufstehen.png    -> bu_0-5  Aufstehen: Stand, liegend, aufgestützt, Hocke, Aufrichten (Windstoß), Stand
#   energie.png           -> en_0-5  Energie-Spezialattacke (Hyper Rabenschwarm): Stand, Hocke mit violetter Energie, Aufrichten mit Flammen, Flügel öffnen, Energie-Ausbruch (Höhepunkt), Abklingen
# Welche Frames in welcher Animation laufen: src/render/sprites.js (RABE_ANIMS).
import os, sys, json, shutil, importlib.util
import numpy as np
from PIL import Image, ImageDraw

try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location('rabe_imp', os.path.join(HERE, 'import-rabe-sheets.py'))
R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)
T = R.T
DIR = os.path.join(ROOT, 'assets', 'rabe'); SH = os.path.join(DIR, 'sheets'); BAK = os.path.join(DIR, '_backup_vor_neuen_bloecken')

NEW = [dict(file='rabe_block.png', pre='bd', cols=3, rows=2, bg='chroma'),
       dict(file='rabe_treffer.png', pre='bt', cols=3, rows=2, bg='chroma'),
       dict(file='rabe_deckung_mix.png', pre='bm', cols=3, rows=2, bg='chroma'),
       dict(file='rabe_aufstehen.png', pre='bu', cols=3, rows=2, bg='chroma'),
       dict(file='energie.png', pre='en', cols=3, rows=2, bg='chroma'),
       dict(file='7lufttreffer.png', pre='bl', cols=3, rows=2, bg='chroma'),   # bl_0-5 Luft-Treffer (Rückstoß): Stand, Kippen, Flug, Flug, Flug, liegend; bl_<i>a = an der Körpermitte verankert (Luft)
       dict(file='7siegespose.png', pre='bv', cols=3, rows=2, bg='chroma')]   # bv_0-5 Siegespose: Stand, Pose, Doppel-Bizeps mit Schwingen, Faust hoch, Arme verschränkt, Schwingen weit offen
PRES = tuple(c['pre'] + '_' for c in NEW)

def main():
    notes = []; log = lambda s: (notes.append(s), print(s))
    jp, jsp, ap = [os.path.join(DIR, n) for n in ('meta.json', 'meta.js', 'atlas.webp')]
    if not os.path.isdir(BAK):
        os.makedirs(BAK)
        for n in ('atlas.webp', 'meta.json', 'meta.js'): shutil.copy2(os.path.join(DIR, n), os.path.join(BAK, n))
        log('Sicherung angelegt: ' + os.path.relpath(BAK, ROOT))
    meta = json.load(open(jp)); old = Image.open(ap).convert('RGBA')
    # Altbestand = alles ohne die neuen Präfixe (frühere Läufe dieses Scripts werden dabei überschrieben)
    keep = {k: v for k, v in meta['frames'].items() if not k.startswith(PRES)}
    base_h = max(v['y'] + v['h'] for v in keep.values()) + 2
    atlas_old = old.crop((0, 0, old.width, min(old.height, base_h)))
    log(f'Altbestand: {len(keep)} Frames, Atlas-Höhe {atlas_old.height} px')
    frames = {}
    for cfg in NEW:
        path = os.path.join(SH, cfg['file'])
        if not os.path.exists(path): log(f"! {cfg['file']} fehlt – übersprungen"); continue
        imgs = R.slice_poses(R.load(cfg), cfg['cols'], cfg['rows'])
        if imgs is None: log(f"! {cfg['file']}: {cfg['cols'] * cfg['rows']} Posen nicht erkannt"); return 1
        mets = []
        for i, c in enumerate(imgs):
            m = R.measure(c)
            if m:   # Chroma-Bögen: Ankerpunkt (x) = Mitte des Körpers ohne leuchtende Effekte
                arr = np.array(c); al = arr[..., 3]; r, g, b = [arr[..., k].astype(np.int16) for k in range(3)]; lum = (r + g + b) / 3
                sat = arr[..., :3].max(axis=2).astype(np.int16) - arr[..., :3].min(axis=2)
                bx = np.where((al > R.A_BODY) & ~((sat > 70) & (lum > 95)))[1]
                if len(bx) > 0: m['ax'] = int(np.median(bx))
            mets.append(m)
        ref = mets[0]; sc = T.STAND_H / (ref['foot'] - ref['top'])
        log(f"- {cfg['file']}: {len(imgs)} Posen, Maßstab x{sc:.3f} (Zelle 0: {ref['foot'] - ref['top']} px -> {T.STAND_H})")
        for i, (c, m) in enumerate(zip(imgs, mets)):
            if m is None: log(f"  ! {cfg['pre']}_{i}: leer"); continue
            if m['edge']: log(f"  ! {cfg['pre']}_{i}: berührt den Rand (evtl. abgeschnitten)")
            x0, y0, x1, y1 = m['crop']; img = c.crop((x0, y0, x1, y1))
            img = img.resize((max(1, round(img.width * sc)), max(1, round(img.height * sc))), Image.LANCZOS)
            frames[f"{cfg['pre']}_{i}"] = dict(img=img, ox=round((x0 - m['ax']) * sc), oy=round((y0 - m['foot']) * sc))
            frames[f"{cfg['pre']}_{i}"]['air'] = round((y0 - m['ay']) * sc) - T.AIR_CENTER   # y-Versatz für die Luft-Variante (Körpermitte statt Fußlinie)
    # Neue Frames unter den Altbestand packen (Regalpacker, 2 px Abstand)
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
        if n.startswith('bl_'): keep[n + 'a'] = dict(keep[n], oy=f['air'])   # Lufttreffer: gleiche Pixel, an der Körpermitte verankert
    meta['frames'] = keep; meta['atlas'] = [atlas.width, atlas.height]
    atlas.save(ap, 'WEBP', quality=92, alpha_quality=100, method=6)
    data = json.dumps(meta); open(jp, 'w').write(data)
    open(jsp, 'w').write("(window.__SPRITES__=window.__SPRITES__||{}).rabe={meta:" + data + "};")
    log(f'Atlas {atlas.width}x{atlas.height}, {round(os.path.getsize(ap) / 1024)} KB, {len(keep)} Frames ({len(frames)} neu)')
    # Vorschau der neuen Frames (Fußlinie + Anker eingezeichnet)
    names = list(frames); P = .5; CW = 260; CH = 240; cols = 6; rws = (len(names) + cols - 1) // cols
    pv = Image.new('RGB', (cols * CW, rws * CH), (28, 28, 42)); d = ImageDraw.Draw(pv)
    for k, nm in enumerate(names):
        f = frames[nm]; cx = (k % cols) * CW + CW // 2; base = (k // cols) * CH + CH - 28
        d.line([(cx - CW // 2, base), (cx + CW // 2, base)], fill=(90, 90, 120)); d.line([(cx, base - CH + 40), (cx, base)], fill=(70, 70, 100))
        t = f['img'].resize((max(1, round(f['img'].width * P)), max(1, round(f['img'].height * P))), Image.LANCZOS)
        pv.paste(t, (cx + round(f['ox'] * P), base + round(f['oy'] * P)), t); d.text((cx - CW // 2 + 6, base + 6), nm, fill=(255, 220, 120))
    pv.save(os.path.join(SH, '_vorschau_neue_bloecke.png'))
    open(os.path.join(SH, '_bericht_neue_bloecke.txt'), 'w', encoding='utf-8').write('\n'.join(notes) + '\n')
    return 0

if __name__ == '__main__': sys.exit(main())
