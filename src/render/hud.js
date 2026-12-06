import { drawFight, drawKO, drawCount, drawLine, glitchFk } from './titlefx.js';
import{CHARACTERS}from'../core/characters.js';
import{EFFECT,METER,ROUND,SPAM,STAMINA}from'../core/config.js';


import{F_DISP,F_TECH,F_UI,NEON_MINT}from'./fonts.js';

import{drawPortrait}from'./sprites.js';
import{THEMES}from'./stage.js';
// Kristall-HUD (Canvas 2D, 960x540 logisch): Eis-Blau, Violett und Lavendel, weiche Glanzkanten, Facetten statt Gold/Rot.
//  - Keine Textumrandungen und keine Rahmen/Ringe um die Ausrufe (ROUND, FIGHT, K.O. ...), dafür dezenter Glow
//  - Lebensbalken und Hyper-Meter mit Kristall-Facetten und wanderndem Glanzlicht
//  - Timer als feiner Ring, Combo-Zähler klein und klar
export const SERIF = F_DISP,
  PI2 = Math.PI * 2;
export const NEON_PUR = "#a06bff";
// Kristall-Farben: ICE = Kante/Haarlinie, ICE_HI = Lichtpunkt, ICE_DIM = abgedunkelte Linien, CRYS = Edelstein-Violett
export const ICE = "#b9c4ff",
  ICE_HI = "#eaf6ff",
  ICE_DIM = "#4a4c9a",
  CRYS = "#7b6bff";
// a = Kante/Glow, b = tiefer Verlauf, hi = Lichtpunkt, d = dunkle Tönung
export const HPAL = [
  { a: "#6fe3ff", b: "#2f6bff", hi: "#ffffff", d: "#0a1233", glow: "#6fe3ff", kan: "" },
  { a: "#c28bff", b: "#6a3bff", hi: "#ffffff", d: "#1a0c3a", glow: "#b46bff", kan: "" },
];
export const RANKS = [
  [20, "UNREAL!!!"],
  [16, "SAVAGE!!"],
  [13, "BRUTAL!"],
  [10, "AWESOME!"],
  [7, "EXCELLENT!"],
  [5, "GREAT!"],
  [3, "GOOD!"],
];
export const comboCol = (h) =>
  h >= 16
    ? ["#e6d4ff", "#a06bff"]
    : h >= 10
      ? ["#d4e4ff", "#7fa0ff"]
      : h >= 5
        ? ["#cdf6ff", "#7fe8ff"]
        : ["#ffffff", "#9fe8ff"];
