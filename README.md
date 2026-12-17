# Visualizers.WBSps.ca

VISUALIZERS, modules of the Ward-Beck XTM's data tab: the Scanalyzer suite's visualizers (its stage
`08_VISUALIZERS`: 2D Graphs, 3D Point Cloud, 4D Face Ball, 5D MultiVector, Examiner) and the spectrogram on a
sphere, live on
whatever the XTM meters (sound card, browser tab or an MXL flow from the TAP). The Scanalyzer's viewers
(VISUALIZER.Like.audio) draw records a host hands them, a row per sound of a library; here every record is a
**moment** of the input, 24 a second, 214 seconds kept (most modules show the last ten), measured once for all six modules (`web/analysis.ts`):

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
| **CM-12 EXAMINER** | 2 | the last second round a ring (the Examiner's radial waveform: each spoke the peak out and in of its slice) and the raw block: rate, length, peak, RMS, crest, DC, samples at full scale, the first sample's bytes |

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

## Controls

The keys are put away. The bottom screw of a module shows them, and hides them again. The browser remembers the picks.

| Module | Control | What it does |
|---|---|---|
| CM-13 | HOLD | freezes the picture; the sphere keeps turning. Again: live |
| CM-13 | DOTS, LINES, FACES | each band a point; the points of a moment joined; the surface between the moments filled |
| CM-13 | CLEAR | blanks the sphere; it fills again from now |
| CM-13 | POP | the sphere in a window of its own; Esc closes it |
| CM-13 | TREBLE N, S | the treble at the north or the south pole |
| CM-13 | HEAT | the colours: INK, SUN, FIRE, ICE or GREY |
| CM-13 | EXAG ×1 … ×8 | how far a loud band stands out |
| CM-13 | SPEED ×4 … 1/360 | how fast it turns; 1/360 is one second for each degree |
| CM-13 | Drag | turns the sphere; on the red line, moves the line. Double click: both back |
| CM-8, CM-9 | ACROSS | BRIGHT, NOISY, WIDE or ZCR |
| CM-8, CM-9 | UP | LOUD, FLUX, PEAKY or TONAL |
| CM-9 | DEPTH | NOISY, WIDE, FLUX or TONAL |
| CM-8, CM-9 | SPEED | how far back the points go: ×4 2.5 s, ×2 5 s, FULL 10 s, 1/2 20 s, 1/4 40 s, 1/360 five minutes |
| CM-9, CM-10 | Drag | turns the cube or the ball |
| CM-11, CM-12 | (none) | |

## API

The modules use no Tap API. They read the blocks that the XTM meters (`XtmAudioEngine.blockTaps`).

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

Test procedure and link check: [TEST.md](TEST.md).

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
