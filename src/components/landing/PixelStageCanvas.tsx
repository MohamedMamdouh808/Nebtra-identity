import React, { useEffect, useRef } from 'react';
import {
  GRID_COLS,
  GRID_ROWS,
  getScenePixels,
  type PixelTone,
  type SceneId,
} from './pixelScenes';

interface PixelStageCanvasProps {
  sceneId: SceneId;
  theme: 'light' | 'dark';
  className?: string;
  compact?: boolean;
}

interface Particle {
  /** Current normalized grid coordinate (ALWAYS relative to live offsetX/offsetY/cell) */
  gx: number;
  gy: number;
  /** Target logical grid coordinate */
  tgx: number;
  tgy: number;
  /** Velocity in logical grid units per second */
  vgx: number;
  vgy: number;
  tone: PixelTone;
  scale: number;
  targetScale: number;
  alpha: number;
  targetAlpha: number;
  delay: number;
  phase: number;
}

function getPalette(theme: 'light' | 'dark') {
  if (theme === 'dark') {
    return {
      ink: '#F4F3EF',
      accent: '#FF4D2A',
      muted: '#7B808A',
      subtle: '#3C4048',
      grid: 'rgba(244, 243, 239, 0.06)',
    };
  }
  return {
    ink: '#111214',
    accent: '#FF4D2A',
    muted: '#858A94',
    subtle: '#CBCAD0',
    grid: 'rgba(17, 18, 20, 0.065)',
  };
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 91.3458) * 47453.5453;
  return x - Math.floor(x);
}

/**
 * Computes exact centered bounding-box alignment in logical grid space so every
 * scene (01–04) is mathematically centered inside the pixel frame.
 */
function getCenteredTargets(id: SceneId) {
  const raw = getScenePixels(id);
  if (raw.length === 0) return raw;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of raw) {
    if (p.gx < minX) minX = p.gx;
    if (p.gx > maxX) maxX = p.gx;
    if (p.gy < minY) minY = p.gy;
    if (p.gy > maxY) maxY = p.gy;
  }

  const targetCenterX = (GRID_COLS - 1) / 2;
  const targetCenterY = (GRID_ROWS - 1) / 2;
  const currentCenterX = (minX + maxX) / 2;
  const currentCenterY = (minY + maxY) / 2;
  const shiftX = Math.round(targetCenterX - currentCenterX);
  const shiftY = Math.round(targetCenterY - currentCenterY);

  return raw.map((p) => ({
    ...p,
    gx: p.gx + shiftX,
    gy: p.gy + shiftY,
  }));
}

/**
 * Interactive mathematical pixel-physics canvas.
 * Stores all physics coordinates in logical grid space (0..GRID_COLS, 0..GRID_ROWS)
 * and projects to live canvas pixels on every frame — guaranteeing exact centering
 * across resizes, DPR changes, React StrictMode double-mounts, and scene morphs.
 */
