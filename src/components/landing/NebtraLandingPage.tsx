import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Menu, X } from 'lucide-react';
import { BRAND_PILLARS } from '../../data/brandData';
import { NebtraMark } from '../NebtraLogo';
import { PixelStageCanvas } from './PixelStageCanvas';
import { LANDING_SCENES } from './pixelScenes';
import './nebtra-landing.css';

interface NebtraLandingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenBrandSystem: () => void;
}

const PROCESS_STEPS = [
  {
    code: 'STEP 01',
    title: 'Discovery Spec',
    desc: 'You send the problem, audience, and constraints. We define the smallest high-leverage scope and verify technical feasibility before writing code.',
  },
  {
    code: 'STEP 02',
    title: 'Architecture Blueprint',
    desc: 'Data models, interface tokens, API contracts, and AI pipeline boundaries are mapped cleanly with zero decorative bloat.',
  },
  {
    code: 'STEP 03',
    title: 'Vertical Slices',
    desc: 'We ship working, clickable milestones in short cycles so you test real flows early instead of waiting on static mockups.',
  },
  {
    code: 'STEP 04',
    title: 'Launch & Telemetry',
    desc: 'Responsive QA, accessibility contrast checks, live monitoring hooks, and clean documentation ready for your team to scale.',
  },
];

const NEXT_STEPS = [
  {
    code: '01',
    title: 'You send the shape of it',
    desc: 'A short paragraph describing the product, tool, or venture idea is enough to kick off the conversation.',
  },
  {
    code: '02',
    title: 'We scope architecture & fit',
    desc: 'Core Team [01/05] reviews feasibility, workflow model, and whether a build or shared-venture path fits best.',
  },
  {
    code: '03',
    title: 'You see it moving',
    desc: 'An interactive prototype and concrete delivery roadmap — not a generic slide deck.',
  },
];

const VERIFIED_STATS = [
  { value: '05', label: 'Core Team [01/05]', accent: false },
  { value: '04', label: 'PSD Mark Polygons', accent: true },
  { value: '16.9:1', label: 'Alabaster / Obsidian Contrast', accent: false },
  { value: '60fps', label: 'Canvas Physics Engine', accent: false },
];

