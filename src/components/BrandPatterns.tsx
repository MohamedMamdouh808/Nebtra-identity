import React, { useEffect, useRef, useState } from 'react';

interface PatternProps {
  theme: 'light' | 'dark';
}

/**
 * 02.1 Brand Pattern A — Abstract generative network / mesh graphic pattern
 */
export const GenerativeMeshPattern: React.FC<PatternProps> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const nodes = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41 + 17) % 100) / 100,
      vx: ((i % 5) - 2) * 0.00045 + 0.00018,
      vy: (((i * 3) % 5) - 2) * 0.0004 - 0.00015,
      coral: i % 7 === 0,
    }));

    let rafId = 0;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(rect.width, 280);
      const h = Math.max(rect.height, 200);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const lineInk = theme === 'dark' ? '244, 243, 239' : '17, 18, 20';

      for (const n of nodes) {
        if (!prefersReduced) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0.04 || n.x > 0.96) n.vx *= -1;
          if (n.y < 0.06 || n.y > 0.94) n.vy *= -1;
        }
      }

      // Edges
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const ax = a.x * w;
        const ay = a.y * h;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const bx = b.x * w;
          const by = b.y * h;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < 135) {
            const alpha = (1 - dist / 135) * 0.24;
            ctx.strokeStyle =
              a.coral || b.coral
                ? `rgba(255, 77, 42, ${alpha * 1.45})`
                : `rgba(${lineInk}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }

        // Pointer connection
        if (pointerRef.current.active) {
          const pd = Math.hypot(ax - pointerRef.current.x, ay - pointerRef.current.y);
          if (pd < 130) {
            ctx.strokeStyle = `rgba(255, 77, 42, ${(1 - pd / 130) * 0.6})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(pointerRef.current.x, pointerRef.current.y);
            ctx.stroke();
          }
        }
      }

      // Nodes
      for (const n of nodes) {
        const nx = n.x * w;
        const ny = n.y * h;
        ctx.fillStyle = n.coral ? '#FF4D2A' : `rgba(${lineInk}, 0.55)`;
        ctx.beginPath();
        ctx.arc(nx, ny, n.coral ? 3.2 : 2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(rafId);
  }, [theme]);

  return (
    <div
      className="pattern-canvas-box"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointerRef.current = { x: e.clientX - r.left, y: e.clientY - r.top, active: true };
      }}
      onMouseLeave={() => {
        pointerRef.current.active = false;
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
        aria-label="Interactive generative network mesh pattern"
      />
      <div
        className="mono"
        style={{
          position: 'absolute',
          bottom: 10,
          right: 12,
          fontSize: 10,
          color: 'var(--ink-muted)',
          background: 'var(--bg-surface)',
          padding: '2px 7px',
          border: '1px solid var(--border-hairline)',
        }}
      >
        INTERACTIVE MESH // MOVE CURSOR
      </div>
    </div>
  );
};

/**
 * 02.1 Brand Pattern B — Faceted modular geometric texture, continuous code deployment
 */
export const FacetedModularPattern: React.FC<PatternProps> = ({ theme }) => {
  const [highlightCell, setHighlightCell] = useState<number>(11);

  const cols = 8;
  const rows = 4;
  const size = 48;

  const baseTop = theme === 'dark' ? '#1E2024' : '#ECEAE4';
  const baseLeft = theme === 'dark' ? '#16181C' : '#E2DFD7';
  const baseRight = theme === 'dark' ? '#121316' : '#D6D3CA';
  const stroke = theme === 'dark' ? 'rgba(244,243,239,0.09)' : 'rgba(17,18,20,0.09)';

  const cells: React.ReactNode[] = [];
  let idx = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const currentIdx = idx++;
      const cx = c * size * 1.15 + (r % 2 === 1 ? size * 0.575 : 0) + 28;
      const cy = r * size * 0.96 + 24;
      const isHot = currentIdx === highlightCell || currentIdx === (highlightCell + 9) % (cols * rows);

      const topFill = isHot ? '#FF4D2A' : baseTop;
      const leftFill = isHot ? '#D93B1B' : baseLeft;
      const rightFill = isHot ? '#B22E14' : baseRight;

      cells.push(
        <g
          key={currentIdx}
          transform={`translate(${cx}, ${cy})`}
          onMouseEnter={() => setHighlightCell(currentIdx)}
          style={{ cursor: 'pointer' }}
        >
          <polygon
            points={`0,-22 26,-8 0,6 -26,-8`}
            fill={topFill}
            stroke={stroke}
            strokeWidth="0.9"
          />
          <polygon
            points={`-26,-8 0,6 0,34 -26,20`}
            fill={leftFill}
            stroke={stroke}
            strokeWidth="0.9"
          />
          <polygon
            points={`26,-8 0,6 0,34 26,20`}
            fill={rightFill}
            stroke={stroke}
            strokeWidth="0.9"
          />
        </g>
      );
    }
  }

  return (
    <div className="pattern-canvas-box">
      <svg
        viewBox="0 0 460 220"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: '100%', height: '100%', display: 'block' }}
        role="img"
        aria-label="Faceted modular isometric geometric texture"
      >
        {cells}
      </svg>
      <div
        className="mono"
        style={{
          position: 'absolute',
          bottom: 10,
          right: 12,
          fontSize: 10,
          color: 'var(--ink-muted)',
          background: 'var(--bg-surface)',
          padding: '2px 7px',
          border: '1px solid var(--border-hairline)',
        }}
      >
        DEPLOY BLOCK #{String(highlightCell + 1).padStart(2, '0')} // HOVER FACETS
      </div>
    </div>
  );
};
