import { AuthConfig } from "convex/server";

// Fail loudly instead of silently trusting a hard-coded dev Clerk instance.
// Set CLERK_JWT_ISSUER_DOMAIN in the Convex dashboard (per deployment).
const domain = process.env.CLERK_JWT_ISSUER_DOMAIN;
if (!domain) {
  throw new Error(
    "CLERK_JWT_ISSUER_DOMAIN is not set on this Convex deployment.",
  );
}

const authConfig: AuthConfig = {
  providers: [
    {
      domain,
      applicationID: "convex",
    },
  ],
};

export default authConfig;
