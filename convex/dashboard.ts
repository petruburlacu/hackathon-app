import { query } from "./_generated/server";

// Public aggregate counts for the homepage and dashboard. Nothing here ranks
// projects or reveals who voted for what. No auth check, so every visitor
// shares one cached result instead of one per user.
export const pulse = query({
  args: {},
  handler: async (ctx) => {
    const [profiles, teams, submissions, votes, ideas] = await Promise.all([
      ctx.db.query("hackathonUsers").collect(),
      ctx.db.query("teams").collect(),
      ctx.db.query("submissions").collect(),
      ctx.db.query("pointVotes").collect(),
      ctx.db.query("ideas").collect(),
    ]);
    const builders = profiles.filter((p) => p.teamId !== undefined);
    const topIdea = [...ideas].sort((a, b) => b.votes - a.votes)[0];
    return {
      people: profiles.length,
      builders: builders.length,
      devs: builders.filter((p) => p.role === "dev").length,
      nonDevs: builders.filter((p) => p.role === "non-dev").length,
      teams: teams.length,
      submissions: submissions.length,
      teamsSubmitted: new Set(submissions.map((s) => s.teamId)).size,
      voters: new Set(votes.map((vote) => vote.voterId)).size,
      pointsGiven: votes.reduce((sum, vote) => sum + vote.points, 0),
      ideas: ideas.length,
      ideaUpvotes: ideas.reduce((sum, idea) => sum + idea.votes, 0),
      topIdea:
        topIdea && topIdea.votes > 0
          ? { title: topIdea.title, votes: topIdea.votes }
          : null,
    };
  },
});
