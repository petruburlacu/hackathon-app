import { getAuthUserId } from "@convex-dev/auth/server";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server";
import { generateTempPassword } from "../lib/password";

// Unset means no admins: a built-in default username could be claimed by
// whoever signs up with it first.
function adminUsernames(): string[] {
  return (process.env.ADMIN_USERNAMES ?? "")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
}

function isAdminUsername(username: string | null): boolean {
  return username !== null && adminUsernames().includes(username.toLowerCase());
}

// Usernames are often email addresses, so only display names leave the server.
export const UNNAMED = "Unnamed participant";

export async function displayNameOf(
  ctx: QueryCtx,
  userId: Id<"users">,
): Promise<string> {
  const profile = await ctx.db
    .query("hackathonUsers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
  return profile?.displayName || UNNAMED;
}

export async function getUsername(
  ctx: Pick<QueryCtx, "runQuery">,
  userId: Id<"users">,
): Promise<string | null> {
  return await ctx.runQuery(components.authUsername.public.getUsername, {
    userId,
  });
}

export async function isAdmin(
  ctx: Pick<QueryCtx, "runQuery">,
  userId: Id<"users">,
): Promise<boolean> {
  return isAdminUsername(await getUsername(ctx, userId));
}

export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    return await ctx.db.insert("users", {});
  },
});

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    const user = await ctx.db.get(userId);
    if (user === null) {
      return null;
    }
    const [username, judge] = await Promise.all([
      getUsername(ctx, userId),
      ctx.db
        .query("judges")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first(),
    ]);
    return {
      ...user,
      username,
      isAdmin: isAdminUsername(username),
      isJudge: judge !== null,
      isTechnicalJudge: judge?.technical === true,
    };
  },
});

// No email provider, so an admin resets a forgotten password and hands the
// temporary one over out-of-band. All of the user's sessions are revoked.
export const adminResetPassword = mutation({
  args: { username: v.string(), adminPassword: v.string() },
  returns: v.union(
    v.object({
      success: v.literal(true),
      tempPassword: v.string(),
      sessionsRevoked: v.number(),
    }),
    v.object({
      success: v.literal(false),
      userError: v.union(
        v.object({ error: v.literal("INVALID_CREDENTIALS") }),
        v.object({
          error: v.literal("RATE_LIMITED"),
          retryAfterMs: v.number(),
        }),
      ),
    }),
  ),
  handler: async (ctx, { username, adminPassword }) => {
    const adminId = await getAuthUserId(ctx);
    if (adminId === null || !(await isAdmin(ctx, adminId))) {
      throw new ConvexError("Admin access required");
    }
    // Step-up auth: a stolen admin session alone must not be able to take
    // over accounts. Failures are returned, not thrown: throwing would roll
    // back the rate limiter's token and allow unlimited guesses.
    const verified = await ctx.runMutation(
      components.authPassword.public.verifyPassword,
      { userId: adminId, password: adminPassword },
    );
    if (!verified.success) {
      return {
        success: false as const,
        userError:
          verified.userError.error === "RATE_LIMITED"
            ? verified.userError
            : { error: "INVALID_CREDENTIALS" as const },
      };
    }

    const userId = await ctx.runQuery(
      components.authUsername.public.getUserIdByUsername,
      { username: username.trim() },
    );
    if (userId === null) {
      throw new ConvexError("No account with that username");
    }
    if (userId === adminId) {
      throw new ConvexError(
        "Use Change password on your Profile for your own account",
      );
    }
    const targetUsername = await ctx.runQuery(
      components.authUsername.public.getUsername,
      { userId },
    );
    if (isAdminUsername(targetUsername)) {
      throw new ConvexError("Admin passwords can't be reset here");
    }

    const tempPassword = generateTempPassword((n) =>
      crypto.getRandomValues(new Uint8Array(n)),
    );
    const result = await ctx.runMutation(
      components.authPassword.public._internal_dangerous_setPassword,
      {
        userId,
        password: tempPassword,
        minimumLength: DEFAULT_MIN_PASSWORD_LENGTH,
      },
    );
    if (!result.success) {
      throw new Error(
        `Generated temp password rejected: ${result.userError.error}`,
      );
    }

    const sessions = await ctx.runQuery(components.auth.public.listSessions, {
      userId,
    });
    const revoked = await ctx.runMutation(
      components.auth.public.revokeSessions,
      {
        sessionIds: sessions.map((session) => session.sessionId),
      },
    );

    console.log(
      `Security: admin ${adminId} reset the password of user ${userId}, revoked ${revoked.length} sessions`,
    );
    return {
      success: true as const,
      tempPassword,
      sessionsRevoked: revoked.length,
    };
  },
});
