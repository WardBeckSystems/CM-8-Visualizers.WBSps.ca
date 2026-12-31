/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The SPEED keys of the visualizers: the speeds, their labels and the key group.
 *
 * Why: CM-8, CM-9 and CM-13 have the same SPEED keys. Used by: analysis.ts (it re-exports them).
 */

/**
 * The LONG speed (1/360): one moment for each second, from live.seconds (one degree for each second on the sphere,
 * one point for each second on the graphs).
 *
 * Why: the user asked for SPEED on CM-8, CM-9 and CM-13 (user, 2026-12-06: "high speed LONG TERM CAPTURE AND 1/360
 * SPEED", "ditto this histogram").
 */
export const LONG = 360;
/** The speeds of CM-8 and CM-9: how many times slower than FULL (×4 and ×2 faster, 1/2 and 1/4 slower, LONG). Why: one key for each. */
export const SLOWS = [0.25, 0.5, 1, 2, 4, LONG];
/** The speeds of CM-13: also 1/16 and 1/32. Why: the user asked for them (user, 2026-12-08: "I would like it to be 1/16 and 1/32 speed"). */
export const SPHERE_SLOWS = [0.25, 0.5, 1, 2, 4, 16, 32, LONG];
/** Gives the label of a speed key: ×4, ×2, FULL, 1/2 … Why: the keys show it. */
export const slowLabel = (slowFactor: number) => (slowFactor < 1 ? `\u00d7${1 / slowFactor}` : slowFactor === 1 ? 'FULL' : `1/${slowFactor}`);
/** Gives, in words, how far back a scatter at the speed `slow` goes. Why: the tooltips say it. */
export const spanWords = (slow: number) => (slow === LONG ? 'five minutes, a point a second' : `${Math.round(10 * slow * 10) / 10} s`);
/** Gives the SPEED key group of a scatter (CM-8, CM-9), with `data-viz-slow` on each key. Why: the faces put it in their groups. */
export const speedGroup = () => ({ title: 'SPEED', columns: SLOWS.length, keys: SLOWS.map((slowFactor) => ({ label: slowLabel(slowFactor),
  title: slowFactor === LONG ? 'Long term: a point a second (its mean), the last five minutes' : `The last ${spanWords(slowFactor)}`, attributes: { 'data-viz-slow': String(slowFactor) } as Record<string, string> })) });
