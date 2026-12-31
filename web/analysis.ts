/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The live records that each visualizer draws: the analysis of the input into moments.
 *
 * VISUALIZER.Like.audio's viewers draw records that a host gives them (a sample library, one row for each sound).
 * Here a record is a moment of what the XTM (Ward-Beck XTM console) meters (XtmAudioEngine.blockTaps: the sound card, a browser tab or an
 * MXL (Media eXchange Layer) flow), 24 each second. The fields of a moment:
 * - level: the loudness, RMS (root mean square) 0 … 1 over −60 … 0 decibels full scale.
 * - bright: the spectral centroid, logarithmic 50 hertz … 12 kilohertz.
 * - noisy: the spectral flatness (0 a tone, 1 noise).
 * - flux: how much the spectrum changed since the last moment.
 * - wide: side over mid (0 mono, 1 all side).
 * - zeroCrossingRate: the zero crossing rate, for each sample (0 … 0.5, × 2). Its key says ZCR (zero crossing rate).
 * - peaky: the kurtosis of the samples, logarithmic (0 smooth … 1 spiky).
 * - pitchClass / clarity: the loudest pitch class (0 = C) and its share of the 12 (how clearly tonal).
 * - bands: 96 logarithmically spaced band levels, 30 hertz … 16 kilohertz, 0 … 1 over −96 … −12 decibels (the spectrum).
 * - loudest: the level of the loudest band in dBFS (decibels relative to full scale: a full-scale sine is 0, as on CM-6 WATERFALL), with no
 *   limit at the top of the bands' scale; −Infinity when each band is at the bottom.
 *
 * Why: one analysis feeds all six modules, so the FFT (Fast Fourier Transform) runs once. It is lazy (XTM docs/DESIGN.md §6): the tap, the
 * FFT and the frame loop run only while a visualizer is on the screen. One loop analyses once, then draws each
 * visualizer that shows. Used by: each face file of this folder.
 */
import { audio } from '../../src/audio/audio-engine';
import { onShown, isShown, ShownFrames } from '../../src/modules/visible-loop';
import { fft } from './fft';
import { LONG } from './speed';
import { BAND_FLOOR_DECIBELS, BAND_CEILING_DECIBELS, bandLevel, fullScaleDecibels } from './band-level';

// These items moved to their own files. The faces import them from here.
export { fft } from './fft';
export { LONG, SLOWS, SPHERE_SLOWS, slowLabel, spanWords, speedGroup } from './speed';
export { type Ink, theme, screenHtml, screen, screenSize } from './screen';
export { projectPoint, orbit } from './view3d';

/** The length of the main FFT, in samples. Why: 23.4 hertz for each bin at 48 kilohertz is enough above BASS_TOP_HERTZ. */
export const FRAME_LENGTH = 2048;
/**
 * The length of the bass FFT: two times FRAME_LENGTH.
 *
 * Why: the user asked for it (user, 2026-12-08: "2x the FFT … on the bass"). The bands below BASS_TOP_HERTZ come from a
 * 4096-point FFT of the same samples (11.7 hertz for each bin at 48 kilohertz, not 23.4). The other bands use the 2048 FFT.
 */
const BASS_FRAME_LENGTH = 2 * FRAME_LENGTH;
/** The top of the bands that use the bass FFT, in hertz. Why: see BASS_FRAME_LENGTH. */
const BASS_TOP_HERTZ = 400;
/** The number of spectrum bands. Why: CM-13 draws one point for each band on each meridian. */
export const BANDS = 96;
/** The moments in each second. Why: the faces calculate their spans from it. */
export const MOMENTS_PER_SECOND = 24;
/**
 * The number of moments kept: 214 seconds.
 *
 * Why: CM-13 at 1/32 must go fully round (160 meridians × 32 = 213 seconds, less than the five-minute history), and CM-8/9
 * at 1/4 must show their 40 seconds.
 */
export const KEEP = MOMENTS_PER_SECOND * 214;
/** The moments that most visualizers show: the last 10 seconds. Why: only CM-13 goes further back. */
export const RECENT = MOMENTS_PER_SECOND * 10;
/** The most moments made in one frame (when a view comes back on the screen). Why: a long catch-up must not stop the page. */
const CATCH_UP = MOMENTS_PER_SECOND * 10;
/** The range of the bands, in hertz. Why: the spectrum shows 30 hertz … 16 kilohertz. */
export const LOWEST_FREQUENCY = 30, HIGHEST_FREQUENCY = 16000;

