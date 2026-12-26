import { auth } from "@clerk/nextjs/server";
import { after, NextResponse } from "next/server";
import { MAX_BODY_BYTES, MAX_OUTPUT_CHARS, PROVIDER_TIMEOUT_MS } from "../../../lib/execution/config";
import { consumeRun, recordRun, type LimitDecision } from "../../../lib/execution/convexServer";
import { runOnlineCompiler } from "../../../lib/execution/providers/onlinecompiler";
import { ProviderError } from "../../../lib/execution/providers/types";
import { parseExecuteRequest } from "../../../lib/execution/validate";
import { safeLog } from "../../../lib/safeLog";

// Vercel: allow the provider call (20s) plus overhead.
export const maxDuration = 30;

// Replies hold a user's program output, so nothing along the way may store them.
const NO_STORE = { "Cache-Control": "no-store" };

const fail = (status: number, message: string, headers?: Record<string, string>) =>
  NextResponse.json({ message }, { status, headers: { ...NO_STORE, ...headers } });

// Browsers send Origin on cross-site posts, so another website cannot run code as a signed-in user.
// Tools without a browser send no Origin; they still need a valid session.
function fromOtherSite(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

const TRUNCATED = "\n... output truncated";
const cap = (text: string) =>
  text.length > MAX_OUTPUT_CHARS ? text.slice(0, MAX_OUTPUT_CHARS - TRUNCATED.length) + TRUNCATED : text;

function humanDuration(seconds: number) {
  if (seconds < 90) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  if (seconds < 5400) return `${Math.ceil(seconds / 60)} minutes`;
  return `${Math.ceil(seconds / 3600)} hours`;
}

function limitMessage(d: Extract<LimitDecision, { allowed: false }>) {
  const wait = humanDuration(d.retryAfterSeconds);
  if (d.scope === "minute") return `You're running code too quickly (limit ${d.limit} per minute). Try again in ${wait}.`;
  if (d.scope === "day") return `Daily run limit reached (${d.limit} per day). Try again in about ${wait}.`;
  return `The shared daily execution budget of Multi-Language Code Runner is used up. It resets at 00:00 UTC, in about ${wait}.`;
}

export async function POST(request: Request) {
  // 1. Authentication: the middleware does not protect this route, so check here.
  const { userId } = await auth();
  if (!userId) return fail(401, "Please sign in to run code.");
  if (fromOtherSite(request)) return fail(403, "Requests from other sites are not allowed.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return fail(415, "Content-Type must be application/json.");
  }

  // 2. Body size, checked on the real text (Content-Length can lie or be absent).
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return fail(413, "Request is too large.");
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return fail(400, "Could not read request body.");
  }
  if (raw.length > MAX_BODY_BYTES) return fail(413, "Request is too large.");

  // 3. Validation (JSON shape, language allow-list, code size).
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "Request body must be valid JSON.");
  }
  const parsed = parseExecuteRequest(body);
  if (!parsed.ok) return fail(parsed.status, parsed.message);

  // 4. Rate limit BEFORE spending a provider credit. Fail closed if the limiter is down.
  let decision: LimitDecision;
  try {
    decision = await consumeRun(userId);
  } catch (e) {
    console.error("Rate limiter unavailable:", safeLog(e));
    return fail(503, "Execution is temporarily unavailable. Please try again shortly.");
  }
  if (!decision.allowed) {
    return fail(429, limitMessage(decision), { "Retry-After": String(decision.retryAfterSeconds) });
  }

  // 5. Run on the execution service with a hard timeout.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  let result;
  try {
    result = await runOnlineCompiler({ language: parsed.language, code: parsed.code, signal: controller.signal });
  } catch (e) {
    if (e instanceof ProviderError) {
      console.error(`Execution provider failure [${e.kind}]:`, safeLog(e.detail));
      if (e.kind === "too_large") return fail(422, "Your program printed too much output. Print less and try again.");
      if (e.kind === "timeout") return fail(504, "The execution service timed out. Please try again.");
      return fail(e.kind === "config" ? 503 : 502, "The execution service is unavailable right now.");
    }
    console.error("Unexpected execution error:", safeLog(e));
    return fail(500, "Something went wrong while running your code.");
  } finally {
    clearTimeout(timer);
  }

  const failed = result.exitCode !== 0;
  const stderr = cap(result.stderr);
  const output = cap(result.stdout) || (failed ? "" : "Code executed successfully with no output.");

  // 6. History is written here, server-side, so it reflects a run that really happened.
  // It happens after the response is sent, so the person does not wait for a second database round trip.
  after(async () => {
    try {
      await recordRun({
        userId,
        language: parsed.language,
        code: parsed.code,
        output: failed ? undefined : output,
        error: failed ? stderr || cap(result.stdout) || `Exited with code ${result.exitCode}` : undefined,
      });
    } catch (e) {
      console.error("Failed to record execution history:", safeLog(e));
    }
  });

  // Response keeps the existing { run: { code, output, stderr } } contract the store reads.
  return NextResponse.json({ run: { code: result.exitCode, output, stderr } }, { headers: NO_STORE });
}
