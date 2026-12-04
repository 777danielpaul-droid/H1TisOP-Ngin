#!/usr/bin/env python3
"""Neue H!T-Sheets (assets/tiger/new sheets) -> Atlas + Meta + hartcodierte Sprite-Definition.

Nutzt exakt dieselbe Bildverarbeitung wie der Character Editor / tools/import-tiger-sheets.py:
Chroma-Gruen entfernen, Raster schneiden, Zelle 1 = Referenzhoehe, Fusslinie/Koerpermitte ankern, Atlas packen.
Die deutschen Dateinamen werden hier bewusst explizit den Sheet-Schluesseln zugeordnet (die Editor-Zuordnung
nach englischen Keys wuerde z. B. "gehen.jpeg" oder "aufwaertsspecial.png" nicht erkennen).
"""
import os, sys, json, importlib.util
import numpy as np
from PIL import Image

try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'assets', 'tiger', 'new sheets')
TDIR = os.path.join(ROOT, 'assets', 'tiger')

# Datei -> Sheet-Key + Raster (Spalten, Zeilen)
FILES = {
 'idle 1.jpeg': ('idle_1', 3, 2),
 'idle7.jpeg': ('idle_2', 4, 2),
 'gehen.jpeg': ('walk_1', 4, 2),
 'leichter schlag.png': ('punch', 3, 2),
 'schwerer schlag.jpeg': ('heavy', 3, 2),
 'treten.png': ('kick', 3, 2),
 'ducken.png': ('crouch', 3, 2),
 'fussfeger.png': ('crouch_atk', 3, 2),
 'luftschlag.png': ('air_punch', 3, 2),
 'Lufttritt.png': ('air_kick', 3, 2),
 'sprung.jpeg': ('jump', 3, 2),
 'treffer.png': ('hit', 3, 2),
 'block.png': ('block', 3, 2),
 'dash.png': ('dash', 3, 2),
 'aufwärtsspecial.png': ('claw', 3, 2),
 'energie-special.png': ('special', 4, 2),
 'hyper-special.png': ('hyper', 4, 2),
 'knockdown.png': ('down', 3, 2),
 'Weißer Tiger-Kämpfer im Sprite-Sheet.png': ('getup_win', 3, 2),
 'siegespose.jpg': ('win_pose', 3, 2),
}
# Gehen-Sheet liefert beide Haelfte des Zyklus (zwei Keys, gleiche Datei)
SHEETS = [(fn, key, c, r) for fn, (key, c, r) in FILES.items()] + [('gehen.jpeg', 'walk_2', 4, 2)]

# Animationen: Frame-Listen mitgewuenschter Wiederholungen (fixe Reihenfolge = spaeterer Code)
ANIMS = {
 'idle': dict(parts=[('idle_1', [0, 1, 2, 2, 3, 4])], loop=1, fps=5),
 'walk': dict(parts=[('walk_1', [1, 2, 3]), ('walk_2', [1, 2, 3, 4])], loop=1, fps=9, bob=2, lean=.04),
 'dash': dict(parts=[('dash', [1, 2, 3, 4, 5])], lean=.12),
 'airdash': dict(parts=[('dash', [5])], lean=.2),
 'air': dict(parts=[('jump', [1, 2, 3, 4, 5])], lean=.04),
 'crouch': dict(parts=[('crouch', [1, 2, 3, 4, 5])]),
 'cblock': dict(parts=[('crouch', [4])], squash=.95),
 'punch': dict(parts=[('punch', [1, 2, 2, 3, 4])]),
 'cpunch': dict(parts=[('crouch_atk', [1, 2, 2, 3])], squash=.82),
 'jpunch': dict(parts=[('air_punch', [1, 2, 2, 3])]),
 'kick': dict(parts=[('kick', [1, 2, 2, 3, 4])]),
 'ckick': dict(parts=[('crouch_atk', [3, 4, 4, 5])], squash=.85),
 'jkick': dict(parts=[('air_kick', [1, 2, 2, 3])]),
 'heavy': dict(parts=[('heavy', [1, 2, 3, 3, 4])]),
 'jheavy': dict(parts=[('air_kick', [2, 3, 3])]),
 'upper': dict(parts=[('claw', [1, 2, 3, 4, 5])]),
 'special': dict(parts=[('special', [1, 2, 3, 4, 4, 5, 6])]),
 'hyper': dict(parts=[('hyper', [1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 6, 7])]),
 'hit': dict(parts=[('hit', [1, 2, 3, 4, 5])]),
 'airhit': dict(parts=[('down', [1, 2])]),
 'block': dict(parts=[('block', [1, 2, 3, 4, 5])]),
 'kd': dict(parts=[('down', [3, 4, 5])]),
 'wakeup': dict(parts=[('getup_win', [1, 2, 3, 4, 5])]),
 'win': dict(parts=[('win_pose', [0, 1, 2, 3, 4, 5, 5, 5, 5])]),
 'defeat': dict(parts=[('down', [4, 5])]),
}

# ---------- Import der erprobten Bildverarbeitung ----------
spec = importlib.util.spec_from_file_location('oldsheets', os.path.join(ROOT, 'tools', 'import-tiger-sheets.py'))
old = importlib.util.module_from_spec(spec); spec.loader.exec_module(old)
old.report = []
old.GRID = {k: (c, r) for k, c, r in list(FILES.values()) + [('walk_2', 4, 2)]}
old.POSE_SHEETS = {}
old.CENTER = {('down', 1), ('down', 2)}
old.REF_H = {}
old.FRAME_SCALE = {}