export const PixelStageCanvas: React.FC<PixelStageCanvasProps> = ({
  sceneId,
  theme,
  className,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const sceneIdRef = useRef<SceneId>(sceneId);
  const themeRef = useRef<'light' | 'dark'>(theme);
  const pointerRef = useRef<{ gx: number; gy: number; active: boolean }>({
    gx: -999,
    gy: -999,
    active: false,
  });
  const metricsRef = useRef({
    width: 640,
    height: 560,
    cell: 12,
    offsetX: 0,
    offsetY: 0,
  });
  const startTimeRef = useRef<number>(0);
  const prefersReducedRef = useRef(false);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  const applySceneTargets = (id: SceneId, initialScatter: boolean) => {
    const targets = getCenteredTargets(id);
    const prev = particlesRef.current;
    const count = Math.max(prev.length, targets.length);
    const next: Particle[] = new Array(count);
    const centerX = (GRID_COLS - 1) / 2;
    const centerY = (GRID_ROWS - 1) / 2;

    for (let i = 0; i < count; i++) {
      const target = targets[i];
      const existing = prev[i];

      if (target) {
        const distCenter = Math.hypot(target.gx - centerX, target.gy - centerY);

        if (existing && !initialScatter) {
          next[i] = {
            ...existing,
            tgx: target.gx,
            tgy: target.gy,
            tone: target.tone,
            targetScale: 1,
            targetAlpha: 1,
            phase: target.phase,
            delay: distCenter * 0.006,
          };
        } else {
          const angle = pseudoRandom(i * 1.37 + 3.1) * Math.PI * 2;
          const radius = initialScatter ? 9 + pseudoRandom(i * 2.91) * 14 : 0;
          next[i] = {
            gx: initialScatter ? centerX + Math.cos(angle) * radius : target.gx,
            gy: initialScatter ? centerY + Math.sin(angle) * radius : target.gy,
            vgx: 0,
            vgy: 0,
            tgx: target.gx,
            tgy: target.gy,
            tone: target.tone,
            scale: initialScatter ? 0.35 : 1,
            targetScale: 1,
            alpha: initialScatter ? 0 : 1,
            targetAlpha: 1,
            phase: target.phase,
            delay: initialScatter ? distCenter * 0.018 + pseudoRandom(i) * 0.1 : 0,
          };
        }
      } else if (existing) {
        const angle = pseudoRandom(i * 3.7) * Math.PI * 2;
        next[i] = {
          ...existing,
          tgx: centerX + Math.cos(angle) * 3.5,
          tgy: centerY + Math.sin(angle) * 3.5,
          targetScale: 0,
          targetAlpha: 0,
          delay: 0,
        };
      }
    }

    particlesRef.current = next;
    startTimeRef.current = performance.now();
  };

  useEffect(() => {
    sceneIdRef.current = sceneId;
    if (particlesRef.current.length > 0) {
      applySceneTargets(sceneId, false);
    }
  }, [sceneId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedRef.current = mq.matches;
    const onMqChange = (e: MediaQueryListEvent) => {
      prefersReducedRef.current = e.matches;
    };
    mq.addEventListener('change', onMqChange);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(240, Math.round(rect.width));
      const height = Math.max(220, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cell = Math.max(
        5,
        Math.floor(Math.min((width * 0.96) / GRID_COLS, (height * 0.94) / GRID_ROWS))
      );
      const offsetX = Math.floor((width - GRID_COLS * cell) / 2);
      const offsetY = Math.floor((height - GRID_ROWS * cell) / 2);

      metricsRef.current = { width, height, cell, offsetX, offsetY };
    };

    resize();
    if (particlesRef.current.length === 0) {
      applySceneTargets(sceneIdRef.current, !compact && !prefersReducedRef.current);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawGrid = (
      offsetX: number,
      offsetY: number,
      cell: number,
      strokeStyle: string
    ) => {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= GRID_COLS; c++) {
        const x = offsetX + c * cell + 0.5;
        ctx.moveTo(x, offsetY);
        ctx.lineTo(x, offsetY + GRID_ROWS * cell);
      }
      for (let r = 0; r <= GRID_ROWS; r++) {
        const y = offsetY + r * cell + 0.5;
        ctx.moveTo(offsetX, y);
        ctx.lineTo(offsetX + GRID_COLS * cell, y);
      }
      ctx.stroke();
    };

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const { width, height, cell, offsetX, offsetY } = metricsRef.current;
      const palette = getPalette(themeRef.current);
      const gap = cell >= 8 ? 1 : 0.6;
      const baseSize = Math.max(2, cell - gap);

      ctx.clearRect(0, 0, width, height);
      drawGrid(offsetX, offsetY, cell, palette.grid);

      if (prefersReducedRef.current) {
        for (const p of particlesRef.current) {
          if (p.targetAlpha < 0.05) continue;
          ctx.fillStyle = palette[p.tone];
          ctx.fillRect(
            Math.round(offsetX + p.tgx * cell),
            Math.round(offsetY + p.tgy * cell),
            baseSize,
            baseSize
          );
        }
        rafId = requestAnimationFrame(frame);
        return;
      }

      const dt = Math.min(0.032, Math.max(0.004, (ts - lastTs) / 1000));
      lastTs = ts;
      const elapsed = (ts - startTimeRef.current) / 1000;
      const tSec = ts / 1000;
      const pointer = pointerRef.current;
      const isSignal = sceneIdRef.current === 'signal';

      // Spring physics tuned in logical grid units (device-size independent!)
      const stiffness = 135;
      const damping = Math.exp(-14.5 * dt);
      const forceRadius = 6.5;
      const forceStrength = 160;

      for (const p of particlesRef.current) {
        if (elapsed < p.delay && p.alpha < 0.01) continue;

        const breathY = isSignal ? Math.sin(tSec * 2.2 + p.phase) * 0.22 : 0;
        const targetGx = p.tgx;
        const targetGy = p.tgy + breathY;

        p.vgx += (targetGx - p.gx) * stiffness * dt;
        p.vgy += (targetGy - p.gy) * stiffness * dt;

        if (pointer.active) {
          const dx = p.gx + 0.5 - pointer.gx;
          const dy = p.gy + 0.5 - pointer.gy;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.001 && dist < forceRadius) {
            const falloff = (1 - dist / forceRadius) ** 2;
            const push = falloff * forceStrength * dt;
            p.vgx += (dx / dist) * push;
            p.vgy += (dy / dist) * push;
          }
        }

        p.vgx *= damping;
        p.vgy *= damping;
        p.gx += p.vgx * dt;
        p.gy += p.vgy * dt;

        const easeRate = Math.min(1, dt * 10);
        p.scale += (p.targetScale - p.scale) * easeRate;
        p.alpha += (p.targetAlpha - p.alpha) * easeRate;

        if (p.alpha < 0.02 || p.scale < 0.04) continue;

        const size = baseSize * p.scale;
        const px = offsetX + p.gx * cell + (baseSize - size) * 0.5;
        const py = offsetY + p.gy * cell + (baseSize - size) * 0.5;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = palette[p.tone];
        ctx.fillRect(px, py, size, size);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      mq.removeEventListener('change', onMqChange);
    };
  }, [compact]);

  const updatePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const { cell, offsetX, offsetY } = metricsRef.current;
    pointerRef.current = {
      gx: (e.clientX - rect.left - offsetX) / cell,
      gy: (e.clientY - rect.top - offsetY) / cell,
      active: true,
    };
  };

  return (
    <canvas
      ref={canvasRef}
      className={`nb-pixel-canvas ${className ?? ''}`}
      onPointerMove={updatePointer}
      onPointerDown={updatePointer}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      onPointerCancel={() => {
        pointerRef.current.active = false;
      }}
      aria-hidden="true"
    />
  );
};
