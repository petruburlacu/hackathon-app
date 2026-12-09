import { rankByPoints } from "./ranking";

export type Ballot = { voterId: string; submissionId: string; points: number };
export type PrizeTotal = { submissionId: string; prizePoints: number };
export type PrizeStanding = PrizeTotal & { rank: number };

const POINTS_BY_PLACE = [5, 4, 3, 2, 1];

// Each voter's ballot is re-scored without the ineligible picks, so every
// remaining choice moves up one place per ineligible choice ranked above it.
export function prizeStandings(
  ballots: readonly Ballot[],
  ineligible: ReadonlySet<string>,
): PrizeStanding[] {
  const byVoter = new Map<string, Ballot[]>();
  for (const vote of ballots) {
    byVoter.set(vote.voterId, [...(byVoter.get(vote.voterId) ?? []), vote]);
  }
  const totals = new Map<string, number>();
  for (const votes of byVoter.values()) {
    votes
      .filter((vote) => !ineligible.has(vote.submissionId))
      .sort((a, b) => b.points - a.points)
      .forEach((vote, place) => {
        totals.set(
          vote.submissionId,
          (totals.get(vote.submissionId) ?? 0) + (POINTS_BY_PLACE[place] ?? 0),
        );
      });
  }
  return rankByPoints(
    [...totals].map(([submissionId, totalPoints]) => ({
      submissionId,
      totalPoints,
    })),
  ).map(({ submissionId, totalPoints, rank }) => ({
    submissionId,
    prizePoints: totalPoints,
    rank,
  }));
}
