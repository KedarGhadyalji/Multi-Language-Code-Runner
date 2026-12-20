import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, query } from "./_generated/server";

// Internal only: called from the Clerk webhook (convex/http.ts), never by clients.
// Upserts so that user.updated events refresh the mirrored name/email.
export const syncUser = internalMutation({
  args: {
    userId: v.string(),
    email: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { email: args.email, name: args.name });
    } else {
      await ctx.db.insert("users", args);
    }
  },
});

// Returns the caller's own user row. Identity comes from the verified token.
export const getMe = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .first();
  },
});

// Called on Clerk's user.deleted event: removes the mirrored user and their history.
// Deletes in batches so large histories stay within Convex per-mutation limits.
export const deleteUserData = internalMutation({
  args: { userId: v.string(), batchSize: v.optional(v.number()) },
  handler: async (ctx, { userId, batchSize }) => {
    const size = batchSize ?? 500;

    const user = await ctx.db
      .query("users")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .first();
    if (user) await ctx.db.delete(user._id);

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
