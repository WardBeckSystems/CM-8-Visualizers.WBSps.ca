/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * VISUALIZERS: the visualizers of the Scanalyzer suite (stage 08_VISUALIZERS) as modules in the XTM's (Ward-Beck XTM console) data tab. They
 * show what the XTM meters, live.
 *
 * Why: the user asked for the visualizers live after the eye in the data tab. VISUALIZER.Like.audio's viewers draw
 * records that a host gives them; here each record is a moment of the input (analysis.ts). The model numbers continue
 * from SCANALYZERS' CM-1 … CM-7 (CM = Code Module). Each module has one file (its face and its drawing). The shared
 * parts are in analysis.ts, fft.ts, speed.ts, screen.ts and view3d.ts. Used by: the XTM src/views/data-stream-view.ts.
 *
 *   CM-13 SPHERE       3 units  the spectrogram on a turning sphere; HOLD, DOTS / LINES / FACES, CLEAR, HEAT, EXAG (sphere.ts)
 *   CM-10 4D FACE BALL 3 units  the cloud in a 32-face ball, pulled to its pitch's face (faceball.ts)
 *   CM-8  2D GRAPHS    2 units  a scatter of two measures, picked on its keys (graphs.ts)
 *   CM-9  3D CLOUD     2 units  three measures in a turning cube, each axis picked on its keys (cloud.ts)
 *   CM-11 5D VECTORS   2 units  five measures on parallel axes (multivector.ts)
 *   CM-12 EXAMINER     2 units  the last second round a ring and the raw block's fields (examiner.ts)
 */
import { Sphere, sphereFace } from './sphere';
import { Graphs, graphsFace } from './graphs';
import { Cloud, cloudFace } from './cloud';
import { FaceBall, faceBallFace } from './faceball';
import { MultiVector, multiVectorFace } from './multivector';
import { Examiner, examinerFace } from './examiner';

/** Gives the HTML (HyperText Markup Language) of the six modules (docs/MODULE-CONTRACT.md), in rack order. Why: mountVisualizers puts them in the page. */
function markup(): string {
  return [sphereFace(), faceBallFace(), graphsFace(), cloudFace(), multiVectorFace(), examinerFace()].join('');
}

/**
 * Adds a key in the bottom screw of each module that has key groups. A press shows the groups, and another press
 * hides them (as on the racks' RECEIVER).
 *
 * Why: the user asked for it (user, 2026-12-06: "all this shows up when you press the bottom screw"). The key groups
 * (SHOW / HEAT / EXAG / SPEED, ACROSS / UP / DEPTH …) are hidden, so the screen fills the face.
 */
function settingsScrews(modules: HTMLElement[]): void {
  for (const moduleElement of modules) {
    if (!moduleElement.querySelector(':scope > .wbs-mod-grp')) continue;
    const name = moduleElement.querySelector('.wbs-mod-does')?.textContent?.trim() || moduleElement.dataset.vizMod || '';
    const screwKey = document.createElement('button');
    screwKey.type = 'button';
    screwKey.className = 'viz-cfg-screw';
    screwKey.title = `${name}: its keys (press again to put them away)`;
    screwKey.setAttribute('aria-label', `${name} keys`);
    screwKey.setAttribute('aria-expanded', 'false');
    screwKey.addEventListener('click', () => {
      const open = moduleElement.classList.toggle('viz-cfg-open');
      screwKey.setAttribute('aria-expanded', String(open));
    });
    moduleElement.append(screwKey);
  }
}

/** Builds the six modules and puts them after `after` (the data tab's eye). Why: the data tab calls it once. */
export function mountVisualizers(after: Element): HTMLElement[] {
  const template = document.createElement('template');
  template.innerHTML = markup();
  const modules = [...template.content.children] as HTMLElement[];
  after.after(...modules);
  const moduleById = (id: string) => modules.find((moduleElement) => moduleElement.dataset.vizMod === id)!;
  const canvasOf = (id: string) => moduleById(id).querySelector<HTMLCanvasElement>('canvas')!;
  new Sphere(moduleById('sphere'), canvasOf('sphere'));
  new Graphs(moduleById('2d'), canvasOf('2d'));
  new Cloud(moduleById('3d'), canvasOf('3d'));
  new FaceBall(canvasOf('4d'));
  new MultiVector(canvasOf('5d'));
  new Examiner(moduleById('examiner-readings'), canvasOf('examiner'));
  settingsScrews(modules);
  return modules;
}
