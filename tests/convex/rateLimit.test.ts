import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import { newTest, SECRET } from "./setup";

const T0 = Date.UTC(2026, 5, 1, 12, 0, 30); // 12:00:30 UTC
const MIN = 60_000;
const DAY = 86_400_000;

type T = ReturnType<typeof newTest>;
const consume = (t: T, userId: string, secret = SECRET) =>
  t.mutation(api.rateLimit.checkAndConsume, { secret, userId });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  process.env.EXECUTION_SERVER_SECRET = SECRET;
  process.env.RATE_LIMIT_PER_MINUTE = "3";
  process.env.RATE_LIMIT_PER_DAY = "5";
  process.env.RATE_LIMIT_GLOBAL_PER_DAY = "8";
});
afterEach(() => {
  vi.useRealTimers();
  delete process.env.RATE_LIMIT_PER_MINUTE;
  delete process.env.RATE_LIMIT_PER_DAY;
  delete process.env.RATE_LIMIT_GLOBAL_PER_DAY;
});

describe("checkAndConsume", () => {
  it("rejects a wrong secret", async () => {
    await expect(consume(newTest(), "u1", "bad")).rejects.toThrow(/Forbidden/);
  });

  it("allows up to the per-minute limit then blocks with a retry time", async () => {
    const t = newTest();
    for (let i = 0; i < 3; i++) expect((await consume(t, "u1")).allowed).toBe(true);
    const r = await consume(t, "u1");
    expect(r).toMatchObject({ allowed: false, scope: "minute", limit: 3 });
    // now = 12:00:30 -> window ends 12:01:00 -> 30s
    expect(r.allowed === false && r.retryAfterSeconds).toBe(30);
  });

  it("resets the minute window", async () => {
    const t = newTest();
    for (let i = 0; i < 3; i++) await consume(t, "u1");
    expect((await consume(t, "u1")).allowed).toBe(false);
    vi.setSystemTime(T0 + MIN); // next minute
    expect((await consume(t, "u1")).allowed).toBe(true);
  });

  it("enforces the per-day limit across minutes and resets at UTC midnight", async () => {
    const t = newTest();
    for (let i = 0; i < 5; i++) {
      vi.setSystemTime(T0 + i * 2 * MIN);
      expect((await consume(t, "u1")).allowed).toBe(true);
    }
    vi.setSystemTime(T0 + 20 * MIN);
    const r = await consume(t, "u1");
    expect(r).toMatchObject({ allowed: false, scope: "day", limit: 5 });
    vi.setSystemTime(Math.floor(T0 / DAY) * DAY + DAY + 1000); // just after midnight UTC
    expect((await consume(t, "u1")).allowed).toBe(true);
  });

  it("gives each user an independent limit", async () => {
    const t = newTest();
    for (let i = 0; i < 3; i++) await consume(t, "u1");
    expect((await consume(t, "u1")).allowed).toBe(false);
    expect((await consume(t, "u2")).allowed).toBe(true);
  });

  it("enforces the shared global budget across users", async () => {
    const t = newTest();
    for (let i = 0; i < 8; i++) {
      vi.setSystemTime(T0 + i * 2 * MIN);
      expect((await consume(t, `u${i}`)).allowed).toBe(true);
    }
    const r = await consume(t, "fresh-user");
    expect(r).toMatchObject({ allowed: false, scope: "global", limit: 8 });
  });

  it("does not consume quota when denied", async () => {
    const t = newTest();
    for (let i = 0; i < 3; i++) await consume(t, "u1");
    for (let i = 0; i < 10; i++) await consume(t, "u1"); // denied, should not count
    const rows = await t.run((c) => c.db.query("rateLimits").collect());
    expect(rows.find((r) => r.key === "g:d")?.count).toBe(3);
  });

  it("never admits more than the limit for simultaneous calls (relies on Convex transactions; convex-test itself serializes)", async () => {
    const t = newTest();
    const results = await Promise.all(Array.from({ length: 10 }, () => consume(t, "u1")));
    expect(results.filter((r) => r.allowed)).toHaveLength(3);
  });

  it("falls back to defaults for invalid env values", async () => {
    process.env.RATE_LIMIT_PER_MINUTE = "abc";
    const t = newTest();
    for (let i = 0; i < 5; i++) expect((await consume(t, "u1")).allowed).toBe(true); // default 5/min
    expect((await consume(t, "u1")).allowed).toBe(false);
  });
});

describe("purgeExpired", () => {
  it("removes windows that expired over a day ago and keeps current ones", async () => {
    const t = newTest();
    await consume(t, "old");
    vi.setSystemTime(T0 + 3 * DAY);
    await consume(t, "new");
    await t.mutation(internal.rateLimit.purgeExpired, {});
    const keys = (await t.run((c) => c.db.query("rateLimits").collect())).map((r) => r.key);
    expect(keys.some((k) => k.includes("old"))).toBe(false);
    expect(keys.some((k) => k.includes("new"))).toBe(true);
  });
});
