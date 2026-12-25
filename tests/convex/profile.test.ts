import { beforeEach, describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import { MAX_RUNS_COUNTED } from "../../convex/profile";
import { newTest, SECRET } from "./setup";

const A = { subject: "user_A" };
const rec = (userId: string, language = "python", extra = {}) => ({
  secret: SECRET, userId, language, code: "x", ...extra,
});

beforeEach(() => { process.env.EXECUTION_SERVER_SECRET = SECRET; });

describe("profile stats", () => {
  it("rejects signed-out callers", async () => {
    await expect(newTest().query(api.profile.mine, {})).rejects.toThrow(/Not authenticated/);
  });

  it("is empty for a new user", async () => {
    const stats = await newTest().withIdentity(A).query(api.profile.mine, {});
    expect(stats).toMatchObject({ runs: 0, failed: 0, hasOlder: false, lastRunAt: null, languages: [] });
    expect(stats.today).toEqual({ used: 0, limit: 10, resetsAt: 0 });
  });

  it("counts only the caller's runs and today's usage", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "go"));
    await t.mutation(api.codeExecutions.record, rec("user_A", "python", { error: "boom" }));
    await t.mutation(api.codeExecutions.record, rec("user_A", "python"));
    await t.mutation(api.codeExecutions.record, rec("user_B", "ruby"));
    await t.mutation(api.rateLimit.checkAndConsume, { secret: SECRET, userId: "user_A" });
    const stats = await t.withIdentity(A).query(api.profile.mine, {});
    expect(stats).toMatchObject({ runs: 3, failed: 1 });
    expect(stats.languages).toEqual([{ id: "python", count: 2 }, { id: "go", count: 1 }]);
    expect(stats.today.used).toBe(1);
    expect(stats.today.resetsAt).toBeGreaterThan(Date.now());
  });

  it("stops at the newest runs and says there are older ones", async () => {
    const t = newTest();
    for (let i = 0; i < MAX_RUNS_COUNTED + 1; i++) await t.mutation(api.codeExecutions.record, rec("user_A"));
    const stats = await t.withIdentity(A).query(api.profile.mine, {});
    expect(stats).toMatchObject({ runs: MAX_RUNS_COUNTED, hasOlder: true });
  });
});
