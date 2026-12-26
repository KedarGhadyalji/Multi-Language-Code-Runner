import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { assertServerSecret } from "./serverAuth";
import { MAX_SAVED_CHARS, MAX_SAVED_RUNS } from "../src/lib/historyLimit";

// Per-field size caps so a signed-in user cannot flood storage.
export const MAX_CODE_CHARS = 50_000;
export const MAX_OUTPUT_CHARS = 100_000;

// Bounds the work of one save for an account that is far over the limit. The rest go on later saves.
const MAX_DELETED_PER_SAVE = 100;

// Deletes the user's oldest runs once there are too many of them, or they are too large in total.
// The newest run is always kept.
async function trimHistory(ctx: MutationCtx, userId: string) {
  const newestFirst = ctx.db
    .query("codeExecutions")
    .withIndex("by_user_id", (q) => q.eq("userId", userId))
    .order("desc");

  const tooOld = [];
  let seen = 0;
  let chars = 0;
  for await (const run of newestFirst) {
    seen++;
    chars += run.code.length + (run.output?.length ?? 0) + (run.error?.length ?? 0);
    if (seen > MAX_SAVED_RUNS || (seen > 1 && chars > MAX_SAVED_CHARS)) tooOld.push(run._id);
    const enough = tooOld.length >= MAX_DELETED_PER_SAVE || chars > MAX_SAVED_CHARS + 500_000;
    if (tooOld.length && enough) break;
  }
  for (const id of tooOld) await ctx.db.delete(id);
}

// Written ONLY by the Next.js server after it has actually run the code, so history
// cannot be forged from the browser. Guarded by the shared server secret.
export const record = mutation({
  args: {
    secret: v.string(),
    userId: v.string(),
    language: v.string(),
    code: v.string(),
    output: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, { secret, ...doc }) => {
    assertServerSecret(secret);

    if (
      !doc.userId ||
      doc.language.length > 32 ||
      doc.code.length > MAX_CODE_CHARS ||
      (doc.output?.length ?? 0) > MAX_OUTPUT_CHARS ||
      (doc.error?.length ?? 0) > MAX_OUTPUT_CHARS
    ) {
      throw new ConvexError("Execution record is invalid or too large");
    }

    await ctx.db.insert("codeExecutions", doc);
    await trimHistory(ctx, doc.userId);
  },
});

// Most rows one page may return. The client asks for 20; this stops a hand-made request
// from pulling hundreds of large rows in one go.
export const MAX_PAGE_SIZE = 30;
export const PREVIEW_CHARS = 200;

// The caller's own history, newest first, as short summaries. The full code and output
// are fetched one run at a time with getMine, so the list stays small.
// userId is never taken from the client.
export const listMine = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const result = await ctx.db
      .query("codeExecutions")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .paginate({
        ...args.paginationOpts,
        numItems: Math.min(args.paginationOpts.numItems, MAX_PAGE_SIZE),
      });

    return {
      ...result,
      page: result.page.map((e) => ({
        _id: e._id,
        _creationTime: e._creationTime,
        language: e.language,
        failed: e.error !== undefined,
        codePreview: e.code.slice(0, PREVIEW_CHARS),
        codeChars: e.code.length,
      })),
    };
  },
});

// One of the caller's runs, in full. Someone else's run, or one that no longer exists,
// both come back as null so an id can't be used to probe other users' history.
export const getMine = query({
  args: { id: v.id("codeExecutions") },
  handler: async (ctx, { id }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const doc = await ctx.db.get(id);
    if (!doc || doc.userId !== identity.subject) return null;
    return doc;
  },
});

// Whether the caller's next run is likely to delete an old one, by count or by total size.
export const historyStatus = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const saved = await ctx.db
      .query("codeExecutions")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(MAX_SAVED_RUNS);
    const chars = saved.reduce(
      (sum, run) => sum + run.code.length + (run.output?.length ?? 0) + (run.error?.length ?? 0),
      0,
    );
    const largestRun = MAX_CODE_CHARS + MAX_OUTPUT_CHARS;
    return { count: saved.length, full: saved.length >= MAX_SAVED_RUNS || chars + largestRun > MAX_SAVED_CHARS };
  },
});

// Deletes one of the caller's own runs. Someone else's run and a missing run give the
// same error.
export const deleteMine = mutation({
  args: { id: v.id("codeExecutions") },
  handler: async (ctx, { id }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const doc = await ctx.db.get(id);
    if (!doc || doc.userId !== identity.subject) throw new ConvexError("Run not found");
    await ctx.db.delete(id);
  },
});