export const KAN = ["", "I", "II", "III"];
export const easeOutBack = (u) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
};
export const hclamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hpath = (g, pts) => {
  g.beginPath();
  pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
};
// Button-Palette „Farbe A“ (ungerade Knöpfe, vorher Türkis): Quelle ist das CSS (:root --btn-a-rgb / --btn-a-light / --btn-a-hue in styles/main.css),
// damit DOM- und Canvas-Knöpfe immer dieselbe Farbe haben. Ohne DOM (Tests) oder vor dem Laden des Stylesheets gelten die Standardwerte.
let _btnA = null;
const btnA = () => {
  if (_btnA) return _btnA;
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      const cs = getComputedStyle(document.documentElement), rd = n => cs.getPropertyValue(n).trim();
      const gz = rd('--btn-a-rgb'), gl = rd('--btn-a-light'), GH = parseFloat(rd('--btn-a-hue'));
      if (gz && gl && isFinite(GH)) return (_btnA = { gz, gl, GH });
    }
  } catch (e) { /* Standardwerte */ }
  return { gz: '52,104,255', gl: '170,196,255', GH: 224 };
};
// Laserfarbe (RGB) zu einer Knopffarbe: violette/lila Töne -> Violett wie die geraden Startmenü-Knöpfe, alles andere -> Eis-Blau
const laserOf = c => {
  if (Array.isArray(c)) return c;
  const m = /^#([0-9a-f]{6})$/i.exec(String(c || ''));
  if (m) {
    const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255,
      mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d > .12) {
      let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h = (h * 60 + 360) % 360;
      if (h >= 245 && h <= 320) return [166, 137, 255];
    }
  }
  return [85, 220, 255];
};
export const para = (g, x, y, w, h, sk) => {
  g.beginPath();
  g.moveTo(x + sk, y);
  g.lineTo(x + sk + w, y);
  g.lineTo(x + w, y + h);
  g.lineTo(x, y + h);
  g.closePath();
};
export const dia = (g, x, y, r) => {
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r, y);
  g.closePath();
};
export const hn = (k) => {
  const s = Math.sin(k * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}; // deterministisches Rauschen
// Geometrie der Lebensbalken (lokal für P1, P2 wird gespiegelt)
export const HB = { x: 94, y: 30, w: 300, h: 9, sk: 8 };
export class Hud {
  constructor(W, H) {
    this.W = W;
    this.H = H;
    this.lag = [1, 1];
    this.hold = [0, 0];
    this.prev = [1, 1];
    this.hitFlash = [0, 0];
    this.pop = [0, 0];
    this.prevHits = [0, 0];
    this.wave = null;
    this.backdrop = null;
    this.backdropCtx = null;
    this.backdropW = 0;
    this.backdropH = 0;
  }
  // Erstellt eine Momentaufnahme der bereits gezeichneten Szene. Darauf kann die UI
  // einen echten Hintergrund-Blur zeichnen; die großen Konsolen rufen das bewusst nicht auf.
  captureBackdrop(g) {
    const src = g && g.canvas;
    if (!src || typeof document === 'undefined') return;
    if (!this.backdrop) this.backdrop = document.createElement('canvas');
    const tw = Math.max(1, Math.round(src.width / 2)), th = Math.max(1, Math.round(src.height / 2));   // halbe Auflösung: Momentaufnahme + späterer Blur werden ~4x billiger; der Blur auf den Gläsern schluckt den Unterschied (INP)
    if (this.backdrop.width !== tw || this.backdrop.height !== th) {
      this.backdrop.width = tw; this.backdrop.height = th;
      this.backdropCtx = this.backdrop.getContext('2d');
    }
    const c = this.backdropCtx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, tw, th); c.imageSmoothingEnabled = true; c.drawImage(src, 0, 0, tw, th);
    this.backdropW = this.W; this.backdropH = this.H; this.backdropAt = Date.now();
  }
  backdropBlur(g, x, y, w, h, corner, flip = false, amount = 9, pathFn = null, sat = 1.3) {
    if (!this.backdrop || !this.backdropCtx) return;
    // Nur den Ausschnitt (plus Blur-Rand) weichzeichnen statt das ganze Bild: sonst läuft der Filter bei jedem Panel/Knopf über die volle Fläche (sehr teuer)
    const m = Math.ceil(amount * 3), BW = this.backdropW, BH = this.backdropH, k = this.backdrop.width / BW;
    const bx = Math.max(0, Math.floor(x - m)), by = Math.max(0, Math.floor(y - m)),
      bw = Math.min(BW, Math.ceil(x + w + m)) - bx, bh = Math.min(BH, Math.ceil(y + h + m)) - by;
    if (bw <= 0 || bh <= 0) return;
    g.save();
    if (pathFn) pathFn(); else this.kChamfer(g, x, y, w, h, corner, flip);
    g.clip();
    const tr = g.getTransform ? g.getTransform() : null;
    const SS = tr && tr.b === 0 && tr.c === 0 && tr.a > 0 ? tr.a : 0;
    if (SS && typeof document !== 'undefined') {
      // Blur nur in halber Zielauflösung rechnen und danach glatt hochskalieren: Filterkosten ~1/4, durch den Blur praktisch gleich aussehend (INP)
      if (!this._bbt) this._bbt = document.createElement('canvas');
      const tw = Math.max(1, Math.ceil(bw * SS / 2)), th = Math.max(1, Math.ceil(bh * SS / 2));
      if (this._bbt.width !== tw || this._bbt.height !== th) { this._bbt.width = tw; this._bbt.height = th; }
      const tc = this._bbt.getContext('2d');
      tc.setTransform(1, 0, 0, 1, 0, 0);
      tc.globalAlpha = 1; tc.imageSmoothingEnabled = true;
      tc.clearRect(0, 0, tw, th);
      tc.filter = `blur(${amount * SS / 2}px) saturate(${sat})`;
      tc.drawImage(this.backdrop, bx * k, by * k, bw * k, bh * k, 0, 0, tw, th);
      tc.filter = 'none';
      g.globalAlpha = .92;
      g.drawImage(this._bbt, bx, by, bw, bh);
    } else {
      g.filter = `blur(${amount}px) saturate(${sat})`;
      g.globalAlpha = .92;
      g.drawImage(this.backdrop, bx * k, by * k, bw * k, bh * k, bx, by, bw, bh);
    }
    g.restore();
    g.filter = 'none';
  }
  // ---------- Text ----------
  fancy(
    g,
    s,
    x,
    y,
    size,
    grad,
    align = "center",
    glow,
    t = 0,
    italic = false,
    bare = false,
    weight = 600,
    sp = 0,
  ) {
    g.save();
    g.font = `${italic ? "italic " : ""}${weight} ${size}px ${this._fam || SERIF}`;
    g.textAlign = align;
    g.lineJoin = "round";
    if ("letterSpacing" in g) g.letterSpacing = sp + "px";
    const f = g.createLinearGradient(0, y - size * 0.85, 0, y + size * 0.1);
    f.addColorStop(0, grad[0]);
    f.addColorStop(1, grad[1]);
    // Kristall: keine Umrandung um die Schrift, nur weicher Glow
    if (glow) {
      g.shadowColor = glow;
      g.shadowBlur = size * 0.45;
      g.fillStyle = f;
      g.fillText(s, x, y);
      g.shadowBlur = size * 0.8;
      g.globalAlpha = 0.35;
      g.fillText(s, x, y);
    } else {
      g.fillStyle = f;
      g.fillText(s, x, y);
    }
    g.restore();
  }
  // Mit starkem Chroma-Split + Glow (nur Banner/Combo-Zahl)
  big(
    g,
    s,
    x,
    y,
    size,
    grad,
    align,
    glow,
    t,
    italic,
    chroma = 0,
    weight = 600,
    sp = 0,
  ) {
    chroma *= 0.4; // Kristall: nur ein Hauch Lichtbrechung
    if (chroma) {
      g.save();
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.35;
      // drei Chroma-Layer für stärkeren Glitch-Effekt
      this.fancy(
        g,
        s,
        x - chroma * 1.5,
        y,
        size,
        ["#b98bff", "#b98bff"],
        align,
        null,
        t,
        italic,
        true,
        weight,
        sp,
      );
      this.fancy(
        g,
        s,
        x + chroma * 1.5,
        y,
        size,
        ["#7fe8ff", "#7fe8ff"],
        align,
        null,
        t,
        italic,
        true,
        weight,
        sp,
      );
      this.fancy(
        g,
        s,
        x,
        y - chroma * 0.7,
        size,
        ["#9b7bff", "#9b7bff"],
        align,
        null,
        t,
        italic,
        true,
        weight,
        sp,
      );
      g.restore();
    }
    this.fancy(
      g,
      s,
      x,
      y,
      size,
      grad,
      align,
      glow,
      t,
      italic,
      false,
      weight,
      sp,
    );
  }
  // Flashy-Text: Buchstaben wippen, Chroma-Split pulsiert, ein Glanzlicht wandert durch die Schrift, Funkeln drumherum
  glitz(g, s, x, y, size, pal, t, align = "center", sp = 3, seed = 1) {
    g.save();
    g.font = `600 ${size}px ${this._fam || SERIF}`;
    g.textAlign = "left";
    g.lineJoin = "round";
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    const chars = [...s],
      ws = chars.map((c) => {
        const m = g.measureText(c);
        return (m ? m.width : size * 0.55) + sp;
      }),
      total = ws.reduce((a, b) => a + b, 0) - sp,
      x0 = align === "center" ? x - total / 2 : align === "right" ? x - total : x,
      sweep = ((t * 0.022) % 2.2) - 0.6,
      grad = g.createLinearGradient(0, y - size * 0.85, 0, y + size * 0.1);
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(1, pal[1]);
    let cx = x0;
    chars.forEach((c, i) => {
      const yy = y + Math.sin(t * 0.12 + i * 0.7) * size * 0.035,
        off = 0.5 + 1 * (0.5 + 0.5 * Math.sin(t * 0.22 + i * 0.9));
      g.shadowBlur = 0;
      g.save();
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 0.3;
      g.fillStyle = "#b98bff";
      g.fillText(c, cx - off, yy);
      g.fillStyle = "#7fe8ff";
      g.fillText(c, cx + off, yy);
      g.restore();
      g.shadowColor = pal[1];
      g.shadowBlur = size * (0.3 + 0.15 * Math.sin(t * 0.2 + i));
      g.fillStyle = grad;
      g.fillText(c, cx, yy);
      const rel = (cx + ws[i] / 2 - x0) / Math.max(1, total),
        b = Math.max(0, 1 - Math.abs(rel - sweep) / 0.16);
      if (b > 0) {
        g.shadowBlur = 0;
        g.save();
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = b * 0.9;
        g.fillStyle = "#fff";
        g.fillText(c, cx, yy);
        g.restore();
      }
      cx += ws[i];
    });
    g.restore();
    this.sparks(g, x0 + total / 2, y - size * 0.32, total / 2 + size * 0.4, size * 0.55, t, Math.max(4, Math.round(total / 40)), seed);
  }
  // Funkelnde Vierzack-Sterne, die an wechselnden Stellen auf- und abblenden
  sparks(g, cx, cy, rx, ry, t, n, seed = 1, col = "#ffffff") {
    g.save();
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = col;
    g.fillStyle = "#fff";
    g.lineWidth = 1;
    g.shadowColor = col;
    g.shadowBlur = 6;
    for (let k = 0; k < n; k++) {
      const cyc = 46 + hn(seed * 7 + k) * 40,
        tt = t + hn(seed + k * 3.1) * cyc,
        u = (tt % cyc) / cyc,
        slot = Math.floor(tt / cyc),
        px = cx + (hn(seed * 13.7 + k * 5.3 + slot * 1.7) * 2 - 1) * rx,
        py = cy + (hn(seed * 3.3 + k * 8.1 + slot * 2.9) * 2 - 1) * ry,
        a = Math.sin(u * Math.PI),
        r = (3 + hn(k + seed) * 5) * a;
      g.globalAlpha = a;
      g.beginPath();
      g.moveTo(px - r * 2, py);
      g.lineTo(px + r * 2, py);
      g.moveTo(px, py - r * 2);
      g.lineTo(px, py + r * 2);
      g.stroke();
      g.beginPath();
      g.arc(px, py, r * 0.3, 0, PI2);
      g.fill();
    }
    g.restore();
  }
  txt(g, s, x, y, size, col, align = "center", glow) {
    const o = this._fam;
    if (!o) this._fam = F_UI;
    this.fancy(g, s, x, y, size, [col, col], align, glow, 0, false, false, 600);
    this._fam = o;
  }
  // ---------- Kristall-Bausteine für Menüs (gleiche Formensprache wie das Kampf-HUD) ----------
  // Haarlinie mit Raute an den Enden; fade = 'r' (läuft nach rechts aus) | 'l' | null
  kRule(g, x1, x2, y, col = ICE, fade = null, al = 1) {
    g.save();
    g.globalAlpha = al;
    const gr = g.createLinearGradient(x1, 0, x2, 0);
    gr.addColorStop(0, fade === "l" ? col + "00" : col);
    gr.addColorStop(1, fade === "r" ? col + "00" : col);
    g.strokeStyle = gr;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x1 + 5, y);
    g.lineTo(x2 - 5, y);
    g.stroke();
    g.fillStyle = col;
    if (fade !== "l") {
      dia(g, x1, y, 2.4);
      g.fill();
    }
    if (fade !== "r") {
      dia(g, x2, y, 2.4);
      g.fill();
    }
    g.restore();
  }
  // Abgeschrägtes Rechteck (Pfad)
  // flip = an der senkrechten Mittelachse des Rechtecks gespiegelt (Ecken oben rechts + unten links abgeschrägt)
  // Tansanit-Tönung der großen Glas-Paneele: tiefes Indigo-Blau mit violettem Schimmer (Pleochroismus: je nach Blickwinkel mal blauer, mal violetter),
  // dazu feine, helle Facettenbänder wie in einem geschliffenen Stein. Links↔rechts über die Bildbreite gespiegelt.
  // Füllt den aktuellen Pfad (x,y,w,h = dessen Umriss); Verlauf in Bildkoordinaten (0..W), damit linke und rechte Konsole Spiegelbilder sind.
  tanzanite(g, x, y, w, h, k = 1) {   // k < 1 nimmt Deckkraft aus der Tönung (Standard 1 = unverändert)
    g.save(); g.globalAlpha *= k;
    const W = this.W, H = this.H, A = .78;
    const base = g.createLinearGradient(0, 0, W, 0);
    [[0, '38,16,118'], [.09, '66,28,176'], [.2, '44,36,192'], [.31, '24,54,204'], [.42, '38,76,222'], [.5, '22,42,184'],
     [.58, '38,76,222'], [.69, '24,54,204'], [.8, '44,36,192'], [.91, '66,28,176'], [1, '38,16,118']]
      .forEach(([o, c]) => base.addColorStop(o, 'rgba(' + c + ',' + A + ')'));
    g.fillStyle = base; g.fill();
    g.save(); g.clip();
    // Vertikale Kristall-Tiefe (oben leichter Eisglanz, unten satter Edelstein-Schatten)
    const vdep = g.createLinearGradient(0, y, 0, y + h);
    vdep.addColorStop(0, 'rgba(185,220,255,.16)');
    vdep.addColorStop(.26, 'rgba(90,115,255,.04)');
    vdep.addColorStop(.78, 'rgba(12,10,58,.14)');
    vdep.addColorStop(1, 'rgba(6,8,42,.34)');
    g.fillStyle = vdep; g.fillRect(x, y, w, h);
    for (let m = 0; m < 2; m++) {   // m=1: Spiegelbild für die rechte Hälfte
      g.save();
      if (m) { g.translate(W, 0); g.scale(-1, 1); }
      const band = g.createLinearGradient(0, -H * .22, W * .5, H * 1.22);
      [[0, 'rgba(138,76,245,.34)'], [.18, 'rgba(54,108,255,.18)'], [.38, 'rgba(92,42,216,.32)'], [.56, 'rgba(16,28,136,.26)'],
       [.75, 'rgba(64,132,255,.18)'], [1, 'rgba(116,52,226,.28)']].forEach(([o, c]) => band.addColorStop(o, c));
      g.fillStyle = band; g.fillRect(0, 0, W * .5, H);
      // Zwei versetzte interne Kristall-Kaustiken (Saphir-Cyan + Tansanit-Violett)
      const bl = g.createRadialGradient(W * .20, H * .30, 0, W * .20, H * .30, H * .58);
      bl.addColorStop(0, 'rgba(110,165,255,.26)'); bl.addColorStop(.52, 'rgba(84,78,240,.11)'); bl.addColorStop(1, 'rgba(80,70,230,0)');
      g.fillStyle = bl; g.fillRect(0, 0, W * .5, H);
      const uv = g.createRadialGradient(W * .38, H * .72, 0, W * .38, H * .72, H * .48);
      uv.addColorStop(0, 'rgba(162,96,255,.22)'); uv.addColorStop(.55, 'rgba(96,52,220,.08)'); uv.addColorStop(1, 'rgba(80,40,200,0)');
      g.fillStyle = uv; g.fillRect(0, 0, W * .5, H);
      // Geschliffene Edelstein-Facetten mit weichem Verlauf (statt harter Streifen)
      const f1 = g.createLinearGradient(W * .04, 0, W * .18, H);
      f1.addColorStop(0, 'rgba(220,235,255,.10)'); f1.addColorStop(.5, 'rgba(170,185,255,.04)'); f1.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = f1;
      g.beginPath(); g.moveTo(W * .04, 0); g.lineTo(W * .18, 0); g.lineTo(W * .03, H); g.lineTo(-W * .09, H); g.closePath(); g.fill();
      const f2 = g.createLinearGradient(W * .29, 0, W * .37, H);
      f2.addColorStop(0, 'rgba(165,228,255,.085)'); f2.addColorStop(.55, 'rgba(160,170,255,.03)'); f2.addColorStop(1, 'rgba(140,120,255,0)');
      g.fillStyle = f2;
      g.beginPath(); g.moveTo(W * .30, 0); g.lineTo(W * .36, 0); g.lineTo(W * .24, H); g.lineTo(W * .18, H); g.closePath(); g.fill();
      g.fillStyle = 'rgba(6,6,42,.20)';
      g.beginPath(); g.moveTo(W * .43, 0); g.lineTo(W * .5, 0); g.lineTo(W * .5, H); g.lineTo(W * .35, H); g.closePath(); g.fill();
      g.restore();
    }
    g.restore();
    g.restore();
  }
  sapphire(g, x, y, w, h, k = 1) { this.tanzanite(g, x, y, w, h, k); }   // alter Name bleibt als Alias, damit alle Aufrufer (select.js, lootui.js) weiter funktionieren
  // Edelstein-Schliffkante für Saphir-/Tansanit-Glaskarten (einheitlich für Auswahlmenü, Shop/Vault, Story-Händler, Slots):
  // feiner diagonaler Glasglanz, obere Lichtkante, geschliffener Außenrand, innere Haarlinie + 45°-Fasen-Glanzlichter.
  crystalEdge(g, x, y, w, h, c = 16, col = '#7fe8ff', o = {}) {
    const { sheen = true, inner = true, bevel = true, outer = true, rimAlpha = 1 } = o;
    g.save();
    if (sheen) {
      g.save(); this.kChamfer(g, x, y, w, h, c); g.clip();
      const sh = g.createLinearGradient(x, y, x + w, y + h * .7);
      sh.addColorStop(0, 'rgba(225,242,255,.22)'); sh.addColorStop(.18, 'rgba(255,255,255,.04)'); sh.addColorStop(.52, 'rgba(255,255,255,0)');
      sh.addColorStop(.84, 'rgba(170,130,255,.05)'); sh.addColorStop(1, 'rgba(140,225,255,.14)');
      g.fillStyle = sh; g.fillRect(x, y, w, h);
      // Feiner oberer Lichtreflex entlang der Glas-Oberkante
      const topG = g.createLinearGradient(x + c, 0, x + w - c, 0);
      topG.addColorStop(0, 'rgba(255,255,255,0)'); topG.addColorStop(.2, 'rgba(230,248,255,.52)');
      topG.addColorStop(.5, 'rgba(180,242,255,.68)'); topG.addColorStop(.8, 'rgba(215,195,255,.45)'); topG.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = topG; g.fillRect(x + c, y + .6, Math.max(0, w - c * 2), 1.3);
      g.restore();
    }
    if (outer) {
      const og = g.createLinearGradient(x, y, x + w, y + h);
      og.addColorStop(0, `rgba(220,244,255,${.62 * rimAlpha})`);
      og.addColorStop(.35, `rgba(148,185,255,${.36 * rimAlpha})`);
      og.addColorStop(.7, `rgba(166,125,255,${.40 * rimAlpha})`);
      og.addColorStop(1, `rgba(127,232,255,${.58 * rimAlpha})`);
      this.kChamfer(g, x + .5, y + .5, w - 1, h - 1, c);
      g.strokeStyle = og; g.lineWidth = 1.1; g.stroke();
    }
    if (inner && w > 28 && h > 24) {
      const pad = Math.min(6, Math.max(4, Math.round(c * .32))), ic = Math.max(4, c - pad * .7);
      this.kChamfer(g, x + pad, y + pad, w - pad * 2, h - pad * 2, ic);
      g.strokeStyle = col.length === 7 ? col + '5c' : col; g.lineWidth = .85; g.stroke();
    }
    // Präzisions-Glanzlichter auf den vier 45°-Fasen (wie geschliffener Saphir)
    if (false && bevel && c >= 8) {   // entfernt: die einzelnen Glanzstriche auf den Eckfasen wirkten wie verlorene Striche
      g.lineCap = 'round'; g.lineWidth = 1.35;
      const b1 = Math.min(c * .78, 14);
      g.strokeStyle = `rgba(235,250,255,${.72 * rimAlpha})`;
      g.beginPath();
      g.moveTo(x + .8, y + b1); g.lineTo(x + b1, y + .8);
      g.moveTo(x + w - b1, y + .8); g.lineTo(x + w - .8, y + b1);
      g.stroke();
      g.strokeStyle = `rgba(148,236,255,${.52 * rimAlpha})`;
      g.beginPath();
      g.moveTo(x + .8, y + h - b1); g.lineTo(x + b1, y + h - .8);
      g.moveTo(x + w - b1, y + h - .8); g.lineTo(x + w - .8, y + h - b1);
      g.stroke();
    }
    g.restore();
  }
  kChamfer(g, x, y, w, h, c = 10, flip = false) {
    // Alle vier Ecken abgeschnitten (Oktagon) – global für alle Glaspaneele und Karten. flip bleibt aus Kompatibilitätsgründen erhalten.
    g.beginPath();
    g.moveTo(x + c, y);
    g.lineTo(x + w - c, y);
    g.lineTo(x + w, y + c);
    g.lineTo(x + w, y + h - c);
    g.lineTo(x + w - c, y + h);
    g.lineTo(x + c, y + h);
    g.lineTo(x, y + h - c);
    g.lineTo(x, y + c);
    g.closePath();
  }
  // Schräge Platte (Knöpfe, Reiter, Umschalter): on = aktiv (Farbe + Glanz), sonst dunkle Mulde mit Haarlinie
  // Knopf im „Laser-Glas“-Look der Startseite (gleiche Formensprache wie `#start .modes button` in styles/main.css, V5):
  // durchscheinendes Glas im Parallelogramm, helle Kante, Laserlinie oben, Leuchten in Eis-Blau (cyan) oder Violett.
  // o.col: Farbton wählt nur die Laserfarbe (violette Töne -> violett, sonst cyan); o.on = aktiv/hover (heller, weiße Kante); o.al = Deckkraft.
  // Knopf-Rechtecke dieses Frames (für den Hover-Rahmen) und Hover-Test: das Hover-Rechteck (hov.want) liegt auf diesem Knopf
  kReg(x, y, w, h) { (this._kb || (this._kb = [])).push({ x, y, w, h }); }
  kHot(x, y, w, h) {
    const r = this._hot; if (!r) return false;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    return cx >= x && cx <= x + w && cy >= y && cy <= y + h && r.w * r.h <= w * h * 1.6;
  }
  // ===== Knopf = 1:1 der Startmenü-Knopf (`#start .modes button`, styles/main.css V5/V7/V8/V9) =====
  // Form: Parallelogramm (Schräge = 12 px bei 58 px Höhe, d. h. 20,7 % der Höhe). Alle Knöpfe zeigen in dieselbe Richtung (Spitze unten links), nur o.flip spiegelt (rechte Gruppe der oberen Leiste).
  // Farben: ungerade = Palette „Farbe A“ (Blau, siehe btnA) / gerade violett 150,105,255 (o.col wählt nur cyan oder violett).
  // Ruhe: Glas (backdrop blur 9 + saturate 1.65), Glanz-Verlauf (::before), Kante nur oben/unten (die Schrägen sind per clip-path beschnitten), Rand pulsiert 55 -> 95 %
  //       (demoGlowBox, 2,64 s), Innenleuchten, Laserlinie oben (laserGlassSweep, 2,2 s), Text mit Leuchten (demoGlowText).
  // .on: hellere Fläche, weiße Kante, stärkeres Innenleuchten (demoGlowBoxOn).
  // Hover: der Knopf „zündet“ (hoverIgnite 0,45 s: Intensität 0 -> 2,1 -> 1,15, danach Atmen 1,15 <-> 1,5): helle Kernfläche + Innenschein + Text-Bloom.
  // Außenschein gibt es wie im Original nicht (clip-path schneidet ihn ab). Gibt Zustand für die Beschriftung zurück.
  kPlate(g, x, y, w, h, o = {}) {
    this.kReg(x, y, w, h);
    const { col = ICE, on = false, al = 1, blur = true } = o;
    const L = laserOf(o.laser || col), alt = L[0] === 166, mir = !!o.flip,   // alt = Farbe (violett), mir = Form: nur die rechte Gruppe (Start/Shop/Booster/Coins) ist gespiegelt, alle anderen Knöpfe zeigen gleich (greifen ineinander)
      A = btnA(), gz = alt ? '150,105,255' : A.gz, gl = alt ? '222,205,255' : A.gl, GH = alt ? 262 : A.GH,
      sk = Math.max(3, Math.round(h * 0.207)),
      hv = o.hot !== undefined ? o.hot : this.kHot(x, y, w, h),
      sc = (g.getTransform && g.getTransform().a) || 1,   // shadowBlur zählt in Gerätepixeln -> mit dem Canvas-Maßstab skalieren
      now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000,
      pz = (per, off = 0) => { const ph = ((((now - off) % per) + per) % per) / per, u = ph < .5 ? ph * 2 : (1 - ph) * 2; return u * u * (3 - 2 * u); },   // ease-in-out hin und zurück
      pb = pz(2.64), ls = pz(2.2),
      poly = (ix = 0, iy = 0) => {
        if (mir) { g.moveTo(x + ix, y + iy); g.lineTo(x + w - ix - sk, y + iy); g.lineTo(x + w - ix, y + h - iy); g.lineTo(x + ix + sk, y + h - iy); }
        else { g.moveTo(x + ix + sk, y + iy); g.lineTo(x + w - ix, y + iy); g.lineTo(x + w - ix - sk, y + h - iy); g.lineTo(x + ix, y + h - iy); }
        g.closePath();
      },
      path = (ix = 0, iy = 0) => { g.beginPath(); poly(ix, iy); },
      rr = (ix = 0) => { const q = 0; if (g.roundRect) g.roundRect(x + ix, y + ix, w - 2 * ix, h - 2 * ix, q); else g.rect(x + ix, y + ix, w - 2 * ix, h - 2 * ix); },   // Rechteck mit Radius 3 px (Rand/Innenschein des Originals)
      hsl = (l, a, sa = 100) => `hsla(${GH},${sa}%,${l}%,${a})`;
    // Hover-Zündung (Intensität gi)
    const key = Math.round(x) + ',' + Math.round(y), S = this._kh || (this._kh = new Map());
    let gi = 1;
    if (hv) {
      if (!S.has(key)) S.set(key, now);
      const t0 = S.get(key), el = now - t0;
      if (el < .45) { const u = el / .45; gi = u < .3 ? 2.1 * (1 - Math.pow(1 - u / .3, 2)) : 2.1 - .95 * ((u - .3) / .7); }
      else gi = 1.15 + .35 * pz(1.5, t0 + .45);
    } else S.delete(key);
    const ins = (rgb, a, bl) => {   // Innenleuchten (inset box-shadow): Schatten der Außenfläche, auf die Form beschnitten
      g.save(); path(); g.clip(); g.beginPath(); g.rect(x - 220, y - 220, w + 440, h + 440); rr();
      g.shadowColor = `rgba(${rgb},${a})`; g.shadowBlur = bl * sc; g.fillStyle = '#000'; g.fill('evenodd'); g.restore();
    };
    g.save(); g.globalAlpha = al;
    if (blur) this.backdropBlur(g, x, y, w, h, sk, false, 9, path, 1.65);
    g.globalAlpha = al;
    // Grundfläche: tiefes, geschliffenes Tansanit-/Saphirglas mit leichtem Lichtreflex
    path();
    const base = g.createLinearGradient(0, y, 0, y + h);
    if (on) {
      base.addColorStop(0, `rgba(${gl},.22)`);
      base.addColorStop(.42, `rgba(${gz},.18)`);
      base.addColorStop(1, 'rgba(14,18,56,.46)');
    } else {
      base.addColorStop(0, `rgba(${gl},.11)`);
      base.addColorStop(.46, 'rgba(34,46,112,.22)');
      base.addColorStop(1, 'rgba(10,12,42,.38)');
    }
    if (!o.nofill) { g.fillStyle = base; g.fill(); }   // o.nofill = Knopf ohne Hintergrundfläche (z. B. Item-Leiste)
    if (hv) {   // Hover: Farbfläche (linear) + heller radialer Kern (130 % x 150 %)
      g.save(); path(); g.clip();
      const lg = g.createLinearGradient(0, y, 0, y + h);
      lg.addColorStop(0, hsl(76, .58)); lg.addColorStop(.42, hsl(34, .92, 95)); lg.addColorStop(1, hsl(15, .96, 90));
      g.fillStyle = lg; g.fillRect(x, y, w, h);
      g.translate(x + w / 2, y + h / 2); g.scale(w * 1.32, h * 1.52);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, hsl(94, Math.min(1, .62 * gi))); rg.addColorStop(.34, hsl(70, Math.min(1, .48 * gi))); rg.addColorStop(.68, hsl(48, .3)); rg.addColorStop(1, hsl(32, .42));
      g.fillStyle = rg; g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    // Glanz (::before): 112°-Verlauf + senkrechter Kristallglanz, etwas eingerückt
    if (!o.nofill) {
    g.save(); path(3, 1.5); g.clip();
    const ang = 112 * Math.PI / 180, dx = Math.sin(ang), dy = -Math.cos(ang), len = Math.abs(w * dx) + Math.abs(h * dy), cx = x + w / 2, cy = y + h / 2;
    const sh = g.createLinearGradient(cx - dx * len / 2, cy - dy * len / 2, cx + dx * len / 2, cy + dy * len / 2);
    sh.addColorStop(0, `rgba(255,255,255,${on ? .38 : .32})`); sh.addColorStop(.18, 'rgba(255,255,255,0)'); sh.addColorStop(.67, 'rgba(255,255,255,0)'); sh.addColorStop(1, `rgba(${gl},${on ? .18 : .14})`);
    g.fillStyle = sh; g.fillRect(x, y, w, h);
    const sv = g.createLinearGradient(0, y, 0, y + h);
    sv.addColorStop(0, 'rgba(255,255,255,.18)'); sv.addColorStop(.42, 'rgba(255,255,255,0)'); sv.addColorStop(.82, 'rgba(9,14,29,.08)'); sv.addColorStop(1, `rgba(${gz},${on || hv ? .24 : .12})`);
    g.fillStyle = sv; g.fillRect(x, y, w, h);
    g.restore();
    }
    // Innenleuchten + Kante
    if (hv) {
      g.save(); path(); g.clip(); g.fillStyle = hsl(98, .98); g.fillRect(x, y, w, 1.2); g.restore();
      const hs = (l, a, bl) => { g.save(); path(); g.clip(); g.beginPath(); g.rect(x - 220, y - 220, w + 440, h + 440); rr(); g.shadowColor = hsl(l, a); g.shadowBlur = bl * sc; g.fillStyle = '#000'; g.fill('evenodd'); g.restore(); };
      hs(78, Math.min(1, .64 * gi), 16); hs(62, Math.min(1, .48 * gi), 44);
    } else if (on) {
      g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(x, y, w, 1.1); g.restore();
      ins(gz, .42 + .24 * pb, 32 + 14 * pb);
      g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x, y, w, h); g.restore();
    } else {
      g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,.68)'; g.fillRect(x, y, w, 1); g.restore();
      ins(gz, .22 + .22 * pb, 22 + 14 * pb);
    }
    // Präzise geschliffene Parallelogramm-Kante rundum (inklusive der Schrägen!)
    {
      const rim = g.createLinearGradient(x, y, x, y + h);
      if (hv) { rim.addColorStop(0, hsl(96, 1)); rim.addColorStop(.5, hsl(80, .95)); rim.addColorStop(1, hsl(90, .95)); }
      else if (on) { rim.addColorStop(0, `rgba(255,255,255,${.92 + .08 * pb})`); rim.addColorStop(.5, `rgba(${gl},${.85 + .15 * pb})`); rim.addColorStop(1, `rgba(${gz},${.88 + .12 * pb})`); }
      else { rim.addColorStop(0, `rgba(${gl},${.72 + .22 * pb})`); rim.addColorStop(.5, `rgba(${gz},${.52 + .34 * pb})`); rim.addColorStop(1, `rgba(${gz},${.64 + .28 * pb})`); }
      g.save(); path(.5, .5); g.strokeStyle = rim; g.lineWidth = hv ? 1.25 : on ? 1.05 : .85; g.stroke(); g.restore();
    }
    // Laserlinie oben (::after) mit sanft wanderndem Lichtpunkt + zarter Bodenreflex bei on/hover
    {
      const kh = Math.min(1, h / 58), lx = x + w * .08, lw = w * .84, ly = y + Math.max(1.8, 2.8 * kh + .4), th = Math.max(.9, 1.9 * kh);
      const sw = ((now * .42 + x * .002) % 1), rl = g.createLinearGradient(lx, 0, lx + lw, 0);
      rl.addColorStop(0, 'rgba(255,255,255,0)');
      rl.addColorStop(.16, 'rgba(255,255,255,.85)');
      rl.addColorStop(Math.max(.2, Math.min(.8, sw)), '#ffffff');
      rl.addColorStop(.84, `rgba(${gz},.92)`);
      rl.addColorStop(1, 'rgba(255,255,255,0)');
      g.save(); path(); g.clip();
      g.globalAlpha = al * (.6 + .38 * ls); g.fillStyle = rl; g.shadowColor = `rgb(${gz})`; g.shadowBlur = 10 * kh * sc; g.fillRect(lx, ly, lw, th);
      if (on || hv) {
        const bl = g.createLinearGradient(lx, 0, lx + lw, 0);
        bl.addColorStop(0, 'rgba(255,255,255,0)'); bl.addColorStop(.5, hv ? hsl(86, .95) : `rgba(${gl},.75)`); bl.addColorStop(1, 'rgba(255,255,255,0)');
        g.globalAlpha = al * (hv ? .9 : .65); g.fillStyle = bl; g.fillRect(lx, y + h - Math.max(1.6, 2.2 * kh), lw, Math.max(.8, 1.3 * kh));
      }
      g.restore();
    }
    g.restore();
    return { hv, gi, pb, gz, GH, alt, mir, sc, hsl };
  }
  // Knopf + Beschriftung wie `.mname` im Startmenü: Orbitron 700, Versalien, Laufweite .15em, Mint (NEON_MINT) mit pulsierendem Leuchten (demoGlowText); Hover: Text-Bloom
  kBtn(g, x, y, w, h, label, o = {}) {
    const { al = 1, dim = false } = o;
    const a = dim ? al * .64 : al;
    const hv = this.kHot(x, y, w, h);
    const st = this.kPlate(g, x, y, w, h, { ...o, al: a, hot: hv }), sk = Math.max(3, Math.round(h * 0.207)), sc = st.sc;
    let size = o.size || Math.round(h * 0.40);
    size = Math.min(size, Math.floor((w - sk * 2 - 12) / Math.max(1, label.length * (0.86 + 0.15))));
    size = Math.max(7, size);
    const sp = size * 0.15;
    g.save(); g.globalAlpha = a;
    this.fam(F_TECH, () => {
      g.font = `700 ${size}px ${F_TECH}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      if ('letterSpacing' in g) g.letterSpacing = sp + 'px';
      const cx = x + w / 2 + sp / 2, cy = y + h / 2 + size * 0.36, gz = st.gz, pb = st.pb, gi = st.gi;
      // Knackiger dunkler Kontrastschatten für gestochen scharfe Lesbarkeit auf jedem Hintergrund
      g.fillStyle = 'rgba(2,4,16,.88)'; g.shadowColor = 'rgba(0,0,12,.9)'; g.shadowBlur = 3 * sc; g.fillText(label, cx, cy + 1);
      g.fillStyle = st.hv ? '#e8fffb' : NEON_MINT;
      const lay = st.hv
        ? [[56, st.hsl(52, .52 * gi)], [30, st.hsl(62, .82 * gi)], [14, st.hsl(72, .95 * gi)], [6, st.hsl(88, 1)], [2, NEON_MINT]]
        : [[28 + 12 * pb, `rgba(${gz},${.35 + .30 * pb})`], [16 + 8 * pb, `rgba(${gz},${.65 + .30 * pb})`], [8 + 4 * pb, `rgba(${gz},${.95 + .05 * pb})`], [2.5, NEON_MINT]];
      for (const [bl, c] of lay) { g.shadowColor = c; g.shadowBlur = bl * sc; g.fillText(label, cx, cy); }
    });
    g.restore();
  }
  // Glitzerstaub: winzige, harte, kalte Lichtpunkte (Weiß, Eis-Blau, Stahl-Silber) – blitzen kurz auf und verlöschen, einige mit kleinem Kreuzglanz.
  // Bewusst ohne Pastell/Pink/Gold: wirkt wie Frost und Metallsplitter, nicht verspielt.
  dust(g, x, y, w, h, t, n, seed = 1) {
    if (w < 4) return;
    const C = ["#ffffff", "#dff4ff", "#9fd8ff", "#b9c4e0"];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.globalCompositeOperation = "lighter";
    for (let k = 0; k < n; k++) {
      const cyc = 26 + hn(seed * 5.1 + k) * 70,
        tt = t + hn(seed + k * 2.7) * cyc,
        u = (tt % cyc) / cyc,
        slot = Math.floor(tt / cyc),
        a = Math.pow(Math.sin(u * Math.PI), 4),
        px = x + hn(seed * 9.3 + k * 4.1 + slot * 1.9) * w,
        py = y + hn(seed * 2.9 + k * 7.7 + slot * 3.3) * h,
        r = 0.5 + hn(k * 1.3 + seed + slot) * 0.9;
      if (a < 0.04) continue;
      g.globalAlpha = a;
      g.fillStyle = C[(k + slot) % 4];
      g.fillRect(px - r, py - r, r * 2, r * 2);
      if (hn(k * 3.7 + slot * 1.1 + seed) < 0.3) {
        g.strokeStyle = g.fillStyle;
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(px - r * 3.2, py);
        g.lineTo(px + r * 3.2, py);
        g.moveTo(px, py - r * 3.2);
        g.lineTo(px, py + r * 3.2);
        g.stroke();
      }
    }
    g.restore();
  }
  // Wertebalken in edler Saphirglas-Optik (eingelassene Glasröhre, schräge Energie-Segmente, mehrstufige Leuchtfüllung, strahlende Spitze)
  kBar(g, x, y, w, h, v, col, t = 0, sk = 5) {
    v=hclamp(v,0,1);const fk=glitchFk(),ga=Math.min(1,.72+fk*.3),fw=w*v;g.save();
    // 1) Eingelassene dunkle Glas-Rinne
    para(g,x,y,w,h,sk);
    const bg=g.createLinearGradient(0,y,0,y+h);bg.addColorStop(0,'rgba(4,6,22,.92)');bg.addColorStop(.5,'rgba(10,14,38,.86)');bg.addColorStop(1,'rgba(16,14,48,.88)');
    g.fillStyle=bg;g.fill();
    // Subtiler Hintergrund-Messraster in der leeren Röhre
    g.save();para(g,x+1,y+1,w-2,h-2,Math.max(1,sk-1));g.clip();
    g.strokeStyle='rgba(140,185,255,.10)';g.lineWidth=1;
    const step=Math.max(10,w/10);
    for(let xx=x+step;xx<x+w;xx+=step){g.beginPath();g.moveTo(xx,y+h);g.lineTo(xx+sk,y);g.stroke()}
    // 2) Leuchtende Kristall-Füllung (Lila-Charakter-Eisweiß-Verlauf)
    if(fw>1){
      const fg=g.createLinearGradient(x,y,x+Math.max(fw,24),y);
      fg.addColorStop(0,'rgba(138,88,255,.78)');fg.addColorStop(.28,col+'cc');fg.addColorStop(.78,col);fg.addColorStop(.95,'#dffbff');fg.addColorStop(1,'#ffffff');
      g.fillStyle=fg;g.fillRect(x,y,fw,h);
      // Oberer Flüssigglas-Glanz + untere Tiefe
      const shine=g.createLinearGradient(0,y,0,y+h);
      shine.addColorStop(0,'rgba(255,255,255,.72)');shine.addColorStop(.38,'rgba(255,255,255,.18)');shine.addColorStop(.52,'rgba(255,255,255,0)');shine.addColorStop(1,'rgba(4,2,18,.34)');
      g.fillStyle=shine;g.fillRect(x,y,fw,h);
      if(ga<1){g.fillStyle=`rgba(0,0,12,${(1-ga)*.42})`;g.fillRect(x,y,fw,h)}
      if(fk>.95){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(.4,(fk-.95)*2);g.fillStyle=fg;g.fillRect(x,y,fw,h);g.restore()}
      // Durchlaufender diagonaler Laser-Glanz
      const sx=x+((t*1.25+x*.04)%(Math.max(1,fw+42)))-21;
      const gl=g.createLinearGradient(sx-10,0,sx+10,0);gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(.5,'rgba(255,255,255,.68)');gl.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=gl;g.beginPath();g.moveTo(sx-10+sk,y);g.lineTo(sx+10+sk,y);g.lineTo(sx+10,y+h);g.lineTo(sx-10,y+h);g.closePath();g.fill();
      // Schräge Energie-Segmente (parallel zur Balken-Neigung!)
      g.strokeStyle='rgba(4,6,22,.42)';g.lineWidth=1.1;
      for(let xx=x+step;xx<x+fw-2;xx+=step){g.beginPath();g.moveTo(xx,y+h);g.lineTo(xx+sk,y);g.stroke()}
      // Strahlende Plasma-Spitze am Balkenende
      g.save();g.globalCompositeOperation='lighter';g.fillStyle='#ffffff';
      g.beginPath();g.moveTo(x+fw-2.5+sk*.35,y);g.lineTo(x+fw+1+sk*.35,y);g.lineTo(x+fw-1,y+h);g.lineTo(x+fw-3.5,y+h);g.closePath();g.fill();g.restore()}
    g.restore();
    // 3) Doppelter Kristall-Rahmen (Lila-Blau-Gradient außen + feine obere Lichtkante)
    const rim=g.createLinearGradient(x,y,x+w,y);
    rim.addColorStop(0,'rgba(176,108,255,.72)');rim.addColorStop(.5,'rgba(145,220,255,.82)');rim.addColorStop(1,col+'cc');
    g.save();if(fw>2){g.shadowColor=col;g.shadowBlur=7*(.5+fk*.5)}g.strokeStyle=rim;g.lineWidth=1;para(g,x,y,w,h,sk);g.stroke();g.restore();
    // Feine weiße Glanzkante entlang der Oberkante
    g.strokeStyle='rgba(235,250,255,.45)';g.lineWidth=.7;g.beginPath();g.moveTo(x+sk+2,y+.6);g.lineTo(x+w-2,y+.6);g.stroke();
    g.restore();
  }
  // Untertitel mit auslaufenden Haarlinien und Rauten links/rechts (wie „ROUND 1“ im HUD)
  kSub(g, s, cx, y, size, col, sp = 4, t = 0, glow = null) {
    const tw = s.length * (size * 0.56 + sp);
    this.lab(g, s, cx + sp / 2, y, size, col, "center", sp, glow, "700");
    const gap = tw / 2 + 16;
    // entfernt: Haarlinien mit Rauten links/rechts neben der Überschrift (kRule)
  }
  // Text in anderer Schrift (z. B. F_TECH für Logo/Ziffern)
  fam(f, fn) {
    const o = this._fam;
    this._fam = f;
    try {
      fn();
    } finally {
      this._fam = o;
    }
  }
  lab(
    g,
    s,
    x,
    y,
    size,
    col,
    align = "left",
    sp = 1.5,
    glow = null,
    weight = "500",
  ) {
    // Glow-Texte als Sprite cachen (INP): das shadowBlur-gefüllte FillText ist teuer und wird sonst jeden Frame neu gerendert
    const tr = glow && g.getTransform ? g.getTransform() : null;
    if (tr && tr.b === 0 && tr.c === 0 && tr.a > 0 && g.textBaseline === "alphabetic" && typeof document !== "undefined" && (!document.fonts || document.fonts.status === "loaded")) {
      const SS = Math.round(tr.a * 2) / 2, fam = this._fam || F_UI;
      const key = [s, size, col, glow, sp, weight, fam, SS].join("|");
      if (!this._labSpc) this._labSpc = new Map();
      let spr = this._labSpc.get(key);
      try {
      if (!spr) {
        const blur = size * 0.8, pad = Math.ceil(blur) + 3;
        g.save();
        g.font = `${weight} ${size}px ${fam}`;
        if ("letterSpacing" in g) g.letterSpacing = sp + "px";
        const twd = g.measureText(s).width;
        g.restore();
        const baseY = pad + Math.ceil(size * 1.05), Wpx = Math.ceil(twd) + pad * 2, Hpx = baseY + Math.ceil(size * 0.5) + pad;
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.ceil(Wpx * SS)); cv.height = Math.max(1, Math.ceil(Hpx * SS));
        const c = cv.getContext("2d");
        c.setTransform(SS, 0, 0, SS, 0, 0);
        c.font = `${weight} ${size}px ${fam}`;
        c.textAlign = "left"; c.textBaseline = "alphabetic";
        if ("letterSpacing" in c) c.letterSpacing = sp + "px";
        c.shadowColor = glow; c.shadowBlur = blur;
        c.fillStyle = col;
        c.fillText(s, pad, baseY);
        spr = { cv, tw: twd, pad, baseY, W: Wpx, H: Hpx };
        this._labSpc.set(key, spr);
        if (this._labSpc.size > 300) this._labSpc.delete(this._labSpc.keys().next().value);
      }
      const dx = align === "center" ? x - spr.tw / 2 : align === "right" ? x - spr.tw : x;
      g.save();
      g.drawImage(spr.cv, dx - spr.pad, y - spr.baseY, spr.W, spr.H);
      g.restore();
      return;
      } catch (e) { /* Sprite nicht verfügbar -> direkter FillText-Pfad unten */ }
    }
    g.save();
    g.font = `${weight} ${size}px ${this._fam || F_UI}`;
    g.textAlign = align;
    if ("letterSpacing" in g) g.letterSpacing = sp + "px";
    if (glow) {
      g.shadowColor = glow;
      g.shadowBlur = size * 0.8;
    }
    g.fillStyle = col;
    g.fillText(s, x, y);
    g.restore();
  }
  mw(g, s, size, weight = 600) {
    g.save();
    g.font = `${weight} ${size}px ${this._fam || F_UI}`;
    const m = g.measureText(s);
    g.restore();
    return m ? m.width : s.length * size * 0.55;
  }
  // ---------- Dekor ----------
  // Kein Karo-/Rautengitter: Oberflächen bleiben clean, metallisch und ruhig.
  // Edelstein (ersetzt das Siegel): facettierte Raute in Eis-/Violett-Verlauf
  seal(g, x, y, s, ch, al = 1, rot = 0) {
    const r = s * 0.62;
    g.save();
    g.globalAlpha = al;
    g.translate(x, y);
    g.rotate(rot);
    g.shadowColor = ICE;
    g.shadowBlur = s * 0.55;
    const gr = g.createLinearGradient(-r, -r, r, r);
    gr.addColorStop(0, "#ffffff");
    gr.addColorStop(0.35, "#8fe9ff");
    gr.addColorStop(0.7, CRYS);
    gr.addColorStop(1, "#3a2f9a");
    g.fillStyle = gr;
    hpath(g, [[0, -r], [r * 0.78, -r * 0.2], [0, r], [-r * 0.78, -r * 0.2]]);
    g.fill();
    g.shadowBlur = 0;
    // Facetten
    g.fillStyle = "#ffffff55";
    hpath(g, [[0, -r], [r * 0.78, -r * 0.2], [0, -r * 0.2]]);
    g.fill();
    g.fillStyle = "#1a126048";
    hpath(g, [[0, -r * 0.2], [r * 0.78, -r * 0.2], [0, r]]);
    g.fill();
    g.strokeStyle = "#ffffffb0";
    g.lineWidth = Math.max(0.6, s * 0.05);
    hpath(g, [[0, -r], [r * 0.78, -r * 0.2], [0, r], [-r * 0.78, -r * 0.2]]);
    g.stroke();
    g.beginPath();
    g.moveTo(-r * 0.78, -r * 0.2);
    g.lineTo(r * 0.78, -r * 0.2);
    g.moveTo(0, -r);
    g.lineTo(0, r);
    g.globalAlpha = al * 0.45;
    g.stroke();
    g.restore();
  }
  // Stern (Rundensieg): on = Kristall-Verlauf mit Glow, sonst nur dunkler Umriss
  // Rundensieg-Symbol: lateinisches Kreuz (aufrecht, Längsbalken länger, Querbalken im oberen Drittel). Gewonnen = leuchtend in Spielerfarbe, offen = dunkler Umriss.
  skull(g, x, y, s, on, P, rot = 0) {
    g.save();
    g.translate(x, y);
    const H = s * 1.3, t = s * 0.11, a = s * 0.4, top = -H / 2, cy = top + H * 0.3;   // Gesamthöhe, halbe Balkenbreite, halbe Querbalken-Breite, Mitte des Querbalkens
    const shape = () => {
      g.beginPath();
      const pts = [[-t, top], [t, top], [t, cy - t], [a, cy - t], [a, cy + t], [t, cy + t], [t, H / 2], [-t, H / 2], [-t, cy + t], [-a, cy + t], [-a, cy - t], [-t, cy - t]];
      pts.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.closePath();
    };
    if (on) {
      g.shadowColor = P.glow;
      g.shadowBlur = s * 0.55;
      const gr = g.createLinearGradient(0, top, 0, H / 2);
      gr.addColorStop(0, "#ffffff");
      gr.addColorStop(0.55, P.a);
      gr.addColorStop(1, P.b);
      g.fillStyle = gr;
      shape();
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = "#ffffffaa";
      g.lineWidth = Math.max(0.6, s * 0.04);
      g.lineJoin = "round";
      shape();
      g.stroke();
    } else {
      g.globalAlpha = 0.6;
      g.strokeStyle = ICE_DIM;
      g.lineWidth = 1;
      g.lineJoin = "round";
      shape();
      g.stroke();
    }
    g.restore();
  }
  // ---------- Lebensbalken (lokale Koordinaten, P2 wird gespiegelt) ----------
  hpBar(g, i, p, lag, t, alarm) {
    const P = HPAL[i],
      { x, y, w, h, sk } = HB,
      al = alarm > 0,
      gfk = glitchFk();   // Titel-Flimmern (gleiche Formel wie der Schriftzug)
    // Doppelrahmen (Klinge)
    g.save();
    g.lineWidth = 1;
    g.strokeStyle = al ? `rgba(190,170,255,${0.55 + 0.45 * alarm})` : ICE;
    g.shadowColor = al ? "#d9b8ff" : P.glow;
    g.shadowBlur = (6 + 4 * Math.sin(t * 0.08 + i * 2)) * (0.5 + gfk * 0.6);   // Rahmenschein pulsiert mit dem Flimmern
    para(g, x - 2, y - 2, w + 4, h + 4, sk);
    g.stroke();
    g.shadowBlur = 0;
    g.globalAlpha = 0.5;
    g.strokeStyle = ICE_DIM;
    para(g, x - 5, y - 5, w + 10, h + 10, sk);
    g.stroke();
    g.globalAlpha = 1;
    // Skala: 30 Haarstriche, jeder 3. länger
    g.strokeStyle = ICE_DIM;
    g.globalAlpha = 0.85;
    g.lineWidth = 0.8;
    for (let k = 0; k <= 30; k++) {
      const bx = x + (w * k) / 30,
        major = k % 3 === 0;
      g.beginPath();
      g.moveTo(bx + 1, y + h + 8);
      g.lineTo(bx - 0.3, y + h + (major ? 13 : 11));
      g.stroke();
    }
    g.restore();
    // Mulde
    g.save();
    para(g, x, y, w, h, sk);
    const tg = g.createLinearGradient(0, y, 0, y + h);
    tg.addColorStop(0, "#04051a");
    tg.addColorStop(1, "#0a0c2a");
    g.fillStyle = tg;
    g.fill();
    g.clip();
    if (lag > p + 0.002) {
      const lg = g.createLinearGradient(x, 0, x + w * lag + sk, 0);
      lg.addColorStop(0, "#3a2f8a");
      lg.addColorStop(1, "#cfc4ff");
      g.globalAlpha = 0.85 + 0.15 * Math.sin(t * 1.3);
      g.fillStyle = lg;
      para(g, x, y, w * lag, h, sk);
      g.fill();
      g.globalAlpha = 1;
    }
    if (p > 0.001) {
      const fw = w * p,
        fg = g.createLinearGradient(x, 0, x + fw + sk, 0);
      fg.addColorStop(0, P.b);
      fg.addColorStop(0.75, P.a);
      fg.addColorStop(1, P.hi);
      g.fillStyle = fg;
      para(g, x, y, fw, h, sk);
      g.fill();
      const gga = Math.min(1, 0.62 + gfk * 0.4);   // Flimmern: Füllung dunkelt kurz ab …
      if (gga < 1) { g.fillStyle = `rgba(0,0,12,${(1 - gga) * 0.6})`; g.fill(); }
      if (gfk > 0.95) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(0.5, (gfk - 0.95) * 2.5); g.fillStyle = fg; g.fill(); g.restore(); }   // … und blitzt bei Spitzen additiv auf
      g.save();
      para(g, x, y, fw, h, sk);
      g.clip();
      const sh = g.createLinearGradient(0, y, 0, y + h);
      sh.addColorStop(0, "#ffffff80");
      sh.addColorStop(0.3, "#ffffff10");
      sh.addColorStop(0.6, "#00000000");
      sh.addColorStop(1, "#00000070");
      g.fillStyle = sh;
      g.fillRect(x, y, fw + sk, h);
      for (let fx = x - h; fx < x + fw + h; fx += 11) {
        g.fillStyle = ((fx / 11) | 0) % 2 ? "#ffffff14" : "#00000020";
        g.beginPath();
        g.moveTo(fx, y + h);
        g.lineTo(fx + h, y);
        g.lineTo(fx + h + 5.5, y);
        g.lineTo(fx + 5.5, y + h);
        g.closePath();
        g.fill();
      }
      const sc = ((t * 0.014 + i * 0.4) % 1.9) * (fw + 80) - 40,
        sg = g.createLinearGradient(sc - 18, 0, sc + 18, 0);
      sg.addColorStop(0, "#fff0");
      sg.addColorStop(0.5, "#ffffff80");
      sg.addColorStop(1, "#fff0");
      g.fillStyle = sg;
      g.fillRect(sc - 18, y, 36, h);
      const sc2 = ((t * 0.009 + i * 0.7 + 0.5) % 1.9) * (fw + 80) - 40,
        sg2 = g.createLinearGradient(sc2 - 8, 0, sc2 + 8, 0);
      sg2.addColorStop(0, "#fff0");
      sg2.addColorStop(0.5, "#ffffffd0");
      sg2.addColorStop(1, "#fff0");
      g.fillStyle = sg2;
      g.fillRect(sc2 - 8, y, 16, h);
      if (p < 0.28) {
        g.globalAlpha = alarm * 0.5;
        g.fillStyle = "#9b7bff";
        g.fillRect(x, y, fw + sk, h);
        g.globalAlpha = 1;
      }
      this.dust(g, x, y, fw + sk, h, t, Math.max(5, Math.round(fw / 9)), 40 + i * 17);   // Glitzerstaub im Lebensbalken
      g.restore();
    }
    g.strokeStyle = "#05061ac0";
    g.lineWidth = 1;
    for (let k = 1; k < 10; k++) {
      const f = k / 10;
      g.beginPath();
      g.moveTo(x + sk + w * f, y);
      g.lineTo(x + w * f, y + h);
      g.stroke();
    }
    if (this.hitFlash[i] > 0) {
      g.globalAlpha = this.hitFlash[i] * 0.85;
      g.fillStyle = "#fff";
      g.fillRect(x - 4, y, w + sk + 8, h);
      g.globalAlpha = 1;
    }
    g.restore();
    // Funke an der Spitze (vierzackiger Stern)
    if (p > 0.01 && p < 0.995) {
      const ex = x + sk * 0.5 + w * p,
        ey = y + h / 2,
        pz = 1.15 + 0.6 * Math.sin(t * 0.3 + i * 2);
      g.save();
      g.globalCompositeOperation = "lighter";
      g.strokeStyle = P.hi;
      g.shadowColor = P.glow;
      g.shadowBlur = 8;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(ex - 9 * pz, ey);
      g.lineTo(ex + 9 * pz, ey);
      g.moveTo(ex, ey - 8 * pz);
      g.lineTo(ex, ey + 8 * pz);
      g.stroke();
      g.globalAlpha = 0.7;
      g.beginPath();
      g.arc(ex, ey, 2, 0, PI2);
      g.fillStyle = "#fff";
      g.fill();
      g.restore();
    }
  }
  // ---------- Portrait: Goldring mit Ticks und Siegel ----------
  portrait(g, i, f, cx, cy, r, t, alarm) {
    const P = HPAL[i],
      hf = this.hitFlash[i],
      m = i ? -1 : 1;
    g.save();
    g.beginPath();
    g.arc(cx, cy, r + 6, 0, PI2);
    const sb = g.createRadialGradient(cx, cy, r - 4, cx, cy, r + 8);
    sb.addColorStop(0, "#080a1c");
    sb.addColorStop(1, "#080a1c00");
    g.fillStyle = sb;
    g.fill();
    g.restore();
    g.save();
    g.beginPath();
    g.arc(cx, cy, r - 1.2, 0, PI2);
    g.clip();
    const bg = g.createRadialGradient(cx, cy - 6, 2, cx, cy, r);
    bg.addColorStop(0, P.d);
    bg.addColorStop(1, "#04051a");
    g.fillStyle = bg;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (!drawPortrait(g, f.char, cx, cy + 4, r * 2.05, i === 1, f.skin | 0)) {
      g.save();
      g.font = `600 ${r * 1.3}px ${SERIF}`;
      g.textAlign = "center";
      g.fillStyle = P.a;
      g.shadowColor = P.glow;
      g.shadowBlur = 10;
      g.fillText(f.char.name[0], cx, cy + r * 0.42);
      g.restore();
    }
    const tint = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    tint.addColorStop(0, P.glow + "26");
    tint.addColorStop(0.5, "#0000");
    tint.addColorStop(1, "#00000090");
    g.fillStyle = tint;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (f.state === "ko") {
      g.fillStyle = "#000000a0";
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    if (hf > 0) {
      g.globalAlpha = hf * 0.65;
      g.fillStyle = "#c9b8ff";
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      g.globalAlpha = 1;
    }
    if (alarm > 0) {
      g.globalAlpha = alarm * 0.25;
      g.fillStyle = "#9b7bff";
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      g.globalAlpha = 1;
    }
    g.restore();
    const rg = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rg.addColorStop(0, ICE_HI);
    rg.addColorStop(0.5, ICE);
    rg.addColorStop(1, ICE_DIM);
    g.save();
    g.strokeStyle = alarm > 0 ? `rgba(190,170,255,${0.6 + 0.4 * alarm})` : rg;
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(cx, cy, r, 0, PI2);
    g.stroke();
    g.lineWidth = 0.8;
    g.strokeStyle = ICE;
    g.globalAlpha = 0.8;
    g.beginPath();
    g.arc(cx, cy, r + 4.5, 0, PI2);
    g.stroke();
    g.globalAlpha = 0.45;
    g.beginPath();
    g.arc(cx, cy, r - 4, 0, PI2);
    g.stroke();
    g.globalAlpha = 0.9;
    g.strokeStyle = ICE;
    for (let k = 0; k < 32; k++) {
      const a = (k * PI2) / 32,
        l = k % 8 === 0 ? 5 : k % 4 === 0 ? 3.2 : 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (r + 4.5), cy + Math.sin(a) * (r + 4.5));
      g.lineTo(
        cx + Math.cos(a) * (r + 4.5 + l),
        cy + Math.sin(a) * (r + 4.5 + l),
      );
      g.stroke();
    }
    g.restore();
  }
  // ---------- Ausdauer-Leiste (unter dem Lebensbalken, für Spieler 2 gespiegelt) ----------
  // Gold = normal, orange = knapp, rot pulsierend = erschöpft (weiße Marke = ab hier wieder handlungsfähig), mint = Verschnaufen, rote Umrandung = Aktion nicht bezahlbar.
  stamBar(g, i, f, t) {
    if (!this.stamShow) return;
    const S = STAMINA,
      p = hclamp(f.st / f.stMax, 0, 1),
      lg = this.stLag || (this.stLag = [1, 1]);
    lg[i] += (p - lg[i]) * (p < lg[i] ? 0.05 : 0.6); // Geister-Balken: zeigt den gerade verbrauchten Teil
    const x = HB.x + 2,
      y = HB.y + HB.h + 9,
      w = 190,
      h = 4,
      sk = 4,
      exh = f.exh,
      low = f.st < S.low,
      flash = f.stamFlash > 0,
      pu = 0.5 + 0.5 * Math.sin(t * (exh ? 0.55 : 0.3)),
      c1 = exh ? "#ff3b57" : low ? "#ff9a3d" : "#ffc94d",
      c2 = exh ? "#ff9aa8" : low ? "#ffd8a8" : "#fff3c2";
    g.save();
    g.lineWidth = 0.9;
    g.strokeStyle = flash ? "#ff3b57" : exh ? "#ff6b82" : ICE;
    g.globalAlpha = flash || exh ? 1 : 0.6;
    if (flash || exh) {
      g.shadowColor = "#ff3b57";
      g.shadowBlur = 6 + 6 * pu;
    }
    para(g, x - 1.5, y - 1.5, w + 3, h + 3, sk);
    g.stroke();
    g.restore();
    g.save();
    para(g, x, y, w, h, sk);
    g.fillStyle = "#03041a";
    g.fill();
    g.clip();
    if (lg[i] > p + 0.004) {
      g.fillStyle = "#ffffff66";
      g.fillRect(x, y, w * lg[i] + sk, h);
    }
    if (p > 0) {
      const fw = w * p,
        fg = g.createLinearGradient(x, 0, x + fw + sk, 0);
      fg.addColorStop(0, c1);
      fg.addColorStop(1, c2);
      g.globalAlpha = exh ? 0.55 + 0.45 * pu : 1;
      g.fillStyle = fg;
      g.fillRect(x, y, fw + sk, h);
      const sh = g.createLinearGradient(0, y, 0, y + h);
      sh.addColorStop(0, "#ffffffa0");
      sh.addColorStop(1, "#00000000");
      g.fillStyle = sh;
      g.fillRect(x, y, fw + sk, h);
    }
    g.globalAlpha = 1;
    g.fillStyle = "#03041a";
    for (let k = 1; k < 4; k++) g.fillRect(x + (w * k) / 4 + sk * 0.5 - 0.4, y, 0.8, h);
    if (exh) {
      g.fillStyle = "#ffffffcc";
      g.fillRect(x + (w * S.exhaust.until) / f.stMax + sk * 0.5 - 0.5, y, 1, h);
    }
    g.restore();
    // Block-Schwellen: unter 25 % kein Block, unter 50 % kein Special-Block
    g.save();
    g.fillStyle = ICE;
    g.globalAlpha = 0.85;
    for (const th of [STAMINA.guard.none, STAMINA.guard.special]) g.fillRect(x + w * th + sk * 0.5 - 0.5, y - 2, 1, h + 4);
    g.restore();
    g.save();
    dia(g, x - 8, y + h / 2, 2);
    g.fillStyle = c1;
    g.shadowColor = c1;
    g.shadowBlur = 5;
    g.fill();
    g.restore();
  }
  // Hinweis-Text neben der Ausdauerleiste (bzw. beim Verschnaufen auch ohne Ausdauer-System)
  stamLabel(g, i, f, t) {
    const rest = f.state === "rest";
    if (!this.stamShow && !rest) return;
    const pc = f.st / f.stMax;
    let txt = "",
      col = "#ff7b91";
    if (rest) {
      txt = "VERSCHNAUFEN  +HP";
      col = "#7dffd0";
    } else if (f.stamFlash > 0) txt = "KEINE AUSDAUER";
    else if (f.exh) txt = "ERSCHÖPFT";
    else if (pc < STAMINA.guard.none) {
      txt = "KEIN BLOCK";
      col = "#ffb347";
    } else if (pc < STAMINA.guard.special) {
      txt = "KEIN SPECIAL-BLOCK";
      col = "#ffb347";
    }
    if (!txt) return;
    const { W } = this,
      mx = (v) => (i ? W - v : v);
    this.lab(g, txt, mx(HB.x + 2 + 190 + 14), HB.y + HB.h + 14, 8, col, i ? "right" : "left", 2, col, "700");
  }
  // Verschnaufen: mintgrüner Schein um den Lebensbalken (es werden HP regeneriert)
  restGlow(g, t) {
    const pu = 0.5 + 0.5 * Math.sin(t * 0.18);
    g.save();
    g.lineWidth = 1.2;
    g.strokeStyle = "#7dffd0";
    g.shadowColor = "#35e8b0";
    g.shadowBlur = 8 + 8 * pu;
    para(g, HB.x - 1.5, HB.y - 1.5, HB.w + 3, HB.h + 3, HB.sk);
    g.stroke();
    g.restore();
  }
  // ---------- Spieler-Block ----------
  player(g, i, f, t, noWins = false) {
    const { W } = this,
      P = HPAL[i],
      p = f.hp / f.maxHp,
      hf = this.hitFlash[i],
      alarm = p < 0.28 && p > 0 ? 0.35 + 0.65 * Math.sin(t * 0.35) ** 2 : 0,
      m = i ? -1 : 1,
      mx = (v) => (i ? W - v : v),
      al = i ? "right" : "left";
    const rx = (Math.random() - 0.5) * hf * hf * 5,
      ry = (Math.random() - 0.5) * hf * hf * 3;
    g.save();
    g.translate(rx, ry);
    g.save();
    if (i) {
      g.translate(W, 0);
      g.scale(-1, 1);
    }
    this.hpBar(g, i, p, this.lag[i], t, alarm);
    if (f.state === "rest") this.restGlow(g, t);
    this.stamBar(g, i, f, t);
    g.restore();
    this.stamLabel(g, i, f, t);
    this.portrait(g, i, f, mx(50), 46, 27, t, alarm);
    // Name: feine Serife, weite Laufweite, hauchdünne Linie mit Raute dahinter
    const nx = mx(HB.x + 4),
      ny = 63,
      nm = f.char.name;
    g.save();
    g.font = `500 17px ${SERIF}`;
    g.textAlign = al;
    if ("letterSpacing" in g) g.letterSpacing = "4px";
    g.lineJoin = "round";
    // Name leuchtet in der Neonfarbe des Kämpfers (char.glow): weiße Mitte, farbiger Rand, mehrschichtiger Schein mit Flimmern
    const neon = f.char.glow || P.glow,
      ngk = 0.7 + 0.3 * glitchFk(),
      ng = g.createLinearGradient(0, ny - 12, 0, ny + 2);
    ng.addColorStop(0, "#ffffff");
    ng.addColorStop(0.55, "#ffffffcc");
    ng.addColorStop(1, neon);
    g.shadowColor = neon;
    g.fillStyle = neon;
    g.shadowBlur = 24 * ngk;
    g.fillText(nm, nx, ny);
    g.shadowBlur = 11 * ngk;
    g.fillText(nm, nx, ny);
    g.fillStyle = ng;
    g.shadowBlur = 4;
    g.fillText(nm, nx, ny);
    const nm0 = g.measureText(nm),
      nwd = nm0 ? nm0.width : nm.length * 11,
      nsx = (i ? nx - nwd : nx) + nwd * (((t * 0.02 + i * 0.5) % 2.4) - 0.7),
      nsg = g.createLinearGradient(nsx - 22, 0, nsx + 22, 0);
    nsg.addColorStop(0, "#fff0");
    nsg.addColorStop(0.5, "#ffffff");
    nsg.addColorStop(1, "#fff0");
    g.shadowBlur = 0;
    g.globalCompositeOperation = "lighter";
    g.fillStyle = nsg;
    g.fillText(nm, nx, ny);
    g.globalCompositeOperation = "source-over";
    const nw = g.measureText(nm);
    g.restore();
    // Rundensiege: Kreuze (gewonnen = leuchtend, noch offen = dunkle Umrisse)
    for (let k = 0; k < (noWins ? 0 : ROUND.wins); k++) {
      const on = k < f.wins,
        px = mx(HB.x + HB.w - 10 - k * 17);
      this.skull(g, px, 60, 13, on, P);   // aufrecht, ohne Neigung
    }
    g.restore();
  }
  // ---------- Timer: feine Ring-Uhr ----------
  timer(g, game, t) {
    const { W } = this,
      cx = W / 2,
      cy = 42,
      sec = Math.max(0, Math.ceil(game.timeFrames / 60)),
      frac = hclamp(game.timeFrames / (ROUND.time * 60), 0, 1),
      low = sec <= 10 && game.phase === "fight",
      pu = low ? 1 + 0.05 * Math.sin(t * 0.5) : 1,
      col = low ? "#d9b8ff" : "#8fe9ff";
    g.save();
    g.translate(cx, cy);
    g.scale(pu, pu);
    const ig = g.createRadialGradient(0, -6, 2, 0, 0, 30);
    ig.addColorStop(0, "#14163a");
    ig.addColorStop(1, "#04051a");
    g.save();
    g.shadowColor = "#000";
    g.shadowBlur = 14;
    g.fillStyle = ig;
    g.beginPath();
    g.arc(0, 0, 27, 0, PI2);
    g.fill();
    g.restore();
    const rg = g.createLinearGradient(0, -30, 0, 30);
    rg.addColorStop(0, ICE_HI);
    rg.addColorStop(0.5, ICE);
    rg.addColorStop(1, ICE_DIM);
    g.strokeStyle = rg;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(0, 0, 28, 0, PI2);
    g.stroke();
    g.lineWidth = 0.7;
    g.globalAlpha = 0.55;
    g.strokeStyle = ICE;
    g.beginPath();
    g.arc(0, 0, 22.5, 0, PI2);
    g.stroke();
    g.globalAlpha = 1;
    // 60 Haarstriche (verbleibende Zeit leuchtet)
    for (let k = 0; k < 60; k++) {
      const a = (k * PI2) / 60 - Math.PI / 2,
        major = k % 5 === 0,
        lit = k / 60 < frac,
        r0 = major ? 31.5 : 33,
        r1 = 36;
      g.strokeStyle = lit ? (major ? "#fff" : col) : ICE_DIM;
      g.globalAlpha = lit ? 0.95 : 0.55;
      g.lineWidth = major ? 1.1 : 0.7;
      g.beginPath();
      g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      g.stroke();
    }
    g.globalAlpha = 1;
    if (frac > 0.002) {
      g.save();
      g.lineCap = "round";
      g.shadowColor = col;
      g.shadowBlur = 6;
      g.strokeStyle = col;
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + PI2 * frac);
      g.stroke();
      g.restore();
    }
    if (low) {
      g.save();
      const u = (t * 0.04) % 1;
      g.globalAlpha = (1 - u) * 0.5;
      g.strokeStyle = "#d9b8ff";
      g.lineWidth = 1;
      g.beginPath();
      g.arc(0, 0, 37 + u * 20, 0, PI2);
      g.stroke();
      g.restore();
    }
    g.restore();
    this.fancy(
      g,
      String(sec).padStart(2, "0"),
      cx,
      cy + 8 * pu,
      23 * pu,
      low ? ["#fff", "#e6d4ff"] : ["#ffffff", "#d9e4ff"],
      "center",
      col,
      t,
      false,
      false,
      500,
      1,
    );
  }
  // ---------- Hyper-Meter ----------
  hyper(g, i, f, t) {
    const { W, H } = this,
      P = HPAL[i],
      lv = Math.floor(f.meter / METER.bar),
      X0 = 30,
      SW = 76,
      GAP = 9,
      SK = 5,
      SY = H - 31,
      SH = 6,
      mx = (v) => (i ? W - v : v),
      al = i ? "right" : "left",
      gfk = glitchFk(),   // Titel-Flimmern (gleiche Formel wie Schriftzug, Namen und Lebensbalken)
      gpl = 0.5 + gfk * 0.6,
      gga = Math.min(1, 0.62 + gfk * 0.4);
    g.save();
    if (i) {
      g.translate(W, 0);
      g.scale(-1, 1);
    }
    if (f.meter >= METER.max) {
      // Voll aufgeladen: Leuchthof + pulsierender Rahmen um die ganze Leiste
      const pu = 0.5 + 0.5 * Math.sin(t * 0.2),
        tw = 3 * SW + 2 * GAP + SK,
        cx = X0 + tw / 2,
        cy = SY + SH / 2,
        hg = g.createRadialGradient(cx, cy, 6, cx, cy, tw * 0.62);
      g.save();
      g.globalCompositeOperation = "lighter";
      hg.addColorStop(0, P.glow);
      hg.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.22 + 0.2 * pu;
      g.fillStyle = hg;
      g.fillRect(X0 - 40, SY - 30, tw + 80, SH + 60);
      g.globalAlpha = 0.55 + 0.4 * pu;
      g.shadowColor = P.glow;
      g.shadowBlur = (24 + 16 * pu) * gpl;
      g.strokeStyle = P.a;
      g.lineWidth = 1.3;
      para(g, X0 - 6, SY - 6, tw + 12, SH + 12, SK);
      g.stroke();
      g.restore();
    }
    for (let k = 0; k < 3; k++) {
      const fill = hclamp((f.meter - k * METER.bar) / METER.bar, 0, 1),
        x = X0 + k * (SW + GAP),
        full = fill >= 1,
        pu = 0.5 + 0.5 * Math.sin(t * 0.25 + k);
      g.save();
      g.lineWidth = 0.9;
      g.strokeStyle = full ? P.a : "#3a3f7a";
      if (full) {
        g.shadowColor = P.glow;
        g.shadowBlur = (12 + 10 * pu) * gpl;
      }
      para(g, x - 2, SY - 2, SW + 4, SH + 4, SK);
      g.stroke();
      g.restore();
      g.save();
      para(g, x, SY, SW, SH, SK);
      g.fillStyle = "#03041a";
      g.fill();
      g.clip();
      if (fill > 0) {
        const fw = SW * fill,
          fg = g.createLinearGradient(x, 0, x + fw + SK, 0);
        if (full) {
          fg.addColorStop(0, P.b);
          fg.addColorStop(0.7, P.a);
          fg.addColorStop(1, "#fff");
        } else {
          fg.addColorStop(0, "#3a3f7a");
          fg.addColorStop(1, P.a);
        }
        g.fillStyle = fg;
        para(g, x, SY, fw, SH, SK);
        g.fill();
        if (gga < 1) { g.fillStyle = `rgba(0,0,12,${(1 - gga) * 0.6})`; g.fill(); }   // Flimmern: kurz abdunkeln …
        if (gfk > 0.95) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(0.5, (gfk - 0.95) * 2.5); g.fillStyle = fg; g.fill(); g.restore(); }   // … und bei Spitzen additiv aufblitzen
        const sh = g.createLinearGradient(0, SY, 0, SY + SH);
        sh.addColorStop(0, "#ffffff90");
        sh.addColorStop(0.5, "#ffffff20");
        sh.addColorStop(1, "#00000000");
        g.fillStyle = sh;
        g.fillRect(x, SY, fw + SK, SH);
        for (let fx = x - SH; fx < x + fw + SH; fx += 8) {
          g.fillStyle = ((fx / 8) | 0) % 2 ? "#ffffff14" : "#00000020";
          g.beginPath();
          g.moveTo(fx, SY + SH);
          g.lineTo(fx + SH, SY);
          g.lineTo(fx + SH + 4, SY);
          g.lineTo(fx + 4, SY + SH);
          g.closePath();
          g.fill();
        }
        if (full) {
          g.globalCompositeOperation = "lighter";
          g.globalAlpha = 0.25 + 0.3 * pu;
          g.fillStyle = P.a;
          g.fillRect(x, SY, SW + SK, SH);
          g.globalAlpha = 0.8;
          const sx = x + ((t * 3 + k * 40) % (SW + 40)) - 15;
          g.fillStyle = "#fff";
          g.fillRect(sx, SY, 5, SH);
          g.shadowColor = P.glow;
          g.shadowBlur = 20 * (0.7 + 0.3 * Math.sin(t * 0.2));
          g.fillRect(x, SY, SW + SK, SH);
          g.shadowBlur = 0;
        }
      }
      g.restore();
      if (k < 2) {
        dia(g, x + SW + SK / 2 + GAP / 2, SY + SH / 2, 2.5);
        g.fillStyle = P.a;
        g.shadowColor = P.glow;
        g.shadowBlur = 6;
        g.fill();
        g.shadowBlur = 0;
      }
    }
    g.restore();
    if (f.meter >= METER.max) {
      g.save();
      g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 0.3);
      this.lab(g, "MAX", mx(X0 + 3 * SW + 2 * GAP + SK), H - 41, 10, "#ffffff", i ? "left" : "right", 5, P.glow, "800");
      g.restore();
    }
    // Spam-Sperre: drei Kristalle zeigen, wie oft dieselbe Taste hintereinander benutzt wurde (voll = gesperrt)
    const sp = f.spam;
    if (sp && sp.n > 0 && sp.t < SPAM.reset) {
      const locked = sp.n >= SPAM.max;
      g.save();
      for (let k = 0; k < SPAM.max; k++) {
        dia(g, mx((i ? 112 : 200) + k * 11), H - 45, 3.4);   // P1: hinter dem HYPER-READY-Hinweis
        if (k < sp.n) {
          g.fillStyle = locked ? "#9b7bff" : P.a;
          g.shadowColor = locked ? "#9b7bff" : P.glow;
          g.shadowBlur = locked ? 8 : 4;
          g.fill();
        } else {
          g.strokeStyle = ICE_DIM;
          g.lineWidth = 0.9;
          g.stroke();
        }
      }
      g.restore();
    }
    if (lv > 0) {
      const on = lv < 3 || Math.sin(t * 0.25) > -0.3;
      if (on)
        this.lab(
          g,
          KAN[lv],
          mx(30 + 3 * SW + 2 * GAP + SK),
          H - 40,
          16,
          lv >= 3 ? "#fff" : P.a,
          i ? "left" : "right",
          0,
          lv >= 3 ? NEON_PUR : P.glow,
          "800",
        );
    }
    if (!i && lv > 0) {
      const on = Math.sin(t * 0.3) > -0.2,
        kx = 30,
        ky = H - 53;   // direkt über der Hyper-Leiste (Leiste beginnt bei H - 31)
      g.save();
      g.globalAlpha = on ? 1 : 0.5;
      g.strokeStyle = P.a;
      g.lineWidth = 1.5;
      g.shadowColor = P.glow;
      g.shadowBlur = 12;
      g.fillStyle = "#080a24";
      g.beginPath();
      g.rect(kx, ky, 18, 18);
      g.fill();
      g.stroke();
      g.restore();
      g.save();
      g.globalAlpha = on ? 1 : 0.5;
      this.lab(g, "I", kx + 9, ky + 13, 12, "#fff", "center", 0, null, "800");
      this.lab(
        g,
        "HYPER READY",
        kx + 28,
        ky + 13,
        11,
        P.a,
        "left",
        4,
        P.glow,
        "700",
      );
      g.restore();
    }
  }
  // ---------- Hauptzeichnung ----------
  draw(g, game) {
    const { W, H } = this,
      [a, b] = game.fighters,
      t = game.frame,
      fs = [a, b];
    fs.forEach((f, i) => {
      const p = f.hp / f.maxHp;
      if (p < this.prev[i] - 0.001) {
        this.hitFlash[i] = 1;
        this.hold[i] = 22;
      }
      this.prev[i] = p;
      this.hitFlash[i] = Math.max(0, this.hitFlash[i] - 0.07);
      if (this.hold[i] > 0) this.hold[i]--;
      else this.lag[i] = Math.max(p, this.lag[i] - 0.006);
      if (this.lag[i] < p) this.lag[i] = p;
    });
    g.save();
    const tg = g.createLinearGradient(0, 0, 0, 130);
    tg.addColorStop(0, "rgba(4,6,24,.82)");
    tg.addColorStop(1, "rgba(4,6,24,0)");
    g.fillStyle = tg; g.fillRect(0,0,W,130);
    const bg=g.createLinearGradient(0,H-110,0,H);bg.addColorStop(0,"rgba(2,7,13,0)");bg.addColorStop(1,"rgba(1,5,10,.82)");g.fillStyle=bg;g.fillRect(0,H-110,W,110);
    // schlanke Kontrollleisten oben/unten – HUD bleibt lesbar, wirkt aber in die Arena integriert
    g.fillStyle='rgba(95,220,238,.38)';g.fillRect(24,7,W-48,1);g.fillStyle='rgba(95,220,238,.16)';g.fillRect(24,9,W-48,1);
    g.fillStyle='rgba(95,220,238,.28)';g.fillRect(24,H-7,W-48,1);
    for(let x=32;x<W-32;x+=48){g.fillStyle='rgba(120,210,225,.18)';g.fillRect(x,11,12,1);g.fillRect(x,H-11,12,1)}
    g.restore();
    if (game.phase === "ko" && !game.timedOut)
      this.letterbox(
        g,
        hclamp(game.pf / 14, 0, 1) * (1 - hclamp((game.pf - 132) / 18, 0, 1)),
      );
    else if (game.phase === "result" && !game.timedOut)
      this.letterbox(g, 1 - hclamp(game.pf / 14, 0, 1));
    if (!game.melee) {
      this.stamShow = !!game.stamOn;
      fs.forEach((f, i) => this.player(g, i, f, t));
      this.timer(g, game, t);
    }
    fs.forEach((f, i) => this.hyper(g, i, f, t));
    if (b.input && b.input.P) {
      const nm = "KI · " + b.input.P.name.toUpperCase();
      g.save();
      const lg = g.createLinearGradient(W - 150, 0, W - 22, 0);
      lg.addColorStop(0, "#b9c4ff00");
      lg.addColorStop(1, ICE);
      g.fillStyle = lg;
      g.fillRect(W - 150, 96, 128, 0.8);
      g.restore();
      this.lab(g, nm, W - 24, 92, 9, "#b9c4ff", "right", 3);
    }
    if (game.arcade && game.arcade.mode === "versus") {
      this.lab(g, "SPIELER 1", 24, 92, 9, "#7df3ff", "left", 3);
      this.lab(g, "SPIELER 2", W - 24, 92, 9, "#c9a0ff", "right", 3);
    }
    this.combos(g, game, t);
    this.banners(g, game, t);
  }
  // HUD aus: nur die K.O.-Letterbox und die großen Schriften (ROUND, 3-2-1, FIGHT!, K.O.)
  bare(g, game) {
    if (game.phase === "ko" && !game.timedOut)
      this.letterbox(g, hclamp(game.pf / 14, 0, 1) * (1 - hclamp((game.pf - 132) / 18, 0, 1)));
    else if (game.phase === "result" && !game.timedOut)
      this.letterbox(g, 1 - hclamp(game.pf / 14, 0, 1));
    this.banners(g, game, game.frame, true);
  }
  // ---------- Story-Modus: gleiche Spieler-Leiste wie in den anderen Modi (Porträt, Name, HP-Leiste mit Nachlauf, Hyper-Anzeige) ----------
  storyBase(g, game, t) {
    const { W, H } = this, f = game.p1, p = f.hp / f.maxHp;
    if (p < this.prev[0] - 0.001) { this.hitFlash[0] = 1; this.hold[0] = 22; }
    this.prev[0] = p;
    this.hitFlash[0] = Math.max(0, this.hitFlash[0] - 0.07);
    if (this.hold[0] > 0) this.hold[0]--; else this.lag[0] = Math.max(p, this.lag[0] - 0.006);
    if (this.lag[0] < p) this.lag[0] = p;
    g.save();
    const tg = g.createLinearGradient(0, 0, 0, 130);
    tg.addColorStop(0, "rgba(4,6,24,.82)"); tg.addColorStop(1, "rgba(4,6,24,0)");
    g.fillStyle = tg; g.fillRect(0, 0, W, 130);
    const bg = g.createLinearGradient(0, H - 110, 0, H); bg.addColorStop(0, "rgba(2,7,13,0)"); bg.addColorStop(1, "rgba(1,5,10,.82)"); g.fillStyle = bg; g.fillRect(0, H - 110, W, 110);
    g.fillStyle = 'rgba(95,220,238,.38)'; g.fillRect(24, 7, W - 48, 1); g.fillStyle = 'rgba(95,220,238,.16)'; g.fillRect(24, 9, W - 48, 1);
    g.fillStyle = 'rgba(95,220,238,.28)'; g.fillRect(24, H - 7, W - 48, 1);
    for (let x = 32; x < W - 32; x += 48) { g.fillStyle = 'rgba(120,210,225,.18)'; g.fillRect(x, 11, 12, 1); g.fillRect(x, H - 11, 12, 1) }
    g.restore();
    this.stamShow = false;
    this.player(g, 0, f, t, true);
    this.hyper(g, 0, f, t);
  }
  // Zackiger Blitz (Midpoint Displacement), liefert Punktliste
  zig(x1, y1, x2, y2, disp, detail = 4) {
    let p = [[x1, y1], [x2, y2]], d = disp;
    for (let i = 0; i < detail; i++) {
      const n = [];
      for (let j = 0; j < p.length - 1; j++) {
        const a = p[j], b = p[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = (Math.random() - 0.5) * 2 * d;
        n.push(a, [(a[0] + b[0]) / 2 - (dy / l) * o, (a[1] + b[1]) / 2 + (dx / l) * o]);
      }
      n.push(p[p.length - 1]);
      p = n;
      d *= 0.54;
    }
    return p;
  }
  // Elektro-Schrift (gleicher Look wie Titel / K.O.): Extrusion, Chroma-Split Violett/Cyan, Verlauf mit Glanz, heller Rand,
  // Titel-Flimmern und zuckende Blitze rund um den Text. heat 0..1 = Intensität, bolts = Blitze pro Frame (max.)
  elec(g, text, x, y, s, al, t, heat = 0, bolts = 0) {
    const fk = glitchFk(), pulse = 0.5 + fk * 0.6, sc = s / 60, K = Math.max(0.5, sc);
    g.save();
    g.font = `italic 900 ${s}px ${F_TECH}`;
    g.textBaseline = "middle";
    const w = g.measureText(text).width,
      cx = al === "left" ? x + w / 2 : al === "right" ? x - w / 2 : x;
    g.textAlign = "center";
    g.globalAlpha *= Math.min(1, 0.62 + fk * 0.4);
    for (let d = 5; d >= 1; d--) {
      g.fillStyle = d > 2 ? "hsla(275,80%,8%,1)" : "hsla(270,90%,20%,1)";
      g.fillText(text, cx + d * 0.7 * sc, y + d * 0.9 * sc);
    }
    g.save();
    g.shadowColor = "hsla(264,100%,45%,1)";
    g.shadowBlur = (22 + heat * 22) * pulse * K;
    g.fillStyle = "hsla(264,100%,36%,.7)";
    g.fillText(text, cx - 3 * sc, y);
    g.shadowColor = "hsla(222,100%,52%,1)";
    g.fillStyle = "hsla(222,100%,46%,.6)";
    g.fillText(text, cx + 3 * sc, y);
    g.restore();
    g.lineJoin = "round";
    g.lineWidth = Math.max(3, s * 0.085);
    g.strokeStyle = "hsla(275,70%,6%,1)";
    g.strokeText(text, cx, y);
    const gr = g.createLinearGradient(cx - w * 0.5, y - s * 0.4, cx + w * 0.5, y + s * 0.4);
    gr.addColorStop(0, "hsla(268,100%,56%,1)");   // wie das Logo (titlefx.js): Lila → Blau ohne Weiß in der Mitte, das Blau setzt spät ein (mehr Lila)
    gr.addColorStop(0.76, "hsla(218,100%,62%,1)");
    gr.addColorStop(1, "hsla(222,100%,50%,1)");
    g.fillStyle = gr;
    g.fillText(text, cx, y);
    g.save();
    g.beginPath();
    g.rect(cx - w * 0.6, y - s * 0.6, w * 1.2, s * 0.56);
    g.clip();
    const bg = g.createLinearGradient(0, y - s * 0.45, 0, y);
    bg.addColorStop(0, "hsla(0,0%,100%,.65)");
    bg.addColorStop(0.75, "hsla(0,0%,100%,.08)");
    bg.addColorStop(1, "hsla(0,0%,100%,.45)");
    g.fillStyle = bg;
    g.fillText(text, cx, y);
    g.restore();
    const rim = g.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
    rim.addColorStop(0, "hsla(268,100%,60%,1)");
    rim.addColorStop(0.58, "hsla(268,100%,60%,1)");   // Kontur bleibt länger lila
    rim.addColorStop(1, "hsla(220,100%,60%,1)");
    g.lineWidth = Math.max(1, s * 0.022);
    g.strokeStyle = rim;
    g.strokeText(text, cx, y);
    if (fk > 0.95) {
      g.globalCompositeOperation = "lighter";
      g.globalAlpha *= Math.min(0.5, (fk - 0.95) * 2.5);
      g.fillStyle = gr;
      g.fillText(text, cx, y);
    }
    g.restore();
    // Blitze: zucken zufällig um den Text (violett / cyan), mehr Intensität = mehr und längere Blitze
    for (let b = 0; b < bolts; b++) {
      if (Math.random() > 0.5 + heat * 0.35) continue;
      const vert = Math.random() < 0.25, side = Math.random() < 0.5 ? -1 : 1, v = Math.random() > 0.5;
      let x1, y1, a, d;
      if (vert) {
        x1 = cx + (Math.random() - 0.5) * w * 0.9;
        const vs = Math.random() < 0.5 ? -1 : 1;
        y1 = y + vs * s * 0.35;
        a = (vs < 0 ? -Math.PI / 2 : Math.PI / 2) + (Math.random() - 0.5) * 0.9;
        d = s * (0.5 + Math.random() * 0.9);
      } else {
        x1 = cx + side * w * 0.5 * (0.75 + Math.random() * 0.25);
        y1 = y + (Math.random() - 0.5) * s * 0.6;
        a = (side > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.1;
        d = s * (0.7 + Math.random() * 1.7);
      }
      const pts = this.zig(x1, y1, x1 + Math.cos(a) * d, y1 + Math.sin(a) * d, d * 0.18, 4),
        col = v ? "hsla(264,100%,55%,1)" : "hsla(218,100%,55%,1)",
        gl = v ? "hsla(268,100%,72%,1)" : "hsla(200,100%,76%,1)";
      g.save();
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.strokeStyle = col;
      g.lineWidth = 3.4 * K;
      g.shadowColor = gl;
      g.shadowBlur = 16 * K;
      g.stroke();
      g.strokeStyle = gl;
      g.lineWidth = 1.7 * K;
      g.shadowBlur = 8 * K;
      g.stroke();
      g.strokeStyle = "#fff";
      g.lineWidth = 0.8 * K;
      g.shadowColor = "#fff";
      g.shadowBlur = 4;
      g.stroke();
      g.restore();
    }
  }
  // ---------- Combo-Zähler (clean, ohne Boxen) ----------
  combos(g, game, t) {
    const { W } = this;
    // Runde vorbei (K.O., Ergebnis, Match, Story-Ende): Combo sofort ausblenden, damit die Siegespose frei bleibt.
    // Läuft über game.frame (zählt auch im Hitstop), damit der Fade nicht durch die K.O.-Verzögerung blockiert wird.
    const over = game.phase === "ko" || game.phase === "result" || game.phase === "match" || game.phase === "storyover";
    const fr = game.frame | 0;
    if (over && !this._comboWasOver) this._comboOverFrom = fr;
    this._comboWasOver = over;
    const overFade = over ? hclamp(1 - (fr - (this._comboOverFrom || 0)) / 8, 0, 1) : 1;
    if (overFade <= 0.01) {
      this.prevHits = [0, 0];
      return;
    }
    game.fighters.forEach((v, i) => {
      const att = i ? 0 : 1,
        c =
          v.comboHits >= 2
            ? { hits: v.comboHits, dmg: v.comboDmg }
            : v.comboShow.t > 0 && v.comboShow.hits >= 2
              ? v.comboShow
              : null;
      if (!c) {
        this.prevHits[i] = 0;
        return;
      }
      if (c.hits > this.prevHits[i]) {
        this.pop[i] = 1;
        game.shake = Math.max(game.shake, EFFECT.comboShake);
      }
      this.prevHits[i] = c.hits;
      this.pop[i] = Math.max(0, this.pop[i] - 0.07);
      const dir = att === 0 ? 1 : -1,
        x = att === 0 ? 44 : W - 44,
        al = att === 0 ? "left" : "right",
        pp = this.pop[i],
        sc = 1 + pp * 0.4,
        cc = comboCol(c.hits),
        fade = v.comboHits >= 2 ? 1 : hclamp(v.comboShow.t / 25, 0, 1),
        y = 190;
      const ox = (Math.random() - 0.5) * pp * 8,
        oy = (Math.random() - 0.5) * pp * 6,
        num = String(c.hits),
        nw = this.mw(g, num, 46, 500);
      g.save();
      g.globalAlpha = fade * overFade;
      g.translate(x + ox, y + oy);
      g.scale(sc, sc);
      g.rotate(-dir * 0.04);
      g.translate(-x, -y);
      // Elektrisch: Zahl, Label, Rang und Schaden im Titel-/K.O.-Look mit zuckenden Blitzen
      const heat = hclamp(c.hits / 20, 0, 1),
        nb = 2 + Math.min(3, c.hits >> 2) + (pp > 0.3 ? 2 : 0);
      this.elec(g, num, x, y, 52, al, t, heat, nb);
      g.save();
      g.font = `italic 900 52px ${F_TECH}`;
      const nw2 = g.measureText(num).width;
      g.restore();
      const hx = x + dir * (nw2 + 14),
        airN = v.comboHits >= 2 ? v.airHits : v.comboShow.air | 0,
        lbl = airN >= 3 ? "AIR COMBO" : c.hits >= 10 ? "HIT COMBO" : "HITS";
      this.elec(g, lbl, hx, y - 16, 15, al, t, heat, 1);
      // Rang (GOOD! GREAT! EXCELLENT! ...)
      const rk = RANKS.find((r) => c.hits >= r[0]);
      if (rk) this.elec(g, rk[1], x, y + 40, 20 + Math.min(4, c.hits * 0.2), al, t, heat, 2);
      // Schaden
      this.elec(g, String(c.dmg), x, y + 68, 16, al, t, 0, 0);
      g.restore();
    });
  }
  // ---------- Banner / Phasen ----------
  // Haarlinie (nur noch vereinzelt genutzt; Ausrufe haben keine Rahmen mehr)
  hair(g, y, u, col = ICE, h = 1) {
    const { W } = this;
    g.save();
    const w = W * 0.6 * hclamp(u, 0, 1),
      gr = g.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0);
    gr.addColorStop(0, col + "00");
    gr.addColorStop(0.5, col);
    gr.addColorStop(1, col + "00");
    g.fillStyle = gr;
    g.fillRect(W / 2 - w / 2, y - h / 2, w, h);
    g.restore();
  }
  streak(g, y, u, col, h = 1) {
    this.hair(g, y, u, col, h);
  }
  letterbox(g, k) {
    const { W, H } = this,
      h = 44 * k;
    if (h <= 0) return;
    g.save();
    g.fillStyle = "#03041a";
    g.fillRect(0, 0, W, h);
    g.fillRect(0, H - h, W, h);
    const gl = g.createLinearGradient(0, 0, W, 0);
    gl.addColorStop(0, "#b9c4ff00");
    gl.addColorStop(0.5, ICE);
    gl.addColorStop(1, "#b9c4ff00");
    g.fillStyle = gl;
    g.fillRect(0, h, W, 1);
    g.fillRect(0, H - h - 1, W, 1);
    g.restore();
  }
  banners(g, game, t, bare) {
    const { W, H } = this,
      ph = game.phase,
      pf = game.pf;
    if (bare && ph !== "intro" && ph !== "ko") return;   // HUD aus: nur ROUND / 3-2-1 / FIGHT! / K.O.
    if (ph === "intro") {
      if (pf < 72) {
        // ROUND n: gleicher Blitz-Look wie K.O. / FIGHT! (statt des alten Einflugs)
        drawKO(g, W / 2, 266, 64, game.melee ? "MELEE" : "ROUND " + game.round);
      } else {
        // Countdown 3 - 2 - 1 (gleicher Look wie K.O./FIGHT!), die letzten 80 Frames gehören FIGHT!
        const IL = game.introLen ? game.introLen() : 150, tF = IL - 80, st = (tF - 72) / 3;
        if (st > 0 && pf < tF) drawCount(g, W / 2, 266, 112, 3 - Math.min(2, Math.floor((pf - 72) / st)));
        else drawFight(g, W / 2, 266, 64, "fight");
      }
    }
    // Rundenende: K.O. (weiter oben) bleibt stehen, direkt darunter der Gewinner, danach (Arcade) die Punkte.
    // Alles im gleichen Blitz-Look wie K.O. / FIGHT!; keine kleinen Zusatztexte, Weiter/Revanche laufen über die Knöpfe unten.
    if (ph === "ko" || ph === "result" || ph === "match") {
      const KY = 118, A = game.arcade;   // K.O. weit oben, damit die Siegerpose der Kämpfer frei bleibt
      // Entscheidet dieser Sieg den Kampf (zweiter Rundensieg), steht statt K.O. „R.I.P.“; die Siege werden erst nach der K.O.-Phase gezählt, daher dort +1.
      const wn = game.winner, rip = !game.melee && !game.timedOut && wn && (wn.wins + (ph === "ko" ? 1 : 0)) >= ROUND.wins;
      drawKO(g, W / 2, KY, game.timedOut ? 56 : 72, game.timedOut ? "TIME UP" : game.melee ? "GAME!" : rip ? "R.I.P." : "K.O.");
      if (ph !== "ko") {
        const w = game.winner || (ph === "match" ? game.fighters.find((f) => f.wins >= ROUND.wins) : null),
          nm = w ? w.char.name.toUpperCase() + (ph === "match" && !A ? " WINS THE MATCH" : " WINS") : "DRAW";
        drawLine(g, W / 2, KY + 62, 28, nm, 0);
        const SC = ph === "match" && A && A.mode === "arcade" && A.state !== "fight" ? A.lastScore : null;   // Punkte (core/score.js)
        if (SC) {
          drawLine(g, W / 2, KY + 98, 22, "+" + SC.total + " PUNKTE", 1);
          drawLine(g, W / 2, KY + 128, 17, "GESAMT " + (SC.final ? SC.entry.score : SC.run), 2);
        }
      }
    }
  }
  // ---------- Super-Cinematic ----------
  flash(g, game) {
    if (game.superFlash <= 0) return;
    const { W, H } = this,
      t = game.superFlash / 42,
      f = game.superOwner,
      col = HPAL[Math.max(0, game.fighters.indexOf(f)) % 2].glow,
      [ox, oy] = game.camera.toScreen(f.x, f.y - 80);
    g.save();
    g.fillStyle = `rgba(6,6,28,${0.72 * Math.min(1, t * 2)})`;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = col;
    g.lineWidth = 1.2;
    g.globalAlpha = 0.5 * t;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * PI2 + game.frame * 0.02;
      g.beginPath();
      g.moveTo(ox + Math.cos(a) * 60, oy + Math.sin(a) * 60);
      g.lineTo(ox + Math.cos(a) * 1000, oy + Math.sin(a) * 1000);
      g.stroke();
    }
    g.globalAlpha = 0.3 * t;
    g.fillStyle = col;
    for (let k = 0; k < 5; k++) {
      const yy = 110 + k * 52 + ((game.frame * 14) % 52);
      g.fillRect(0, yy % H, W, 2);
    }
    g.restore();
    this.letterbox(g, hclamp((1 - t) * 6, 0, 1) * hclamp(t * 4, 0, 1));
    // Der Name der Spezialattacke (z. B. „SUPER …“ / „HYPER … BEAM“) wird bewusst nicht mehr eingeblendet.
  }
}
