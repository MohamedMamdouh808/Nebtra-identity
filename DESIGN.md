# NEBTRA — Brand Identity System & OS Telemetry (`v2.0`)

> **Classification:** Student Software Agency • AI Tools & Custom Web Apps
> **Metadata:** `// CORE TEAM [01/05] • nebtra.tech • @nebtra`
> **Source Geometry:** `nebtra-logo.psd` (1024×682 canvas, 4 icon polygon layers + wordmark + tagline)

## 1. Strategic Foundation
- **Brand Mission:** Transforming business ideas into custom web applications, AI systems, and digital ventures through a structured workflow & shared-revenue business model.
- **Core Manifesto:** `STRUCTURED WORKFLOW. SHARED VENTURES.` — `TURNING BUSINESS IDEAS INTO CUSTOM WEB APPLICATIONS & AI TOOLS.`
- **Personality Axes:** Architectural · Precision-Engineered · Swiss Technical · Shared-Venture.
- **Visual Stance:** Swiss Neo-Grotesque Technical Editorial paired with an Industrial Precision OS control surface.

## 2. Canonical Color Palette System
| Token Name | Hex | Role | CSS Variable |
|---|---|---|---|
| **OBSIDIAN** | `#111214` | Core Dark Foundation (PSD layer: `#131416`) | `--nebtra-obsidian` |
| **ALABASTER** | `#F4F3EF` | Primary Studio Canvas | `--nebtra-alabaster` |
| **SIGNAL CORAL** | `#FF4D2A` | Bold Tech Accent (PSD layer: `#FF4C2B`) | `--nebtra-coral` |
| **TITANIUM** | `#A3A8B0` | System Neutral & Technical Labels | `--nebtra-titanium` |
| **GRAPHITE** | `#1E2024` | Interface & Elevated Dark Surfaces | `--nebtra-graphite` |

### Semantic Theme Mapping
- **Light Theme (`data-theme="light"` — Studio Canvas):**
  - `--bg-canvas`: `#F4F3EF` (Alabaster)
  - `--bg-surface`: `#FFFFFF`
  - `--bg-elevated`: `#EAE8E2`
  - `--ink-primary`: `#111214` (Obsidian, 16.9:1 contrast)
  - `--ink-secondary`: `#1E2024` (Graphite, 14.8:1 contrast)
  - `--ink-muted`: `#555A64` (Accessible Dark Titanium, 6.2:1 contrast)
  - `--border-hairline`: `rgba(17, 18, 20, 0.14)`
  - `--border-strong`: `rgba(17, 18, 20, 0.28)`
  - `--accent-signal`: `#FF4D2A` (Signal Coral)
- **Dark Theme (`data-theme="dark"` — Obsidian OS):**
  - `--bg-canvas`: `#111214` (Obsidian)
  - `--bg-surface`: `#17191C`
  - `--bg-elevated`: `#1E2024` (Graphite)
  - `--ink-primary`: `#F4F3EF` (Alabaster, 16.9:1 contrast)
  - `--ink-secondary`: `#D6D8DD`
  - `--ink-muted`: `#A3A8B0` (Titanium, 7.6:1 contrast)
  - `--border-hairline`: `rgba(244, 243, 239, 0.12)`
  - `--border-strong`: `rgba(244, 243, 239, 0.24)`
  - `--accent-signal`: `#FF4D2A` (Signal Coral)

## 3. Typography System
- **Geometric Tech Display (`--font-display`):** `Space Grotesk` (`400`, `500`, `600`, `700`) — angular ink-trap terminals echoing the `41°/90°` cuts of the NEBTRA mark; used for flagship hero titles, monograph section headings, and manifesto banners (`-0.03em` to `-0.04em` tracking).
- **Primary UI & Body Sans (`--font-sans`):** `Hanken Grotesk` (`400`, `500`, `600`, `700`, `800`) — crisp Swiss Neo-Grotesque readability for body copy, UI specs, and cards.
- **Code & OS Telemetry Mono (`--font-mono`):** `JetBrains Mono` (`400`, `500`, `600`, `700`) — `[NEBTRA_SYS_v2.0] • 0123456789`, always paired with `font-variant-numeric: tabular-nums` for metrics, timestamps, and coordinates.

## 4. Exact Logo Geometry (`nebtra-logo.psd`)
Normalized to `viewBox="0 0 185 180"` (180° rotational symmetry around `(92.5, 90)`):
1. `Icon - Black Top`: `0,51 58,1 127,61 127,110 58,50 0,100`
2. `Icon - Black Bottom`: `58,70 127,130 185,80 185,129 127,179 58,119`
3. `Icon - Orange Bottom Left`: `0,117 43,80 43,180 0,180`
4. `Icon - Orange Top Right`: `142,0 185,0 185,63 142,100`
- Full Lockup Bounding Box: `715 × 180` (Icon `185×180`, Gap `53px`, `NEBTRA` Wordmark `476×96` at `(238,21)`, `Tagline` `478×28` at `(237,137)`).

## 5. Layout, Rhythm & Motion Rules
- **Grid:** 4px/8px spatial rhythm, hairline `1px` architectural Swiss section dividers, zero heavy drop shadows or purple gradients.
- **Breakpoints:** `375px` (mobile), `768px` (tablet), `1024px` (laptop), `1440px` (desktop studio).
- **Motion:** GPU-composited `transform` and `opacity` only, `cubic-bezier(0.22, 1, 0.36, 1)` (`160ms–260ms`), `:active { transform: scale(0.97) }` tactile press feedback, strict `prefers-reduced-motion` support.
