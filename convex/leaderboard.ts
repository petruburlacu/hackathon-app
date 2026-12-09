import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { saveSettings } from "./eventClock";
import { loadJudgingRows } from "./judging";
import { requireUserId } from "./submissions";
import { isAdmin } from "./users";
import { toCsv } from "../lib/csv";
import { judgesChoiceWinner } from "../lib/judging";
import { prizeStandings } from "../lib/prizeStandings";
import { rankByPoints } from "../lib/ranking";

export type LeaderboardRow = {
  rank: number;
  submissionId: Id<"submissions">;
  title: string;
  teamName: string;
  coverUrl: string | null;
  totalPoints: number;
  voterCount: number;
  prizeIneligible: boolean;
  // Null when every submission is eligible, or for an ineligible row.
  prize: { rank: number; points: number } | null;
  judgesChoice: boolean;
};

export type JudgesChoicePreview = {
  revealed: boolean;
  winner:
    | { submissionId: Id<"submissions">; title: string }
    | { tiedAtTop: true }
    | null;
};

export type Board = {
  rows: LeaderboardRow[];
  // True when at least one submission is not prize-eligible.
  hasPrizeStandings: boolean;
  // Admins only, so the winner can be checked before it's revealed.
  judgesChoicePreview: JudgesChoicePreview | null;
};

const EMPTY_BOARD: Board = {
  rows: [],
  hasPrizeStandings: false,
  judgesChoicePreview: null,
};

async function loadBoard(
  ctx: QueryCtx,
  viewerIsAdmin: boolean,
): Promise<Board> {
  const totals = await ctx.db
    .query("submissionTotals")
    .withIndex("by_points")
    .order("desc")
    .collect();
  const loaded = await Promise.all(
    totals.map(async ({ submissionId, teamId, totalPoints, voterCount }) => {
      const [submission, team] = await Promise.all([
        ctx.db.get(submissionId),
        ctx.db.get(teamId),
      ]);
      if (!submission) {
        return null;
      }
      return {
        submissionId,
        title: submission.title,
        teamName: team?.name ?? "Unknown team",
        coverUrl: submission.coverImageId
          ? await ctx.storage.getUrl(submission.coverImageId)
          : null,
        totalPoints,
        voterCount,
        prizeIneligible: submission.prizeIneligible === true,
      };
    }),
  );
  const rows = loaded.filter((row) => row !== null);
  const ineligible = new Set<string>(
    rows.filter((row) => row.prizeIneligible).map((row) => row.submissionId),
  );

  const prize = new Map<string, { rank: number; points: number }>();
  if (ineligible.size > 0) {
    const votes = await ctx.db.query("pointVotes").collect();
    const recounted = new Map(
      prizeStandings(votes, ineligible).map((row) => [
        row.submissionId,
        row.prizePoints,
      ]),
    );
    // Ranked over every eligible row, so one with no recounted points still gets a place.
    const ranked = rankByPoints(
      rows
        .filter((row) => !row.prizeIneligible)
        .map((row) => ({
          submissionId: row.submissionId,
          totalPoints: recounted.get(row.submissionId) ?? 0,
        })),
    );
    for (const row of ranked) {
      prize.set(row.submissionId, { rank: row.rank, points: row.totalPoints });
    }
  }

  const settings = await ctx.db.query("settings").first();
  const revealed = settings?.judgesChoiceRevealed === true;
  let preview: JudgesChoicePreview | null = null;
  let winnerId: Id<"submissions"> | null = null;
  // Judge scores are only read when the result can be shown, so nothing leaks before the reveal.
  if (revealed || viewerIsAdmin) {
    const { rows: judged } = await loadJudgingRows(ctx);
    const winner = judgesChoiceWinner(judged, ineligible);
    const winnerRow =
      winner && "submissionId" in winner
        ? judged.find((row) => row.submissionId === winner.submissionId)
        : undefined;
    winnerId = winnerRow?.submissionId ?? null;
    if (viewerIsAdmin) {
      preview = {
        revealed,
        winner: winnerRow
          ? { submissionId: winnerRow.submissionId, title: winnerRow.title }
          : winner && { tiedAtTop: true },
      };
    }
  }

  return {
    rows: rankByPoints(rows).map((row) => ({
      ...row,
      prize: prize.get(row.submissionId) ?? null,
      judgesChoice: revealed && row.submissionId === winnerId,
    })),
    hasPrizeStandings: ineligible.size > 0,
    judgesChoicePreview: preview,
  };
}

export const get = query({
  args: {},
  handler: async (ctx): Promise<Board> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return EMPTY_BOARD;
    }
    return await loadBoard(ctx, await isAdmin(ctx, userId));
  },
});

export const setJudgesChoiceRevealed = mutation({
  args: { revealed: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    if (!(await isAdmin(ctx, userId))) {
      throw new ConvexError("Admin access required");
    }
    await saveSettings(ctx, { judgesChoiceRevealed: args.revealed });
  },
});

export const exportCsv = query({
  args: {},
  handler: async (ctx): Promise<string> => {
    const userId = await requireUserId(ctx);
    if (!(await isAdmin(ctx, userId))) {
      throw new ConvexError("Admin access required");
    }
    const board = await loadBoard(ctx, true);
    return toCsv(
      [
        "rank",
        "team",
        "title",
        "totalPoints",
        "voterCount",
        "prizeIneligible",
        "prizeRank",
        "prizePoints",
      ],
      board.rows.map((row) => [
        row.rank,
        row.teamName,
        row.title,
        row.totalPoints,
        row.voterCount,
        row.prizeIneligible ? "yes" : "",
        row.prize?.rank ?? "",
        row.prize?.points ?? "",
      ]),
    );
  },
});
