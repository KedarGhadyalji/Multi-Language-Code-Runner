import { LANGUAGES } from "../../languages";
import { readJson } from "./readJson";
import { ProviderError, type Provider } from "./types";

const ENDPOINT = "https://api.onlinecompiler.io/api/v2/piston/execute";

interface PistonRun {
  stdout?: unknown;
  stderr?: unknown;
  code?: unknown;
  status?: unknown;
}

export const runOnlineCompiler: Provider = async ({ language, code, signal }) => {
  const apiKey = process.env.ONLINECOMPILER_API_KEY;
  if (!apiKey) throw new ProviderError("config", "ONLINECOMPILER_API_KEY missing");

  const map = LANGUAGES[language].onlinecompiler;
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      // Vendor docs show the raw key in Authorization, with no "Bearer" prefix.
      headers: { "Content-Type": "application/json", Authorization: apiKey },
      body: JSON.stringify({ language: map.language, version: "*", files: [{ name: map.fileName, content: code }] }),
      signal,
    });
  } catch (e) {
    if (signal.aborted) throw new ProviderError("timeout", "OnlineCompiler request timed out");
    throw new ProviderError("upstream", `OnlineCompiler network error: ${(e as Error).message}`);
  }

  let data: { run?: PistonRun; message?: unknown };
  try {
    data = await readJson(res);
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    if (signal.aborted) throw new ProviderError("timeout", "OnlineCompiler request timed out");
    throw new ProviderError("upstream", `OnlineCompiler returned non-JSON (HTTP ${res.status})`);
  }
  if (!res.ok || !data.run) {
    throw new ProviderError("upstream", `OnlineCompiler error (HTTP ${res.status}): ${String(data.message ?? "no run result")}`);
  }

  const { run } = data;
  const status = typeof run.status === "string" ? run.status : null;
  let exitCode = typeof run.code === "number" ? run.code : status ? 1 : 0;
  let stderr = typeof run.stderr === "string" ? run.stderr : "";
  if (status === "TO") {
    exitCode = exitCode || 124;
    stderr = stderr || "Time limit exceeded.";
  }
  return { exitCode, stdout: typeof run.stdout === "string" ? run.stdout : "", stderr };
};
