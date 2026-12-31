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

## Manual

<!-- made:manual -->
The same manual is in the console: put the pointer on the module and press **?**.

- CM-13 Sphere
- CM-8 2D Graphs
- CM-9 3D Cloud
- CM-10 4D Face Ball
- CM-11 5D Vectors
- CM-12 Examiner
- CM-121 Examiner Readings

### CM-13 Sphere

#### What it is for

The CM-13 draws the spectrum over time on a ball that turns. Use it to see which notes and which bands a sound holds, and how they change over several seconds.

#### How it works

The page analyses what the console meters, 24 times each second. Each moment becomes one line from pole to pole with 96 bands, from 30 Hz to 16 kHz. A louder band stands farther out. The red play head writes the newest moment while the ball turns, and the older moments go round behind it. Three quarters of a turn stay on the ball. It works only while it is on the screen.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **Sphere screen** | Shows the ball. The circles mark 100, 500, 1k, 5k and 10k Hz, and the red line is now. Drag the ball to turn it, or drag the red line to move it. A double-click puts both back. |
| 2 | **SPHERE screw** | The bottom screw. Push it to open the keys, and push it again to put them away. |
| 3 | **HOLD** | Behind the bottom screw. Freezes the picture. The ball still turns, so you can look at all sides. Push again to go live. |
| 4 | **DOTS, LINES and FACES** | Behind the bottom screw. Select how the bands are drawn: as points, as joined lines, or as a filled surface. It starts at DOTS. |
| 5 | **CLEAR** | Behind the bottom screw. Empties the ball. It fills again from now. |
| 6 | **POP OUT** | Behind the bottom screw. Opens the ball in a window of its own. The Escape key closes that window. |
| 7 | **TREBLE N and S** | Behind the bottom screw. Select the pole of the high notes: north is the top, south is the bottom. It starts at south. |
| 8 | **HEAT** | Behind the bottom screw. Selects the colours: NOTE (the colour of the strongest note), INK, SUN, FIRE, ICE or GREY. It starts at NOTE. |
| 9 | **EXAG** | Behind the bottom screw. Selects how far a loud band stands out: ×1, ×2, ×4 or ×8. It starts at ×4. |
| 10 | **SPEED** | Behind the bottom screw. Selects the speed of the ball: ×4, ×2, FULL, 1/2, 1/4, 1/16, 1/32 or 1/360. FULL is the start and takes 6.7 s for a turn. 1/360 takes six minutes. |

#### How to look at the notes of a song

1. Hold the key of INPUT 1 to open the list of inputs.
2. Pick the source that you want to see.
3. Push the SPHERE screw to open the keys.
4. Push NOTE at HEAT.
5. Watch the colours behind the red line.

**Result:** Each moment has the colour of its strongest note. A moment without a clear note has no note colour.

#### How to stop the picture and look round it

1. Wait until the sound that you want to see is on the ball.
2. Push the SPHERE screw to open the keys.
3. Push HOLD.
4. Drag the ball to see the other side.
5. Push HOLD again to go live.

**Result:** The picture stays while you look, and then the ball writes new sound again.

#### How to watch a long programme

1. Push the SPHERE screw to open the keys.
2. Push 1/360 at SPEED.
3. Push CLEAR to start with an empty ball.
4. Leave the module on the screen for some minutes.

**Result:** Each degree of the ball is one second and keeps the loudest level of that second.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| The screen stays empty or shows NO INPUT. | No input of the console is selected, or the source is silent. | Hold the key of INPUT 1, pick a source and make sure that it plays. |
| The ball turns, but no new sound comes on it. | HOLD is lit. | Push the SPHERE screw, then push HOLD. |
| The last part of a turn stays dark at 1/360. | The module keeps five minutes, and a turn takes six. | This is normal. Use 1/32 for a shorter turn. |

#### Good to know

- The browser remembers your keys, but not HOLD.

### CM-8 2D Graphs

#### What it is for

The CM-8 plots two qualities of the sound against each other. Use it to compare sounds: a voice, a cymbal and a hum each make a cloud in a different place.

#### How it works

The page analyses what the console meters 24 times each second. Each moment becomes one point. One quality puts it across, a second one puts it up. The points stay for the time that you set at SPEED. A red trail joins the newest 24 points.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **2D screen** | Shows the points. The red trail is the last second; at 1/360 it is the last 24 seconds. |
| 2 | **2D GRAPHS screw** | The bottom screw. Push it to open the keys, and push it again to put them away. |
| 3 | **ACROSS** | Behind the bottom screw. Selects the quality from left to right. BRIGHT is the centre of the spectrum, 50 Hz to 12 kHz. NOISY goes from a tone to noise. WIDE goes from mono to all side. ZCR counts zero crossings. It starts at BRIGHT. |
| 4 | **UP** | Behind the bottom screw. Selects the quality from bottom to top. LOUD is the level, −60 to 0 dBFS. FLUX is the change. PEAKY shows short peaks. TONAL shows one strong note. It starts at LOUD. |
| 5 | **SPEED** | Behind the bottom screw. Selects how long the points stay: ×4 is 2.5 s, ×2 is 5 s, FULL is 10 s, 1/2 is 20 s and 1/4 is 40 s. 1/360 is five minutes, one point each second. It starts at FULL. |

