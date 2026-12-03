import { describe, expect, it } from "vitest";
import { clampPan, clampScale, RESET, zoomAt } from "./zoom";

describe("clampScale", () => {
  it("keeps the scale between 1 and 5", () => {
    expect(clampScale(0.2)).toBe(1);
    expect(clampScale(3)).toBe(3);
    expect(clampScale(9)).toBe(5);
  });
});

describe("clampPan", () => {
  it("stops the image being dragged past its edges", () => {
    expect(clampPan({ scale: 2, x: 999, y: -999 }, 100, 50)).toEqual({
      scale: 2,
      x: 50,
      y: -25,
    });
  });

  it("centres the image at scale 1", () => {
    expect(clampPan({ scale: 1, x: 30, y: 30 }, 100, 50)).toEqual({
      scale: 1,
      x: 0,
      y: 0,
    });
  });
});

describe("zoomAt", () => {
  it("zooms around the centre without moving", () => {
    expect(zoomAt(RESET, 2, 0, 0, 100, 100)).toEqual({ scale: 2, x: 0, y: 0 });
  });

  it("keeps the point under the cursor fixed", () => {
    const view = zoomAt(RESET, 2, 20, 10, 100, 100);
    // The image point under the cursor (20) is shown at x + 20 * scale, which is still 20.
    expect(view.x + 20 * view.scale).toBeCloseTo(20);
    expect(view).toEqual({ scale: 2, x: -20, y: -10 });
  });

  it("snaps back to centre when zooming out to 1", () => {
    expect(zoomAt({ scale: 3, x: 40, y: -20 }, 0.5, 10, 10, 100, 100)).toEqual({
      scale: 1,
      x: 0,
      y: 0,
    });
  });
});
