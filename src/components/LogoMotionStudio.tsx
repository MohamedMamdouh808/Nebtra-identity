import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clapperboard,
  Code2,
  Download,
  Film,
  Grid,
  Maximize2,
  Moon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { PSD_ICON_LAYERS } from '../data/brandData';
import {
  createTintedCanvas,
  extractWordmarkSlices,
  PRO_CHAPTERS,
  PRO_DURATION,
  PRO_EXPORT_DURATION,
  PRO_HOLD_STOP,
  renderCodeMorphProFrame,
  type ProWordmarkAssets,
} from './codeMorphPro';
import { MotionSoundController } from './motionAudio';

interface LogoMotionStudioProps {
  siteTheme: 'light' | 'dark';
  onPushLog: (tag: string, message: string) => void;
  onShowToast: (msg: string) => void;
}

type StudioTab = 'codeMorph' | 'official' | 'vector' | 'codeMorphPro';

const W = 1920;
const H = 1080;

// Durations per vector engine mode
const VECTOR_DURATION = 5.2;
const VECTOR_HOLD_STOP = 4.35;

const MORPH_DURATION = 5.8;
const MORPH_HOLD_STOP = 4.95;

// Calibrated motion easing functions
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutQuart = (x: number) => 1 - Math.pow(1 - x, 4);
const easeInOutQuart = (x: number) =>
  x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
const easeInOutQuint = (x: number) =>
  x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
