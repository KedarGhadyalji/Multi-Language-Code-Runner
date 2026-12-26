// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LANGUAGES } from "../../src/lib/languages";
import { runOnlineCompiler } from "../../src/lib/execution/providers/onlinecompiler";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
const signal = () => new AbortController().signal;
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });

beforeEach(() => {
  vi.clearAllMocks();
  process.env.ONLINECOMPILER_API_KEY = "key";
});

describe("language allow-list", () => {
  it("has exactly the 10 supported languages, each mapped for the provider", () => {
    expect(Object.keys(LANGUAGES).sort()).toEqual(
      ["cpp", "csharp", "go", "java", "javascript", "python", "ruby", "rust", "swift", "typescript"],
    );
    for (const m of Object.values(LANGUAGES)) {
      expect(m.onlinecompiler.language && m.onlinecompiler.fileName).toBeTruthy();
    }
  });
});

describe("onlinecompiler provider", () => {
  it("sends the key in Authorization and a named file, mapping stdout", async () => {
    fetchMock.mockResolvedValueOnce(json({ run: { stdout: "ok\n", stderr: "", code: 0 } }));
    const r = await runOnlineCompiler({ language: "java", code: "class Main{}", signal: signal() });
    expect(r).toEqual({ exitCode: 0, stdout: "ok\n", stderr: "" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.onlinecompiler.io/api/v2/piston/execute");
    expect(init.headers.Authorization).toBe("key");
    expect(JSON.parse(init.body).files).toEqual([{ name: "Main.java", content: "class Main{}" }]);
  });

  it("surfaces compile errors via non-zero exit code and stderr", async () => {
    fetchMock.mockResolvedValueOnce(json({ run: { stdout: "", stderr: "error: boom", code: 1 } }));
    const r = await runOnlineCompiler({ language: "rust", code: "x", signal: signal() });
    expect(r).toMatchObject({ exitCode: 1, stderr: "error: boom" });
  });

  it("maps a timeout status to a failing result", async () => {
    fetchMock.mockResolvedValueOnce(json({ run: { stdout: "", stderr: "", code: null, status: "TO" } }));
    const r = await runOnlineCompiler({ language: "python", code: "x", signal: signal() });
    expect(r.exitCode).not.toBe(0);
    expect(r.stderr).toMatch(/Time limit/);
  });

  it("throws a config error when the key is missing", async () => {
    delete process.env.ONLINECOMPILER_API_KEY;
    await expect(runOnlineCompiler({ language: "go", code: "x", signal: signal() })).rejects.toMatchObject({ kind: "config" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("treats an error body as an upstream failure", async () => {
    fetchMock.mockResolvedValueOnce(json({ message: "invalid key" }, 401));
    await expect(runOnlineCompiler({ language: "go", code: "x", signal: signal() })).rejects.toMatchObject({ kind: "upstream" });
  });
});
