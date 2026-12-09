export const SCORE_VALUES = [1, 2, 3, 4, 5] as const;

export type CoreCriterionKey = "viability" | "collaboration" | "business";

export type Criterion = {
  key: CoreCriterionKey;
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
    label: "Viability of the solution",
    question:
      "How well can this idea be built as a working proof of concept within a reasonable timeframe?",
    levels: [
      "Not feasible. Cannot realistically achieve PoC or requires major breakthroughs.",
      "Significant technical risks or unclear deliverables. PoC feasibility questionable.",
      "Some unknowns, assumptions, or dependencies. PoC is possible but with non-trivial risk.",
      "Feasible with minor challenges. Architecture, data flow, or approach is mostly understood.",
      "Clear, delivered PoC. Technical feasibility is proven or strongly evidenced. Requires no major unknowns.",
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

export const MAX_CORE_TOTAL = CORE_CRITERIA.length * 5;

// A judge marks each optional check with how much it worries them.
export const CONCERN_LEVELS = [
  { deduction: 0, label: "No concern" },
  { deduction: 1, label: "Some concern" },
  { deduction: 2, label: "Serious concern" },
] as const;

export function isDeduction(value: unknown): value is number {
  return CONCERN_LEVELS.some((level) => level.deduction === value);
}

export type CheckSectionKey = "market" | "technical";

export type Check = { key: string; label: string; question: string };

export type CheckSection = {
  key: CheckSectionKey;
  label: string;
  intro: string;
  // The most a section can take off one judge's score, however many concerns it has.
  maxDeduction: number;
  checks: readonly Check[];
};

export const ORIGINALITY_CHECK = "originality";

export const CHECK_SECTIONS: readonly CheckSection[] = [
  {
    key: "market",
    label: "Competitor / Market Presence Check",
    intro: "Optional. Take points off where this is lacking.",
    maxDeduction: 3,
    checks: [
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
    ],
  },
  {
    key: "technical",
    label: "Technical Check",
    intro:
      "Optional, for technical judges only. Look at the GitHub repo. Take points off where this is lacking.",
    maxDeduction: 3,
    checks: [
      {
        key: "handover",
        label: "Handover & Production Readiness",
        question:
          "How easy is it to pick up and go? Is there a good handover for the business to get it into production?",
      },
      {
        key: "engineeringAlignment",
        label: "Engineering Alignment",
        question:
          "Does it align with the way we want to work long term and with our engineering practices?",
      },
      {
        key: "developerExperience",
        label: "Developer Experience",
        question:
          "How good is the experience of working on it and productionising it (local dev setup, architecture, path to prod)?",
      },
      {
        key: ORIGINALITY_CHECK,
        label: "Originality & Build Origin",
        question:
          "Was it built from scratch, or branched or copied from an existing solution? Is anything good being built on top of existing work?",
      },
      {
        key: "technicalAchievement",
        label: "Technical Achievement",
        question:
          "Is it a notable technical achievement that pushes us forward?",
      },
      {
        key: "cost",
        label: "Cost",
        question:
          "Have costs been considered (infrastructure, LLM/API usage, licences)?",
      },
      {
        key: "scalability",
        label: "Scalability",
        question:
          "Has scalability been considered? Will it hold up beyond a demo?",
      },
      {
        key: "maintainability",
        label: "Maintainability",
        question:
          "Has maintainability been considered (code quality, docs, tests, ownership)?",
      },
      {
        key: "security",
        label: "Security & Data Privacy",
        question:
          "Is client and personal data handled safely (no real client data, secrets kept out of the repo, sensible access)?",
      },
      {
        key: "waysOfWorking",
        label: "Ways of Working",
        question:
          "How did the team scope and deliver this? Teamwork, new ways of working, or new processes that seem valuable. Why were we able to build this in 2 days? What did we remove or improve to move faster?",
      },
      {
        key: "other",
        label: "Other",
        question: "Any other valuable judging criteria not covered above.",
      },
    ],
  },
];

export const BUILT_FROM_SCRATCH = ["yes", "partly", "no"] as const;
export type BuiltFromScratch = (typeof BUILT_FROM_SCRATCH)[number];
export const BUILT_FROM_SCRATCH_LABELS: Record<BuiltFromScratch, string> = {
  yes: "Yes, from scratch",
  partly: "Partly, built on existing work",
  no: "No, branched or copied",
};

const SECTION_OF = new Map<string, CheckSection>(
  CHECK_SECTIONS.flatMap((section) =>
    section.checks.map((check) => [check.key, section] as const),
  ),
);

export function sectionOf(key: string): CheckSectionKey | undefined {
  return SECTION_OF.get(key)?.key;
}

export function isCheckKey(key: string): boolean {
  return SECTION_OF.has(key);
}

export function checkLabel(key: string): string {
  return (
    SECTION_OF.get(key)?.checks.find((check) => check.key === key)?.label ?? key
  );
}

export const MAX_NOTE_LENGTH = 2000;

export function isScore(value: unknown): value is number {
  return (
    Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5
  );
}

export type CoreScores = Record<CoreCriterionKey, number>;
export type CheckEntry = { key: string; deduction: number; note?: string };
export type ScoreRow = CoreScores & { checks?: readonly CheckEntry[] };

export function coreTotal(scores: CoreScores): number {
  return scores.viability + scores.collaboration + scores.business;
}

export function sectionDeduction(
  checks: readonly CheckEntry[] | undefined,
  section: CheckSectionKey,
): number {
  const raw = (checks ?? [])
    .filter((check) => SECTION_OF.get(check.key)?.key === section)
    .reduce((sum, check) => sum + check.deduction, 0);
  const cap = CHECK_SECTIONS.find((s) => s.key === section)!.maxDeduction;
  return Math.min(raw, cap);
}

export function totalDeduction(
  checks: readonly CheckEntry[] | undefined,
): number {
  return CHECK_SECTIONS.reduce(
    (sum, section) => sum + sectionDeduction(checks, section.key),
    0,
  );
}

export function finalScore(row: ScoreRow): number {
  return Math.max(0, coreTotal(row) - totalDeduction(row.checks));
}

export type ScoreSummary = {
  judgeCount: number;
  averageFinal: number | null;
  averageCore: number | null;
  averageDeduction: number | null;
  averages: CoreScores | null;
};

function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

// Each part is averaged over the judges who could give it, so a project isn't penalised just
// because more technical judges happened to review it.
export function summariseScores(
  rows: readonly (ScoreRow & { technicalJudge?: boolean })[],
): ScoreSummary {
  const core = mean(rows.map(coreTotal));
  const market = mean(
    rows.map((row) => sectionDeduction(row.checks, "market")),
  );
  const technical = mean(
    rows
      .filter((row) => row.technicalJudge)
      .map((row) => sectionDeduction(row.checks, "technical")),
  );
  const deduction = core === null ? null : (market ?? 0) + (technical ?? 0);
  return {
    judgeCount: rows.length,
    averageFinal: core === null ? null : Math.max(0, core - (deduction ?? 0)),
    averageCore: core,
    averageDeduction: deduction,
    averages:
      rows.length === 0
        ? null
        : {
            viability: mean(rows.map((row) => row.viability))!,
            collaboration: mean(rows.map((row) => row.collaboration))!,
            business: mean(rows.map((row) => row.business))!,
          },
  };
}

// Equal averages share a rank ("=1"), so a tie is visible rather than broken alphabetically.
export function sharedRanks(values: readonly (number | null)[]): string[] {
  return values.map((value) => {
    if (value === null) return "–";
    const first = values.findIndex(
      (v) => v !== null && Math.abs(v - value) < 1e-9,
    );
    const tied =
      values.filter((v) => v !== null && Math.abs(v - value) < 1e-9).length > 1;
    return `${tied ? "=" : ""}${first + 1}`;
  });
}

// Unscored submissions sink to the bottom; ties fall back to title so the order is stable.
export function rankByAverage<
  T extends { title: string; summary: ScoreSummary },
>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => {
    const aTotal = a.summary.averageFinal ?? -Infinity;
    const bTotal = b.summary.averageFinal ?? -Infinity;
    if (aTotal !== bTotal) return bTotal - aTotal;
    return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  });
}

