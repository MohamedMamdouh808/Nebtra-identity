import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Cpu,
  Play,
  Pause,
  RotateCcw,
  Terminal,
  Zap,
  Rocket,
  Server,
} from 'lucide-react';

export interface TelemetryLogEntry {
  id: number;
  ts: string;
  tag: string;
  message: string;
}

interface TelemetryDeckProps {
  theme: 'light' | 'dark';
  swissGrid: boolean;
  onToggleSwissGrid: () => void;
  onToggleTheme: () => void;
  logs: TelemetryLogEntry[];
  onPushLog: (tag: string, message: string) => void;
}

type OsMode = 'ventures' | 'ai' | 'revenue';

interface ClusterNode {
  id: string;
  role: string;
  baseLoad: number;
  latency: number;
  region: string;
  status: 'NOMINAL' | 'SCALING' | 'SYNCED';
}

const BASE_NODES: ClusterNode[] = [
  { id: 'NEB-AI-01', role: 'LLM Inference Router', baseLoad: 64, latency: 14, region: 'eu-west', status: 'NOMINAL' },
  { id: 'NEB-WEB-02', role: 'Client Venture Apps', baseLoad: 48, latency: 18, region: 'us-east', status: 'NOMINAL' },
  { id: 'NEB-EDGE-03', role: 'Global Edge Gateway', baseLoad: 39, latency: 9, region: 'global', status: 'SYNCED' },
  { id: 'NEB-REV-04', role: 'Shared-Rev Ledger', baseLoad: 31, latency: 22, region: 'eu-cent', status: 'SYNCED' },
  { id: 'NEB-OPS-05', role: 'CI/CD Pipeline Runner', baseLoad: 55, latency: 16, region: 'us-west', status: 'SCALING' },
];

