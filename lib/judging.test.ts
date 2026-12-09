import { describe, expect, it } from "vitest";
import {
  coreTotal,
  finalScore,
  formatAverage,
  isCheckKey,
  isDeduction,
  isScore,
  judgeNav,
  judgeOrder,
  judgesChoiceWinner,
  MAX_CORE_TOTAL,
  rankByAverage,
  sectionDeduction,
  sharedRanks,
  summariseScores,
  totalDeduction,
} from "./judging";

const core = { viability: 5, collaboration: 4, business: 3 };

describe("isScore", () => {
  it("accepts whole numbers from 1 to 5", () => {
    expect([1, 2, 3, 4, 5].every(isScore)).toBe(true);
  });

  it("rejects anything else", () => {
    expect([0, 6, 2.5, -1, NaN].some(isScore)).toBe(false);
  });
});

describe("isDeduction", () => {
  it("accepts the concern levels only", () => {
    expect([0, 1, 2].every(isDeduction)).toBe(true);
    expect([3, -1, 0.5].some(isDeduction)).toBe(false);
  });
});

describe("isCheckKey", () => {
  it("knows market and technical checks", () => {
    expect(isCheckKey("buildVsBuy")).toBe(true);
    expect(isCheckKey("originality")).toBe(true);
    expect(isCheckKey("nope")).toBe(false);
  });
});

describe("coreTotal", () => {
  it("adds the three core criteria, out of 15", () => {
    expect(coreTotal(core)).toBe(12);
    expect(MAX_CORE_TOTAL).toBe(15);
  });
});

describe("deductions", () => {
  it("adds concerns within a section", () => {
    const checks = [
      { key: "marketDifferentiation", deduction: 1 },
      { key: "buildVsBuy", deduction: 1 },
    ];
    expect(sectionDeduction(checks, "market")).toBe(2);
    expect(sectionDeduction(checks, "technical")).toBe(0);
  });

  it("caps each section at 3", () => {
    const checks = [
      { key: "cost", deduction: 2 },
      { key: "scalability", deduction: 2 },
      { key: "maintainability", deduction: 2 },
      { key: "buildVsBuy", deduction: 2 },
    ];
    expect(sectionDeduction(checks, "technical")).toBe(3);
    expect(totalDeduction(checks)).toBe(5);
  });

  it("takes deductions off the core total, never below zero", () => {
    expect(
      finalScore({ ...core, checks: [{ key: "cost", deduction: 2 }] }),
    ).toBe(10);
    const worst = { viability: 1, collaboration: 1, business: 1 };
    const many = [
      { key: "cost", deduction: 2 },
      { key: "scalability", deduction: 2 },
      { key: "buildVsBuy", deduction: 2 },
      { key: "strategicWorthiness", deduction: 2 },
    ];
    expect(finalScore({ ...worst, checks: many })).toBe(0);
  });
});

describe("summariseScores", () => {
  it("averages final, core and deductions across judges", () => {
    const summary = summariseScores([
      { ...core },
      {
        viability: 3,
        collaboration: 2,
        business: 5,
        checks: [{ key: "cost", deduction: 2 }],
        technicalJudge: true,
      },
    ]);
    expect(summary).toEqual({
      judgeCount: 2,
      averageFinal: 9,
      averageCore: 11,
      averageDeduction: 2,
      averages: { viability: 4, collaboration: 3, business: 4 },
    });
  });

  it("returns nulls when nobody has scored", () => {
    expect(summariseScores([])).toEqual({
      judgeCount: 0,
      averageFinal: null,
      averageCore: null,
      averageDeduction: null,
      averages: null,
    });
  });
});

