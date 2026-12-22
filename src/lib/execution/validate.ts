import { MAX_CODE_CHARS } from "./config";
import { isSupportedLanguage } from "../languages";

export type ParsedRequest =
  | { ok: true; language: string; code: string }
  | { ok: false; status: 400 | 413; message: string };

/** Validates the already-parsed JSON body of POST /api/execute. */
export function parseExecuteRequest(body: unknown): ParsedRequest {
  if (typeof body !== "object" || body === null) {
    return { ok: false, status: 400, message: "Request body must be a JSON object." };
  }
  const { language, files } = body as { language?: unknown; files?: unknown };

  if (!isSupportedLanguage(language)) {
    return { ok: false, status: 400, message: "Unsupported language." };
  }
  const first = Array.isArray(files) ? (files[0] as { content?: unknown } | undefined) : undefined;
  if (!first || typeof first.content !== "string") {
    return { ok: false, status: 400, message: "Missing code: expected files[0].content as a string." };
  }
  if (first.content.trim().length === 0) {
    return { ok: false, status: 400, message: "Code is empty." };
  }
  if (first.content.length > MAX_CODE_CHARS) {
    return { ok: false, status: 413, message: `Code is too large (max ${MAX_CODE_CHARS.toLocaleString("en-US")} characters).` };
  }
  return { ok: true, language, code: first.content };
}