/**
 * One moment of the input (see the file comment for the fields).
 *
 * `time` is the time in milliseconds (performance.now). live is false when no audio came in the last 300 milliseconds.
 */
export interface Moment {
  time: number;
  level: number; bright: number; noisy: number; flux: number; wide: number; zeroCrossingRate: number; peaky: number;
  pitchClass: number; clarity: number;
  bands: Float32Array;
  loudest: number;
  live: boolean;
}


/** The length of one moment of the long buffer, in milliseconds (one second). Why: SPEED 1/360 shows one point for each second. */
export const SECOND_MILLISECONDS = 1000;
/** The greatest age of the long buffer, in milliseconds. Why: no analyzer keeps more than five minutes (five-minute history). */
const LONG_KEEP_MILLISECONDS = 5 * 60 * 1000;
/** Gives the moments that a scatter at the speed `slow` shows, the oldest first: FULL the last 10 seconds, ×2 5 seconds … 1/4 40 seconds, LONG the seconds. Why: CM-8 and CM-9 draw them. */
export const span = (slow: number): Moment[] => {
  if (slow === LONG) return live.filling ? [...live.seconds, live.filling] : live.seconds;
  const moments = live.moments, momentCount = Math.round(RECENT * slow);
  return moments.length > momentCount ? moments.slice(moments.length - momentCount) : moments;
};

/** Keeps the value in 0 … 1. Why: each field of a moment is 0 … 1. */
const clamp01 = (value: number) => (value > 1 ? 1 : value > 0 ? value : 0);
/** The draw function of one visualizer, called with the frame time. */
type Draw = (now: number) => void;

/**
 * The live analysis: the sample rings, the moments, the long buffer and the frame loop.
 *
 * Why: the visualizers share one analysis. There is one object, `live`.
 */
class Live {
  /** The last BASS_FRAME_LENGTH samples of left and right. `second` holds the last second of left plus right for the Examiner's ring. */
  readonly left = new Float32Array(BASS_FRAME_LENGTH);
  readonly right = new Float32Array(BASS_FRAME_LENGTH);
  at = 0;
  readonly second = new Float32Array(48000);
  secondAt = 0;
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
  private foldCount = 0;
  private foldDue = 0;
  private foldAsked = false;
  private last = 0;
  private real = new Float32Array(FRAME_LENGTH);
  private imaginary = new Float32Array(FRAME_LENGTH);
  private hannWindow = Float32Array.from({ length: FRAME_LENGTH }, (_, sampleIndex) => 0.5 - 0.5 * Math.cos((2 * Math.PI * sampleIndex) / (FRAME_LENGTH - 1)));
  private previousMagnitudes = new Float32Array(FRAME_LENGTH / 2);
  private bassReal = new Float32Array(BASS_FRAME_LENGTH);
  private bassImaginary = new Float32Array(BASS_FRAME_LENGTH);
  private bassHannWindow = Float32Array.from({ length: BASS_FRAME_LENGTH }, (_, sampleIndex) => 0.5 - 0.5 * Math.cos((2 * Math.PI * sampleIndex) / (BASS_FRAME_LENGTH - 1)));
  /** For each band: its first bin in the bass FFT, or -1 (the band uses the main FFT). */
  private bassEdges: Int32Array | null = null;
  private edges: Int32Array | null = null;
  private edgesRate = 0;
  private shown = 0;
  private draws = new Map<Element, Draw>();
  private frames = new ShownFrames((now) => this.frame(now));
  private tap = (left: Float32Array, right: Float32Array, rate: number) => this.push(left, right, rate);

  /** Calls `draw` in each frame while `element` shows. The tap runs while one or more visualizers show. Why: each face registers here. */
  watch(element: Element, draw: Draw): void {
    this.draws.set(element, draw);
    this.frames.watch(element);
    onShown(element, (shownNow) => {
      this.shown += shownNow ? 1 : -1;
      if (shownNow && this.shown === 1) { audio.blockTaps.add(this.tap); this.last = 0; }
      if (!shownNow && this.shown === 0) audio.blockTaps.delete(this.tap);
    });
  }

  /** Copies one block into the rings. Why: the engine's block tap calls it for each block. */
  private push(left: Float32Array, right: Float32Array, rate: number): void {
    this.rate = rate;
    let at = this.at, secondAt = this.secondAt;
    const secondRing = this.second, ringLength = Math.min(secondRing.length, rate);
    for (let sampleIndex = 0; sampleIndex < left.length; sampleIndex++) {
      this.left[at] = left[sampleIndex]; this.right[at] = right[sampleIndex]; at = (at + 1) & (BASS_FRAME_LENGTH - 1);
      secondRing[secondAt] = 0.5 * (left[sampleIndex] + right[sampleIndex]); secondAt = (secondAt + 1) % ringLength;
    }
    this.at = at; this.secondAt = secondAt;
    this.block = left;
    this.blocks++;
    this.pushedAt = performance.now();
  }

