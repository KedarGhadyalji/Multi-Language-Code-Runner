import { beforeEach, describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import { MAX_CODE_CHARS, MAX_PAGE_SIZE, PREVIEW_CHARS } from "../../convex/codeExecutions";
import { MAX_SAVED_CHARS, MAX_SAVED_RUNS } from "../../src/lib/historyLimit";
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
    expect(a.page.map((r) => r.codePreview)).toEqual(["secret A"]);
    expect(b.page.map((r) => r.codePreview)).toEqual(["secret B"]);
  });

  it("listMine rejects unauthenticated callers", async () => {
    const t = await seed();
    await expect(t.query(api.codeExecutions.listMine, page)).rejects.toThrow(/Not authenticated/);
  });

  it("no userId-argument read API exists", () => {
    // @ts-expect-error removed: reading another user's history by id must not exist
    void api.codeExecutions.getUserExecutions;
    expect(true).toBe(true);
  });
});

describe("history list, detail and delete", () => {
  it("listMine returns short summaries, not the full code or output", async () => {
    const t = newTest();
    const long = "x".repeat(PREVIEW_CHARS + 500);
    await t.mutation(api.codeExecutions.record, rec("user_A", long, { output: "big output" }));
    const { page: rows } = await t.withIdentity(A).query(api.codeExecutions.listMine, page);
    expect(rows).toHaveLength(1);
    expect(rows[0].codePreview).toHaveLength(PREVIEW_CHARS);
    expect(rows[0].codeChars).toBe(long.length);
    expect(rows[0]).not.toHaveProperty("code");
    expect(rows[0]).not.toHaveProperty("output");
    expect(rows[0]).not.toHaveProperty("userId");
  });

  it("marks failed runs and successful runs", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "ok", { output: "1" }));
    await t.mutation(api.codeExecutions.record, rec("user_A", "bad", { error: "boom" }));
    const { page: rows } = await t.withIdentity(A).query(api.codeExecutions.listMine, page);
    expect(rows.map((r) => [r.codePreview, r.failed])).toEqual([["bad", true], ["ok", false]]);
  });

  it("pages newest first and never returns more than MAX_PAGE_SIZE rows", async () => {
    const t = newTest();
    for (let i = 0; i < MAX_PAGE_SIZE + 5; i++) {
      await t.mutation(api.codeExecutions.record, rec("user_A", `run ${i}`));
    }
    const me = t.withIdentity(A);
    const first = await me.query(api.codeExecutions.listMine, { paginationOpts: { numItems: 2, cursor: null } });
    expect(first.page.map((r) => r.codePreview)).toEqual([`run ${MAX_PAGE_SIZE + 4}`, `run ${MAX_PAGE_SIZE + 3}`]);
    expect(first.isDone).toBe(false);
    const next = await me.query(api.codeExecutions.listMine, { paginationOpts: { numItems: 2, cursor: first.continueCursor } });
    expect(next.page.map((r) => r.codePreview)).toEqual([`run ${MAX_PAGE_SIZE + 2}`, `run ${MAX_PAGE_SIZE + 1}`]);
    const greedy = await me.query(api.codeExecutions.listMine, { paginationOpts: { numItems: 10_000, cursor: null } });
    expect(greedy.page).toHaveLength(MAX_PAGE_SIZE);
  });

  it("getMine returns your own run in full", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "print(1)", { output: "1" }));
    const id = (await t.withIdentity(A).query(api.codeExecutions.listMine, page)).page[0]._id;
    const run = await t.withIdentity(A).query(api.codeExecutions.getMine, { id });
    expect(run).toMatchObject({ code: "print(1)", output: "1", language: "python" });
  });

  it("getMine returns null for someone else's run, and throws when signed out", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "secret A"));
    const id = (await t.withIdentity(A).query(api.codeExecutions.listMine, page)).page[0]._id;
    expect(await t.withIdentity(B).query(api.codeExecutions.getMine, { id })).toBeNull();
    await expect(t.query(api.codeExecutions.getMine, { id })).rejects.toThrow(/Not authenticated/);
  });

  it("deleteMine removes your run and leaves other rows alone", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "mine"));
    await t.mutation(api.codeExecutions.record, rec("user_A", "also mine"));
    await t.mutation(api.codeExecutions.record, rec("user_B", "theirs"));
    const me = t.withIdentity(A);
    const rows = (await me.query(api.codeExecutions.listMine, page)).page;
    const target = rows.find((r) => r.codePreview === "mine")!;
    await me.mutation(api.codeExecutions.deleteMine, { id: target._id });
    const left = await t.run((ctx) => ctx.db.query("codeExecutions").collect());
    expect(left.map((r) => r.code).sort()).toEqual(["also mine", "theirs"]);
  });

  it("deleteMine cannot delete someone else's run or work when signed out", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "secret A"));
    const id = (await t.withIdentity(A).query(api.codeExecutions.listMine, page)).page[0]._id;
    await expect(t.withIdentity(B).mutation(api.codeExecutions.deleteMine, { id })).rejects.toThrow(/Run not found/);
    await expect(t.mutation(api.codeExecutions.deleteMine, { id })).rejects.toThrow(/Not authenticated/);
    const left = await t.run((ctx) => ctx.db.query("codeExecutions").collect());
    expect(left).toHaveLength(1);
  });

  it("deleting a run twice reports it as not found", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_A", "x"));
    const me = t.withIdentity(A);
    const id = (await me.query(api.codeExecutions.listMine, page)).page[0]._id;
    await me.mutation(api.codeExecutions.deleteMine, { id });
    await expect(me.mutation(api.codeExecutions.deleteMine, { id })).rejects.toThrow(/Run not found/);
  });
});


