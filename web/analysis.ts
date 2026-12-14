/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The live records that each visualizer draws: the analysis of the input into moments.
 *
 * VISUALIZER.Like.audio's viewers draw records that a host gives them (a sample library, one row for each sound).
 * Here a record is a moment of what the XTM meters (XtmAudioEngine.blockTaps: the sound card, a browser tab or an MXL
 * flow), 24 each second. The fields of a moment:
 * - level: the loudness, RMS 0 … 1 over −60 … 0 dBFS.
 * - bright: the spectral centroid, log 50 Hz … 12 kHz.
 * - noisy: the spectral flatness (0 a tone, 1 noise).
 * - flux: how much the spectrum changed since the last moment.
 * - wide: side over mid (0 mono, 1 all side).
 * - zcr: the zero crossings for each sample (0 … 0.5, × 2).
 * - peaky: the kurtosis of the samples, log (0 smooth … 1 spiky).
 * - pc / clarity: the loudest pitch class (0 = C) and its share of the 12 (how clearly tonal).
 * - bands: 96 log-spaced band levels, 30 Hz … 16 kHz, 0 … 1 over −96 … −12 dB (the spectrum).
 *
 * Why: one analysis feeds all six modules, so the FFT runs once. It is lazy (XTM docs/DESIGN.md §6): the tap, the
 * FFT and the frame loop run only while a visualizer is on the screen. One loop analyses once, then draws each
 * visualizer that shows. Used by: each face file of this folder.
 */
import { audio } from '../../src/audio/audio-engine';
import { onShown, isShown, ShownFrames } from '../../src/modules/visible-loop';
import { fft } from './fft';
import { LONG } from './speed';

// These items moved to their own files. The faces import them from here.
export { fft } from './fft';
export { LONG, SLOWS, SPHERE_SLOWS, slowLabel, spanWords, speedGroup } from './speed';
export { type Ink, theme, screenHtml, screen, screenSize } from './screen';
export { view3, orbit } from './view3d';

/** The length of the main FFT, in samples. Why: 23.4 Hz for each bin at 48 kHz is enough above BASS_HZ. */
export const N = 2048;
/**
 * The length of the bass FFT: two times N.
 *
 * Why: the user asked for it (user, 2026-12-08: "2x the FFT … on the bass"). The bands below BASS_HZ come from a
 * 4096-point FFT of the same samples (11.7 Hz for each bin at 48 kHz, not 23.4). The other bands use the 2048 FFT.
 */
const BASS_N = 2 * N;
/** The top of the bands that use the bass FFT, in Hz. Why: see BASS_N. */
const BASS_HZ = 400;
/** The number of spectrum bands. Why: CM-13 draws one point for each band on each meridian. */
export const BANDS = 96;
/** The moments in each second. Why: the faces calculate their spans from it. */
export const HZ = 24;
/**
 * The number of moments kept: 214 s.
 *
 * Why: CM-13 at 1/32 must go fully round (160 meridians × 32 = 213 s, less than the five-minute history), and CM-8/9
 * at 1/4 must show their 40 s.
 */
export const KEEP = HZ * 214;
/** The moments that most visualizers show: the last 10 s. Why: only CM-13 goes further back. */
export const RECENT = HZ * 10;
/** The max. number of moments made in one frame (when a view comes back on the screen). Why: a long catch-up must not stop the page. */
const CATCH_UP = HZ * 10;
/** The range of the bands, in Hz. Why: the spectrum shows 30 Hz … 16 kHz. */
export const F_LO = 30, F_HI = 16000;
/** The dB range of a band (0 … 1 over −96 … −12 dB). Why: the bands are normalized into 0 … 1. */
const DB_LO = -96, DB_HI = -12;

/**
 * One moment of the input (see the file comment for the fields).
 *
 * t is the time in ms (performance.now). live is false when no audio came in the last 300 ms.
 */
export interface Moment {
  t: number;
  level: number; bright: number; noisy: number; flux: number; wide: number; zcr: number; peaky: number;
  pc: number; clarity: number;
  bands: Float32Array;
  live: boolean;
}


