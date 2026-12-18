/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-10 4D FACE BALL (VISUALIZER.4D-FaceBall, from VISUALIZER.Like.audio's FaceBall4D and its solid.mjs).
 *
 * It draws the 3D cloud (across BRIGHT, up LOUD, in depth NOISY) in a truncated icosahedron. The fourth dimension is
 * a pull: each moment moves to the face of its loudest pitch class, as far as the sound is tonal. The twelve pentagons
 * are the twelve pitch classes, round the circle of fifths. A tonal passage collects on the faces of its key. Noise
 * stays in the middle. Drag to turn it.
 *
 * The code makes the solid (no table), as solid.mjs does: it truncates a regular icosahedron (each of its 12 vertices
 * becomes a pentagon, each of its 30 edges gives two vertices: 60). The edges are the pairs at the shortest distance
 * (90). V − E + F = 60 − 90 + 32 = 2.
 * Why: one file for each module. Used by: index.ts, the XTM src/modules/faceball.ts (for SCANALYZERS).
 */
import { live, RECENT, theme, screen, view3, orbit, PITCHES, screenHtml } from './analysis';
import { module } from '../../src/modules/wbs-module';

/** A 3D vector. */
type V3 = [number, number, number];
/** The golden ratio. Why: the vertices of an icosahedron use it. */
const PHI = (1 + Math.sqrt(5)) / 2;
/** Gives a − b. */
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Gives the squared distance from a to b. */
const d2 = (a: V3, b: V3) => { const d = sub(a, b); return d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; };
/** Gives a with the length 1. */
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Makes the truncated icosahedron: its 60 vertices, its 90 edges and its 12 pentagon centres in circle-of-fifths order. Why: SOLID is made once from it. */
function solid(): { verts: V3[]; edges: [number, number][]; pentagons: V3[] } {
  const ico: V3[] = [];
  for (const s of [1, -1]) for (const t of [1, -1]) ico.push([0, s, t * PHI], [s, t * PHI, 0], [t * PHI, 0, s]);
  const verts: V3[] = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    if (Math.abs(d2(ico[i], ico[j]) - 4) > 1e-9) continue; // An icosahedron edge (length 2).
    const a = ico[i], b = ico[j];
    verts.push([a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3, a[2] + (b[2] - a[2]) / 3],
      [a[0] + (2 * (b[0] - a[0])) / 3, a[1] + (2 * (b[1] - a[1])) / 3, a[2] + (2 * (b[2] - a[2])) / 3]);
  }
  const R = Math.hypot(...verts[0]);
  const vs = verts.map((v) => [v[0] / R, v[1] / R, v[2] / R] as V3);
  const e2 = d2(vs[0], vs.reduce((m, v, i) => (i && d2(vs[0], v) < d2(vs[0], m) ? v : m), vs[1]));
  const edges: [number, number][] = [];
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (Math.abs(d2(vs[i], vs[j]) - e2) < 1e-6) edges.push([i, j]);
  // The pentagons in circle-of-fifths order: start at the top, then each next is the nearest neighbour not used.
  const centres = ico.map(norm);
  const order: V3[] = [centres.reduce((m, v) => (v[1] > m[1] ? v : m))];
  while (order.length < 12) {
    const at = order[order.length - 1];
    order.push(centres.filter((v) => !order.includes(v)).reduce((m, v) => (d2(at, v) < d2(at, m) ? v : m)));
  }
  return { verts: vs, edges, pentagons: order };
}
/** The solid, made once. Why: each frame draws it. */
const SOLID = solid();
/** The pentagon of each pitch class (C, G, D, A … round the fifths). Why: each moment moves to the pentagon of its pitch class. */
const FACE_OF = Array.from({ length: 12 }, (_, pc) => SOLID.pentagons[(pc * 7) % 12]);
/** The five corners of each pitch class's pentagon, in order round it. Why: a held note fills its face. */
const RIM_OF = FACE_OF.map((f) => {
  const five = SOLID.verts.map((v, i) => [d2(v, f), i] as [number, number]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, i]) => i);
  // order them round the centre: angles in the plane of the face
  const u = norm(sub(SOLID.verts[five[0]], f)), w = norm([f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]]);
  const ang = (i: number) => { const d = sub(SOLID.verts[i], f); return Math.atan2(d[0] * w[0] + d[1] * w[1] + d[2] * w[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2]); };
  return five.sort((a, b) => ang(a) - ang(b));
});
/** How long a note must hold to light its face fully, and how long the light takes to go, in s. */
const LIGHT_UP_S = 1.5, FADE_OUT_S = 2;

/** Gives the face of CM-10 4D FACE BALL (docs/MODULE-CONTRACT.md): its screen. Why: index.ts and SCANALYZERS put it in their racks. */
export const faceBallFace = (): string =>
  module({ model: 'CM-10', does: '4D FACE BALL', cls: 'viz-mod', attrs: { 'data-rack-units': 3, 'data-viz-mod': '4d' }, body: screenHtml('4d') });

/** Draws CM-10 on its canvas while it shows. Why: one object for each face ball on the page. */
export class FaceBall {
  private o;
  private last = 0;
  /** How lit each pitch class's face is, 0 … 1: it grows while its note holds and fades when it stops. */
  private lit = new Array<number>(12).fill(0);

