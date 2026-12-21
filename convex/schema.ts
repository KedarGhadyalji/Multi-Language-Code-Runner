import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    userId: v.string(), // clerkId
    email: v.string(),
    name: v.string(),
    // Left over from an earlier version of the app. Some existing rows still carry it,
    // and Convex refuses to deploy if a stored row has a field the schema doesn't list.
    // Nothing reads it; it is kept so those rows stay valid.
    isPro: v.optional(v.boolean()),
  }).index("by_user_id", ["userId"]),

  codeExecutions: defineTable({
    userId: v.string(),
    language: v.string(),
    code: v.string(),
    output: v.optional(v.string()),
    error: v.optional(v.string()),
  }).index("by_user_id", ["userId"]),

  // Fixed-window counters: "u:<userId>:m" (minute), "u:<userId>:d" (day), "g:d" (global day).
  rateLimits: defineTable({
    key: v.string(),
    count: v.number(),
    windowEnd: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_window_end", ["windowEnd"]),
});
