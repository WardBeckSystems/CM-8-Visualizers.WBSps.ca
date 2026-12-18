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
 *   console at this tab with ?popout&viz=sphere, and the screen fills it (it still turns and drags). Esc closes it.
 * The bass bands come from a 4096-point FFT, two times the others (analysis.ts BASS_N).
 * The face keeps the choices (not HOLD). Used by: index.ts.
 */
import { live, BANDS, HZ, F_LO, F_HI, LONG, SPHERE_SLOWS as SLOWS, SEC_MS, slowLabel, theme, screen, screenSize, screenHtml, type Ink, type Moment } from './analysis';
import { GlBatch, Tris } from '../../src/views/xtm/lib/gl-batch';
import { module } from '../../src/modules/wbs-module';

/** The meridians in one turn at FULL (6.7 s); × 2 at 1/2 (13 s), × 4 at 1/4 (27 s). */
const COLS = 160;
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
/** The number of buckets: side × age × level. The play head's two sides come after them. */
const BUCKETS = 2 * AGES * LEVELS;
/**
 * The reference circles of latitude, in Hz, and their names (user, 2026-12-13: "along the latitude we need refs grid
 * lines on the globe. 100hz 1k 10k", "5k"; 2026-12-14: "add 500"). Why: a band's height on the sphere reads as a frequency.
 */
const GRID_HZ: [number, string][] = [[100, '100'], [500, '500'], [1000, '1k'], [5000, '5k'], [10000, '10k']];
/** The steps round one circle of latitude. */
const GRID_STEPS = 96;
const lat = Array.from({ length: BANDS }, (_, b) => { const t = ((b + 0.5) / BANDS) * Math.PI; return [Math.cos(t), Math.sin(t)]; });

