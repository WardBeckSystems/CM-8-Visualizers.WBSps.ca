#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Checks what CM-10 4D FACE BALL does with the floor and the ceiling: it draws the face ball on a canvas that records.
 *
 *     node SUB MODULE - Visualizers.WBSps.ca/test/check-faceball-levels.mjs      (in the XTM (Ward-Beck XTM console), see TEST.md)
 *
 * It bundles web/faceball.ts and the shell's level-window with rolldown (which vite brings). The analysis and the module shell are substitutes,
 * so no audio and no browser are needed. Used by: test/module-test.json.
 */
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const { rolldown } = await import(createRequire(resolve(process.cwd(), 'package.json')).resolve('rolldown'));

/** The substitutes for the files that faceball.ts imports, apart from level-window. */
const substitutes = {
  './analysis': `
    export const live = { moments: [], watch(canvas, draw) { this.draw = draw; } };
    export const RECENT = 240, TONAL_COLOUR_THRESHOLD = 0.08, PITCHES = [], NOTE_COLOURS = [];
    export const theme = () => ({ grid: 'grid', hot: 'hot', ink: 'ink' });
    export const screen = (canvas) => ({ g: canvas.context, w: 280, h: 280 });
    export const screenHtml = () => '', orbit = () => ({ yaw: 0, pitch: 0, tick() {} }), tonalPull = () => 0;
    export const projectPoint = (horizontal, vertical, depth) => [horizontal, vertical, depth];`,
  '../../src/modules/wbs-module': 'export const module = () => "";',
};
/** The bundle's entry: the parts that this check uses. */
substitutes.entry = `export { FaceBall } from './faceball'; export { live } from './analysis';
  export { setLevelLine, resetLevelWindow, ABOVE_CEILING_COLOUR } from '../../src/modules/level-window';`;
const web = resolve(here, '../web');
const bundle = await rolldown({
  input: 'entry',
  plugins: [{
    name: 'substitutes',
    resolveId(path, importer) {
      if (path in substitutes) return `\0${path}`;
      // The entry has no folder of its own: its paths start in web/.
      if (importer === '\0entry') return `${resolve(web, path)}.ts`;
    },
    load(path) { if (path.startsWith('\0') && path.slice(1) in substitutes) return substitutes[path.slice(1)]; },
  }],
});
const { output } = await bundle.generate({ format: 'esm' });
const { FaceBall, live, setLevelLine, resetLevelWindow, ABOVE_CEILING_COLOUR } =
  await import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`);

/** The points (filled squares), the rings and the lit faces (filled outlines) of the last draw. */
let points = [], rings = 0, faces = 0, words = [];
const context = new Proxy({
  'fillRect'() { points.push(this.fillStyle); },
  fill() { faces++; },
  fillText(text) { words.push(text); },
  'strokeRect'() { assert.equal(this.strokeStyle, ABOVE_CEILING_COLOUR); rings++; },
}, { get: (target, name) => (name in target ? target[name] : () => {}) });
/** The event listeners of the last face ball, by event name. */
const listeners = {};
/** Draws one moment whose loudest band is at `loudest`, in dBFS (decibels relative to full scale) on the scale of CM-6 WATERFALL; −Infinity is silence. */
const draw = (loudest) => {
  live.moments.splice(0, live.moments.length, { live: true, bands: new Float32Array(96), loudest, pitchClass: 4, clarity: 1, bright: 0.5, level: 0.5, noisy: 0 });
  // A new face ball each time, and two frames: a face lights as time goes.
  new FaceBall({ context, addEventListener: (name, listener) => { listeners[name] = listener; } });
  live.draw(1000);
  points = []; rings = 0; faces = 0; words = [];
  live.draw(1100);
  return { faces, points: points.length, highlighted: points.filter((colour) => colour === ABOVE_CEILING_COLOUR).length, rings };
};
const shown = { faces: 1, points: 1, highlighted: 0, rings: 0 }, hidden = { faces: 0, points: 0, highlighted: 0, rings: 0 }, marked = { faces: 1, points: 1, highlighted: 1, rings: 1 };

assert.deepEqual(draw(-Infinity), shown, 'with the floor off, silence is drawn as before');
for (const floor of [-95, -90]) { setLevelLine('floor', floor); assert.deepEqual(draw(-Infinity), hidden, `silence under a floor of ${floor}`); }
setLevelLine('floor', -45);
assert.deepEqual(draw(-46), hidden, 'below the floor');
assert.deepEqual(draw(-44), shown, 'above the floor');
setLevelLine('ceiling', -20);
assert.deepEqual(draw(-21), shown, 'below the ceiling');
assert.deepEqual(draw(-19), marked, 'above the ceiling');
// The top of the bands' scale is about −6 dBFS: a ceiling above it marks the louder moments too.
setLevelLine('ceiling', -3);
assert.deepEqual(draw(-4), shown, 'below a ceiling of −3');
assert.deepEqual(draw(-2), marked, 'above a ceiling of −3');
setLevelLine('ceiling', -20);
const sign = () => words.filter((text) => String(text).includes('dBFS'));
draw(-21);
assert.deepEqual(sign(), ['FLOOR -45 · CEILING -20 dBFS'], 'moved lines are named on the screen');
listeners.dblclick();
assert.deepEqual(draw(0), shown, 'a double click puts the lines back');
assert.deepEqual(sign(), [], 'no sign at the start values');
resetLevelWindow();
console.log('CM-10 floor and ceiling: pass');
