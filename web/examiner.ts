/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-12 EXAMINER (VISUALIZER.Examiner, from the Scanalyzer Examiner's radial waveform and field table): a close look at
 * the input.
 *
 * The screen shows the last second round a ring (drawRadialWaveform). Each spoke shows the loudest positive peak of its
 * slice outward and the loudest negative peak inward. The write head is at 3 o'clock, and the ring goes clockwise.
 * The raw block's readings are on a side module beside it, CM-121 (user, 2026-12-23: "this should be in a CM12 side module that has
 * each of these values as a sil screen and a dot matrix"): each a silk-screened name over its own dot-matrix screen: rate and
 * length, peak, RMS (root mean square), crest, DC (direct current) offset, samples at full scale, and the first sample as it is
 * in memory (32-bit float, little-endian bytes).
 * Why: one file for each module. Used by: index.ts.
 */
import { live, theme, screen, screenHtml } from './analysis';
import { dotName, setDotName } from '../../src/views/xtm/lib/dot-name';
import { module } from '../../src/modules/wbs-module';

/** The number of spokes on the ring. Why: one spoke for each degree. */
const SPOKES = 360;
/** The characters of one reading's screen, and the time between two draws of the screens in milliseconds. */
const SCREEN_COLUMNS = 11, SCREEN_MILLISECONDS = 100;
/** The readings: id, silk-screened name, tooltip and lines of the screen. Why: the face and the draw use the same list. */
export const ROWS: { id: string; label: string; title: string; lines?: 2 }[] = [
  { id: 'fmt', label: 'FMT', title: 'The block: sample rate, samples in it, the format', lines: 2 },
  { id: 'peak', label: 'PEAK', title: 'The loudest sample of the block, dBFS' },
  { id: 'rms', label: 'RMS', title: 'The block’s RMS, dBFS' },
  { id: 'crest', label: 'CREST', title: 'Peak over RMS, dB: high for drums, 3 dB for a sine' },
  { id: 'dc', label: 'DC', title: 'The block’s mean: a DC offset' },
  { id: 'clip', label: 'CLIP', title: 'Samples at or over full scale in the block' },
  { id: 'hex', label: 'HEX', title: 'The first sample as it lies in memory: 32-bit float, little-endian bytes', lines: 2 },
];
/** Gives an amplitude in decibels with one decimal, or '-inf'. Why: PEAK and RMS show decibels full scale. */
const decibelText = (amplitude: number) => (amplitude > 0 ? (20 * Math.log10(amplitude)).toFixed(1) : '-inf');

/** Gives the faces of CM-12 EXAMINER (docs/MODULE-CONTRACT.md) and of its readings, CM-121. Why: index.ts puts them in the rack. */
export const examinerFace = (): string =>
  module({ model: 'CM-12', does: 'EXAMINER', className: 'viz-mod', attributes: { 'data-rack-units': 2, 'data-viz-mod': 'examiner' },
    body: screenHtml('examiner') })
  + module({ model: 'CM-121', does: 'READINGS', className: 'viz-mod', attributes: { 'data-viz-mod': 'examiner-readings' },
    body: `<div class="viz-readings">${ROWS.map((row) =>
      `<div class="viz-reading" title="${row.title}"><b>${row.label}</b><div data-viz-row="${row.id}">${dotName('', SCREEN_COLUMNS)}</div></div>`).join('')}</div>` });

/** Draws CM-12 and fills the screens of CM-121. Why: one object for the two. */
export class Examiner {
  private cells = new Map<string, HTMLElement>();
  private seen = -1;
  private drawnAt = 0;
  private bytes = new DataView(new ArrayBuffer(4));

  /** Keeps the screens and registers the draw. Why: mountVisualizers makes it once. */
  constructor(readingsElement: HTMLElement, private canvas: HTMLCanvasElement) {
    readingsElement.querySelectorAll<HTMLElement>('[data-viz-row]').forEach((cell) => this.cells.set(cell.dataset.vizRow!, cell));
    canvas.title = 'The last second round a ring: each spoke the loudest peak out and in of its slice; the write head at 3 o’clock, clockwise';
    live.watch(canvas, () => this.draw());
  }

  /** Draws the ring of the last second and the write head, then updates the readings. Why: the analysis loop calls it for each frame. */
  private draw(): void {
    const colours = theme(this.canvas);
    const sized = screen(this.canvas, colours);
    if (!sized) return;
    const { g: context, w: width, h: height } = sized;
    const centreHorizontal = width / 2, centreVertical = height / 2, radius = Math.min(width, height) * 0.47;
    const base = radius * 0.62, reach = radius * 0.36;
    context.strokeStyle = colours.grid; context.lineWidth = 1;
    context.beginPath(); context.arc(centreHorizontal, centreVertical, base, 0, 2 * Math.PI); context.stroke();
    const secondRing = live.second, ringLength = Math.min(secondRing.length, live.rate), samplesPerSpoke = Math.floor(ringLength / SPOKES);
    const quiet = performance.now() - live.pushedAt > 300;
    context.strokeStyle = colours.ink; context.lineWidth = Math.max(1, (2 * Math.PI * base) / SPOKES * 0.6);
    context.beginPath();
    for (let spoke = 0; spoke < SPOKES && !quiet; spoke++) {
      // Spoke k: slice k from the write head. The oldest is at 3 o'clock, and the ring goes clockwise to the newest.
      const from = (live.secondAt + spoke * samplesPerSpoke) % ringLength;
      let highest = 0, lowest = 0;
      for (let sampleIndex = 0; sampleIndex < samplesPerSpoke; sampleIndex++) { const sample = secondRing[(from + sampleIndex) % ringLength]; if (sample > highest) highest = sample; if (sample < lowest) lowest = sample; }
      const angle = (spoke / SPOKES) * 2 * Math.PI, cosineAngle = Math.cos(angle), sineAngle = Math.sin(angle);
      context.moveTo(centreHorizontal + cosineAngle * (base + lowest * reach), centreVertical + sineAngle * (base + lowest * reach));
      context.lineTo(centreHorizontal + cosineAngle * (base + highest * reach), centreVertical + sineAngle * (base + highest * reach));
    }
    context.stroke();
    // The write head.
    context.strokeStyle = colours.hot; context.lineWidth = Math.max(1.5, width / 200);
    context.beginPath(); context.moveTo(centreHorizontal + base - reach, centreVertical); context.lineTo(centreHorizontal + base + reach, centreVertical); context.stroke();
    this.readings();
  }

  /** Updates the screens for a new block, ten times a second at most. Why: a faster screen cannot be read, and each draw costs. */
  private readings(): void {
    if (live.blocks === this.seen || performance.now() - this.drawnAt < SCREEN_MILLISECONDS) return;
    this.seen = live.blocks;
    this.drawnAt = performance.now();
    const block = live.block;
    const quiet = performance.now() - live.pushedAt > 300 || !block.length;
    let peak = 0, sum = 0, sumSquares = 0, clip = 0;
    for (let sampleIndex = 0; sampleIndex < block.length; sampleIndex++) { const sample = block[sampleIndex], size = Math.abs(sample); if (size > peak) peak = size; sum += sample; sumSquares += sample * sample; if (size >= 1) clip++; }
    const rms = block.length ? Math.sqrt(sumSquares / block.length) : 0;
    this.bytes.setFloat32(0, block[0] ?? 0, true);
    const hexadecimal = [0, 1, 2, 3].map((byteIndex) => this.bytes.getUint8(byteIndex).toString(16).padStart(2, '0')).join(' ').toUpperCase();
    const cellTexts: Record<string, string> = quiet ? { fmt: 'NO INPUT', peak: '', rms: '', crest: '', dc: '', clip: '', hex: '' } : {
      fmt: `${(live.rate / 1000).toFixed(1)}k ${block.length} F32`,
      peak: decibelText(peak), rms: decibelText(rms), crest: rms > 0 ? (20 * Math.log10(peak / rms)).toFixed(1) : '',
      dc: (sum / block.length).toExponential(1), clip: String(clip), hex: hexadecimal,
    };
    ROWS.forEach((row) => setDotName(this.cells.get(row.id)?.firstElementChild ?? null, cellTexts[row.id] ?? '', SCREEN_COLUMNS, 'red', row.lines ?? 1, 'right'));
  }
}
