export const MIN_SCALE = 1;
export const MAX_SCALE = 5;

export type View = { scale: number; x: number; y: number };

export const RESET: View = { scale: 1, x: 0, y: 0 };

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

// Keeps the zoomed image covering the frame: it can't be dragged further than its overflow.
export function clampPan(view: View, width: number, height: number): View {
  const maxX = ((view.scale - 1) * width) / 2;
  const maxY = ((view.scale - 1) * height) / 2;
  return {
    scale: view.scale,
    x: Math.min(maxX, Math.max(-maxX, view.x)),
    y: Math.min(maxY, Math.max(-maxY, view.y)),
  };
}

// Zooms so the point under the cursor (px, py, relative to the frame centre) stays put.
export function zoomAt(
  view: View,
  nextScale: number,
  px: number,
  py: number,
  width: number,
  height: number,
): View {
  const scale = clampScale(nextScale);
  const ratio = scale / view.scale;
  return clampPan(
    {
      scale,
      x: px - (px - view.x) * ratio,
      y: py - (py - view.y) * ratio,
    },
    width,
    height,
  );
}