#### How to compare two microphones

1. Hold the key of INPUT 1 and pick the first microphone.
2. Hold the key of INPUT 2 and pick the second microphone.
3. Push the key of INPUT 1, let a person speak, and look at the cloud.
4. Push the key of INPUT 2 and let the same person speak.

**Result:** A cloud more to the right is a brighter sound. A higher cloud is a louder sound.

#### How to find hiss in a feed

1. Push the 2D GRAPHS screw to open the keys.
2. Push NOISY at ACROSS.
3. Push LOUD at UP.
4. Look at the points in the pauses of the speech.

**Result:** Points low and far to the right show quiet noise in the pauses.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| The screen stays empty or shows NO INPUT. | No input of the console is selected, or the source is silent. | Hold the key of INPUT 1, pick a source and make sure that it plays. |
| All points stand on the left edge with WIDE at ACROSS. | The source is mono, so it has no side signal. | This is correct for a mono source. Select BRIGHT or NOISY. |
| New points come only once a second. | SPEED is at 1/360. | Push the 2D GRAPHS screw, then push FULL. |

#### Good to know

- The browser remembers your keys.

### CM-9 3D Cloud

#### What it is for

The CM-9 shows three qualities of the sound at the same time, as a cloud in space. Use it when two sounds lie on each other in the CM-8 and you need a third direction.

#### How it works

Each point is one of the 24 moments that the page analyses each second. You select what puts it across, up and in depth. The cloud turns slowly by itself, so that you see the depth. The newest moment is red.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **3D screen** | Shows the cloud. Drag it to turn it. When you let go, it turns by itself again. |
| 2 | **3D CLOUD screw** | The bottom screw. Push it to open the keys, and push it again to put them away. |
| 3 | **ACROSS** | Behind the bottom screw. Selects BRIGHT, NOISY, WIDE or ZCR for left to right. It starts at BRIGHT. |
| 4 | **UP** | Behind the bottom screw. Selects LOUD, FLUX, PEAKY or TONAL for bottom to top. It starts at LOUD. |
| 5 | **DEPTH** | Behind the bottom screw. Selects NOISY, WIDE, FLUX or TONAL for front to back. It starts at NOISY. |
| 6 | **SPEED** | Behind the bottom screw. Selects how long the points stay: 2.5, 5, 10, 20 or 40 s, or five minutes at 1/360. It starts at FULL, which is 10 s. |

#### How to separate speech from music

1. Hold the key of INPUT 1 to open the list of inputs.
2. Pick the source that you want to see.
3. Push the 3D CLOUD screw to open the keys.
4. Push TONAL at DEPTH.
5. Drag the cloud until you see its depth from the side.

**Result:** Moments with one strong note go to one end of the depth, and moments without one go to the other end.

#### How to see the stereo width of a mix

1. Select the mix as the input.
2. Push the 3D CLOUD screw to open the keys.
3. Push WIDE at DEPTH.
4. Push 1/4 at SPEED to keep 40 s.

**Result:** Mono moments make a flat layer. Wide moments leave that layer.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| The screen stays empty or shows NO INPUT. | No input of the console is selected, or the source is silent. | Hold the key of INPUT 1, pick a source and make sure that it plays. |
| The cloud is one flat sheet. | The quality at DEPTH does not change, such as WIDE with a mono source. | Push the 3D CLOUD screw and select another key at DEPTH. |
| The cloud turns away from the side that you want. | It turns by itself when you let it go. | Hold the cloud with the pointer while you look. |

#### Good to know

- The browser remembers your keys. The words of the qualities have the same meaning as on the CM-8.

### CM-10 4D Face Ball

#### What it is for

The CM-10 shows which notes a sound holds, as a ball with a lit face for each note. Use it to see the harmony of music without a score.

#### How it works

The ball has 32 faces. Twelve of them are the twelve notes, in the order of the circle of fifths. Each moment of the last 10 s is a point that goes toward its strongest note, and farther when the sound is more tonal. Noise stays in the middle. A held note lights its face in about 1.5 s, and the face fades 2 s after the note. The paths show the jumps from note to note.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **4D screen** | Shows the ball, the points, the lit faces and the paths. Drag it to turn it. A double-click puts the floor and the ceiling of the CM-6 back. A note at the top left names a line that is moved. |

#### How to follow the chords of a song

1. Hold the key of INPUT 1 to open the list of inputs.
2. Pick the source that you want to see.
3. Watch which faces light.
4. Look at the paths between the lit faces.

**Result:** Notes of a common chord light faces that are near each other. The paths show how the song moves.

#### How to hide the quiet sounds

