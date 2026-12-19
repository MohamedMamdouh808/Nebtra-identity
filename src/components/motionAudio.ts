/**
 * Synthesized Broadcast Studio Sound Engine for NEBTRA Code-to-Logo Pro.
 * Pure Web Audio API (zero external MP3 assets): drives both live playback cues
 * and deterministic muxed audio export inside MediaRecorder 1080p video files.
 */

export type ProSoundCue =
  | 'initLaser'
  | 'bracketsSnap'
  | 'slashIgnite'
  | 'orbitalMorph'
  | 'coralLock'
  | 'wordmarkReveal'
  | 'specularGlint';

export const PRO_SOUND_TIMELINE: readonly { t: number; cue: ProSoundCue }[] = [
  { t: 0.02, cue: 'initLaser' },
  { t: 0.14, cue: 'bracketsSnap' },
  { t: 0.38, cue: 'slashIgnite' },
  { t: 1.16, cue: 'orbitalMorph' },
  { t: 2.26, cue: 'coralLock' },
  { t: 3.12, cue: 'wordmarkReveal' },
  { t: 4.14, cue: 'specularGlint' },
];

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Soft pink-ish tilt for cleaner studio air/whoosh texture
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.18) * 1.4;
  }
  return buffer;
}

export function scheduleCueAt(
  ctx: AudioContext,
  destination: AudioNode,
  cue: ProSoundCue,
  when: number
) {
  const t0 = Math.max(ctx.currentTime, when);

  if (cue === 'initLaser') {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 0.28);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2600, t0);
    filter.frequency.exponentialRampToValueAtTime(680, t0 + 0.24);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.14, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);

    src.connect(filter).connect(gain).connect(destination);
    src.start(t0);
    src.stop(t0 + 0.28);
    return;
  }

  if (cue === 'bracketsSnap') {
    // Crisp dual tactile Swiss switch clicks + tight low thump
    for (const offset of [0, 0.055]) {
      const ts = t0 + offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, ts);
      osc.frequency.exponentialRampToValueAtTime(84, ts + 0.075);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ts);
      g.gain.linearRampToValueAtTime(0.22, ts + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.09);

      osc.connect(g).connect(destination);
      osc.start(ts);
      osc.stop(ts + 0.1);

      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = createNoiseBuffer(ctx, 0.025);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 3100;
      hp.Q.value = 2.4;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.2, ts);
      cg.gain.exponentialRampToValueAtTime(0.0001, ts + 0.022);
      clickSrc.connect(hp).connect(cg).connect(destination);
      clickSrc.start(ts);
      clickSrc.stop(ts + 0.025);
    }
    return;
  }

  if (cue === 'slashIgnite') {
    // Clean precision harmonic ping (A5 + E6)
    const freqs = [880, 1318.51];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t0);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.045, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.48);

      osc.connect(g).connect(destination);
      osc.start(t0);
      osc.stop(t0 + 0.5);
    });
    return;
  }

  if (cue === 'orbitalMorph') {
    // Weighted metallic orbital whoosh + rising sub-tension into Coral Lock
    const dur = 1.06;
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, dur + 0.05);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.6;
    bp.frequency.setValueAtTime(220, t0);
    bp.frequency.exponentialRampToValueAtTime(1420, t0 + dur * 0.62);
    bp.frequency.exponentialRampToValueAtTime(420, t0 + dur);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(0.22, t0 + dur * 0.58);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(bp).connect(ng).connect(destination);
    src.start(t0);
    src.stop(t0 + dur + 0.03);

    // Subtle rising tension sine leading right into t = 2.26s impact
    const riser = ctx.createOscillator();
    riser.type = 'sine';
    riser.frequency.setValueAtTime(62, t0);
    riser.frequency.exponentialRampToValueAtTime(118, t0 + dur);

    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, t0);
    rg.gain.linearRampToValueAtTime(0.14, t0 + dur * 0.9);
    rg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.02);

    riser.connect(rg).connect(destination);
    riser.start(t0);
    riser.stop(t0 + dur + 0.03);
    return;
  }

  if (cue === 'coralLock') {
    // Signature Magnetic Coral Lock Impact: sub drop + mechanical snap + modern Asus2 bloom
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, t0);
    sub.frequency.exponentialRampToValueAtTime(34, t0 + 0.36);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, t0);
    subGain.gain.linearRampToValueAtTime(0.55, t0 + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.52);

    sub.connect(subGain).connect(destination);
    sub.start(t0);
    sub.stop(t0 + 0.54);

    // Crisp transient mechanical lock impulse
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = createNoiseBuffer(ctx, 0.045);
    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.value = 2850;
    snapFilter.Q.value = 1.8;
    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.38, t0);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
    snapSrc.connect(snapFilter).connect(snapGain).connect(destination);
    snapSrc.start(t0);
    snapSrc.stop(t0 + 0.045);

    // Warm architectural Asus2 harmonic bloom (110Hz, 164.8Hz, 220Hz, 246.9Hz)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, t0);
    lp.frequency.exponentialRampToValueAtTime(480, t0 + 1.45);
    lp.connect(destination);

    const chord = [110, 164.81, 220, 246.94];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, t0);
      cg.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.06, t0 + 0.05);
      cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
      osc.connect(cg).connect(lp);
      osc.start(t0);
      osc.stop(t0 + 1.55);
    });
    return;
  }

  if (cue === 'wordmarkReveal') {
    // 6 ultra-clean rising micro-ticks synced to N-E-B-T-R-A staggered entry
    for (let i = 0; i < 6; i++) {
      const ts = t0 + i * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980 + i * 130, ts);
      osc.frequency.exponentialRampToValueAtTime(640 + i * 95, ts + 0.045);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ts);
      g.gain.linearRampToValueAtTime(0.055, ts + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.06);

      osc.connect(g).connect(destination);
      osc.start(ts);
      osc.stop(ts + 0.065);
    }

    // Airy horizontal scanner silk sweep
    const sweepSrc = ctx.createBufferSource();
    sweepSrc.buffer = createNoiseBuffer(ctx, 0.8);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1600, t0);
    hp.frequency.exponentialRampToValueAtTime(4200, t0 + 0.72);
    hp.Q.value = 3.5;

    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t0);
    sg.gain.linearRampToValueAtTime(0.11, t0 + 0.2);
    sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.78);

    sweepSrc.connect(hp).connect(sg).connect(destination);
    sweepSrc.start(t0);
    sweepSrc.stop(t0 + 0.8);
    return;
  }

  if (cue === 'specularGlint') {
    // Subtle crystalline shimmer tail during the 41° specular glint
    const tones = [659.25, 987.77, 1318.51];
    tones.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.048 : 0.028, t0 + 0.24);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.05);

      osc.connect(g).connect(destination);
      osc.start(t0);
      osc.stop(t0 + 1.1);
    });
  }
}

