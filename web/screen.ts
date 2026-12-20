/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The screen of a visualizer module: the theme's colours, the canvas size and the screen's HTML (HyperText Markup Language).
 *
 * Why: each face draws on the same kind of screen. Used by: analysis.ts (it re-exports them).
 */

/**
 * The screen colours of the theme (--viz-*: visualizers.css and css/themes/<theme>.css).
 *
 * `bg` (the background) is the colour of the middle of the face, for a shape that hides what is behind it. key is the body class that
 * the colours were read for. (The keys stay short: the minifier keeps object keys, and this file loads at launch.)
 */
export interface Ink { bg: string; ink: string; hot: string; grid: string; bezel: string; key: string }
/** The colours read last. Why: theme reads the CSS (Cascading Style Sheets) again only when the theme changes. */
let ink: Ink | null = null;
/** Gives the screen colours of the current theme. Why: each face reads them at the start of each frame. */
export function theme(element: Element): Ink {
  const key = document.body.className;
  if (ink?.key === key) return ink;
  const style = getComputedStyle(element);
  const themeValue = (propertyName: string, fallback: string) => style.getPropertyValue(propertyName).trim() || fallback;
  ink = { key, bg: themeValue('--viz-screen', 'rgba(255, 255, 255, 0.04)'), ink: themeValue('--viz-screen-ink', '#ffffff'), hot: themeValue('--viz-screen-hot', '#ff4834'), grid: themeValue('--viz-screen-grid', 'rgba(236, 230, 214, 0.2)'), bezel: themeValue('--viz-bezel', '#0b0c0e') };
  return ink;
}

/** The CSS box of each canvas. Why: screen sizes the canvas from it. */
const boxes = new WeakMap<Element, [number, number]>();
/** The one ResizeObserver of all the screens. Why: it fills `boxes`. */
let sizer: ResizeObserver | null = null;
/**
 * Gives the CSS box of a canvas, as the ResizeObserver last gave it.
 *
 * Why: a read of clientWidth in a frame made the page do a layout (3 seconds in 10 seconds, with the console's other writes).
 */
function box(canvas: HTMLCanvasElement): [number, number] {
  let size = boxes.get(canvas);
  if (size) return size;
  sizer ??= new ResizeObserver((entries) => entries.forEach((entry) => boxes.set(entry.target, [entry.contentRect.width, entry.contentRect.height])));
  sizer.observe(canvas);
  size = [0, 0];
  boxes.set(canvas, size);
  return size;
}

/** Gives the HTML of a module's screen: the canvas `id`, behind the meter glass. Why: each face puts it in its body. */
export const screenHtml = (id: string) => `<div class="wbs-mod-meter viz-screen"><canvas data-viz="${id}" role="img"></canvas></div>`;

/**
 * Gives the size in device pixels (at most 2×) of a canvas's box, or null when it has no size. It makes no context.
 *
 * Why: a WebGL face (src/views/xtm/lib/gl-batch.ts) needs the size, and a canvas can have only one kind of context.
 */
export function screenSize(canvas: HTMLCanvasElement): [number, number] | null {
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  const [boxWidth, boxHeight] = box(canvas);
  const width = Math.round(boxWidth * pixelRatio), height = Math.round(boxHeight * pixelRatio);
  return width && height ? [width, height] : null;
}

/**
 * Sizes a canvas to its box (device pixels, at most 2×) and gives its context, cleared, or null when it has no size.
 *
 * Why: each face calls it at the start of its draw. The screen's face is the canvas's CSS background (visualizers.css).
 */
export function screen(canvas: HTMLCanvasElement, colours: Ink): { g: CanvasRenderingContext2D; w: number; h: number } | null {
  const size = screenSize(canvas);
  if (!size) return null;
  const [width, height] = size;
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.globalAlpha = 1;
  context.clearRect(0, 0, width, height);
  return { g: context, w: width, h: height };
}
