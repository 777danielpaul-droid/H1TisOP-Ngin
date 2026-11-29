#!/usr/bin/env python3
"""Spielstein-Sheets (Gemini, Chroma-Grün) -> freigestellte Einzelsprites in assets/tiles/ (WebP) + meta.json.
Die Sheets liegen NICHT im Projekt. Aufruf:  python3 tools/import-tile-sheets.py "<Ordner mit den 6 JPEGs>"
Reihenfolge der Dateien = alphabetisch nach Dateiname (wie beim ersten Import); die Zuordnung steht in SHEETS (Namen von links nach rechts bzw. oben nach unten).
Danach: node tools/build.mjs  (bettet assets/tiles/*.webp als window.__TILES__ ein)."""
import json, os, sys, glob
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'tiles')
MAXSIDE = 720      # längste Seite eines Sprites (px)

# Dateiname-Hash -> Inhalt. rows = y-Grenzen (Anteil der Bildhöhe) für Zeilen; Sprites je Zeile von links nach rechts benannt.
SHEETS = {
    '26dj8b': dict(rows=[1.0], names=[['key', 'crystal', 'scroll', 'orb']]),
    '4qojmb': dict(rows=[1.0], names=[['switch_off', 'switch_on']]),
    '5r65pz': dict(rows=[1.0], names=[['fg_pillar', 'fg_branch', 'fg_cables', 'fg_lantern']]),
    'e8gq8d': dict(dil=5, rows=[.55, 1.0], names=[['gate', 'bridge', 'tree'], ['lantern_stone', 'lantern_red', 'sign', 'railing']]),
    'fxwtt3': dict(rows=[1.0], names=[['icon_doublejump', 'icon_dash', 'icon_wallclimb', 'icon_slam']]),
    'kzd8of': dict(dil=5, rows=[.3, .6, 1.0], names=[['platform_stone'], ['platform_wood'], ['platform_metal', 'platform_glass']]),
}


def key(img):
    """Chroma-Grün weich freistellen + grünen Rand entfärben (Despill)."""
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    d = g - np.maximum(r, b)                       # Grün-Überschuss
    alpha = 1.0 - np.clip((d - 40.0) / 70.0, 0, 1)  # reines Grün (d~200) -> 0, Spielstein-Pixel (d<40) -> 1
    lim = np.maximum(r, b)
    g2 = np.where(d > 0, np.minimum(g, lim + 6.0), g)   # Despill: Grün auf Rot/Blau-Niveau begrenzen
    out = np.dstack([r, g2, b, alpha * 255.0])
    return np.clip(out, 0, 255).astype(np.uint8)


def sprites(rgba, rowsplit, names, dil=22):
    h, w = rgba.shape[:2]
    mask = rgba[..., 3] > 128
    merged = ndimage.binary_dilation(mask, iterations=dil)   # hängende Teile (Laternen, Funken) zum Sprite zählen
    lab, n = ndimage.label(merged)
    comps = []
    for i in range(1, n + 1):
        ys, xs = np.where((lab == i) & mask)
        if len(ys) < 1500:
            continue
        comps.append(dict(x0=xs.min(), x1=xs.max() + 1, y0=ys.min(), y1=ys.max() + 1, id=i))
    for c in comps:
        c['cy'] = (c['y0'] + c['y1']) / 2 / h
        c['cx'] = (c['x0'] + c['x1']) / 2
    res = {}
    lo = 0.0
    for ri, hi in enumerate(rowsplit):
        row = sorted([c for c in comps if lo <= c['cy'] < hi + 1e-6], key=lambda c: c['cx'])
        lo = hi
        want = names[ri]
        if len(row) != len(want):
            print('  WARNUNG: Zeile %d hat %d statt %d Sprites' % (ri, len(row), len(want)))
        for c, nm in zip(row, want):
            pad = 6
            x0, y0 = max(0, c['x0'] - pad), max(0, c['y0'] - pad)
            x1, y1 = min(w, c['x1'] + pad), min(h, c['y1'] + pad)
            crop = rgba[y0:y1, x0:x1].copy()
            keepmask = (lab[y0:y1, x0:x1] == c['id'])
            crop[..., 3] = np.where(keepmask, crop[..., 3], 0)   # Nachbar-Sprites im Ausschnitt ausblenden
            res[nm] = Image.fromarray(crop, 'RGBA')
    return res


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Desktop/Neuer Ordner 4')
    os.makedirs(OUT, exist_ok=True)
    files = sorted(glob.glob(os.path.join(src, '*.jp*g')) + glob.glob(os.path.join(src, '*.png')))
    meta = {}
    for f in files:
        tag = next((k for k in SHEETS if k in os.path.basename(f)), None)
        if not tag:
            print('übersprungen:', f)
            continue
        cfg = SHEETS[tag]
        print(os.path.basename(f))
        for nm, im in sprites(key(Image.open(f)), cfg['rows'], cfg['names'], cfg.get('dil', 22)).items():
            s = MAXSIDE / max(im.size)
            if s < 1:
                im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
            im.save(os.path.join(OUT, nm + '.webp'), 'WEBP', quality=90, method=6)
            meta[nm] = dict(w=im.width, h=im.height)
            print('  ', nm, im.size)
    json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