export class MotionSoundController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private firedCues = new Set<ProSoundCue>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 4;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.78;
      gain.connect(comp).connect(this.ctx.destination);
      this.masterGain = gain;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public resetCycle(currentT = 0) {
    this.firedCues.clear();
    // Mark cues already passed if scrubbing mid-timeline so they don't all blast at once
    for (const item of PRO_SOUND_TIMELINE) {
      if (item.t < currentT - 0.04) {
        this.firedCues.add(item.cue);
      }
    }
  }

  public syncTime(prevT: number, nextT: number, muted: boolean) {
    if (nextT < prevT - 0.25) {
      this.firedCues.clear();
    }
    if (muted) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    for (const item of PRO_SOUND_TIMELINE) {
      if (!this.firedCues.has(item.cue) && nextT >= item.t && nextT - item.t < 0.22) {
        this.firedCues.add(item.cue);
        scheduleCueAt(ctx, this.masterGain, item.cue, ctx.currentTime);
      }
    }
  }

  /**
   * Creates an audio stream with the entire Pro sound design track scheduled
   * deterministically from t=0 so MediaRecorder exports a synced AV 1080p file.
   */
  public createExportAudioTrack(): {
    stream: MediaStream | null;
    cleanup: () => void;
  } {
    const ctx = this.ensureContext();
    if (!ctx || typeof ctx.createMediaStreamDestination !== 'function') {
      return { stream: null, cleanup: () => {} };
    }
    const dest = ctx.createMediaStreamDestination();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    const gain = ctx.createGain();
    gain.gain.value = 0.82;
    gain.connect(comp).connect(dest);

    const startTime = ctx.currentTime + 0.04;
    for (const item of PRO_SOUND_TIMELINE) {
      scheduleCueAt(ctx, gain, item.cue, startTime + item.t);
    }

    return {
      stream: dest.stream,
      cleanup: () => {
        try {
          gain.disconnect();
          comp.disconnect();
        } catch {
          // Ignore disconnect errors on cleanup
        }
      },
    };
  }
}
