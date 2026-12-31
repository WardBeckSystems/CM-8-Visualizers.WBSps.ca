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
  module({ model: 'CM-11', does: '5D VECTORS', className: 'viz-mod', attributes: { 'data-rack-units': 2, 'data-viz-mod': '5d' }, body: screenHtml('5d') });

/** Draws CM-11 on its canvas. Why: one object for the module. */
export class MultiVector {
  /** Writes the tooltip and registers the draw. Why: mountVisualizers makes it once. */
  constructor(private cv: HTMLCanvasElement) {
    cv.title = 'Five measures of each moment on five axes, a line a moment, the last 3 s: ' + AXES.map((field) => FIELDS[field].title).join(' · ');
    live.watch(cv, () => this.draw());
  }

  /** Draws the five axes and one line for each moment. Why: the analysis loop calls it for each frame. */
  private draw(): void {
    const colours = theme(this.cv);
    const sized = screen(this.cv, colours);
    if (!sized) return;
    const { g: context, w: width, h: height } = sized;
    const sidePadding = width * 0.1, top = height * 0.05, bottom = height * 0.1;
    const horizontal = (axisIndex: number) => sidePadding + (axisIndex * (width - 2 * sidePadding)) / (AXES.length - 1);
    const vertical = (level: number) => height - bottom - level * (height - top - bottom);
    context.strokeStyle = colours.grid; context.lineWidth = 1;
    context.beginPath();
    AXES.forEach((_, axisIndex) => { context.moveTo(horizontal(axisIndex), vertical(0)); context.lineTo(horizontal(axisIndex), vertical(1)); });
    context.stroke();
    context.fillStyle = colours.grid; context.textAlign = 'center';
    context.font = `700 ${Math.round(Math.min(width / 18, bottom * 0.5))}px ui-monospace, monospace`;
    AXES.forEach((field, axisIndex) => context.fillText(FIELDS[field].label, horizontal(axisIndex), height - bottom * 0.3));
    const moments = live.moments, momentCount = moments.length;
    context.lineWidth = Math.max(1, width / 300);
    for (let momentIndex = Math.max(0, momentCount - SHOW); momentIndex < momentCount; momentIndex++) {
      const moment = moments[momentIndex];
      if (!moment.live) continue;
      const age = (momentCount - 1 - momentIndex) / SHOW;
      context.globalAlpha = 0.08 + 0.92 * (1 - age) ** 3;
      context.strokeStyle = age < 0.02 ? colours.hot : colours.ink;
      context.beginPath();
      AXES.forEach((field, axisIndex) => (axisIndex ? context.lineTo(horizontal(axisIndex), vertical(moment[field])) : context.moveTo(horizontal(axisIndex), vertical(moment[field]))));
      context.stroke();
    }
    context.globalAlpha = 1;
  }
}
