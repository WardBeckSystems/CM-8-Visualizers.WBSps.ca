/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-8 2D GRAPHS (VISUALIZER.2D-Graphs, from VISUALIZER.Like.audio's Scatter2D): a scatter of the last ten seconds.
 *
 * SPEED: ×4 2.5 s … 1/4 40 s, or 1/360 five minutes with one point for each second. Each moment is one point. The keys
 * pick x and y. The newest point glows, and the past fades. A trail joins the last second, so that the user sees how
 * the sound moves.
 * Why: one file for each module. Used by: index.ts, cloud.ts (X_FIELDS, Y_FIELDS).
 */
import { live, theme, screen, FIELDS, screenHtml, span, spanWords, speedGroup, SLOWS, type Field } from './analysis';
import { module } from '../../src/modules/wbs-module';

/** The fields of the ACROSS keys. Why: CM-9 uses the same list. */
export const X_FIELDS: Field[] = ['bright', 'noisy', 'wide', 'zcr'];
/** The fields of the UP keys. Why: CM-9 uses the same list. */
export const Y_FIELDS: Field[] = ['level', 'flux', 'peaky', 'clarity'];
/** The localStorage key of the picks. Why: the face opens with the last picks. */
const KEY = 'xtm.viz.2d';

/** Gives the face of CM-8 2D GRAPHS (docs/MODULE-CONTRACT.md): its screen and keys. Why: index.ts puts it in the rack. */
export const graphsFace = (): string =>
  module({ model: 'CM-8', does: '2D GRAPHS', cls: 'viz-mod', attrs: { 'data-rack-units': 2, 'data-viz-mod': '2d' },
    body: screenHtml('2d'),
    groups: [
      { title: 'ACROSS', cols: 4, keys: X_FIELDS.map((f) => ({ label: FIELDS[f].label, title: FIELDS[f].title, attrs: { 'data-viz-x': f } })) },
      { title: 'UP', cols: 4, keys: Y_FIELDS.map((f) => ({ label: FIELDS[f].label, title: FIELDS[f].title, attrs: { 'data-viz-y': f } })) },
      speedGroup(),
    ] });

/** Draws CM-8 and handles its keys. Why: one object for the module. */
export class Graphs {
  private x: Field = 'bright';
  private y: Field = 'level';
  private slow = 1;

  /** Reads the saved picks, connects the keys and registers the draw. Why: mountVisualizers makes it once. */
  constructor(private mod: HTMLElement, private cv: HTMLCanvasElement) {
    try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (X_FIELDS.includes(s.x)) this.x = s.x; if (Y_FIELDS.includes(s.y)) this.y = s.y; if (SLOWS.includes(s.slow)) this.slow = s.slow; } catch {}
    mod.addEventListener('click', (e) => {
      const k = (e.target as HTMLElement).closest<HTMLElement>('[data-viz-x], [data-viz-y], [data-viz-slow]');
      if (!k) return;
      if (k.dataset.vizX) this.x = k.dataset.vizX as Field; else if (k.dataset.vizY) this.y = k.dataset.vizY as Field; else this.slow = Number(k.dataset.vizSlow);
      try { localStorage.setItem(KEY, JSON.stringify({ x: this.x, y: this.y, slow: this.slow })); } catch {}
      this.keys();
    });
    this.keys();
    live.watch(cv, () => this.draw());
  }

  /** Lights the picked keys and writes the canvas tooltip. Why: after each pick. */
  private keys(): void {
    this.mod.querySelectorAll<HTMLElement>('[data-viz-x], [data-viz-y], [data-viz-slow]').forEach((k) => {
      const on = k.dataset.vizX ? k.dataset.vizX === this.x : k.dataset.vizY ? k.dataset.vizY === this.y : Number(k.dataset.vizSlow) === this.slow;
      k.classList.toggle('active', on);
      k.setAttribute('aria-pressed', String(on));
    });
    this.cv.title = `Each point a moment of the last ${spanWords(this.slow)}: across, ${FIELDS[this.x].title}; up, ${FIELDS[this.y].title}`;
  }

  /** Draws the grid, the points and the trail. Why: the analysis loop calls it for each frame. */
  private draw(): void {
    const c = theme(this.cv);
    const s = screen(this.cv, c);
    if (!s) return;
    const { g, w, h } = s;
    const pad = w * 0.08;
    const X = (v: number) => pad + v * (w - 2 * pad), Y = (v: number) => h - pad - v * (h - 2 * pad);
    // The grid: quarters.
    g.strokeStyle = c.grid; g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= 4; i++) { g.moveTo(X(i / 4), Y(0)); g.lineTo(X(i / 4), Y(1)); g.moveTo(X(0), Y(i / 4)); g.lineTo(X(1), Y(i / 4)); }
    g.stroke();
    g.fillStyle = c.grid;
    g.font = `700 ${Math.round(pad * 0.55)}px ui-monospace, monospace`;
    g.textAlign = 'right'; g.fillText(FIELDS[this.x].label, X(1), h - pad * 0.25);
    g.save(); g.translate(pad * 0.7, Y(1)); g.rotate(-Math.PI / 2); g.textAlign = 'right'; g.fillText(FIELDS[this.y].label, 0, 0); g.restore();
    const ms = span(this.slow), o = 0, n = ms.length;
    const r = Math.max(1.5, w / 160);
    for (let i = 0; i < n; i++) {
      const m = ms[o + i];
      if (!m.live) continue;
      const age = (n - 1 - i) / n;
      g.globalAlpha = 0.15 + 0.85 * (1 - age) ** 2;
      g.fillStyle = age < 0.02 ? c.hot : c.ink;
      g.fillRect(X(m[this.x]) - r / 2, Y(m[this.y]) - r / 2, r, r);
    }
    // The last 24 points as a trail (one second, or 24 s at 1/360).
    g.globalAlpha = 0.8; g.strokeStyle = c.hot; g.lineWidth = Math.max(1, r / 2);
    g.beginPath();
    for (let i = Math.max(0, n - 24); i < n; i++) { const m = ms[o + i]; i === Math.max(0, n - 24) ? g.moveTo(X(m[this.x]), Y(m[this.y])) : g.lineTo(X(m[this.x]), Y(m[this.y])); }
    g.stroke();
    g.globalAlpha = 1;
  }
}
