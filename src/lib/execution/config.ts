// Tunables for /api/execute. Limits on *how often* a user may run live in Convex
// (convex/rateLimit.ts); limits on *what* a request may contain live here.
export const MAX_CODE_CHARS = 50_000;
// Whole request body (JSON overhead included). Checked before parsing.
export const MAX_BODY_BYTES = 200_000;
export const PROVIDER_TIMEOUT_MS = 20_000;

export type ProviderName = "jdoodle" | "onlinecompiler";

export function getProviderName(): ProviderName {
  return process.env.EXECUTION_PROVIDER === "onlinecompiler" ? "onlinecompiler" : "jdoodle";
}
