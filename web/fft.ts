/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The FFT (Fast Fourier Transform) of the visualizers.
 *
 * Why: the FFT is a math job, separate from the analysis that uses it. Used by: analysis.ts (it re-exports it).
 */

/** Calculates a radix-2 FFT in place (the real and the imaginary parts have the same length, a power of two). Why: the analysis needs the spectrum of each moment. */
export function fft(real: Float32Array, imaginary: Float32Array): void {
  const length = real.length;
  for (let index = 1, swapIndex = 0; index < length; index++) {
    let bit = length >> 1;
    for (; swapIndex & bit; bit >>= 1) swapIndex ^= bit;
    swapIndex ^= bit;
    if (index < swapIndex) { [real[index], real[swapIndex]] = [real[swapIndex], real[index]]; [imaginary[index], imaginary[swapIndex]] = [imaginary[swapIndex], imaginary[index]]; }
  }
  for (let size = 2; size <= length; size <<= 1) {
    const angle = (-2 * Math.PI) / size, stepReal = Math.cos(angle), stepImaginary = Math.sin(angle);
    for (let blockStart = 0; blockStart < length; blockStart += size) {
      let twiddleReal = 1, twiddleImaginary = 0;
      for (let offset = 0; offset < size / 2; offset++) {
        const upper = blockStart + offset, lower = upper + size / 2;
        const productReal = real[lower] * twiddleReal - imaginary[lower] * twiddleImaginary, productImaginary = real[lower] * twiddleImaginary + imaginary[lower] * twiddleReal;
        real[lower] = real[upper] - productReal; imaginary[lower] = imaginary[upper] - productImaginary; real[upper] += productReal; imaginary[upper] += productImaginary;
        const nextReal = twiddleReal * stepReal - twiddleImaginary * stepImaginary; twiddleImaginary = twiddleReal * stepImaginary + twiddleImaginary * stepReal; twiddleReal = nextReal;
      }
    }
  }
}
