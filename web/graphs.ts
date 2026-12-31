/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-8 2D GRAPHS (VISUALIZER.2D-Graphs, from VISUALIZER.Like.audio's Scatter2D): a scatter of the last ten seconds.
 *
 * SPEED: ×4 2.5 seconds … 1/4 40 seconds, or 1/360 five minutes with one point for each second. Each moment is one point. The keys
 * pick the across and the up fields. The newest point glows, and the past fades. A trail joins the last second, so that the user sees how
 * the sound moves.
 * Why: one file for each module. Used by: index.ts, cloud.ts (ACROSS_FIELDS, UP_FIELDS).
 */
import { live, theme, screen, FIELDS, screenHtml, span, spanWords, speedGroup, SLOWS, type Field } from './analysis';
import { module } from '../../src/modules/wbs-module';
import { fieldOfSavedName, savedNameOfField } from './band-level';

/** The fields of the ACROSS keys. Why: CM-9 uses the same list. */
export const ACROSS_FIELDS: Field[] = ['bright', 'noisy', 'wide', 'zeroCrossingRate'];
/** The fields of the UP keys. Why: CM-9 uses the same list. */
export const UP_FIELDS: Field[] = ['level', 'flux', 'peaky', 'clarity'];
/** The localStorage key of the picks. Why: the face opens with the last picks. */
const KEY = 'xtm.viz.2d';

/** Gives the face of CM-8 2D GRAPHS (docs/MODULE-CONTRACT.md): its screen and keys. Why: index.ts puts it in the rack. */
export const graphsFace = (): string =>
  module({ model: 'CM-8', does: '2D GRAPHS', className: 'viz-mod', attributes: { 'data-rack-units': 2, 'data-viz-mod': '2d' },
    body: screenHtml('2d'),
    groups: [
      { title: 'ACROSS', columns: 4, keys: ACROSS_FIELDS.map((field) => ({ label: FIELDS[field].label, title: FIELDS[field].title, attributes: { 'data-viz-x': field } })) },
      { title: 'UP', columns: 4, keys: UP_FIELDS.map((field) => ({ label: FIELDS[field].label, title: FIELDS[field].title, attributes: { 'data-viz-y': field } })) },
      speedGroup(),
    ] });

/** Draws CM-8 and handles its keys. Why: one object for the module. */
export class Graphs {
  private across: Field = 'bright';
  private up: Field = 'level';
  private slow = 1;

  /** Reads the saved picks, connects the keys and registers the draw. Why: mountVisualizers makes it once. */
  constructor(private moduleElement: HTMLElement, private canvas: HTMLCanvasElement) {
    try { const saved = JSON.parse(localStorage.getItem(KEY) || '{}'); const savedAcross = fieldOfSavedName(saved.x), savedUp = fieldOfSavedName(saved.y); if (ACROSS_FIELDS.includes(savedAcross)) this.across = savedAcross; if (UP_FIELDS.includes(savedUp)) this.up = savedUp; if (SLOWS.includes(saved.slow)) this.slow = saved.slow; } catch {}
    moduleElement.addEventListener('click', (clickEvent) => {
      const keyElement = (clickEvent.target as HTMLElement).closest<HTMLElement>('[data-viz-x], [data-viz-y], [data-viz-slow]');
      if (!keyElement) return;
      if (keyElement.dataset.vizX) this.across = keyElement.dataset.vizX as Field; else if (keyElement.dataset.vizY) this.up = keyElement.dataset.vizY as Field; else this.slow = Number(keyElement.dataset.vizSlow);
      try { localStorage.setItem(KEY, JSON.stringify({ x: savedNameOfField(this.across), y: savedNameOfField(this.up), slow: this.slow })); } catch {}
      this.keys();
    });
    this.keys();
    live.watch(canvas, () => this.draw());
  }

  /** Lights the picked keys and writes the canvas tooltip. Why: after each pick. */
  private keys(): void {
    this.moduleElement.querySelectorAll<HTMLElement>('[data-viz-x], [data-viz-y], [data-viz-slow]').forEach((keyElement) => {
      const on = keyElement.dataset.vizX ? keyElement.dataset.vizX === this.across : keyElement.dataset.vizY ? keyElement.dataset.vizY === this.up : Number(keyElement.dataset.vizSlow) === this.slow;
      keyElement.classList.toggle('active', on);
      keyElement.setAttribute('aria-pressed', String(on));
    });
    this.canvas.title = `Each point a moment of the last ${spanWords(this.slow)}: across, ${FIELDS[this.across].title}; up, ${FIELDS[this.up].title}`;
  }

  /** Draws the grid, the points and the trail. Why: the analysis loop calls it for each frame. */
  private draw(): void {
    const colours = theme(this.canvas);
    const sized = screen(this.canvas, colours);
    if (!sized) return;
    const { g: context, w: width, h: height } = sized;
    const pad = width * 0.08;
    const horizontal = (level: number) => pad + level * (width - 2 * pad), vertical = (level: number) => height - pad - level * (height - 2 * pad);
    // The grid: quarters.
    context.strokeStyle = colours.grid; context.lineWidth = 1;
    context.beginPath();
    for (let quarter = 0; quarter <= 4; quarter++) { context.moveTo(horizontal(quarter / 4), vertical(0)); context.lineTo(horizontal(quarter / 4), vertical(1)); context.moveTo(horizontal(0), vertical(quarter / 4)); context.lineTo(horizontal(1), vertical(quarter / 4)); }
    context.stroke();
    context.fillStyle = colours.grid;
    context.font = `700 ${Math.round(pad * 0.55)}px ui-monospace, monospace`;
    context.textAlign = 'right'; context.fillText(FIELDS[this.across].label, horizontal(1), height - pad * 0.25);
    context.save(); context.translate(pad * 0.7, vertical(1)); context.rotate(-Math.PI / 2); context.textAlign = 'right'; context.fillText(FIELDS[this.up].label, 0, 0); context.restore();
    const moments = span(this.slow), offset = 0, momentCount = moments.length;
    const pointSize = Math.max(1.5, width / 160);
    for (let momentIndex = 0; momentIndex < momentCount; momentIndex++) {
      const moment = moments[offset + momentIndex];
      if (!moment.live) continue;
      const age = (momentCount - 1 - momentIndex) / momentCount;
      context.globalAlpha = 0.15 + 0.85 * (1 - age) ** 2;
      context.fillStyle = age < 0.02 ? colours.hot : colours.ink;
      context.fillRect(horizontal(moment[this.across]) - pointSize / 2, vertical(moment[this.up]) - pointSize / 2, pointSize, pointSize);
    }
    // The last 24 points as a trail (one second, or 24 seconds at 1/360).
    context.globalAlpha = 0.8; context.strokeStyle = colours.hot; context.lineWidth = Math.max(1, pointSize / 2);
    context.beginPath();
    for (let momentIndex = Math.max(0, momentCount - 24); momentIndex < momentCount; momentIndex++) { const moment = moments[offset + momentIndex]; momentIndex === Math.max(0, momentCount - 24) ? context.moveTo(horizontal(moment[this.across]), vertical(moment[this.up])) : context.lineTo(horizontal(moment[this.across]), vertical(moment[this.up])); }
    context.stroke();
    context.globalAlpha = 1;
  }
}
