// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@clerk/nextjs/server", () => ({ auth: () => authMock() }));

// after() only works inside a real request, so the test runs its callback right away.
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  after: (fn: () => unknown) => void fn(),
}));

const consumeRun = vi.fn();
const recordRun = vi.fn();
vi.mock("../../src/lib/execution/convexServer", () => ({
  consumeRun: (...a: unknown[]) => consumeRun(...a),
  recordRun: (...a: unknown[]) => recordRun(...a),
}));

import { POST } from "../../src/app/api/execute/route";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const post = (body: unknown, init: RequestInit = {}) =>
  POST(new Request("http://localhost/api/execute", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    ...init,
    headers: { "content-type": "application/json", ...init.headers },
  }));

const valid = (over: object = {}) => ({ language: "python", version: "x", files: [{ content: "print(1)" }], ...over });
const providerOk = (stdout = "1\n") =>
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ run: { stdout, stderr: "", code: 0 } }), { status: 200 }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  process.env.ONLINECOMPILER_API_KEY = "test-key";
  authMock.mockResolvedValue({ userId: "user_1" });
  consumeRun.mockResolvedValue({ allowed: true, remainingToday: 9 });
  recordRun.mockResolvedValue(undefined);
});

describe("POST /api/execute", () => {
  it("401s anonymous callers without touching the limiter or provider", async () => {
    authMock.mockResolvedValue({ userId: null });
    const res = await post(valid());
    expect(res.status).toBe(401);
    expect(consumeRun).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("400s invalid JSON", async () => {
    expect((await post("{nope")).status).toBe(400);
  });

  it.each([
    ["non-object body", "[]"],
    ["missing files", JSON.stringify({ language: "python" })],
    ["non-string content", JSON.stringify({ language: "python", files: [{ content: 5 }] })],
    ["empty code", JSON.stringify(valid({ files: [{ content: "   " }] }))],
  ])("400s %s", async (_n, body) => {
    expect((await post(body)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["php", "__proto__", "constructor", "", 5])("rejects unsupported language %j", async (language) => {
    const res = await post(valid({ language }));
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/Unsupported language/);
    expect(consumeRun).not.toHaveBeenCalled();
  });

  it("413s code over the size cap", async () => {
    const res = await post(valid({ files: [{ content: "x".repeat(50_001) }] }));
    expect(res.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("413s an oversized body even when Content-Length is absent", async () => {
    const res = await post(valid({ junk: "y".repeat(210_000) }));
    expect(res.status).toBe(413);
  });

  it("413s when Content-Length declares an oversized body", async () => {
    const res = await post(valid(), { headers: { "content-length": "999999" } });
    expect(res.status).toBe(413);
  });

  it("returns 429 with Retry-After and a readable message when limited, without calling the provider", async () => {
    consumeRun.mockResolvedValue({ allowed: false, scope: "day", limit: 10, retryAfterSeconds: 7200 });
    const res = await post(valid());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("7200");
    expect((await res.json()).message).toMatch(/Daily run limit reached \(10 per day\).*2 hours/);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(recordRun).not.toHaveBeenCalled();
  });

  it("explains minute and global limits distinctly", async () => {
    consumeRun.mockResolvedValue({ allowed: false, scope: "minute", limit: 5, retryAfterSeconds: 20 });
    expect((await (await post(valid())).json()).message).toMatch(/too quickly.*20 seconds/);
    consumeRun.mockResolvedValue({ allowed: false, scope: "global", limit: 20, retryAfterSeconds: 3600 });
    expect((await (await post(valid())).json()).message).toMatch(/shared daily execution budget/);
  });

  it("fails closed (503) if the rate limiter is unavailable", async () => {
    consumeRun.mockRejectedValue(new Error("convex down"));
    const res = await post(valid());
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("runs the code, returns the result shape the editor expects and records history for the verified user", async () => {
    providerOk("hello\n");
    const res = await post(valid());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ run: { code: 0, output: "hello\n", stderr: "" } });
    expect(consumeRun).toHaveBeenCalledWith("user_1");
    expect(recordRun).toHaveBeenCalledWith(expect.objectContaining({ userId: "user_1", language: "python", code: "print(1)", output: "hello\n" }));
  });

  it("records a failed run that printed nothing with a readable reason", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ run: { stdout: "", stderr: "", code: 3, status: "RE" } }), { status: 200 }),
    );
    const res = await post(valid());
    expect(res.status).toBe(200);
    expect(recordRun).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Exited with code 3", output: undefined }),
    );
  });

  it("does not mislabel output that merely contains the word 'error'", async () => {
    providerOk("0 errors found\n");
    const body = await (await post(valid())).json();
    expect(body.run.code).toBe(0);
  });

  it("ignores a client-supplied userId", async () => {
    providerOk();
    await post(valid({ userId: "someone_else" }));
    expect(recordRun).toHaveBeenCalledWith(expect.objectContaining({ userId: "user_1" }));
  });

  it.each([
    ["upstream HTTP error", () => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ message: "Daily limit reached" }), { status: 429 })), 502],
    ["non-JSON upstream", () => fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 200 })), 502],
    ["network failure", () => fetchMock.mockRejectedValueOnce(new Error("ECONNRESET")), 502],
  ])("maps provider failure (%s) to a generic error with no internals or credentials", async (_n, setup, status) => {
    setup();
    const res = await post(valid());
    expect(res.status).toBe(status);
    const text = await res.text();
    expect(text).not.toMatch(/secret|ECONNRESET|OnlineCompiler|Daily limit|test-key/i);
    expect(recordRun).not.toHaveBeenCalled();
  });

  it("returns 503 when the provider key is missing, without saying so", async () => {
    delete process.env.ONLINECOMPILER_API_KEY;
    const res = await post(valid());
    expect(res.status).toBe(503);
    expect(await res.text()).not.toMatch(/ONLINECOMPILER|key/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 504 when the provider call times out", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementationOnce((_u: string, init: RequestInit) =>
        new Promise((_res, rej) => init.signal!.addEventListener("abort", () => rej(new Error("aborted")))));
      const p = post(valid());
      await vi.advanceTimersByTimeAsync(20_001);
      expect((await p).status).toBe(504);
    } finally {
      vi.useRealTimers();
    }
  });

  it("still returns the result if history recording fails", async () => {
    providerOk();
    recordRun.mockRejectedValue(new Error("convex write failed"));
    expect((await post(valid())).status).toBe(200);
  });

  it("does not wait for the history write before answering", async () => {
    providerOk();
    recordRun.mockReturnValue(new Promise(() => {})); // never finishes
    expect((await post(valid())).status).toBe(200);
    expect(recordRun).toHaveBeenCalledTimes(1);
  });

  it("sends the key to the provider only, never back to the browser", async () => {
    providerOk();
    const res = await post(valid());
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("test-key");
    expect(await res.text()).not.toContain("test-key");
  });

  it.each(["https://evil.example", "null"])("403s a post coming from another site (%s)", async (origin) => {
    const res = await post(valid(), { headers: { origin } });
    expect(res.status).toBe(403);
    expect(consumeRun).not.toHaveBeenCalled();
  });

  it("accepts a post from its own site and tells caches not to store the reply", async () => {
    providerOk();
    const res = await post(valid(), { headers: { origin: "http://localhost" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("415s a body that is not declared as JSON", async () => {
    const res = await post(valid(), { headers: { "content-type": "text/plain" } });
    expect(res.status).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shortens long output before returning and saving it", async () => {
    providerOk("x".repeat(150_000));
    const body = await (await post(valid())).json();
    expect(body.run.output).toHaveLength(100_000);
    expect(body.run.output.endsWith("output truncated")).toBe(true);
    expect(recordRun.mock.calls[0][0].output).toHaveLength(100_000);
  });

  it("422s when the provider reply is far too large", async () => {
    providerOk("x".repeat(1_100_000));
    const res = await post(valid());
    expect(res.status).toBe(422);
    expect(recordRun).not.toHaveBeenCalled();
  });

  it("keeps secrets and request details out of the logs", async () => {
    providerOk();
    process.env.EXECUTION_SERVER_SECRET = "server-secret-value-987";
    recordRun.mockRejectedValue(new Error("bad server-secret-value-987\nValue: { code: 'print(1)' }"));
    await post(valid());
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).not.toMatch(/server-secret-value|print\(1\)/);
    delete process.env.EXECUTION_SERVER_SECRET;
  });
});
