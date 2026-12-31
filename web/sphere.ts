/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-13 SPHERE: the scrolling spectrogram round a turning sphere.
 *
 * Each moment's spectrum is a meridian. The low notes are at the top pole, the high notes at the bottom. Each band is
 * a point, moved out from the surface by its level. The sphere turns from right to left about its vertical axis, one
 * meridian for each moment. The play head (the newest meridian, in the hot colour) stays 45° right of the front, and
 * the past goes round the back. Drag the sphere to turn it and see all sides. Drag the play head to move it. A double
 * click puts both back. (The flat waterfall is SCANALYZERS' CM-6.)
 * Why: the user asked for it (user, 2026-12-05: "a 3d shape that shows you the frequency domain over time … become
 * points on a spinning sphere"; "go back to when it was spinning right to left").
 *
 * Its keys (user, 2026-12-05: "a hold and setting … connect the dots and change the heat scales and exaggerations"):
 * - SHOW: HOLD stops the picture (it still turns), so the user can see all sides. DOTS, LINES (each meridian joined)
 *   or FACES (the surface between the meridians filled). CLEAR makes the sphere blank; it fills again from now.
 * - HEAT: INK (light ink) or a heat scale, all on the black screen (user: "on a black background … not the
 *   sunrise"): SUN (the Scanalyzer's Sunset), FIRE, ICE, GREY.
 * - EXAG: how far a full-scale band stands out: × 1 … × 8.
 * - SPEED: how fast it turns: ×4, ×2 (user, 2026-12-06: "high speed"), FULL, 1/2, 1/4, 1/16, 1/32 or 1/360.
 *   - Each moment is still a meridian. At a slower speed, the meridians are closer together and a turn holds more of
 *     them: a finer picture (user, 2026-12-06: "the capturing should be the same speed its the rotation that slows
 *     down making a higher resolution more details graph").
 *   - 1/16 and 1/32 (user, 2026-12-08): a turn is 107 s and 213 s. The sphere draws ten times each second there
 *     (it moves very little), but in each frame during a drag.
 *   - 1/360: one second for each degree, a turn in six minutes. Each meridian is the loudest of each band in that
 *     second, from the sphere's buffer of seconds ("LONG TERM CAPTURE AND 1/360 SPEED … 1 second per degree", "it can
 *     be based on buffered"). The buffer keeps 5 minutes (five-minute history), so the last 60° stays dark.
 * - TREBLE: N or S, the treble at the north pole or at the south pole (user, 2026-12-08: "treble north / south").
 * - POP: the sphere in a window of its own (user, 2026-12-08: "pop is pop out to new window"). The window opens the
 *   console at this tab with ?popout&viz=sphere, and the screen fills it (it still turns and drags). Escape closes it.
 * The bass bands come from a 4096-point FFT (Fast Fourier Transform), two times the others (analysis.ts BASS_FRAME_LENGTH).
 * The face keeps the choices (not HOLD). Used by: index.ts.
 */
import { live, BANDS, MOMENTS_PER_SECOND, LOWEST_FREQUENCY, HIGHEST_FREQUENCY, LONG, SPHERE_SLOWS as SLOWS, SECOND_MILLISECONDS, slowLabel, theme, screen, screenSize, screenHtml, NOTE_COLOURS, TONAL_COLOUR_THRESHOLD, tonalPull, type Ink, type Moment } from './analysis';
import { GlBatch, Triangles } from '../../src/views/xtm/lib/gl-batch';
import { module } from '../../src/modules/wbs-module';

/** The meridians in one turn at FULL (6.7 s); × 2 at 1/2 (13 s), × 4 at 1/4 (27 s). */
const MERIDIANS_PER_TURN = 160;
/** The start position of the newest meridian: 45° right of the front. A drag moves it, and the face keeps it. */
const HEAD = Math.PI / 4;
/** The start tilt of the north pole toward the viewer, in radians. */
const TILT = 0.42;
/** The number of colour steps by level. Why: each step is one path, so fewer steps draw faster. */
const LEVELS = 12;
/** The number of fade steps by age. Why: see LEVELS; 10 so the fast fade at the tail is smooth. */
const AGES = 10;
/**
 * The part of one turn the history covers; the rest stays clear ahead of the play head (user, 2026-12-18: "a longer
 * clear period, the sphere should only ever be 75%"). Why: the newest and the oldest never meet.
 */
const SPAN = 0.75;
/** The part of the history after which it fades fast (user, 2026-12-18: "at 80% it should fade faster"). */
const FADE_AT = 0.8;
/** The localStorage key of the choices. */
const KEY = 'xtm.viz.sphere';
/** True when this window is the sphere popped out (POP). Why: the screen then fills the window. */
const POPPED = new URLSearchParams(location.search).get('viz') === 'sphere';
/** NOTE: the level steps of each note's colour (and of the neutral ink for a moment with no clear note). */
const NOTE_LEVELS = 3;
/** NOTE: the colour after the twelve notes, for a moment with no clear note. */
const NEUTRAL = 12;
/** The buckets of one side and age: by level, or in NOTE by colour (twelve notes and neutral) × level. */
const SLOTS = Math.max(LEVELS, (NEUTRAL + 1) * NOTE_LEVELS);
/** The number of buckets: side × age × slot. The play head's two sides come after them. */
const BUCKETS = 2 * AGES * SLOTS;
/**
 * The reference circles of latitude, in hertz, and their names (user, 2026-12-13: "along the latitude we need `refs` grid
 * lines on the globe. 100hz 1k 10k", "5k"; 2026-12-14: "add 500"). Why: a band's height on the sphere reads as a frequency.
 */
const GRID_HERTZ: [number, string][] = [[100, '100'], [500, '500'], [1000, '1k'], [5000, '5k'], [10000, '10k']];
/** The steps round one circle of latitude. */
const GRID_STEPS = 96;
const latitudes = Array.from({ length: BANDS }, (_, band) => { const polarAngle = ((band + 0.5) / BANDS) * Math.PI; return [Math.cos(polarAngle), Math.sin(polarAngle)]; });

/** The colour stops of a heat scale: [position 0 … 1, r, g, b]. */
type Stops = [number, number, number, number][];
/** The HEAT scales, from dark to bright. They are data colours (as the Scanalyzer's Sunset table), not theme colours. INK has no stops: it uses the theme. */
export const HEATS: { id: string; label: string; title: string; stops?: Stops }[] = [
  { id: 'note', label: 'NOTE', title: 'Each moment in the colour of the note that wins it (the FACE BALL\u2019s colours); no clear note: the theme\u2019s ink' },
  { id: 'ink', label: 'INK', title: 'The theme’s ink on its meter face, the loudest in its red' },
  { id: 'sun', label: 'SUN', title: 'Sunset (the Scanalyzer’s spectrogram): violet, red, orange, yellow, white, on dark glass',
    stops: [[0, 60, 15, 90], [0.35, 179, 32, 74], [0.6, 240, 96, 42], [0.85, 251, 192, 64], [1, 255, 251, 224]] },
  { id: 'fire', label: 'FIRE', title: 'Fire: red, orange, yellow, white, on dark glass',
    stops: [[0, 110, 10, 0], [0.35, 220, 40, 0], [0.65, 255, 150, 0], [0.9, 255, 235, 80], [1, 255, 255, 255]] },
  { id: 'ice', label: 'ICE', title: 'Ice: blue, cyan, white, on dark glass',
    stops: [[0, 20, 40, 120], [0.4, 30, 110, 220], [0.75, 80, 210, 255], [1, 240, 255, 255]] },
  { id: 'grey', label: 'GREY', title: 'Grey: white points on dark glass',
    stops: [[0, 70, 70, 70], [1, 255, 255, 255]] },
];
/** The EXAG steps. Why: one key for each. */
export const EXAGS = [1, 2, 4, 8];
/** Gives the tooltip of a SPEED key. A turn holds MERIDIANS_PER_TURN × speed meridians, one for each moment. LONG (1/360): one second for each degree, 360 meridians from live.seconds. */
const slowTitle = (slowFactor: number) => (slowFactor === LONG ? 'A second a degree: a turn is six minutes, each meridian that second\'s loudest (kept five minutes, so the last 60° stays dark)'
  : slowFactor < 1 ? `Turn ${1 / slowFactor} times faster: a turn holds ${MERIDIANS_PER_TURN * slowFactor} moments` : slowFactor === 1 ? 'Turn at full speed' : `Turn at 1/${slowFactor} speed: the moments ${slowFactor} times closer together, a finer picture`);

/** The SHOW modes. */
const SHOWS = ['dots', 'lines', 'faces'] as const;
type Show = typeof SHOWS[number];
/** How far a full-scale band stands out for each EXAG step, in radii. */
const EXAG_STEP = 0.14;

/** Gives the colour of the level v (0 … 1) on a heat scale. Why: each level step has one colour. */
const colour = (stops: Stops, level: number): string => {
  let stopIndex = 0;
  while (stopIndex < stops.length - 2 && level > stops[stopIndex + 1][0]) stopIndex++;
  const [position0, red0, green0, blue0] = stops[stopIndex], [position1, red1, green1, blue1] = stops[stopIndex + 1];
  const fraction = Math.max(0, Math.min(1, (level - position0) / (position1 - position0)));
  return `rgb(${Math.round(red0 + (red1 - red0) * fraction)}, ${Math.round(green0 + (green1 - green0) * fraction)}, ${Math.round(blue0 + (blue1 - blue0) * fraction)})`;
};

/** Gives the face of CM-13 SPHERE (docs/MODULE-CONTRACT.md): its screen and keys. Why: index.ts puts it in the rack. */
export const sphereFace = (): string =>
  module({ model: 'CM-13', does: 'SPHERE', className: 'viz-mod', attributes: { 'data-rack-units': 3, 'data-viz-mod': 'sphere' }, body: screenHtml('sphere'),
    groups: [
      { title: 'SHOW', columns: 6, keys: [
        { label: 'HOLD', title: 'Freeze the picture (it keeps turning) to look all round it; again to go live', attributes: { 'data-viz-sphere': 'hold' } },
        { label: 'DOTS', title: 'Each band a point', attributes: { 'data-viz-sphere': 'show:dots' } },
        { label: 'LINES', title: 'Connect the dots: each moment\u2019s bands joined into a line', attributes: { 'data-viz-sphere': 'show:lines' } },
        { label: 'FACES', title: 'The surface between the moments filled, coloured by how loud', attributes: { 'data-viz-sphere': 'show:faces' } },
        { label: 'CLEAR', title: 'Blank the sphere; it fills again from now', attributes: { 'data-viz-sphere': 'clear' } },
        { label: 'POP', title: 'POP OUT: the sphere in a window of its own (Esc there closes it)', attributes: { 'data-viz-sphere': 'pop' } },
      ] },
      { title: 'TREBLE', columns: 2, keys: [
        { label: 'N', title: 'The treble at the north pole, the bass at the south', attributes: { 'data-viz-sphere': 'treble:n' } },
        { label: 'S', title: 'The treble at the south pole, the bass at the north', attributes: { 'data-viz-sphere': 'treble:s' } },
      ] },
      { title: 'HEAT', columns: HEATS.length, keys: HEATS.map((heatScale) => ({ label: heatScale.label, title: heatScale.title, attributes: { 'data-viz-sphere': `heat:${heatScale.id}` } })) },
      { title: 'EXAG', columns: EXAGS.length, keys: EXAGS.map((exaggeration) => ({ label: `\u00d7${exaggeration}`, title: `How far a full-scale band stands out: \u00d7${exaggeration}`, attributes: { 'data-viz-sphere': `exag:${exaggeration}` } })) },
      { title: 'SPEED', columns: SLOWS.length, keys: SLOWS.map((slowFactor) => ({ label: slowLabel(slowFactor), title: slowTitle(slowFactor), attributes: { 'data-viz-sphere': `slow:${slowFactor}` } })) },
    ] });

/** Draws CM-13 and handles its keys and drags. Why: one object for the module. */
export class Sphere {
  private hold = false;
  /** DOTS, LINES (each meridian joined) or FACES (the surface between the meridians filled). */
  private show: Show = 'dots';
  /** CLEAR: only the moments after this time (live.moments' t) are drawn. */
  private since = -Infinity;
  private heat = 'note';
  private exag = 4;
  /** SPEED: how many times slower it turns. */
  private slow = 1;
  /** TREBLE: the pole of the treble. */
  private treble: 'n' | 's' = 's';
  /** True during a drag (the slow speeds then draw in each frame). */
  private dragging = false;
  private drawnAt = 0;
  /** The meridians drawn live, the newest first (kept, not made again in each frame). */
  private liveMeridians: Moment[] = [];
  /** The moments held, the newest first, and how far the sphere turned since. */
  private held: Moment[] = [];
  private turn = 0;
  private last = 0;
  /** The position of the play head, and the view: turned (yaw) and tilted (pitch) by a drag. */
  private head = HEAD;
  private yaw = 0;
  private pitch = TILT;
  /** The points of the play head on the screen in the last frame (canvas pixels), for the drag of the play head. */
  private headPoints = new Float32Array(2 * BANDS);
  private headCount = 0;
  /**
   * The coordinates of each bucket, kept from frame to frame: dots x, y, size; lines x0, y0, x1, y1; faces 4 points.
   * A Path2D for each bucket in each frame made 100 MB of native memory churn.
   */
  private bins: number[][] = Array.from({ length: BUCKETS + 2 }, () => []);
  private horizontalPositions = new Float32Array(BANDS);
  private verticalPositions = new Float32Array(BANDS);
  /** The meridian before (FACES joins it to this one). */
  private previousHorizontalPositions = new Float32Array(BANDS);
  private previousVerticalPositions = new Float32Array(BANDS);
  /**
   * The WebGL2 renderer of the screen: null when the 2D canvas draws (no WebGL2, or ?gl=0); undefined before the first draw.
   * Why: the user asked to move drawing to the GPU (Graphics Processing Unit) (user, 2026-12-13: "I would like to offload some of the website
   * rendering to the gpu"). The sphere drew some thousands of 2D paths in each frame on the main thread.
   */
  private gl: GlBatch | null | undefined;
  /** The triangles of one batch (kept from frame to frame). */
  private triangles = new Triangles();
  /**
   * A 2D canvas of its own, stacked under the WebGL one, made at the first loss of the WebGL context.
   * Why: a canvas with a WebGL context cannot also give a 2D one, and a lost context draws nothing until the GPU
   * process gives it back. The sphere keeps turning on this canvas meanwhile (GPU audit 3.5, XTM (Ward-Beck XTM console) issue 114).
   */
  private back: HTMLCanvasElement | null = null;

  /**
   * Shows the 2D canvas under the WebGL one while the WebGL context is lost, and the WebGL one again when it is back.
   * Why: see `back`. The WebGL canvas stays in the layout with opacity 0, so it keeps its size, its drags and its
   * visibility watch; only its picture (and its own CSS (Cascading Style Sheets) face, which the 2D canvas also has) is hidden.
   */
  private lostChange(lost: boolean): void {
    const canvas = this.canvas;
    if (lost && !this.back) {
      const backCanvas = document.createElement('canvas');
      backCanvas.setAttribute('aria-hidden', 'true');
      // The screen's CSS (visualizers.css) gives it the face, the border and 100 % of the box, as the WebGL canvas.
      backCanvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
      const box = canvas.parentElement;
      if (box && getComputedStyle(box).position === 'static') box.style.position = 'relative';
      // Positioned, so it paints over the 2D canvas placed before it.
      if (getComputedStyle(canvas).position === 'static') canvas.style.position = 'relative';
      canvas.before(backCanvas);
      this.back = backCanvas;
    }
    if (this.back) this.back.style.display = lost ? '' : 'none';
    canvas.style.opacity = lost ? '0' : '';
  }

  /** Reads the saved choices, connects the keys, the pop-out and the drags, and registers the draw. Why: mountVisualizers makes it once. */
  constructor(private moduleElement: HTMLElement, private canvas: HTMLCanvasElement) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (SHOWS.includes(saved.show)) this.show = saved.show; else if (saved.lines) this.show = 'lines';
      // a face saved before NOTE (user, 2026-12-21: "the sphere inherits the notes that win") starts on NOTE once
      if (saved.notes && HEATS.some((heatScale) => heatScale.id === saved.heat)) this.heat = saved.heat;
      if (EXAGS.includes(saved.exag)) this.exag = saved.exag;
      if (SLOWS.includes(saved.slow)) this.slow = saved.slow;
      if (Number.isFinite(saved.head)) this.head = saved.head;
      if (saved.treble === 'n' || saved.treble === 's') this.treble = saved.treble;
    } catch {}
    moduleElement.addEventListener('click', (clickEvent) => {
      const keyElement = (clickEvent.target as HTMLElement).closest<HTMLElement>('[data-viz-sphere]');
      if (!keyElement) return;
      const [what, value] = keyElement.dataset.vizSphere!.split(':');
      if (what === 'hold') {
        this.hold = !this.hold;
        if (this.hold) { this.turn = this.pick(); this.held = this.liveMeridians.slice(); }
      } else if (what === 'clear') {
        // A blank sphere, filled again from now (the other visualizers keep their history).
        const moments = live.moments;
        this.since = moments.length ? moments[moments.length - 1].time : -Infinity;
        this.held = [];
      } else if (what === 'pop') {
        // The console in a new window, at the tab of this sphere. Its screen fills that window.
        const page = +(this.moduleElement.closest<HTMLElement>('[data-rack-page]')?.dataset.rackPage ?? 0);
        const [view, skin] = location.hash.slice(1).split('/');
        const url = `${location.pathname}?popout&viz=sphere#${(view || 'data').replace(/-\d+$/, '')}${page ? `-${page + 1}` : ''}${skin ? `/${skin}` : ''}`;
        window.open(url, 'xtm-viz-sphere', `popup,width=${Math.min(window.screen.availWidth, 1100)},height=${Math.min(window.screen.availHeight, 1000)}`)?.focus();
      } else if (what === 'treble') this.treble = value === 'n' ? 'n' : 's';
      else if (what === 'show') this.show = value as Show;
      else if (what === 'heat') this.heat = value;
      else if (what === 'exag') this.exag = Number(value);
      else if (what === 'slow') { this.slow = Number(value); if (this.hold) { this.turn = this.pick(); this.held = this.liveMeridians.slice(); } }
      this.save();
      this.keys();
    });
    this.keys();
    // The popped-out window: the screen fills the window, and Escape closes it.
    if (POPPED) {
      document.documentElement.classList.add('xtm-viz-pop');
      (canvas.closest<HTMLElement>('.viz-screen') ?? canvas).classList.add('viz-popped');
      document.title = 'CM-13 SPHERE · XTM';
      document.addEventListener('keydown', (keyEvent) => { if (keyEvent.key === 'Escape') window.close(); });
    }
    canvas.title = 'The spectrum over time on a turning sphere: each moment a meridian, low notes at the top; the play head (the newest, red) 45° right of the front. Drag to turn it, drag the play head to move it, double click to put them back; the louder the band, the further it stands out';
    live.watch(canvas, (now) => this.draw(now));
    this.drag();
  }

  /** Connects the drags: on the sphere it turns the view; near the play head (a few pixels) it moves the play head. A double click puts both back. Why: the user looks at all sides. */
  private drag(): void {
    const canvas = this.canvas;
    canvas.style.cursor = 'grab';
    canvas.style.touchAction = 'none';
    let mode: '' | 'turn' | 'head' = '', lastHorizontal = 0, lastVertical = 0;
    canvas.addEventListener('pointerdown', (pointerEvent) => {
      const pixelScale = canvas.width / (canvas.clientWidth || 1); // Canvas pixels for each CSS pixel (read on a press, not in a frame).
      const pressHorizontal = pointerEvent.offsetX * pixelScale, pressVertical = pointerEvent.offsetY * pixelScale, near = 10 * pixelScale;
      mode = 'turn';
      for (let pointIndex = 0; pointIndex < this.headCount; pointIndex += 2) if (Math.hypot(this.headPoints[pointIndex] - pressHorizontal, this.headPoints[pointIndex + 1] - pressVertical) < near) { mode = 'head'; break; }
      lastHorizontal = pointerEvent.clientX; lastVertical = pointerEvent.clientY;
      this.dragging = true;
      canvas.setPointerCapture(pointerEvent.pointerId);
      canvas.style.cursor = 'grabbing';
    });
    canvas.addEventListener('pointermove', (pointerEvent) => {
      if (!mode) {
        // On the play head: a cursor that shows it can move.
        const pixelScale = canvas.width / (canvas.clientWidth || 1), pointerHorizontal = pointerEvent.offsetX * pixelScale, pointerVertical = pointerEvent.offsetY * pixelScale;
        let on = false;
        for (let pointIndex = 0; pointIndex < this.headCount; pointIndex += 2) if (Math.hypot(this.headPoints[pointIndex] - pointerHorizontal, this.headPoints[pointIndex + 1] - pointerVertical) < 10 * pixelScale) { on = true; break; }
        canvas.style.cursor = on ? 'ew-resize' : 'grab';
        return;
      }
      const horizontalMove = pointerEvent.clientX - lastHorizontal, verticalMove = pointerEvent.clientY - lastVertical;
      lastHorizontal = pointerEvent.clientX; lastVertical = pointerEvent.clientY;
      if (mode === 'head') this.head += horizontalMove * 0.012;
      else { this.yaw += horizontalMove * 0.01; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + verticalMove * 0.01)); }
    });
    const release = () => {
      if (mode === 'head') this.save();
      mode = '';
      this.dragging = false;
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('dblclick', () => { this.head = HEAD; this.yaw = 0; this.pitch = TILT; release(); });
  }

  /** Saves the choices (not HOLD). Why: the face opens with them. */
  private save(): void {
    try { localStorage.setItem(KEY, JSON.stringify({ notes: true, show: this.show, heat: this.heat, exag: this.exag, slow: this.slow, head: this.head, treble: this.treble })); } catch {}
  }

  /** Sets this.ms to the live meridians of one turn (MERIDIANS_PER_TURN × SPEED) since CLEAR, the newest first. Gives how far the newest moved toward the next (in meridians). Why: draw and HOLD use it. */
  private pick(): number {
    const all = live.moments, meridians = this.liveMeridians, meridianCount = this.columns();
    meridians.length = 0;
    if (this.slow === LONG) {
      // The second that fills is the play head. The seconds before it follow.
      const filling = live.filling, seconds = live.seconds;
      if (filling && filling.time > this.since) meridians.push(filling);
      for (let secondIndex = seconds.length - 1; secondIndex >= 0 && meridians.length < meridianCount && seconds[secondIndex].time > this.since; secondIndex--) meridians.push(seconds[secondIndex]);
      return filling ? Math.min(1, (performance.now() - filling.time) / SECOND_MILLISECONDS) : 0;
    }
    for (let momentIndex = all.length - 1; momentIndex >= 0 && meridians.length < meridianCount && all[momentIndex].time > this.since; momentIndex--) meridians.push(all[momentIndex]);
    return live.due;
  }

  /** Gives the meridians in one turn. Why: the speed sets it. */
  private columns(): number { return this.slow === LONG ? LONG : Math.round(MERIDIANS_PER_TURN * this.slow); }

  /** Lights the keys of the current choices. Why: after each key press. */
  private keys(): void {
    this.moduleElement.querySelectorAll<HTMLElement>('[data-viz-sphere]').forEach((keyElement) => {
      const [what, value] = keyElement.dataset.vizSphere!.split(':');
      const on = what === 'hold' ? this.hold : what === 'clear' ? false : what === 'pop' ? false
        : what === 'treble' ? this.treble === value : what === 'show' ? this.show === value
        : what === 'heat' ? this.heat === value : what === 'slow' ? this.slow === Number(value) : this.exag === Number(value);
      keyElement.classList.toggle('active', on);
      keyElement.setAttribute('aria-pressed', String(on));
    });
  }

  /** Draws the sphere: the far side dim, the body, then the near side. Why: the analysis loop calls it for each frame. */
  private draw(now: number): void {
    // 1/16 and 1/32 move very little: ten pictures each second (a turn is 5120 meridians), each frame during a drag.
    if (this.slow >= 16 && this.slow !== LONG && !this.dragging && now - this.drawnAt < 100) return;
    this.drawnAt = now;
    const elapsedSeconds = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const colours = theme(this.canvas);
    // The first draw decides the kind of context for the life of the canvas: WebGL2 if it can, else 2D.
    if (this.gl === undefined) {
      this.gl = GlBatch.on(this.canvas);
      if (this.gl) this.gl.onLost = (lost) => this.lostChange(lost);
    }
    // While the WebGL context is lost, the existing 2D path draws on the canvas under it (lostChange).
    const gl = this.gl && !this.gl.lost ? this.gl : null;
    let context: CanvasRenderingContext2D | null = null, width: number, height: number;
    if (gl) {
      const size = screenSize(this.canvas);
      if (!size || !gl.begin(size[0], size[1])) return;
      [width, height] = size;
    } else if (this.gl && this.back) {
      // The size of the WebGL canvas's box (the 2D one is laid over it in the same box).
      const size = screenSize(this.canvas);
      context = size && this.back.getContext('2d');
      if (!size || !context) return;
      [width, height] = size;
      const backCanvas = this.back;
      if (backCanvas.width !== width || backCanvas.height !== height) { backCanvas.width = width; backCanvas.height = height; }
      context.globalAlpha = 1;
      context.clearRect(0, 0, width, height);
    } else {
      const sized = screen(this.canvas, colours);
      if (!sized) return;
      ({ g: context, w: width, h: height } = sized);
    }
    const scale = HEATS.find((heatScale) => heatScale.id === this.heat)?.stops;
    const byNote = this.heat === 'note';
    // Each scale is on the clear screen (the canvas's CSS background, --viz-screen).
    const body = colours.bg;
    // Live: the newest first. Held: the moments held, still turning at the speed of the moments.
    let meridians: Moment[], spin: number;
    if (this.hold) { this.turn += elapsedSeconds * (this.slow === LONG ? 1000 / SECOND_MILLISECONDS : MOMENTS_PER_SECOND); meridians = this.held; spin = this.turn; }
    else { spin = this.pick(); meridians = this.liveMeridians; }

    const lift = EXAG_STEP * this.exag;
    const radius = 1.1 * Math.min(width, height) / (2 * (1 + lift * 0.85)); // 10 % larger (user, 2026-12-05).
    const centreHorizontal = width / 2, centreVertical = height / 2 + radius * 0.06;
    const cosinePitch = Math.cos(this.pitch), sinePitch = Math.sin(this.pitch), cosineYaw = Math.cos(this.yaw), sineYaw = Math.sin(this.yaw);
    this.headCount = 0;
    // The coordinates by side (back, front) × age × level. Each bucket is filled or stroked as one path.
    const bins = this.bins;
    for (const bucket of bins) bucket.length = 0;
    const dot = Math.max(1, radius / 110);
    let { horizontalPositions: horizontalPositions, verticalPositions: verticalPositions, previousHorizontalPositions: previousHorizontalPositions, previousVerticalPositions: previousVerticalPositions } = this;
    const meridianCount = this.columns();
    const span = Math.max(1, Math.floor(meridianCount * SPAN));
    const meridiansDrawn = Math.min(span, meridians.length);
    for (let meridianIndex = 0; meridianIndex < meridiansDrawn; meridianIndex++) {
      const meridian = meridians[meridianIndex];
      const longitude = this.head - ((meridianIndex + spin) / meridianCount) * 2 * Math.PI;
      const cosineLongitude = Math.cos(longitude), sineLongitude = Math.sin(longitude);
      const ageBin = Math.min(AGES - 1, Math.floor((meridianIndex / span) * AGES));
      // NOTE: the note that wins this moment colours all of it
      const winner = byNote && tonalPull(meridian) > TONAL_COLOUR_THRESHOLD ? meridian.pitchClass : NEUTRAL;
      const slotOf = (side: number, levelStep: number) => (side * AGES + ageBin) * SLOTS
        + (byNote ? winner * NOTE_LEVELS + Math.floor((levelStep * NOTE_LEVELS) / LEVELS) : levelStep);
      for (let band = 0; band < BANDS; band++) {
        const level = meridian.bands[band];
        const radialDistance = 1 + lift * level * level;
        const [cosineLatitude, sineLatitude] = latitudes[this.treble === 'n' ? BANDS - 1 - band : band];
        const unturnedHorizontal = sineLatitude * sineLongitude * radialDistance, vertical = cosineLatitude * radialDistance, unturnedDepth = sineLatitude * cosineLongitude * radialDistance;
        // The view: turned about the vertical axis, then tilted toward the viewer.
        const horizontal = unturnedHorizontal * cosineYaw + unturnedDepth * sineYaw, depth = -unturnedHorizontal * sineYaw + unturnedDepth * cosineYaw;
        horizontalPositions[band] = centreHorizontal + horizontal * radius; verticalPositions[band] = centreVertical - (vertical * cosinePitch - depth * sinePitch) * radius;
        const side = vertical * sinePitch + depth * cosinePitch >= 0 ? 1 : 0;
        if (meridianIndex === 0) { this.headPoints[this.headCount++] = horizontalPositions[band]; this.headPoints[this.headCount++] = verticalPositions[band]; }
        const levelBin = Math.min(LEVELS - 1, Math.floor(level * LEVELS));
        if (this.show === 'faces') {
          // The play head is a line. Each other meridian is a strip of faces to the meridian before it (newer).
          if (band === 0) continue;
          if (meridianIndex === 0) { bins[BUCKETS + side].push(horizontalPositions[band - 1], verticalPositions[band - 1], horizontalPositions[band], verticalPositions[band]); continue; }
          const faceLevel = Math.min(LEVELS - 1, Math.floor(Math.max(level, meridian.bands[band - 1], meridians[meridianIndex - 1].bands[band], meridians[meridianIndex - 1].bands[band - 1]) * LEVELS));
          bins[slotOf(side, faceLevel)].push(horizontalPositions[band - 1], verticalPositions[band - 1], horizontalPositions[band], verticalPositions[band], previousHorizontalPositions[band], previousVerticalPositions[band], previousHorizontalPositions[band - 1], previousVerticalPositions[band - 1]);
        } else if (this.show === 'lines') {
          if (band === 0) continue;
          const bucketIndex = meridianIndex === 0 ? BUCKETS + side : slotOf(side, Math.max(levelBin, Math.min(LEVELS - 1, Math.floor(meridian.bands[band - 1] * LEVELS))));
          bins[bucketIndex].push(horizontalPositions[band - 1], verticalPositions[band - 1], horizontalPositions[band], verticalPositions[band]);
        } else {
          bins[meridianIndex === 0 ? BUCKETS + side : slotOf(side, levelBin)].push(horizontalPositions[band], verticalPositions[band], dot * (1 + 1.5 * level));
        }
      }
      [horizontalPositions, previousHorizontalPositions] = [previousHorizontalPositions, horizontalPositions]; [verticalPositions, previousVerticalPositions] = [previousVerticalPositions, verticalPositions];
    }
    const lineWidth = Math.max(1, radius / 220);
    // The alpha of the next bucket (the 2D context's globalAlpha, kept here for the WebGL batches too).
    let alpha = 1;
    const triangles = this.triangles;
    // Draw one bucket: as one WebGL batch (each pixel one time, as one 2D path), or as the context's own path (no Path2D).
    const put = (coordinates: number[], fillColour: string, width: number, head = false) => {
      if (!coordinates.length) return;
      if (gl) {
        triangles.clear();
        if (this.show === 'faces' && !head) for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 8) triangles.quad(coordinates[coordinateIndex], coordinates[coordinateIndex + 1], coordinates[coordinateIndex + 2], coordinates[coordinateIndex + 3], coordinates[coordinateIndex + 4], coordinates[coordinateIndex + 5], coordinates[coordinateIndex + 6], coordinates[coordinateIndex + 7]);
        else if (this.show !== 'dots') for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 4) triangles.line(coordinates[coordinateIndex], coordinates[coordinateIndex + 1], coordinates[coordinateIndex + 2], coordinates[coordinateIndex + 3], width);
        else for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 3) triangles.square(coordinates[coordinateIndex], coordinates[coordinateIndex + 1], coordinates[coordinateIndex + 2]);
        gl.fill(triangles, fillColour, alpha);
        return;
      }
      if (!context) return;
      context.globalAlpha = alpha;
      context.beginPath();
      if (this.show === 'faces' && !head) {
        for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 8) { context.moveTo(coordinates[coordinateIndex], coordinates[coordinateIndex + 1]); context.lineTo(coordinates[coordinateIndex + 2], coordinates[coordinateIndex + 3]); context.lineTo(coordinates[coordinateIndex + 4], coordinates[coordinateIndex + 5]); context.lineTo(coordinates[coordinateIndex + 6], coordinates[coordinateIndex + 7]); context.closePath(); }
        context.fillStyle = fillColour; context.fill();
      } else if (this.show !== 'dots') {
        for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 4) { context.moveTo(coordinates[coordinateIndex], coordinates[coordinateIndex + 1]); context.lineTo(coordinates[coordinateIndex + 2], coordinates[coordinateIndex + 3]); }
        context.strokeStyle = fillColour; context.lineWidth = width; context.stroke();
      } else {
        for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 3) context.rect(coordinates[coordinateIndex] - coordinates[coordinateIndex + 2] / 2, coordinates[coordinateIndex + 1] - coordinates[coordinateIndex + 2] / 2, coordinates[coordinateIndex + 2], coordinates[coordinateIndex + 2]);
        context.fillStyle = fillColour; context.fill();
      }
    };
    const paint = (side: number, strength: number) => {
      const slots = byNote ? (NEUTRAL + 1) * NOTE_LEVELS : LEVELS;
      for (let ageIndex = 0; ageIndex < AGES; ageIndex++) for (let slot = 0; slot < slots; slot++) {
        const levelIndex = byNote ? slot % NOTE_LEVELS : slot;
        const level = (levelIndex + 0.5) / (byNote ? NOTE_LEVELS : LEVELS);
        const noteColour = byNote ? NOTE_COLOURS[Math.floor(slot / NOTE_LEVELS)] : undefined;
        // Slow fade to half over the first 80 % of the history, then fast to nothing.
        const ageFraction = (ageIndex + 0.5) / AGES;
        const age = ageFraction < FADE_AT ? 1 - (0.5 * ageFraction) / FADE_AT : 0.5 * (1 - (ageFraction - FADE_AT) / (1 - FADE_AT));
        alpha = strength * age * (scale ? 0.35 + 0.65 * level : 0.15 + 0.85 * level);
        put(bins[(side * AGES + ageIndex) * SLOTS + slot], noteColour ?? (scale ? colour(scale, level) : !byNote && levelIndex >= LEVELS - 2 ? colours.hot : colours.ink), lineWidth);
      }
      // The play head.
      alpha = strength;
      put(bins[BUCKETS + side], colours.hot, lineWidth * 2, true);
    };
    // The reference circles of latitude on the unit sphere (no level lift), split into the far and the near side.
    const gridSegments: [number[], number[]] = [[], []];
    const labels: [number, number, string][] = [];
    for (const [frequency, name] of GRID_HERTZ) {
      const bandPosition = Math.log(frequency / LOWEST_FREQUENCY) / Math.log(HIGHEST_FREQUENCY / LOWEST_FREQUENCY);
      const polarAngle = (this.treble === 'n' ? 1 - bandPosition : bandPosition) * Math.PI;
      const cosineLatitude = Math.cos(polarAngle), sineLatitude = Math.sin(polarAngle);
      let previousHorizontal = 0, previousVertical = 0, previousSide = -1, best = -Infinity, labelHorizontal = 0, labelVertical = 0;
      for (let step = 0; step <= GRID_STEPS; step++) {
        const longitude = (step / GRID_STEPS) * 2 * Math.PI;
        const unturnedHorizontal = sineLatitude * Math.sin(longitude), unturnedDepth = sineLatitude * Math.cos(longitude);
        const horizontal = unturnedHorizontal * cosineYaw + unturnedDepth * sineYaw, depth = -unturnedHorizontal * sineYaw + unturnedDepth * cosineYaw;
        const screenHorizontal = centreHorizontal + horizontal * radius, screenVertical = centreVertical - (cosineLatitude * cosinePitch - depth * sinePitch) * radius;
        const side = cosineLatitude * sinePitch + depth * cosinePitch >= 0 ? 1 : 0;
        if (step > 0 && side === previousSide) gridSegments[side].push(previousHorizontal, previousVertical, screenHorizontal, screenVertical);
        // its name at the right limb of the near side
        if (side === 1 && horizontal > best) { best = horizontal; labelHorizontal = screenHorizontal; labelVertical = screenVertical; }
        previousHorizontal = screenHorizontal; previousVertical = screenVertical; previousSide = side;
      }
      if (best > -Infinity) labels.push([labelHorizontal, labelVertical, name]);
    }
    const grid = (coordinates: number[], strength: number) => {
      if (!coordinates.length) return;
      if (gl) { triangles.clear(); for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 4) triangles.line(coordinates[coordinateIndex], coordinates[coordinateIndex + 1], coordinates[coordinateIndex + 2], coordinates[coordinateIndex + 3], lineWidth); gl.fill(triangles, colours.grid, strength); return; }
      if (!context) return;
      context.globalAlpha = strength; context.beginPath();
      for (let coordinateIndex = 0; coordinateIndex < coordinates.length; coordinateIndex += 4) { context.moveTo(coordinates[coordinateIndex], coordinates[coordinateIndex + 1]); context.lineTo(coordinates[coordinateIndex + 2], coordinates[coordinateIndex + 3]); }
      context.strokeStyle = colours.grid; context.lineWidth = lineWidth; context.stroke();
    };
    grid(gridSegments[0], 0.35);
    paint(0, 0.22);
    // The body of the sphere, between the far side and the near side: a faint wash of the clear screen (no black
    // circle). The far side is dimmer, so the near side is easy to read on top of it.
    if (gl) {
      gl.fill(triangles.clear().filledCircle(centreHorizontal, centreVertical, radius * 0.99), body, 0.8);
      gl.fill(triangles.clear().ring(centreHorizontal, centreVertical, radius * 0.99, 1), colours.grid, 0.5);
    } else if (context) {
      context.globalAlpha = 0.8;
      context.fillStyle = body;
      context.beginPath(); context.arc(centreHorizontal, centreVertical, radius * 0.99, 0, 2 * Math.PI); context.fill();
      context.globalAlpha = 0.5; context.strokeStyle = colours.grid; context.lineWidth = 1; context.stroke();
    }
    grid(gridSegments[1], 0.9);
    paint(1, 1);
    if (context) context.globalAlpha = 1;
    this.hertzLabels(labels, width, height);
  }

  /** The names of the reference circles (100, 500, 1k, 5k, 10k) in the screen's HTML (HyperText Markup Language) over the canvas (WebGL has no text). */
  private hertzElements: HTMLElement[] = [];
  /** Moves the names to their circles. Why: draw calls it each frame; only a moved name is written. */
  private hertzLabels(labels: [number, number, string][], width: number, height: number): void {
    const host = this.canvas.parentElement;
    if (!host) return;
    while (this.hertzElements.length < GRID_HERTZ.length) {
      const labelElement = document.createElement('span');
      labelElement.className = 'viz-sphere-hz';
      host.append(labelElement);
      this.hertzElements.push(labelElement);
    }
    this.hertzElements.forEach((labelElement, labelIndex) => {
      const placed = labels.find((candidate) => candidate[2] === GRID_HERTZ[labelIndex][1]);
      const css = placed ? `left:${((placed[0] / width) * 100).toFixed(1)}%;top:${((placed[1] / height) * 100).toFixed(1)}%` : 'display:none';
      if (labelElement.getAttribute('style') !== css) labelElement.setAttribute('style', css);
      if (labelElement.textContent !== GRID_HERTZ[labelIndex][1]) labelElement.textContent = GRID_HERTZ[labelIndex][1];
    });
  }
}
