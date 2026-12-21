import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../convex/_generated/api";

export type LimitDecision =
  | { allowed: true; remainingToday: number }
  | { allowed: false; scope: "minute" | "day" | "global"; limit: number; retryAfterSeconds: number };

function client() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  const secret = process.env.EXECUTION_SERVER_SECRET;
  if (!url || !secret) throw new Error("Convex URL or EXECUTION_SERVER_SECRET not configured");
  return { convex: new ConvexHttpClient(url), secret };
}

export async function consumeRun(userId: string): Promise<LimitDecision> {
  const { convex, secret } = client();
  return await convex.mutation(api.rateLimit.checkAndConsume, { secret, userId });
}

export async function recordRun(entry: {
  userId: string;
  language: string;
  code: string;
  output?: string;
  error?: string;
}): Promise<void> {
  const { convex, secret } = client();
  await convex.mutation(api.codeExecutions.record, { secret, ...entry });
}
