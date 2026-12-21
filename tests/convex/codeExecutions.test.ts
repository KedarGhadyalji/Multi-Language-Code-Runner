import { beforeEach, describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import { MAX_CODE_CHARS } from "../../convex/codeExecutions";
import { newTest, SECRET } from "./setup";

const A = { subject: "user_A" };
const B = { subject: "user_B" };
const page = { paginationOpts: { numItems: 50, cursor: null } };
const rec = (userId: string, code: string, extra = {}) => ({
  secret: SECRET, userId, language: "python", code, ...extra,
});

beforeEach(() => { process.env.EXECUTION_SERVER_SECRET = SECRET; });

describe("record (server-only history write)", () => {
  it("rejects a missing/wrong secret", async () => {
    const t = newTest();
    await expect(t.mutation(api.codeExecutions.record, { ...rec("user_A", "x"), secret: "nope" })).rejects.toThrow(/Forbidden/);
  });

  it("rejects everything when the server secret is not configured (fails closed)", async () => {
    const t = newTest();
    delete process.env.EXECUTION_SERVER_SECRET;
    await expect(t.mutation(api.codeExecutions.record, rec("user_A", "x"))).rejects.toThrow(/Forbidden/);
  });

  it("stores the record under the userId the server supplied", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "print(1)", { output: "1" }));
    const rows = await t.run((ctx) => ctx.db.query("codeExecutions").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: "user_A", output: "1" });
  });

  it("rejects oversized code", async () => {
    const t = newTest();
    await expect(t.mutation(api.codeExecutions.record, rec("user_A", "x".repeat(MAX_CODE_CHARS + 1)))).rejects.toThrow(/too large/);
  });

  it("is no longer possible to write history as a signed-in browser user", () => {
    // @ts-expect-error saveExecution was removed: clients must not write history
    void api.codeExecutions.saveExecution;
    expect(true).toBe(true);
  });
});

describe("history ownership", () => {
  async function seed() {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "secret A"));
    await t.mutation(api.codeExecutions.record, rec("user_B", "secret B", { language: "go" }));
    return t;
  }

  it("listMine returns only the caller's rows", async () => {
    const t = await seed();
    const a = await t.withIdentity(A).query(api.codeExecutions.listMine, page);
    const b = await t.withIdentity(B).query(api.codeExecutions.listMine, page);
    expect(a.page.map((r) => r.code)).toEqual(["secret A"]);
    expect(b.page.map((r) => r.code)).toEqual(["secret B"]);
  });

  it("listMine and statsMine reject unauthenticated callers", async () => {
    const t = await seed();
    await expect(t.query(api.codeExecutions.listMine, page)).rejects.toThrow(/Not authenticated/);
    await expect(t.query(api.codeExecutions.statsMine, {})).rejects.toThrow(/Not authenticated/);
  });

  it("statsMine counts only the caller's rows", async () => {
    const t = await seed();
    const s = await t.withIdentity(A).query(api.codeExecutions.statsMine, {});
    expect(s.totalExecutions).toBe(1);
    expect(s.languages).toEqual(["python"]);
  });

  it("no userId-argument read API exists", () => {
    // @ts-expect-error removed: reading another user's history by id must not exist
    void api.codeExecutions.getUserExecutions;
    expect(true).toBe(true);
  });
});
