import { getAuthUserId } from "@convex-dev/auth/server";
import { query } from "./_generated/server";

// Aggregate counts only: nothing here ranks projects or reveals who voted for what.
export const pulse = query({
  args: {},
  handler: async (ctx) => {
    if ((await getAuthUserId(ctx)) === null) {
      return null;
    }
    const [profiles, teams, submissions, votes, ideas, judges, scorecards] =
      await Promise.all([
        ctx.db.query("hackathonUsers").collect(),
        ctx.db.query("teams").collect(),
        ctx.db.query("submissions").collect(),
        ctx.db.query("pointVotes").collect(),
        ctx.db.query("ideas").collect(),
        ctx.db.query("judges").collect(),
        ctx.db.query("judgeScores").collect(),
      ]);
    const judgeIds = new Set(judges.map((judge) => judge.userId));
    return {
      people: profiles.length,
      builders: profiles.filter((p) => p.teamId !== undefined).length,
      teams: teams.length,
      submissions: submissions.length,
      voters: new Set(votes.map((vote) => vote.voterId)).size,
      pointsGiven: votes.reduce((sum, vote) => sum + vote.points, 0),
      ideas: ideas.length,
      judges: judges.length,
      scorecards: scorecards.filter((s) => judgeIds.has(s.judgeId)).length,
    };
  },
});