/** The length of one moment of the long buffer, in ms (one second). Why: SPEED 1/360 shows one point for each second. */
export const SEC_MS = 1000;
/** The max. age of the long buffer, in ms. Why: no analyzer keeps more than five minutes (five-minute history). */
const LONG_KEEP_MS = 5 * 60 * 1000;
/** Gives the moments that a scatter at the speed `slow` shows, the oldest first: FULL the last 10 s, ×2 5 s … 1/4 40 s, LONG the seconds. Why: CM-8 and CM-9 draw them. */
export const span = (slow: number): Moment[] => {
  if (slow === LONG) return live.filling ? [...live.seconds, live.filling] : live.seconds;
  const ms = live.moments, n = Math.round(RECENT * slow);
  return ms.length > n ? ms.slice(ms.length - n) : ms;
};

/** Keeps v in 0 … 1. Why: each field of a moment is 0 … 1. */
const clamp01 = (v: number) => (v > 1 ? 1 : v > 0 ? v : 0);
/** The draw function of one visualizer, called with the frame time. */
type Draw = (now: number) => void;

/**
 * The live analysis: the sample rings, the moments, the long buffer and the frame loop.
 *
 * Why: the visualizers share one analysis. There is one object, `live`.
 */
class Live {
  /** The last BASS_N samples of L and R. `second` holds the last second of L+R for the Examiner's ring. */
  readonly l = new Float32Array(BASS_N);
  readonly r = new Float32Array(BASS_N);
  at = 0;
  readonly second = new Float32Array(48000);
  secAt = 0;
  rate = 48000;
  /** The last block as it came (the Examiner shows its bytes). */
  block: Float32Array = new Float32Array(0);
  blocks = 0;
  pushedAt = 0;
  /** The moments, the oldest first. `made` counts each moment made. */
  readonly moments: Moment[] = [];
  made = 0;
  /** The part of the next moment that is due (for smooth motion between moments). */
  due = 0;
  /**
   * The long buffer (SPEED 1/360), the oldest first: one moment for each second. Each band is the loudest of the
   * second, and the other fields are its mean. `filling` is the moment that fills now. The fold has a low priority
   * (user: "the 1/360 can be delayed less priority"): once each second, when the browser is idle.
   */
  readonly seconds: Moment[] = [];
  filling: Moment | null = null;
  private folded = -Infinity;
  private foldN = 0;
  private foldDue = 0;
  private foldAsked = false;
  private last = 0;
  private re = new Float32Array(N);
  private im = new Float32Array(N);
  private hann = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  private prev = new Float32Array(N / 2);
  private bre = new Float32Array(BASS_N);
  private bim = new Float32Array(BASS_N);
  private bhann = Float32Array.from({ length: BASS_N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (BASS_N - 1)));
  /** For each band: its first bin in the bass FFT, or -1 (the band uses the main FFT). */
  private bassEdges: Int32Array | null = null;
  private edges: Int32Array | null = null;
  private edgesRate = 0;
  private shown = 0;
  private draws = new Map<Element, Draw>();
  private frames = new ShownFrames((now) => this.frame(now));
  private tap = (l: Float32Array, r: Float32Array, rate: number) => this.push(l, r, rate);

  /** Calls `fn` in each frame while `el` shows. The tap runs while one or more visualizers show. Why: each face registers here. */
  watch(el: Element, fn: Draw): void {
    this.draws.set(el, fn);
    this.frames.watch(el);
    onShown(el, (on) => {
      this.shown += on ? 1 : -1;
      if (on && this.shown === 1) { audio.blockTaps.add(this.tap); this.last = 0; }
      if (!on && this.shown === 0) audio.blockTaps.delete(this.tap);
    });
  }

  /** Copies one block into the rings. Why: the engine's block tap calls it for each block. */
  private push(l: Float32Array, r: Float32Array, rate: number): void {
    this.rate = rate;
    let at = this.at, s = this.secAt;
    const sec = this.second, cap = Math.min(sec.length, rate);
    for (let i = 0; i < l.length; i++) {
      this.l[at] = l[i]; this.r[at] = r[i]; at = (at + 1) & (BASS_N - 1);
      sec[s] = 0.5 * (l[i] + r[i]); s = (s + 1) % cap;
    }
    this.at = at; this.secAt = s;
    this.block = l;
    this.blocks++;
    this.pushedAt = performance.now();
  }

