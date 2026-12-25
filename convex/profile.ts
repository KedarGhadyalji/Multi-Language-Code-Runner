import { ConvexError } from "convex/values";
import { query } from "./_generated/server";
import { getLimits } from "./rateLimit";
import { MAX_SAVED_RUNS } from "../src/lib/historyLimit";

// Numbers for the signed-in user's profile page. userId is never taken from the client.
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");
    const userId = identity.subject;

    // History is capped, so this reads every saved run.
    const saved = await ctx.db
      .query("codeExecutions")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .order("desc")
      .take(MAX_SAVED_RUNS);

    let failed = 0;
    const perLanguage = new Map<string, number>();
    for (const run of saved) {
      if (run.error !== undefined) failed++;
      perLanguage.set(run.language, (perLanguage.get(run.language) ?? 0) + 1);
    }

    // Today's counter, as kept by the rate limiter. The page checks resetsAt itself, because a
    // cached query does not re-run just because the day changed.
    const today = await ctx.db
      .query("rateLimits")
      .withIndex("by_key", (q) => q.eq("key", `u:${userId}:d`))
      .unique();

    return {
      runs: saved.length,
      failed,
      lastRunAt: saved[0]?._creationTime ?? null,
      languages: [...perLanguage]
        .map(([id, count]) => ({ id, count }))
        .sort((a, b) => b.count - a.count),
      today: {
        used: today?.count ?? 0,
        limit: getLimits().perDay,
        resetsAt: today?.windowEnd ?? 0,
      },
    };
  },
});