describe("rankByAverage", () => {
  const row = (title: string, averageFinal: number | null) => ({
    title,
    summary: { ...summariseScores([]), averageFinal },
  });

  it("puts the highest average first and unscored last", () => {
    const ranked = rankByAverage([
      row("A", 9),
      row("B", null),
      row("C", 12),
      row("D", 0),
    ]);
    expect(ranked.map((r) => r.title)).toEqual(["C", "A", "D", "B"]);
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

describe("judgeOrder", () => {
  const rows = ["a", "b", "c", "d", "e", "f"].map((submissionId) => ({
    submissionId,
  }));

  it("is stable for a judge and keeps every project", () => {
    const first = judgeOrder(rows, "judge-1").map((r) => r.submissionId);
    expect(judgeOrder(rows, "judge-1").map((r) => r.submissionId)).toEqual(
      first,
    );
    expect([...first].sort()).toEqual(["a", "b", "c", "d", "e", "f"]);
  });

  it("differs between judges", () => {
    const orders = new Set(
      ["j1", "j2", "j3", "j4"].map((id) =>
        judgeOrder(rows, id)
          .map((r) => r.submissionId)
          .join(""),
      ),
    );
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe("judgeNav", () => {
  const rows = [
    { submissionId: "a", isMine: false, final: 10 },
    { submissionId: "mine", isMine: true, final: null },
    { submissionId: "b", isMine: false, final: null },
    { submissionId: "c", isMine: false, final: 12 },
    { submissionId: "d", isMine: false, final: null },
  ];

  it("skips the judge's own team and finds neighbours", () => {
    expect(judgeNav(rows, "b")).toEqual({
      position: 2,
      count: 4,
      scored: 2,
      prev: "a",
      next: "c",
      nextUnscored: "d",
    });
  });

  it("wraps round to find the next unscored project", () => {
    expect(judgeNav(rows, "d").nextUnscored).toBe("b");
    expect(judgeNav(rows, "d").next).toBeNull();
  });

  it("returns null when everything is scored", () => {
    const done = rows.map((r) => ({ ...r, final: r.isMine ? null : 9 }));
    expect(judgeNav(done, "a").nextUnscored).toBeNull();
  });
});

describe("summariseScores fairness", () => {
  it("averages technical deductions over technical judges only", () => {
    const twelve = { viability: 4, collaboration: 4, business: 4 };
    const plain = summariseScores([
      { ...twelve },
      { ...twelve },
      {
        ...twelve,
        technicalJudge: true,
        checks: [{ key: "cost", deduction: 2 }],
      },
    ]);
    // core 12, market 0, technical 2 (one technical judge) → 10
    expect(plain.averageFinal).toBe(10);
    expect(plain.averageDeduction).toBe(2);
  });

  it("averages market deductions over every judge who scored", () => {
    const summary = summariseScores([
      {
        viability: 5,
        collaboration: 5,
        business: 5,
        checks: [{ key: "buildVsBuy", deduction: 2 }],
      },
      { viability: 5, collaboration: 5, business: 5 },
    ]);
    expect(summary.averageFinal).toBe(14);
  });
});

describe("sharedRanks", () => {
  it("marks ties and leaves unscored blank", () => {
    expect(sharedRanks([12, 11, 11, 9, null])).toEqual([
      "1",
      "=2",
      "=2",
      "4",
      "–",
    ]);
  });
});

describe("judgesChoiceWinner", () => {
  const row = (submissionId: string, averageFinal: number | null) => ({
    submissionId,
    summary: { ...summariseScores([]), averageFinal },
  });

  it("picks the single highest final average", () => {
    expect(
      judgesChoiceWinner(
        [row("A", 9), row("B", 12), row("C", null)],
        new Set(),
      ),
    ).toEqual({ submissionId: "B" });
  });

  it("skips submissions that are not prize-eligible", () => {
    expect(
      judgesChoiceWinner([row("A", 9), row("B", 12)], new Set(["B"])),
    ).toEqual({ submissionId: "A" });
  });

  it("reports a tie at the top instead of picking one", () => {
    expect(
      judgesChoiceWinner([row("A", 12), row("B", 12), row("C", 9)], new Set()),
    ).toEqual({ tiedAtTop: true });
  });

  it("ignores an ineligible submission when checking for a tie", () => {
    expect(
      judgesChoiceWinner([row("A", 12), row("B", 12)], new Set(["A"])),
    ).toEqual({ submissionId: "B" });
  });

  it("returns null when no eligible submission has been scored", () => {
    expect(
      judgesChoiceWinner([row("A", null), row("B", 12)], new Set(["B"])),
    ).toBeNull();
  });
});
