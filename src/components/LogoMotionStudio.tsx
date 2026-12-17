import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  Grid,
  Moon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { PSD_ICON_LAYERS } from '../data/brandData';

interface LogoMotionStudioProps {
  siteTheme: 'light' | 'dark';
  onPushLog: (tag: string, message: string) => void;
  onShowToast: (msg: string) => void;
}

const W = 1920;
const H = 1080;
const DURATION = 5.2; // seconds
const HOLD_STOP_TIME = 4.35; // clean end-card frame when loop is off

// Calibrated motion easing functions
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutQuart = (x: number) => 1 - Math.pow(1 - x, 4);
const easeInOutQuart = (x: number) =>
  x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
const easeOutBack = (x: number) => {
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const seg = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));

// Pre-parsed polygon vertices from PSD_ICON_LAYERS
const PARSED_POLYS = PSD_ICON_LAYERS.map((layer) => ({
  ...layer,
  pts: layer.points.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    return [x, y] as const;
  }),
}));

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

export const LogoMotionStudio: React.FC<LogoMotionStudioProps> = ({
  siteTheme,
  onPushLog,
  onShowToast,
}) => {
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

  // Loaded & tinted PSD mask bitmaps
  const masksRef = useRef<{
    wordDark?: HTMLCanvasElement;
    wordLight?: HTMLCanvasElement;
    tagDark?: HTMLCanvasElement;
    tagLight?: HTMLCanvasElement;
    ready: boolean;
  }>({ ready: false });

  // Sync reel theme with site theme unless user explicitly chose a reel cut
  useEffect(() => {
    if (!themeLockedByUser) {
      setReelTheme(siteTheme);
    }
  }, [siteTheme, themeLockedByUser]);

  // Preload exact PSD wordmark & tagline masks and build crisp tinted canvases
  useEffect(() => {
    const base = import.meta.env.BASE_URL;
    const wordImg = new Image();
    const tagImg = new Image();
    let loaded = 0;

    const onDone = () => {
      loaded += 1;
      if (loaded === 2) {
        masksRef.current = {
          wordDark: createTintedBitmap(wordImg, '#F4F3EF'),
          wordLight: createTintedBitmap(wordImg, '#111214'),
          tagDark: createTintedBitmap(tagImg, '#F4F3EF'),
          tagLight: createTintedBitmap(tagImg, '#111214'),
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

  // Core deterministic 1920x1080 frame renderer at timestamp `t` (0..DURATION)
  const renderFrame = useCallback(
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

      // Clear background
      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural dot/grid texture
      const gridAlpha = easeOutQuart(seg(t, 0.0, 0.7)) * (1 - easeInOutQuart(seg(t, 4.55, 5.15)));
      if (showHud) {
        ctx.strokeStyle = `rgba(${inkRgb}, ${0.055 * gridAlpha})`;
        ctx.lineWidth = 1;
        const step = 96;
        ctx.beginPath();
        for (let gx = step; gx < W; gx += step) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
        }
        for (let gy = step; gy < H; gy += step) {
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
        }
        ctx.stroke();
      }

      // ------------------------------------------------------------------
      // PHASE 1: Center Crosshair & 41° Diagonal Construction Guides
      // ------------------------------------------------------------------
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

        // 41-degree construction diagonals matching PSD chevron slope (dy/dx = 50/58)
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

        // Center coral targeting reticle
        ctx.strokeStyle = coral;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 10 + (1 - crossIn) * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // ------------------------------------------------------------------
      // PHASE 2 & 3: Lockup Layout Math (Exact 715 x 180 PSD proportions)
      // ------------------------------------------------------------------
      const glideT = easeInOutQuart(seg(t, 1.52, 2.38));
      const exitT = loop ? easeInOutQuart(seg(t, 4.55, 5.12)) : 0;

      // Scale transitions smoothly from large centered mark (1.58x) to balanced lockup (1.45x)
      const scale = 1.62 - 0.14 * glideT;
      const fullLockupW = 715 * scale;
      const iconW = 185 * scale;
      const iconH = 180 * scale;

      const startIconX = (W - iconW) / 2;
      const endIconX = (W - fullLockupW) / 2;
      const iconX = startIconX + (endIconX - startIconX) * glideT;
      const iconY = (H - iconH) / 2 - 14;

      // Global exit clip & fade for seamless loop
      ctx.save();
      if (exitT > 0) {
        ctx.globalAlpha = 1 - exitT;
        ctx.translate(0, -28 * exitT);
      }

      // Kinetic Impact Diamond when the 4 polygons snap together (t = 1.24..1.70)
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

      // Draw the 4 EXACT PSD Icon Polygons with choreographed directional assembly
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
        // Translate around mark center for subtle mechanical scale snap
        const mcx = iconX + (92.5 * scale);
        const mcy = iconY + (90 * scale);
        ctx.translate(mcx + ox, mcy + oy);
        ctx.scale(popScale, popScale);
        ctx.translate(-92.5 * scale, -90 * scale);

        ctx.fillStyle = poly.role === 'accent' ? coral : ink;
        ctx.beginPath();
        poly.pts.forEach(([px, py], i) => {
          const sx = px * scale;
          const sy = py * scale;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // ------------------------------------------------------------------
      // PHASE 3: Exact PSD Wordmark Wipe + Signal Coral Cursor + Tagline Rise
      // ------------------------------------------------------------------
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
        const slideOffset = (1 - wordReveal) * -36;
        ctx.drawImage(wordCanvas, wordX + slideOffset, wordY, wordW, wordH);
        ctx.restore();

        // Crisp Signal Coral sweeping vertical scanner bar leading the wipe
        const barAlpha =
          clamp01(seg(t, 1.82, 1.94)) * (1 - clamp01(seg(t, 2.48, 2.72)));
        if (barAlpha > 0.01) {
          const bx = wordX + wordW * wordReveal;
          ctx.save();
          ctx.fillStyle = coral;
          ctx.globalAlpha = barAlpha * (1 - exitT);
          ctx.fillRect(bx, wordY - 8, 4, wordH + 16);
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

      // ------------------------------------------------------------------
      // PHASE 4: Diagonal 41° Specular Light Sweep across the complete lockup
      // ------------------------------------------------------------------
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

      // Swiss Lower Manifesto Rule (subtle brand sign-off)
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

      ctx.restore(); // end global exit transform

      // ------------------------------------------------------------------
      // DIRECTOR'S CUT TELEMETRY HUD (Optional Broadcast Frame Overlay)
      // ------------------------------------------------------------------
      if (showHud) {
        const pad = 56;
        const brk = 26;
        ctx.save();
        ctx.strokeStyle = `rgba(${inkRgb}, 0.28)`;
        ctx.lineWidth = 2;

        // 4 Corner Registration Brackets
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

        // Top-left & Top-right HUD metadata
        ctx.font = '600 16px "JetBrains Mono", monospace';
        ctx.fillStyle = coral;
        ctx.textAlign = 'left';
        ctx.fillText('● REC  [NEBTRA_MOTION_v2.0]', pad + 18, pad + 24);

        ctx.fillStyle = muted;
        ctx.textAlign = 'right';
        ctx.fillText(
          `1920×1080  //  60 FPS  //  ${isDark ? 'OBSIDIAN CUT' : 'ALABASTER CUT'}`,
          W - pad - 18,
          pad + 24
        );

        // Bottom-left phase readout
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
        ctx.textAlign = 'left';
        ctx.fillStyle = muted;
        ctx.fillText(phaseLabel, pad + 18, H - pad - 14);

        // Bottom-right timecode
        const frames = Math.floor((t % 1) * 60);
        const secs = Math.floor(t);
        const tc = `00:00:0${secs}:${String(frames).padStart(2, '0')} / 00:00:05:12`;
        ctx.textAlign = 'right';
        ctx.fillStyle = ink;
        ctx.fillText(tc, W - pad - 18, H - pad - 14);

        // Thin Coral progress bar at bottom edge
        ctx.fillStyle = `rgba(${inkRgb}, 0.1)`;
        ctx.fillRect(pad, H - pad + 14, W - pad * 2, 3);
        ctx.fillStyle = coral;
        ctx.fillRect(pad, H - pad + 14, (W - pad * 2) * (t / DURATION), 3);
        ctx.restore();
      }
    },
    [reelTheme, showHud, loop]
  );

  // Main 60fps animation loop
  useEffect(() => {
    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      if (playing && !recording) {
        let next = timeRef.current + dt * speed;
        if (loop) {
          if (next >= DURATION) next = next % DURATION;
        } else if (next >= HOLD_STOP_TIME) {
          next = HOLD_STOP_TIME;
          setPlaying(false);
        }
        timeRef.current = next;
        setDisplayTime(next);
      }

      renderFrame(timeRef.current);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing, speed, loop, recording, renderFrame]);

  // Real 1080p 60fps .webm Video Export using MediaRecorder
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || recording) return;

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      onShowToast('Video export is not supported in this browser');
      return;
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    setRecording(true);
    setPlaying(false);
    setRecordProgress(0);
    onPushLog('MOTION', `Recording 1920×1080 60fps ${reelTheme.toUpperCase()} logo video...`);

    const stream = canvas.captureStream(60);
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 8_000_000,
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const filename = `nebtra-logo-motion-${reelTheme}-1080p.webm`;
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setRecording(false);
      setRecordProgress(0);
      setPlaying(true);
      onShowToast(`Exported ${filename}`);
      onPushLog('EXPORT', `Saved 1080p motion graphic video (${filename})`);
    };

    const exportDuration = 4.6;
    const startTs = performance.now();
    recorder.start();

    const recordTick = (now: number) => {
      const elapsed = (now - startTs) / 1000;
      const clamped = Math.min(exportDuration, elapsed);
      timeRef.current = clamped;
      setDisplayTime(clamped);
      setRecordProgress(Math.round((clamped / exportDuration) * 100));
      renderFrame(clamped);

      if (elapsed < exportDuration) {
        requestAnimationFrame(recordTick);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(recordTick);
  };

  const handleReplay = () => {
    timeRef.current = 0;
    setDisplayTime(0);
    setPlaying(true);
    onPushLog('MOTION', `Replayed NEBTRA 60fps logo reveal (${reelTheme.toUpperCase()} cut)`);
  };

  const handleScrub = (val: number) => {
    timeRef.current = val;
    setDisplayTime(val);
    renderFrame(val);
  };

  const chapterMarkers = [
    { t: 0.0, label: '01 Grid' },
    { t: 0.45, label: '02 Assemble' },
    { t: 1.85, label: '03 Wordmark' },
    { t: 2.9, label: '04 Sweep' },
    { t: 3.8, label: '05 Hold' },
  ];

  return (
    <div className="motion-studio-shell">
      {/* Studio Header Bar */}
      <div className="stage-toolbar">
        <div className="stage-toolbar-left">
          <span className="pulse-dot coral" />
          <strong>NEBTRA MOTION GRAPHIC REEL</strong>
          <span style={{ opacity: 0.7 }}>
            1920×1080 Full HD · 60 FPS · Exact PSD 4-Polygon Kinetic Assembly
          </span>
        </div>

        <div className="stage-toolbar-actions">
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
            {recording ? `Recording ${recordProgress}%` : 'Export 1080p Video (.webm)'}
          </button>
        </div>
      </div>

      {/* 16:9 Cinema Viewport */}
      <div
        className="motion-viewport"
        onClick={() => {
          if (recording) return;
          setPlaying((p) => !p);
        }}
        title="Click viewport to Play / Pause"
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="motion-canvas"
          aria-label="NEBTRA logo motion graphic video animation"
        />

        {recording && (
          <div className="motion-rec-badge mono tabular">
            <span className="pulse-dot coral" />
            EXPORTING 1920×1080 WEBM · {recordProgress}%
          </div>
        )}
      </div>

      {/* Broadcast Video Transport & Scrubber Bar */}
      <div className="motion-transport">
        <div className="motion-scrubber-row">
          <input
            type="range"
            min={0}
            max={DURATION}
            step={0.01}
            value={displayTime}
            disabled={recording}
            aria-label="Motion reel timeline scrubber"
            className="nebtra-range"
            onChange={(e) => handleScrub(Number(e.target.value))}
          />
          <div className="motion-chapters">
            {chapterMarkers.map((c) => (
              <button
                key={c.label}
                type="button"
                className={`chapter-chip ${
                  displayTime >= c.t && displayTime < c.t + 0.9 ? 'active' : ''
                }`}
                onClick={() => handleScrub(c.t)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="motion-controls-row">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn btn-sm btn-inverted"
              disabled={recording}
              onClick={() => {
                if (!playing && timeRef.current >= HOLD_STOP_TIME - 0.05) {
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

            <span className="mono tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)', paddingInline: 6 }}>
              {displayTime.toFixed(2)}s / {DURATION.toFixed(2)}s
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
    </div>
  );
};