  /** Makes the moments that are due, asks for the fold when the browser is idle, then draws each visualizer that shows. Why: the frame loop calls it. */
  private frame(now: number): void {
    if (!this.last) this.last = now;
    this.due = Math.min(this.due + ((now - this.last) / 1000) * HZ, CATCH_UP);
    this.last = now;
    while (this.due >= 1) { this.moment(now); this.due -= 1; }
    if (now >= this.foldDue && !this.foldAsked) {
      this.foldAsked = true;
      const go = () => { this.foldAsked = false; this.foldDue = performance.now() + SEC_MS; this.fold(performance.now()); };
      if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2 * SEC_MS }); else setTimeout(go, 50);
    }
    this.draws.forEach((fn, el) => { if (isShown(el)) fn(now); });
  }

  /** Adds the new moments into seconds. A full second goes on the long buffer. Seconds older than five minutes go. Why: the long buffer of SPEED 1/360. */
  private fold(now: number): void {
    const all = this.moments;
    let k = all.length - 1;
    while (k >= 0 && all[k].t > this.folded) k--;
    for (k++; k < all.length; k++) {
      const m = all[k];
      this.folded = m.t;
      let s = this.filling;
      if (s && m.t - s.t >= SEC_MS) { this.seconds.push(s); s = this.filling = null; }
      if (!s) { this.filling = { ...m, bands: new Float32Array(m.bands) }; this.foldN = 1; continue; }
      const n = ++this.foldN, b = s.bands;
      for (let i = 0; i < BANDS; i++) if (m.bands[i] > b[i]) b[i] = m.bands[i];
      for (const f of SCALARS) s[f] += (m[f] - s[f]) / n;
      if (m.live && !s.live) { s.live = true; s.pc = m.pc; }
    }
    let old = 0;
    while (old < this.seconds.length && now - this.seconds[old].t > LONG_KEEP_MS) old++;
    if (old) this.seconds.splice(0, old);
  }

  /** Analyses the newest N samples into one moment (the FFTs, the bands and the fields). Why: frame calls it HZ times each second. */
  private moment(now: number): void {
    const { re, im, hann, l, r } = this;
    const live = now - this.pushedAt < 300;
    let ss = 0, mm = 0, sd = 0, zc = 0, m2 = 0, m4 = 0;
    let prevS = 0;
    for (let i = 0; i < N; i++) {
      const j = (this.at + BASS_N - N + i) & (BASS_N - 1);
      const m = 0.5 * (l[j] + r[j]), sdv = 0.5 * (l[j] - r[j]);
      re[i] = live ? m * hann[i] : 0; im[i] = 0;
      ss += m * m; mm += m * m; sd += sdv * sdv;
      if (i && (m >= 0) !== (prevS >= 0)) zc++;
      prevS = m;
    }
    const mean2 = ss / N;
    for (let i = 0; i < N; i++) { const j = (this.at + BASS_N - N + i) & (BASS_N - 1); const m = 0.5 * (l[j] + r[j]); const q = m * m; m2 += q; m4 += q * q; }
    fft(re, im);
    if (!this.edges || this.edgesRate !== this.rate) {
      const bin = this.rate / N;
      this.edges = Int32Array.from({ length: BANDS + 1 }, (_, b) =>
        Math.max(1, Math.min(N / 2 - 1, Math.round((F_LO * Math.pow(F_HI / F_LO, b / BANDS)) / bin))));
      this.edgesRate = this.rate;
      this.bassEdges = null;
    }
    const half = N / 2, bin = this.rate / N, norm = 4 / (N * N);
    let pSum = 0, pc = 0, logSum = 0, flux = 0;
    const chroma = new Float32Array(12);
    for (let k = 1; k < half; k++) {
      const p = re[k] * re[k] + im[k] * im[k];
      const mag = Math.sqrt(p);
      pSum += p; pc += p * k * bin; logSum += Math.log(p + 1e-20);
      const d = mag - this.prev[k]; if (d > 0) flux += d;
      this.prev[k] = mag;
      const f = k * bin;
      if (f >= 55 && f <= 5000) chroma[((Math.round(12 * Math.log2(f / 440)) % 12) + 12 + 9) % 12] += p;
    }
    // The bass FFT: all 4096 samples, for the bands below BASS_HZ.
    const bb = this.bassEdges ??= Int32Array.from({ length: BANDS + 1 }, (_, b) => {
      const f = F_LO * Math.pow(F_HI / F_LO, b / BANDS);
      return f < BASS_HZ ? Math.max(1, Math.round(f / (this.rate / BASS_N))) : -1;
    });
    const { bre, bim, bhann } = this;
    for (let i = 0; i < BASS_N; i++) { const j = (this.at + i) & (BASS_N - 1); bre[i] = live ? 0.5 * (l[j] + r[j]) * bhann[i] : 0; bim[i] = 0; }
    fft(bre, bim);
    const bnorm = 4 / (BASS_N * BASS_N);
    const bands = new Float32Array(BANDS);
    const e = this.edges;
    for (let b = 0; b < BANDS; b++) {
      if (bb[b] >= 0 && bb[b + 1] >= 0) {
        let p = 0;
        for (let k = bb[b]; k <= Math.max(bb[b], bb[b + 1] - 1); k++) p = Math.max(p, bre[k] * bre[k] + bim[k] * bim[k]);
        bands[b] = clamp01((10 * Math.log10(p * bnorm + 1e-20) - DB_LO) / (DB_HI - DB_LO));
        continue;
      }
      let p = 0;
      for (let k = e[b]; k <= Math.max(e[b], e[b + 1] - 1); k++) p = Math.max(p, re[k] * re[k] + im[k] * im[k]);
      bands[b] = clamp01((10 * Math.log10(p * norm + 1e-20) - DB_LO) / (DB_HI - DB_LO));
    }
    const centroid = pSum > 0 ? pc / pSum : 0;
    const flat = pSum > 0 ? Math.exp(logSum / (half - 1)) / (pSum / (half - 1)) : 0;
    let best = 0, cSum = 0;
    for (let i = 0; i < 12; i++) { cSum += chroma[i]; if (chroma[i] > chroma[best]) best = i; }
    const kurt = m2 > 0 ? (m4 / N) / ((m2 / N) ** 2) : 0;
    const rmsDb = 10 * Math.log10(mean2 + 1e-20);
    const mo: Moment = {
      t: now,
      level: live ? clamp01((rmsDb + 60) / 60) : 0,
      bright: live && centroid > 0 ? clamp01(Math.log(centroid / 50) / Math.log(12000 / 50)) : 0,
      noisy: live ? clamp01(flat) : 0,
      flux: live ? clamp01((flux / half) * 40) : 0,
      wide: live && mm + sd > 0 ? clamp01(sd / (mm + sd) * 2) : 0,
      zcr: live ? clamp01((zc / N) * 2) : 0,
      peaky: live && kurt > 0 ? clamp01(Math.log10(kurt) / 2) : 0,
      pc: best,
      clarity: live && cSum > 0 ? chroma[best] / cSum : 0,
      bands,
      live,
    };
    this.moments.push(mo);
    if (this.moments.length > KEEP) this.moments.shift();
    this.made++;
  }
}

