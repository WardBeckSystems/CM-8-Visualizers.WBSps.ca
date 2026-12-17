# Test: VISUALIZERS

CM-8 … CM-13 in the data tab: the moments of the input, drawn as graphs, a cloud, a face ball, vectors, the examiner
and a sphere.

## Automated test

Run this command in the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca), where this repo is a
submodule):

```sh
node tools/module-test.mjs Visualizers.WBSps.ca
```

The command uses [test/module-test.json](test/module-test.json). It checks these items:

| Check | What it checks |
|---|---|
| Links | Each link in the Markdown and HTML of this repo goes to a file that git tracks, and each `#anchor` to a heading |
| The XTM, headless, on ANALYZERS → DATA | 3 or more modules; CM-13, CM-8, CM-9, CM-10, CM-11 and CM-12 show, the last three on the second tab. No part goes out of its module. No script error |

Exit 0: each part passed or was skipped. A failure shows the reason below the summary table. The screenshot is in the
scratch folder.

`npx tsc --noEmit -p .` in the XTM checks the types.

## Test by hand

Start the Audio Tap (`http://localhost:8467`) and open the XTM.

1. Play audio into the meters and open ANALYZERS → DATA.
2. Make sure that CM-13 SPHERE turns. HOLD stops the spectrum (it still turns). DOTS / LINES, HEAT and EXAG ×1 … ×8
   change the drawing.
3. On CM-8, pick ACROSS and UP. Make sure that the scatter shows the last 10 s with a trail.
4. Drag CM-9 to turn the cube. On CM-10, play a tonal sound: the points move to its pitch class. CM-11 shows five
   axes and one line for each moment.
5. Make sure that CM-12 shows the radial waveform and the numbers of the block (rate, peak, RMS, crest, DC).
6. Leave the view. The tap, the FFT and the drawing stop.

Last test by hand: no record.

## Links

[.github/workflows/links.yml](.github/workflows/links.yml) checks each Markdown link on each push, on each pull request
and each week (two at a time; a 429 counts as a pass). To check the links to other sites, add `--external` to the
command above.
