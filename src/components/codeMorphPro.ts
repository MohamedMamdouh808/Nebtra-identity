import { PSD_ICON_LAYERS } from '../data/brandData';

export const PRO_W = 1920;
export const PRO_H = 1080;
export const PRO_DURATION = 6.4;
export const PRO_HOLD_STOP = 5.55;
export const PRO_EXPORT_DURATION = 5.75;

export interface WordmarkSlice {
  x: number;
  w: number;
}

export interface ProWordmarkAssets {
  wordDark?: HTMLCanvasElement;
  wordLight?: HTMLCanvasElement;
  wordCoral?: HTMLCanvasElement;
  slices: WordmarkSlice[];
  width: number;
  height: number;
  ready: boolean;
}

export interface ProRenderOptions {
  t: number;
  isDark: boolean;
  showHud: boolean;
  loop: boolean;
  assets: ProWordmarkAssets;
}

type Pt = readonly [number, number];

// Exact 4 PSD icon polygons normalized in 185×180 space
const PARSED_POLYS = PSD_ICON_LAYERS.map((layer) => ({
  ...layer,
  pts: layer.points.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    return [x, y] as const;
  }),
}));

const POLY_BY_ID = Object.fromEntries(PARSED_POLYS.map((p) => [p.id, p])) as Record<
  (typeof PARSED_POLYS)[number]['id'],
  (typeof PARSED_POLYS)[number]
>;

// Geometric centroids of the two ink chevrons in normalized 185×180 space
const BLACK_TOP_PIVOT = { x: 63.5, y: 55.5 };
const BLACK_BOTTOM_PIVOT = { x: 121.5, y: 124.5 };

// Exact coral pillar final polygons in normalized 185×180 space:
// orangeLeft:  [0,117], [43,80], [43,180], [0,180]
// orangeRight: [142,0], [185,0], [185,63], [142,100]
const ORANGE_LEFT_END: readonly Pt[] = POLY_BY_ID.orangeLeft.pts;
const ORANGE_RIGHT_END: readonly Pt[] = POLY_BY_ID.orangeRight.pts;

// Math & Spring Physics Helpers
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutQuart = (x: number) => 1 - Math.pow(1 - x, 4);
const easeInOutQuart = (x: number) =>
  x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
const easeInOutQuint = (x: number) =>
  x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;

/**
 * Critically/under-damped spring curve normalized to [0..1] over t in [0..1].
 * Delivers weighty Swiss hardware snap without mushy CSS curves.
 */
function springCurve(u: number, damping = 7.2, freq = 11.5): number {
  const x = clamp01(u);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-damping * x) * Math.cos(freq * x);
}

/**
 * Damped impulse oscillation for the micro camera recoil at Coral Lock.
 */
function impactOsc(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return Math.exp(-8.5 * u) * Math.sin(u * Math.PI * 5.2);
}

/**
 * Dynamically scans the alpha channel of nebtra-wordmark-mask.png to find
 * exact column bounding boxes for each of the 6 letters (N E B T R A).
 */
export function extractWordmarkSlices(canvas: HTMLCanvasElement): WordmarkSlice[] {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx || w === 0 || h === 0) {
    return [{ x: 0, w }];
  }
  const data = ctx.getImageData(0, 0, w, h).data;
  const colHasInk = new Uint8Array(w);

  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * 4 + 3] > 28) {
        colHasInk[x] = 1;
        break;
      }
    }
  }

  const slices: WordmarkSlice[] = [];
  let inGlyph = false;
  let startX = 0;

  for (let x = 0; x < w; x++) {
    if (colHasInk[x] && !inGlyph) {
      inGlyph = true;
      startX = x;
    } else if (!colHasInk[x] && inGlyph) {
      inGlyph = false;
      if (x - startX >= 4) {
        slices.push({ x: Math.max(0, startX - 1), w: Math.min(w - startX + 2, x - startX + 2) });
      }
    }
  }
  if (inGlyph && w - startX >= 4) {
    slices.push({ x: Math.max(0, startX - 1), w: w - Math.max(0, startX - 1) });
  }

  return slices.length >= 2 ? slices : [{ x: 0, w }];
}

export function createTintedCanvas(img: HTMLImageElement, color: string): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = img.naturalWidth || img.width;
  off.height = img.naturalHeight || img.height;
  const c = off.getContext('2d');
  if (c) {
    c.drawImage(img, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, off.width, off.height);
  }
  return off;
}

function drawWorldPoly(ctx: CanvasRenderingContext2D, pts: readonly Pt[], fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawLocalPoly(
  ctx: CanvasRenderingContext2D,
  pts: readonly Pt[],
  scale: number,
  fill: string
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i];
    if (i === 0) ctx.moveTo(px * scale, py * scale);
    else ctx.lineTo(px * scale, py * scale);
  }
  ctx.closePath();
  ctx.fill();
}

function strokeLocalPoly(
  ctx: CanvasRenderingContext2D,
  pts: readonly Pt[],
  scale: number,
  stroke: string,
  lineWidth: number
) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i];
    if (i === 0) ctx.moveTo(px * scale, py * scale);
    else ctx.lineTo(px * scale, py * scale);
  }
  ctx.closePath();
  ctx.stroke();
}

function rotatePoint(x: number, y: number, rad: number): [number, number] {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [x * c - y * s, x * s + y * c];
}

