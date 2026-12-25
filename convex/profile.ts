import { ConvexError } from "convex/values";
import { query } from "./_generated/server";
import { getLimits } from "./rateLimit";

// The stats look at the newest runs only, so the query stays fast and within Convex's read limit
// however long the history grows.
export const MAX_RUNS_COUNTED = 100;
const MAX_CHARS_READ = 4_000_000;

// Numbers for the signed-in user's profile page. userId is never taken from the client.
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");
    const userId = identity.subject;

    let runs = 0;
    let failed = 0;
    let chars = 0;
    let hasOlder = false;
    let lastRunAt: number | null = null;
    const perLanguage = new Map<string, number>();

    const newestFirst = ctx.db
      .query("codeExecutions")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .order("desc");

    for await (const run of newestFirst) {
      if (runs === MAX_RUNS_COUNTED || chars >= MAX_CHARS_READ) {
        hasOlder = true;
        break;
      }
      runs++;
      chars += run.code.length + (run.output?.length ?? 0) + (run.error?.length ?? 0);
      if (run.error !== undefined) failed++;
      lastRunAt ??= run._creationTime;
      perLanguage.set(run.language, (perLanguage.get(run.language) ?? 0) + 1);
    }

    // Today's counter, as kept by the rate limiter. The page checks resetsAt itself, because a
    // cached query does not re-run just because the day changed.
    const today = await ctx.db
      .query("rateLimits")
      .withIndex("by_key", (q) => q.eq("key", `u:${userId}:d`))
      .unique();

    return {
      runs,
      failed,
      hasOlder,
      lastRunAt,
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
