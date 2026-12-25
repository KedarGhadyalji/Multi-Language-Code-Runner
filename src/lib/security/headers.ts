// Response headers that tell the browser what this app is allowed to load and who may embed it.
// Plain functions with no imports, so next.config.ts can use them and tests can check them.

interface Options {
  clerkPublishableKey?: string;
  convexUrl?: string;
  /** false: the browser only reports what the content policy would block. true: it blocks it. */
  enforce: boolean;
  dev: boolean;
}

// A Clerk publishable key is "pk_test_" or "pk_live_" followed by the base64 of "<clerk host>$".
export function clerkHost(publishableKey?: string): string | null {
  const encoded = publishableKey?.split("_")[2];
  if (!encoded) return null;
  try {
    const host = atob(encoded).replace(/\$$/, "");
    return /^[a-z0-9.-]+$/i.test(host) ? host : null;
  } catch {
    return null;
  }
}

export function contentSecurityPolicy({ clerkPublishableKey, convexUrl, enforce, dev }: Options): string {
  const host = clerkHost(clerkPublishableKey);
  const clerk = host ? [`https://${host}`] : [];
  const convex = convexUrl ? [new URL(convexUrl).origin, new URL(convexUrl).origin.replace(/^http/, "ws")] : [];
  const cdn = "https://cdn.jsdelivr.net"; // the code editor
  const captcha = "https://challenges.cloudflare.com"; // Clerk's bot check

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js and Clerk add small inline scripts, so 'unsafe-inline' is needed without per-request nonces.
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : []), cdn, captcha, ...clerk],
    "style-src": ["'self'", "'unsafe-inline'", cdn],
    "img-src": ["'self'", "data:", "blob:", "https://img.clerk.com"],
    "font-src": ["'self'", "data:", cdn],
    "connect-src": ["'self'", ...convex, ...clerk, "https://clerk-telemetry.com", cdn, ...(dev ? ["ws:"] : [])],
    "worker-src": ["'self'", "blob:", "data:"],
    "frame-src": ["'self'", captcha],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    // Browsers ignore this one in report-only mode; X-Frame-Options covers that case.
    ...(enforce ? { "frame-ancestors": ["'none'"] } : {}),
  };

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

export function securityHeaders(options: Options) {
  return [
    {
      key: options.enforce ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only",
      value: contentSecurityPolicy(options),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    // Browsers only act on this over HTTPS, so it does nothing on localhost.
    { key: "Strict-Transport-Security", value: "max-age=31536000" },
  ];
}
