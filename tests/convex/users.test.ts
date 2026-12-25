import { describe, expect, it, vi } from "vitest";
import { internal } from "../../convex/_generated/api";
import { newTest } from "./setup";

describe("account deletion", () => {
  it("also removes usage counters and a run saved just after deletion", async () => {
    vi.useFakeTimers();
    try {
      const t = newTest();
      await t.run((c) => c.db.insert("rateLimits", { key: "u:u1:d", count: 3, windowEnd: Date.now() + 1000 }));
      await t.mutation(internal.users.deleteUserData, { userId: "u1" });
      expect(await t.run((c) => c.db.query("rateLimits").collect())).toHaveLength(0);
      await t.run((c) => c.db.insert("codeExecutions", { userId: "u1", language: "go", code: "late" }));
      await t.finishAllScheduledFunctions(vi.runAllTimers);
      expect(await t.run((c) => c.db.query("codeExecutions").collect())).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("deleteUserData removes all of one user's history in batches, leaving others", async () => {
    vi.useFakeTimers();
    try {
      const t = newTest();
      await t.run(async (ctx) => {
        for (let i = 0; i < 5; i++) await ctx.db.insert("codeExecutions", { userId: "u1", language: "go", code: `c${i}` });
        await ctx.db.insert("codeExecutions", { userId: "u2", language: "go", code: "keep" });
      });
      await t.mutation(internal.users.deleteUserData, { userId: "u1", batchSize: 2 });
      await t.finishAllScheduledFunctions(vi.runAllTimers);
      const execs = await t.run((c) => c.db.query("codeExecutions").collect());
      expect(execs.map((e) => e.code)).toEqual(["keep"]);
    } finally {
      vi.useRealTimers();
    }
  });
});
