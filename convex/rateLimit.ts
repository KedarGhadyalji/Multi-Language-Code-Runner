import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { assertServerSecret } from "./serverAuth";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

// Defaults are deliberately low (sized for a 22-runs/day JDoodle free plan).
// Override in the Convex dashboard env vars when using a provider with more headroom.
export const DEFAULT_LIMITS = { perMinute: 5, perDay: 10, globalPerDay: 20 };

function envInt(name: string, fallback: number) {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function getLimits() {
  return {
    perMinute: envInt("RATE_LIMIT_PER_MINUTE", DEFAULT_LIMITS.perMinute),
    perDay: envInt("RATE_LIMIT_PER_DAY", DEFAULT_LIMITS.perDay),
    globalPerDay: envInt("RATE_LIMIT_GLOBAL_PER_DAY", DEFAULT_LIMITS.globalPerDay),
  };
}

type Scope = "minute" | "day" | "global";

async function readWindow(ctx: MutationCtx, key: string, size: number, now: number) {
  const row = await ctx.db
    .query("rateLimits")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  // Fixed windows aligned to the clock (UTC): minute boundaries / UTC midnight.
  const windowEnd = (Math.floor(now / size) + 1) * size;
  const active = row !== null && row.windowEnd > now;
  return { row, windowEnd, count: active ? row.count : 0 };
}

/**
 * Atomically checks and consumes one run for `userId`.
 * Convex mutations are serialized transactions, so concurrent requests cannot
 * both slip under a limit. A denied request does not consume quota.
 */
export const checkAndConsume = mutation({
  args: { secret: v.string(), userId: v.string() },
  handler: async (ctx, { secret, userId }) => {
    assertServerSecret(secret);
    if (!userId) throw new Error("userId required");

    const now = Date.now();
    const limits = getLimits();
    const specs: { key: string; size: number; limit: number; scope: Scope }[] = [
      { key: `u:${userId}:m`, size: MINUTE_MS, limit: limits.perMinute, scope: "minute" },
      { key: `u:${userId}:d`, size: DAY_MS, limit: limits.perDay, scope: "day" },
      { key: "g:d", size: DAY_MS, limit: limits.globalPerDay, scope: "global" },
    ];

    const windows = [];
    for (const s of specs) {
      windows.push({ ...s, ...(await readWindow(ctx, s.key, s.size, now)) });
    }

    const blocked = windows.filter((w) => w.count >= w.limit);
    if (blocked.length > 0) {
      // Blocked until every exceeded window has reset.
      const worst = blocked.reduce((a, b) => (b.windowEnd > a.windowEnd ? b : a));
      return {
        allowed: false as const,
        scope: worst.scope,
        limit: worst.limit,
        retryAfterSeconds: Math.max(1, Math.ceil((worst.windowEnd - now) / 1000)),
      };
    }

    for (const w of windows) {
      if (w.row) {
        await ctx.db.patch(w.row._id, { count: w.count + 1, windowEnd: w.windowEnd });
      } else {
        await ctx.db.insert("rateLimits", { key: w.key, count: 1, windowEnd: w.windowEnd });
      }
    }

    const day = windows[1];
    return { allowed: true as const, remainingToday: Math.max(0, day.limit - (day.count + 1)) };
  },
});

// Housekeeping: drop windows that expired more than a day ago.
export const purgeExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const stale = await ctx.db
      .query("rateLimits")
      .withIndex("by_window_end", (q) => q.lt("windowEnd", Date.now() - DAY_MS))
      .take(500);
    for (const row of stale) await ctx.db.delete(row._id);
    if (stale.length === 500) {
      await ctx.scheduler.runAfter(0, internal.rateLimit.purgeExpired, {});
    }
  },
});
