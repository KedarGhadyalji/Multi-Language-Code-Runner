import { LANGUAGES } from "../../languages";
import { readJson } from "./readJson";
import { ProviderError, type Provider } from "./types";

export const runJdoodle: Provider = async ({ language, code, signal }) => {
  const clientId = process.env.JDOODLE_CLIENT_ID;
  const clientSecret = process.env.JDOODLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new ProviderError("config", "JDoodle credentials missing");

  const map = LANGUAGES[language].jdoodle;
  let res: Response;
  try {
    res = await fetch("https://api.jdoodle.com/v1/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, clientSecret, script: code, language: map.language, versionIndex: map.versionIndex }),
      signal,
    });
  } catch (e) {
    if (signal.aborted) throw new ProviderError("timeout", "JDoodle request timed out");
    throw new ProviderError("upstream", `JDoodle network error: ${(e as Error).message}`);
  }

  let data: { output?: unknown; statusCode?: unknown; error?: unknown };
  try {
    data = await readJson(res);
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    if (signal.aborted) throw new ProviderError("timeout", "JDoodle request timed out");
    throw new ProviderError("upstream", `JDoodle returned non-JSON (HTTP ${res.status})`);
  }

  // Quota/credential problems come back as an error body or non-2xx, with no `output`.
  if (!res.ok || typeof data.output !== "string" || (typeof data.statusCode === "number" && data.statusCode !== 200)) {
    throw new ProviderError("upstream", `JDoodle error (HTTP ${res.status}): ${String(data.error ?? data.statusCode ?? "unknown")}`);
  }

  // JDoodle gives no exit code, so we do NOT guess success/failure from the text
  // (the old "contains 'error'" heuristic mislabeled normal output). Output is shown as-is.
  return { exitCode: 0, stdout: data.output, stderr: "" };
};