/**
 * Builds the 4 world-space vertices of the upper or lower half of the `/` slash
 * at center `(cx, cy)` rotated by `slashRad`, ordered to match the exact vertex
 * winding of `orangeLeft` / `orangeRight` for zero-twist polygon vertex morphing!
 */
function buildSlashHalfWorldPts(
  cx: number,
  cy: number,
  half: 'lowerLeft' | 'upperRight',
  halfWidth: number,
  fullHeight: number,
  slashRad: number,
  splitShift: number
): Pt[] {
  const halfH = fullHeight * 0.5;
  // Local coordinates before rotation, matching clockwise vertex winding:
  // orangeLeft:  top-left (0,117), top-right (43,80), bottom-right (43,180), bottom-left (0,180)
  // orangeRight: top-left (142,0), top-right (185,0), bottom-right (185,63), bottom-left (142,100)
  const local: [number, number][] =
    half === 'lowerLeft'
      ? [
          [-halfWidth, 10], // beveled top-left
          [halfWidth, -10], // beveled top-right
          [halfWidth, halfH], // bottom-right
          [-halfWidth, halfH], // bottom-left
        ]
      : [
          [-halfWidth, -halfH], // top-left
          [halfWidth, -halfH], // top-right
          [halfWidth, -10], // beveled bottom-right
          [-halfWidth, 10], // beveled bottom-left
        ];

  const ox = half === 'lowerLeft' ? -splitShift * 0.65 : splitShift * 0.65;
  const oy = half === 'lowerLeft' ? splitShift * 0.25 : -splitShift * 0.25;

  return local.map(([lx, ly]) => {
    const [rx, ry] = rotatePoint(lx, ly, slashRad);
    return [cx + ox + rx, cy + oy + ry] as const;
  });
}

// Reusable offscreen buffer for masked 41° specular glint across the final lockup
let glintBuffer: HTMLCanvasElement | null = null;
function getGlintBuffer(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!glintBuffer) {
    glintBuffer = document.createElement('canvas');
    glintBuffer.width = PRO_W;
    glintBuffer.height = PRO_H;
  }
  return glintBuffer;
}

// Deterministic precision Swiss micro-sparks ejected along the 41° logo axes
const IMPACT_SPARKS = [
  { angleDeg: -41, dist: 235, size: 7, isCoral: true, delay: 0.0 },
  { angleDeg: 139, dist: 235, size: 7, isCoral: true, delay: 0.0 },
  { angleDeg: 41, dist: 190, size: 5, isCoral: false, delay: 0.02 },
  { angleDeg: -139, dist: 190, size: 5, isCoral: false, delay: 0.02 },
  { angleDeg: -34, dist: 280, size: 4, isCoral: true, delay: 0.04 },
  { angleDeg: 146, dist: 280, size: 4, isCoral: true, delay: 0.04 },
  { angleDeg: -90, dist: 210, size: 5, isCoral: false, delay: 0.01 },
  { angleDeg: 90, dist: 210, size: 5, isCoral: false, delay: 0.01 },
  { angleDeg: -48, dist: 165, size: 4, isCoral: false, delay: 0.03 },
  { angleDeg: 132, dist: 165, size: 4, isCoral: false, delay: 0.03 },
];

export const PRO_CHAPTERS = [
  { t: 0.68, label: '01 < / >' },
  { t: 1.72, label: '02 Morph' },
  { t: 2.38, label: '03 Lock' },
  { t: 3.58, label: '04 NEBTRA' },
  { t: 4.85, label: '05 Hold' },
] as const;

export function getProPhaseLabel(t: number): string {
  if (t < 1.15) return '01 / SIGNAL INIT & < / > ASSEMBLY';
  if (t < 2.25) return '02 / +90° ORBITAL MORPH & TRUE SLASH SPLIT';
  if (t < 2.98) return '03 / MAGNETIC CORAL LOCK & IMPACT';
  if (t < 4.42) return '04 / STAGGERED NEBTRA KINETIC REVEAL';
  if (t < 5.75) return '05 / HERO SIGNATURE HOLD';
  return '06 / SEAMLESS SHUTTER RESET';
}