  /** Makes the moments that are due, asks for the fold when the browser is idle, then draws each visualizer that shows. Why: the frame loop calls it. */
  private frame(now: number): void {
    if (!this.last) this.last = now;
    this.due = Math.min(this.due + ((now - this.last) / 1000) * MOMENTS_PER_SECOND, CATCH_UP);
    this.last = now;
    while (this.due >= 1) { this.moment(now); this.due -= 1; }
    if (now >= this.foldDue && !this.foldAsked) {
      this.foldAsked = true;
      const runFold = () => { this.foldAsked = false; this.foldDue = performance.now() + SECOND_MILLISECONDS; this.fold(performance.now()); };
      if ('requestIdleCallback' in window) requestIdleCallback(runFold, { timeout: 2 * SECOND_MILLISECONDS }); else setTimeout(runFold, 50);
    }
    this.draws.forEach((draw, element) => { if (isShown(element)) draw(now); });
  }

  /** Adds the new moments into seconds. A full second goes on the long buffer. Seconds older than five minutes go. Why: the long buffer of SPEED 1/360. */
  private fold(now: number): void {
    const all = this.moments;
    let momentIndex = all.length - 1;
    while (momentIndex >= 0 && all[momentIndex].time > this.folded) momentIndex--;
    for (momentIndex++; momentIndex < all.length; momentIndex++) {
      const moment = all[momentIndex];
      this.folded = moment.time;
      let second = this.filling;
      if (second && moment.time - second.time >= SECOND_MILLISECONDS) { this.seconds.push(second); second = this.filling = null; }
      if (!second) { this.filling = { ...moment, bands: new Float32Array(moment.bands) }; this.foldCount = 1; continue; }
      const foldCount = ++this.foldCount, secondBands = second.bands;
      for (let band = 0; band < BANDS; band++) if (moment.bands[band] > secondBands[band]) secondBands[band] = moment.bands[band];
      if (moment.loudest > second.loudest) second.loudest = moment.loudest;
      for (const field of SCALARS) second[field] += (moment[field] - second[field]) / foldCount;
      if (moment.live && !second.live) { second.live = true; second.pitchClass = moment.pitchClass; }
    }
    let old = 0;
    while (old < this.seconds.length && now - this.seconds[old].time > LONG_KEEP_MILLISECONDS) old++;
    if (old) this.seconds.splice(0, old);
  }

