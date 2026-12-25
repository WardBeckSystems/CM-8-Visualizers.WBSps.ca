/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
// The visualizers on a page of the XTM (Ward-Beck XTM console), and the numbers behind them.
import { live } from '../web/analysis';
import { mountVisualizers } from '../web';

const modules = mountVisualizers(document.querySelector('#first-module')!); // they stand after this element
console.log(modules.map((moduleElement) => moduleElement.dataset.vizMod)); // sphere, 4d, 2d, 3d, 5d, examiner, examiner-readings

// 24 moments a second, while one of the modules is on the screen
const canvas = document.querySelector('canvas')!;
live.watch(canvas, () => {
  const now = live.moments.at(-1); // each measure is 0 … 1
  if (now?.live) console.log('loud', now.level, 'bright', now.bright, 'noisy', now.noisy);
});
