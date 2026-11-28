#!/usr/bin/env python3
"""Booster-Pack-Art importieren: je Pack eine Vollabbildung + ein Aufreiß-Sprite-Sheet (Chroma-Grün) -> assets/packs/art/
  first-edition  (Standard-Pack, "First Edition Ultimate Pack")      Sheet 6x4 = 24 Frames
  premium        (Spezialpack von KORVUS, "Premium Pack")             Sheet 5x4 = 20 Frames
Erzeugt je Pack  <name>_full.webp (freigestellt, hochaufgelöst) und <name>_frames.webp (ausgerichtete Frames, 6 Spalten) plus meta.json.
Die Sheet-Frames sind horizontal gestreckt (KI-Sheet); sie werden auf das Seitenverhältnis der Vollabbildung entzerrt und am Boden des Packs ausgerichtet.
Aufruf:  python3 tools/import-pack-sheets.py   (danach: node tools/build.mjs)"""
import json, math, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'assets', 'packs')
OUT = os.path.join(SRC, 'art')
PACKS = [dict(id='first', full='first-edition-pack.jpeg', sheet='first-edition-sheet.png', cols=6, rows=4),
         dict(id='premium', full='premium-pack.jpeg', sheet='premium-sheet.png', cols=5, rows=4)]
HOUT = 360      # Packhöhe in den Frames (px)
HFULL = 720     # Packhöhe der Vollabbildung (px)
OUTCOLS = 6


