import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

// Called on Clerk's user.deleted event: removes the account's run history.
// Name and email are not copied into Convex; Clerk is the only place they are kept.
// Deletes in batches so large histories stay within Convex per-mutation limits.
export const deleteUserData = internalMutation({
  args: { userId: v.string(), batchSize: v.optional(v.number()) },
  handler: async (ctx, { userId, batchSize }) => {
    const size = batchSize ?? 500;

    const rows = await ctx.db
      .query("codeExecutions")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .take(size);
    for (const row of rows) await ctx.db.delete(row._id);

    if (rows.length === size) {
      await ctx.scheduler.runAfter(0, internal.users.deleteUserData, { userId, batchSize: size });
    }
  },
});
