export const SCORE_VALUES = [1, 2, 3, 4, 5] as const;

export type CoreCriterionKey = "viability" | "collaboration" | "business";
export type CriterionKey = CoreCriterionKey | "technical";

export type Criterion = {
  key: CriterionKey;
  label: string;
  question: string;
  // Index 0 describes a score of 1, index 4 a score of 5.
  levels: readonly [string, string, string, string, string];
};

export const LEVEL_NAMES = [
  "Very Weak",
  "Weak",
  "Moderate",
  "Strong",
  "Excellent",
] as const;

export const CORE_CRITERIA: readonly Criterion[] = [
  {
    key: "viability",
    label: "Viability of PoC",
    question:
      "How well can this idea be built into a working proof of concept within a reasonable timeframe?",
    levels: [
      "Not feasible. Cannot realistically achieve PoC or requires major breakthroughs.",
      "Significant technical risks or unclear deliverables. PoC feasibility questionable.",
      "Some unknowns, assumptions, or dependencies. PoC is possible but with non-trivial risk.",
      "Feasible with minor challenges. Architecture, data flow, or approach is mostly understood.",
      "Clear, realistic pathway to PoC. Technical feasibility is proven or strongly evidenced. Requires no major unknowns.",
    ],
  },
  {
    key: "collaboration",
    label: "Cross-Team Collaboration",
    question:
      "How well does the team demonstrate collaboration across different roles/disciplines?",
    levels: [
      "Little or no collaboration beyond a single role.",
      "Mostly siloed. Collaboration appears minimal.",
      "Some cross-functional engagement but limited.",
      "Good collaboration with small gaps. Clear interaction between different functions.",
      "Strong collaboration across teams. Clear evidence of shared ownership.",
    ],
  },
  {
    key: "business",
    label: "Business Alignment",
    question:
      "Does the idea solve a real customer or internal business problem?",
    levels: [
      "No meaningful business relevance. Doesn't solve a real problem.",
      "Limited alignment. Value or impact unclear.",
      "Something interesting, but business value is less clear or needs validation.",
      "Good alignment with business priorities; meaningful problem being solved.",
      "Directly addresses a problem or a pain point. Clear, high-value impact.",
    ],
  },
];

export const TECHNICAL_CRITERION: Criterion = {
  key: "technical",
  label: "Technical Execution (optional)",
  question:
    "How well is it built? Look at the GitHub repo and the demo. Skip this if it's outside your expertise.",
  levels: [
    "Little working code, or the repo is missing or empty.",
    "Mostly mocked or fragile. Significant gaps in the code.",
    "Partly working or heavily hard-coded. The approach is sound but rough.",
    "Works end to end with minor shortcuts. Code is mostly clear.",
    "Working demo, clean and well-structured code, sensible architecture. Could be extended with confidence.",
  ],
};

export const MAX_CORE_TOTAL = CORE_CRITERIA.length * 5;

export type MarketNoteKey =
  "marketDifferentiation" | "strategicWorthiness" | "buildVsBuy";

export const MARKET_NOTES: readonly {
  key: MarketNoteKey;
  label: string;
  question: string;
}[] = [
  {
    key: "marketDifferentiation",
    label: "Market Differentiation",
    question:
      "Is this idea already implemented by competitors? If yes, can we differentiate?",
  },
  {
    key: "strategicWorthiness",
    label: "Strategic Worthiness",
    question:
      "Is this a space worth entering for us? Does it align with long-term direction?",
  },
  {
    key: "buildVsBuy",
    label: "Build vs. Buy",
    question:
      "Should we build this, or does an existing product already solve it better?",
  },
];

export const MAX_NOTE_LENGTH = 2000;

export function isScore(value: unknown): value is number {
  return (
    Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5
  );
}

export type CoreScores = Record<CoreCriterionKey, number>;

export function coreTotal(scores: CoreScores): number {
  return scores.viability + scores.collaboration + scores.business;
}

export type ScoreRow = CoreScores & { technical?: number };

export type ScoreSummary = {
  judgeCount: number;
  averageTotal: number | null;
  averages: CoreScores | null;
  technicalAverage: number | null;
  technicalCount: number;
};

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function summariseScores(rows: readonly ScoreRow[]): ScoreSummary {
  const technical = rows
    .map((row) => row.technical)
    .filter((value): value is number => value !== undefined);
  return {
    judgeCount: rows.length,
    averageTotal: mean(rows.map(coreTotal)),
    averages:
      rows.length === 0
        ? null
        : {
            viability: mean(rows.map((row) => row.viability))!,
            collaboration: mean(rows.map((row) => row.collaboration))!,
            business: mean(rows.map((row) => row.business))!,
          },
    technicalAverage: mean(technical),
    technicalCount: technical.length,
  };
}

// Unscored submissions sink to the bottom; ties fall back to title so the order is stable.
export function rankByAverage<
  T extends { title: string; summary: ScoreSummary },
>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => {
    const aTotal = a.summary.averageTotal ?? -1;
    const bTotal = b.summary.averageTotal ?? -1;
    if (aTotal !== bTotal) return bTotal - aTotal;
    return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  });
}

export function formatAverage(value: number | null): string {
  return value === null ? "–" : value.toFixed(1);
}
