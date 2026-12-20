import { ConvexError } from "convex/values";

// Server-only mutations (rate limiting, history writes) are public Convex functions
// because the Next.js route reaches them over HTTP, so they are guarded by a shared
// secret that only the Next.js server and this Convex deployment know.
// Set EXECUTION_SERVER_SECRET in BOTH Vercel and the Convex dashboard.
// Fails closed: if the secret is unset on Convex, every call is rejected.
export function assertServerSecret(secret: string) {
  const expected = process.env.EXECUTION_SERVER_SECRET;
  if (!expected || secret.length !== expected.length) {
    throw new ConvexError("Forbidden");
  }
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ secret.charCodeAt(i);
  }
  if (diff !== 0) throw new ConvexError("Forbidden");
}
