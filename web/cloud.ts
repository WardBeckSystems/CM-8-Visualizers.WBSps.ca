/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-9 3D CLOUD (VISUALIZER.3D-PointCloud, from VISUALIZER.Like.audio's Cloud3D): the last ten seconds (SPEED, as on
 * CM-8) as a cloud in a turning cube, one point for each moment.
 *
 * The keys pick the field of each axis: across, up and in depth (BRIGHT, LOUD, NOISY at the start). Drag to turn it.
 * When released, it turns slowly by itself. The newest point glows. The past fades and gets smaller.
 * Why: the user asked for it (user, 2026-12-05: "the cloud needs to be able to pick the axis"). Used by: index.ts.
 */
import { live, theme, screen, projectPoint, orbit, FIELDS, screenHtml, span, spanWords, speedGroup, SLOWS, type Field } from './analysis';
import { ACROSS_FIELDS, UP_FIELDS } from './graphs';
import { module } from '../../src/modules/wbs-module';
import { fieldOfSavedName, savedNameOfField } from './band-level';

export { ACROSS_FIELDS, UP_FIELDS };
/** The fields of the DEPTH keys. Why: the third axis has its own list. */
export const DEPTH_FIELDS: Field[] = ['noisy', 'wide', 'flux', 'clarity'];
/** The localStorage key of the picks. Why: the face opens with the last picks. */
const KEY = 'xtm.viz.3d';

/** The 12 edges of the cube, as pairs of corner indices. Why: the frame draws the cube. */
const EDGES: [number, number][] = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
/** The 8 corners of the cube (±1). Why: see EDGES. */
const CORNERS = Array.from({ length: 8 }, (_, cornerIndex) => [cornerIndex & 1 ? 1 : -1, cornerIndex & 2 ? 1 : -1, cornerIndex & 4 ? 1 : -1]);

/** Gives the face of CM-9 3D CLOUD (docs/MODULE-CONTRACT.md): its screen and keys. Why: index.ts puts it in the rack. */
export const cloudFace = (): string =>
  module({ model: 'CM-9', does: '3D CLOUD', className: 'viz-mod', attributes: { 'data-rack-units': 2, 'data-viz-mod': '3d' }, body: screenHtml('3d'),
    groups: ([['x', 'ACROSS', ACROSS_FIELDS], ['y', 'UP', UP_FIELDS], ['z', 'DEPTH', DEPTH_FIELDS]] as const).map(([axis, title, fields]) =>
      ({ title: title as string, columns: 4, keys: fields.map((field) => ({ label: FIELDS[field].label, title: FIELDS[field].title, attributes: { 'data-viz-3d': `${axis}:${field}` } as Record<string, string> })) })).concat(speedGroup()) });

/** Draws CM-9 and handles its keys and its drag. Why: one object for the module. */
export class Cloud {
  private cameraOrbit;
  private last = 0;
  private slow = 1;
  private ax: Record<'x' | 'y' | 'z', Field> = { x: 'bright', y: 'level', z: 'noisy' };

