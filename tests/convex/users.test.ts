import { describe, expect, it, vi } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import { newTest } from "./setup";

describe("users", () => {
  it("syncUser is internal-only (not on the public api)", () => {
    // @ts-expect-error syncUser must not be callable by clients
    void api.users.syncUser;
    expect(true).toBe(true);
  });

  it("syncUser upserts instead of duplicating", async () => {
    const t = newTest();
    await t.mutation(internal.users.syncUser, { userId: "u1", email: "a@x.com", name: "A" });
    await t.mutation(internal.users.syncUser, { userId: "u1", email: "b@x.com", name: "B" });
    const rows = await t.run((ctx) => ctx.db.query("users").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email: "b@x.com", name: "B" });
  });

  it("accepts rows that still carry the old isPro field and keeps it on sync", async () => {
    const t = newTest();
    await t.run((ctx) => ctx.db.insert("users", { userId: "u1", email: "a@x.com", name: "A", isPro: true }));
    await t.mutation(internal.users.syncUser, { userId: "u1", email: "b@x.com", name: "B" });
    const rows = await t.run((ctx) => ctx.db.query("users").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email: "b@x.com", isPro: true });
  });

  it("getMe returns only the caller's row and null when signed out", async () => {
    const t = newTest();
    await t.mutation(internal.users.syncUser, { userId: "u1", email: "a@x.com", name: "A" });
    await t.mutation(internal.users.syncUser, { userId: "u2", email: "b@x.com", name: "B" });
    expect(await t.query(api.users.getMe, {})).toBeNull();
    const me = await t.withIdentity({ subject: "u2" }).query(api.users.getMe, {});
    expect(me?.email).toBe("b@x.com");
  });

  it("deleteUserData removes the user and all their history in batches, leaving others", async () => {
    vi.useFakeTimers();
    try {
      const t = newTest();
      await t.mutation(internal.users.syncUser, { userId: "u1", email: "a@x.com", name: "A" });
      await t.mutation(internal.users.syncUser, { userId: "u2", email: "b@x.com", name: "B" });
      await t.run(async (ctx) => {
        for (let i = 0; i < 5; i++) await ctx.db.insert("codeExecutions", { userId: "u1", language: "go", code: `c${i}` });
        await ctx.db.insert("codeExecutions", { userId: "u2", language: "go", code: "keep" });
      });
      await t.mutation(internal.users.deleteUserData, { userId: "u1", batchSize: 2 });
      await t.finishAllScheduledFunctions(vi.runAllTimers);
      const users = await t.run((c) => c.db.query("users").collect());
      const execs = await t.run((c) => c.db.query("codeExecutions").collect());
      expect(users.map((u) => u.userId)).toEqual(["u2"]);
      expect(execs.map((e) => e.code)).toEqual(["keep"]);
    } finally {
      vi.useRealTimers();
    }
  });
});