function drawProHud(
  ctx: CanvasRenderingContext2D,
  t: number,
  isDark: boolean
) {
  const ink = isDark ? '#F4F3EF' : '#111214';
  const inkRgb = isDark ? '244, 243, 239' : '17, 18, 20';
  const muted = isDark ? '#A3A8B0' : '#555A64';
  const coral = '#FF4D2A';
  const pad = 54;
  const brk = 24;

  ctx.save();
  ctx.strokeStyle = `rgba(${inkRgb}, 0.26)`;
  ctx.lineWidth = 1.75;

  const corners: [number, number, number, number][] = [
    [pad, pad, 1, 1],
    [PRO_W - pad, pad, -1, 1],
    [pad, PRO_H - pad, 1, -1],
    [PRO_W - pad, PRO_H - pad, -1, -1],
  ];
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of corners) {
    ctx.moveTo(cx, cy + dy * brk);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * brk, cy);
  }
  ctx.stroke();

  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillStyle = coral;
  ctx.textAlign = 'left';
  ctx.fillText('● STUDIO CUT  [NEBTRA_CODE_MORPH_PRO_v3.0]', pad + 18, pad + 22);

  ctx.fillStyle = muted;
  ctx.textAlign = 'right';
  ctx.fillText(
    `1920×1080  //  60 FPS  //  ${isDark ? 'OBSIDIAN' : 'ALABASTER'}  //  SYNC AUDIO`,
    PRO_W - pad - 18,
    pad + 22
  );

  ctx.textAlign = 'left';
  ctx.fillStyle = muted;
  ctx.fillText(getProPhaseLabel(t), pad + 18, PRO_H - pad - 14);

  const frames = Math.floor((t % 1) * 60);
  const secs = Math.floor(t);
  const totalSecs = Math.floor(PRO_DURATION);
  const totalFrames = Math.floor((PRO_DURATION % 1) * 60);
  const tc = `00:00:0${secs}:${String(frames).padStart(2, '0')} / 00:00:0${totalSecs}:${String(totalFrames).padStart(2, '0')}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = ink;
  ctx.fillText(tc, PRO_W - pad - 18, PRO_H - pad - 14);

  // Bottom progress track
  ctx.fillStyle = `rgba(${inkRgb}, 0.1)`;
  ctx.fillRect(pad, PRO_H - pad + 14, PRO_W - pad * 2, 3);
  ctx.fillStyle = coral;
  ctx.fillRect(pad, PRO_H - pad + 14, (PRO_W - pad * 2) * clamp01(t / PRO_DURATION), 3);
  ctx.restore();
}

/**
 * Renders one 1920×1080 60fps broadcast-grade frame of `Code-to-Logo Pro`.
 * Pure `NEBTRA` lockup only (no tagline), true `/` -> coral pillars vertex morph,
 * virtual camera push-in/pull-back + impact recoil, motion-blur shutter ghosts,
 * per-letter staggered `NEBTRA` kinetic reveal, and masked 41° specular glint.
 */
export function renderCodeMorphProFrame(
  ctx: CanvasRenderingContext2D,
  opts: ProRenderOptions
) {
  const { t, isDark, showHud, loop, assets } = opts;

  const bg = isDark ? '#111214' : '#F4F3EF';
  const ink = isDark ? '#F4F3EF' : '#111214';
  const inkRgb = isDark ? '244, 243, 239' : '17, 18, 20';
  const muted = isDark ? '#A3A8B0' : '#555A64';
  const coral = '#FF4D2A';
  const coralHot = '#FF8A6B';

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PRO_W, PRO_H);

  // Seamless shutter exit on loop
  const exitP = loop ? easeInOutQuart(seg(t, 5.78, 6.36)) : 0;
  const masterAlpha = 1 - exitP;

  // ------------------------------------------------------------------
  // 1. VIRTUAL CAMERA RIG (Push-in -> Micro-Recoil -> Pull-back)
  // ------------------------------------------------------------------
  const camPushIn = easeInOutQuart(seg(t, 1.05, 2.26));
  const camPullBack = easeInOutQuint(seg(t, 2.9, 3.85));
  const holdDrift = easeOutQuart(seg(t, 4.35, 5.75)) * 0.018;
  const camZoom = 1.0 + 0.135 * camPushIn - 0.135 * camPullBack + holdDrift;

  // Impact camera micro-recoil along the 41° diagonal vector at t = 2.26s
  const lockImpactU = seg(t, 2.26, 2.66);
  const recoilAmp = impactOsc(lockImpactU) * 6.5;
  const shakeX = recoilAmp * 0.755;
  const shakeY = -recoilAmp * 0.656;

  // ------------------------------------------------------------------
  // 2. BACKGROUND PARALLAX SWISS GRID + VOLUMETRIC CORAL ATMOSPHERE
  // ------------------------------------------------------------------
  const gridIntro = easeOutQuart(seg(t, 0.0, 0.55)) * masterAlpha;
  const parallaxZoom = 1 + (camZoom - 1) * 0.42;

  ctx.save();
  ctx.translate(PRO_W / 2 + shakeX * 0.4, PRO_H / 2 + shakeY * 0.4);
  ctx.scale(parallaxZoom, parallaxZoom);
  ctx.translate(-PRO_W / 2, -PRO_H / 2);

  // Subtle editorial radial vignette
  const vig = ctx.createRadialGradient(PRO_W / 2, PRO_H / 2, 180, PRO_W / 2, PRO_H / 2, 1120);
  if (isDark) {
    vig.addColorStop(0, 'rgba(30, 32, 36, 0.34)');
    vig.addColorStop(1, 'rgba(7, 8, 10, 0.62)');
  } else {
    vig.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    vig.addColorStop(1, 'rgba(17, 18, 20, 0.06)');
  }
  ctx.fillStyle = vig;
  ctx.fillRect(-160, -160, PRO_W + 320, PRO_H + 320);

  // Precision Swiss 96px architectural grid + intersection crosshairs
  if (gridIntro > 0.01) {
    const baseGridAlpha = showHud ? 0.055 : 0.028;
    ctx.strokeStyle = `rgba(${inkRgb}, ${baseGridAlpha * gridIntro})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = 96; gx < PRO_W; gx += 96) {
      ctx.moveTo(gx, -80);
      ctx.lineTo(gx, PRO_H + 80);
    }
    for (let gy = 96; gy < PRO_H; gy += 96) {
      ctx.moveTo(-80, gy);
      ctx.lineTo(PRO_W + 80, gy);
    }
    ctx.stroke();

    // Crosshair + pulse wave radiating from center on Coral Lock (t = 2.26s)
    const waveR = easeOutExpo(seg(t, 2.26, 3.25)) * 1150;
    const waveFade = 1 - seg(t, 2.26, 3.25);

    for (let gx = 192; gx < PRO_W; gx += 192) {
      for (let gy = 192; gy < PRO_H; gy += 192) {
        const dist = Math.hypot(gx - PRO_W / 2, gy - PRO_H / 2);
        const onWave = waveFade > 0 ? Math.max(0, 1 - Math.abs(dist - waveR) / 140) * waveFade : 0;
        const crossAlpha = (0.14 + onWave * 0.65) * gridIntro;
        ctx.strokeStyle = onWave > 0.25 ? `rgba(255, 77, 42, ${crossAlpha})` : `rgba(${inkRgb}, ${crossAlpha * 0.7})`;
        ctx.lineWidth = onWave > 0.25 ? 1.8 : 1;
        const arm = 5 + onWave * 5;
        ctx.beginPath();
        ctx.moveTo(gx - arm, gy);
        ctx.lineTo(gx + arm, gy);
        ctx.moveTo(gx, gy - arm);
        ctx.lineTo(gx, gy + arm);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // ------------------------------------------------------------------
  // 3. FOREGROUND CAMERA STAGE
  // ------------------------------------------------------------------
  ctx.save();
  if (exitP > 0) {
    ctx.globalAlpha = masterAlpha;
    ctx.translate(0, -32 * exitP);
  }
  ctx.translate(PRO_W / 2 + shakeX, PRO_H / 2 + shakeY);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-PRO_W / 2, -PRO_H / 2);

  // Core choreography timing variables
  const introU = seg(t, 0.1, 0.88);
  const morphU = seg(t, 1.15, 2.28);
  const morphP = easeInOutQuint(morphU);
  const glideU = seg(t, 2.92, 3.74);
  const glideP = easeInOutQuint(glideU);

  // Exact lockup proportions (NEBTRA only: icon 185×180 + gap 53 + wordmark 476×96 = 714×180)
  const scale = lerp(1.78, 1.52, glideP);
  const fullLockupW = 714 * scale;
  const iconW = 185 * scale;
  const iconH = 180 * scale;

  const centerIconX = (PRO_W - iconW) / 2;
  const finalIconX = (PRO_W - fullLockupW) / 2;
  const iconX = lerp(centerIconX, finalIconX, glideP);
  const iconY = (PRO_H - iconH) / 2;

  const markCenterX = iconX + iconW / 2;
  const markCenterY = iconY + iconH / 2;

  // Soft volumetric coral backlight behind the mark (subtle & controlled)
  const igniteGlow = easeOutQuart(seg(t, 0.38, 0.95)) * (1 - seg(t, 1.65, 2.15)) * 0.55;
  const lockGlow =
    easeOutExpo(seg(t, 2.24, 2.46)) * (0.85 - 0.52 * easeOutQuart(seg(t, 2.55, 3.65)));
  const ambientBreathe =
    t > 3.65 ? (0.18 + 0.07 * Math.sin((t - 3.65) * 2.6)) * (1 - exitP) : 0;
  const glowStrength = Math.min(1, igniteGlow + lockGlow + ambientBreathe);

  if (glowStrength > 0.01) {
    const glowR = lerp(240, 340, lockGlow);
    const radGrad = ctx.createRadialGradient(
      markCenterX,
      markCenterY,
      10,
      markCenterX,
      markCenterY,
      glowR
    );
    const maxA = isDark ? 0.28 : 0.16;
    radGrad.addColorStop(0, `rgba(255, 77, 42, ${maxA * glowStrength})`);
    radGrad.addColorStop(0.55, `rgba(255, 77, 42, ${maxA * 0.25 * glowStrength})`);
    radGrad.addColorStop(1, 'rgba(255, 77, 42, 0)');
    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(markCenterX, markCenterY, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  // ------------------------------------------------------------------
  // ACT 01A: SIGNAL CORAL LASER HORIZON INIT (0.00s – 0.45s)
  // ------------------------------------------------------------------
  const laserIn = easeOutExpo(seg(t, 0.0, 0.24));
  const laserOut = 1 - easeInOutQuart(seg(t, 0.22, 0.48));
  if (laserIn > 0 && laserOut > 0.01) {
    const halfSpan = 520 * laserIn;
    ctx.save();
    ctx.globalAlpha = laserOut * masterAlpha;
    const lg = ctx.createLinearGradient(PRO_W / 2 - halfSpan, 0, PRO_W / 2 + halfSpan, 0);
    lg.addColorStop(0, 'rgba(255, 77, 42, 0)');
    lg.addColorStop(0.5, coral);
    lg.addColorStop(1, 'rgba(255, 77, 42, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(PRO_W / 2 - halfSpan, PRO_H / 2 - 1.5, halfSpan * 2, 3);
    ctx.restore();
  }

  // Minimalist typed code prompt above `< / >`
  if (t >= 0.18 && t <= 1.28) {
    const promptIn = seg(t, 0.18, 0.62);
    const promptOut = 1 - easeInOutQuart(seg(t, 0.96, 1.26));
    const fullStr = '01 // <CODE />  →  NEBTRA';
    const chars = Math.max(1, Math.floor(promptIn * fullStr.length));
    const text = fullStr.slice(0, chars);
    if (promptOut > 0.01) {
      ctx.save();
      ctx.globalAlpha = promptOut * 0.85 * masterAlpha;
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.fillText(text, PRO_W / 2, PRO_H / 2 - 224);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------
  // ACT 02 GUIDES: PRECISION COMPASS ARCS + 41° CONSTRUCTION RAILS
  // ------------------------------------------------------------------
  const compassAlpha =
    easeOutQuart(seg(t, 1.15, 1.45)) * (1 - easeInOutQuart(seg(t, 2.08, 2.42)));
  if (compassAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = compassAlpha * masterAlpha;
    const r = 228;

    // Outer faint ring
    ctx.strokeStyle = `rgba(${inkRgb}, 0.12)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(markCenterX, markCenterY, r, 0, Math.PI * 2);
    ctx.stroke();

    // Dual sweeping coral degree arcs
    ctx.strokeStyle = coral;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(
      markCenterX,
      markCenterY,
      r,
      -Math.PI * 0.78,
      -Math.PI * 0.78 + morphP * Math.PI * 0.5
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      markCenterX,
      markCenterY,
      r,
      Math.PI * 0.22,
      Math.PI * 0.22 + morphP * Math.PI * 0.5
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Live degree readout
    const degVal = Math.round(morphP * 90);
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillStyle = coral;
    ctx.textAlign = 'center';
    ctx.fillText(`+${String(degVal).padStart(2, '0')}° // 41° AXIS`, markCenterX, markCenterY - r - 18);
    ctx.restore();
  }

  // Parallel 41° alignment rails flashing right as coral pillars lock in
  const railAlpha =
    easeOutQuart(seg(t, 1.92, 2.22)) * (1 - easeInOutQuart(seg(t, 2.34, 2.75)));
  if (railAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = railAlpha * 0.48 * masterAlpha;
    ctx.strokeStyle = coral;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 6]);
    const dx = 310 * 0.755;
    const dy = 310 * 0.656;
    ctx.beginPath();
    ctx.moveTo(markCenterX - dx, markCenterY + dy);
    ctx.lineTo(markCenterX + dx, markCenterY - dy);
    ctx.moveTo(markCenterX - dx, markCenterY - dy);
    ctx.lineTo(markCenterX + dx, markCenterY + dy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // ------------------------------------------------------------------
  // ACT 01–03: TRUE GEOMETRIC SPLIT MORPH OF `/` -> CORAL PILLARS
  // ------------------------------------------------------------------
  const slashIgniteU = seg(t, 0.34, 0.86);
  const slashIgniteP = springCurve(slashIgniteU, 7.6, 10.5);
  const splitMorphU = seg(t, 1.22, 2.26);
  const splitMorphP = easeInOutQuint(splitMorphU);
  const lockSpring = springCurve(seg(t, 2.08, 2.62), 8.2, 14.0);

  if (slashIgniteU > 0) {
    const slashRad = (22 * Math.PI) / 180;
    const halfW = 13.5 * clamp01(slashIgniteU * 2.2);
    const fullH = 216 * clamp01(slashIgniteP);

    // Starting world-space vertices of the split coral `/` halves
    const splitSep = easeOutQuart(seg(t, 1.18, 1.55)) * 22;
    const leftStart = buildSlashHalfWorldPts(
      PRO_W / 2,
      PRO_H / 2,
      'lowerLeft',
      halfW,
      fullH,
      slashRad,
      splitSep
    );
    const rightStart = buildSlashHalfWorldPts(
      PRO_W / 2,
      PRO_H / 2,
      'upperRight',
      halfW,
      fullH,
      slashRad,
      splitSep
    );

    // Exact world-space destination vertices of orangeLeft & orangeRight
    const leftEnd: Pt[] = ORANGE_LEFT_END.map(([px, py]) => [
      iconX + px * scale,
      iconY + py * scale,
    ]);
    const rightEnd: Pt[] = ORANGE_RIGHT_END.map(([px, py]) => [
      iconX + px * scale,
      iconY + py * scale,
    ]);

    // Subtle final magnetic seating snap right before lock (t = 2.08..2.62)
    const seatOvershoot = splitMorphU >= 0.82 ? (1 - lockSpring) * 14 : 0;

    // Velocity-coupled motion blur ghosts while splitting into the N channels
    const splitVel =
      splitMorphU > 0.05 && splitMorphU < 0.94 ? Math.sin(splitMorphU * Math.PI) : 0;
    const ghostSteps = splitVel > 0.15 ? 4 : 0;

    for (let g = ghostSteps; g >= 1; g--) {
      const gu = clamp01(splitMorphU - g * 0.022);
      const gp = easeInOutQuint(gu);
      const gLeft = leftStart.map(
        (sp, i) => [lerp(sp[0], leftEnd[i][0], gp), lerp(sp[1], leftEnd[i][1], gp)] as const
      );
      const gRight = rightStart.map(
        (sp, i) => [lerp(sp[0], rightEnd[i][0], gp), lerp(sp[1], rightEnd[i][1], gp)] as const
      );
      ctx.save();
      ctx.globalAlpha = (0.16 / g) * splitVel * masterAlpha;
      drawWorldPoly(ctx, gLeft, coral);
      drawWorldPoly(ctx, gRight, coral);
      ctx.restore();
    }

    // Current interpolated 4-vertex polygons
    const curLeft: Pt[] = leftStart.map((sp, i) => [
      lerp(sp[0], leftEnd[i][0], splitMorphP),
      lerp(sp[1], leftEnd[i][1], splitMorphP) + seatOvershoot,
    ]);
    const curRight: Pt[] = rightStart.map((sp, i) => [
      lerp(sp[0], rightEnd[i][0], splitMorphP),
      lerp(sp[1], rightEnd[i][1], splitMorphP) - seatOvershoot,
    ]);

    ctx.save();
    ctx.globalAlpha = clamp01(slashIgniteU * 3) * masterAlpha;
    drawWorldPoly(ctx, curLeft, coral);
    drawWorldPoly(ctx, curRight, coral);

    // Hot filament inner gleam during Phase 1 `/` ignition
    const hotCoreAlpha =
      easeOutQuart(seg(t, 0.38, 0.72)) * (1 - easeInOutQuart(seg(t, 1.08, 1.48)));
    if (hotCoreAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = hotCoreAlpha * 0.82 * masterAlpha;
      ctx.translate(PRO_W / 2, PRO_H / 2);
      ctx.rotate(slashRad);
      ctx.fillStyle = coralHot;
      ctx.fillRect(-3.5, -fullH * 0.44, 7, fullH * 0.88);
      ctx.restore();
    }

    // 1.5-frame Swiss impact rim flash on lock
    const flashAlpha =
      easeOutExpo(seg(t, 2.25, 2.29)) * (1 - easeOutQuart(seg(t, 2.29, 2.52)));
    if (flashAlpha > 0.01) {
      ctx.globalAlpha = flashAlpha * 0.85 * masterAlpha;
      drawWorldPoly(ctx, curLeft, '#FFFFFF');
      drawWorldPoly(ctx, curRight, '#FFFFFF');
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------
  // ACT 01–03: INK CHEVRONS (`<` & `>`) SPRING IN + +90° SHUTTER-BLUR MORPH
  // ------------------------------------------------------------------
  if (introU > 0) {
    const drawChevronState = (sampleT: number, alphaMul: number, wireframeOnly: boolean) => {
      const sIntro = seg(sampleT, 0.1, 0.88);
      const sSpring = springCurve(sIntro, 7.0, 10.2);
      const sMorph = easeInOutQuint(seg(sampleT, 1.15, 2.28));
      const sGlide = easeInOutQuint(seg(sampleT, 2.92, 3.74));
      const sScale = lerp(1.78, 1.52, sGlide);
      const sIconW = 185 * sScale;
      const sFullW = 714 * sScale;
      const sIconX = lerp((PRO_W - sIconW) / 2, (PRO_W - sFullW) / 2, sGlide);
      const sIconY = (PRO_H - 180 * sScale) / 2;

      const spread = lerp(355, 174, sSpring);
      const startTop = { x: PRO_W / 2 - spread, y: PRO_H / 2 };
      const startBot = { x: PRO_W / 2 + spread, y: PRO_H / 2 };

      const endTop = {
        x: sIconX + BLACK_TOP_PIVOT.x * sScale,
        y: sIconY + BLACK_TOP_PIVOT.y * sScale,
      };
      const endBot = {
        x: sIconX + BLACK_BOTTOM_PIVOT.x * sScale,
        y: sIconY + BLACK_BOTTOM_PIVOT.y * sScale,
      };

      const arcLift = Math.sin(sMorph * Math.PI) * 42;
      const curTopX = lerp(startTop.x, endTop.x, sMorph);
      const curTopY = lerp(startTop.y, endTop.y, sMorph) - arcLift;
      const curBotX = lerp(startBot.x, endBot.x, sMorph);
      const curBotY = lerp(startBot.y, endBot.y, sMorph) + arcLift;

      const angle = lerp(-Math.PI / 2, 0, sMorph);
      const pop = lerp(1.06, 1.0, sMorph) * (0.84 + 0.16 * clamp01(sSpring));

      // Top Chevron (`<` -> blackTop)
      ctx.save();
      ctx.globalAlpha = clamp01(sIntro * 2.8) * alphaMul * masterAlpha;
      ctx.translate(curTopX, curTopY);
      ctx.rotate(angle);
      ctx.scale(pop, pop);
      ctx.translate(-BLACK_TOP_PIVOT.x * sScale, -BLACK_TOP_PIVOT.y * sScale);
      if (wireframeOnly) {
        strokeLocalPoly(ctx, POLY_BY_ID.blackTop.pts, sScale, coral, 2);
      } else {
        drawLocalPoly(ctx, POLY_BY_ID.blackTop.pts, sScale, ink);
      }
      ctx.restore();

      // Bottom Chevron (`>` -> blackBottom)
      ctx.save();
      ctx.globalAlpha = clamp01(sIntro * 2.8) * alphaMul * masterAlpha;
      ctx.translate(curBotX, curBotY);
      ctx.rotate(angle);
      ctx.scale(pop, pop);
      ctx.translate(-BLACK_BOTTOM_PIVOT.x * sScale, -BLACK_BOTTOM_PIVOT.y * sScale);
      if (wireframeOnly) {
        strokeLocalPoly(ctx, POLY_BY_ID.blackBottom.pts, sScale, coral, 2);
      } else {
        drawLocalPoly(ctx, POLY_BY_ID.blackBottom.pts, sScale, ink);
      }
      ctx.restore();
    };

    // Architectural CAD wireframe ghost leading the solid fill by +35ms during entry & morph
    const wireAlpha =
      (easeOutQuart(seg(t, 0.08, 0.45)) * (1 - seg(t, 0.62, 0.92)) +
        easeOutQuart(seg(t, 1.15, 1.45)) * (1 - seg(t, 2.02, 2.3))) *
      0.55;
    if (wireAlpha > 0.01) {
      drawChevronState(t + 0.038, wireAlpha, true);
    }

    // 5-sample velocity shutter blur during rapid entry or +90° orbital rotation
    const inFastMotion =
      (introU > 0.03 && introU < 0.55) || (morphU > 0.05 && morphU < 0.94);
    if (inFastMotion) {
      const blurEnergy =
        introU < 0.55
          ? Math.sin((introU / 0.55) * Math.PI)
          : Math.sin(morphU * Math.PI);
      for (let s = 4; s >= 1; s--) {
        drawChevronState(Math.max(0, t - s * 0.016), (0.14 / s) * blurEnergy, false);
      }
    }

    // Crisp solid chevrons
    drawChevronState(t, 1.0, false);

    // Subtle crisp edge glint on chevrons at exact lock impact
    const lockEdgeAlpha =
      easeOutExpo(seg(t, 2.25, 2.29)) * (1 - easeOutQuart(seg(t, 2.29, 2.55)));
    if (lockEdgeAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = lockEdgeAlpha * 0.7 * masterAlpha;
      ctx.translate(iconX, iconY);
      strokeLocalPoly(ctx, POLY_BY_ID.blackTop.pts, scale, coral, 2.5);
      strokeLocalPoly(ctx, POLY_BY_ID.blackBottom.pts, scale, coral, 2.5);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------
  // ACT 03: DUAL SHOCK-DIAMONDS + PRECISION SWISS MICRO-SPARKS (2.26s)
  // ------------------------------------------------------------------
  const shockU = seg(t, 2.26, 2.95);
  if (shockU > 0 && shockU < 1) {
    const exp1 = easeOutExpo(shockU);
    const exp2 = easeOutExpo(seg(t, 2.33, 2.98));

    const drawDiamond = (rx: number, ry: number, alpha: number, lw: number, color: string) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * masterAlpha;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(markCenterX, markCenterY - ry);
      ctx.lineTo(markCenterX + rx, markCenterY);
      ctx.lineTo(markCenterX, markCenterY + ry);
      ctx.lineTo(markCenterX - rx, markCenterY);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    };

    drawDiamond(
      (112 + exp1 * 170) * scale * 0.72,
      (98 + exp1 * 148) * scale * 0.72,
      (1 - shockU) * 0.92,
      2.6 * (1 - shockU * 0.5),
      coral
    );

    if (exp2 > 0) {
      drawDiamond(
        (96 + exp2 * 225) * scale * 0.72,
        (84 + exp2 * 196) * scale * 0.72,
        (1 - seg(t, 2.33, 2.98)) * 0.42,
        1.4,
        ink
      );
    }

    // 10 crisp rotated Swiss square sparks shooting along 41° vectors
    for (const sp of IMPACT_SPARKS) {
      const su = seg(t, 2.26 + sp.delay, 2.92 + sp.delay);
      if (su <= 0 || su >= 1) continue;
      const se = easeOutExpo(su);
      const rad = (sp.angleDeg * Math.PI) / 180;
      const r = 74 + se * sp.dist;
      const sx = markCenterX + Math.cos(rad) * r;
      const sy = markCenterY + Math.sin(rad) * r;
      const sz = sp.size * (1 - su * 0.65);

      ctx.save();
      ctx.globalAlpha = (1 - su) * 0.92 * masterAlpha;
      ctx.translate(sx, sy);
      ctx.rotate(rad + se * 1.4);
      ctx.fillStyle = sp.isCoral ? coral : ink;
      ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------
  // ACT 04: PURE `NEBTRA` STAGGERED PER-LETTER KINETIC REVEAL (NO TAGLINE)
  // ------------------------------------------------------------------
  const wordX = iconX + 238 * scale;
  const wordW = 476 * scale;
  const wordH = 96 * scale;
  // Vertically centered cleanly against the 180u icon mark (pure NEBTRA lockup!)
  const wordY = iconY + ((180 - 96) / 2) * scale;

  const wordCanvas = isDark ? assets.wordDark : assets.wordLight;
  const coralWordCanvas = assets.wordCoral;

  const laserSweepU = seg(t, 3.1, 3.92);

  if (assets.ready && wordCanvas && t >= 3.05) {
    const slices = assets.slices;
    const srcW = assets.width || wordCanvas.width;
    const srcH = assets.height || wordCanvas.height;
    const count = slices.length;

    for (let i = 0; i < count; i++) {
      const sl = slices[i];
      const letterStart = 3.12 + i * 0.085;
      const lu = seg(t, letterStart, letterStart + 0.64);
      if (lu <= 0) continue;

      const riseP = springCurve(lu, 8.0, 10.5);
      const trackP = easeOutExpo(lu);

      const destX = wordX + (sl.x / srcW) * wordW;
      const destW = (sl.w / srcW) * wordW;

      const offsetY = (1 - riseP) * 56;
      const offsetX = (1 - trackP) * 20;

      // Masked architectural slot per letter
      ctx.save();
      ctx.beginPath();
      ctx.rect(destX - 10, wordY - 12, destW + 34, wordH + 20);
      ctx.clip();

      // Subtle vertical motion-blur trail while letter snaps upward
      if (lu < 0.42) {
        const ghostAlpha = (1 - lu / 0.42) * 0.24 * masterAlpha;
        ctx.globalAlpha = ghostAlpha;
        ctx.drawImage(
          wordCanvas,
          sl.x,
          0,
          sl.w,
          srcH,
          destX + offsetX + 4,
          wordY + offsetY + 14,
          destW,
          wordH
        );
      }

      // Main crisp letterform
      ctx.globalAlpha = clamp01(lu * 3.4) * masterAlpha;
      ctx.drawImage(
        wordCanvas,
        sl.x,
        0,
        sl.w,
        srcH,
        destX + offsetX,
        wordY + offsetY,
        destW,
        wordH
      );

      // Brief Signal Coral ignition flash on each letter's leading arrival
      const coralFlash =
        coralWordCanvas && lu < 0.46 ? Math.sin((lu / 0.46) * Math.PI) * 0.72 : 0;
      if (coralFlash > 0.02 && coralWordCanvas) {
        ctx.globalAlpha = coralFlash * masterAlpha;
        ctx.drawImage(
          coralWordCanvas,
          sl.x,
          0,
          sl.w,
          srcH,
          destX + offsetX,
          wordY + offsetY,
          destW,
          wordH
        );
      }
      ctx.restore();
    }

    // Signal Coral vertical laser scanner sweeping across `NEBTRA`
    if (laserSweepU > 0 && laserSweepU < 1) {
      const scanP = easeInOutQuart(laserSweepU);
      const scanX = wordX - 10 + (wordW + 20) * scanP;
      const scanAlpha =
        clamp01(seg(t, 3.1, 3.2)) * (1 - clamp01(seg(t, 3.74, 3.92)));

      ctx.save();
      ctx.globalAlpha = scanAlpha * masterAlpha;

      // Trailing soft coral scan tail
      const tailGrad = ctx.createLinearGradient(scanX - 58, 0, scanX, 0);
      tailGrad.addColorStop(0, 'rgba(255, 77, 42, 0)');
      tailGrad.addColorStop(1, 'rgba(255, 77, 42, 0.26)');
      ctx.fillStyle = tailGrad;
      ctx.fillRect(scanX - 58, wordY - 10, 58, wordH + 20);

      // Razor 3px scanner beam
      ctx.fillStyle = coral;
      ctx.fillRect(scanX - 1.5, wordY - 14, 3, wordH + 28);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------
  // ACT 04B–05: MASKED 41° SPECULAR LIGHT GLINT INSIDE LOCKUP ONLY
  // ------------------------------------------------------------------
  const glintU = seg(t, 4.12, 4.92);
  if (glintU > 0 && glintU < 1 && wordCanvas) {
    const buf = getGlintBuffer();
    const bctx = buf?.getContext('2d');
    if (buf && bctx) {
      bctx.clearRect(0, 0, PRO_W, PRO_H);
      bctx.save();
      // Draw complete lockup silhouette as clip mask
      bctx.translate(iconX, iconY);
      drawLocalPoly(bctx, POLY_BY_ID.blackTop.pts, scale, '#FFFFFF');
      drawLocalPoly(bctx, POLY_BY_ID.blackBottom.pts, scale, '#FFFFFF');
      drawLocalPoly(bctx, POLY_BY_ID.orangeLeft.pts, scale, '#FFFFFF');
      drawLocalPoly(bctx, POLY_BY_ID.orangeRight.pts, scale, '#FFFFFF');
      bctx.restore();
      bctx.drawImage(wordCanvas, wordX, wordY, wordW, wordH);

      // Paint 41° specular beam strictly inside the silhouette
      bctx.globalCompositeOperation = 'source-in';
      const gx = iconX - 220 + (fullLockupW + 440) * easeInOutQuart(glintU);
      bctx.save();
      bctx.translate(gx, iconY + iconH / 2);
      bctx.rotate((41 * Math.PI) / 180);
      const grad = bctx.createLinearGradient(-95, 0, 95, 0);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.45, isDark ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 77, 42, 0.34)');
      grad.addColorStop(0.55, isDark ? 'rgba(255, 138, 107, 0.36)' : 'rgba(255, 255, 255, 0.65)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      bctx.fillStyle = grad;
      bctx.fillRect(-95, -iconH * 1.4, 190, iconH * 2.8);
      bctx.restore();
      bctx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.globalAlpha = masterAlpha;
      ctx.drawImage(buf, 0, 0);
      ctx.restore();
    }
  }

  // Subtle architectural precision baseline pulse under the lockup during Hero Hold
  const underU = seg(t, 3.85, 4.55);
  if (underU > 0) {
    const up = easeOutExpo(underU);
    const lineY = iconY + iconH + 54;
    const halfLine = (fullLockupW * 0.5) * up;
    ctx.save();
    ctx.globalAlpha = up * 0.5 * masterAlpha;
    ctx.strokeStyle = `rgba(${inkRgb}, 0.22)`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(PRO_W / 2 - halfLine, lineY);
    ctx.lineTo(PRO_W / 2 + halfLine, lineY);
    ctx.stroke();

    // Small center coral anchor diamond on the hairline
    ctx.fillStyle = coral;
    ctx.translate(PRO_W / 2, lineY);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3.5, -3.5, 7, 7);
    ctx.restore();
  }

  ctx.restore(); // end camera stage

  // Optional Studio Director HUD
  if (showHud) {
    drawProHud(ctx, t, isDark);
  }

  ctx.restore();
}
