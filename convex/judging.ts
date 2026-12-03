import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { loadEventTimes } from "./eventClock";
import { getTeamIdOf, requireUserId } from "./submissions";
import { displayNameOf, isAdmin } from "./users";
import {
  isScore,
  MAX_NOTE_LENGTH,
  rankByAverage,
  summariseScores,
  type ScoreSummary,
} from "../lib/judging";
import { sanitizeMultilineText } from "../lib/sanitizeText";

export async function isJudge(
  ctx: QueryCtx,
  userId: Id<"users">,
): Promise<boolean> {
  const row = await ctx.db
    .query("judges")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
  return row !== null;
}

async function requireJudge(ctx: QueryCtx): Promise<Id<"users">> {
  const userId = await requireUserId(ctx);
  if (!(await isJudge(ctx, userId))) {
    throw new ConvexError("Only judges can do this");
  }
  return userId;
}

async function requireAdmin(ctx: QueryCtx): Promise<Id<"users">> {
  const userId = await requireUserId(ctx);
  if (!(await isAdmin(ctx, userId))) {
    throw new ConvexError("Only admins can do this");
  }
  return userId;
}

async function getMyScore(
  ctx: QueryCtx,
  judgeId: Id<"users">,
  submissionId: Id<"submissions">,
) {
  return await ctx.db
    .query("judgeScores")
    .withIndex("by_judge_submission", (q) =>
      q.eq("judgeId", judgeId).eq("submissionId", submissionId),
    )
    .first();
}

export const listCandidates = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [profiles, judges] = await Promise.all([
      ctx.db.query("hackathonUsers").collect(),
      ctx.db.query("judges").collect(),
    ]);
    const judgeIds = new Set(judges.map((judge) => judge.userId));
    const rows = await Promise.all(
      profiles.map(async (profile) => {
        const team = profile.teamId ? await ctx.db.get(profile.teamId) : null;
        return {
          userId: profile.userId,
          displayName: profile.displayName || "Unnamed participant",
          teamName: team?.name ?? null,
          isJudge: judgeIds.has(profile.userId),
        };
      }),
    );
    return rows.sort((a, b) =>
      a.displayName.localeCompare(b.displayName, "en", { sensitivity: "base" }),
    );
  },
});

export const setJudge = mutation({
  args: { userId: v.id("users"), isJudge: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db
      .query("judges")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();
    if (args.isJudge && !existing) {
      await ctx.db.insert("judges", {
        userId: args.userId,
        addedAt: Date.now(),
      });
    }
    // Their scores stay, so re-adding a judge brings their work back.
    if (!args.isJudge && existing) {
      await ctx.db.delete(existing._id);
    }
  },
});

export const myScoresheet = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null || !(await isJudge(ctx, userId))) {
      return null;
    }
    const [submissions, myTeamId] = await Promise.all([
      ctx.db.query("submissions").collect(),
      getTeamIdOf(ctx, userId),
    ]);
    const rows = await Promise.all(
      submissions.map(async (submission) => {
        const [team, score] = await Promise.all([
          ctx.db.get(submission.teamId),
          getMyScore(ctx, userId, submission._id),
        ]);
        return {
          submissionId: submission._id,
          title: submission.title,
          tagline: submission.tagline,
          teamName: team?.name ?? "Unknown team",
          isMine: myTeamId !== undefined && submission.teamId === myTeamId,
          total: score
            ? score.viability + score.collaboration + score.business
            : null,
          technical: score?.technical ?? null,
        };
      }),
    );
    return rows.sort((a, b) =>
      a.title.localeCompare(b.title, "en", { sensitivity: "base" }),
    );
  },
});

export const myScore = query({
  args: { submissionId: v.id("submissions") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null || !(await isJudge(ctx, userId))) {
      return null;
    }
    return await getMyScore(ctx, userId, args.submissionId);
  },
});

function cleanNote(note: string | undefined): string | undefined {
  if (note === undefined) return undefined;
  const cleaned = sanitizeMultilineText(note, MAX_NOTE_LENGTH);
  return cleaned === "" ? undefined : cleaned;
}

