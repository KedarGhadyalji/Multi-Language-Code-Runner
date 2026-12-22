import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    userId: v.string(), // clerkId
    email: v.string(),
    name: v.string(),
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
