import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  Film,
  Grid,
  Layers,
  Moon,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
} from 'lucide-react';
import {
  BRAND_COLORS,
  BRAND_PILLARS,
  PSD_ICON_LAYERS,
  TYPE_SCALE,
  buildMarkSvgString,
  getContrastRatio,
  type PsdLayerSpec,
} from './data/brandData';
import { NebtraLockup, NebtraMark } from './components/NebtraLogo';
import { LogoMotionStudio } from './components/LogoMotionStudio';
import { FacetedModularPattern, GenerativeMeshPattern } from './components/BrandPatterns';
import { TelemetryDeck, type TelemetryLogEntry } from './components/TelemetryDeck';
import { NebtraLandingPage } from './components/landing/NebtraLandingPage';

function formatTimestamp(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

export function App() {
  const [viewMode, setViewMode] = useState<'landing' | 'system'>(() => {
    if (typeof window === 'undefined') return 'landing';
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'system' || window.location.hash === '#system') {
      return 'system';
    }
    return 'landing';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [swissGrid, setSwissGrid] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Logo Blueprint Inspector state
  const [showGrid, setShowGrid] = useState(true);
  const [showClearspace, setShowClearspace] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [activeLayer, setActiveLayer] = useState<PsdLayerSpec['id'] | null>(null);
  const [stageBg, setStageBg] = useState<'alabaster' | 'obsidian' | 'graphite' | 'coral'>('alabaster');

  // WCAG Contrast Lab state
  const [fgColor, setFgColor] = useState('#111214');
  const [bgColor, setBgColor] = useState('#F4F3EF');

  // Typography Playground state
  const [playFont, setPlayFont] = useState<'display' | 'sans' | 'mono'>('display');
  const [playSize, setPlaySize] = useState(34);
  const [playWeight, setPlayWeight] = useState(700);
  const [playTrack, setPlayTrack] = useState(-0.02);
  const [playText, setPlayText] = useState(
    'STRUCTURED WORKFLOW. SHARED VENTURES. // Turning business ideas into custom web apps & AI tools.'
  );

  // Interactive Business Card Flip
  const [cardFlipped, setCardFlipped] = useState(false);

  // Live Telemetry Logs shared across the whole site
  const [logs, setLogs] = useState<TelemetryLogEntry[]>([
    { id: 1, ts: formatTimestamp(), tag: 'BOOT', message: 'NEBTRA Brand Identity System v2.0 initialized' },
    { id: 2, ts: formatTimestamp(), tag: 'PSD', message: 'Loaded nebtra-logo.psd (4 geometric polygons + exact wordmark mask)' },
    { id: 3, ts: formatTimestamp(), tag: 'THEME', message: 'Dual-theme tokens mounted: Alabaster (#F4F3EF) ↔ Obsidian (#111214)' },
  ]);

  const pushLog = useCallback((tag: string, message: string) => {
    setLogs((prev) => [
      { id: Date.now() + Math.random(), ts: formatTimestamp(), tag, message },
      ...prev.slice(0, 18),
    ]);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2400);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.body.classList.toggle('show-swiss-grid', swissGrid);
  }, [swissGrid]);

  // Keyboard shortcut 'T' to switch theme when not typing in an input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setTheme((prev) => {
          const next = prev === 'light' ? 'dark' : 'light';
          pushLog('THEME', `Keyboard [T] switched studio canvas → ${next.toUpperCase()}`);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pushLog]);

  const handleSetTheme = (next: 'light' | 'dark') => {
    if (next === theme) return;
    setTheme(next);
    pushLog('THEME', `Switched studio theme → ${next === 'light' ? 'LIGHT (ALABASTER)' : 'DARK (OBSIDIAN)'}`);
  };

  const handleSwitchView = useCallback((next: 'landing' | 'system') => {
    setViewMode(next);
    const url = new URL(window.location.href);
    url.hash = '';
    if (next === 'system') {
      url.searchParams.set('view', 'system');
    } else {
      url.searchParams.delete('view');
    }
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback silently
    }
    showToast(`Copied ${label}`);
    pushLog('COPY', `Copied ${label} to clipboard`);
  };

  const handleDownloadSvg = (
    filename: string,
    inkColor: string,
    accentColor: string,
    variant: 'primary' | 'monogram' | 'monochrome' = 'primary',
    bg?: string
  ) => {
    const svg = buildMarkSvgString({ inkColor, accentColor, variant, bgColor: bg });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`);
    pushLog('EXPORT', `Downloaded vector asset ${filename}`);
  };

  const stageStyles: Record<typeof stageBg, { bg: string; ink: string; accent: string; label: string }> = {
    alabaster: { bg: '#F4F3EF', ink: '#111214', accent: '#FF4D2A', label: 'ALABASTER #F4F3EF' },
    obsidian: { bg: '#111214', ink: '#F4F3EF', accent: '#FF4D2A', label: 'OBSIDIAN #111214' },
    graphite: { bg: '#1E2024', ink: '#F4F3EF', accent: '#FF4D2A', label: 'GRAPHITE #1E2024' },
    coral: { bg: '#FF4D2A', ink: '#111214', accent: '#F4F3EF', label: 'SIGNAL CORAL #FF4D2A' },
  };

  const activeStage = stageStyles[stageBg];
  const contrastRatio = getContrastRatio(fgColor, bgColor);
  const passAA = contrastRatio >= 4.5;
  const passAALarge = contrastRatio >= 3.0;
  const passAAA = contrastRatio >= 7.0;

  if (viewMode === 'landing') {
    return (
      <NebtraLandingPage
        theme={theme}
        onToggleTheme={() => handleSetTheme(theme === 'light' ? 'dark' : 'light')}
        onOpenBrandSystem={() => handleSwitchView('system')}
      />
    );
  }

  return (
    <div className="nebtra-app">
      {/* STICKY SWISS OS HEADER */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="header-brand" aria-label="NEBTRA Home">
            <NebtraLockup
              height={32}
              inkColor="var(--ink-primary)"
              accentColor="#FF4D2A"
              showTagline={false}
            />
          </a>

          <nav className="header-nav" aria-label="Primary sections">
            <a href="#identity" className="nav-link">
              <span className="nav-num">01</span> Identity
            </a>
            <a href="#logo-system" className="nav-link">
              <span className="nav-num">02</span> Logo
            </a>
            <a href="#motion-reel" className="nav-link">
              <span className="nav-num">02.5</span> Motion
            </a>
            <a href="#palette" className="nav-link">
              <span className="nav-num">03</span> Palette
            </a>
            <a href="#typography" className="nav-link">
              <span className="nav-num">04</span> Fonts
            </a>
            <a href="#applications" className="nav-link">
              <span className="nav-num">05</span> Assets
            </a>
            <a href="#telemetry" className="nav-link">
              <span className="nav-num">06</span> OS Telemetry
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn"
              onClick={() => handleSwitchView('landing')}
              style={{ padding: '6px 10px', fontSize: 11 }}
              title="Back to NEBTRA Demo Landing Page"
            >
              <ArrowLeft size={13} />
              Demo Landing
            </button>

            <div className="sys-pill tabular">
              <span className="pulse-dot" />
              <span>[NEBTRA_SYS_v2.0]</span>
            </div>

            <div className="theme-toggle" role="group" aria-label="Theme mode">
              <button
                type="button"
                className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => handleSetTheme('light')}
                aria-pressed={theme === 'light'}
              >
                <Sun size={13} />
                Light
              </button>
              <button
                type="button"
                className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => handleSetTheme('dark')}
                aria-pressed={theme === 'dark'}
              >
                <Moon size={13} />
                Dark
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="top">
        {/* HERO — BRAND MONOGRAPH & DUAL-THEME EXACT LOGO STAGE */}
        <section className="hero-section">
          <div className="container">
            <div className="hero-top-bar">
              <span>BEHANCE BRAND IDENTITY CASE STUDY • v2.0</span>
              <span style={{ color: 'var(--accent-signal-ink)', fontWeight: 700 }}>
                // CORE TEAM [01/05] • nebtra.tech • @nebtra
              </span>
            </div>

            <div className="hero-title-block">
              <div>
                <h1 className="hero-h1">
                  NEBTRA <span className="coral">—</span>
                  <br />
                  BRAND IDENTITY SYSTEM
                </h1>
                <p className="hero-sub">
                  STUDENT SOFTWARE AGENCY • AI TOOLS &amp; CUSTOM WEB APPS
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <p className="hero-mission-lead">
                  Transforming business ideas into custom web applications, AI systems, and digital
                  ventures through a structured workflow &amp; shared-revenue business model.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <a href="#telemetry" className="btn btn-primary">
                    <Terminal size={14} />
                    Open OS Telemetry
                  </a>
                  <a href="#motion-reel" className="btn">
                    <Film size={14} />
                    Watch Motion Reel
                  </a>
                  <a href="#logo-system" className="btn">
                    <Layers size={14} />
                    Inspect PSD Geometry
                  </a>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => handleSetTheme(theme === 'light' ? 'dark' : 'light')}
                  >
                    {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
                    Toggle Site Theme [T]
                  </button>
                </div>
              </div>
            </div>

            {/* DUAL-THEME EXACT PSD LOGO STAGE */}
            <div className="dual-logo-stage">
              <div className="stage-toolbar">
                <div className="stage-toolbar-left">
                  <span className="pulse-dot coral" />
                  <strong>EXACT SOURCE LOCKUP</strong>
                  <span style={{ opacity: 0.7 }}>
                    Extracted directly from nebtra-logo.psd (715×180 ratio · 4 polygons + exact wordmark)
                  </span>
                </div>
                <div className="stage-toolbar-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      handleDownloadSvg('nebtra-mark-light.svg', '#111214', '#FF4D2A', 'primary', '#F4F3EF')
                    }
                  >
                    <Download size={12} />
                    Light Mark SVG
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-inverted"
                    onClick={() =>
                      handleDownloadSvg('nebtra-mark-dark.svg', '#F4F3EF', '#FF4D2A', 'primary', '#111214')
                    }
                  >
                    <Download size={12} />
                    Dark Mark SVG
                  </button>
                </div>
              </div>

              <div className="dual-split-grid">
                {/* EXACT LOGO IN LIGHT THEME */}
                <div className="logo-panel light-panel">
                  <div className="panel-header-tag">
                    <span>01 / LIGHT THEME — PRIMARY STUDIO CANVAS</span>
                    <span>#F4F3EF</span>
                  </div>

                  <div className="panel-logo-center">
                    <NebtraLockup
                      height={76}
                      inkColor="#111214"
                      accentColor="#FF4D2A"
                      showTagline={true}
                    />
                  </div>

                  <div className="panel-footer-spec">
                    <span>INK: OBSIDIAN #111214 · ACCENT: SIGNAL CORAL #FF4D2A</span>
                    <span>CONTRAST 16.9:1</span>
                  </div>
                </div>

                {/* EXACT LOGO IN DARK THEME */}
                <div className="logo-panel dark-panel">
                  <div className="panel-header-tag">
                    <span>02 / DARK THEME — OBSIDIAN OS FOUNDATION</span>
                    <span>#111214</span>
                  </div>

                  <div className="panel-logo-center">
                    <NebtraLockup
                      height={76}
                      inkColor="#F4F3EF"
                      accentColor="#FF4D2A"
                      showTagline={true}
                    />
                  </div>

                  <div className="panel-footer-spec">
                    <span>INK: ALABASTER #F4F3EF · ACCENT: SIGNAL CORAL #FF4D2A</span>
                    <span>CONTRAST 16.9:1</span>
                  </div>
                </div>
              </div>

              {/* STANDALONE ICON MARK ONLY — LIGHT & DARK */}
              <div className="dual-split-grid">
                {/* ICON ONLY IN LIGHT THEME */}
                <div className="logo-panel light-panel icon-only-panel">
                  <div className="panel-header-tag">
                    <span>03 / ICON MARK ONLY — LIGHT THEME</span>
                    <span>185×180u</span>
                  </div>

                  <div className="icon-scale-row">
                    <div className="icon-scale-item">
                      <NebtraMark size={92} inkColor="#111214" accentColor="#FF4D2A" />
                      <span className="icon-scale-caption">PRIMARY MARK</span>
                    </div>
                    <div className="icon-scale-item">
                      <span className="icon-scale-box" style={{ width: 64, height: 64, backgroundColor: '#FFFFFF' }}>
                        <NebtraMark size={38} inkColor="#111214" accentColor="#FF4D2A" />
                      </span>
                      <span className="icon-scale-caption">APP ICON</span>
                    </div>
                    <div className="icon-scale-item">
                      <span className="icon-scale-box" style={{ width: 40, height: 40, backgroundColor: '#FFFFFF' }}>
                        <NebtraMark size={22} inkColor="#111214" accentColor="#FF4D2A" />
                      </span>
                      <span className="icon-scale-caption">FAVICON</span>
                    </div>
                  </div>

                  <div className="panel-footer-spec">
                    <span>STANDALONE ICON · NO WORDMARK · 4 PSD POLYGONS</span>
                    <button
                      type="button"
                      className="swatch-copy-btn"
                      onClick={() =>
                        handleDownloadSvg('nebtra-icon-light-transparent.svg', '#111214', '#FF4D2A', 'primary')
                      }
                    >
                      <Download size={10} />
                      SVG
                    </button>
                  </div>
                </div>

                {/* ICON ONLY IN DARK THEME */}
                <div className="logo-panel dark-panel icon-only-panel">
                  <div className="panel-header-tag">
                    <span>04 / ICON MARK ONLY — DARK THEME</span>
                    <span>185×180u</span>
                  </div>

                  <div className="icon-scale-row">
                    <div className="icon-scale-item">
                      <NebtraMark size={92} inkColor="#F4F3EF" accentColor="#FF4D2A" />
                      <span className="icon-scale-caption">PRIMARY MARK</span>
                    </div>
                    <div className="icon-scale-item">
                      <span className="icon-scale-box" style={{ width: 64, height: 64, backgroundColor: '#1E2024' }}>
                        <NebtraMark size={38} inkColor="#F4F3EF" accentColor="#FF4D2A" />
                      </span>
                      <span className="icon-scale-caption">APP ICON</span>
                    </div>
                    <div className="icon-scale-item">
                      <span className="icon-scale-box" style={{ width: 40, height: 40, backgroundColor: '#1E2024' }}>
                        <NebtraMark size={22} inkColor="#F4F3EF" accentColor="#FF4D2A" />
                      </span>
                      <span className="icon-scale-caption">FAVICON</span>
                    </div>
                  </div>

                  <div className="panel-footer-spec">
                    <span>STANDALONE ICON · NO WORDMARK · 4 PSD POLYGONS</span>
                    <button
                      type="button"
                      className="swatch-copy-btn"
                      onClick={() =>
                        handleDownloadSvg('nebtra-icon-dark-transparent.svg', '#F4F3EF', '#FF4D2A', 'primary')
                      }
                    >
                      <Download size={10} />
                      SVG
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 01 — BRAND IDENTITY & STRATEGIC FOUNDATION */}
        <section id="identity" className="brand-section">
          <div className="container">
            <div className="section-header">
              <div>
                <div className="section-kicker">01 / STRATEGIC FOUNDATION &amp; BRAND ARCHITECTURE</div>
                <h2 className="section-title">Brand Identity &amp; Agency Ethos</h2>
              </div>
              <div className="section-meta">
                Built as a student software agency operating at senior production standards—combining
                Swiss visual restraint with shared-revenue digital ventures.
              </div>
            </div>

            <div className="frame-grid-4">
              {BRAND_PILLARS.map((pillar) => (
                <article key={pillar.code} className="frame-card">
                  <div
                    className="mono"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--accent-signal-ink)',
                      marginBottom: 14,
                    }}
                  >
                    // {pillar.code}
                  </div>
                  <h3 style={{ margin: '0 0 10px', fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>
                    {pillar.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                    {pillar.desc}
                  </p>
                </article>
              ))}
            </div>

            <div className="manifesto-strip">
              <div>
                <p className="manifesto-headline">STRUCTURED WORKFLOW. SHARED VENTURES.</p>
                <p className="manifesto-sub">
                  TURNING BUSINESS IDEAS INTO CUSTOM WEB APPLICATIONS &amp; AI TOOLS.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <NebtraMark
                  size={44}
                  inkColor="var(--ink-inverted)"
                  accentColor="#FF4D2A"
                />
                <div className="mono" style={{ fontSize: 11.5, opacity: 0.85 }}>
                  <div>CORE TEAM [01/05]</div>
                  <div style={{ color: '#FF4D2A' }}>nebtra.tech • @nebtra</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02 — LOGO SYSTEM, GEOMETRIC CONSTRUCTION GRID & VARIATIONS */}
        <section id="logo-system" className="brand-section">
          <div className="container">
            <div className="section-header">
              <div>
                <div className="section-kicker">02 / LOGO SYSTEM &amp; GEOMETRIC ARCHITECTURE</div>
                <h2 className="section-title">PSD Construction Grid &amp; Variations</h2>
              </div>
              <div className="section-meta">
                Interactive anatomy of the exact 4-layer NEBTRA monogram from{' '}
                <code className="mono">nebtra-logo.psd</code> with 180° rotational symmetry and parallel diagonal channels.
              </div>
            </div>

            {/* Interactive Construction Blueprint */}
            <div className="blueprint-layout">
              <div
                className="blueprint-canvas"
                style={{ backgroundColor: activeStage.bg, color: activeStage.ink }}
              >
                <div
                  style={{
                    padding: '12px 18px',
                    borderBottom: `1px solid color-mix(in srgb, ${activeStage.ink} 16%, transparent)`,
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                  }}
                >
                  <span>GEOMETRIC CONSTRUCTION INSPECTOR // {activeStage.label}</span>
                  <span>VIEWBOX: 185 × 180u</span>
                </div>

                <div className="blueprint-stage">
                  <NebtraMark
                    size={260}
                    inkColor={activeStage.ink}
                    accentColor={activeStage.accent}
                    showGrid={showGrid}
                    showClearspace={showClearspace}
                    exploded={exploded}
                    activeLayer={activeLayer}
                    onLayerHover={setActiveLayer}
                  />
                </div>

                <div
                  style={{
                    padding: '12px 18px',
                    borderTop: `1px solid color-mix(in srgb, ${activeStage.ink} 16%, transparent)`,
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    opacity: 0.8,
                  }}
                >
                  <span>
                    {activeLayer
                      ? `ACTIVE LAYER: ${PSD_ICON_LAYERS.find((l) => l.id === activeLayer)?.name}`
                      : 'HOVER ANY POLYGON OR LAYER ROW TO ISOLATE'}
                  </span>
                  <span>GAP: 15u VERTICAL / 17u DIAGONAL</span>
                </div>
              </div>

              {/* Blueprint Interactive Controls */}
              <div className="blueprint-controls">
                <div className="control-group">
                  <div className="control-label">
                    <span>Inspector Overlays</span>
                    <span>INTERACTIVE</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${showGrid ? 'btn-primary' : ''}`}
                      onClick={() => setShowGrid((v) => !v)}
                    >
                      <Grid size={13} />
                      Grid Guides
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${showClearspace ? 'btn-primary' : ''}`}
                      onClick={() => setShowClearspace((v) => !v)}
                    >
                      <ShieldCheck size={13} />
                      Clearspace 1x
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${exploded ? 'btn-primary' : ''}`}
                      onClick={() => {
                        setExploded((v) => !v);
                        pushLog('LOGO', !exploded ? 'Exploded 4 PSD polygon layers' : 'Reassembled NEBTRA mark');
                      }}
                    >
                      <Layers size={13} />
                      {exploded ? 'Assemble' : 'Explode 4 Layers'}
                    </button>
                  </div>
                </div>

                <div className="control-group">
                  <div className="control-label">
                    <span>Surface Test Canvas</span>
                    <span>4 BRAND SURFACES</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {([
                      { id: 'alabaster', label: 'Alabaster', dot: '#F4F3EF' },
                      { id: 'obsidian', label: 'Obsidian', dot: '#111214' },
                      { id: 'graphite', label: 'Graphite', dot: '#1E2024' },
                      { id: 'coral', label: 'Signal Coral', dot: '#FF4D2A' },
                    ] as const).map((surf) => (
                      <button
                        key={surf.id}
                        type="button"
                        className={`color-chip ${stageBg === surf.id ? 'selected' : ''}`}
                        onClick={() => setStageBg(surf.id)}
                      >
                        <span className="swatch-dot" style={{ backgroundColor: surf.dot }} />
                        {surf.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="control-group" style={{ flex: 1 }}>
                  <div className="control-label">
                    <span>Extracted PSD Layers</span>
                    <span>nebtra-logo.psd</span>
                  </div>
                  <div className="layer-list">
                    {PSD_ICON_LAYERS.map((layer) => (
                      <button
                        key={layer.id}
                        type="button"
                        className={`layer-row ${activeLayer === layer.id ? 'active' : ''}`}
                        onMouseEnter={() => setActiveLayer(layer.id)}
                        onMouseLeave={() => setActiveLayer(null)}
                        onClick={() => setActiveLayer((cur) => (cur === layer.id ? null : layer.id))}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <span
                            className="swatch-dot"
                            style={{ backgroundColor: layer.role === 'accent' ? '#FF4D2A' : '#111214' }}
                          />
                          <strong>{layer.name}</strong>
                        </span>
                        <span style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{layer.psdBbox}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Official Logo System Variations */}
            <div style={{ marginTop: 28 }}>
              <div className="control-label" style={{ marginBottom: 14 }}>
                <span>Official Logo System Variations</span>
                <span>4 APPROVED LOCKUPS · CLICK TO EXPORT SVG</span>
              </div>

              <div className="frame-grid-4">
                {[
                  {
                    id: 'primary-light',
                    title: 'Primary (Dark on Light)',
                    sub: 'Obsidian + Signal Coral on Alabaster',
                    bg: '#F4F3EF',
                    ink: '#111214',
                    accent: '#FF4D2A',
                    variant: 'primary' as const,
                    file: 'nebtra-primary-light.svg',
                  },
                  {
                    id: 'reversed-dark',
                    title: 'Reversed (Light on Dark)',
                    sub: 'Alabaster + Signal Coral on Obsidian',
                    bg: '#111214',
                    ink: '#F4F3EF',
                    accent: '#FF4D2A',
                    variant: 'primary' as const,
                    file: 'nebtra-reversed-dark.svg',
                  },
                  {
                    id: 'monogram-split',
                    title: 'Monogram Icon',
                    sub: 'Dual-half Coral & Obsidian emblem',
                    bg: '#F4F3EF',
                    ink: '#111214',
                    accent: '#FF4D2A',
                    variant: 'monogram' as const,
                    file: 'nebtra-monogram.svg',
                  },
                  {
                    id: 'monochrome',
                    title: 'Monochrome Obsidian',
                    sub: 'Single-ink stamp & debossed print',
                    bg: '#F4F3EF',
                    ink: '#111214',
                    accent: '#111214',
                    variant: 'monochrome' as const,
                    file: 'nebtra-monochrome.svg',
                  },
                ].map((v) => (
                  <div key={v.id} className="variation-card">
                    <div className="variation-preview" style={{ backgroundColor: v.bg, color: v.ink }}>
                      <NebtraMark
                        size={96}
                        inkColor={v.ink}
                        accentColor={v.accent}
                        variant={v.variant}
                      />
                    </div>
                    <div className="variation-meta">
                      <div>
                        <div className="variation-title">{v.title}</div>
                        <div className="variation-sub">{v.sub}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm"
                        aria-label={`Download ${v.title} SVG`}
                        onClick={() => handleDownloadSvg(v.file, v.ink, v.accent, v.variant)}
                      >
                        <Download size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02.5 — MOTION GRAPHIC LOGO REEL (1080P 60FPS + WEBM EXPORT) */}
        <section id="motion-reel" className="brand-section">
          <div className="container">
            <div className="section-header">
              <div>
                <div className="section-kicker">02.5 / MOTION IDENTITY &amp; BROADCAST LOGO REEL</div>
                <h2 className="section-title">Logo Motion Graphic Studio</h2>
              </div>
              <div className="section-meta">
                Three broadcast-ready motion reels: the signature <code className="mono">&lt; / &gt;</code> code-brackets-to-logo
                rotation morph, the official cinematic MP4 film, and the kinetic 4-layer PSD assembly—all with 1-click export.
              </div>
            </div>

            <LogoMotionStudio
              siteTheme={theme}
              onPushLog={pushLog}
              onShowToast={showToast}
            />
          </div>
        </section>

        {/* SECTION 03 — COLOR PALETTE SYSTEM & WCAG CONTRAST LAB */}
        <section id="palette" className="brand-section">
          <div className="container">
            <div className="section-header">
              <div>
                <div className="section-kicker">03 / COLOR PALETTE SYSTEM</div>
                <h2 className="section-title">Canonical Swatches &amp; Contrast Lab</h2>
              </div>
              <div className="section-meta">
                Click any swatch to copy its HEX token directly. Every surface-to-ink pairing is
                engineered for WCAG AA/AAA readability across Light and Dark modes.
              </div>
            </div>

            <div className="frame-grid-5">
              {BRAND_COLORS.map((color) => (
                <div key={color.id} className="palette-card">
                  <div
                    className="swatch-block"
                    style={{ backgroundColor: color.hex, color: color.onText }}
                  >
                    <button
                      type="button"
                      className="swatch-copy-btn"
                      onClick={() => handleCopyText(color.hex, `${color.name} (${color.hex})`)}
                    >
                      <Copy size={11} />
                      Copy
                    </button>
                    <span className="mono" style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>
                      {color.cssVar}
                    </span>
                  </div>
                  <div className="swatch-info">
                    <div className="swatch-name">{color.name}</div>
                    <div className="swatch-hex">{color.hex}</div>
                    <div className="swatch-role">{color.role}</div>
                    <div className="swatch-tech tabular">
                      <span>RGB: {color.rgb}</span>
                      <span>HSL: {color.hsl}</span>
                      <span style={{ opacity: 0.8 }}>{color.psdNote}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive WCAG AA/AAA Contrast Matrix */}
            <div className="contrast-lab">
              <div className="contrast-selectors">
                <div className="pane-heading" style={{ paddingBottom: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <Eye size={14} color="#FF4D2A" />
                    Interactive WCAG Contrast Checker
                  </span>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    LIVE RATIO
                  </span>
                </div>

                <div>
                  <div className="control-label">
                    <span>Foreground Ink</span>
                    <span>{fgColor}</span>
                  </div>
                  <div className="chip-row">
                    {BRAND_COLORS.map((c) => (
                      <button
                        key={`fg-${c.id}`}
                        type="button"
                        className={`color-chip ${fgColor === c.hex ? 'selected' : ''}`}
                        onClick={() => setFgColor(c.hex)}
                      >
                        <span className="swatch-dot" style={{ backgroundColor: c.hex }} />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="control-label">
                    <span>Background Surface</span>
                    <span>{bgColor}</span>
                  </div>
                  <div className="chip-row">
                    {BRAND_COLORS.map((c) => (
                      <button
                        key={`bg-${c.id}`}
                        type="button"
                        className={`color-chip ${bgColor === c.hex ? 'selected' : ''}`}
                        onClick={() => setBgColor(c.hex)}
                      >
                        <span className="swatch-dot" style={{ backgroundColor: c.hex }} />
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div
                className="contrast-preview"
                style={{ backgroundColor: bgColor, color: fgColor }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <div className="mono" style={{ fontSize: 11, opacity: 0.78, marginBottom: 6 }}>
                      PREVIEW // {fgColor} ON {bgColor}
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                      NEBTRA TECH SOLUTIONS
                    </div>
                    <p style={{ margin: '10px 0 0', fontSize: 14, opacity: 0.9, maxWidth: 420 }}>
                      Structured workflow &amp; shared-revenue software ventures engineered with Swiss
                      clarity and high-contrast precision.
                    </p>
                  </div>
                  <div className="mono tabular" style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1 }}>
                      {contrastRatio.toFixed(2)}:1
                    </div>
                    <div style={{ fontSize: 10.5, opacity: 0.78, marginTop: 4 }}>CONTRAST RATIO</div>
                  </div>
                </div>

                <div className="wcag-badges">
                  <span className={`badge ${passAA ? 'ok' : 'fail'}`}>
                    {passAA ? 'PASS' : 'FAIL'} AA NORMAL (≥4.5)
                  </span>
                  <span className={`badge ${passAALarge ? 'ok' : 'fail'}`}>
                    {passAALarge ? 'PASS' : 'FAIL'} AA LARGE (≥3.0)
                  </span>
                  <span className={`badge ${passAAA ? 'ok' : 'fail'}`}>
                    {passAAA ? 'PASS' : 'FAIL'} AAA (≥7.0)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 04 — TYPOGRAPHY SYSTEM & LIVE TYPE TESTER */}
        <section id="typography" className="brand-section">
          <div className="container">
            <div className="section-header">
              <div>
                <div className="section-kicker">04 / TYPOGRAPHY SYSTEM</div>
                <h2 className="section-title">Space Grotesk, Hanken Grotesk &amp; JetBrains Mono</h2>
              </div>
              <div className="section-meta">
                Intentional 3-tier pairing: Space Grotesk for angular tech display headers echoing
                the 41° logo cuts, Hanken Grotesk for Swiss UI copy, and JetBrains Mono for tabular telemetry.
              </div>
            </div>

            <div className="type-specimen-grid">
              {/* Geometric Tech Display — Space Grotesk */}
              <div className="frame-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div className="control-label">
                    <span>DISPLAY // GEOMETRIC TECH</span>
                    <span style={{ color: 'var(--accent-signal-ink)' }}>SPACE GROTESK</span>
                  </div>
                  <div className="big-aa" style={{ fontFamily: 'var(--font-display)' }}>
                    Aa Bb Cc
                  </div>
                  <div className="glyph-run" style={{ fontFamily: 'var(--font-display)' }}>
                    <div>ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>
                    <div>abcdefghijklmnopqrstuvwxyz • 0123456789</div>
                  </div>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginTop: 18,
                    paddingTop: 16,
                    borderTop: '1px solid var(--border-hairline)',
                  }}
                >
                  {[
                    { w: 400, label: '400 Regular' },
                    { w: 500, label: '500 Medium' },
                    { w: 600, label: '600 SemiBold' },
                    { w: 700, label: '700 Bold' },
                  ].map((wt) => (
                    <span key={wt.w} className="badge" style={{ fontFamily: 'var(--font-display)', fontWeight: wt.w }}>
                      {wt.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Primary UI & Body — Hanken Grotesk */}
              <div className="frame-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div className="control-label">
                    <span>UI &amp; BODY // SWISS NEO-GROTESQUE</span>
                    <span style={{ color: 'var(--accent-signal-ink)' }}>HANKEN GROTESK</span>
                  </div>
                  <div className="big-aa" style={{ fontFamily: 'var(--font-sans)', fontWeight: 800 }}>
                    Aa Bb Cc
                  </div>
                  <div className="glyph-run">
                    <div>ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>
                    <div>abcdefghijklmnopqrstuvwxyz • 0123456789</div>
                  </div>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginTop: 18,
                    paddingTop: 16,
                    borderTop: '1px solid var(--border-hairline)',
                  }}
                >
                  {[
                    { w: 400, label: '400 Regular' },
                    { w: 500, label: '500 Medium' },
                    { w: 600, label: '600 SemiBold' },
                    { w: 700, label: '700 Bold' },
                    { w: 800, label: '800 ExtraBold' },
                  ].map((wt) => (
                    <span key={wt.w} className="badge" style={{ fontFamily: 'var(--font-sans)', fontWeight: wt.w }}>
                      {wt.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Code & OS Telemetry Mono */}
              <div className="frame-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div className="control-label">
                    <span>CODE &amp; TELEMETRY // MONOSPACE</span>
                    <span style={{ color: 'var(--accent-signal-ink)' }}>JETBRAINS MONO</span>
                  </div>
                  <div className="big-aa mono">
                    01 / 05
                  </div>
                  <div className="mono tabular" style={{ fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.8 }}>
                    <div>[NEBTRA_SYS_v2.0] • 0123456789</div>
                    <div style={{ color: 'var(--ink-muted)' }}>
                      const venture = await nebtra.deploy(&#123; model: &apos;shared-rev&apos; &#125;);
                    </div>
                  </div>
                </div>
                <div
                  className="mono"
                  style={{
                    marginTop: 18,
                    padding: '10px 12px',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                    fontSize: 11,
                    color: 'var(--ink-muted)',
                  }}
                >
                  font-variant-numeric: tabular-nums; // Aligned live telemetry
                </div>
              </div>
            </div>

            {/* Interactive Type Playground */}
            <div className="type-playground">
              <div className="playground-bar">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${playFont === 'display' ? 'btn-primary' : ''}`}
                    onClick={() => {
                      setPlayFont('display');
                      if (playWeight > 700) setPlayWeight(700);
                      pushLog('FONT', 'Playground font → Space Grotesk');
                    }}
                  >
                    Space Grotesk
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${playFont === 'sans' ? 'btn-inverted' : ''}`}
                    onClick={() => {
                      setPlayFont('sans');
                      pushLog('FONT', 'Playground font → Hanken Grotesk');
                    }}
                  >
                    Hanken Grotesk
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${playFont === 'mono' ? 'btn-inverted' : ''}`}
                    onClick={() => {
                      setPlayFont('mono');
                      if (playWeight > 700) setPlayWeight(700);
                      pushLog('FONT', 'Playground font → JetBrains Mono');
                    }}
                  >
                    JetBrains Mono
                  </button>
                </div>

                <label className="playground-field tabular">
                  <span>SIZE {playSize}px</span>
                  <input
                    type="range"
                    min={16}
                    max={64}
                    value={playSize}
                    className="nebtra-range"
                    style={{ width: 96 }}
                    onChange={(e) => setPlaySize(Number(e.target.value))}
                  />
                </label>

                <label className="playground-field tabular">
                  <span>WEIGHT {playWeight}</span>
                  <input
                    type="range"
                    min={400}
                    max={playFont === 'sans' ? 800 : 700}
                    step={100}
                    value={playWeight}
                    className="nebtra-range"
                    style={{ width: 88 }}
                    onChange={(e) => setPlayWeight(Number(e.target.value))}
                  />
                </label>

                <label className="playground-field tabular">
                  <span>TRACKING {playTrack.toFixed(2)}em</span>
                  <input
                    type="range"
                    min={-0.05}
                    max={0.14}
                    step={0.01}
                    value={playTrack}
                    className="nebtra-range"
                    style={{ width: 88 }}
                    onChange={(e) => setPlayTrack(Number(e.target.value))}
                  />
                </label>
              </div>

              <textarea
                rows={2}
                value={playText}
                onChange={(e) => setPlayText(e.target.value)}
                aria-label="Live typography specimen tester"
                className="playground-input"
                style={{
                  fontFamily:
                    playFont === 'display'
                      ? 'var(--font-display)'
                      : playFont === 'mono'
                        ? 'var(--font-mono)'
                        : 'var(--font-sans)',
                  fontSize: `${playSize}px`,
                  fontWeight: playWeight,
                  letterSpacing: `${playTrack}em`,
                  lineHeight: 1.18,
                }}
              />
            </div>

            {/* Type Hierarchy Spec Table */}
            <div style={{ marginTop: 20, display: 'grid', gap: 10 }}>
              {TYPE_SCALE.map((row) => (
                <div
                  key={row.token}
                  className="frame-card type-scale-row"
                >
                  <div>
                    <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-signal-ink)' }}>
                      {row.token}
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                      {row.font}
                    </div>
                  </div>
                  <div className="mono tabular" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    <div>{row.weight}</div>
                    <div>
                      {row.size} · {row.tracking}
                    </div>
                  </div>
                  <div
                    className={row.font === 'JetBrains Mono' ? 'mono tabular' : ''}
                    style={{
                      fontFamily:
                        row.font === 'Space Grotesk'
                          ? 'var(--font-display)'
                          : row.font === 'JetBrains Mono'
                            ? 'var(--font-mono)'
                            : 'var(--font-sans)',
                      fontWeight: row.token.includes('H1') || row.token.includes('H2') ? 700 : 500,
                      fontSize: row.token.includes('H1') ? 22 : row.token.includes('H2') ? 17 : 14,
                      letterSpacing: row.token.includes('H1') ? '-0.03em' : '0',
                    }}
                  >
                    {row.sample}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 05 — BRAND PATTERNS & PHOTOREALISTIC APPLICATIONS */}
        <section id="applications" className="brand-section">
          <div className="container">
            <div className="section-header">
              <div>
                <div className="section-kicker">05 / BRAND PATTERNS &amp; COLLATERAL APPLICATIONS</div>
                <h2 className="section-title">Generative Assets &amp; Touchpoints</h2>
              </div>
              <div className="section-meta">
                Interactive generative network mesh, faceted deployment texture, matte cotton
                coral-edge cards, and frosted studio signage.
              </div>
            </div>

            {/* 05.1 Brand Patterns */}
            <div className="frame-grid-2" style={{ marginBottom: 24 }}>
              <div className="frame-card" style={{ padding: 18 }}>
                <div className="control-label">
                  <span>05.1A // GENERATIVE NETWORK MESH</span>
                  <Sparkles size={13} color="#FF4D2A" />
                </div>
                <GenerativeMeshPattern theme={theme} />
                <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
                  Abstract generative network graphic pattern representing AI orchestration nodes and
                  connected venture architectures.
                </p>
              </div>

              <div className="frame-card" style={{ padding: 18 }}>
                <div className="control-label">
                  <span>05.1B // FACETED MODULAR TEXTURE</span>
                  <Grid size={13} color="#FF4D2A" />
                </div>
                <FacetedModularPattern theme={theme} />
                <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
                  Faceted isometric modular blocks representing continuous code deployment and
                  repeatable agency sprint increments.
                </p>
              </div>
            </div>

            {/* 05.2 Tactile Brand Collateral & Signage */}
            <div className="frame-grid-3">
              {/* Interactive 3D Business Card */}
              <div className="frame-card" style={{ padding: 18 }}>
                <div className="control-label">
                  <span>MATTE COTTON CARDS · CORAL EDGE</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ minHeight: 26, padding: '2px 8px', fontSize: 10 }}
                    onClick={() => setCardFlipped((f) => !f)}
                  >
                    <RotateCw size={11} />
                    Flip
                  </button>
                </div>

                <div className="business-card-stage" onClick={() => setCardFlipped((f) => !f)}>
                  <div className={`biz-card ${cardFlipped ? 'flipped' : ''}`}>
                    {/* Front: Alabaster */}
                    <div className="biz-face biz-front">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <NebtraMark size={26} inkColor="#111214" accentColor="#FF4D2A" />
                        <span className="mono" style={{ fontSize: 9.5, opacity: 0.65 }}>
                          CORE TEAM [01/05]
                        </span>
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em' }}>NEBTRA STUDIO</div>
                        <div className="mono" style={{ fontSize: 10, opacity: 0.7, marginTop: 2 }}>
                          AI TOOLS &amp; CUSTOM WEB APPS
                        </div>
                      </div>
                    </div>

                    {/* Back: Obsidian */}
                    <div className="biz-face biz-back">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <NebtraMark size={26} inkColor="#F4F3EF" accentColor="#FF4D2A" />
                        <span className="mono" style={{ fontSize: 9.5, color: '#FF4D2A' }}>
                          nebtra.tech
                        </span>
                      </div>
                      <div className="mono" style={{ fontSize: 10.5, lineHeight: 1.5, opacity: 0.85 }}>
                        <div>hello@nebtra.tech</div>
                        <div style={{ opacity: 0.65 }}>@nebtra · SUITE 402</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Studio Signage Plaque */}
              <div className="frame-card" style={{ padding: 18 }}>
                <div className="control-label">
                  <span>STUDIO SIGNAGE // FROSTED ACRYLIC</span>
                  <span>SUITE 402</span>
                </div>
                <div className="signage-plaque">
                  <span className="plaque-bolt" style={{ top: 12, left: 12 }} />
                  <span className="plaque-bolt" style={{ top: 12, right: 12 }} />
                  <span className="plaque-bolt" style={{ bottom: 12, left: 12 }} />
                  <span className="plaque-bolt" style={{ bottom: 12, right: 12 }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                    <NebtraMark size={38} inkColor="var(--ink-primary)" accentColor="#FF4D2A" />
                    <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em' }}>
                      NEBTRA STUDIO
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 11.5, letterSpacing: '0.06em', color: 'var(--ink-muted)' }}>
                    // SOFTWARE AGENCY • <span style={{ color: '#FF4D2A', fontWeight: 700 }}>SUITE 402</span>
                  </div>
                </div>
              </div>

              {/* Agency Notebook & Core Team Pass */}
              <div className="frame-card" style={{ padding: 18 }}>
                <div className="control-label">
                  <span>AGENCY NOTEBOOK &amp; TEAM PASS</span>
                  <span>DEBOSSED</span>
                </div>
                <div
                  style={{
                    minHeight: 210,
                    background: '#111214',
                    color: '#F4F3EF',
                    border: '1px solid rgba(244,243,239,0.14)',
                    padding: 20,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                  }}
                >
                  {/* Notebook Cover */}
                  <div
                    style={{
                      width: 118,
                      height: 164,
                      background: '#181A1E',
                      border: '1px solid rgba(244,243,239,0.12)',
                      borderLeft: '6px solid #FF4D2A',
                      borderRadius: '2px 8px 8px 2px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
                    }}
                  >
                    <NebtraMark size={38} inkColor="#2F333B" accentColor="#2F333B" variant="monochrome" />
                    <span className="mono" style={{ fontSize: 8.5, letterSpacing: '0.14em', color: '#5A606B' }}>
                      NEBTRA OS
                    </span>
                  </div>

                  {/* Team Lanyard Badge */}
                  <div
                    style={{
                      flex: 1,
                      height: 164,
                      background: '#F4F3EF',
                      color: '#111214',
                      borderRadius: 6,
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <NebtraMark size={20} inkColor="#111214" accentColor="#FF4D2A" />
                      <span className="mono" style={{ fontSize: 9, fontWeight: 700, color: '#FF4D2A' }}>
                        PASS 01/05
                      </span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>CORE ENGINEER</div>
                      <div className="mono" style={{ fontSize: 9.5, opacity: 0.68 }}>
                        NEBTRA LABS // AI &amp; WEB
                      </div>
                    </div>
                    <div
                      style={{
                        height: 6,
                        background: 'repeating-linear-gradient(90deg, #111214 0 3px, transparent 3px 6px)',
                        opacity: 0.75,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 06 — INTERACTIVE CONTROLS & NEBTRA OS TELEMETRY */}
        <section id="telemetry" className="brand-section" style={{ borderBottom: 'none' }}>
          <div className="container">
            <div className="section-header">
              <div>
                <div className="section-kicker">06 / INTERACTIVE CONTROLS &amp; NEBTRA OS TELEMETRY</div>
                <h2 className="section-title">Live Brand OS Control Workbench</h2>
              </div>
              <div className="section-meta">
                Every button, switch, slider, and CLI command is live-bound to the NEBTRA OS
                telemetry engine, waveform chart, cluster matrix, and event stream.
              </div>
            </div>

            <TelemetryDeck
              theme={theme}
              swissGrid={swissGrid}
              onToggleSwissGrid={() => {
                setSwissGrid((g) => {
                  pushLog('GRID', !g ? 'Enabled 64px Swiss wireframe overlay' : 'Disabled Swiss wireframe overlay');
                  return !g;
                });
              }}
              onToggleTheme={() => handleSetTheme(theme === 'light' ? 'dark' : 'light')}
              logs={logs}
              onPushLog={pushLog}
            />
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="site-footer" style={{ borderTop: '1px solid var(--border-hairline)' }}>
        <div className="container footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <NebtraLockup
              height={30}
              inkColor="var(--ink-primary)"
              accentColor="#FF4D2A"
              showTagline={false}
            />
            <span>// BRAND IDENTITY SYSTEM v2.0</span>
          </div>
          <div>CORE TEAM [01/05] • nebtra.tech • @nebtra</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="pulse-dot" />
            <span>ALABASTER ↔ OBSIDIAN · SIGNAL CORAL #FF4D2A</span>
          </div>
        </div>
      </footer>

      {/* Toast Feedback */}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={14} color="#FF4D2A" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