// Judges' Choice goes to the single top eligible project; a tie at the top is left for organisers to settle.
export function judgesChoiceWinner<
  T extends { submissionId: string; summary: ScoreSummary },
>(
  rows: readonly T[],
  ineligible: ReadonlySet<string>,
): { submissionId: T["submissionId"] } | { tiedAtTop: true } | null {
  const scored = rows.filter(
    (row) =>
      !ineligible.has(row.submissionId) && row.summary.averageFinal !== null,
  );
  if (scored.length === 0) return null;
  const top = Math.max(...scored.map((row) => row.summary.averageFinal!));
  const leaders = scored.filter(
    (row) => Math.abs(row.summary.averageFinal! - top) < 1e-9,
  );
  return leaders.length === 1
    ? { submissionId: leaders[0].submissionId }
    : { tiedAtTop: true };
}

export function formatAverage(value: number | null): string {
  return value === null ? "–" : value.toFixed(1);
}

// FNV-1a: a stable, cheap hash so each judge gets their own fixed order.
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Each judge sees projects in a different but stable order, so no project is always judged first or last.
export function judgeOrder<T extends { submissionId: string }>(
  rows: readonly T[],
  judgeId: string,
): T[] {
  return [...rows].sort(
    (a, b) =>
      hash(`${judgeId}:${a.submissionId}`) -
        hash(`${judgeId}:${b.submissionId}`) ||
      a.submissionId.localeCompare(b.submissionId),
  );
}

export type JudgeNav = {
  position: number;
  count: number;
  scored: number;
  prev: string | null;
  next: string | null;
  // The next project still to score after this one, wrapping round; null when all are done.
  nextUnscored: string | null;
};

export function judgeNav(
  rows: readonly {
    submissionId: string;
    isMine: boolean;
    final: number | null;
  }[],
  currentId: string,
): JudgeNav {
  const list = rows.filter((row) => !row.isMine);
  const index = list.findIndex((row) => row.submissionId === currentId);
  const after =
    index === -1 ? list : [...list.slice(index + 1), ...list.slice(0, index)];
  return {
    position: index + 1,
    count: list.length,
    scored: list.filter((row) => row.final !== null).length,
    prev: index > 0 ? list[index - 1].submissionId : null,
    next:
      index !== -1 && index < list.length - 1
        ? list[index + 1].submissionId
        : null,
    nextUnscored: after.find((row) => row.final === null)?.submissionId ?? null,
  };
}
