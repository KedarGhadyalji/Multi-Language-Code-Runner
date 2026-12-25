import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/security/headers";

const nextConfig: NextConfig = {
  // Stops `next dev` writing instructions for AI coding agents into AGENTS.md.
  agentRules: false,
  experimental: {
    // Also switches off Next.js's upgrade and security reminders; `npm audit` still reports those.
    agentUpgrade: false,
  },
  // Do not advertise which framework serves the app.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders({
          clerkPublishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
          convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL,
          enforce: process.env.CSP_ENFORCE === "true",
          dev: process.env.NODE_ENV !== "production",
        }),
      },
    ];
  },
};

export default nextConfig;
