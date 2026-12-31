#!/usr/bin/env node
/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Checks the loudest level of a moment and the saved picks of CM-8 2D GRAPHS and CM-9 3D CLOUD.
 *
 *     node SUB MODULE - Visualizers.WBSps.ca/test/check-band-level.mjs      (in the XTM (Ward-Beck XTM console), see TEST.md)
 *
 * It bundles the real web/analysis.ts, web/graphs.ts and web/cloud.ts with rolldown (which vite brings). The audio engine, the frame loop,
 * the module shell and the page are substitutes, so no audio and no browser are needed. Used by: test/module-test.json.
 */
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const { rolldown } = await import(createRequire(resolve(process.cwd(), 'package.json')).resolve('rolldown'));

/** The substitutes for the files of the shell that the analysis and the faces import. */
const substitutes = {
  '../../src/audio/audio-engine': 'export const audio = { blockTaps: new Set() };',
  '../../src/modules/visible-loop': `
    export const onShown = (element, shown) => shown(true), isShown = () => true;
    export class ShownFrames { constructor(frame) { globalThis.analysisFrame = frame; } watch() {} }`,
  '../../src/modules/wbs-module': 'export const module = () => "";',
};
/** The bundle's entry: the parts that this check uses. */
substitutes.entry = `export { live, BANDS } from './analysis'; export { Graphs } from './graphs'; export { Cloud } from './cloud';
  export { fieldOfSavedName, savedNameOfField, fullScaleDecibels, bandLevel } from './band-level';
  export { audio } from '../../src/audio/audio-engine';`;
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

/** What the page keeps, by key (the substitute of localStorage). */
const stored = new Map();
globalThis.localStorage = { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => { stored.set(key, value); } };
globalThis.window = globalThis;
const { live, BANDS, Graphs, Cloud, fieldOfSavedName, savedNameOfField, fullScaleDecibels, bandLevel, audio } =
  await import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`);

// The scale of a band, and the level with no limit at its top.
assert.equal(bandLevel(-96), 0); assert.equal(bandLevel(-12), 1); assert.equal(bandLevel(0), 1, 'a band stops at the top of its scale');
assert.equal(fullScaleDecibels(-96), -Infinity, 'the bottom of the scale: not known');
assert.ok(Math.abs(fullScaleDecibels(-20 * Math.log10(2))) < 1e-9, 'a full-scale sine is 0 dBFS');

/** Gives the newest moment of the real analysis for a sine of `amplitude` at the centre of bin 43 (1008 hertz), 48 kilohertz samples: no loss between two bins. */
live.watch({}, () => {});
const [tap] = audio.blockTaps;
/** The time of the last frame given to the analysis: each frame is 45 milliseconds later, a little more than one moment (1/24 second). */
let frameTime = performance.now();
globalThis.analysisFrame(frameTime);
const momentOf = (amplitude) => {
  const block = Float32Array.from({ length: 4096 }, (_, sampleIndex) => amplitude * Math.sin((2 * Math.PI * 43 * sampleIndex) / 2048));
  tap(block, block, 48000);
  const made = live.made;
  frameTime += 45;
  globalThis.analysisFrame(frameTime);
  assert.equal(live.made, made + 1, 'one new moment');
  return live.moments[live.moments.length - 1];
};
for (const [amplitude, decibels] of [[1, 0], [0.7079, -3], [0.1, -20], [0.001, -60]]) {
  const moment = momentOf(amplitude);
  assert.ok(moment.live, 'the moment is live');
  assert.ok(Math.abs(moment.loudest - decibels) < 0.5, `a sine of ${decibels} dBFS reads ${moment.loudest.toFixed(2)}`);
  assert.equal(moment.bands.length, BANDS);
  if (decibels > -6) assert.equal(Math.max(...moment.bands), 1, 'its band is at the top of the bands’ scale, the loudest level is not');
}
assert.equal(momentOf(0).loudest, -Infinity, 'silence: no level');

// The saved picks: the browser keeps the old name of the zero crossing rate, and an old saved pick still loads.
assert.equal(fieldOfSavedName('zcr'), 'zeroCrossingRate'); assert.equal(savedNameOfField('zeroCrossingRate'), 'zcr');
assert.equal(fieldOfSavedName('bright'), 'bright'); assert.equal(savedNameOfField('bright'), 'bright'); assert.equal(fieldOfSavedName(undefined), undefined);
/** The keys of a substitute module, one for each attribute set given, and the element that holds them. */
const moduleOf = (keys) => {
  const listeners = {};
  const elements = keys.map((attributes) => {
    const dataset = Object.fromEntries(Object.entries(attributes).filter(([name]) => name !== 'data-viz-3d').map(([name, value]) => [name.replace('data-viz-', 'viz').replace(/viz(.)/, (_, first) => `viz${first.toUpperCase()}`), value]));
    const element = { dataset, pressed: null, getAttribute: (name) => attributes[name] ?? null, setAttribute(name, value) { if (name === 'aria-pressed') this.pressed = value; }, classList: { toggle() {} } };
    element.closest = () => element;
    return element;
  });
  const wanted = (selector, element) => selector.split(',').some((part) => part.trim().slice(1, -1) in { ...Object.fromEntries(Object.keys(element.dataset).map((name) => [`data-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, 1])), ...(element.getAttribute('data-viz-3d') ? { 'data-viz-3d': 1 } : {}) });
  return { elements, listeners, addEventListener: (name, listener) => { listeners[name] = listener; }, querySelectorAll: (selector) => elements.filter((element) => wanted(selector, element)) };
};
const canvas = () => ({ addEventListener() {}, style: {} });

stored.set('xtm.viz.2d', JSON.stringify({ x: 'zcr', y: 'flux', slow: 1 }));
const graphsModule = moduleOf([{ 'data-viz-x': 'zeroCrossingRate' }, { 'data-viz-x': 'bright' }, { 'data-viz-y': 'flux' }]);
new Graphs(graphsModule, canvas());
assert.deepEqual(graphsModule.elements.map((element) => element.pressed), ['true', 'false', 'true'], 'CM-8 opens with a pick that an older page saved as zcr');
graphsModule.listeners.click({ target: graphsModule.elements[1] });
assert.equal(JSON.parse(stored.get('xtm.viz.2d')).x, 'bright');
graphsModule.listeners.click({ target: graphsModule.elements[0] });
assert.equal(JSON.parse(stored.get('xtm.viz.2d')).x, 'zcr', 'CM-8 keeps the name that the browser always kept');

const cloudModule = moduleOf([{ 'data-viz-3d': 'x:zeroCrossingRate' }, { 'data-viz-3d': 'x:bright' }]);
new Cloud(cloudModule, canvas());
cloudModule.listeners.click({ target: cloudModule.elements[0] });
const [cloudStorageKey] = [...stored.keys()].filter((key) => key !== 'xtm.viz.2d');
assert.equal(JSON.parse(stored.get(cloudStorageKey)).x, 'zcr', 'CM-9 keeps the name that the browser always kept');
const cloudAgain = moduleOf([{ 'data-viz-3d': 'x:zeroCrossingRate' }, { 'data-viz-3d': 'x:bright' }]);
new Cloud(cloudAgain, canvas());
assert.deepEqual(cloudAgain.elements.map((element) => element.pressed), ['true', 'false'], 'CM-9 opens with a pick saved as zcr');
console.log('The loudest level of a moment and the saved picks: pass');
// The fold of the long buffer waits on a timer: nothing more to check.
process.exit(0);
