# CM-8-Visualizers.WBSps.ca

<!-- made:top -->
| Module | What it does | Live module | Archive document | Core code |
|---|---|---|---|---|
| **CM-13 Sphere** | THE SPECTRUM ROUND A TURNING SPHERE | [#data](https://xtm.wbsps.ca/#data) | new module | [web/analysis.ts](https://github.com/WardBeckSystems/CM-8-Visualizers.WBSps.ca/blob/main/web/analysis.ts) |
| **CM-8 2D Graphs** | TWO MEASURES AGAINST EACH OTHER | [#data](https://xtm.wbsps.ca/#data) | new module | [web/analysis.ts](https://github.com/WardBeckSystems/CM-8-Visualizers.WBSps.ca/blob/main/web/analysis.ts) |
| **CM-9 3D Cloud** | THREE MEASURES IN A TURNING CUBE | [#data](https://xtm.wbsps.ca/#data) | new module | [web/analysis.ts](https://github.com/WardBeckSystems/CM-8-Visualizers.WBSps.ca/blob/main/web/analysis.ts) |
| **CM-10 4D Face Ball** | THE CLOUD PULLED TO ITS PITCH | [#data-2](https://xtm.wbsps.ca/#data-2) | new module | [web/analysis.ts](https://github.com/WardBeckSystems/CM-8-Visualizers.WBSps.ca/blob/main/web/analysis.ts) |
| **CM-11 5D Vectors** | FIVE MEASURES, A LINE A MOMENT | [#data-2](https://xtm.wbsps.ca/#data-2) | new module | [web/analysis.ts](https://github.com/WardBeckSystems/CM-8-Visualizers.WBSps.ca/blob/main/web/analysis.ts) |
| **CM-12 Examiner** | THE LAST SECOND AND THE RAW BLOCK | [#data-2](https://xtm.wbsps.ca/#data-2) | new module | [web/analysis.ts](https://github.com/WardBeckSystems/CM-8-Visualizers.WBSps.ca/blob/main/web/analysis.ts) |
| **CM-121 Examiner Readings** | READINGS | [#data](https://xtm.wbsps.ca/#data) | new module | [web/examiner.ts](https://github.com/WardBeckSystems/CM-8-Visualizers.WBSps.ca/blob/main/web/examiner.ts) |
<!-- /made:top -->

VISUALIZERS, modules of the Ward-Beck XTM's data tab: the Scanalyzer suite's visualizers (its stage
`08_VISUALIZERS`: 2D Graphs, 3D Point Cloud, 4D Face Ball, 5D MultiVector, Examiner) and the spectrogram on a
sphere, live on
whatever the XTM meters (sound card, browser tab or an MXL flow from the TAP). The Scanalyzer's viewers
(VISUALIZER.Like.audio) draw records a host hands them, a row per sound of a library; here every record is a
**moment** of the input, 24 a second, 214 seconds kept (most modules show the last ten), measured once for all the modules (`web/analysis.ts`):

| Measure | What it is |
|---|---|
| LOUD | RMS, −60 … 0 dBFS |
| BRIGHT | the spectral centroid, 50 Hz … 12 kHz on a log scale |
| NOISY | spectral flatness: 0 a pure tone, 1 white noise |
| FLUX | how much the spectrum moved since the moment before |
| WIDE | side over mid: 0 mono, 1 all side |
| ZCR | zero crossings a sample |
| PEAKY | the kurtosis of the samples: smooth … spiky |
| TONAL | the loudest pitch class's share of all twelve |
| the spectrum | 96 log-spaced bands, 30 Hz … 16 kHz |

| Module | Units | What it draws |
|---|---|---|
| **CM-13 SPHERE** | 3 | the spectrogram on a turning sphere: each moment's spectrum a meridian, low notes at the top, every band a point standing out as far as it is loud, the play head (the newest, in the hot colour) 45° right of the front. Circles at 100, 500, 1k, 5k and 10k Hz. The flat waterfall is SCANALYZERS' CM-6 |
| **CM-8 2D GRAPHS** | 2 | a scatter of the last 10 s, a point a moment; two measures, picked on its keys; the last second as a trail |
| **CM-9 3D CLOUD** | 2 | three measures in a turning cube (at first BRIGHT × LOUD × NOISY) |
| **CM-10 4D FACE BALL** | 3 | the cloud inside a truncated icosahedron (32 faces, built by truncating an icosahedron as the viewer's `solid.mjs` does), each moment pulled toward the pentagon of its loudest pitch class, the twelve pentagons round the circle of fifths, as hard as the sound is tonal |
| **CM-11 5D VECTORS** | 2 | LOUD, BRIGHT, NOISY, FLUX and WIDE on five parallel axes, a line a moment, the last 3 s |
| **CM-12 EXAMINER** | 2 | the last second round a ring (the Examiner's radial waveform: each spoke the peak out and in of its slice) and the raw block. Its readings are on CM-121 |
| **CM-121 EXAMINER READINGS** | 1 | the raw block of CM-12 on screens: format (rate, length), PEAK, RMS, CREST, DC, CLIP (samples at full scale), HEX (the bytes of the first sample) |

The model numbers go on from SCANALYZERS' CM-1 … CM-7 (CM = Code Module, a software-only module). The screens wear
the theme's lamp-lit meter face, like SCANALYZERS' windows (`--viz-*`: the default in `web/visualizers.css`, the
other themes in the XTM's `css/themes/<theme>.css`).

Lazy, like everything in the XTM: the tap on the metered blocks (`XtmAudioEngine.blockTaps`), the FFT and the frame
loop run only while one of the modules is on screen.

The source suite: `LikeDotAudio/APK.softapp.VISUALIZER.*` (private launcher places) and the public
VISUALIZER.Like.audio and SCANALYZER.Like.audio (APK.audio, MIT), whose ideas are ported, not their code.

To use them, play sound into the meters and open ANALYZERS ▸ DATA. They change no sound.

To reuse them, take the analysis (`live` in `web/analysis.ts`) for the numbers, or `mountVisualizers` for the modules
([the example](docs/example.ts)). Both need the XTM's `src/` (the meter engine and the module shell).

## Front

<!-- made:front -->
<img src="docs/front.png" alt="The front of the CM-13 Sphere" height="420">
<img src="docs/front-cm-8.png" alt="The front of the CM-8 2D Graphs" height="420">
<img src="docs/front-cm-9.png" alt="The front of the CM-9 3D Cloud" height="420">
<img src="docs/front-cm-10.png" alt="The front of the CM-10 4D Face Ball" height="420">
<img src="docs/front-cm-11.png" alt="The front of the CM-11 5D Vectors" height="420">
<img src="docs/front-cm-12.png" alt="The front of the CM-12 Examiner" height="420">
<!-- /made:front -->

## In its bucket

<!-- made:bucket -->
<img src="docs/bucket.png" alt="The whole bucket: DATA in the XTM" width="100%">
<!-- /made:bucket -->

## Its board

<!-- made:board -->
Hold the model number CM-13 for 0.6 s: the board opens.

<img src="docs/pcb.png" alt="The board: IN, GUIDE, CIRCUIT, SETTINGS, OUT" width="100%">
<!-- /made:board -->

## How to use

<!-- made:use -->
Open the XTM at [#data](https://xtm.wbsps.ca/#data) and [#data-2](https://xtm.wbsps.ca/#data-2).

**CM-13 Sphere**

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. PUSH the bottom screw to show the keys.
4. PICK DOTS, LINES or FACES.
5. PUSH HOLD to freeze the picture.
6. TURN the sphere with the mouse or finger.
7. WATCH the red line: the sound now.

**CM-8 2D Graphs**

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. PUSH the bottom screw to show the keys.
4. PICK a measure at ACROSS.
5. PICK a measure at UP.
6. PICK how far back at SPEED.
7. WATCH the red trail: the last second.

**CM-9 3D Cloud**

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. PUSH the bottom screw to show the keys.
4. PICK a measure at ACROSS, UP and DEPTH.
5. PICK how far back at SPEED.
6. TURN the cube with the mouse or finger.
7. WATCH the red point: the sound now.

**CM-10 4D Face Ball**

1. HOLD input key 1 to open the list.
2. PICK a source with music.
3. TURN the ball with the mouse or finger.
4. WATCH the points go to their note.

**CM-11 5D Vectors**

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. WATCH the red line: the sound now.
4. WATCH the lines close up on steady sound.
5. WATCH them spread when the sound changes.

**CM-12 Examiner**

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. WATCH the ring: the last second of sound.
4. WATCH the readings on CM-121 beside it.

**CM-121 Examiner Readings**

1. HOLD input key 1 to open the list.
2. PICK a source with sound.
3. WATCH PEAK, RMS and CREST.
4. WATCH CLIP: 0 means no full-scale samples.
<!-- /made:use -->

## Controls

The keys are put away. The bottom screw of a module shows them, and hides them again. The browser remembers the picks.

| Module | Control | What it does |
|---|---|---|
| CM-13 | HOLD | freezes the picture; the sphere keeps turning. Again: live |
| CM-13 | DOTS, LINES, FACES | each band a point; the points of a moment joined; the surface between the moments filled |
| CM-13 | CLEAR | blanks the sphere; it fills again from now |
| CM-13 | POP | the sphere in a window of its own; Esc closes it |
| CM-13 | TREBLE N, S | the treble at the north or the south pole |
| CM-13 | HEAT | the colours: NOTE (the colour of the loudest note), INK, SUN, FIRE, ICE or GREY |
| CM-13 | EXAG ×1 … ×8 | how far a loud band stands out |
| CM-13 | SPEED ×4, ×2, FULL, 1/2, 1/4, 1/16, 1/32, 1/360 | how fast it turns; 1/360 is one second for each degree |
| CM-13 | Drag | turns the sphere; on the red line, moves the line. Double click: both back |
| CM-8, CM-9 | ACROSS | BRIGHT, NOISY, WIDE or ZCR |
| CM-8, CM-9 | UP | LOUD, FLUX, PEAKY or TONAL |
| CM-9 | DEPTH | NOISY, WIDE, FLUX or TONAL |
| CM-8, CM-9 | SPEED | how far back the points go: ×4 2.5 s, ×2 5 s, FULL 10 s, 1/2 20 s, 1/4 40 s, 1/360 five minutes |
| CM-9, CM-10 | Drag | turns the cube or the ball |
| CM-10 | Floor and ceiling (on CM-6 WATERFALL's dB scale) | moments below the floor are not drawn and light no face; moments above the ceiling are cyan with a ring; this browser remembers the two lines. A moved line is named at the top left of CM-10, and a double click on CM-10 puts both back. CM-10 reads levels up to −6 dBFS, so a higher ceiling marks nothing here. A steady tone reads the same on both modules; noise reads about 5 dB higher on CM-10, so it needs a higher floor |
| CM-11, CM-12, CM-121 | (none) | |

## Ins and outs

<!-- made:io -->
In: audio; out: nothing.

It runs in the page of the XTM: no engine in the Audio Tap, so no MXL flow of its own.
<!-- /made:io -->

## API

The modules use no Tap API. They read the blocks that the XTM meters (`XtmAudioEngine.blockTaps`).

## Hooks and handles

<!-- made:hooks -->
### Face

<details>
<summary>47 exports</summary>

| Export | File | What it is |
|---|---|---|
| `const FRAME_LENGTH` | [web/analysis.ts](web/analysis.ts) | The length of the main FFT, in samples. |
| `const BANDS` | [web/analysis.ts](web/analysis.ts) | The number of spectrum bands. |
| `const MOMENTS_PER_SECOND` | [web/analysis.ts](web/analysis.ts) | The moments in each second. |
| `const KEEP` | [web/analysis.ts](web/analysis.ts) | The number of moments kept: 214 seconds. |
| `const RECENT` | [web/analysis.ts](web/analysis.ts) | The moments that most visualizers show: the last 10 seconds. |
| `const LOWEST_FREQUENCY` | [web/analysis.ts](web/analysis.ts) | The range of the bands, in hertz. |
| `const SECOND_MILLISECONDS` | [web/analysis.ts](web/analysis.ts) | The length of one moment of the long buffer, in milliseconds (one second). |
| `const span` | [web/analysis.ts](web/analysis.ts) | Gives the moments that a scatter at the speed `slow` shows, the oldest first: FULL the last 10 seconds, ×2 5 seconds … 1/4 40 seconds, LONG the seconds. |
| `const live` | [web/analysis.ts](web/analysis.ts) | The one analysis for all the visualizers. |
| `const NOTE_COLOURS` | [web/analysis.ts](web/analysis.ts) | Unique colour for each of the twelve chromatic pitch classes (C, C#, D, D#, E, F, F#, G, G#, A, A#, B). |
| `const TONAL_COLOUR_THRESHOLD` | [web/analysis.ts](web/analysis.ts) | Minimum tonal pull (0 … 1) for a cloud point to wear its pitch class's colour rather than neutral noise ink. |
| `const tonalPull` | [web/analysis.ts](web/analysis.ts) | How hard a moment's loudest note pulls, 0 … 1: how far its share of the twelve stands over an even share. |
| `const PITCHES` | [web/analysis.ts](web/analysis.ts) | The names of the 12 pitch classes, from C. |
| `const FIELDS` | [web/analysis.ts](web/analysis.ts) | The short name of each field (on a key or an axis) and its meaning (in its tooltip). |
| `const DEPTH_FIELDS` | [web/cloud.ts](web/cloud.ts) | The fields of the DEPTH keys. |
| `const cloudFace` | [web/cloud.ts](web/cloud.ts) | Gives the face of CM-9 3D CLOUD (docs/MODULE-CONTRACT.md): its screen and keys. |
| `class Cloud` | [web/cloud.ts](web/cloud.ts) | Draws CM-9 and handles its keys and its drag. |
| `const ROWS` | [web/examiner.ts](web/examiner.ts) | The readings: id, silk-screened name, tooltip and lines of the screen. |
| `const examinerFace` | [web/examiner.ts](web/examiner.ts) | Gives the faces of CM-12 EXAMINER (docs/MODULE-CONTRACT.md) and of its readings, CM-121. |
| `class Examiner` | [web/examiner.ts](web/examiner.ts) | Draws CM-12 and fills the screens of CM-121. |
| `const faceBallFace` | [web/faceball.ts](web/faceball.ts) | Gives the face of CM-10 4D FACE BALL (docs/MODULE-CONTRACT.md): its screen. |
| `class FaceBall` | [web/faceball.ts](web/faceball.ts) | Draws CM-10 on its canvas while it shows. |
| `fft(real, imaginary)` | [web/fft.ts](web/fft.ts) | Calculates a radix-2 FFT in place (the real and the imaginary parts have the same length, a power of two). |
| `const ACROSS_FIELDS` | [web/graphs.ts](web/graphs.ts) | The fields of the ACROSS keys. |
| `const UP_FIELDS` | [web/graphs.ts](web/graphs.ts) | The fields of the UP keys. |
| `const graphsFace` | [web/graphs.ts](web/graphs.ts) | Gives the face of CM-8 2D GRAPHS (docs/MODULE-CONTRACT.md): its screen and keys. |
| `class Graphs` | [web/graphs.ts](web/graphs.ts) | Draws CM-8 and handles its keys. |
| `mountVisualizers(after)` | [web/index.ts](web/index.ts) | Builds the six modules and puts them after `after` (the data tab's eye). |
| `const AXES` | [web/multivector.ts](web/multivector.ts) | The five fields, one on each axis. |
| `const multiVectorFace` | [web/multivector.ts](web/multivector.ts) | Gives the face of CM-11 5D VECTORS (docs/MODULE-CONTRACT.md): its screen. |
| `class MultiVector` | [web/multivector.ts](web/multivector.ts) | Draws CM-11 on its canvas. |
| `theme(element)` | [web/screen.ts](web/screen.ts) | Gives the screen colours of the current theme. |
| `const screenHtml` | [web/screen.ts](web/screen.ts) | Gives the HTML of a module's screen: the canvas `id`, behind the meter glass. |
| `screenSize(canvas)` | [web/screen.ts](web/screen.ts) | Gives the size in device pixels (at most 2×) of a canvas's box, or null when it has no size. |
| `screen(canvas, colours)` | [web/screen.ts](web/screen.ts) | Sizes a canvas to its box (device pixels, at most 2×) and gives its context, cleared, or null when it has no size. |
| `const LONG` | [web/speed.ts](web/speed.ts) | The LONG speed (1/360): one moment for each second, from live.seconds (one degree for each second on the sphere, one point for each second on the graphs). |
| `const SLOWS` | [web/speed.ts](web/speed.ts) | The speeds of CM-8 and CM-9: how many times slower than FULL (×4 and ×2 faster, 1/2 and 1/4 slower, LONG). |
| `const SPHERE_SLOWS` | [web/speed.ts](web/speed.ts) | The speeds of CM-13: also 1/16 and 1/32. |
| `const slowLabel` | [web/speed.ts](web/speed.ts) | Gives the label of a speed key: ×4, ×2, FULL, 1/2 … |
| `const spanWords` | [web/speed.ts](web/speed.ts) | Gives, in words, how far back a scatter at the speed `slow` goes. |
| `const speedGroup` | [web/speed.ts](web/speed.ts) | Gives the SPEED key group of a scatter (CM-8, CM-9), with `data-viz-slow` on each key. |
| `const HEATS` | [web/sphere.ts](web/sphere.ts) | The HEAT scales, from dark to bright. |
| `const EXAGS` | [web/sphere.ts](web/sphere.ts) | The EXAG steps. |
| `const sphereFace` | [web/sphere.ts](web/sphere.ts) | Gives the face of CM-13 SPHERE (docs/MODULE-CONTRACT.md): its screen and keys. |
| `class Sphere` | [web/sphere.ts](web/sphere.ts) | Draws CM-13 and handles its keys and drags. |
| `projectPoint(horizontal, vertical, depth, yaw, pitch, centreHorizontal, centreVertical, scale)` | [web/view3d.ts](web/view3d.ts) | Turns a 3D point by yaw (about the vertical axis) and pitch (about the horizontal axis) and gives it in perspective: [screen horizontal, screen vertical, depth]. |
| `orbit(element)` | [web/view3d.ts](web/view3d.ts) | Lets a drag on a screen turn what it shows. |

</details>

`data-*` handles (the code looks for them): `data-rack-page`, `data-viz-3d`, `data-viz-mod`, `data-viz-row`, `data-viz-slow`, `data-viz-sphere`, `data-viz-x`, `data-viz-y`.

`data-*` marks (the face writes them; the XTM's shell or CSS reads them): `data-rack-units`, `data-viz`.
<!-- /made:hooks -->

## Build with it

<!-- made:build -->
The example [docs/example.ts](docs/example.ts):

```ts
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
```

Build and test:

```sh
# the face, in the XTM
git clone --recurse-submodules https://github.com/WardBeckSystems/XTM.WBSps.ca && cd XTM.WBSps.ca
npm install && npx vite
```
<!-- /made:build -->

## Reuse it

<!-- made:reuse -->
- **As a face**: the XTM mounts this repo as `Visualizers.WBSps.ca/`. The face imports the parts that it shares (the module shell, the dot screens) from the `src/` of the XTM, so it runs inside the XTM or a page with that folder. The XTM uses it so (`src/views/data-stream-view.ts`):

  ```ts
  import { mountVisualizers } from '../../Visualizers.WBSps.ca/web';
  ```
- **Licence**: Apache 2.0 ([LICENSE](LICENSE), [NOTICE](NOTICE)). Keep the notices. Ward-Beck Systems is a trademark; the licence does not cover the name.
<!-- /made:reuse -->

## Test

<!-- made:test -->
The tests and the procedure by hand: [TEST.md](TEST.md). From the XTM's folder:

```sh
node tools/module-test.mjs Visualizers.WBSps.ca
```
<!-- /made:test -->

## Files

| File | Job |
|---|---|
| `web/index.ts` | Puts the six modules in the data tab, after the eye, with the key screw on each |
| `web/analysis.ts` | The live analysis: the moments (24 each second), the long buffer of seconds, the fields |
| `web/fft.ts` | The radix-2 FFT |
| `web/speed.ts` | The SPEED keys: the speeds, their labels and the key group |
| `web/screen.ts` | The screen of a module: the theme's colours, the canvas size, the screen's HTML |
| `web/view3d.ts` | The 3D projection and the drag that turns a 3D view |
| `web/sphere.ts` | CM-13 SPHERE |
| `web/graphs.ts` | CM-8 2D GRAPHS |
| `web/cloud.ts` | CM-9 3D CLOUD |
| `web/faceball.ts` | CM-10 4D FACE BALL |
| `web/multivector.ts` | CM-11 5D VECTORS |
| `web/examiner.ts` | CM-12 EXAMINER |
| `web/visualizers.css` | The styles and the default `--viz-*` colours |
| `module.json` | The cards of the six modules: their boards, steps and README come from them |
| `docs/example.ts` | The modules and the analysis on a page |
| `test/module-test.json` | The checks for `tools/module-test.mjs` (see [TEST.md](TEST.md)) |

SCANALYZERS also shows CM-10. It imports it through the XTM shell (`src/modules/faceball.ts`), not from this repo.

## MIDI 2.0

These modules run in the browser. They have no Tap plugin, so they are not MIDI (Musical Instrument Digital Interface)
2.0 devices. See [midi/README.md](midi/README.md) (generated by `tools/midi2_profiles.py`; do not edit it by hand).

## Install and deploy

Open the XTM (Ward-Beck XTM console) at https://xtm.wbsps.ca, then **ANALYZERS ▸ DATA**. No installation is necessary.
The modules show what the XTM meters. To meter an MXL (Media eXchange Layer) flow, also install the
[Ward-Beck Audio Tap](https://github.com/WardBeckSystems/Ward-Beck-Audio-Tap).

For a developer: the XTM builds the face. In the XTM folder, run `npm install`, then `npm run dev` for a local page or
`npm run build` to write `dist/`. The maintainer deploys the site with `python3 deploy.py` from the XTM folder. This
repo has no deploy step of its own.

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