_orig_slice_sheet = old.slice_sheet
def _smart_slice_sheet(im, cols, rows):
    cells, ok = _orig_slice_sheet(im, cols, rows)
    if ok: return cells, ok
    a = np.array(im)[:, :, 3] > old.A_BODY
    H, W = a.shape
    yb, _ = old.bounds(old.pick_runs(a.sum(axis=1), rows), H, rows)
    out = []
    for r in range(rows):
        band = a[yb[r]:yb[r + 1]]
        col_sum = band.sum(axis=0)
        xb, ok_x = old.bounds(old.pick_runs(col_sum, cols), W, cols)
        if not ok_x:
            xb = [0]
            for c in range(1, cols):
                nom = round(c * W / cols)
                lo, hi = max(1, nom - 55), min(W - 1, nom + 56)
                win = col_sum[lo:hi]
                m = win.min()
                idxs = np.where(win == m)[0]
                xb.append(lo + int(idxs[len(idxs) // 2]))
            xb.append(W)
        for c in range(cols): out.append((xb[c], yb[r], xb[c + 1], yb[r + 1]))
    return out, True
old.slice_sheet = _smart_slice_sheet

_orig_key_out = old.key_out
def _clean_grid_key_out(im, cols, rows):
    a = np.array(im.convert('RGB'))
    H, W = a.shape[:2]
    a[:3, :] = [0, 255, 0]; a[-3:, :] = [0, 255, 0]; a[:, :3] = [0, 255, 0]; a[:, -3:] = [0, 255, 0]
    for c in range(1, cols):
        x = round(c * W / cols)
        a[:, max(0, x - 4):min(W, x + 5)] = [0, 255, 0]
    for r in range(1, rows):
        y = round(r * H / rows)
        a[max(0, y - 4):min(H, y + 5), :] = [0, 255, 0]
    return _orig_key_out(Image.fromarray(a))

need = {}
for an in ANIMS.values():
    for sh, idx in an['parts']: need.setdefault(sh, set()).update(idx)

frames = {}
for fn, key, _c, _r in SHEETS:
    path = os.path.join(SRC, fn)
    if not os.path.exists(path):
        old.note('! Datei fehlt: ' + fn); continue
    old.key_out = (lambda im, cc=_c, rr=_r: _clean_grid_key_out(im, cc, rr)) if key == 'win_pose' else _orig_key_out
    fr, _scale = old.build_sheet(key, path, need.get(key, set()))
    if fr: frames.update(fr)
old.key_out = _orig_key_out

anims = {}
for name, spec2 in ANIMS.items():
    names = [f't_{sh}_{i:02d}' for sh, idx in spec2['parts'] for i in idx]
    missing = [n for n in names if n not in frames]
    if missing: old.note('! ' + name + ': fehlende Frames ' + ', '.join(missing)); continue
    a = {k: v for k, v in spec2.items() if k != 'parts'}; a['frames'] = names
    anims[name] = a
used = {n for a in anims.values() for n in a['frames']}
frames = {n: f for n, f in frames.items() if n in used}

atlas, meta = old.pack(frames)
atlas.save(os.path.join(TDIR, 'atlas.webp'), 'WEBP', quality=92, alpha_quality=100, method=6)
data = json.dumps(dict(frames=meta, standH=old.STAND_H, atlas=[atlas.width, atlas.height], cell=472, anims=anims), ensure_ascii=False)
open(os.path.join(TDIR, 'meta.json'), 'w').write(data)
open(os.path.join(TDIR, 'meta.js'), 'w').write('(window.__SPRITES__=window.__SPRITES__||{}).tiger={meta:' + data + '};')

# Sprite-Definition hartcodieren (Werte aus dem Export, neue Animationen)
defn = dict(anims=anims, fist=[108, -122], height=190, fightScale=.85, rs=1.12,
            fullAnims=['win', 'defeat'], profileAnim='win', lie=['t_down_04', 't_down_05'],
            pose={'win': {'sc': .9}, 'defeat': {'sc': .75}})
state_path = os.path.join(ROOT, 'tools', 'generated-chars.json')
state = json.load(open(state_path)) if os.path.exists(state_path) else {}
state['tiger'] = dict(character=(state.get('tiger') or {}).get('character'), spriteDef=defn)
json.dump(state, open(state_path, 'w'), ensure_ascii=False, indent=2)
chars = {k: v['character'] for k, v in state.items() if v.get('character')}
defs = {k: v['spriteDef'] for k, v in state.items() if v.get('spriteDef')}
js = ('// GENERIERT von tools/import-character-export.mjs / tools/import-tiger-new-sheets.py - NICHT von Hand bearbeiten.\n'
      'export const GENERATED_CHARS=' + json.dumps(chars, ensure_ascii=False, indent=2) + ';\n'
      'export const GENERATED_SPRITE_DEFS=' + json.dumps(defs, ensure_ascii=False, indent=2) + ';\n')
open(os.path.join(ROOT, 'src', 'core', 'generatedChars.js'), 'w').write(js)

old.note(f'Atlas {atlas.width}x{atlas.height}: {len(meta)} Frames, {len(anims)} Animationen')
old.note('src/core/generatedChars.js aktualisiert (tiger)')
open(os.path.join(SRC, '_bericht.txt'), 'w', encoding='utf-8').write('\n'.join(old.report) + '\n')