def key(img):
    """Chroma-Grün freistellen: nur grüne Flächen, die mit dem Bildrand zusammenhängen (Folie mit grünen Anteilen bleibt heil)."""
    a = np.asarray(img.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = (g > 140) & (g - r > 80) & (g - b > 80)
    lab, n = ndimage.label(green)
    edge = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    bg = np.isin(lab, [v for v in np.unique(edge) if v])
    ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
    spill = g - np.maximum(r, b)
    alpha = np.ones(bg.shape, np.float32)
    alpha[bg] = 0
    alpha[ring] = np.clip(1 - (spill[ring] - 25) / 70.0, 0, 1)
    g2 = g.copy()
    g2[ring] = np.minimum(g[ring], np.maximum(r, b)[ring])      # Grünstich am Rand entfernen
    rgb = np.stack([r, g2, b], -1).astype(np.uint8)
    out = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    # kleine Reste (Rauschen) entfernen
    solid = out[..., 3] > 128
    lab2, n2 = ndimage.label(solid)
    if n2:
        sizes = ndimage.sum(solid, lab2, range(1, n2 + 1))
        for i, s in enumerate(sizes, 1):
            if s < 80:
                out[lab2 == i, 3] = 0
    return Image.fromarray(out, 'RGBA')


def bbox(im, thr=128):
    a = np.asarray(im)[..., 3] > thr
    ys, xs = np.where(a)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def process(cfg, meta):
    full = key(Image.open(os.path.join(SRC, cfg['full'])))
    x0, y0, x1, y1 = bbox(full)
    full = full.crop((x0, y0, x1, y1))
    aspect = full.width / full.height
    fw = Image.new('RGBA', (round(HFULL * aspect), HFULL))
    fw = full.resize(fw.size, Image.LANCZOS)
    fw.save(os.path.join(OUT, cfg['id'] + '_full.webp'), quality=90, method=6, alpha_quality=100)

    sheet = key(Image.open(os.path.join(SRC, cfg['sheet'])))
    W, H = sheet.size
    cols, rows = cfg['cols'], cfg['rows']
    # Jedes zusammenhängende Teil (Pack, abgerissener Streifen) gehört zu der Zelle, in der sein Schwerpunkt liegt - so wandern
    # Streifenspitzen, die über den Zellrand ragen, nicht in die Nachbarzelle.
    arr = np.asarray(sheet).copy()
    solid = arr[..., 3] > 128
    lab, n = ndimage.label(solid)
    dist, idx = ndimage.distance_transform_edt(lab == 0, return_indices=True)
    near = lab[idx[0], idx[1]]
    near[dist > 4] = 0
    lc = np.full(n + 1, -1)
    for i, (cy, cx) in enumerate(ndimage.center_of_mass(solid, lab, range(1, n + 1)), 1):
        lc[i] = min(rows - 1, int(cy / (H / rows))) * cols + min(cols - 1, int(cx / (W / cols)))
    cellmap = lc[near]
    cellmap[near == 0] = -1
    M = 40
    cells = []
    for r in range(rows):
        for c in range(cols):
            k = r * cols + c
            box = (max(0, round(c * W / cols) - M), max(0, round(r * H / rows) - M), min(W, round((c + 1) * W / cols) + M), min(H, round((r + 1) * H / rows) + M))
            sub = arr[box[1]:box[3], box[0]:box[2]].copy()
            sub[..., 3][cellmap[box[1]:box[3], box[0]:box[2]] != k] = 0
            cells.append(Image.fromarray(sub, 'RGBA'))
    # Entzerrung: Seitenverhältnis des ersten (heilen) Frames an die Vollabbildung angleichen
    bx0, by0, bx1, by1 = bbox(cells[0])
    sx = aspect / ((bx1 - bx0) / (by1 - by0))
    info = []
    for im in cells:
        im = im.resize((round(im.width * sx), im.height), Image.LANCZOS)
        x0_, y0_, x1_, y1_ = bbox(im)
        a = np.asarray(im)[..., 3] > 128
        lb, nb = ndimage.label(a)
        body = lb == (1 + int(np.argmax(ndimage.sum(a, lb, range(1, nb + 1)))))
        bottom = np.where(body.any(1))[0].max() + 1
        band = body[max(0, bottom - 40):bottom - 8]
        xs = np.where(band.any(0))[0]
        info.append(dict(im=im, ncomp=nb, bottom=bottom, wb=xs.max() - xs.min(), cx=(xs.max() + xs.min()) / 2, box=(x0_, y0_, x1_, y1_)))
    f0h = info[0]['box'][3] - info[0]['box'][1]
    S0 = HOUT / f0h
    for d in info:
        s = min(1.1 * S0, max(0.9 * S0, S0 * info[0]['wb'] / d['wb']))
        d['s'] = s
        d['im'] = d['im'].resize((round(d['im'].width * s), round(d['im'].height * s)), Image.LANCZOS)
        d['bottom'] *= s; d['cx'] *= s
        d['box'] = tuple(v * s for v in d['box'])
    L = max(d['cx'] - d['box'][0] for d in info); R = max(d['box'][2] - d['cx'] for d in info); T = max(d['bottom'] - d['box'][1] for d in info)
    CW = int(math.ceil(2 * max(L, R) + 12)); CH = int(math.ceil(T)) + 20; BY = 8
    oc = OUTCOLS; orow = math.ceil(len(info) / oc)
    atlas = Image.new('RGBA', (CW * oc, CH * orow))
    masks = []
    for i, d in enumerate(info):
        cell = Image.new('RGBA', (CW, CH))
        ox = round(CW / 2 - d['cx']); oy = round(CH - BY - d['bottom'])
        cell.paste(d['im'], (ox, oy), d['im'])
        atlas.paste(cell, ((i % oc) * CW, (i // oc) * CH))
        masks.append(np.asarray(cell)[..., 3] > 128)
    # Aufreißen beginnt, sobald sich die Oberkante hebt (Streifen löst sich) oder ein zweites Teil (abgerissener Streifen) da ist
    tops = [d['box'][1] for d in info]
    tear = len(info) - 1
    for i in range(1, len(info)):
        if info[i]['bottom'] - tops[i] > (info[0]['bottom'] - tops[0]) + 0.04 * HOUT or info[i]['ncomp'] > 1:
            tear = i; break
    print('  Höhen', [round((d['bottom'] - d['box'][1]) / HOUT, 2) for d in info], 'Teile', [d['ncomp'] for d in info])
    atlas.save(os.path.join(OUT, cfg['id'] + '_frames.webp'), quality=88, method=6, alpha_quality=100)
    meta[cfg['id']] = dict(aspect=round(aspect, 5), n=len(info), cols=oc, cw=CW, ch=CH, bh=HOUT, by=BY, tear=tear,
                           fullw=fw.width, fullh=fw.height)
    # Vorschau (dunkler Hintergrund)
    prev = Image.new('RGBA', atlas.size, (28, 30, 40, 255)); prev.alpha_composite(atlas)
    prev.convert('RGB').save(os.path.join(ROOT, '.shots', 'pack_vorschau_' + cfg['id'] + '.png'))
    print(cfg['id'], 'Frames', len(info), 'Zelle', CW, 'x', CH, 'tear ab', tear, 'sx %.3f' % sx)


def main():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for cfg in PACKS:
        process(cfg, meta)
    with open(os.path.join(OUT, 'meta.json'), 'w') as f:
        json.dump(meta, f, indent=1)
    for f in sorted(os.listdir(OUT)):
        print(' ', f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')


if __name__ == '__main__':
    main()