const easeOutBack = (x: number) => {
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const seg = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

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

// Geometric centroids of the two black chevron layers in normalized 185x180 space
const BLACK_TOP_PIVOT = { x: 63.5, y: 55.5 };
const BLACK_BOTTOM_PIVOT = { x: 121.5, y: 124.5 };

function createTintedBitmap(
  img: HTMLImageElement,
  color: string
): HTMLCanvasElement {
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

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  pts: readonly (readonly [number, number])[],
  scale: number,
  fill: string
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const sx = px * scale;
    const sy = py * scale;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
  ctx.fill();
}

export const LogoMotionStudio: React.FC<LogoMotionStudioProps> = ({
  siteTheme,
  onPushLog,
  onShowToast,
}) => {
  // Default to the new <> Code-to-Logo Morph reel so users see it immediately
  const [activeTab, setActiveTab] = useState<StudioTab>('codeMorph');

  // ------------------------------------------------------------------
  // OFFICIAL CINEMATIC MP4 VIDEO STATE
  // ------------------------------------------------------------------
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoSrc = `${import.meta.env.BASE_URL}assets/nebtra-official-motion-reel.mp4`;
  const [vidPlaying, setVidPlaying] = useState(true);
  const [vidMuted, setVidMuted] = useState(true);
  const [vidLoop, setVidLoop] = useState(true);
  const [vidSpeed, setVidSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [vidTime, setVidTime] = useState(0);
  const [vidDuration, setVidDuration] = useState(10.0);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = vidSpeed;
  }, [vidSpeed, activeTab]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (activeTab === 'official') {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReduced) {
        v.play()
          .then(() => setVidPlaying(true))
          .catch(() => setVidPlaying(false));
      } else {
        setVidPlaying(false);
      }
    } else {
      v.pause();
      setVidPlaying(false);
    }
  }, [activeTab]);

  const toggleVidPlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setVidPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setVidPlaying(false);
    }
  };

  const handleVidReplay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().then(() => setVidPlaying(true)).catch(() => {});
    onPushLog('MOTION', 'Replayed NEBTRA Official Cinematic Logo Film (MP4)');
  };

  const handleVidFullscreen = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.requestFullscreen) {
      v.requestFullscreen().catch(() => {});
    }
  };

  // ------------------------------------------------------------------
  // SHARED 60FPS 1080P CANVAS STUDIO STATE (codeMorph & vector)
  // ------------------------------------------------------------------
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  const [reelTheme, setReelTheme] = useState<'dark' | 'light'>('dark');
  const [themeLockedByUser, setThemeLockedByUser] = useState(false);
  const [playing, setPlaying] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [loop, setLoop] = useState(true);
  const [showHud, setShowHud] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [displayTime, setDisplayTime] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [proMuted, setProMuted] = useState(false);
  const [soundEngine] = useState(() => new MotionSoundController());

  const isCanvasTab =
    activeTab === 'codeMorph' || activeTab === 'vector' || activeTab === 'codeMorphPro';
  const activeDuration =
    activeTab === 'codeMorphPro'
      ? PRO_DURATION
      : activeTab === 'codeMorph'
        ? MORPH_DURATION
        : VECTOR_DURATION;
  const activeHoldStop =
    activeTab === 'codeMorphPro'
      ? PRO_HOLD_STOP
      : activeTab === 'codeMorph'
        ? MORPH_HOLD_STOP
        : VECTOR_HOLD_STOP;

  const masksRef = useRef<{
    wordDark?: HTMLCanvasElement;
    wordLight?: HTMLCanvasElement;
    tagDark?: HTMLCanvasElement;
    tagLight?: HTMLCanvasElement;
    ready: boolean;
  }>({ ready: false });

  const proAssetsRef = useRef<ProWordmarkAssets>({
    slices: [],
    width: 0,
    height: 0,
    ready: false,
  });

  useEffect(() => {
    if (!themeLockedByUser) {
      setReelTheme(siteTheme);
    }
  }, [siteTheme, themeLockedByUser]);

  // Reset timeline cleanly when switching between canvas motion reels
  useEffect(() => {
    if (isCanvasTab) {
      timeRef.current = 0;
      setDisplayTime(0);
      soundEngine.resetCycle(0);
    }
  }, [activeTab, isCanvasTab, soundEngine]);

  useEffect(() => {
    const base = import.meta.env.BASE_URL;
    const wordImg = new Image();
    const tagImg = new Image();
    let loaded = 0;

    const onDone = () => {
      loaded += 1;
      if (loaded === 2) {
        const wordDark = createTintedBitmap(wordImg, '#F4F3EF');
        const wordLight = createTintedBitmap(wordImg, '#111214');
        const wordCoral = createTintedCanvas(wordImg, '#FF4D2A');

        masksRef.current = {
          wordDark,
          wordLight,
          tagDark: createTintedBitmap(tagImg, '#F4F3EF'),
          tagLight: createTintedBitmap(tagImg, '#111214'),
          ready: true,
        };

        proAssetsRef.current = {
          wordDark,
          wordLight,
          wordCoral,
          slices: extractWordmarkSlices(wordDark),
          width: wordDark.width,
          height: wordDark.height,
          ready: true,
        };
      }
    };

    wordImg.crossOrigin = 'anonymous';
    tagImg.crossOrigin = 'anonymous';
    wordImg.onload = onDone;
    tagImg.onload = onDone;
    wordImg.src = `${base}assets/nebtra-wordmark-mask.png`;
    tagImg.src = `${base}assets/nebtra-tagline-mask.png`;
  }, []);

  // Helper: Draw Shared Director's Cut Telemetry HUD
  const drawDirectorHud = (
    ctx: CanvasRenderingContext2D,
    t: number,
    duration: number,
    reelLabel: string,
    phaseLabel: string,
    isDark: boolean
  ) => {
    const ink = isDark ? '#F4F3EF' : '#111214';
    const inkRgb = isDark ? '244, 243, 239' : '17, 18, 20';
    const muted = isDark ? '#A3A8B0' : '#555A64';
    const coral = '#FF4D2A';
    const pad = 56;
    const brk = 26;

    ctx.save();
    ctx.strokeStyle = `rgba(${inkRgb}, 0.28)`;
    ctx.lineWidth = 2;

    const corners: [number, number, number, number][] = [
      [pad, pad, 1, 1],
      [W - pad, pad, -1, 1],
      [pad, H - pad, 1, -1],
      [W - pad, H - pad, -1, -1],
    ];
    ctx.beginPath();
    for (const [cx, cy, dx, dy] of corners) {
      ctx.moveTo(cx, cy + dy * brk);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * brk, cy);
    }
    ctx.stroke();

    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillStyle = coral;
    ctx.textAlign = 'left';
    ctx.fillText(`● REC  [${reelLabel}]`, pad + 18, pad + 24);

    ctx.fillStyle = muted;
    ctx.textAlign = 'right';
    ctx.fillText(
      `1920×1080  //  60 FPS  //  ${isDark ? 'OBSIDIAN CUT' : 'ALABASTER CUT'}`,
      W - pad - 18,
      pad + 24
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.fillText(phaseLabel, pad + 18, H - pad - 14);

    const frames = Math.floor((t % 1) * 60);
    const secs = Math.floor(t);
    const totalSecs = Math.floor(duration);
    const totalFrames = Math.floor((duration % 1) * 60);
    const tc = `00:00:0${secs}:${String(frames).padStart(2, '0')} / 00:00:0${totalSecs}:${String(totalFrames).padStart(2, '0')}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.fillText(tc, W - pad - 18, H - pad - 14);

    ctx.fillStyle = `rgba(${inkRgb}, 0.1)`;
    ctx.fillRect(pad, H - pad + 14, W - pad * 2, 3);
    ctx.fillStyle = coral;
    ctx.fillRect(pad, H - pad + 14, (W - pad * 2) * (t / duration), 3);
    ctx.restore();
  };

  // ==================================================================
  // RENDERER A: `< >` CODE BRACKETS → NEBTRA LOGO MORPH (5.80s · 60fps)
  // ==================================================================
  const renderCodeMorphFrame = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isDark = reelTheme === 'dark';
      const bg = isDark ? '#111214' : '#F4F3EF';
      const ink = isDark ? '#F4F3EF' : '#111214';
      const inkRgb = isDark ? '244, 243, 239' : '17, 18, 20';
      const muted = isDark ? '#A3A8B0' : '#555A64';
      const coral = '#FF4D2A';

      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const exitT = loop ? easeInOutQuart(seg(t, 5.2, 5.75)) : 0;

      // Subtle architectural grid background
      if (showHud) {
        const gridAlpha = easeOutQuart(seg(t, 0.0, 0.55)) * (1 - exitT);
        ctx.strokeStyle = `rgba(${inkRgb}, ${0.05 * gridAlpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = 96; gx < W; gx += 96) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
        }
        for (let gy = 96; gy < H; gy += 96) {
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
        }
        ctx.stroke();
      }

      // ----------------------------------------------------------------
      // Layout coordinates & smooth morph timeline
      // ----------------------------------------------------------------
      const introP = easeOutExpo(seg(t, 0.08, 0.72));
      const morphP = easeInOutQuint(seg(t, 1.25, 2.35)); // -90deg < >  --->  0deg interlocking ^ v
      const coralP = easeOutExpo(seg(t, 2.08, 2.82)); // Orange pillars slice in
      const glideP = easeInOutQuart(seg(t, 2.78, 3.55)); // Slide left to lockup
      const wordP = easeOutExpo(seg(t, 3.05, 3.82)); // NEBTRA wordmark wipe
      const tagP = easeOutQuart(seg(t, 3.42, 4.08)); // Tagline rise

      // Final lockup scale & position (exact 715x180 ratio)
      const scale = lerp(1.75, 1.48, glideP);
      const fullLockupW = 715 * scale;
      const iconW = 185 * scale;
      const iconH = 180 * scale;

      const centerIconX = (W - iconW) / 2;
      const finalIconX = (W - fullLockupW) / 2;
      const iconX = lerp(centerIconX, finalIconX, glideP);
      const iconY = (H - iconH) / 2 - 14;

      ctx.save();
      if (exitT > 0) {
        ctx.globalAlpha = 1 - exitT;
        ctx.translate(0, -24 * exitT);
      }

      // ----------------------------------------------------------------
      // PHASE 1: Subtle code-tag prompt & Signal Coral `/` slash between < >
      // ----------------------------------------------------------------
      const slashIn = easeOutExpo(seg(t, 0.32, 0.85));
      const slashOut = 1 - easeInOutQuart(seg(t, 1.38, 2.02));

      // Subtle "<CODE />" hint above the brackets before morphing
      if (t < 1.55) {
        const hintAlpha =
          easeOutQuart(seg(t, 0.25, 0.65)) * (1 - easeInOutQuart(seg(t, 1.05, 1.48)));
        if (hintAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = hintAlpha;
          ctx.fillStyle = muted;
          ctx.font = '600 18px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('// INIT: CODE_BRACKETS  →  GEOMETRIC_MARK', W / 2, H / 2 - 205);
          ctx.restore();
        }
      }

      // Central Signal Coral `/` slash inside `< / >` that tilts & splits as brackets rotate
      if (slashIn > 0 && slashOut > 0.01) {
        const scx = W / 2;
        const scy = H / 2 - 14;
        const splitSep = easeInOutQuart(seg(t, 1.35, 2.05)) * 120;
        const slashRot = lerp((22 * Math.PI) / 180, 0, easeInOutQuart(seg(t, 1.35, 1.95)));
        const slashH = 186 * slashIn;

        ctx.save();
        ctx.globalAlpha = slashOut;
        ctx.fillStyle = coral;

        // Left-lower half splitting toward Orange Bottom Left
        ctx.save();
        ctx.translate(scx - splitSep, scy + splitSep * 0.28);
        ctx.rotate(slashRot);
        ctx.fillRect(-10, -slashH * 0.5, 20, slashH);
        ctx.restore();

        // Right-upper half splitting toward Orange Top Right (appears once split starts)
        if (splitSep > 1) {
          ctx.save();
          ctx.translate(scx + splitSep, scy - splitSep * 0.28);
          ctx.rotate(slashRot);
          ctx.fillRect(-10, -slashH * 0.5, 20, slashH);
          ctx.restore();
        }
        ctx.restore();
      }

      // Circular rotational arc guide during the +90deg bracket morph
      const arcAlpha =
        easeOutQuart(seg(t, 1.25, 1.55)) * (1 - easeInOutQuart(seg(t, 2.15, 2.55)));
      if (arcAlpha > 0.01) {
        const acx = iconX + iconW / 2;
        const acy = iconY + iconH / 2;
        ctx.save();
        ctx.globalAlpha = arcAlpha * 0.55;
        ctx.strokeStyle = coral;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.arc(acx, acy, 208, -Math.PI * 0.78, -Math.PI * 0.78 + morphP * Math.PI * 0.52);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(acx, acy, 208, Math.PI * 0.22, Math.PI * 0.22 + morphP * Math.PI * 0.52);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // ----------------------------------------------------------------
      // PHASE 2: THE EXACT 2 BLACK ELEMENTS AS `<` AND `>` ROTATING +90° INTO `N`
      // ----------------------------------------------------------------
      // Starting `<` and `>` positions (clean wide code bracket spread around center)
      const bracketSpread = lerp(240, 178, introP);
      const startTopCenter = { x: W / 2 - bracketSpread, y: H / 2 - 14 };
      const startBotCenter = { x: W / 2 + bracketSpread, y: H / 2 - 14 };

      // Final exact PSD positions of each chevron's pivot inside the mark
      const endTopCenter = {
        x: iconX + BLACK_TOP_PIVOT.x * scale,
        y: iconY + BLACK_TOP_PIVOT.y * scale,
      };
      const endBotCenter = {
        x: iconX + BLACK_BOTTOM_PIVOT.x * scale,
        y: iconY + BLACK_BOTTOM_PIVOT.y * scale,
      };

      // Slight graceful orbital curve during the 90° swing so they interlock cleanly
      const swingArc = Math.sin(morphP * Math.PI) * 34;

      const curTopX = lerp(startTopCenter.x, endTopCenter.x, morphP);
      const curTopY = lerp(startTopCenter.y, endTopCenter.y, morphP) - swingArc;

      const curBotX = lerp(startBotCenter.x, endBotCenter.x, morphP);
      const curBotY = lerp(startBotCenter.y, endBotCenter.y, morphP) + swingArc;

      // Exact angle: -90° (-PI/2) makes blackTop point LEFT (`<`) and blackBottom point RIGHT (`>`)
      // Rotating +90° clockwise to 0° locks them into exact PSD orientation!
      const angle = lerp(-Math.PI / 2, 0, morphP);
      const bracketScale = lerp(1.06, 1.0, morphP) * (0.86 + 0.14 * easeOutBack(introP));

      if (introP > 0) {
        // Draw `<` ---> Icon - Black Top
        ctx.save();
        ctx.globalAlpha = clamp01(introP * 2.4) * (1 - exitT);
        ctx.translate(curTopX, curTopY);
        ctx.rotate(angle);
        ctx.scale(bracketScale, bracketScale);
        ctx.translate(-BLACK_TOP_PIVOT.x * scale, -BLACK_TOP_PIVOT.y * scale);
        drawPolygon(ctx, POLY_BY_ID.blackTop.pts, scale, ink);
        ctx.restore();

        // Draw `>` ---> Icon - Black Bottom
        ctx.save();
        ctx.globalAlpha = clamp01(introP * 2.4) * (1 - exitT);
        ctx.translate(curBotX, curBotY);
        ctx.rotate(angle);
        ctx.scale(bracketScale, bracketScale);
        ctx.translate(-BLACK_BOTTOM_PIVOT.x * scale, -BLACK_BOTTOM_PIVOT.y * scale);
        drawPolygon(ctx, POLY_BY_ID.blackBottom.pts, scale, ink);
        ctx.restore();
      }

      // ----------------------------------------------------------------
      // PHASE 3: SIGNAL CORAL PILLARS SLICE IN & LOCK THE LOGO
      // ----------------------------------------------------------------
      if (coralP > 0) {
        // Orange Bottom Left rises sharply into its exact 41° cut channel
        ctx.save();
        ctx.globalAlpha = clamp01(coralP * 2.2) * (1 - exitT);
        ctx.translate(iconX, iconY + (1 - coralP) * 140);
        drawPolygon(ctx, POLY_BY_ID.orangeLeft.pts, scale, coral);
        ctx.restore();

        // Orange Top Right drops sharply into its exact 180° mirror channel
        ctx.save();
        ctx.globalAlpha = clamp01(coralP * 2.2) * (1 - exitT);
        ctx.translate(iconX, iconY - (1 - coralP) * 140);
        drawPolygon(ctx, POLY_BY_ID.orangeRight.pts, scale, coral);
        ctx.restore();
      }

      // Crisp geometric Signal Coral lock-in shock-diamond
      const impactP = seg(t, 2.32, 2.86);
      if (impactP > 0 && impactP < 1) {
        const exp = easeOutExpo(impactP);
        const icx = iconX + iconW / 2;
        const icy = iconY + iconH / 2;
        const rx = (118 + exp * 135) * scale * 0.7;
        const ry = (102 + exp * 116) * scale * 0.7;
        ctx.save();
        ctx.strokeStyle = coral;
        ctx.globalAlpha = (1 - impactP) * 0.88;
        ctx.lineWidth = 2.6 * (1 - impactP * 0.6);
        ctx.beginPath();
        ctx.moveTo(icx, icy - ry);
        ctx.lineTo(icx + rx, icy);
        ctx.lineTo(icx, icy + ry);
        ctx.lineTo(icx - rx, icy);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // ----------------------------------------------------------------
      // PHASE 4: EXACT PSD WORDMARK WIPE & TAGLINE RISE
      // ----------------------------------------------------------------
      const wordX = iconX + 238 * scale;
      const wordY = iconY + 21 * scale;
      const wordW = 476 * scale;
      const wordH = 96 * scale;

      const tagX = iconX + 237 * scale;
      const tagY = iconY + 137 * scale;
      const tagW = 478 * scale;
      const tagH = 28 * scale;

      const wordCanvas = isDark ? masksRef.current.wordDark : masksRef.current.wordLight;
      const tagCanvas = isDark ? masksRef.current.tagDark : masksRef.current.tagLight;

      if (wordP > 0 && wordCanvas) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(wordX - 4, wordY - 6, (wordW + 8) * wordP, wordH + 12);
        ctx.clip();
        ctx.drawImage(wordCanvas, wordX + (1 - wordP) * -32, wordY, wordW, wordH);
        ctx.restore();

        const barAlpha = clamp01(seg(t, 3.02, 3.14)) * (1 - clamp01(seg(t, 3.72, 3.94)));
        if (barAlpha > 0.01) {
          ctx.save();
          ctx.fillStyle = coral;
          ctx.globalAlpha = barAlpha * (1 - exitT);
          ctx.fillRect(wordX + wordW * wordP, wordY - 8, 4, wordH + 16);
          ctx.restore();
        }
      }

      if (tagP > 0 && tagCanvas) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(tagX - 4, tagY - 4, tagW + 8, tagH + 8);
        ctx.clip();
        ctx.globalAlpha = tagP * 0.92 * (1 - exitT);
        ctx.drawImage(tagCanvas, tagX, tagY + (1 - tagP) * 26, tagW, tagH);
        ctx.restore();
      }

      // Diagonal Specular Sweep across complete lockup
      const sweepP = seg(t, 3.95, 4.62);
      if (sweepP > 0 && sweepP < 1) {
        const sx = iconX - 180 + (fullLockupW + 360) * easeInOutQuart(sweepP);
        ctx.save();
        ctx.beginPath();
        ctx.rect(iconX - 8, iconY - 8, fullLockupW + 16, iconH + 16);
        ctx.clip();
        ctx.translate(sx, iconY + iconH / 2);
        ctx.rotate((24 * Math.PI) / 180);
        const grad = ctx.createLinearGradient(-70, 0, 70, 0);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.5, isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 77, 42, 0.16)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-70, -iconH, 140, iconH * 2);
        ctx.restore();
      }

      // Lower Swiss Sign-Off
      const subP = easeOutExpo(seg(t, 3.72, 4.35));
      if (subP > 0) {
        const ruleY = iconY + iconH + 74;
        const ruleHalf = (fullLockupW / 2) * subP;
        ctx.save();
        ctx.globalAlpha = subP * (1 - exitT);
        ctx.strokeStyle = `rgba(${inkRgb}, 0.2)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 - ruleHalf, ruleY);
        ctx.lineTo(W / 2 + ruleHalf, ruleY);
        ctx.stroke();

        ctx.fillStyle = muted;
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          '<CODE />  →  NEBTRA  //  STRUCTURED WORKFLOW. SHARED VENTURES.',
          W / 2,
          ruleY + 38
        );
        ctx.restore();
      }

      ctx.restore();

      if (showHud) {
        const phaseLabel =
          t < 1.25
            ? '01 / < / > CODE BRACKETS'
            : t < 2.25
              ? '02 / +90° CHEVRON ROTATION MORPH'
              : t < 2.95
                ? '03 / SIGNAL CORAL ANCHOR LOCK'
                : t < 4.05
                  ? '04 / WORDMARK SLIT REVEAL'
                  : t < 5.2
                    ? '05 / HERO BRAND HOLD'
                    : '06 / SEAMLESS LOOP RESET';
        drawDirectorHud(ctx, t, MORPH_DURATION, 'NEBTRA_CODE_MORPH_v2.0', phaseLabel, isDark);
      }
    },
    [reelTheme, showHud, loop]
  );

  // ==================================================================
  // RENDERER B: KINETIC 4-LAYER PSD ASSEMBLY (5.20s · 60fps)
  // ==================================================================
  const renderVectorAssemblyFrame = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isDark = reelTheme === 'dark';
      const bg = isDark ? '#111214' : '#F4F3EF';
      const ink = isDark ? '#F4F3EF' : '#111214';
      const inkRgb = isDark ? '244, 243, 239' : '17, 18, 20';
      const muted = isDark ? '#A3A8B0' : '#555A64';
      const coral = '#FF4D2A';

      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const gridAlpha =
        easeOutQuart(seg(t, 0.0, 0.7)) * (1 - easeInOutQuart(seg(t, 4.55, 5.15)));
      if (showHud) {
        ctx.strokeStyle = `rgba(${inkRgb}, ${0.055 * gridAlpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = 96; gx < W; gx += 96) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
        }
        for (let gy = 96; gy < H; gy += 96) {
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
        }
        ctx.stroke();
      }

      const crossIn = easeOutExpo(seg(t, 0.02, 0.62));
      const crossFade = 1 - easeInOutQuart(seg(t, 1.55, 2.25));
      if (crossIn > 0 && crossFade > 0.01) {
        ctx.save();
        ctx.globalAlpha = crossFade;
        const cx = W / 2;
        const cy = H / 2;
        const arm = 290 * crossIn;
        ctx.strokeStyle = `rgba(${inkRgb}, 0.24)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - arm, cy);
        ctx.lineTo(cx + arm, cy);
        ctx.moveTo(cx, cy - arm * 0.75);
        ctx.lineTo(cx, cy + arm * 0.75);
        ctx.stroke();

        const dArm = 360 * easeOutExpo(seg(t, 0.14, 0.75));
        const dx = dArm * 0.757;
        const dy = dArm * 0.653;
        ctx.strokeStyle = `rgba(255, 77, 42, 0.45)`;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy - dy);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.moveTo(cx - dx, cy + dy);
        ctx.lineTo(cx + dx, cy - dy);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = coral;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 10 + (1 - crossIn) * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const glideT = easeInOutQuart(seg(t, 1.52, 2.38));
      const exitT = loop ? easeInOutQuart(seg(t, 4.55, 5.12)) : 0;

      const scale = 1.62 - 0.14 * glideT;
      const fullLockupW = 715 * scale;
      const iconW = 185 * scale;
      const iconH = 180 * scale;

      const startIconX = (W - iconW) / 2;
      const endIconX = (W - fullLockupW) / 2;
      const iconX = startIconX + (endIconX - startIconX) * glideT;
      const iconY = (H - iconH) / 2 - 14;

      ctx.save();
      if (exitT > 0) {
        ctx.globalAlpha = 1 - exitT;
        ctx.translate(0, -28 * exitT);
      }

      const impactP = seg(t, 1.24, 1.72);
      if (impactP > 0 && impactP < 1) {
        const exp = easeOutExpo(impactP);
        const icx = iconX + iconW / 2;
        const icy = iconY + iconH / 2;
        const rx = (115 + exp * 135) * scale * 0.72;
        const ry = (100 + exp * 116) * scale * 0.72;
        ctx.save();
        ctx.strokeStyle = coral;
        ctx.globalAlpha = (1 - impactP) * 0.85;
        ctx.lineWidth = 2.5 * (1 - impactP * 0.6);
        ctx.beginPath();
        ctx.moveTo(icx, icy - ry);
        ctx.lineTo(icx + rx, icy);
        ctx.lineTo(icx, icy + ry);
        ctx.lineTo(icx - rx, icy);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      const layerSpecs: Record<
        string,
        { start: number; end: number; fromX: number; fromY: number }
      > = {
        orangeLeft: { start: 0.42, end: 1.05, fromX: 0, fromY: 165 },
        orangeRight: { start: 0.42, end: 1.05, fromX: 0, fromY: -165 },
        blackTop: { start: 0.66, end: 1.32, fromX: -145, fromY: -125 },
        blackBottom: { start: 0.66, end: 1.32, fromX: 145, fromY: 125 },
      };

      for (const poly of PARSED_POLYS) {
        const spec = layerSpecs[poly.id];
        const rawP = seg(t, spec.start, spec.end);
        if (rawP <= 0) continue;

        const moveP = easeOutExpo(rawP);
        const popScale = 0.9 + 0.1 * easeOutBack(clamp01(rawP * 1.08));
        const ox = spec.fromX * (1 - moveP);
        const oy = spec.fromY * (1 - moveP);

        ctx.save();
        ctx.globalAlpha = clamp01(rawP * 2.2) * (1 - exitT);
        const mcx = iconX + 92.5 * scale;
        const mcy = iconY + 90 * scale;
        ctx.translate(mcx + ox, mcy + oy);
        ctx.scale(popScale, popScale);
        ctx.translate(-92.5 * scale, -90 * scale);
        drawPolygon(ctx, poly.pts, scale, poly.role === 'accent' ? coral : ink);
        ctx.restore();
      }

      const wordX = iconX + 238 * scale;
      const wordY = iconY + 21 * scale;
      const wordW = 476 * scale;
      const wordH = 96 * scale;

      const tagX = iconX + 237 * scale;
      const tagY = iconY + 137 * scale;
      const tagW = 478 * scale;
      const tagH = 28 * scale;

      const wordReveal = easeOutExpo(seg(t, 1.85, 2.58));
      const wordCanvas = isDark ? masksRef.current.wordDark : masksRef.current.wordLight;
      const tagCanvas = isDark ? masksRef.current.tagDark : masksRef.current.tagLight;

      if (wordReveal > 0 && wordCanvas) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(wordX - 4, wordY - 6, (wordW + 8) * wordReveal, wordH + 12);
        ctx.clip();
        ctx.drawImage(wordCanvas, wordX + (1 - wordReveal) * -36, wordY, wordW, wordH);
        ctx.restore();

        const barAlpha =
          clamp01(seg(t, 1.82, 1.94)) * (1 - clamp01(seg(t, 2.48, 2.72)));
        if (barAlpha > 0.01) {
          ctx.save();
          ctx.fillStyle = coral;
          ctx.globalAlpha = barAlpha * (1 - exitT);
          ctx.fillRect(wordX + wordW * wordReveal, wordY - 8, 4, wordH + 16);
          ctx.restore();
        }
      }

      const tagReveal = easeOutQuart(seg(t, 2.22, 2.86));
      if (tagReveal > 0 && tagCanvas) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(tagX - 4, tagY - 4, tagW + 8, tagH + 8);
        ctx.clip();
        ctx.globalAlpha = tagReveal * 0.92 * (1 - exitT);
        ctx.drawImage(tagCanvas, tagX, tagY + (1 - tagReveal) * 26, tagW, tagH);
        ctx.restore();
      }

      const sweepP = seg(t, 2.88, 3.58);
      if (sweepP > 0 && sweepP < 1) {
        const sx = iconX - 180 + (fullLockupW + 360) * easeInOutQuart(sweepP);
        ctx.save();
        ctx.beginPath();
        ctx.rect(iconX - 8, iconY - 8, fullLockupW + 16, iconH + 16);
        ctx.clip();
        ctx.translate(sx, iconY + iconH / 2);
        ctx.rotate((24 * Math.PI) / 180);
        const grad = ctx.createLinearGradient(-70, 0, 70, 0);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.5, isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 77, 42, 0.16)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-70, -iconH, 140, iconH * 2);
        ctx.restore();
      }

      const subP = easeOutExpo(seg(t, 2.65, 3.35));
      if (subP > 0) {
        const ruleY = iconY + iconH + 74;
        const ruleHalf = (fullLockupW / 2) * subP;
        ctx.save();
        ctx.globalAlpha = subP * (1 - exitT);
        ctx.strokeStyle = `rgba(${inkRgb}, 0.2)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 - ruleHalf, ruleY);
        ctx.lineTo(W / 2 + ruleHalf, ruleY);
        ctx.stroke();

        ctx.fillStyle = muted;
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          'STRUCTURED WORKFLOW. SHARED VENTURES.  //  NEBTRA.TECH',
          W / 2,
          ruleY + 38
        );
        ctx.restore();
      }

      ctx.restore();

      if (showHud) {
        const phaseLabel =
          t < 0.45
            ? '01 / GRID CALIBRATION'
            : t < 1.52
              ? '02 / 4-LAYER PSD ASSEMBLY'
              : t < 2.85
                ? '03 / LOCKUP & WORDMARK WIPE'
                : t < 4.5
                  ? '04 / HERO BRAND HOLD'
                  : '05 / SEAMLESS LOOP RESET';
        drawDirectorHud(ctx, t, VECTOR_DURATION, 'NEBTRA_MOTION_v2.0', phaseLabel, isDark);
      }
    },
    [reelTheme, showHud, loop]
  );

  const renderActiveCanvasFrame = useCallback(
    (t: number) => {
      if (activeTab === 'codeMorphPro') {
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
          renderCodeMorphProFrame(ctx, {
            t,
            isDark: reelTheme === 'dark',
            showHud,
            loop,
            assets: proAssetsRef.current,
          });
        }
      } else if (activeTab === 'codeMorph') {
        renderCodeMorphFrame(t);
      } else {
        renderVectorAssemblyFrame(t);
      }
    },
    [activeTab, reelTheme, showHud, loop, renderCodeMorphFrame, renderVectorAssemblyFrame]
  );

  useEffect(() => {
    if (!isCanvasTab) return;
    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      if (playing && !recording) {
        const prev = timeRef.current;
        let next = prev + dt * speed;
        if (loop) {
          if (next >= activeDuration) next = next % activeDuration;
        } else if (next >= activeHoldStop) {
          next = activeHoldStop;
          setPlaying(false);
        }
        timeRef.current = next;
        setDisplayTime(next);
        if (activeTab === 'codeMorphPro') {
          soundEngine.syncTime(prev, next, proMuted);
        }
      }

      renderActiveCanvasFrame(timeRef.current);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [
    isCanvasTab,
    activeTab,
    playing,
    speed,
    loop,
    proMuted,
    soundEngine,
    recording,
    activeDuration,
    activeHoldStop,
    renderActiveCanvasFrame,
  ]);

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || recording) return;

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      onShowToast('Video export is not supported in this browser');
      return;
    }

    const mimeCandidates =
      activeTab === 'codeMorphPro' && !proMuted
        ? [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm;codecs=vp9',
            'video/webm',
          ]
        : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const prefix =
      activeTab === 'codeMorphPro'
        ? 'nebtra-code-to-logo-pro'
        : activeTab === 'codeMorph'
          ? 'nebtra-code-to-logo'
          : 'nebtra-logo-motion';
    setRecording(true);
    setPlaying(false);
    setRecordProgress(0);
    onPushLog('MOTION', `Recording 1920×1080 60fps ${prefix} (${reelTheme.toUpperCase()})...`);

    const videoStream = canvas.captureStream(60);
    let audioCleanup = () => {};
    let combinedStream: MediaStream = videoStream;

    if (activeTab === 'codeMorphPro' && !proMuted) {
      soundEngine.unlock();
      const audioExport = soundEngine.createExportAudioTrack();
      if (audioExport.stream) {
        audioCleanup = audioExport.cleanup;
        combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...audioExport.stream.getAudioTracks(),
        ]);
      }
    }

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(combinedStream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: activeTab === 'codeMorphPro' ? 12_000_000 : 8_000_000,
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      audioCleanup();
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const filename = `${prefix}-${reelTheme}-1080p.webm`;
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setRecording(false);
      setRecordProgress(0);
      setPlaying(true);
      soundEngine.resetCycle(0);
      onShowToast(`Exported ${filename}`);
      onPushLog('EXPORT', `Saved 1080p motion graphic video (${filename})`);
    };

    const exportDuration =
      activeTab === 'codeMorphPro'
        ? PRO_EXPORT_DURATION
        : activeTab === 'codeMorph'
          ? 5.15
          : 4.6;
    const startTs = performance.now();
    recorder.start();

    const recordTick = (now: number) => {
      const elapsed = (now - startTs) / 1000;
      const clamped = Math.min(exportDuration, elapsed);
      timeRef.current = clamped;
      setDisplayTime(clamped);
      setRecordProgress(Math.round((clamped / exportDuration) * 100));
      renderActiveCanvasFrame(clamped);

      if (elapsed < exportDuration) {
        requestAnimationFrame(recordTick);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(recordTick);
  };

  const handleReplay = () => {
    soundEngine.unlock();
    timeRef.current = 0;
    setDisplayTime(0);
    soundEngine.resetCycle(0);
    setPlaying(true);
    const label =
      activeTab === 'codeMorphPro'
        ? 'Code-to-Logo Pro (Studio Cut + Sync Audio)'
        : activeTab === 'codeMorph'
          ? '< > Code-to-Logo Morph'
          : '4-Layer Vector Assembly';
    onPushLog('MOTION', `Replayed ${label} (${reelTheme.toUpperCase()} cut)`);
  };

  const handleScrub = (val: number) => {
    timeRef.current = val;
    setDisplayTime(val);
    soundEngine.resetCycle(val);
    renderActiveCanvasFrame(val);
  };

  const chapterMarkers =
    activeTab === 'codeMorphPro'
      ? PRO_CHAPTERS
      : activeTab === 'codeMorph'
        ? [
            { t: 0.72, label: '01 < / >' },
            { t: 1.78, label: '02 Rotate 90°' },
            { t: 2.55, label: '03 Coral Lock' },
            { t: 3.45, label: '04 Wordmark' },
            { t: 4.55, label: '05 Hold' },
          ]
        : [
            { t: 0.0, label: '01 Grid' },
            { t: 0.45, label: '02 Assemble' },
            { t: 1.85, label: '03 Wordmark' },
            { t: 2.9, label: '04 Sweep' },
            { t: 3.8, label: '05 Hold' },
          ];

  return (
    <div className="motion-studio-shell">
      {/* 3-Reel Switcher Toolbar */}
      <div className="stage-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <div className="theme-toggle" style={{ minHeight: 36, flexWrap: 'wrap' }} role="tablist" aria-label="Motion reel source">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'codeMorph'}
              className={`theme-btn ${activeTab === 'codeMorph' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('codeMorph');
                setPlaying(true);
                onPushLog('MOTION', 'Loaded < > Code-Brackets to Logo Morph (60fps)');
              }}
            >
              <Code2 size={12} />
              01 / &lt;&gt; Code-to-Logo
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'official'}
              className={`theme-btn ${activeTab === 'official' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('official');
                onPushLog('MOTION', 'Loaded Official 3D Cinematic Logo Film (MP4)');
              }}
            >
              <Clapperboard size={12} />
              02 / Cinematic Film (MP4)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'vector'}
              className={`theme-btn ${activeTab === 'vector' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('vector');
                setPlaying(true);
                onPushLog('MOTION', 'Loaded Kinetic 4-Layer Assembly Engine (60fps)');
              }}
            >
              <Sparkles size={12} />
              03 / Kinetic 4-Layer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'codeMorphPro'}
              className={`theme-btn ${activeTab === 'codeMorphPro' ? 'active' : ''}`}
              onClick={() => {
                soundEngine.unlock();
                setActiveTab('codeMorphPro');
                setPlaying(true);
                onPushLog(
                  'MOTION',
                  'Loaded NEBTRA Code-to-Logo Pro Studio Cut (60fps · Sync Audio)'
                );
              }}
            >
              <Zap size={12} />
              04 / Code-to-Logo Pro
            </button>
          </div>
        </div>

        <div className="stage-toolbar-actions">
          {activeTab === 'official' ? (
            <a
              href={videoSrc}
              download="nebtra-official-motion-reel.mp4"
              className="btn btn-sm btn-primary"
              onClick={() => {
                onShowToast('Downloading nebtra-official-motion-reel.mp4');
                onPushLog('EXPORT', 'Downloaded Official NEBTRA Cinematic Film (MP4)');
              }}
            >
              <Download size={13} />
              Download Official MP4
            </a>
          ) : (
            <>
              <div className="theme-toggle" style={{ minHeight: 34 }} role="group" aria-label="Reel backdrop theme">
                <button
                  type="button"
                  className={`theme-btn ${reelTheme === 'dark' ? 'active' : ''}`}
                  onClick={() => {
                    setReelTheme('dark');
                    setThemeLockedByUser(true);
                    onPushLog('MOTION', 'Switched motion reel → OBSIDIAN DARK CUT');
                  }}
                >
                  <Moon size={12} />
                  Dark Cut
                </button>
                <button
                  type="button"
                  className={`theme-btn ${reelTheme === 'light' ? 'active' : ''}`}
                  onClick={() => {
                    setReelTheme('light');
                    setThemeLockedByUser(true);
                    onPushLog('MOTION', 'Switched motion reel → ALABASTER LIGHT CUT');
                  }}
                >
                  <Sun size={12} />
                  Light Cut
                </button>
              </div>

              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={recording}
                onClick={handleExportVideo}
              >
                <Download size={13} />
                {recording ? `Recording ${recordProgress}%` : 'Export 1080p (.webm)'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* OFFICIAL MP4 FILM VIEW */}
      {activeTab === 'official' ? (
        <>
          <div className="motion-viewport" onClick={toggleVidPlay} title="Click video to Play / Pause">
            <video
              ref={videoRef}
              src={videoSrc}
              muted={vidMuted}
              loop={vidLoop}
              playsInline
              preload="auto"
              className="motion-canvas"
              style={{ objectFit: 'cover', backgroundColor: '#F4F3EF' }}
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) setVidDuration(dur);
              }}
              onTimeUpdate={(e) => setVidTime(e.currentTarget.currentTime)}
              onPlay={() => setVidPlaying(true)}
              onPause={() => setVidPlaying(false)}
            />
            <div className="motion-film-pill mono">
              <span className="pulse-dot coral" />
              OFFICIAL NEBTRA BRAND FILM · HD MP4
            </div>
          </div>

          <div className="motion-transport">
            <div className="motion-scrubber-row">
              <input
                type="range"
                min={0}
                max={vidDuration || 10}
                step={0.02}
                value={vidTime}
                aria-label="Official film timeline scrubber"
                className="nebtra-range"
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setVidTime(next);
                  if (videoRef.current) videoRef.current.currentTime = next;
                }}
              />
            </div>

            <div className="motion-controls-row">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <button type="button" className="btn btn-sm btn-inverted" onClick={toggleVidPlay}>
                  {vidPlaying ? <Pause size={13} /> : <Play size={13} />}
                  {vidPlaying ? 'Pause' : 'Play'}
                </button>

                <button type="button" className="btn btn-sm" onClick={handleVidReplay}>
                  <RotateCcw size={13} />
                  Replay
                </button>

                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setVidMuted((m) => !m)}
                  aria-label={vidMuted ? 'Unmute video' : 'Mute video'}
                >
                  {vidMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  {vidMuted ? 'Muted' : 'Sound On'}
                </button>

                <span className="mono tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)', paddingInline: 6 }}>
                  {vidTime.toFixed(2)}s / {vidDuration.toFixed(2)}s
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'inline-flex', gap: 4 }} role="group" aria-label="Video playback speed">
                  {([0.5, 1, 1.5] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`btn btn-sm ${vidSpeed === s ? 'btn-primary' : ''}`}
                      style={{ minWidth: 44 }}
                      onClick={() => setVidSpeed(s)}
                    >
                      {s}×
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${vidLoop ? 'btn-inverted' : ''}`}
                  onClick={() => setVidLoop((v) => !v)}
                >
                  <Repeat size={12} />
                  {vidLoop ? 'Loop On' : 'Play Once'}
                </button>

                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleVidFullscreen}
                  aria-label="Fullscreen video"
                >
                  <Maximize2 size={12} />
                  Fullscreen
                </button>

                <span className="badge coral">
                  <Film size={11} />
                  STUDIO MP4
                </span>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* 60FPS 1080P CANVAS MOTION GRAPHIC VIEW (Code-to-Logo Morph OR Kinetic 4-Layer) */
        <>
          <div
            className="motion-viewport"
            onClick={() => {
              if (recording) return;
              soundEngine.unlock();
              setPlaying((p) => !p);
            }}
            title="Click viewport to Play / Pause"
          >
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              className="motion-canvas"
              aria-label={
                activeTab === 'codeMorphPro'
                  ? 'NEBTRA Code-to-Logo Pro broadcast studio cut motion graphic'
                  : activeTab === 'codeMorph'
                    ? 'NEBTRA code brackets to logo morph motion graphic'
                    : 'NEBTRA kinetic 4-layer logo assembly motion graphic'
              }
            />

            {recording && (
              <div className="motion-rec-badge mono tabular">
                <span className="pulse-dot coral" />
                EXPORTING 1920×1080 WEBM · {recordProgress}%
              </div>
            )}
          </div>

          <div className="motion-transport">
            <div className="motion-scrubber-row">
              <input
                type="range"
                min={0}
                max={activeDuration}
                step={0.01}
                value={displayTime}
                disabled={recording}
                aria-label="Motion reel timeline scrubber"
                className="nebtra-range"
                onChange={(e) => handleScrub(Number(e.target.value))}
              />
              <div className="motion-chapters">
                {chapterMarkers.map((c, idx) => {
                  const nextT = chapterMarkers[idx + 1]?.t ?? activeDuration + 1;
                  const isActive =
                    idx === 0
                      ? displayTime < nextT
                      : displayTime >= c.t && displayTime < nextT;
                  return (
                    <button
                      key={c.label}
                      type="button"
                      className={`chapter-chip ${isActive ? 'active' : ''}`}
                      onClick={() => handleScrub(c.t)}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="motion-controls-row">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-inverted"
                  disabled={recording}
                  onClick={() => {
                    if (!playing && timeRef.current >= activeHoldStop - 0.05) {
                      timeRef.current = 0;
                    }
                    setPlaying((p) => !p);
                  }}
                >
                  {playing ? <Pause size={13} /> : <Play size={13} />}
                  {playing ? 'Pause' : 'Play'}
                </button>

                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={recording}
                  onClick={handleReplay}
                >
                  <RotateCcw size={13} />
                  Replay
                </button>

                {activeTab === 'codeMorphPro' && (
                  <button
                    type="button"
                    className={`btn btn-sm ${!proMuted ? 'btn-inverted' : ''}`}
                    disabled={recording}
                    onClick={() => {
                      soundEngine.unlock();
                      setProMuted((m) => !m);
                    }}
                    aria-label={proMuted ? 'Enable studio sound' : 'Mute studio sound'}
                  >
                    {proMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    {proMuted ? 'Muted' : 'Sound On'}
                  </button>
                )}

                <span className="mono tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)', paddingInline: 6 }}>
                  {displayTime.toFixed(2)}s / {activeDuration.toFixed(2)}s
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'inline-flex', gap: 4 }} role="group" aria-label="Playback speed">
                  {([0.5, 1, 1.5] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`btn btn-sm ${speed === s ? 'btn-primary' : ''}`}
                      style={{ minWidth: 44 }}
                      onClick={() => setSpeed(s)}
                    >
                      {s}×
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${showHud ? 'btn-inverted' : ''}`}
                  onClick={() => setShowHud((v) => !v)}
                >
                  <Grid size={12} />
                  {showHud ? 'Director HUD' : 'Clean Cut'}
                </button>

                <button
                  type="button"
                  className={`btn btn-sm ${loop ? 'btn-inverted' : ''}`}
                  onClick={() => setLoop((v) => !v)}
                >
                  <Repeat size={12} />
                  {loop ? 'Loop On' : 'End Card'}
                </button>

                <span className="badge coral">
                  <Film size={11} />
                  60 FPS
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