  /** Analyses the newest FRAME_LENGTH samples into one moment (the FFTs, the bands and the fields). Why: frame calls it MOMENTS_PER_SECOND times each second. */
  private moment(now: number): void {
    const { real, imaginary, hannWindow, left, right } = this;
    const live = now - this.pushedAt < 300;
    let sumSquares = 0, midPower = 0, sidePower = 0, zeroCrossings = 0, secondMoment = 0, fourthMoment = 0;
    let previousSample = 0;
    for (let sampleIndex = 0; sampleIndex < FRAME_LENGTH; sampleIndex++) {
      const ringIndex = (this.at + BASS_FRAME_LENGTH - FRAME_LENGTH + sampleIndex) & (BASS_FRAME_LENGTH - 1);
      const mid = 0.5 * (left[ringIndex] + right[ringIndex]), side = 0.5 * (left[ringIndex] - right[ringIndex]);
      real[sampleIndex] = live ? mid * hannWindow[sampleIndex] : 0; imaginary[sampleIndex] = 0;
      sumSquares += mid * mid; midPower += mid * mid; sidePower += side * side;
      if (sampleIndex && (mid >= 0) !== (previousSample >= 0)) zeroCrossings++;
      previousSample = mid;
    }
    const meanSquare = sumSquares / FRAME_LENGTH;
    for (let sampleIndex = 0; sampleIndex < FRAME_LENGTH; sampleIndex++) { const ringIndex = (this.at + BASS_FRAME_LENGTH - FRAME_LENGTH + sampleIndex) & (BASS_FRAME_LENGTH - 1); const mid = 0.5 * (left[ringIndex] + right[ringIndex]); const square = mid * mid; secondMoment += square; fourthMoment += square * square; }
    fft(real, imaginary);
    if (!this.edges || this.edgesRate !== this.rate) {
      const binHertz = this.rate / FRAME_LENGTH;
      this.edges = Int32Array.from({ length: BANDS + 1 }, (_, band) =>
        Math.max(1, Math.min(FRAME_LENGTH / 2 - 1, Math.round((LOWEST_FREQUENCY * Math.pow(HIGHEST_FREQUENCY / LOWEST_FREQUENCY, band / BANDS)) / binHertz))));
      this.edgesRate = this.rate;
      this.bassEdges = null;
    }
    const half = FRAME_LENGTH / 2, binHertz = this.rate / FRAME_LENGTH, powerScale = 4 / (FRAME_LENGTH * FRAME_LENGTH);
    let powerSum = 0, weightedFrequency = 0, logSum = 0, flux = 0;
    const chroma = new Float32Array(12);
    for (let bin = 1; bin < half; bin++) {
      const power = real[bin] * real[bin] + imaginary[bin] * imaginary[bin];
      const magnitude = Math.sqrt(power);
      powerSum += power; weightedFrequency += power * bin * binHertz; logSum += Math.log(power + 1e-20);
      const rise = magnitude - this.previousMagnitudes[bin]; if (rise > 0) flux += rise;
      this.previousMagnitudes[bin] = magnitude;
      const frequency = bin * binHertz;
      if (frequency >= 55 && frequency <= 5000) chroma[((Math.round(12 * Math.log2(frequency / 440)) % 12) + 12 + 9) % 12] += power;
    }
    // The bass FFT: all 4096 samples, for the bands below BASS_TOP_HERTZ.
    const bassEdges = this.bassEdges ??= Int32Array.from({ length: BANDS + 1 }, (_, band) => {
      const frequency = LOWEST_FREQUENCY * Math.pow(HIGHEST_FREQUENCY / LOWEST_FREQUENCY, band / BANDS);
      return frequency < BASS_TOP_HERTZ ? Math.max(1, Math.round(frequency / (this.rate / BASS_FRAME_LENGTH))) : -1;
    });
    const { bassReal, bassImaginary, bassHannWindow } = this;
    for (let sampleIndex = 0; sampleIndex < BASS_FRAME_LENGTH; sampleIndex++) { const ringIndex = (this.at + sampleIndex) & (BASS_FRAME_LENGTH - 1); bassReal[sampleIndex] = live ? 0.5 * (left[ringIndex] + right[ringIndex]) * bassHannWindow[sampleIndex] : 0; bassImaginary[sampleIndex] = 0; }
    fft(bassReal, bassImaginary);
    const bassPowerScale = 4 / (BASS_FRAME_LENGTH * BASS_FRAME_LENGTH);
    const bands = new Float32Array(BANDS);
    let loudestBandDecibels = -Infinity;
    const edges = this.edges;
    for (let band = 0; band < BANDS; band++) {
      if (bassEdges[band] >= 0 && bassEdges[band + 1] >= 0) {
        let power = 0;
        for (let bin = bassEdges[band]; bin <= Math.max(bassEdges[band], bassEdges[band + 1] - 1); bin++) power = Math.max(power, bassReal[bin] * bassReal[bin] + bassImaginary[bin] * bassImaginary[bin]);
        const bassBandDecibels = 10 * Math.log10(power * bassPowerScale + 1e-20);
        bands[band] = bandLevel(bassBandDecibels);
        if (bassBandDecibels > loudestBandDecibels) loudestBandDecibels = bassBandDecibels;
        continue;
      }
      let power = 0;
      for (let bin = edges[band]; bin <= Math.max(edges[band], edges[band + 1] - 1); bin++) power = Math.max(power, real[bin] * real[bin] + imaginary[bin] * imaginary[bin]);
      const bandDecibels = 10 * Math.log10(power * powerScale + 1e-20);
      bands[band] = bandLevel(bandDecibels);
      if (bandDecibels > loudestBandDecibels) loudestBandDecibels = bandDecibels;
    }
    const centroid = powerSum > 0 ? weightedFrequency / powerSum : 0;
    const flatness = powerSum > 0 ? Math.exp(logSum / (half - 1)) / (powerSum / (half - 1)) : 0;
    let best = 0, chromaSum = 0;
    for (let pitchClass = 0; pitchClass < 12; pitchClass++) { chromaSum += chroma[pitchClass]; if (chroma[pitchClass] > chroma[best]) best = pitchClass; }
    const kurtosis = secondMoment > 0 ? (fourthMoment / FRAME_LENGTH) / ((secondMoment / FRAME_LENGTH) ** 2) : 0;
    const rmsDecibels = 10 * Math.log10(meanSquare + 1e-20);
    const newMoment: Moment = {
      time: now,
      level: live ? clamp01((rmsDecibels + 60) / 60) : 0,
      bright: live && centroid > 0 ? clamp01(Math.log(centroid / 50) / Math.log(12000 / 50)) : 0,
      noisy: live ? clamp01(flatness) : 0,
      flux: live ? clamp01((flux / half) * 40) : 0,
      wide: live && midPower + sidePower > 0 ? clamp01(sidePower / (midPower + sidePower) * 2) : 0,
      zeroCrossingRate: live ? clamp01((zeroCrossings / FRAME_LENGTH) * 2) : 0,
      peaky: live && kurtosis > 0 ? clamp01(Math.log10(kurtosis) / 2) : 0,
      pitchClass: best,
      clarity: live && chromaSum > 0 ? chroma[best] / chromaSum : 0,
      bands,
      loudest: fullScaleDecibels(loudestBandDecibels),
      live,
    };
    this.moments.push(newMoment);
    if (this.moments.length > KEEP) this.moments.shift();
    this.made++;
  }
}

