import { describe, expect, it } from "vitest";
import {
  coreTotal,
  formatAverage,
  isScore,
  MAX_CORE_TOTAL,
  rankByAverage,
  summariseScores,
} from "./judging";

describe("isScore", () => {
  it("accepts whole numbers from 1 to 5", () => {
    expect([1, 2, 3, 4, 5].every(isScore)).toBe(true);
  });

  it("rejects anything else", () => {
    expect([0, 6, 2.5, -1, NaN].some(isScore)).toBe(false);
  });
});

describe("coreTotal", () => {
  it("adds the three core criteria, out of 15", () => {
    expect(coreTotal({ viability: 5, collaboration: 4, business: 3 })).toBe(12);
    expect(MAX_CORE_TOTAL).toBe(15);
  });
});

describe("summariseScores", () => {
  it("averages totals and criteria across judges", () => {
    const summary = summariseScores([
      { viability: 5, collaboration: 4, business: 3 },
      { viability: 3, collaboration: 2, business: 5, technical: 4 },
    ]);
    expect(summary).toEqual({
      judgeCount: 2,
      averageTotal: 11,
      averages: { viability: 4, collaboration: 3, business: 4 },
      technicalAverage: 4,
      technicalCount: 1,
    });
  });

  it("leaves the technical score out of the total", () => {
    const summary = summariseScores([
      { viability: 1, collaboration: 1, business: 1, technical: 5 },
    ]);
    expect(summary.averageTotal).toBe(3);
  });

  it("returns nulls when nobody has scored", () => {
    expect(summariseScores([])).toEqual({
      judgeCount: 0,
      averageTotal: null,
      averages: null,
      technicalAverage: null,
      technicalCount: 0,
    });
  });
});

describe("rankByAverage", () => {
  const row = (title: string, averageTotal: number | null) => ({
    title,
    summary: { ...summariseScores([]), averageTotal },
  });

  it("puts the highest average first and unscored last", () => {
    const ranked = rankByAverage([row("A", 9), row("B", null), row("C", 12)]);
    expect(ranked.map((r) => r.title)).toEqual(["C", "A", "B"]);
  });

  it("breaks ties by title", () => {
    const ranked = rankByAverage([row("Zeta", 10), row("alpha", 10)]);
    expect(ranked.map((r) => r.title)).toEqual(["alpha", "Zeta"]);
  });
});

describe("formatAverage", () => {
  it("shows one decimal place, or a dash when empty", () => {
    expect(formatAverage(11.333)).toBe("11.3");
    expect(formatAverage(null)).toBe("–");
  });
});
