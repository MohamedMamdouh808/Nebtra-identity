import React from 'react';
import { PSD_ICON_LAYERS, type PsdLayerSpec } from '../data/brandData';

export type LogoVariant = 'primary' | 'monogram' | 'monochrome';

interface NebtraMarkProps {
  size?: number;
  inkColor?: string;
  accentColor?: string;
  variant?: LogoVariant;
  exploded?: boolean;
  activeLayer?: PsdLayerSpec['id'] | null;
  showGrid?: boolean;
  showClearspace?: boolean;
  onLayerHover?: (id: PsdLayerSpec['id'] | null) => void;
  className?: string;
}

/**
 * 100% mathematically faithful 4-polygon SVG extracted directly from nebtra-logo.psd
 * Exact normalized geometry: 185 x 180 with 180° rotational symmetry around (92.5, 90)
 */
export const NebtraMark: React.FC<NebtraMarkProps> = ({
  size = 64,
  inkColor = 'currentColor',
  accentColor = '#FF4D2A',
  variant = 'primary',
  exploded = false,
  activeLayer = null,
  showGrid = false,
  showClearspace = false,
  onLayerHover,
  className,
}) => {
  const pad = showGrid || showClearspace ? 44 : exploded ? 22 : 0;
  const vbX = -pad;
  const vbY = -pad;
  const vbW = 185 + pad * 2;
  const vbH = 180 + pad * 2;
  const aspect = vbW / vbH;

  const getFill = (layer: PsdLayerSpec) => {
    if (variant === 'monochrome') return inkColor;
    if (variant === 'monogram') {
      return layer.id === 'blackTop' || layer.id === 'orangeLeft' ? accentColor : inkColor;
    }
    return layer.role === 'accent' ? accentColor : inkColor;
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      width={Math.round(size * aspect)}
      height={size}
      className={className}
      role="img"
      aria-label="NEBTRA Geometric Monogram Mark"
      style={{ display: 'block', overflow: 'visible' }}
    >
      {/* Clearspace 1x Perimeter */}
      {showClearspace && (
        <g pointerEvents="none">
          <rect
            x={-28}
            y={-28}
            width={241}
            height={236}
            fill="none"
            stroke="#FF4D2A"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity={0.85}
          />
          <text
            x={-26}
            y={-35}
            fill="#FF4D2A"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8.5"
            fontWeight="600"
          >
            CLEARSPACE: 1.0x SAFE ZONE
          </text>
        </g>
      )}

      {/* Architectural Geometric Construction Grid */}
      {showGrid && (
        <g pointerEvents="none" opacity={0.68}>
          {/* Orthogonal Bounding Box & Key Column Guides */}
          <rect
            x={0}
            y={0}
            width={185}
            height={180}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.9"
            opacity={0.45}
          />
          {[43, 58, 92.5, 127, 142].map((gx) => (
            <line
              key={`gx-${gx}`}
              x1={gx}
              y1={-22}
              x2={gx}
              y2={202}
              stroke="currentColor"
              strokeWidth={gx === 92.5 ? '0.9' : '0.65'}
              strokeDasharray={gx === 92.5 ? '3 3' : '2 3'}
              opacity={0.4}
            />
          ))}
          {[50, 80, 90, 100, 130].map((gy) => (
            <line
              key={`gy-${gy}`}
              x1={-22}
              y1={gy}
              x2={207}
              y2={gy}
              stroke="currentColor"
              strokeWidth={gy === 90 ? '0.9' : '0.65'}
              strokeDasharray={gy === 90 ? '3 3' : '2 3'}
              opacity={0.35}
            />
          ))}
          {/* Parallel Diagonal Construction Lines */}
          <line
            x1={-16}
            y1={65}
            x2={74}
            y2={-13}
            stroke="#FF4D2A"
            strokeWidth="0.9"
            strokeDasharray="3 2"
          />
          <line
            x1={42}
            y1={-13}
            x2={146}
            y2={77}
            stroke="#FF4D2A"
            strokeWidth="0.9"
            strokeDasharray="3 2"
          />
          <line
            x1={39}
            y1={103}
            x2={143}
            y2={193}
            stroke="#FF4D2A"
            strokeWidth="0.9"
            strokeDasharray="3 2"
          />
          {/* Symmetry Center Reticle */}
          <circle cx={92.5} cy={90} r={4.5} fill="none" stroke="#FF4D2A" strokeWidth="1.2" />
          <circle cx={92.5} cy={90} r={1.4} fill="#FF4D2A" />

          {/* Dimension Annotations */}
          <text
            x={92.5}
            y={-12}
            textAnchor="middle"
            fill="currentColor"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8"
            opacity={0.85}
          >
            185u (43u | 15u | 69u | 15u | 43u)
          </text>
          <text
            x={196}
            y={94}
            fill="currentColor"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8.5"
            opacity={0.85}
          >
            180u
          </text>
          <text
            x={0}
            y={214}
            fill="#FF4D2A"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8.5"
            fontWeight="600"
          >
            ROTATIONAL SYMMETRY: 180° · PARALLEL SLOPE 41° / 90°
          </text>
        </g>
      )}

      {/* The 4 Exact Polygons from nebtra-logo.psd */}
      {PSD_ICON_LAYERS.map((layer) => {
        const tx = exploded ? layer.explodeDx : 0;
        const ty = exploded ? layer.explodeDy : 0;
        const isDimmed = activeLayer !== null && activeLayer !== layer.id;
        const isFocused = activeLayer === layer.id;

        return (
          <polygon
            key={layer.id}
            points={layer.points}
            fill={getFill(layer)}
            opacity={isDimmed ? 0.22 : 1}
            stroke={isFocused ? '#FF4D2A' : showGrid ? 'currentColor' : 'none'}
            strokeWidth={isFocused ? 2.2 : showGrid ? 0.6 : 0}
            style={{
              transform: `translate(${tx}px, ${ty}px)`,
              transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
              cursor: onLayerHover ? 'pointer' : 'default',
            }}
            onMouseEnter={() => onLayerHover?.(layer.id)}
            onMouseLeave={() => onLayerHover?.(null)}
          >
            <title>{`${layer.name} — ${layer.psdBbox}`}</title>
          </polygon>
        );
      })}
    </svg>
  );
};