  /** Reads the saved picks, connects the keys and the drag, and registers the draw. Why: mountVisualizers makes it once. */
  constructor(private moduleElement: HTMLElement, private canvas: HTMLCanvasElement) {
    this.cameraOrbit = orbit(canvas);
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      const savedAcross = fieldOfSavedName(saved.x), savedUp = fieldOfSavedName(saved.y), savedDepth = fieldOfSavedName(saved.z);
      if (ACROSS_FIELDS.includes(savedAcross)) this.ax.x = savedAcross;
      if (UP_FIELDS.includes(savedUp)) this.ax.y = savedUp;
      if (DEPTH_FIELDS.includes(savedDepth)) this.ax.z = savedDepth;
      if (SLOWS.includes(saved.slow)) this.slow = saved.slow;
    } catch {}
    moduleElement.addEventListener('click', (clickEvent) => {
      const keyElement = (clickEvent.target as HTMLElement).closest<HTMLElement>('[data-viz-3d], [data-viz-slow]');
      if (!keyElement) return;
      if (keyElement.dataset.vizSlow) this.slow = Number(keyElement.dataset.vizSlow);
      else { const [axis, field] = keyElement.getAttribute('data-viz-3d')!.split(':') as ['x' | 'y' | 'z', Field]; this.ax[axis] = field; }
      try { localStorage.setItem(KEY, JSON.stringify({ x: savedNameOfField(this.ax.x), y: savedNameOfField(this.ax.y), z: savedNameOfField(this.ax.z), slow: this.slow })); } catch {}
      this.keys();
    });
    this.keys();
    live.watch(canvas, (now) => this.draw(now));
  }

  /** Lights the picked keys and writes the canvas tooltip. Why: after each pick. */
  private keys(): void {
    this.moduleElement.querySelectorAll<HTMLElement>('[data-viz-slow]').forEach((keyElement) => {
      const on = Number(keyElement.dataset.vizSlow) === this.slow;
      keyElement.classList.toggle('active', on);
      keyElement.setAttribute('aria-pressed', String(on));
    });
    this.moduleElement.querySelectorAll<HTMLElement>('[data-viz-3d]').forEach((keyElement) => {
      const [axis, field] = keyElement.getAttribute('data-viz-3d')!.split(':') as ['x' | 'y' | 'z', Field];
      const on = this.ax[axis] === field;
      keyElement.classList.toggle('active', on);
      keyElement.setAttribute('aria-pressed', String(on));
    });
    const { x: acrossField, y: upField, z: depthField } = this.ax;
    this.canvas.title = `The last ${spanWords(this.slow)} as a cloud, a point a moment: across, ${FIELDS[acrossField].title}; up, ${FIELDS[upField].title}; in depth, ${FIELDS[depthField].title}. Drag to turn it`;
  }

  /** Draws the cube, the axis labels and the points, the far points first. Why: the analysis loop calls it for each frame. */
  private draw(now: number): void {
    this.cameraOrbit.tick(this.last ? Math.min(0.1, (now - this.last) / 1000) : 0);
    this.last = now;
    const colours = theme(this.canvas);
    const sized = screen(this.canvas, colours);
    if (!sized) return;
    const { g: context, w: width, h: height } = sized;
    const cubeScale = Math.min(width, height) * 0.22, centreHorizontal = width / 2, centreVertical = height / 2;
    const project = (horizontal: number, vertical: number, depth: number) => projectPoint(horizontal, vertical, depth, this.cameraOrbit.yaw, this.cameraOrbit.pitch, centreHorizontal, centreVertical, cubeScale);
    context.strokeStyle = colours.grid; context.lineWidth = 1;
    context.beginPath();
    for (const [fromCorner, toCorner] of EDGES) { const fromPoint = project(...(CORNERS[fromCorner] as [number, number, number])), toPoint = project(...(CORNERS[toCorner] as [number, number, number])); context.moveTo(fromPoint[0], fromPoint[1]); context.lineTo(toPoint[0], toPoint[1]); }
    context.stroke();
    context.fillStyle = colours.grid;
    context.font = `700 ${Math.round(width / 26)}px ui-monospace, monospace`;
    context.textAlign = 'center';
    const label = (text: string, horizontal: number, vertical: number, depth: number) => { const point = project(horizontal, vertical, depth); context.fillText(text, point[0], point[1]); };
    const { x: acrossField, y: upField, z: depthField } = this.ax;
    label(FIELDS[acrossField].label, 0, -1.25, 1); label(FIELDS[upField].label, -1.25, 0, 1); label(FIELDS[depthField].label, 1.25, -1, 0);
    const moments = span(this.slow), offset = 0, momentCount = moments.length;
    const points: [number, number, number, number][] = [];
    for (let momentIndex = 0; momentIndex < momentCount; momentIndex++) {
      const moment = moments[offset + momentIndex];
      if (!moment.live) continue;
      const point = project(moment[acrossField] * 2 - 1, moment[upField] * 2 - 1, moment[depthField] * 2 - 1);
      points.push([point[0], point[1], point[2], (momentCount - 1 - momentIndex) / momentCount]);
    }
    points.sort((first, second) => first[2] - second[2]);
    const pointSize = Math.max(1.5, width / 150);
    for (const [horizontal, vertical, depth, age] of points) {
      const nearness = (1 - age) * (0.6 + 0.4 * (depth + 1.7) / 3.4);
      context.globalAlpha = 0.12 + 0.88 * nearness * nearness;
      context.fillStyle = age < 0.02 ? colours.hot : colours.ink;
      const size = pointSize * (0.6 + 0.8 * (1 - age));
      context.fillRect(horizontal - size / 2, vertical - size / 2, size, size);
    }
    context.globalAlpha = 1;
  }
}
