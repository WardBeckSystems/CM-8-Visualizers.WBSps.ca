# Test: VISUALIZERS

CM-8 … CM-13 and CM-121 in the data tab: the moments of the input, drawn as graphs, a cloud, a face ball, vectors, the examiner
and a sphere.

## Automated test

From a clone of this repository alone: `node test/run.mjs` (it fetches the shell that
[module-interface.json](module-interface.json) names and writes `test/results/`; the guide is "Test a module" in the XTM's
[docs/SDK.md](https://github.com/WardBeckSystems/XTM.WBSps.ca/blob/main/docs/SDK.md#test-a-module)).

Run this command in the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca), where this repo is a
submodule):

```sh
node tools/module-test.mjs Visualizers.WBSps.ca
```

The command uses [test/module-test.json](test/module-test.json). It checks these items:

| Check | What it checks |
|---|---|
| Links | Each link in the Markdown and HTML of this repo goes to a file that git tracks, and each `#anchor` to a heading |
| The XTM, headless, on ANALYZERS → DATA and its second and third tabs | The models in `test/module-test.json` show on each tab. No part goes out of its module. No script error |

Exit 0: each part passed or was skipped. A failure shows the reason below the summary table. The screenshot is in the
scratch folder.

| CM-10 floor and ceiling | `test/check-faceball-levels.mjs` draws CM-10 on a recording canvas: the points the floor removes, the ringed points above the ceiling (also a ceiling above −6 dBFS), silence, the sign of a moved line and the double click |
| The loudest level and the saved picks | `test/check-band-level.mjs` runs the real analysis on sines of 0, −3, −20 and −60 dBFS: the loudest level of a moment has no limit at the top of the bands' scale. An ACROSS pick that an older page saved as `zcr` still opens on CM-8 and CM-9, and the browser keeps that name |

`npx tsc --noEmit -p .` in the XTM checks the types.

## Test by hand

Start the Audio Tap (`http://localhost:8467`) and open the XTM.

1. Play audio into the meters and open ANALYZERS → DATA. CM-8, CM-9 and CM-11 are on the second tab. CM-12 and
   CM-121 are on the third tab.
2. Make sure that CM-13 SPHERE turns. Push the bottom screw to show the keys. HOLD stops the
   spectrum (it still turns). DOTS, LINES, FACES, HEAT and EXAG ×1 … ×8 change the drawing.
3. On CM-8, pick ACROSS and UP. Make sure that the scatter shows the last 10 s with a trail.
4. Drag CM-9 to turn the cube. On CM-10, play a tonal sound: the points move to its pitch class. CM-11 shows five
   axes and one line for each moment.
5. Make sure that CM-12 shows the radial waveform and CM-121 shows the numbers of the block (rate, PEAK, RMS,
   CREST, DC, CLIP).
6. Leave the view. The tap, the FFT and the drawing stop.
7. Play a tone with low noise. On CM-6 WATERFALL, raise the floor until CM-10 draws nothing between the tones. Then
   lower the ceiling below the tone: each CM-10 point is cyan with a ring. Double click the scale: both lines go back. Move a line again: CM-10 names it at the top left, and a double click on CM-10 puts it back.

Last test by hand: no record.

## Links

[.github/workflows/links.yml](.github/workflows/links.yml) checks each Markdown link on each push, on each pull request
and each week (two at a time; a 429 counts as a pass). To check the links to other sites, add `--external` to the
command above.
