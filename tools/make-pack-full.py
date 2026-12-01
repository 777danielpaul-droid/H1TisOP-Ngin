#!/usr/bin/env python3
"""Hochaufgelöste, freigestellte Vollabbildung je Booster-Pack  ->  assets/packs/art/<id>_full.webp  (+ fullw/fullh in meta.json)
Die Vollabbildung ist das, was im Ruhezustand (Auswahl + 'Booster schwebt, noch nicht aufgerissen') gezeigt wird. Die Aufreiß-Frames (<id>_frames.webp)
bleiben die kleineren Sheet-Frames aus tools/import-pack-sheets.py – dort darf es etwas weicher sein.
Quellen (Original, unverkleinert):
  first    assets/packs/first-edition-pack-hd.png   (schwarzer Hintergrund, 1024x1536)
  premium  assets/packs/premium-pack.jpeg           (Chroma-Grün, 848x1264)
Neue Edition: Eintrag in PACKS ergänzen (bg='black' oder 'green'), Skript starten, danach  node tools/build.mjs
Aufruf:  python3 tools/make-pack-full.py"""
import importlib.util, json, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SRC, OUT = os.path.join(ROOT, 'assets', 'packs'), os.path.join(ROOT, 'assets', 'packs', 'art')
PACKS = [dict(id='first', src='first-edition-pack-hd.png', bg='black'),
         dict(id='premium', src='premium-pack.jpeg', bg='green')]
spec = importlib.util.spec_from_file_location('imp', os.path.join(ROOT, 'tools', 'import-pack-sheets.py'))
imp = importlib.util.module_from_spec(spec); spec.loader.exec_module(imp)


def key_black(img, thr=34):
    """Schwarzen Hintergrund freistellen: nur dunkle Flächen, die mit dem Bildrand zusammenhängen (dunkle Folie im Pack bleibt heil)."""
    a = np.asarray(img.convert('RGB')).astype(np.int16)
    dark = a.max(-1) < thr
    lab, n = ndimage.label(dark)
    edge = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    bg = np.isin(lab, [v for v in np.unique(edge) if v])
    bg = ndimage.binary_closing(bg, iterations=1) | bg
    ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
    alpha = np.ones(bg.shape, np.float32)
    alpha[bg] = 0
    lum = a.max(-1).astype(np.float32)
    alpha[ring] = np.clip((lum[ring] - thr) / 40.0 + .35, 0, 1)      # weicher Rand
    out = np.dstack([a.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    solid = out[..., 3] > 128
    lab2, n2 = ndimage.label(solid)
    if n2:
        sizes = ndimage.sum(solid, lab2, range(1, n2 + 1))
        for i, s in enumerate(sizes, 1):
            if s < 200:
                out[lab2 == i, 3] = 0
        # Löcher im Pack (Folie, die dunkler als thr ist, aber nicht am Rand hängt) sind durch die Randbedingung schon geschlossen
    return Image.fromarray(out, 'RGBA')


def main():
    meta_p = os.path.join(OUT, 'meta.json')
    meta = json.load(open(meta_p))
    for c in PACKS:
        im = Image.open(os.path.join(SRC, c['src']))
        full = key_black(im) if c['bg'] == 'black' else imp.key(im)
        x0, y0, x1, y1 = imp.bbox(full)
        full = full.crop((x0, y0, x1, y1))
        asp = full.width / full.height
        old = meta[c['id']]
        print(c['id'], 'Quelle', im.size, '-> Ausschnitt', full.size, 'Seitenverhältnis %.4f (meta %.4f)' % (asp, old['aspect']),
              'Deckkraft %.1f %%' % (100 * (np.asarray(full)[..., 3] > 128).mean()))
        full.save(os.path.join(OUT, c['id'] + '_full.webp'), quality=92, method=6, alpha_quality=100)
        old['fullw'], old['fullh'] = full.width, full.height
    json.dump(meta, open(meta_p, 'w'), indent=1)
    for f in sorted(os.listdir(OUT)):
        print(' ', f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')


if __name__ == '__main__':
    main()