1. Open the SCANALYZERS bucket and find the CM-6.
2. Drag its Floor line up.
3. Go back to the CM-10.
4. Double-click the 4D screen when you want all points again.

**Result:** Points below the floor are not drawn. Points above the ceiling are cyan with a ring.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| The screen stays empty or shows NO INPUT. | No input of the console is selected, or the source is silent. | Hold the key of INPUT 1, pick a source and make sure that it plays. |
| Sound plays, but no points show. | The Floor line of the CM-6 is above the level of the sound. | Double-click the 4D screen to put both lines back. |
| All points stay in the middle and no face lights. | The sound is noise or speech without a clear note. | Play a sound that holds a note. |

### CM-11 5D Vectors

#### What it is for

The CM-11 shows five qualities of the sound on five upright axes. Use it to see at a glance whether a sound is steady or changes.

#### How it works

The axes are LOUD, BRIGHT, NOISY, FLUX and WIDE. The page analyses the metered sound 24 times each second. Each moment is one line that crosses all five axes at its values. The lines of the last 3 s stay, and the newest is red.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **5D screen** | Shows the five axes and the lines. LOUD is the level, BRIGHT the centre of the spectrum, NOISY tone to noise, FLUX the change, WIDE mono to side. |

#### How to see if a tone or a hum is steady

1. Hold the key of INPUT 1 to open the list of inputs.
2. Pick the source that you want to see.
3. Look at the lines on the 5D screen for 3 s.
4. Compare the axis FLUX with the other axes.

**Result:** Lines that lie together show a steady sound. Lines that spread show a sound that changes.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| The screen stays empty or shows NO INPUT. | No input of the console is selected, or the source is silent. | Hold the key of INPUT 1, pick a source and make sure that it plays. |
| The lines are always at the bottom of WIDE. | The source is mono. | This is correct for a mono source. Select a stereo source to see its width. |

### CM-12 Examiner

#### What it is for

The CM-12 shows the peaks of the last second as a ring. Use it to see short clicks, gaps and an uneven waveform that a needle does not show.

#### How it works

The ring starts at 3 o'clock with the oldest sound and goes clockwise to the newest. Each of its spokes shows the highest and the lowest sample of its slice of time, outward and inward. The red line is the write head. The ring becomes empty when no sound comes for 300 ms.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **Examiner screen** | Shows the ring of the last second. Long spokes are loud moments, and short spokes are quiet ones. |

#### How to look for a gap or a click

1. Hold the key of INPUT 1 to open the list of inputs.
2. Pick the source that you want to see.
3. Play a steady tone.
4. Look at the ring for a spoke that is much shorter or longer than the others.

**Result:** A steady tone gives an even ring. A gap makes a notch, and a click makes a spike.

#### How to see an uneven waveform

1. Select a voice as the input.
2. Compare the spokes that go out with the spokes that go in.

**Result:** When one direction is always longer, the waveform is not symmetrical.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| The ring is empty. | No sound came for 300 ms, or no input is selected. | Hold the key of INPUT 1, pick a source and play it. |

#### Good to know

- CM-121 Examiner Readings, beside it, shows the numbers of the same sound.

### CM-121 Examiner Readings

#### What it is for

The CM-121 shows the numbers of the block of sound that the console meters now. Use it to check the format, the headroom and a DC offset of a source.

#### How it works

The page reads the newest block of samples and calculates seven values from it. The screens change at most ten times each second. With no input they are empty, and FMT shows NO INPUT.

#### On the face

| No. | Control | What it does |
|---|---|---|
| 1 | **FMT** | Shows the sample rate, the number of samples in the block and the format. |
| 2 | **PEAK** | Shows the loudest sample of the block in dBFS. |
| 3 | **RMS** | Shows the average power of the block (root mean square) in dBFS. |
| 4 | **CREST** | Shows PEAK minus RMS in dB. A sine has 3 dB, and drums have much more. |
| 5 | **DC** | Shows the mean of the block. A value that stays away from zero is a DC offset. |
| 6 | **CLIP** | Counts the samples of the block that are at full scale or over it. |
| 7 | **HEX** | Shows the first sample as it lies in memory: a 32-bit number, with its lowest byte first. |

#### How to check a source before a recording

1. Hold the key of INPUT 1 to open the list of inputs.
2. Pick the source that you want to see.
3. Read FMT and make sure that the sample rate is correct.
4. Play the loudest part and read PEAK.
5. Watch CLIP during that part.
6. Stop the sound at the source and read DC.

**Result:** PEAK stays below 0 dBFS, CLIP stays at zero, and DC is near zero.

#### If something is wrong

| What you see or hear | Why | What to do |
|---|---|---|
| FMT shows NO INPUT. | No input of the console gives sound blocks. | Hold the key of INPUT 1 and pick a source. |
| CLIP counts samples, but the level looks low now. | CLIP counts only the present block, and short peaks pass quickly. | Watch PEAK in the loud parts and turn the source down. |
<!-- /made:manual -->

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
