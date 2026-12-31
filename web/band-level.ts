/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The scale of a spectrum band, and the names of the fields as the browser keeps them.
 *
 * Why: arithmetic with no audio and no page, so a test can run it alone. Used by: analysis.ts (the bands of a moment
 * and its loudest level), graphs.ts and cloud.ts (the saved picks), test/check-band-level.mjs.
 */

/** The decibel range of a band (0 … 1 over −96 … −12 decibels). Why: the bands are normalized into 0 … 1. */
export const BAND_FLOOR_DECIBELS = -96, BAND_CEILING_DECIBELS = -12;
/**
 * What a full-scale sine reads on the scale of a band, under 0, in decibels: the Hann window halves its amplitude.
 * Why: CM-6 WATERFALL calls a full-scale sine 0 dBFS (decibels relative to full scale), and the floor and the ceiling are set there.
 */
const FULL_SCALE_OFFSET_DECIBELS = 20 * Math.log10(2);

/** Gives the level of a band, 0 … 1, from its decibels. Why: each face draws the bands on this scale. */
export const bandLevel = (bandDecibels: number): number => {
  const level = (bandDecibels - BAND_FLOOR_DECIBELS) / (BAND_CEILING_DECIBELS - BAND_FLOOR_DECIBELS);
  return level > 1 ? 1 : level > 0 ? level : 0;
};

/**
 * Gives the level of the loudest band on the scale of CM-6, in dBFS, with no limit at the top of the bands' scale.
 * A band at the bottom of its scale (silence too) gives −Infinity: its level is not known, only that it is under any raised floor.
 * Why: the bands stop at −12 decibels (about −6 dBFS), so a ceiling above −6 dBFS marked nothing on CM-10.
 */
export const fullScaleDecibels = (loudestBandDecibels: number): number =>
  (loudestBandDecibels > BAND_FLOOR_DECIBELS ? loudestBandDecibels + FULL_SCALE_OFFSET_DECIBELS : -Infinity);

/** The name of a field in the code for each name that an older page saved. Why: a saved pick must still load after the field got its full name. */
const FIELD_OF_SAVED_NAME: ReadonlyMap<string, string> = new Map([['zcr', 'zeroCrossingRate']]);
/** The saved name for each field whose name in the code is another. Why: the browser keeps the name that it always kept. */
const SAVED_NAME_OF_FIELD: ReadonlyMap<string, string> = new Map([...FIELD_OF_SAVED_NAME].map(([savedName, field]) => [field, savedName]));

/** Gives the field that a saved name means (the name itself when it did not change). Why: graphs.ts and cloud.ts read the saved picks. */
export const fieldOfSavedName = <Name>(savedName: Name): Name | string => (typeof savedName === 'string' ? FIELD_OF_SAVED_NAME.get(savedName) ?? savedName : savedName);
/** Gives the name that the browser keeps for a field. Why: graphs.ts and cloud.ts write the saved picks. */
export const savedNameOfField = (field: string): string => SAVED_NAME_OF_FIELD.get(field) ?? field;