export const TelemetryDeck: React.FC<TelemetryDeckProps> = ({
  theme,
  swissGrid,
  onToggleSwissGrid,
  onToggleTheme,
  logs,
  onPushLog,
}) => {
  const [mode, setMode] = useState<OsMode>('ventures');
  const [streaming, setStreaming] = useState(true);
  const [autoScale, setAutoScale] = useState(true);
  const [revSync, setRevSync] = useState(true);
  const [sampleRate, setSampleRate] = useState(900);
  const [computeAlloc, setComputeAlloc] = useState(72);
  const [spikeBoost, setSpikeBoost] = useState(0);
  const [deployCount, setDeployCount] = useState(42);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('NEB-AI-01');
  const [cmdText, setCmdText] = useState('');
  const [tick, setTick] = useState(0);

  const [series, setSeries] = useState<number[]>([
    42, 46, 44, 51, 55, 49, 53, 60, 57, 62, 58, 54, 61, 66, 63, 59, 64, 68, 65, 62, 67, 71, 66, 64,
  ]);

  useEffect(() => {
    if (!streaming) return;
    const timer = window.setInterval(() => {
      setTick((t) => t + 1);
      setSeries((prev) => {
        const last = prev[prev.length - 1];
        const target = Math.min(96, Math.max(16, computeAlloc * 0.78 + spikeBoost));
        const drift = (target - last) * 0.25;
        const jitter = (Math.random() - 0.48) * (autoScale ? 7 : 15);
        const next = Math.round(Math.min(98, Math.max(12, last + drift + jitter)));
        return [...prev.slice(1), next];
      });
      setSpikeBoost((b) => (b > 0 ? Math.max(0, b - (autoScale ? 8 : 3)) : 0));
    }, sampleRate);
    return () => window.clearInterval(timer);
  }, [streaming, sampleRate, computeAlloc, spikeBoost, autoScale]);

  const currentLoad = series[series.length - 1];
  const avgLoad = Math.round(series.reduce((a, b) => a + b, 0) / series.length);
  const p95Latency = (11.2 + currentLoad * 0.14 - (autoScale ? 2.4 : 0)).toFixed(1);
  const mrr = 48290 + (revSync ? tick * 15 : 0) + (deployCount - 42) * 320;

  const liveNodes = useMemo(() => {
    return BASE_NODES.map((n, idx) => {
      const wave = Math.sin((tick + idx * 1.7) * 0.65) * (autoScale ? 6 : 13);
      const load = Math.round(
        Math.min(99, Math.max(12, n.baseLoad * (computeAlloc / 70) + wave + spikeBoost * 0.5))
      );
      const lat = Math.max(6, Math.round(n.latency + (load - 50) * 0.16));
      return { ...n, load, lat };
    });
  }, [tick, computeAlloc, spikeBoost, autoScale]);

  const selectedNode = liveNodes.find((n) => n.id === selectedNodeId) ?? liveNodes[0];

  const kpis = useMemo(() => {
    if (mode === 'ai') {
      return [
        { label: 'AI TOKENS / SEC', value: `${Math.round(1420 + currentLoad * 18).toLocaleString()}`, delta: '+12.4% OPT' },
        { label: 'INFERENCE P95', value: `${p95Latency} ms`, delta: autoScale ? 'AUTO-SCALED' : 'MANUAL' },
        { label: 'MODEL ACCURACY', value: '99.94%', delta: 'EVAL PASSED' },
        { label: 'GPU COMPUTE', value: `${computeAlloc}%`, delta: `${selectedNode.id}` },
      ];
    }
    if (mode === 'revenue') {
      return [
        { label: 'SHARED REV MRR', value: `$${mrr.toLocaleString()}`, delta: revSync ? '+LIVE SYNC' : 'PAUSED' },
        { label: 'ACTIVE VENTURES', value: '14', delta: '5 CO-BUILT' },
        { label: 'REV SHARE YIELD', value: '28.5%', delta: '+2.1% QOQ' },
        { label: 'DEPLOYMENTS', value: `#${deployCount}`, delta: 'ZERO DOWNTIME' },
      ];
    }
    return [
      { label: 'ACTIVE VENTURES', value: '14', delta: 'CORE TEAM [01/05]' },
      { label: 'API P95 LATENCY', value: `${p95Latency} ms`, delta: `AVG LOAD ${avgLoad}%` },
      { label: 'UPTIME SLA', value: '99.98%', delta: streaming ? 'STREAM LIVE' : 'STREAM PAUSED' },
      { label: 'PROD RELEASES', value: `v2.0.${deployCount}`, delta: 'NEBTRA OS' },
    ];
  }, [mode, currentLoad, p95Latency, autoScale, computeAlloc, selectedNode.id, mrr, revSync, deployCount, avgLoad, streaming]);

  // SVG Waveform path
  const chartW = 460;
  const chartH = 128;
  const points = series.map((v, i) => {
    const x = (i / (series.length - 1)) * chartW;
    const y = chartH - (v / 100) * (chartH - 18) - 8;
    return [x, y] as const;
  });
  const polylineStr = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaStr = `0,${chartH} ${polylineStr} ${chartW},${chartH}`;
  const lastPt = points[points.length - 1];

  const handleCommand = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    if (lower.includes('theme')) {
      onToggleTheme();
      onPushLog('CMD', `Executed "${clean}" → switched theme`);
    } else if (lower.includes('deploy')) {
      setDeployCount((d) => d + 1);
      onPushLog('DEPLOY', `Build v2.0.${deployCount + 1} shipped to edge (0 errors)`);
    } else if (lower.includes('spike')) {
      setSpikeBoost(28);
      onPushLog('LOAD', 'Synthetic traffic burst (+28%) injected into NEB-AI-01');
    } else if (lower.includes('grid')) {
      onToggleSwissGrid();
      onPushLog('UI', `Swiss architectural grid toggled via CLI`);
    } else {
      onPushLog('CLI', `$ ${clean} → [OK] status=NOMINAL load=${currentLoad}%`);
    }
    setCmdText('');
  };

  return (
    <div className="os-shell">
      {/* OS Top Bar */}
      <div className="os-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className={`pulse-dot ${streaming ? '' : 'coral'}`} />
          <strong>[NEBTRA_SYS_v2.0]</strong>
          <span style={{ opacity: 0.6 }}>// INTERACTIVE CONTROLS &amp; LIVE OS TELEMETRY</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }} className="tabular">
          <span style={{ opacity: 0.72 }}>THEME: {theme.toUpperCase()}</span>
          <span style={{ color: '#FF4D2A', fontWeight: 700 }}>
            LOAD: {currentLoad}% · {sampleRate}ms
          </span>
        </div>
      </div>

      <div className="os-grid">
        {/* LEFT PANE: INTERACTIVE CONTROLS */}
        <div className="os-controls-pane">
          <div className="pane-heading">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Cpu size={14} color="#FF4D2A" />
              Interactive Controls Kit
            </span>
            <span className="badge coral">LIVE BOUND</span>
          </div>

          {/* Segmented Mode Control */}
          <div>
            <div className="control-label">
              <span>Telemetry Mode Selector</span>
              <span>MODE: {mode.toUpperCase()}</span>
            </div>
            <div className="segmented" role="tablist" aria-label="Telemetry view mode">
              {([
                { id: 'ventures', label: 'Ventures' },
                { id: 'ai', label: 'AI Engine' },
                { id: 'revenue', label: 'Shared Rev' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab.id}
                  className={`seg-btn ${mode === tab.id ? 'active' : ''}`}
                  onClick={() => {
                    setMode(tab.id);
                    onPushLog('MODE', `Switched telemetry lens → ${tab.label.toUpperCase()}`);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons Showcase */}
          <div>
            <div className="control-label">
              <span>Tactile Action Controls</span>
              <span>PRESS FEEDBACK: 0.97×</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setDeployCount((c) => c + 1);
                  onPushLog('DEPLOY', `Shipped NEBTRA release v2.0.${deployCount + 1} across 5 nodes`);
                }}
              >
                <Rocket size={14} />
                Deploy Release
              </button>
              <button
                type="button"
                className="btn btn-inverted"
                onClick={() => {
                  setSpikeBoost(30);
                  onPushLog('SIGNAL', 'Injected synthetic +30% AI inference spike');
                }}
              >
                <Zap size={14} />
                Inject Spike
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setStreaming((s) => {
                    onPushLog('STREAM', !s ? 'Telemetry stream resumed' : 'Telemetry stream paused');
                    return !s;
                  });
                }}
              >
                {streaming ? <Pause size={14} /> : <Play size={14} />}
                {streaming ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setComputeAlloc(72);
                  setSampleRate(900);
                  setSpikeBoost(0);
                  setAutoScale(true);
                  onPushLog('SYS', 'Restored NEBTRA OS control defaults');
                }}
              >
                <RotateCcw size={14} />
                Reset
              </button>
            </div>
          </div>

          {/* Tactile Switches */}
          <div>
            <div className="control-label">
              <span>System Feature Toggles</span>
              <span>4 BINDINGS</span>
            </div>
            <div className="switch-list">
              <div className="switch-row">
                <div className="switch-meta">
                  <span className="switch-title">LIVE TELEMETRY STREAM</span>
                  <span className="switch-desc">Real-time node polling &amp; waveform ingestion</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={streaming}
                  aria-label="Toggle live telemetry stream"
                  className={`toggle-track ${streaming ? 'on' : ''}`}
                  onClick={() => {
                    setStreaming((v) => !v);
                    onPushLog('STREAM', streaming ? 'Paused real-time ingestion' : 'Resumed real-time ingestion');
                  }}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>

              <div className="switch-row">
                <div className="switch-meta">
                  <span className="switch-title">AI AUTO-SCALING</span>
                  <span className="switch-desc">Dampens latency spikes on NEB-AI-01 cluster</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoScale}
                  aria-label="Toggle AI auto-scaling"
                  className={`toggle-track ${autoScale ? 'on' : ''}`}
                  onClick={() => {
                    setAutoScale((v) => !v);
                    onPushLog('SCALE', !autoScale ? 'AI auto-scaler engaged' : 'AI auto-scaler disabled');
                  }}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>

              <div className="switch-row">
                <div className="switch-meta">
                  <span className="switch-title">SWISS 64PX GRID OVERLAY</span>
                  <span className="switch-desc">Reveals Signal Coral viewport construction guides</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={swissGrid}
                  aria-label="Toggle Swiss grid overlay"
                  className={`toggle-track ${swissGrid ? 'on' : ''}`}
                  onClick={onToggleSwissGrid}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>

              <div className="switch-row">
                <div className="switch-meta">
                  <span className="switch-title">SHARED-REVENUE LEDGER SYNC</span>
                  <span className="switch-desc">Live venture revenue attribution stream</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={revSync}
                  aria-label="Toggle shared revenue ledger sync"
                  className={`toggle-track ${revSync ? 'on' : ''}`}
                  onClick={() => {
                    setRevSync((v) => !v);
                    onPushLog('LEDGER', !revSync ? 'Shared-revenue ticker synced' : 'Shared-revenue ticker muted');
                  }}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>
            </div>
          </div>

          {/* Precision Range Sliders */}
          <div className="slider-stack">
            <div className="slider-item">
              <div className="slider-head tabular">
                <span>COMPUTE ALLOCATION</span>
                <strong style={{ color: 'var(--accent-signal-ink)' }}>{computeAlloc}%</strong>
              </div>
              <input
                type="range"
                min={25}
                max={100}
                value={computeAlloc}
                aria-label="Compute allocation percentage"
                className="nebtra-range"
                onChange={(e) => setComputeAlloc(Number(e.target.value))}
              />
            </div>

            <div className="slider-item">
              <div className="slider-head tabular">
                <span>TELEMETRY SAMPLING INTERVAL</span>
                <strong style={{ color: 'var(--accent-signal-ink)' }}>{sampleRate} ms</strong>
              </div>
              <input
                type="range"
                min={350}
                max={2000}
                step={50}
                value={sampleRate}
                aria-label="Telemetry sampling interval in milliseconds"
                className="nebtra-range"
                onChange={(e) => setSampleRate(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Interactive CLI Command Input */}
          <div>
            <div className="control-label">
              <span>NEBTRA OS Command Input</span>
              <span>PRESS ENTER</span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCommand(cmdText);
              }}
              className="cmd-input-wrap"
            >
              <Terminal size={14} color="#FF4D2A" />
              <input
                type="text"
                value={cmdText}
                onChange={(e) => setCmdText(e.target.value)}
                placeholder="Type command (e.g. deploy, spike, theme, grid)..."
                className="cmd-input"
                aria-label="NEBTRA OS command input"
              />
              <button type="submit" className="btn btn-sm btn-primary">
                Run
              </button>
            </form>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {['deploy --prod', 'spike --ai', 'theme --toggle', 'grid --inspect'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="btn btn-sm"
                  style={{ fontSize: 10.5 }}
                  onClick={() => handleCommand(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT PANE: NEBTRA OS TELEMETRY */}
        <div className="os-telemetry-pane">
          <div className="pane-heading">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Activity size={14} color="#FF4D2A" />
              NEBTRA OS Telemetry
            </span>
            <span className="badge ok">ALL SYSTEMS NOMINAL</span>
          </div>

          {/* 4 Live KPI Tiles */}
          <div className="kpi-grid tabular">
            {kpis.map((k) => (
              <div key={k.label} className="kpi-tile">
                <span className="kpi-label">{k.label}</span>
                <span className="kpi-value">{k.value}</span>
                <span className="kpi-delta">{k.delta}</span>
              </div>
            ))}
          </div>

          {/* Live SVG Throughput Waveform */}
          <div className="chart-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
              }}
              className="tabular"
            >
              <span style={{ color: 'var(--ink-muted)' }}>
                REAL-TIME SIGNAL THROUGHPUT ({series.length} SAMPLES)
              </span>
              <span style={{ color: 'var(--accent-signal-ink)', fontWeight: 700 }}>
                PEAK {Math.max(...series)}% · NOW {currentLoad}%
              </span>
            </div>
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              style={{ width: '100%', height: 132, display: 'block' }}
              role="img"
              aria-label="Live NEBTRA OS telemetry throughput waveform"
            >
              <defs>
                <linearGradient id="nebtraWaveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF4D2A" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#FF4D2A" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {[25, 50, 75].map((pct) => {
                const y = chartH - (pct / 100) * (chartH - 18) - 8;
                return (
                  <line
                    key={pct}
                    x1={0}
                    y1={y}
                    x2={chartW}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    strokeDasharray="3 3"
                  />
                );
              })}
              <polygon points={areaStr} fill="url(#nebtraWaveFill)" />
              <polyline
                points={polylineStr}
                fill="none"
                stroke="#FF4D2A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx={lastPt[0]} cy={lastPt[1]} r="4" fill="#FF4D2A" />
              <circle cx={lastPt[0]} cy={lastPt[1]} r="8" fill="#FF4D2A" fillOpacity="0.22" />
            </svg>
          </div>

          {/* Core Team [01/05] Node Matrix */}
          <div>
            <div className="control-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Server size={12} />
                Cluster Matrix // Core Team [01/05]
              </span>
              <span>CLICK NODE TO INSPECT</span>
            </div>
            <div className="node-list tabular">
              {liveNodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`node-row ${selectedNodeId === node.id ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedNodeId(node.id);
                    onPushLog('NODE', `Inspecting ${node.id} (${node.role}) · ${node.load}% load · ${node.lat}ms`);
                  }}
                >
                  <strong>{node.id}</strong>
                  <div className="load-bar-track" aria-hidden="true">
                    <div className="load-bar-fill" style={{ width: `${node.load}%` }} />
                  </div>
                  <span style={{ textAlign: 'right' }}>{node.load}%</span>
                  <span
                    className="node-status"
                    style={{
                      textAlign: 'right',
                      color: node.load > 82 ? '#FF4D2A' : 'var(--ink-muted)',
                      fontWeight: 600,
                    }}
                  >
                    {node.lat}ms
                  </span>
                </button>
              ))}
            </div>
            <div
              className="mono"
              style={{
                marginTop: 8,
                padding: '8px 12px',
                fontSize: 11,
                border: '1px solid var(--border-hairline)',
                background: 'var(--bg-surface)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span>
                INSPECTOR: <strong style={{ color: 'var(--accent-signal-ink)' }}>{selectedNode.id}</strong> —{' '}
                {selectedNode.role}
              </span>
              <span style={{ color: 'var(--ink-muted)' }}>
                REGION: {selectedNode.region.toUpperCase()} · STATUS: {selectedNode.status}
              </span>
            </div>
          </div>

          {/* Live OS Console */}
          <div>
            <div className="control-label">
              <span>Live OS Event Stream</span>
              <span>{logs.length} EVENTS</span>
            </div>
            <div className="os-console tabular" role="log" aria-live="polite">
              {logs.map((entry) => (
                <div key={entry.id} className="console-line">
                  <span className="console-ts">{entry.ts}</span>
                  <span className="console-tag">[{entry.tag}]</span>
                  <span>{entry.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