interface NebtraLockupProps {
  /** Height of the entire lockup in px (proportional to exact 715 x 180 PSD geometry) */
  height?: number;
  inkColor?: string;
  accentColor?: string;
  showTagline?: boolean;
  variant?: LogoVariant;
  className?: string;
}

/**
 * Exact NEBTRA horizontal primary lockup matching nebtra-logo.psd pixel proportions:
 * Total canvas: 715 x 180
 * - Icon Mark: 185 x 180 at (0, 0)
 * - Gap: 53px
 * - Wordmark (NEBTRA): 476 x 96 at (238, 21) -> exact PSD alpha mask
 * - Tagline (TECH SOLUTIONS ▪ SOFTWARE AGENCY): 478 x 28 at (237, 137) -> exact PSD alpha mask
 */
export const NebtraLockup: React.FC<NebtraLockupProps> = ({
  height = 56,
  inkColor = 'currentColor',
  accentColor = '#FF4D2A',
  showTagline = true,
  variant = 'primary',
  className,
}) => {
  const scale = height / 180;
  const iconH = height;
  const gap = Math.round(53 * scale);
  const wordW = Math.round(476 * scale);
  const wordH = Math.round(96 * scale);
  const tagW = Math.round(478 * scale);
  const tagH = Math.round(28 * scale);
  const tagGap = Math.round(20 * scale);
  const wordTopOffset = showTagline ? Math.round(6 * scale) : 0;

  const baseUrl = import.meta.env.BASE_URL;
  const wordmarkUrl = `url(${baseUrl}assets/nebtra-wordmark-mask.png)`;
  const taglineUrl = `url(${baseUrl}assets/nebtra-tagline-mask.png)`;

  return (
    <div
      className={`nebtra-lockup ${className ?? ''}`}
      style={{ gap: `${gap}px`, height: `${height}px`, maxWidth: '100%' }}
      aria-label="NEBTRA — Tech Solutions · Software Agency"
    >
      <div style={{ flexShrink: 0 }}>
        <NebtraMark
          size={iconH}
          inkColor={inkColor}
          accentColor={accentColor}
          variant={variant}
        />
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          paddingTop: `${wordTopOffset}px`,
          minWidth: 0,
        }}
      >
        <span
          className="nebtra-mask"
          style={{
            width: `${wordW}px`,
            maxWidth: '58vw',
            height: `${wordH}px`,
            backgroundColor: inkColor,
            WebkitMaskImage: wordmarkUrl,
            maskImage: wordmarkUrl,
          }}
        />
        {showTagline && (
          <span
            className="nebtra-mask"
            style={{
              width: `${tagW}px`,
              maxWidth: '58vw',
              height: `${tagH}px`,
              marginTop: `${tagGap}px`,
              backgroundColor: inkColor,
              opacity: 0.9,
              WebkitMaskImage: taglineUrl,
              maskImage: taglineUrl,
            }}
          />
        )}
      </div>
    </div>
  );
};