  /** Connects the drag and registers the draw. Why: the rack makes one for each canvas. */
  constructor(private cv: HTMLCanvasElement) {
    this.o = orbit(cv);
    cv.title = 'The 3D cloud in a ball of 32 faces: each moment pulled to the pentagon of its loudest pitch class (round the circle of fifths), as hard as the sound is tonal; a held note lights its face, which fades when it stops. Drag to turn it';
    live.watch(cv, (now) => this.draw(now));
  }

  /** Draws the solid, the names of the near pentagons and the last 10 s of moments. Why: the analysis loop calls it for each frame. */
  private draw(now: number): void {
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.o.tick(dt);
    this.last = now;
    const c = theme(this.cv);
    const s = screen(this.cv, c);
    if (!s) return;
    const { g, w, h } = s;
    const S = Math.min(w, h) * 0.4, cx = w / 2, cy = h / 2;
    const P = (v: V3) => view3(v[0], v[1], v[2], this.o.yaw, this.o.pitch, cx, cy, S);
    const pv = SOLID.verts.map(P);
    // A held note lights its face (user, 2026-12-17: "when the note happens for a long time and then it fades out … so
    // the face lights up with the note"): the face of the newest moment's pitch class grows as long as it is tonal,
    // the others fade.
    const ms0 = live.moments, now0 = ms0[ms0.length - 1];
    const held = now0?.live ? now0.pc : -1, hold = now0?.live ? Math.min(1, Math.max(0, (now0.clarity - 1 / 12) / 0.35)) : 0;
    for (let pc = 0; pc < 12; pc++) {
      this.lit[pc] = pc === held && hold > 0 ? Math.min(hold, this.lit[pc] + dt / LIGHT_UP_S) : Math.max(0, this.lit[pc] - dt / FADE_OUT_S);
    }
    g.fillStyle = c.hot;
    RIM_OF.forEach((rim, pc) => {
      const l = this.lit[pc];
      if (l < 0.01) return;
      const [fx, fy, z] = P(FACE_OF[pc]);
      // it shows up more and it grows (user, 2026-12-17): brighter, and swollen out from its centre, as it holds
      const grow = 1 + 0.35 * l;
      g.globalAlpha = Math.min(0.85, l * (z > 0 ? 0.8 : 0.3));
      g.beginPath();
      rim.forEach((i, k) => { const x = fx + (pv[i][0] - fx) * grow, y = fy + (pv[i][1] - fy) * grow; if (k) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath();
      g.fill();
    });
    g.globalAlpha = 1;
    // The far edges are faint, the near edges are plain.
    for (const near of [false, true]) {
      g.strokeStyle = c.grid; g.lineWidth = near ? 1.5 : 1; g.globalAlpha = near ? 1 : 0.45;
      g.beginPath();
      for (const [a, b] of SOLID.edges) {
        if ((pv[a][2] + pv[b][2] > 0) !== near) continue;
        g.moveTo(pv[a][0], pv[a][1]); g.lineTo(pv[b][0], pv[b][1]);
      }
      g.stroke();
    }
    // Name the near pentagons.
    g.globalAlpha = 1; g.fillStyle = c.grid; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${Math.round(w / 24)}px ui-monospace, monospace`;
    FACE_OF.forEach((f, pc) => {
      const p = P(f), l = this.lit[pc];
      if (p[2] <= 0.1) return;
      // a lit face's name grows and brightens with it
      g.font = `700 ${Math.round((w / 24) * (1 + 0.6 * l))}px ui-monospace, monospace`;
      g.fillStyle = l > 0.05 ? c.ink : c.grid;
      g.fillText(PITCHES[pc], p[0], p[1]);
    });
    const ms = live.moments, o = Math.max(0, ms.length - RECENT), n = ms.length - o;
    const pts: [number, number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const m = ms[o + i];
      if (!m.live) continue;
      const free: V3 = [(m.bright * 2 - 1) * 0.5, (m.level * 2 - 1) * 0.5, (m.noisy * 2 - 1) * 0.5];
      const f = FACE_OF[m.pc];
      // Put it on its face, a little scattered by its position in the cube.
      const seat: V3 = norm([f[0] + free[0] * 0.3, f[1] + free[1] * 0.3, f[2] + free[2] * 0.3]).map((x) => x * 0.95) as V3;
      const pull = Math.min(1, Math.max(0, (m.clarity - 1 / 12) / 0.35));
      const p = P([free[0] + (seat[0] - free[0]) * pull, free[1] + (seat[1] - free[1]) * pull, free[2] + (seat[2] - free[2]) * pull]);
      pts.push([p[0], p[1], p[2], (n - 1 - i) / n]);
    }
    pts.sort((a, b) => a[2] - b[2]);
    const r = Math.max(1.5, w / 140);
    for (const [x, y, z, age] of pts) {
      const k = (1 - age) * (0.55 + 0.45 * (z + 1) / 2);
      g.globalAlpha = 0.12 + 0.88 * k * k;
      g.fillStyle = age < 0.02 ? c.hot : c.ink;
      const rr = r * (0.6 + 0.8 * (1 - age));
      g.fillRect(x - rr / 2, y - rr / 2, rr, rr);
    }
    g.globalAlpha = 1;
  }
}
