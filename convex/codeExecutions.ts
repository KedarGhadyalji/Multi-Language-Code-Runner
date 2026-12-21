import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { assertServerSecret } from "./serverAuth";

// Per-field size caps so a signed-in user cannot flood storage.
export const MAX_CODE_CHARS = 50_000;
export const MAX_OUTPUT_CHARS = 100_000;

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

export const statsMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const executions = await ctx.db
      .query("codeExecutions")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .collect();

    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const last24Hours = executions.filter((e) => e._creationTime > dayAgo).length;

    const languageStats: Record<string, number> = {};
    for (const e of executions) {
      languageStats[e.language] = (languageStats[e.language] || 0) + 1;
    }

    const languages = Object.keys(languageStats);
    const favoriteLanguage = languages.length
      ? languages.reduce((a, b) => (languageStats[a] > languageStats[b] ? a : b))
      : "N/A";

    return {
      totalExecutions: executions.length,
      languagesCount: languages.length,
      languages,
      last24Hours,
      favoriteLanguage,
      languageStats,
    };
  },
});