/** The one analysis for all the visualizers. Why: the FFT runs once for all six modules. */
export const live = new Live();

/** The names of the 12 pitch classes, from C. Why: CM-10 names its pentagons with them. */
export const PITCHES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** The scalar fields of a moment. Why: the fold takes the mean of each. */
const SCALARS = ['level', 'bright', 'noisy', 'flux', 'wide', 'zcr', 'peaky', 'clarity'] as const;
/** The name of a scalar field of a moment. Why: the keys pick a field by this name. */
export type Field = 'level' | 'bright' | 'noisy' | 'flux' | 'wide' | 'zcr' | 'peaky' | 'clarity';
/** The short name of each field (on a key or an axis) and its meaning (in its tooltip). Why: the keys and the axes of each face use them. */
export const FIELDS: Record<Field, { label: string; title: string }> = {
  level: { label: 'LOUD', title: 'Loudness: RMS, −60 … 0 dBFS' },
  bright: { label: 'BRIGHT', title: 'Brightness: the spectral centroid, 50 Hz … 12 kHz on a log scale' },
  noisy: { label: 'NOISY', title: 'Noisiness: spectral flatness, 0 a pure tone, 1 white noise' },
  flux: { label: 'FLUX', title: 'Change: how much the spectrum moved since the moment before' },
  wide: { label: 'WIDE', title: 'Width: side over mid, 0 mono, 1 all side' },
  zcr: { label: 'ZCR', title: 'Zero crossings a sample: high for hiss and cymbals, low for bass' },
  peaky: { label: 'PEAKY', title: 'Peakiness: the kurtosis of the samples, smooth (0) … spiky transients (1)' },
  clarity: { label: 'TONAL', title: 'Tonality: the loudest pitch class’s share of all twelve' },
};
