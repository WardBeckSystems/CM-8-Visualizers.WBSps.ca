/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The 3D (three-dimensional) view of the visualizers: the projection of a point and the drag that turns the view.
 *
 * Why: CM-9 and CM-10 draw 3D shapes the same way. Used by: analysis.ts (it re-exports them).
 */

/** Turns a 3D point by yaw (about the vertical axis) and pitch (about the horizontal axis) and gives it in perspective: [screen horizontal, screen vertical, depth]. Why: the 3D faces draw with it. */
export function projectPoint(horizontal: number, vertical: number, depth: number, yaw: number, pitch: number, centreHorizontal: number, centreVertical: number, scale: number): [number, number, number] {
  const cosineYaw = Math.cos(yaw), sineYaw = Math.sin(yaw), cosinePitch = Math.cos(pitch), sinePitch = Math.sin(pitch);
  const turnedHorizontal = horizontal * cosineYaw + depth * sineYaw, turnedDepth = -horizontal * sineYaw + depth * cosineYaw;
  const tiltedVertical = vertical * cosinePitch - turnedDepth * sinePitch, tiltedDepth = vertical * sinePitch + turnedDepth * cosinePitch;
  const perspective = 3.2 / (3.2 - tiltedDepth);
  return [centreHorizontal + turnedHorizontal * scale * perspective, centreVertical - tiltedVertical * scale * perspective, tiltedDepth];
}

/** Lets a drag on a screen turn what it shows. When released, it turns slowly by itself. Why: the user turns the 3D faces. */
export function orbit(element: HTMLElement): { yaw: number; pitch: number; tick(elapsedSeconds: number): void } {
  const view = { yaw: 0.6, pitch: 0.35, held: false, tick(elapsedSeconds: number) { if (!this.held) this.yaw += elapsedSeconds * 0.15; } };
  let lastHorizontal = 0, lastVertical = 0;
  element.addEventListener('pointerdown', (pointerEvent) => { view.held = true; lastHorizontal = pointerEvent.clientX; lastVertical = pointerEvent.clientY; element.setPointerCapture(pointerEvent.pointerId); pointerEvent.stopPropagation(); });
  element.addEventListener('pointermove', (pointerEvent) => {
    if (!view.held) return;
    view.yaw += (pointerEvent.clientX - lastHorizontal) * 0.01; view.pitch = Math.max(-1.4, Math.min(1.4, view.pitch + (pointerEvent.clientY - lastVertical) * 0.01));
    lastHorizontal = pointerEvent.clientX; lastVertical = pointerEvent.clientY;
  });
  const release = () => { view.held = false; };
  element.addEventListener('pointerup', release);
  element.addEventListener('pointercancel', release);
  return view;
}