export const NebtraLandingPage: React.FC<NebtraLandingPageProps> = ({
  theme,
  onToggleTheme,
  onOpenBrandSystem,
}) => {
  const stageTrackRef = useRef<HTMLElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Brief form state (client-side demo preview)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [topic, setTopic] = useState('Custom Web Application');
  const [brief, setBrief] = useState('');
  const [submitted, setSubmitted] = useState<{
    name: string;
    email: string;
    topic: string;
  } | null>(null);

  const inkColor = theme === 'dark' ? '#F4F3EF' : '#111214';
  const activeScene = LANDING_SCENES[activeIndex];

  // Scroll-linked sticky stage controller (desktop > 768px) — releases naturally past Scene 04
  useEffect(() => {
    let raf = 0;

    const updateFromScroll = () => {
      if (window.innerWidth <= 768) return;
      const track = stageTrackRef.current;
      if (!track) return;

      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, -rect.top / scrollable));

      setStageProgress(raw);
      const idx = Math.min(
        LANDING_SCENES.length - 1,
        Math.floor(raw * LANDING_SCENES.length)
      );
      setActiveIndex(idx);
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const jumpToScene = (index: number) => {
    setActiveIndex(index);
    setStageProgress((index + 0.5) / LANDING_SCENES.length);

    if (window.innerWidth > 768 && stageTrackRef.current) {
      const track = stageTrackRef.current;
      const scrollable = Math.max(0, track.offsetHeight - window.innerHeight);
      const top = track.offsetTop + scrollable * ((index + 0.25) / LANDING_SCENES.length);
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      jumpToScene((index + 1) % LANDING_SCENES.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      jumpToScene((index - 1 + LANDING_SCENES.length) % LANDING_SCENES.length);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !brief.trim()) return;
    setSubmitted({ name: name.trim(), email: email.trim(), topic });
  };

  return (
    <div className="nb-landing">
      {/* Persistent Top Header */}
      <header className="nb-header">
        <div className="nb-header-inner">
          <button
            type="button"
            className="nb-brand-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="NEBTRA — Back to top"
          >
            <NebtraMark size={20} inkColor={inkColor} accentColor="#FF4D2A" />
            <span>
              NEBTRA<span className="nb-brand-dot">.</span>
            </span>
          </button>

          <nav className="nb-nav" aria-label="Primary">
            <a className="nb-nav-link" href="#stage">
              Showcase
            </a>
            <a className="nb-nav-link" href="#manifesto">
              Manifesto
            </a>
            <a className="nb-nav-link" href="#principles">
              Principles
            </a>
            <a className="nb-nav-link" href="#process">
              Process
            </a>
            <a className="nb-nav-link" href="#contact">
              Contact
            </a>
          </nav>

          <div className="nb-header-actions">
            <button
              type="button"
              className="nb-system-btn"
              onClick={onOpenBrandSystem}
              title="Open original NEBTRA Brand Identity System v2.0"
            >
              Brand System <ArrowUpRight size={13} />
            </button>

            <button
              type="button"
              className="nb-theme-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
              <span className="nb-theme-square" aria-hidden="true" />
            </button>

            <button
              type="button"
              className="nb-menu-toggle"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Dropdown Drawer */}
      <nav
        className={`nb-mobile-drawer ${mobileMenuOpen ? 'is-open' : ''}`}
        aria-label="Mobile Navigation"
      >
        {[
          { label: 'Showcase', href: '#stage' },
          { label: 'Manifesto', href: '#manifesto' },
          { label: 'Principles', href: '#principles' },
          { label: 'Process', href: '#process' },
          { label: 'Contact', href: '#contact' },
        ].map((item) => (
          <a key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>
            <span>{item.label}</span>
            <ArrowUpRight size={14} />
          </a>
        ))}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenBrandSystem();
          }}
        >
          <span>Open Brand System v2.0</span>
          <ArrowUpRight size={14} />
        </button>
      </nav>

      <main>
        {/* ================================================================
            Sticky 4-Scene Interactive Pixel Canvas Stage
            ================================================================ */}
        <section
          id="stage"
          ref={stageTrackRef}
          className="nb-stage-track"
          aria-label="NEBTRA Interactive Showcase"
        >
          <div className="nb-stage-sticky">
            <div className="nb-bg-grid" aria-hidden="true" />

            <div className="nb-stage-inner">
              {/* Left architectural editorial column — zero collision with canvas */}
              <div className="nb-stage-copy-col">
                <div className="nb-stage-overlay-top" key={`head-${activeScene.id}`}>
                  <div className="nb-scene-eyebrow">
                    <span className="nb-scene-index">{activeScene.index}</span>
                    <span className="nb-scene-eyebrow-rule" aria-hidden="true" />
                    <span>{activeScene.label}</span>
                  </div>
                  <h1 className="nb-scene-title">
                    <span>{activeScene.titleLines[0]}</span>
                    <span>{activeScene.titleLines[1]}</span>
                  </h1>
                </div>

                <div className="nb-stage-overlay-bottom">
                  <div className="nb-scene-copy-box" key={`copy-${activeScene.id}`}>
                    <p className="nb-scene-copy">{activeScene.description}</p>
                    <p className="nb-scene-meta">{activeScene.spriteNote}</p>
                  </div>

                  <div className="nb-scene-controls">
                    <div className="nb-scene-tabs" role="tablist" aria-label="Showcase scenes">
                      {LANDING_SCENES.map((scene, idx) => (
                        <button
                          key={scene.id}
                          type="button"
                          role="tab"
                          aria-selected={activeIndex === idx}
                          aria-label={`Scene ${scene.index}: ${scene.label}`}
                          className={`nb-scene-tab ${activeIndex === idx ? 'is-active' : ''}`}
                          onClick={() => jumpToScene(idx)}
                          onKeyDown={(e) => handleTabKeyDown(e, idx)}
                        >
                          {scene.index}
                        </button>
                      ))}
                    </div>

                    <div className="nb-stage-hint">
                      <span className="nb-stage-progress-track" aria-hidden="true">
                        <span
                          className="nb-stage-progress-fill"
                          style={{
                            width: `${Math.max(
                              ((activeIndex + 1) / LANDING_SCENES.length) * 100,
                              stageProgress * 100
                            )}%`,
                          }}
                        />
                      </span>
                      <span>
                        Scroll <ArrowDown size={11} style={{ display: 'inline', verticalAlign: '-2px' }} /> · Push grid
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right dedicated Interactive Physics Canvas */}
              <div className="nb-stage-canvas-wrap">
                <PixelStageCanvas sceneId={activeScene.id} theme={theme} />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            01 — Manifesto Split
            ================================================================ */}
        <section id="manifesto" className="nb-section">
          <div className="nb-bg-grid" aria-hidden="true" />
          <div className="nb-section-inner">
            <div className="nb-manifesto-grid">
              <div className="nb-manifesto-aside">
                <span className="nb-section-label">
                  <span className="is-num">01</span> — Manifesto
                </span>

                <div className="nb-mark-specimen">
                  <NebtraMark
                    size={84}
                    inkColor={inkColor}
                    accentColor="#FF4D2A"
                    showGrid
                  />
                  <span className="nb-specimen-caption">
                    nebtra-logo.psd · 185u × 180u normalized geometry · 41°/90° parallel slope · Signal Coral #FF4D2A
                  </span>
                </div>
              </div>

              <div className="nb-manifesto-copy">
                <h2 className="nb-manifesto-lead">
                  Transforming business ideas into custom web applications, AI systems, and digital ventures.
                </h2>
                <p>
                  NEBTRA is a student software agency engineered around a structured workflow and shared-revenue model. Instead of shipping bloated templates or decorative mockups, we build focused software products that solve real operational bottlenecks.
                </p>
                <p>
                  Every visual rule in this demo comes directly from our Brand Identity System: Alabaster studio canvas (#F4F3EF), Obsidian OS ink (#111214), Titanium telemetry metadata (#A3A8B0), and one decisive Signal Coral accent (#FF4D2A).
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            02 — Principles (2×2 Hairline Grid)
            ================================================================ */}
        <section id="principles" className="nb-section">
          <div className="nb-section-inner">
            <span className="nb-section-label">
              <span className="is-num">02</span> — Principles
            </span>
            <h2 className="nb-section-heading">Four rules driving every build.</h2>

            <div className="nb-principles-grid">
              {BRAND_PILLARS.map((pillar) => (
                <article key={pillar.code} className="nb-principle-cell">
                  <span className="nb-cell-index">{pillar.code}</span>
                  <h3 className="nb-cell-title">{pillar.title}</h3>
                  <p className="nb-cell-desc">{pillar.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            03 — How It Works + Verified Telemetry Strip
            ================================================================ */}
        <section id="process" className="nb-section">
          <div className="nb-section-inner">
            <span className="nb-section-label">
              <span className="is-num">03</span> — How it works
            </span>
            <h2 className="nb-section-heading">Structured from brief to launch.</h2>

            <div className="nb-steps-list">
              {PROCESS_STEPS.map((step) => (
                <div key={step.code} className="nb-step-row">
                  <span className="nb-step-code">{step.code}</span>
                  <h3 className="nb-step-title">{step.title}</h3>
                  <p className="nb-step-desc">{step.desc}</p>
                </div>
              ))}
            </div>

            <div className="nb-stats-grid" aria-label="NEBTRA System Facts">
              {VERIFIED_STATS.map((stat) => (
                <div key={stat.label} className="nb-stat-cell">
                  <span className={`nb-stat-value ${stat.accent ? 'is-accent' : ''}`}>
                    {stat.value}
                  </span>
                  <span className="nb-stat-label">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            04 — Start A Conversation (Underline Form + Direct Info)
            ================================================================ */}
        <section id="contact" className="nb-section">
          <div className="nb-bg-grid" aria-hidden="true" />
          <div className="nb-section-inner">
            <span className="nb-section-label">
              <span className="is-num">04</span> — Start a conversation
            </span>
            <h2 className="nb-section-heading">Tell us what the product has to do.</h2>

            <div className="nb-contact-grid">
              {/* Left: Minimal Underline Brief Form */}
              <div>
                {submitted ? (
                  <div className="nb-receipt" role="status">
                    <p className="nb-receipt-title">Demo Brief Captured</p>
                    <p>
                      Thanks, <strong>{submitted.name}</strong>. Your inquiry for{' '}
                      <strong>{submitted.topic}</strong> ({submitted.email}) passed client-side validation.
                    </p>
                    <p>
                      This is a front-end demo on the <code>test</code> branch — no message was sent to a backend server yet.
                    </p>
                    <button
                      type="button"
                      className="nb-cta-btn is-outline"
                      onClick={() => {
                        setSubmitted(null);
                        setName('');
                        setEmail('');
                        setCompany('');
                        setBrief('');
                      }}
                    >
                      Send another preview
                    </button>
                  </div>
                ) : (
                  <form className="nb-form" onSubmit={handleSubmit}>
                    <div className="nb-field-row">
                      <label className="nb-field">
                        <span className="nb-label">Your name</span>
                        <input
                          className="nb-input"
                          type="text"
                          required
                          placeholder="Ada Lovelace"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </label>

                      <label className="nb-field">
                        <span className="nb-label">Email</span>
                        <input
                          className="nb-input"
                          type="email"
                          required
                          placeholder="you@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </label>
                    </div>

                    <div className="nb-field-row">
                      <label className="nb-field">
                        <span className="nb-label">Company (optional)</span>
                        <input
                          className="nb-input"
                          type="text"
                          placeholder="Where you work"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                        />
                      </label>

                      <label className="nb-field">
                        <span className="nb-label">What is it about</span>
                        <select
                          className="nb-select"
                          value={topic}
                          onChange={(e) => setTopic(e.target.value)}
                        >
                          <option value="Custom Web Application">Custom Web Application</option>
                          <option value="AI Tool / Automation">AI Tool / Automation</option>
                          <option value="Shared Venture Build">Shared Venture Build</option>
                          <option value="Something Else">Something Else</option>
                        </select>
                      </label>
                    </div>

                    <label className="nb-field">
                      <span className="nb-label">The brief</span>
                      <textarea
                        className="nb-textarea"
                        required
                        placeholder="What the platform needs to accomplish, target timeline, and any technical constraints."
                        value={brief}
                        onChange={(e) => setBrief(e.target.value)}
                      />
                    </label>

                    <button type="submit" className="nb-cta-btn">
                      Send the brief <ArrowUpRight size={14} />
                    </button>
                  </form>
                )}
              </div>

              {/* Right: Direct Studio Info + Brand System Link */}
              <div>
                <div className="nb-direct-card">
                  <div className="nb-direct-row">
                    <span className="nb-direct-key">Web</span>
                    <span className="nb-direct-val">nebtra.tech</span>
                  </div>
                  <div className="nb-direct-row">
                    <span className="nb-direct-key">Social</span>
                    <span className="nb-direct-val">@nebtra</span>
                  </div>
                  <div className="nb-direct-row">
                    <span className="nb-direct-key">Team</span>
                    <span className="nb-direct-val">Core Team [01/05]</span>
                  </div>
                  <div className="nb-direct-row">
                    <span className="nb-direct-key">Model</span>
                    <span className="nb-direct-val">Structured Workflow · Shared Ventures</span>
                  </div>
                </div>

                <p className="nb-direct-note">
                  Want to inspect the original logo geometry inspector, WCAG contrast lab, motion studio reel, and OS telemetry workbench?
                </p>

                <button
                  type="button"
                  className="nb-cta-btn is-outline"
                  onClick={onOpenBrandSystem}
                >
                  Open Brand System v2.0 <ArrowUpRight size={14} />
                </button>
              </div>
            </div>

            {/* 3-Column What Happens Next Strip */}
            <div className="nb-next-grid">
              {NEXT_STEPS.map((item) => (
                <div key={item.code} className="nb-next-cell">
                  <span className="nb-cell-index">{item.code}</span>
                  <h3 className="nb-cell-title">{item.title}</h3>
                  <p className="nb-cell-desc">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Consistent 4-Column Hairline Footer */}
      <footer className="nb-footer">
        <div className="nb-footer-inner">
          <span>NEBTRA · Student Software Agency</span>
          <span>Structured Workflow · Shared Ventures</span>
          <button type="button" className="nb-footer-link" onClick={onOpenBrandSystem}>
            Brand System v2.0 <ArrowUpRight size={12} />
          </button>
          <span className="nb-footer-right">nebtra.tech · @nebtra</span>
        </div>
      </footer>
    </div>
  );
};