/** The colour stops of a heat scale: [position 0 … 1, r, g, b]. */
type Stops = [number, number, number, number][];
/** The HEAT scales, from dark to bright. They are data colours (as the Scanalyzer's Sunset table), not theme colours. INK has no stops: it uses the theme. */
export const HEATS: { id: string; label: string; title: string; stops?: Stops }[] = [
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
/** Gives the tooltip of a SPEED key. A turn holds COLS × speed meridians, one for each moment. LONG (1/360): one second for each degree, 360 meridians from live.seconds. */
const slowTitle = (x: number) => (x === LONG ? 'A second a degree: a turn is six minutes, each meridian that second\'s loudest (kept five minutes, so the last 60° stays dark)'
  : x < 1 ? `Turn ${1 / x} times faster: a turn holds ${COLS * x} moments` : x === 1 ? 'Turn at full speed' : `Turn at 1/${x} speed: the moments ${x} times closer together, a finer picture`);

/** The SHOW modes. */
const SHOWS = ['dots', 'lines', 'faces'] as const;
type Show = typeof SHOWS[number];
/** How far a full-scale band stands out for each EXAG step, in radii. */
const EXAG_STEP = 0.14;

/** Gives the colour of the level v (0 … 1) on a heat scale. Why: each level step has one colour. */
const colour = (stops: Stops, v: number): string => {
  let k = 0;
  while (k < stops.length - 2 && v > stops[k + 1][0]) k++;
  const [a0, r0, g0, b0] = stops[k], [a1, r1, g1, b1] = stops[k + 1];
  const f = Math.max(0, Math.min(1, (v - a0) / (a1 - a0)));
  return `rgb(${Math.round(r0 + (r1 - r0) * f)}, ${Math.round(g0 + (g1 - g0) * f)}, ${Math.round(b0 + (b1 - b0) * f)})`;
};

/** Gives the face of CM-13 SPHERE (docs/MODULE-CONTRACT.md): its screen and keys. Why: index.ts puts it in the rack. */
export const sphereFace = (): string =>
  module({ model: 'CM-13', does: 'SPHERE', cls: 'viz-mod', attrs: { 'data-rack-units': 3, 'data-viz-mod': 'sphere' }, body: screenHtml('sphere'),
    groups: [
      { title: 'SHOW', cols: 6, keys: [
        { label: 'HOLD', title: 'Freeze the picture (it keeps turning) to look all round it; again to go live', attrs: { 'data-viz-sphere': 'hold' } },
        { label: 'DOTS', title: 'Each band a point', attrs: { 'data-viz-sphere': 'show:dots' } },
        { label: 'LINES', title: 'Connect the dots: each moment\u2019s bands joined into a line', attrs: { 'data-viz-sphere': 'show:lines' } },
        { label: 'FACES', title: 'The surface between the moments filled, coloured by how loud', attrs: { 'data-viz-sphere': 'show:faces' } },
        { label: 'CLEAR', title: 'Blank the sphere; it fills again from now', attrs: { 'data-viz-sphere': 'clear' } },
        { label: 'POP', title: 'POP OUT: the sphere in a window of its own (Esc there closes it)', attrs: { 'data-viz-sphere': 'pop' } },
      ] },
      { title: 'TREBLE', cols: 2, keys: [
        { label: 'N', title: 'The treble at the north pole, the bass at the south', attrs: { 'data-viz-sphere': 'treble:n' } },
        { label: 'S', title: 'The treble at the south pole, the bass at the north', attrs: { 'data-viz-sphere': 'treble:s' } },
      ] },
      { title: 'HEAT', cols: HEATS.length, keys: HEATS.map((x) => ({ label: x.label, title: x.title, attrs: { 'data-viz-sphere': `heat:${x.id}` } })) },
      { title: 'EXAG', cols: EXAGS.length, keys: EXAGS.map((x) => ({ label: `\u00d7${x}`, title: `How far a full-scale band stands out: \u00d7${x}`, attrs: { 'data-viz-sphere': `exag:${x}` } })) },
      { title: 'SPEED', cols: SLOWS.length, keys: SLOWS.map((x) => ({ label: slowLabel(x), title: slowTitle(x), attrs: { 'data-viz-sphere': `slow:${x}` } })) },
    ] });

/** Draws CM-13 and handles its keys and drags. Why: one object for the module. */
export class Sphere {
  private hold = false;
  /** DOTS, LINES (each meridian joined) or FACES (the surface between the meridians filled). */
  private show: Show = 'dots';
  /** CLEAR: only the moments after this time (live.moments' t) are drawn. */
  private since = -Infinity;
  private heat = 'ink';
  private exag = 4;
  /** SPEED: how many times slower it turns. */
  private slow = 1;
  /** TREBLE: the pole of the treble. */
  private treble: 'n' | 's' = 's';
  /** True during a drag (the slow speeds then draw in each frame). */
  private dragging = false;
  private drawnAt = 0;
  /** The meridians drawn live, the newest first (kept, not made again in each frame). */
  private ms: Moment[] = [];
  /** The moments held, the newest first, and how far the sphere turned since. */
  private held: Moment[] = [];
  private turn = 0;
  private last = 0;
  /** The position of the play head, and the view: turned (yaw) and tilted (pitch) by a drag. */
  private head = HEAD;
  private yaw = 0;
  private pitch = TILT;
  /** The points of the play head on the screen in the last frame (canvas px), for the drag of the play head. */
  private headPts = new Float32Array(2 * BANDS);
  private headN = 0;
  /**
   * The coordinates of each bucket, kept from frame to frame: dots x, y, size; lines x0, y0, x1, y1; faces 4 points.
   * A Path2D for each bucket in each frame made 100 MB of native memory churn.
   */
  private bins: number[][] = Array.from({ length: BUCKETS + 2 }, () => []);
  private xs = new Float32Array(BANDS);
  private ys = new Float32Array(BANDS);
  /** The meridian before (FACES joins it to this one). */
  private pxs = new Float32Array(BANDS);
  private pys = new Float32Array(BANDS);
  /**
   * The WebGL2 renderer of the screen: null when the 2D canvas draws (no WebGL2, or ?gl=0); undefined before the first draw.
   * Why: the user asked to move drawing to the GPU (user, 2026-12-13: "I would like to offload some of the website
   * rendering to the gpu"). The sphere drew some thousands of 2D paths in each frame on the main thread.
   */
  private gl: GlBatch | null | undefined;
  /** The triangles of one batch (kept from frame to frame). */
  private tris = new Tris();
  /**
   * A 2D canvas of its own, stacked under the WebGL one, made at the first loss of the WebGL context.
   * Why: a canvas with a WebGL context cannot also give a 2D one, and a lost context draws nothing until the GPU
   * process gives it back. The sphere keeps turning on this canvas meanwhile (GPU audit 3.5, XTM#114).
   */
  private back: HTMLCanvasElement | null = null;

  /**
   * Shows the 2D canvas under the WebGL one while the WebGL context is lost, and the WebGL one again when it is back.
   * Why: see `back`. The WebGL canvas stays in the layout with opacity 0, so it keeps its size, its drags and its
   * visibility watch; only its picture (and its own CSS face, which the 2D canvas also has) is hidden.
   */
  private lostChange(lost: boolean): void {
    const cv = this.cv;
    if (lost && !this.back) {
      const b = document.createElement('canvas');
      b.setAttribute('aria-hidden', 'true');
      // The screen's CSS (visualizers.css) gives it the face, the border and 100 % of the box, as the WebGL canvas.
      b.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;';
      const box = cv.parentElement;
      if (box && getComputedStyle(box).position === 'static') box.style.position = 'relative';
      // Positioned, so it paints over the 2D canvas placed before it.
      if (getComputedStyle(cv).position === 'static') cv.style.position = 'relative';
      cv.before(b);
      this.back = b;
    }
    if (this.back) this.back.style.display = lost ? '' : 'none';
    cv.style.opacity = lost ? '0' : '';
  }

  /** Reads the saved choices, connects the keys, the pop-out and the drags, and registers the draw. Why: mountVisualizers makes it once. */
  constructor(private mod: HTMLElement, private cv: HTMLCanvasElement) {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (SHOWS.includes(s.show)) this.show = s.show; else if (s.lines) this.show = 'lines';
      if (HEATS.some((h) => h.id === s.heat)) this.heat = s.heat;
      if (EXAGS.includes(s.exag)) this.exag = s.exag;
      if (SLOWS.includes(s.slow)) this.slow = s.slow;
      if (Number.isFinite(s.head)) this.head = s.head;
      if (s.treble === 'n' || s.treble === 's') this.treble = s.treble;
    } catch {}
    mod.addEventListener('click', (e) => {
      const k = (e.target as HTMLElement).closest<HTMLElement>('[data-viz-sphere]');
      if (!k) return;
      const [what, v] = k.dataset.vizSphere!.split(':');
      if (what === 'hold') {
        this.hold = !this.hold;
        if (this.hold) { this.turn = this.pick(); this.held = this.ms.slice(); }
      } else if (what === 'clear') {
        // A blank sphere, filled again from now (the other visualizers keep their history).
        const ms = live.moments;
        this.since = ms.length ? ms[ms.length - 1].t : -Infinity;
        this.held = [];
      } else if (what === 'pop') {
        // The console in a new window, at the tab of this sphere. Its screen fills that window.
        const page = +(this.mod.closest<HTMLElement>('[data-rack-page]')?.dataset.rackPage ?? 0);
        const [view, skin] = location.hash.slice(1).split('/');
        const url = `${location.pathname}?popout&viz=sphere#${(view || 'data').replace(/-\d+$/, '')}${page ? `-${page + 1}` : ''}${skin ? `/${skin}` : ''}`;
        window.open(url, 'xtm-viz-sphere', `popup,width=${Math.min(window.screen.availWidth, 1100)},height=${Math.min(window.screen.availHeight, 1000)}`)?.focus();
      } else if (what === 'treble') this.treble = v === 'n' ? 'n' : 's';
      else if (what === 'show') this.show = v as Show;
      else if (what === 'heat') this.heat = v;
      else if (what === 'exag') this.exag = Number(v);
      else if (what === 'slow') { this.slow = Number(v); if (this.hold) { this.turn = this.pick(); this.held = this.ms.slice(); } }
      this.save();
      this.keys();
    });
    this.keys();
    // The popped-out window: the screen fills the window, and Esc closes it.
    if (POPPED) {
      document.documentElement.classList.add('xtm-viz-pop');
      (cv.closest<HTMLElement>('.viz-screen') ?? cv).classList.add('viz-popped');
      document.title = 'CM-13 SPHERE · XTM';
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.close(); });
    }
    cv.title = 'The spectrum over time on a turning sphere: each moment a meridian, low notes at the top; the play head (the newest, red) 45° right of the front. Drag to turn it, drag the play head to move it, double click to put them back; the louder the band, the further it stands out';
    live.watch(cv, (now) => this.draw(now));
    this.drag();
  }

  /** Connects the drags: on the sphere it turns the view; near the play head (a few px) it moves the play head. A double click puts both back. Why: the user looks at all sides. */
  private drag(): void {
    const cv = this.cv;
    cv.style.cursor = 'grab';
    cv.style.touchAction = 'none';
    let mode: '' | 'turn' | 'head' = '', x0 = 0, y0 = 0;
    cv.addEventListener('pointerdown', (e) => {
      const k = cv.width / (cv.clientWidth || 1); // Canvas px for each CSS px (read on a press, not in a frame).
      const px = e.offsetX * k, py = e.offsetY * k, near = 10 * k;
      mode = 'turn';
      for (let j = 0; j < this.headN; j += 2) if (Math.hypot(this.headPts[j] - px, this.headPts[j + 1] - py) < near) { mode = 'head'; break; }
      x0 = e.clientX; y0 = e.clientY;
      this.dragging = true;
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', (e) => {
      if (!mode) {
        // On the play head: a cursor that shows it can move.
        const k = cv.width / (cv.clientWidth || 1), px = e.offsetX * k, py = e.offsetY * k;
        let on = false;
        for (let j = 0; j < this.headN; j += 2) if (Math.hypot(this.headPts[j] - px, this.headPts[j + 1] - py) < 10 * k) { on = true; break; }
        cv.style.cursor = on ? 'ew-resize' : 'grab';
        return;
      }
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = e.clientX; y0 = e.clientY;
      if (mode === 'head') this.head += dx * 0.012;
      else { this.yaw += dx * 0.01; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + dy * 0.01)); }
    });
    const up = () => {
      if (mode === 'head') this.save();
      mode = '';
      this.dragging = false;
      cv.style.cursor = 'grab';
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', () => { this.head = HEAD; this.yaw = 0; this.pitch = TILT; up(); });
  }

  /** Saves the choices (not HOLD). Why: the face opens with them. */
  private save(): void {
    try { localStorage.setItem(KEY, JSON.stringify({ show: this.show, heat: this.heat, exag: this.exag, slow: this.slow, head: this.head, treble: this.treble })); } catch {}
  }

  /** Sets this.ms to the live meridians of one turn (COLS × SPEED) since CLEAR, the newest first. Gives how far the newest moved toward the next (in meridians). Why: draw and HOLD use it. */
  private pick(): number {
    const all = live.moments, ms = this.ms, cols = this.cols();
    ms.length = 0;
    if (this.slow === LONG) {
      // The second that fills is the play head. The seconds before it follow.
      const f = live.filling, secs = live.seconds;
      if (f && f.t > this.since) ms.push(f);
      for (let k = secs.length - 1; k >= 0 && ms.length < cols && secs[k].t > this.since; k--) ms.push(secs[k]);
      return f ? Math.min(1, (performance.now() - f.t) / SEC_MS) : 0;
    }
    for (let k = all.length - 1; k >= 0 && ms.length < cols && all[k].t > this.since; k--) ms.push(all[k]);
    return live.due;
  }

  /** Gives the meridians in one turn. Why: the speed sets it. */
  private cols(): number { return this.slow === LONG ? LONG : Math.round(COLS * this.slow); }

  /** Lights the keys of the current choices. Why: after each key press. */
  private keys(): void {
    this.mod.querySelectorAll<HTMLElement>('[data-viz-sphere]').forEach((k) => {
      const [what, v] = k.dataset.vizSphere!.split(':');
      const on = what === 'hold' ? this.hold : what === 'clear' ? false : what === 'pop' ? false
        : what === 'treble' ? this.treble === v : what === 'show' ? this.show === v
        : what === 'heat' ? this.heat === v : what === 'slow' ? this.slow === Number(v) : this.exag === Number(v);
      k.classList.toggle('active', on);
      k.setAttribute('aria-pressed', String(on));
    });
  }

  /** Draws the sphere: the far side dim, the body, then the near side. Why: the analysis loop calls it for each frame. */
  private draw(now: number): void {
    // 1/16 and 1/32 move very little: ten pictures each second (a turn is 5120 meridians), each frame during a drag.
    if (this.slow >= 16 && this.slow !== LONG && !this.dragging && now - this.drawnAt < 100) return;
    this.drawnAt = now;
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const c = theme(this.cv);
    // The first draw decides the kind of context for the life of the canvas: WebGL2 if it can, else 2D.
    if (this.gl === undefined) {
      this.gl = GlBatch.on(this.cv);
      if (this.gl) this.gl.onLost = (lost) => this.lostChange(lost);
    }
    // While the WebGL context is lost, the existing 2D path draws on the canvas under it (lostChange).
    const gl = this.gl && !this.gl.lost ? this.gl : null;
    let g: CanvasRenderingContext2D | null = null, w: number, h: number;
    if (gl) {
      const size = screenSize(this.cv);
      if (!size || !gl.begin(size[0], size[1])) return;
      [w, h] = size;
    } else if (this.gl && this.back) {
      // The size of the WebGL canvas's box (the 2D one is laid over it in the same box).
      const size = screenSize(this.cv);
      g = size && this.back.getContext('2d');
      if (!size || !g) return;
      [w, h] = size;
      const b = this.back;
      if (b.width !== w || b.height !== h) { b.width = w; b.height = h; }
      g.globalAlpha = 1;
      g.clearRect(0, 0, w, h);
    } else {
      const s = screen(this.cv, c);
      if (!s) return;
      ({ g, w, h } = s);
    }
    const scale = HEATS.find((x) => x.id === this.heat)?.stops;
    // Each scale is on the clear screen (the canvas's CSS background, --viz-screen).
    const body = c.bg;
    // Live: the newest first. Held: the moments held, still turning at the speed of the moments.
    let ms: Moment[], spin: number;
    if (this.hold) { this.turn += dt * (this.slow === LONG ? 1000 / SEC_MS : HZ); ms = this.held; spin = this.turn; }
    else { spin = this.pick(); ms = this.ms; }

    const lift = EXAG_STEP * this.exag;
    const R = 1.1 * Math.min(w, h) / (2 * (1 + lift * 0.85)); // 10 % larger (user, 2026-12-05).
    const cx = w / 2, cy = h / 2 + R * 0.06;
    const ct = Math.cos(this.pitch), st = Math.sin(this.pitch), cyw = Math.cos(this.yaw), syw = Math.sin(this.yaw);
    this.headN = 0;
    // The coordinates by side (back, front) × age × level. Each bucket is filled or stroked as one path.
    const bins = this.bins;
    for (const b of bins) b.length = 0;
    const dot = Math.max(1, R / 110);
    let { xs, ys, pxs, pys } = this;
    const cols = this.cols();
    const span = Math.max(1, Math.floor(cols * SPAN));
    const n = Math.min(span, ms.length);
    for (let i = 0; i < n; i++) {
      const mo = ms[i];
      const lon = this.head - ((i + spin) / cols) * 2 * Math.PI;
      const cl = Math.cos(lon), sl = Math.sin(lon);
      const ageBin = Math.min(AGES - 1, Math.floor((i / span) * AGES));
      for (let b = 0; b < BANDS; b++) {
        const lv = mo.bands[b];
        const r = 1 + lift * lv * lv;
        const [cy0, sy0] = lat[this.treble === 'n' ? BANDS - 1 - b : b];
        const x0 = sy0 * sl * r, y = cy0 * r, z0 = sy0 * cl * r;
        // The view: turned about the vertical axis, then tilted toward the viewer.
        const x = x0 * cyw + z0 * syw, z = -x0 * syw + z0 * cyw;
        xs[b] = cx + x * R; ys[b] = cy - (y * ct - z * st) * R;
        const side = y * st + z * ct >= 0 ? 1 : 0;
        if (i === 0) { this.headPts[this.headN++] = xs[b]; this.headPts[this.headN++] = ys[b]; }
        const lvBin = Math.min(LEVELS - 1, Math.floor(lv * LEVELS));
        if (this.show === 'faces') {
          // The play head is a line. Each other meridian is a strip of faces to the meridian before it (newer).
          if (b === 0) continue;
          if (i === 0) { bins[BUCKETS + side].push(xs[b - 1], ys[b - 1], xs[b], ys[b]); continue; }
          const fl = Math.min(LEVELS - 1, Math.floor(Math.max(lv, mo.bands[b - 1], ms[i - 1].bands[b], ms[i - 1].bands[b - 1]) * LEVELS));
          bins[(side * AGES + ageBin) * LEVELS + fl].push(xs[b - 1], ys[b - 1], xs[b], ys[b], pxs[b], pys[b], pxs[b - 1], pys[b - 1]);
        } else if (this.show === 'lines') {
          if (b === 0) continue;
          const k = i === 0 ? BUCKETS + side : (side * AGES + ageBin) * LEVELS + Math.max(lvBin, Math.min(LEVELS - 1, Math.floor(mo.bands[b - 1] * LEVELS)));
          bins[k].push(xs[b - 1], ys[b - 1], xs[b], ys[b]);
        } else {
          bins[i === 0 ? BUCKETS + side : (side * AGES + ageBin) * LEVELS + lvBin].push(xs[b], ys[b], dot * (1 + 1.5 * lv));
        }
      }
      [xs, pxs] = [pxs, xs]; [ys, pys] = [pys, ys];
    }
    const lw = Math.max(1, R / 220);
    // The alpha of the next bucket (the 2D context's globalAlpha, kept here for the WebGL batches too).
    let alpha = 1;
    const t = this.tris;
    // Draw one bucket: as one WebGL batch (each pixel one time, as one 2D path), or as the context's own path (no Path2D).
    const put = (q: number[], col: string, width: number, head = false) => {
      if (!q.length) return;
      if (gl) {
        t.clear();
        if (this.show === 'faces' && !head) for (let j = 0; j < q.length; j += 8) t.quad(q[j], q[j + 1], q[j + 2], q[j + 3], q[j + 4], q[j + 5], q[j + 6], q[j + 7]);
        else if (this.show !== 'dots') for (let j = 0; j < q.length; j += 4) t.line(q[j], q[j + 1], q[j + 2], q[j + 3], width);
        else for (let j = 0; j < q.length; j += 3) t.square(q[j], q[j + 1], q[j + 2]);
        gl.fill(t, col, alpha);
        return;
      }
      if (!g) return;
      g.globalAlpha = alpha;
      g.beginPath();
      if (this.show === 'faces' && !head) {
        for (let j = 0; j < q.length; j += 8) { g.moveTo(q[j], q[j + 1]); g.lineTo(q[j + 2], q[j + 3]); g.lineTo(q[j + 4], q[j + 5]); g.lineTo(q[j + 6], q[j + 7]); g.closePath(); }
        g.fillStyle = col; g.fill();
      } else if (this.show !== 'dots') {
        for (let j = 0; j < q.length; j += 4) { g.moveTo(q[j], q[j + 1]); g.lineTo(q[j + 2], q[j + 3]); }
        g.strokeStyle = col; g.lineWidth = width; g.stroke();
      } else {
        for (let j = 0; j < q.length; j += 3) g.rect(q[j] - q[j + 2] / 2, q[j + 1] - q[j + 2] / 2, q[j + 2], q[j + 2]);
        g.fillStyle = col; g.fill();
      }
    };
    const paint = (side: number, k: number) => {
      for (let a = 0; a < AGES; a++) for (let l = 0; l < LEVELS; l++) {
        const v = (l + 0.5) / LEVELS;
        // Slow fade to half over the first 80 % of the history, then fast to nothing.
        const f = (a + 0.5) / AGES;
        const age = f < FADE_AT ? 1 - (0.5 * f) / FADE_AT : 0.5 * (1 - (f - FADE_AT) / (1 - FADE_AT));
        alpha = k * age * (scale ? 0.35 + 0.65 * v : 0.15 + 0.85 * v);
        put(bins[(side * AGES + a) * LEVELS + l], scale ? colour(scale, v) : l >= LEVELS - 2 ? c.hot : c.ink, lw);
      }
      // The play head.
      alpha = k;
      put(bins[BUCKETS + side], c.hot, lw * 2, true);
    };
    // The reference circles of latitude on the unit sphere (no level lift), split into the far and the near side.
    const gridSegs: [number[], number[]] = [[], []];
    const labels: [number, number, string][] = [];
    for (const [f, name] of GRID_HZ) {
      const tb = Math.log(f / F_LO) / Math.log(F_HI / F_LO);
      const th = (this.treble === 'n' ? 1 - tb : tb) * Math.PI;
      const cy0 = Math.cos(th), sy0 = Math.sin(th);
      let px = 0, py = 0, pside = -1, best = -Infinity, lx = 0, ly = 0;
      for (let k = 0; k <= GRID_STEPS; k++) {
        const lon = (k / GRID_STEPS) * 2 * Math.PI;
        const x0 = sy0 * Math.sin(lon), z0 = sy0 * Math.cos(lon);
        const x = x0 * cyw + z0 * syw, z = -x0 * syw + z0 * cyw;
        const sx = cx + x * R, sy = cy - (cy0 * ct - z * st) * R;
        const side = cy0 * st + z * ct >= 0 ? 1 : 0;
        if (k > 0 && side === pside) gridSegs[side].push(px, py, sx, sy);
        // its name at the right limb of the near side
        if (side === 1 && x > best) { best = x; lx = sx; ly = sy; }
        px = sx; py = sy; pside = side;
      }
      if (best > -Infinity) labels.push([lx, ly, name]);
    }
    const grid = (q: number[], a: number) => {
      if (!q.length) return;
      if (gl) { t.clear(); for (let j = 0; j < q.length; j += 4) t.line(q[j], q[j + 1], q[j + 2], q[j + 3], lw); gl.fill(t, c.grid, a); return; }
      if (!g) return;
      g.globalAlpha = a; g.beginPath();
      for (let j = 0; j < q.length; j += 4) { g.moveTo(q[j], q[j + 1]); g.lineTo(q[j + 2], q[j + 3]); }
      g.strokeStyle = c.grid; g.lineWidth = lw; g.stroke();
    };
    grid(gridSegs[0], 0.35);
    paint(0, 0.22);
    // The body of the sphere, between the far side and the near side: a faint wash of the clear screen (no black
    // disc). The far side is dimmer, so the near side is easy to read on top of it.
    if (gl) {
      gl.fill(t.clear().disc(cx, cy, R * 0.99), body, 0.8);
      gl.fill(t.clear().ring(cx, cy, R * 0.99, 1), c.grid, 0.5);
    } else if (g) {
      g.globalAlpha = 0.8;
      g.fillStyle = body;
      g.beginPath(); g.arc(cx, cy, R * 0.99, 0, 2 * Math.PI); g.fill();
      g.globalAlpha = 0.5; g.strokeStyle = c.grid; g.lineWidth = 1; g.stroke();
    }
    grid(gridSegs[1], 0.9);
    paint(1, 1);
    if (g) g.globalAlpha = 1;
    this.hzLabels(labels, w, h);
  }

  /** The names of the reference circles (100, 500, 1k, 5k, 10k) in the screen's HTML over the canvas (WebGL has no text). */
  private hzEls: HTMLElement[] = [];
  /** Moves the names to their circles. Why: draw calls it each frame; only a moved name is written. */
  private hzLabels(labels: [number, number, string][], w: number, h: number): void {
    const host = this.cv.parentElement;
    if (!host) return;
    while (this.hzEls.length < GRID_HZ.length) {
      const e = document.createElement('span');
      e.className = 'viz-sphere-hz';
      host.append(e);
      this.hzEls.push(e);
    }
    this.hzEls.forEach((e, i) => {
      const l = labels.find((x) => x[2] === GRID_HZ[i][1]);
      const css = l ? `left:${((l[0] / w) * 100).toFixed(1)}%;top:${((l[1] / h) * 100).toFixed(1)}%` : 'display:none';
      if (e.getAttribute('style') !== css) e.setAttribute('style', css);
      if (e.textContent !== GRID_HZ[i][1]) e.textContent = GRID_HZ[i][1];
    });
  }
}
