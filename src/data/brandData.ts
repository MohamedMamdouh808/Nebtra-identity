export interface ColorToken {
  id: string;
  name: string;
  hex: string;
  rgb: string;
  hsl: string;
  cssVar: string;
  role: string;
  psdNote: string;
  onText: string;
}

export const BRAND_COLORS: ColorToken[] = [
  {
    id: 'obsidian',
    name: 'OBSIDIAN',
    hex: '#111214',
    rgb: '17, 18, 20',
    hsl: '220° 8% 7%',
    cssVar: '--nebtra-obsidian',
    role: 'Core Dark Foundation',
    psdNote: 'PSD Ink Layer: #131416',
    onText: '#F4F3EF',
  },
  {
    id: 'alabaster',
    name: 'ALABASTER',
    hex: '#F4F3EF',
    rgb: '244, 243, 239',
    hsl: '48° 19% 95%',
    cssVar: '--nebtra-alabaster',
    role: 'Primary Studio Canvas',
    psdNote: 'Warm Studio Paper Neutral',
    onText: '#111214',
  },
  {
    id: 'coral',
    name: 'SIGNAL CORAL',
    hex: '#FF4D2A',
    rgb: '255, 77, 42',
    hsl: '10° 100% 58%',
    cssVar: '--nebtra-coral',
    role: 'Bold Tech Accent',
    psdNote: 'PSD Accent Layer: #FF4C2B',
    onText: '#111214',
  },
  {
    id: 'titanium',
    name: 'TITANIUM',
    hex: '#A3A8B0',
    rgb: '163, 168, 176',
    hsl: '217° 8% 66%',
    cssVar: '--nebtra-titanium',
    role: 'System Neutral',
    psdNote: 'Telemetry Labels & Grid Rules',
    onText: '#111214',
  },
  {
    id: 'graphite',
    name: 'GRAPHITE',
    hex: '#1E2024',
    rgb: '30, 32, 36',
    hsl: '220° 9% 13%',
    cssVar: '--nebtra-graphite',
    role: 'Interface & Type',
    psdNote: 'Elevated Dark UI Surfaces',
    onText: '#F4F3EF',
  },
];

export interface PsdLayerSpec {
  id: 'blackTop' | 'blackBottom' | 'orangeLeft' | 'orangeRight';
  name: string;
  psdBbox: string;
  points: string;
  role: 'ink' | 'accent';
  explodeDx: number;
  explodeDy: number;
  geometryNote: string;
}

export const PSD_ICON_LAYERS: PsdLayerSpec[] = [
  {
    id: 'blackTop',
    name: 'Icon - Black Top',
    psdBbox: 'bbox(152, 248, 286, 366)',
    points: '0,51 58,1 127,61 127,110 58,50 0,100',
    role: 'ink',
    explodeDx: -10,
    explodeDy: -14,
    geometryNote: 'Upper interlocking chevron · 49px vertical stroke',
  },
  {
    id: 'blackBottom',
    name: 'Icon - Black Bottom',
    psdBbox: 'bbox(209, 320, 343, 432)',
    points: '58,70 127,130 185,80 185,129 127,179 58,119',
    role: 'ink',
    explodeDx: 10,
    explodeDy: 14,
    geometryNote: '180° rotational mirror chevron · 15px parallel channel',
  },
  {
    id: 'orangeLeft',
    name: 'Icon - Orange Bottom Left',
    psdBbox: 'bbox(152, 328, 202, 433)',
    points: '0,117 43,80 43,180 0,180',
    role: 'accent',
    explodeDx: -16,
    explodeDy: 12,
    geometryNote: 'Signal Coral anchor pillar · 43px width · parallel slope',
  },
  {
    id: 'orangeRight',
    name: 'Icon - Orange Top Right',
    psdBbox: 'bbox(293, 248, 344, 353)',
    points: '142,0 185,0 185,63 142,100',
    role: 'accent',
    explodeDx: 16,
    explodeDy: -12,
    geometryNote: 'Signal Coral mirror pillar · 180° symmetry around (92.5, 90)',
  },
];

export const BRAND_PILLARS = [
  {
    code: '01',
    title: 'Structured Workflow',
    desc: 'Every venture moves through deterministic engineering gates: discovery spec, architecture blueprint, rapid vertical slices, and automated telemetry verification.',
  },
  {
    code: '02',
    title: 'Shared Ventures',
    desc: 'Aligned incentives through a shared-revenue software agency model—shipping custom web platforms and AI tools alongside founders as technical co-builders.',
  },
  {
    code: '03',
    title: 'Swiss Technical Precision',
    desc: 'Zero decorative noise. 1px architectural hairlines, tabular monospace telemetry, high-contrast Alabaster & Obsidian surfaces, and a single decisive Signal Coral accent.',
  },
  {
    code: '04',
    title: 'AI-Native Execution',
    desc: 'Core Team [01/05] combines custom web application engineering with production LLM orchestration, real-time observability, and modular code deployment.',
  },
];

export const TYPE_SCALE = [
  {
    token: 'Display H1',
    font: 'Hanken Grotesk',
    weight: '800 ExtraBold',
    size: '48px – 68px',
    tracking: '-0.04em',
    usage: 'Case study headers & flagship titles',
    sample: 'NEBTRA IDENTITY SYSTEM',
  },
  {
    token: 'Section H2',
    font: 'Hanken Grotesk',
    weight: '800 ExtraBold',
    size: '28px – 34px',
    tracking: '-0.03em',
    usage: 'Monograph numbered section titles',
    sample: 'STRUCTURED WORKFLOW. SHARED VENTURES.',
  },
  {
    token: 'Interface Body',
    font: 'Hanken Grotesk',
    weight: '400 / 500',
    size: '15px – 16px',
    tracking: '0em',
    usage: 'Brand narratives, technical specs, copy',
    sample: 'Transforming business ideas into custom web applications & AI tools.',
  },
  {
    token: 'OS Telemetry Mono',
    font: 'JetBrains Mono',
    weight: '500 / 600',
    size: '11.5px – 13px',
    tracking: '+0.04em',
    usage: 'Timestamps, HEX codes, tabular metrics',
    sample: '[NEBTRA_SYS_v2.0] • LATENCY 18.4ms • 0123456789',
  },
];

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = relLuminance(hexA);
  const l2 = relLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function buildMarkSvgString(options: {
  inkColor: string;
  accentColor: string;
  variant?: 'primary' | 'monogram' | 'monochrome';
  bgColor?: string;
}): string {
  const { inkColor, accentColor, variant = 'primary', bgColor } = options;
  const fillFor = (id: PsdLayerSpec['id']) => {
    if (variant === 'monochrome') return inkColor;
    if (variant === 'monogram') {
      return id === 'blackTop' || id === 'orangeLeft' ? accentColor : inkColor;
    }
    return id === 'orangeLeft' || id === 'orangeRight' ? accentColor : inkColor;
  };
  const bgRect = bgColor
    ? `<rect x="-24" y="-24" width="233" height="228" fill="${bgColor}"/>\n  `
    : '';
  const viewBox = bgColor ? '-24 -24 233 228' : '0 0 185 180';
  const polys = PSD_ICON_LAYERS.map(
    (l) => `  <polygon id="${l.id}" points="${l.points}" fill="${fillFor(l.id)}"/>`
  ).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none">\n  ${bgRect}${polys}\n</svg>`;
}
