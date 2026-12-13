/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * VISUALIZERS: the visualizers of the Scanalyzer suite (stage 08_VISUALIZERS) as modules in the XTM's data tab. They
 * show what the XTM meters, live.
 *
 * Why: the user asked for the visualizers live after the eye in the data tab. VISUALIZER.Like.audio's viewers draw
 * records that a host gives them; here each record is a moment of the input (analysis.ts). The model numbers continue
 * from SCANALYZERS' CM-1 … CM-7 (CM = Code Module). Each module has one file (its face and its drawing). The shared
 * parts are in analysis.ts, fft.ts, speed.ts, screen.ts and view3d.ts. Used by: the XTM src/views/data-stream-view.ts.
 *
 *   CM-13 SPHERE       3 units  the spectrogram on a turning sphere; HOLD, DOTS / LINES / FACES, CLEAR, HEAT, EXAG (sphere.ts)
 *   CM-8  2D GRAPHS    2 units  a scatter of two measures, picked on its keys (graphs.ts)
 *   CM-9  3D CLOUD     2 units  three measures in a turning cube, each axis picked on its keys (cloud.ts)
 *   CM-10 4D FACE BALL 3 units  the cloud in a 32-face ball, pulled to its pitch's face (faceball.ts)
 *   CM-11 5D VECTORS   2 units  five measures on parallel axes (multivector.ts)
 *   CM-12 EXAMINER     2 units  the last second round a ring and the raw block's fields (examiner.ts)
 */
import { Sphere, sphereFace } from './sphere';
import { Graphs, graphsFace } from './graphs';
import { Cloud, cloudFace } from './cloud';
import { FaceBall, faceBallFace } from './faceball';
import { MultiVector, multiVectorFace } from './multivector';
import { Examiner, examinerFace } from './examiner';

/** Gives the HTML of the six modules (docs/MODULE-CONTRACT.md), in rack order. Why: mountVisualizers puts them in the page. */
function markup(): string {
  return [sphereFace(), graphsFace(), cloudFace(), faceBallFace(), multiVectorFace(), examinerFace()].join('');
}

/**
 * Adds a key in the bottom screw of each module that has key groups. A press shows the groups, and another press
 * hides them (as on the racks' RECEIVER).
 *
 * Why: the user asked for it (user, 2026-12-06: "all this shows up when you press the bottom screw"). The key groups
 * (SHOW / HEAT / EXAG / SPEED, ACROSS / UP / DEPTH …) are hidden, so the screen fills the face.
 */
function settingsScrews(mods: HTMLElement[]): void {
  for (const m of mods) {
    if (!m.querySelector(':scope > .wbs-mod-grp')) continue;
    const name = m.querySelector('.wbs-mod-does')?.textContent?.trim() || m.dataset.vizMod || '';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'viz-cfg-screw';
    b.title = `${name}: its keys (press again to put them away)`;
    b.setAttribute('aria-label', `${name} keys`);
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => {
      const open = m.classList.toggle('viz-cfg-open');
      b.setAttribute('aria-expanded', String(open));
    });
    m.append(b);
  }
}

/** Builds the six modules and puts them after `after` (the data tab's eye). Why: the data tab calls it once. */
export function mountVisualizers(after: Element): HTMLElement[] {
  const t = document.createElement('template');
  t.innerHTML = markup();
  const mods = [...t.content.children] as HTMLElement[];
  after.after(...mods);
  const at = (id: string) => mods.find((m) => m.dataset.vizMod === id)!;
  const cv = (id: string) => at(id).querySelector<HTMLCanvasElement>('canvas')!;
  new Sphere(at('sphere'), cv('sphere'));
  new Graphs(at('2d'), cv('2d'));
  new Cloud(at('3d'), cv('3d'));
  new FaceBall(cv('4d'));
  new MultiVector(cv('5d'));
  new Examiner(at('examiner'), cv('examiner'));
  settingsScrews(mods);
  return mods;
}
