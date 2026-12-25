import { describe, expect, it, vi } from "vitest";
import { internal } from "../../convex/_generated/api";
import { newTest } from "./setup";

describe("account deletion", () => {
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
