import { describe, expect, it } from "vitest";
import { prizeStandings, type Ballot } from "./prizeStandings";

function ballot(voterId: string, picks: string[]): Ballot[] {
  return picks.map((submissionId, i) => ({
    voterId,
    submissionId,
    points: 5 - i,
  }));
}

function pointsOf(standings: ReturnType<typeof prizeStandings>) {
  return Object.fromEntries(
    standings.map((row) => [row.submissionId, row.prizePoints]),
  );
}

describe("prizeStandings", () => {
  it("moves every choice up one place when the 1st choice is ineligible", () => {
    const result = prizeStandings(
      ballot("v1", ["X", "A", "B", "C", "D"]),
      new Set(["X"]),
    );
    expect(pointsOf(result)).toEqual({ A: 5, B: 4, C: 3, D: 2 });
  });

  it("only lifts the choices ranked below an ineligible one", () => {
    const result = prizeStandings(
      ballot("v1", ["A", "B", "X", "C", "D"]),
      new Set(["X"]),
    );
    expect(pointsOf(result)).toEqual({ A: 5, B: 4, C: 3, D: 2 });
  });

  it("lifts by one place per ineligible choice above it", () => {
    const result = prizeStandings(
      ballot("v1", ["X", "A", "Y", "B", "C"]),
      new Set(["X", "Y"]),
    );
    expect(pointsOf(result)).toEqual({ A: 5, B: 4, C: 3 });
  });

  it("orders each ballot by points, not by row order", () => {
    const rows: Ballot[] = [
      { voterId: "v1", submissionId: "B", points: 3 },
      { voterId: "v1", submissionId: "X", points: 5 },
      { voterId: "v1", submissionId: "A", points: 4 },
    ];
    expect(pointsOf(prizeStandings(rows, new Set(["X"])))).toEqual({
      A: 5,
      B: 4,
    });
  });

  it("handles ballots with fewer than five picks", () => {
    const result = prizeStandings(ballot("v1", ["X", "A"]), new Set(["X"]));
    expect(pointsOf(result)).toEqual({ A: 5 });
  });

  it("gives nothing for a ballot whose only pick is ineligible", () => {
    expect(prizeStandings(ballot("v1", ["X"]), new Set(["X"]))).toEqual([]);
  });

  it("sums across voters and ranks by recounted points", () => {
    const rows = [
      ...ballot("v1", ["X", "A", "B"]),
      ...ballot("v2", ["B", "A"]),
      ...ballot("v3", ["A", "X", "C"]),
    ];
    const result = prizeStandings(rows, new Set(["X"]));
    expect(result.map((r) => [r.submissionId, r.prizePoints, r.rank])).toEqual([
      ["A", 14, 1],
      ["B", 9, 2],
      ["C", 4, 3],
    ]);
  });

  it("matches the raw totals when nothing is ineligible", () => {
    const rows = [...ballot("v1", ["A", "B"]), ...ballot("v2", ["B", "A"])];
    expect(pointsOf(prizeStandings(rows, new Set()))).toEqual({ A: 9, B: 9 });
  });

  it("gives tied totals the same rank without breaking the tie", () => {
    const rows = [
      ...ballot("v1", ["X", "A", "B", "C"]),
      ...ballot("v2", ["A", "C", "B"]),
    ];
    const result = prizeStandings(rows, new Set(["X"]));
    expect(result.map((r) => [r.submissionId, r.prizePoints, r.rank])).toEqual([
      ["A", 10, 1],
      ["B", 7, 2],
      ["C", 7, 2],
    ]);
  });
});
