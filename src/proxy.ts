import { clerkMiddleware } from '@clerk/nextjs/server'

// The sites allowed to use a signed-in session, for example "https://example.com".
// Set APP_ORIGINS in production (comma separated). Left empty, Clerk skips this check.
const authorizedParties = process.env.APP_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean)

export default clerkMiddleware(authorizedParties?.length ? { authorizedParties } : {})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
    //tes Always run for Clerk-specific frontend API rou
    '/__clerk/(.*)',
  ],
}