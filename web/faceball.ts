/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * CM-10 4D FACE BALL (VISUALIZER.4D-FaceBall, from VISUALIZER.Like.audio's FaceBall4D and its solid.mjs).
 *
 * It draws the 3D cloud (across BRIGHT, up LOUD, in depth NOISY) in a truncated icosahedron. The fourth dimension is
 * a pull: each moment moves to the face of its loudest pitch class, as far as the sound is tonal. The twelve pentagons
 * are the twelve pitch classes, round the circle of fifths. A tonal passage collects on the faces of its key. Noise
 * stays in the middle. Drag to turn it.
 *
 * The code makes the solid (no table), as solid.mjs does: it truncates a regular icosahedron (each of its 12 vertices
 * becomes a pentagon, each of its 30 edges gives two vertices: 60). The edges are the pairs at the shortest distance
 * (90). V − E + F = 60 − 90 + 32 = 2.
 * Why: one file for each module. Used by: index.ts, the XTM (Ward-Beck XTM console) src/modules/faceball.ts (for SCANALYZERS).
 */
import { live, RECENT, theme, screen, projectPoint, orbit, PITCHES, screenHtml, NOTE_COLOURS, TONAL_COLOUR_THRESHOLD, tonalPull } from './analysis';
import { module } from '../../src/modules/wbs-module';
import { ABOVE_CEILING_COLOUR, isAboveCeiling, isBelowFloor, levelWindow, resetLevelWindow, SCALE_BOTTOM_DECIBELS, SCALE_TOP_DECIBELS } from '../../src/modules/level-window';

/**
 * The scale of a moment's bands (analysis.ts): 0 … 1 is −96 … −12 decibels, about 6 decibels under the scale of CM-6
 * WATERFALL, where a full-scale sine is 0 (dBFS, decibels relative to full scale).
 */
const BAND_BOTTOM_DECIBELS = -96, BAND_SPAN_DECIBELS = 84, FULL_SCALE_OFFSET_DECIBELS = 20 * Math.log10(2);
/**
 * Gives the level of a moment's loudest band on the scale of CM-6, in dBFS. Why: the floor and the ceiling are set there.
 * The bands stop at −12, so this stops at about −6: a ceiling above −6 highlights nothing on CM-10.
 */
const loudestDecibels = (bands: Float32Array): number => {
  const highest = bands.reduce((loudest, level) => Math.max(loudest, level), 0);
  // Every band at the bottom of its scale (silence too): the level is not known, only that it is under any raised floor.
  return highest > 0 ? BAND_BOTTOM_DECIBELS + highest * BAND_SPAN_DECIBELS + FULL_SCALE_OFFSET_DECIBELS : -Infinity;
};
/** Names the lines of the level window that are moved, or gives nothing. Why: a floor set on CM-6 hides points here too. */
const levelWords = (): string => {
  const { floor, ceiling } = levelWindow();
  return [floor > SCALE_BOTTOM_DECIBELS ? `FLOOR ${floor}` : '', ceiling < SCALE_TOP_DECIBELS ? `CEILING ${ceiling}` : ''].filter(Boolean).join(' · ');
};
/** A 3D (three-dimensional) vector. */
type Vector3 = [number, number, number];
/** The golden ratio. Why: the vertices of an icosahedron use it. */
const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
/** Gives first − second. */
const subtract = (first: Vector3, second: Vector3): Vector3 => [first[0] - second[0], first[1] - second[1], first[2] - second[2]];
/** Gives the squared distance from first to second. */
const squaredDistance = (first: Vector3, second: Vector3) => { const difference = subtract(first, second); return difference[0] * difference[0] + difference[1] * difference[1] + difference[2] * difference[2]; };
/** Gives the vector with the length 1. */
const normalize = (vector: Vector3): Vector3 => { const length = Math.hypot(...vector) || 1; return [vector[0] / length, vector[1] / length, vector[2] / length]; };

/** Makes the truncated icosahedron: its 60 vertices, its 90 edges and its 12 pentagon centres in circle-of-fifths order. Why: SOLID is made once from it. */
function solid(): { vertices: Vector3[]; edges: [number, number][]; pentagons: Vector3[] } {
  const icosahedron: Vector3[] = [];
  for (const firstSign of [1, -1]) for (const secondSign of [1, -1]) icosahedron.push([0, firstSign, secondSign * GOLDEN_RATIO], [firstSign, secondSign * GOLDEN_RATIO, 0], [secondSign * GOLDEN_RATIO, 0, firstSign]);
  const vertices: Vector3[] = [];
  for (let firstIndex = 0; firstIndex < 12; firstIndex++) for (let secondIndex = firstIndex + 1; secondIndex < 12; secondIndex++) {
    if (Math.abs(squaredDistance(icosahedron[firstIndex], icosahedron[secondIndex]) - 4) > 1e-9) continue; // An icosahedron edge (length 2).
    const first = icosahedron[firstIndex], second = icosahedron[secondIndex];
    vertices.push([first[0] + (second[0] - first[0]) / 3, first[1] + (second[1] - first[1]) / 3, first[2] + (second[2] - first[2]) / 3],
      [first[0] + (2 * (second[0] - first[0])) / 3, first[1] + (2 * (second[1] - first[1])) / 3, first[2] + (2 * (second[2] - first[2])) / 3]);
  }
  const radius = Math.hypot(...vertices[0]);
  const unitVertices = vertices.map((vertex) => [vertex[0] / radius, vertex[1] / radius, vertex[2] / radius] as Vector3);
  const edgeSquared = squaredDistance(unitVertices[0], unitVertices.reduce((nearest, vertex, vertexIndex) => (vertexIndex && squaredDistance(unitVertices[0], vertex) < squaredDistance(unitVertices[0], nearest) ? vertex : nearest), unitVertices[1]));
  const edges: [number, number][] = [];
  for (let firstIndex = 0; firstIndex < unitVertices.length; firstIndex++) for (let secondIndex = firstIndex + 1; secondIndex < unitVertices.length; secondIndex++) if (Math.abs(squaredDistance(unitVertices[firstIndex], unitVertices[secondIndex]) - edgeSquared) < 1e-6) edges.push([firstIndex, secondIndex]);
  // The pentagons in circle-of-fifths order: start at the top, then each next is the nearest neighbour not used.
  const centres = icosahedron.map(normalize);
  const order: Vector3[] = [centres.reduce((highest, centre) => (centre[1] > highest[1] ? centre : highest))];
  while (order.length < 12) {
    const last = order[order.length - 1];
    order.push(centres.filter((centre) => !order.includes(centre)).reduce((nearest, centre) => (squaredDistance(last, centre) < squaredDistance(last, nearest) ? centre : nearest)));
  }
  return { vertices: unitVertices, edges, pentagons: order };
}
/** The solid, made once. Why: each frame draws it. */
const SOLID = solid();
/** The pentagon of each pitch class (C, G, D, A … round the fifths). Why: each moment moves to the pentagon of its pitch class. */
const FACE_OF = Array.from({ length: 12 }, (_, pitchClass) => SOLID.pentagons[(pitchClass * 7) % 12]);
/** The five corners of each pitch class's pentagon, in order round it. Why: a held note fills its face. */
const RIM_OF = FACE_OF.map((face) => {
  const five = SOLID.vertices.map((vertex, vertexIndex) => [squaredDistance(vertex, face), vertexIndex] as [number, number]).sort((first, second) => first[0] - second[0]).slice(0, 5).map(([, vertexIndex]) => vertexIndex);
  // order them round the centre: angles in the plane of the face
  const firstAxis = normalize(subtract(SOLID.vertices[five[0]], face)), secondAxis = normalize([face[1] * firstAxis[2] - face[2] * firstAxis[1], face[2] * firstAxis[0] - face[0] * firstAxis[2], face[0] * firstAxis[1] - face[1] * firstAxis[0]]);
  const angleOf = (vertexIndex: number) => { const offset = subtract(SOLID.vertices[vertexIndex], face); return Math.atan2(offset[0] * secondAxis[0] + offset[1] * secondAxis[1] + offset[2] * secondAxis[2], offset[0] * firstAxis[0] + offset[1] * firstAxis[1] + offset[2] * firstAxis[2]); };
  return five.sort((first, second) => angleOf(first) - angleOf(second));
});
/** How long a note must hold to light its face fully, and how long the light takes to go, in seconds. */
const LIGHT_UP_SECONDS = 1.5, FADE_OUT_SECONDS = 2;
/**
 * The faces grow with use (user, 2026-12-20: "every 10 counts should enlarge the face size proportionally to the rest
 * of the notes up to a scale factor of 2X being the largest"): each note that starts counts one for its pitch class,
 * each ten counts is one step, and the face with the most steps is twice its size, the others in proportion.
 */
const COUNTS_PER_STEP = 10, LARGEST_SCALE = 2;
/** How many counts a note's bucket loses each second: a step (ten counts) empties in forty seconds. */
const COUNT_LEAK_PER_SECOND = 0.25;
/**
 * A commonly used note (at least this share of the most used note's steps) shows through the ball from the far side
 * (user, 2026-12-20: "if it is a commonly used note it should show when on the iser side... it's translucent after all").
 */
const COMMON_SHARE = 0.5;
/**
 * The path of a jump from one note to the next lights up along the lines of the ball (user, 2026-12-22: "in the CM-10 I would like the transition
 * lines to glow, so if a song goes from note to note and transitions big, the path it got there should light up along the soccer ball lines").
 * The path is the shortest run of edges from the first note's pentagon to the second's; it fades in this many seconds.
 */
const PATH_GLOW_SECONDS = 2.5;
/** The edges at each vertex: the other end and the edge's number. Why: the path search walks them. */
const NEIGHBOURS: [number, number][][] = SOLID.vertices.map(() => []);
SOLID.edges.forEach(([first, second], edgeIndex) => { NEIGHBOURS[first].push([second, edgeIndex]); NEIGHBOURS[second].push([first, edgeIndex]); });
/** Gives the edge numbers of the shortest run from the corners of `from`'s pentagon to a corner of `to`'s, in order. */
function pathBetween(from: number, to: number): number[] {
  const goal = new Set(RIM_OF[to]);
  const reached = new Map<number, { before: number; edge: number }>();
  const queue: number[] = [];
  for (const corner of RIM_OF[from]) { reached.set(corner, { before: -1, edge: -1 }); queue.push(corner); }
  for (let head = 0; head < queue.length; head++) {
    const vertex = queue[head];
    if (goal.has(vertex)) {
      const edges: number[] = [];
      for (let step = vertex; reached.get(step)!.before >= 0; step = reached.get(step)!.before) edges.unshift(reached.get(step)!.edge);
      return edges;
    }
    for (const [other, edge] of NEIGHBOURS[vertex]) if (!reached.has(other)) { reached.set(other, { before: vertex, edge }); queue.push(other); }
  }
  return [];
}
/** How hard a note must hold (0 … 1) to count as started. */
const ONSET_HOLD = 0.2;

/** Gives the face of CM-10 4D FACE BALL (docs/MODULE-CONTRACT.md): its screen. Why: index.ts and SCANALYZERS put it in their racks. */
export const faceBallFace = (): string =>
  module({ model: 'CM-10', does: '4D FACE BALL', className: 'viz-mod', attributes: { 'data-rack-units': 3, 'data-viz-mod': '4d' }, body: screenHtml('4d') });

/** Draws CM-10 on its canvas while it shows. Why: one object for each face ball on the page. */
export class FaceBall {
  private cameraOrbit;
  private last = 0;
  /** How lit each pitch class's face is, 0 … 1: it grows while its note holds and fades when it stops. */
  private lit = new Array<number>(12).fill(0);
  /** How many notes of each pitch class have started. */
  private counts = new Array<number>(12).fill(0);
  /** The pitch class held in the last frame, or −1. Why: a note counts once, when it starts. */
  private lastHeld = -1;
  /** The last note that started, to draw the jump from it to the next. */
  private lastNote = -1;
  /** The jumps still glowing: their edges in order, the two note colours, and how much light is left (1 … 0). */
  private glows: { edges: number[]; from: number; to: number; life: number }[] = [];

  /** Connects the drag and registers the draw. Why: the rack makes one for each canvas. */
  constructor(private canvas: HTMLCanvasElement) {
    this.cameraOrbit = orbit(canvas);
    canvas.title = 'The 3D cloud in a ball of 32 faces: each moment pulled to the pentagon of its loudest pitch class (round the circle of fifths), as hard as the sound is tonal; a held note lights its face, which fades when it stops. The floor of CM-6 hides quiet moments, and a ring marks a moment above its ceiling (CM-10 reads up to −6 dBFS). Drag to turn it; double click to clear the floor and the ceiling';
    canvas.addEventListener('dblclick', () => resetLevelWindow());
    live.watch(canvas, (now) => this.draw(now));
  }

  /** Draws the solid, the names of the near pentagons and the last 10 seconds of moments. Why: the analysis loop calls it for each frame. */
  private draw(now: number): void {
    const elapsedSeconds = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.cameraOrbit.tick(elapsedSeconds);
    this.last = now;
    const colours = theme(this.canvas);
    const sized = screen(this.canvas, colours);
    if (!sized) return;
    const { g: context, w: width, h: height } = sized;
    const ballScale = Math.min(width, height) * 0.4, centreHorizontal = width / 2, centreVertical = height / 2;
    const project = (point: Vector3) => projectPoint(point[0], point[1], point[2], this.cameraOrbit.yaw, this.cameraOrbit.pitch, centreHorizontal, centreVertical, ballScale);
    const projected = SOLID.vertices.map(project);
    // A held note lights its face (user, 2026-12-17: "when the note happens for a long time and then it fades out … so
    // the face lights up with the note"): the face of the newest moment's pitch class grows as long as it is tonal,
    // the others fade.
    const recentMoments = live.moments, newest = recentMoments[recentMoments.length - 1];
    // A moment below the floor (CM-6's scale) is not there: it lights no face, counts no note and draws no point.
    const heard = !!newest?.live && !isBelowFloor(loudestDecibels(newest.bands));
    const heldPitchClass = heard ? newest.pc : -1, hold = heard ? Math.min(1, Math.max(0, (newest.clarity - 1 / 12) / 0.35)) : 0;
    for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
      this.lit[pitchClass] = pitchClass === heldPitchClass && hold > 0 ? Math.min(hold, this.lit[pitchClass] + elapsedSeconds / LIGHT_UP_SECONDS) : Math.max(0, this.lit[pitchClass] - elapsedSeconds / FADE_OUT_SECONDS);
    }
    const started = hold > ONSET_HOLD ? heldPitchClass : -1;
    if (started >= 0 && started !== this.lastHeld) {
      this.counts[started]++;
      if (this.lastNote >= 0 && this.lastNote !== started) this.glows.push({ edges: pathBetween(this.lastNote, started), from: this.lastNote, to: started, life: 1 });
      this.lastNote = started;
    }
    this.lastHeld = started;
    // the counts empty as time goes (user, 2026-12-22: "the counter needs to also empty the bucket as well so the
    // highlighted note shrinks as the time goes"): each count leaks away, so a face that is not played shrinks
    for (let pitchClass = 0; pitchClass < 12; pitchClass++) this.counts[pitchClass] = Math.max(0, this.counts[pitchClass]! - elapsedSeconds * COUNT_LEAK_PER_SECOND);
    // each pitch class's share of the most used one, in steps of ten counts, smooth so that it grows and shrinks (0 … 1)
    const steps = this.counts.map((count) => count / COUNTS_PER_STEP), mostSteps = Math.max(...steps);
    const usage = steps.map((step) => (mostSteps ? step / mostSteps : 0));
    const sizeOf = (pitchClass: number) => 1 + (LARGEST_SCALE - 1) * usage[pitchClass];
    // the far faces first, so that the near ones cover them
    const byDepth = RIM_OF.map((_, pitchClass) => pitchClass).sort((first, second) => project(FACE_OF[first])[2] - project(FACE_OF[second])[2]);
    byDepth.forEach((pitchClass) => {
      const rim = RIM_OF[pitchClass], light = this.lit[pitchClass], used = usage[pitchClass];
      if (light < 0.01 && used <= 0) return;
      const [faceHorizontal, faceVertical, depth] = project(FACE_OF[pitchClass]);
      // it shows up more and it grows (user, 2026-12-17): brighter, and swollen out from its centre, as it holds;
      // and bigger with use, up to twice its size
      const grow = Math.max(sizeOf(pitchClass), 1 + 0.35 * light);
      const common = used >= COMMON_SHARE;
      const usedAlpha = used * (depth > 0 ? 0.3 : common ? 0.22 : 0.08);
      context.fillStyle = NOTE_COLOURS[pitchClass] ?? colours.hot;
      context.globalAlpha = Math.min(0.85, Math.max(light * (depth > 0 ? 0.8 : common ? 0.45 : 0.3), usedAlpha));
      context.beginPath();
      rim.forEach((vertexIndex, cornerIndex) => { const horizontal = faceHorizontal + (projected[vertexIndex][0] - faceHorizontal) * grow, vertical = faceVertical + (projected[vertexIndex][1] - faceVertical) * grow; if (cornerIndex) context.lineTo(horizontal, vertical); else context.moveTo(horizontal, vertical); });
      context.closePath();
      context.fill();
    });
    context.globalAlpha = 1;
    // The far edges are faint, the near edges are plain.
    for (const near of [false, true]) {
      context.strokeStyle = colours.grid; context.lineWidth = near ? 1.5 : 1; context.globalAlpha = near ? 1 : 0.45;
      context.beginPath();
      for (const [fromVertex, toVertex] of SOLID.edges) {
        if ((projected[fromVertex][2] + projected[toVertex][2] > 0) !== near) continue;
        context.moveTo(projected[fromVertex][0], projected[fromVertex][1]); context.lineTo(projected[toVertex][0], projected[toVertex][1]);
      }
      context.stroke();
    }
    // the paths of the jumps glow along the edges, from the first note's colour to the next's (the far side dimmer)
    this.glows = this.glows.filter((glow) => (glow.life -= elapsedSeconds / PATH_GLOW_SECONDS) > 0).slice(-8);
    context.lineCap = 'round';
    for (const glow of this.glows) {
      const total = Math.max(1, glow.edges.length);
      glow.edges.forEach((edgeIndex, step) => {
        const [fromVertex, toVertex] = SOLID.edges[edgeIndex];
        const near = projected[fromVertex][2] + projected[toVertex][2] > 0;
        // the glow runs ahead along the path as it fades: the first edges go out first
        const strength = Math.max(0, Math.min(1, glow.life * 1.6 - (step / total) * 0.6));
        if (strength <= 0) return;
        const colour = (step + 0.5) / total < 0.5 ? NOTE_COLOURS[glow.from] : NOTE_COLOURS[glow.to];
        context.strokeStyle = colour ?? colours.hot; context.shadowColor = colour ?? colours.hot;
        context.shadowBlur = (near ? 16 : 8) * strength; context.globalAlpha = (near ? 0.95 : 0.5) * strength;
        context.lineWidth = (near ? 4 : 2.5) * (0.6 + 0.6 * strength);
        context.beginPath(); context.moveTo(projected[fromVertex][0], projected[fromVertex][1]); context.lineTo(projected[toVertex][0], projected[toVertex][1]); context.stroke();
      });
    }
    context.shadowBlur = 0; context.globalAlpha = 1;
    // Name the near pentagons, each in its own pitch-class colour.
    context.textAlign = 'center'; context.textBaseline = 'middle';
    context.font = `700 ${Math.round(width / 24)}px ui-monospace, monospace`;
    FACE_OF.forEach((face, pitchClass) => {
      const point = project(face), light = this.lit[pitchClass], common = usage[pitchClass] >= COMMON_SHARE;
      // a far name shows only for a commonly used note, dimmer, through the translucent ball
      const far = point[2] <= 0.1;
      if (far && !common) return;
      // a lit face's name grows and brightens with it, and with use as its face does
      context.font = `700 ${Math.round((width / 24) * Math.max(sizeOf(pitchClass), 1 + 0.6 * light))}px ui-monospace, monospace`;
      context.globalAlpha = far ? 0.5 : light > 0.05 ? 1 : 0.72;
      context.fillStyle = NOTE_COLOURS[pitchClass] ?? (light > 0.05 ? colours.ink : colours.grid);
      context.fillText(PITCHES[pitchClass], point[0], point[1]);
    });
    context.globalAlpha = 1;
    const moments = live.moments, offset = Math.max(0, moments.length - RECENT), momentCount = moments.length - offset;
    const points: [number, number, number, number, number, number, boolean][] = [];
    for (let momentIndex = 0; momentIndex < momentCount; momentIndex++) {
      const moment = moments[offset + momentIndex];
      if (!moment.live) continue;
      const loudest = loudestDecibels(moment.bands);
      if (isBelowFloor(loudest)) continue;
      const free: Vector3 = [(moment.bright * 2 - 1) * 0.5, (moment.level * 2 - 1) * 0.5, (moment.noisy * 2 - 1) * 0.5];
      const face = FACE_OF[moment.pc];
      // Put it on its face, a little scattered by its position in the cube.
      const seat: Vector3 = normalize([face[0] + free[0] * 0.3, face[1] + free[1] * 0.3, face[2] + free[2] * 0.3]).map((coordinate) => coordinate * 0.95) as Vector3;
      const pull = tonalPull(moment);
      const point = project([free[0] + (seat[0] - free[0]) * pull, free[1] + (seat[1] - free[1]) * pull, free[2] + (seat[2] - free[2]) * pull]);
      points.push([point[0], point[1], point[2], (momentCount - 1 - momentIndex) / momentCount, moment.pc, pull, isAboveCeiling(loudest)]);
    }
    points.sort((first, second) => first[2] - second[2]);
    const pointSize = Math.max(1.5, width / 140);
    for (const [horizontal, vertical, depth, age, pitchClass, pull, aboveCeiling] of points) {
      const nearness = (1 - age) * (0.55 + 0.45 * (depth + 1) / 2);
      context.globalAlpha = 0.12 + 0.88 * nearness * nearness;
      context.fillStyle = aboveCeiling ? ABOVE_CEILING_COLOUR : pull > TONAL_COLOUR_THRESHOLD ? (NOTE_COLOURS[pitchClass] ?? colours.ink) : (age < 0.02 ? colours.hot : colours.ink);
      const size = pointSize * (0.6 + 0.8 * (1 - age)) * (age < 0.02 ? 1.25 : 1);
      context.fillRect(horizontal - size / 2, vertical - size / 2, size, size);
      // The ring tells a highlighted point from an E point, whose note colour is nearly the highlight's cyan.
      if (aboveCeiling) { context.strokeStyle = ABOVE_CEILING_COLOUR; context.lineWidth = 1; context.strokeRect(horizontal - size, vertical - size, 2 * size, 2 * size); }
    }
    context.globalAlpha = 1;
    const moved = levelWords();
    if (!moved) return;
    context.fillStyle = colours.ink; context.textAlign = 'left'; context.textBaseline = 'top';
    context.font = `700 ${Math.round(width / 30)}px ui-monospace, monospace`;
    context.fillText(`${moved} dBFS`, width / 40, width / 40);
  }
}
