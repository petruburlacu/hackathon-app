import { describe, expect, it } from "vitest";
import {
  nextMilestone,
  pointsLeft,
  timeLeft,
  turnoutCheer,
  turnoutPercent,
} from "./pulse";

describe("timeLeft", () => {
  it("splits the remaining time", () => {
    const ms = 2 * 86_400_000 + 3 * 3_600_000 + 4 * 60_000 + 5000;
    expect(timeLeft(ms, 0)).toEqual({
      days: 2,
      hours: 3,
      minutes: 4,
      seconds: 5,
    });
  });

  it("never goes negative", () => {
    expect(timeLeft(0, 1000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
});

describe("turnout", () => {
  it("rounds and caps the percentage", () => {
    expect(turnoutPercent(1, 3)).toBe(33);
    expect(turnoutPercent(5, 4)).toBe(100);
    expect(turnoutPercent(0, 0)).toBe(0);
  });

  it("picks the next milestone", () => {
    expect(nextMilestone(0)).toBe(25);
    expect(nextMilestone(25)).toBe(50);
    expect(nextMilestone(99)).toBe(100);
    expect(nextMilestone(100)).toBeNull();
  });

  it("cheers louder as turnout grows", () => {
    expect(turnoutCheer(0)).toMatch(/first/);
    expect(turnoutCheer(80)).toMatch(/Legends/);
  });
});

describe("pointsLeft", () => {
  it("counts what is left of the 15 points", () => {
    expect(pointsLeft([])).toBe(15);
    expect(pointsLeft([5, 2])).toBe(8);
  });
});