export const saveScore = mutation({
  args: {
    submissionId: v.id("submissions"),
    viability: v.number(),
    collaboration: v.number(),
    business: v.number(),
    technical: v.optional(v.number()),
    marketDifferentiation: v.optional(v.string()),
    strategicWorthiness: v.optional(v.string()),
    buildVsBuy: v.optional(v.string()),
    comments: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const judgeId = await requireJudge(ctx);
    const now = Date.now();
    const times = await loadEventTimes(ctx);
    if (now < times.submissionsCloseAt) {
      throw new ConvexError("Judging opens when submissions close");
    }
    if (now >= times.votingClosesAt) {
      throw new ConvexError("Judging has closed");
    }
    const scores = [args.viability, args.collaboration, args.business];
    if (!scores.every(isScore)) {
      throw new ConvexError("Each criterion needs a score from 1 to 5");
    }
    if (args.technical !== undefined && !isScore(args.technical)) {
      throw new ConvexError("The technical score must be 1 to 5");
    }
    const submission = await ctx.db.get(args.submissionId);
    if (!submission) {
      throw new ConvexError("Submission not found");
    }
    if ((await getTeamIdOf(ctx, judgeId)) === submission.teamId) {
      throw new ConvexError("You can't judge your own team");
    }

    const fields = {
      viability: args.viability,
      collaboration: args.collaboration,
      business: args.business,
      technical: args.technical,
      marketDifferentiation: cleanNote(args.marketDifferentiation),
      strategicWorthiness: cleanNote(args.strategicWorthiness),
      buildVsBuy: cleanNote(args.buildVsBuy),
      comments: cleanNote(args.comments),
      updatedAt: now,
    };
    const existing = await getMyScore(ctx, judgeId, submission._id);
    if (existing) {
      await ctx.db.replace(existing._id, {
        judgeId,
        submissionId: submission._id,
        ...fields,
      });
    } else {
      await ctx.db.insert("judgeScores", {
        judgeId,
        submissionId: submission._id,
        ...fields,
      });
    }
  },
});

export type JudgeScoreDetail = Omit<
  Doc<"judgeScores">,
  "_id" | "_creationTime" | "judgeId" | "submissionId"
> & { judgeName: string };

export type JudgingResultRow = {
  rank: number;
  submissionId: Id<"submissions">;
  title: string;
  teamName: string;
  summary: ScoreSummary;
  scores: JudgeScoreDetail[];
};

export const results = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [submissions, judges, allScores] = await Promise.all([
      ctx.db.query("submissions").collect(),
      ctx.db.query("judges").collect(),
      ctx.db.query("judgeScores").collect(),
    ]);
    const names = new Map<Id<"users">, string>();
    const nameOf = async (userId: Id<"users">) => {
      if (!names.has(userId)) {
        names.set(userId, await displayNameOf(ctx, userId));
      }
      return names.get(userId)!;
    };

    // Scores by someone no longer a judge stay out of the results.
    const judgeIds = new Set(judges.map((judge) => judge.userId));
    const counted = allScores.filter((score) => judgeIds.has(score.judgeId));

    const rows = await Promise.all(
      submissions.map(async (submission) => {
        const team = await ctx.db.get(submission.teamId);
        const mine = counted.filter((s) => s.submissionId === submission._id);
        const scores = await Promise.all(
          mine.map(async (score) => ({
            viability: score.viability,
            collaboration: score.collaboration,
            business: score.business,
            technical: score.technical,
            marketDifferentiation: score.marketDifferentiation,
            strategicWorthiness: score.strategicWorthiness,
            buildVsBuy: score.buildVsBuy,
            comments: score.comments,
            updatedAt: score.updatedAt,
            judgeName: await nameOf(score.judgeId),
          })),
        );
        return {
          submissionId: submission._id,
          title: submission.title,
          teamName: team?.name ?? "Unknown team",
          summary: summariseScores(mine),
          scores: scores.sort((a, b) => a.judgeName.localeCompare(b.judgeName)),
        };
      }),
    );
    const ranked: JudgingResultRow[] = rankByAverage(rows).map(
      (row, index) => ({
        rank: index + 1,
        ...row,
      }),
    );

    const progress = await Promise.all(
      judges.map(async (judge) => ({
        judgeName: await nameOf(judge.userId),
        scored: counted.filter((s) => s.judgeId === judge.userId).length,
      })),
    );
    return {
      rows: ranked,
      submissionCount: submissions.length,
      judges: progress.sort((a, b) => a.judgeName.localeCompare(b.judgeName)),
    };
  },
});