describe("history limit", () => {
  const saved = (t: ReturnType<typeof newTest>) => t.run((ctx) => ctx.db.query("codeExecutions").collect());

  it("keeps only the newest runs, without touching other users", async () => {
    const t = newTest();
    await t.mutation(api.codeExecutions.record, rec("user_B", "other"));
    for (let i = 0; i < MAX_SAVED_RUNS + 2; i++) await t.mutation(api.codeExecutions.record, rec("user_A", `run ${i}`));
    const rows = await saved(t);
    const mine = rows.filter((r) => r.userId === "user_A").map((r) => r.code);
    expect(mine).toHaveLength(MAX_SAVED_RUNS);
    expect(mine).not.toContain("run 1");
    expect(mine).toContain("run 2");
    expect(rows.filter((r) => r.userId === "user_B")).toHaveLength(1);
  });

  it("trims a history that was already over the limit on the next save", async () => {
    const t = newTest();
    await t.run(async (ctx) => {
      for (let i = 0; i < MAX_SAVED_RUNS + 30; i++) {
        await ctx.db.insert("codeExecutions", { userId: "user_A", language: "go", code: "old" });
      }
    });
    await t.mutation(api.codeExecutions.record, rec("user_A", "new"));
    const rows = await saved(t);
    expect(rows).toHaveLength(MAX_SAVED_RUNS);
    expect(rows.map((r) => r.code)).toContain("new");
  });

  it("keeps fewer runs when they are very large", async () => {
    const t = newTest();
    const output = "x".repeat(100_000);
    const fits = Math.floor(MAX_SAVED_CHARS / (output.length + 1));
    for (let i = 0; i < fits + 3; i++) await t.mutation(api.codeExecutions.record, rec("user_A", "y", { output }));
    expect(await saved(t)).toHaveLength(fits);
  });

  it("reports when the history is full, for the caller only", async () => {
    const t = newTest();
    for (let i = 0; i < MAX_SAVED_RUNS - 1; i++) await t.mutation(api.codeExecutions.record, rec("user_A", "x"));
    const status = () => t.withIdentity(A).query(api.codeExecutions.historyStatus, {});
    expect(await status()).toEqual({ count: MAX_SAVED_RUNS - 1, full: false });
    await t.mutation(api.codeExecutions.record, rec("user_A", "x"));
    expect(await status()).toEqual({ count: MAX_SAVED_RUNS, full: true });
    expect(await t.withIdentity(B).query(api.codeExecutions.historyStatus, {})).toEqual({ count: 0, full: false });
    await expect(t.query(api.codeExecutions.historyStatus, {})).rejects.toThrow(/Not authenticated/);
  });
});
