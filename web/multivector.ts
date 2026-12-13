/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-11 5D VECTORS (VISUALIZER.5D-MultiVector): five measures of each moment on five parallel axes (LOUD, BRIGHT,
 * NOISY, FLUX, WIDE), one line for each moment. It shows the last three seconds, and the newest line glows.
 *
 * Where the lines are together, the sound is steady. Where they spread, the sound changes. The Scanalyzer removed its
 * 5D tile because nothing drew five dimensions (its README). This module draws them.
 * Why: one file for each module. Used by: index.ts.
 */
import { live, theme, screen, FIELDS, screenHtml, type Field } from './analysis';
import { module } from '../../src/modules/wbs-module';

/** The five fields, one on each axis. Why: the face draws and names them in this order. */
export const AXES: Field[] = ['level', 'bright', 'noisy', 'flux', 'wide'];
/** The number of moments that show (3 s). Why: more lines make the module hard to read. */
const SHOW = 72;

/** Gives the face of CM-11 5D VECTORS (docs/MODULE-CONTRACT.md): its screen. Why: index.ts puts it in the rack. */
export const multiVectorFace = (): string =>
  module({ model: 'CM-11', does: '5D VECTORS', cls: 'viz-mod', attrs: { 'data-rack-units': 2, 'data-viz-mod': '5d' }, body: screenHtml('5d') });

/** Draws CM-11 on its canvas. Why: one object for the module. */
export class MultiVector {
  /** Writes the tooltip and registers the draw. Why: mountVisualizers makes it once. */
  constructor(private cv: HTMLCanvasElement) {
    cv.title = 'Five measures of each moment on five axes, a line a moment, the last 3 s: ' + AXES.map((a) => FIELDS[a].title).join(' · ');
    live.watch(cv, () => this.draw());
  }

  /** Draws the five axes and one line for each moment. Why: the analysis loop calls it for each frame. */
  private draw(): void {
    const c = theme(this.cv);
    const s = screen(this.cv, c);
    if (!s) return;
    const { g, w, h } = s;
    const padX = w * 0.1, top = h * 0.05, bot = h * 0.1;
    const X = (i: number) => padX + (i * (w - 2 * padX)) / (AXES.length - 1);
    const Y = (v: number) => h - bot - v * (h - top - bot);
    g.strokeStyle = c.grid; g.lineWidth = 1;
    g.beginPath();
    AXES.forEach((_, i) => { g.moveTo(X(i), Y(0)); g.lineTo(X(i), Y(1)); });
    g.stroke();
    g.fillStyle = c.grid; g.textAlign = 'center';
    g.font = `700 ${Math.round(Math.min(w / 18, bot * 0.5))}px ui-monospace, monospace`;
    AXES.forEach((a, i) => g.fillText(FIELDS[a].label, X(i), h - bot * 0.3));
    const ms = live.moments, n = ms.length;
    g.lineWidth = Math.max(1, w / 300);
    for (let i = Math.max(0, n - SHOW); i < n; i++) {
      const m = ms[i];
      if (!m.live) continue;
      const age = (n - 1 - i) / SHOW;
      g.globalAlpha = 0.08 + 0.92 * (1 - age) ** 3;
      g.strokeStyle = age < 0.02 ? c.hot : c.ink;
      g.beginPath();
      AXES.forEach((a, k) => (k ? g.lineTo(X(k), Y(m[a])) : g.moveTo(X(k), Y(m[a]))));
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}
