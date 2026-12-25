import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stops `next dev` writing instructions for AI coding agents into AGENTS.md.
  agentRules: false,
  experimental: {
    // Also switches off Next.js's upgrade and security reminders; `npm audit` still reports those.
    agentUpgrade: false,
  },
};

export default nextConfig;
