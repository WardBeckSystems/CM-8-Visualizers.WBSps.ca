/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The 3D view of the visualizers: the projection of a point and the drag that turns the view.
 *
 * Why: CM-9 and CM-10 draw 3D shapes the same way. Used by: analysis.ts (it re-exports them).
 */

/** Turns a 3D point by yaw (about y) and pitch (about x) and gives it in perspective: [sx, sy, depth]. Why: the 3D faces draw with it. */
export function view3(x: number, y: number, z: number, yaw: number, pitch: number, cx: number, cy: number, s: number): [number, number, number] {
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
  const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
  const k = 3.2 / (3.2 - z2);
  return [cx + x1 * s * k, cy - y1 * s * k, z2];
}

/** Lets a drag on a screen turn what it shows. When released, it turns slowly by itself. Why: the user turns the 3D faces. */
export function orbit(el: HTMLElement): { yaw: number; pitch: number; tick(dt: number): void } {
  const o = { yaw: 0.6, pitch: 0.35, held: false, tick(dt: number) { if (!this.held) this.yaw += dt * 0.15; } };
  let x0 = 0, y0 = 0;
  el.addEventListener('pointerdown', (e) => { o.held = true; x0 = e.clientX; y0 = e.clientY; el.setPointerCapture(e.pointerId); e.stopPropagation(); });
  el.addEventListener('pointermove', (e) => {
    if (!o.held) return;
    o.yaw += (e.clientX - x0) * 0.01; o.pitch = Math.max(-1.4, Math.min(1.4, o.pitch + (e.clientY - y0) * 0.01));
    x0 = e.clientX; y0 = e.clientY;
  });
  const up = () => { o.held = false; };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return o;
}