/** The one analysis for all the visualizers. Why: the FFT runs once for all six modules. */
export const live = new Live();

/**
 * Unique colour for each of the twelve chromatic pitch classes (C, C#, D, D#, E, F, F#, G, G#, A, A#, B).
 * Chosen so all seven natural notes and all five accidentals stand apart both chromatically and round the circle of
 * fifths on the dodecahedron's neighbouring pentagons. CM-10 and CM-13 use the same, so that they align.
 */
export const NOTE_COLOURS: readonly string[] = [
  '#ff3b30', // C  — vermilion red
  '#c084fc', // C# — electric violet
  '#facc15', // D  — canary yellow
  '#6366f1', // D# — deep indigo
  '#38bdf8', // E  — sky cyan
  '#fb923c', // F  — tangerine orange
  '#2dd4bf', // F# — bright teal
  '#22c55e', // G  — emerald green
  '#f472b6', // G# — rose pink
  '#3b82f6', // A  — cobalt blue
  '#a3e635', // A# — electric lime
  '#e879f9', // B  — magenta
];
/** Minimum tonal pull (0 … 1) for a cloud point to wear its pitch class's colour rather than neutral noise ink. */
export const TONAL_COLOUR_THRESHOLD = 0.08;
/** How hard a moment's loudest note pulls, 0 … 1: how far its share of the twelve stands over an even share. */
export const tonalPull = (moment: { clarity: number }): number => Math.min(1, Math.max(0, (moment.clarity - 1 / 12) / 0.35));
/** The names of the 12 pitch classes, from C. Why: CM-10 names its pentagons with them. */
export const PITCHES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** The scalar fields of a moment. Why: the fold takes the mean of each. */
const SCALARS = ['level', 'bright', 'noisy', 'flux', 'wide', 'zeroCrossingRate', 'peaky', 'clarity'] as const;
/** The name of a scalar field of a moment. Why: the keys pick a field by this name. */
export type Field = 'level' | 'bright' | 'noisy' | 'flux' | 'wide' | 'zeroCrossingRate' | 'peaky' | 'clarity';
/** The short name of each field (on a key or an axis) and its meaning (in its tooltip). Why: the keys and the axes of each face use them. */
export const FIELDS: Record<Field, { label: string; title: string }> = {
  level: { label: 'LOUD', title: 'Loudness: RMS, −60 … 0 dBFS' },
  bright: { label: 'BRIGHT', title: 'Brightness: the spectral centroid, 50 Hz … 12 kHz on a log scale' },
  noisy: { label: 'NOISY', title: 'Noisiness: spectral flatness, 0 a pure tone, 1 white noise' },
  flux: { label: 'FLUX', title: 'Change: how much the spectrum moved since the moment before' },
  wide: { label: 'WIDE', title: 'Width: side over mid, 0 mono, 1 all side' },
  zeroCrossingRate: { label: 'ZCR', title: 'Zero crossings a sample: high for hiss and cymbals, low for bass' },
  peaky: { label: 'PEAKY', title: 'Peakiness: the kurtosis of the samples, smooth (0) … spiky transients (1)' },
  clarity: { label: 'TONAL', title: 'Tonality: the loudest pitch class’s share of all twelve' },
};
