import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

// A run that was already in progress can be saved a few seconds after the account is deleted,
// so one more pass is made after this delay.
const SECOND_PASS_MS = 120_000;

// Called on Clerk's user.deleted event: removes the account's run history and usage counters.
// Name and email are not copied into Convex; Clerk is the only place they are kept.
// Deletes in batches so large histories stay within Convex per-mutation limits.
export const deleteUserData = internalMutation({
  args: { userId: v.string(), batchSize: v.optional(v.number()), secondPass: v.optional(v.boolean()) },
  handler: async (ctx, { userId, batchSize, secondPass }) => {
    const size = batchSize ?? 500;

    const rows = await ctx.db
      .query("codeExecutions")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .take(size);
    for (const row of rows) await ctx.db.delete(row._id);

    if (rows.length === size) {
      await ctx.scheduler.runAfter(0, internal.users.deleteUserData, { userId, batchSize: size, secondPass });
      return;
    }

    for (const key of [`u:${userId}:m`, `u:${userId}:d`]) {
      const counter = await ctx.db
        .query("rateLimits")
        .withIndex("by_key", (q) => q.eq("key", key))
        .unique();
      if (counter) await ctx.db.delete(counter._id);
    }

    if (!secondPass) {
      await ctx.scheduler.runAfter(SECOND_PASS_MS, internal.users.deleteUserData, {
        userId,
        batchSize: size,
        secondPass: true,
      });
    }
  },
});
