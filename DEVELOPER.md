# Developer handbook: Multi-Language Code Runner

This is the technical handbook for the project: how it works, why it is shaped this way, and how to change it without breaking it. [README.md](README.md) is the short introduction for visitors. This file is for the person maintaining the code.

**What this describes.** The code as of 27 December 2026: commit `28ec3ab` plus the commits that fix the sign-in page. Line numbers refer to that version and will drift.

**Evidence labels** used below:

| Label          | Meaning                                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| **Verified**   | Read in the code, or run and observed. Statements without a label are verified by reading the code.             |
| **Inferred**   | A reasonable reading of several details. Confidence is given.                                                   |
| **Assumption** | Plausible, but the repository cannot settle it.                                                                 |
| **Unverified** | Could not be inspected or tested (mostly anything that needs a real Clerk, Convex, Vercel or provider account). |

## Contents

1. [Project overview](#1-project-overview)
2. [Repository structure](#2-repository-structure)
3. [Architecture overview](#3-architecture-overview)
4. [Execution flow](#4-execution-flow)
5. [Request lifecycle](#5-request-lifecycle)
6. [Frontend architecture and flow](#6-frontend-architecture-and-flow)
7. [Authentication and authorization](#7-authentication-and-authorization)
8. [Database architecture](#8-database-architecture)
9. [Data lifecycle](#9-data-lifecycle)
10. [API documentation](#10-api-documentation)
11. [Business logic](#11-business-logic)
12. [State management](#12-state-management)
13. [External services and integrations](#13-external-services-and-integrations)
14. [Environment variables and configuration](#14-environment-variables-and-configuration)
15. [Error handling and failure management](#15-error-handling-and-failure-management)
16. [Security architecture](#16-security-architecture)
17. [Performance and scalability](#17-performance-and-scalability)
18. [Dependency graph](#18-dependency-graph)
19. [Important design decisions](#19-important-design-decisions)
20. [Coding patterns and conventions](#20-coding-patterns-and-conventions)
21. [How to extend the project](#21-how-to-extend-the-project)
22. [Files worth knowing](#22-files-worth-knowing)
23. [Common pitfalls and gotchas](#23-common-pitfalls-and-gotchas)
24. [Technical debt and known limitations](#24-technical-debt-and-known-limitations)
25. [Glossary](#25-glossary)
26. [Local development setup](#26-local-development-setup)
27. [Build and deployment architecture](#27-build-and-deployment-architecture)
28. [Infrastructure and production environment](#28-infrastructure-and-production-environment)
29. [Testing and quality assurance](#29-testing-and-quality-assurance)
30. [Development commands](#30-development-commands)
31. [Background processing and events](#31-background-processing-and-events)
32. [Observability and monitoring](#32-observability-and-monitoring)
33. [Debugging and troubleshooting](#33-debugging-and-troubleshooting)
34. [Unresolved questions](#34-unresolved-questions)
35. [Extension points and risks](#35-extension-points-and-risks)
36. [Keeping this document current](#36-keeping-this-document-current)

---

## 1. Project overview

A web app where a signed-in person writes a program in the browser, runs it in one of ten languages, and looks back at recent runs.

**Capabilities:** a code editor with per-language drafts and seven themes; remote execution; a history of the latest 50 runs with open-in-editor, delete, `.txt` and `.zip` download; a profile page with run statistics; per-user and site-wide run limits; light and dark mode; landing, demo, Privacy and Terms pages. New sign-ups are currently closed (section 11).

**Actors:** a visitor (sees the landing, demo, Privacy, Terms and sign-in pages), a signed-in user, Clerk (calls a webhook when an account is deleted), a daily scheduled job, and the maintainer. There is no admin role in the application.

**Technologies:** Next.js 16.5.3 (App Router), React 19.2.4, TypeScript, Clerk, Convex, Monaco 0.58.0, Zustand, Tailwind CSS 4, Framer Motion, fflate, Vitest.

**Shape in one sentence:** a Next.js app with **one** HTTP route of its own, which authenticates, rate limits and forwards code to an execution service, while everything that reads or deletes stored data goes from the browser straight to Convex.

**Design philosophy (Inferred, high confidence, from the code and its comments):** never run user code on your own servers; let specialist services hold accounts and data; keep one definition of each fact (languages, limits); fail closed where money or data is at stake; keep limits low enough for free plans.

**Boundaries:** the browser is untrusted. The Next.js server and the Convex deployment trust each other through one shared secret. OnlineCompiler.io is external and receives only code and a language.

## 2. Repository structure

| Directory                  | Responsibility                                                                            | Belongs here                                                     | Does not belong here                                                |
| -------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| `src/app/`                 | Routes, pages, the one API route                                                          | Pages, layouts, components used by one route (in `_components/`) | Reusable logic, database code                                       |
| `src/app/(root)/`          | Landing, editor, history, profile. The parentheses group routes without adding to the URL | Product screens                                                  | Sign-in, legal pages                                                |
| `src/app/(auth)/`          | The sign-in page                                                                          | Authentication screens                                           | Anything else                                                       |
| `src/app/api/execute/`     | The execution endpoint                                                                    | HTTP concerns of running code                                    | Provider details (go in `src/lib/execution/providers/`)             |
| `src/components/`          | Components shared by more than one route, and providers                                   | Frames, header pieces, error boundary                            | Page-specific components                                            |
| `src/lib/`                 | Framework-light logic                                                                     | `languages.ts`, limits, execution, export, security headers      | React components                                                    |
| `src/store/`               | The editor's Zustand store                                                                | Editor state and the run action                                  | Server data (that is Convex queries)                                |
| `src/hooks/`, `src/types/` | Small hooks and shared types                                                              | As named                                                         | Business rules                                                      |
| `convex/`                  | Database schema and every server function on stored data                                  | Queries, mutations, the webhook, the cron                        | UI code. `_generated/` is written by the Convex tool; never edit it |
| `tests/`                   | `convex/`, `execute/`, `security/`, `ui/`                                                 | One folder per layer                                             | Fixtures with real data                                             |
| `scripts/`                 | The dependency audit check used by CI                                                     | Repository tooling                                               | App code                                                            |
| `.github/workflows/`       | CI and CodeQL                                                                             | Checks                                                           | Deployment (Vercel does that)                                       |
| `public/`                  | The ten language logos, the demo video and its poster                                     | Static assets                                                    | Anything private                                                    |

`convex/` imports from `src/lib/historyLimit.ts`, so the two trees are not fully independent.

## 3. Architecture overview

```mermaid
flowchart TB
  subgraph Browser
    UI["React pages"]
    Store["Zustand editor store"]
    CC["Convex React client"]
  end
  subgraph Vercel["Next.js server"]
    Proxy["proxy.ts: Clerk middleware"]
    Route["POST /api/execute"]
    Pages["Server-rendered pages"]
  end
  subgraph Convex
    Fn["Queries and mutations"]
    DB[("codeExecutions, rateLimits")]
    Hook["/clerk-webhook"]
    Cron["Daily cron"]
  end
  Clerk["Clerk"]
  OC["OnlineCompiler.io"]
  CDN["jsDelivr: Monaco files"]

  UI --> Store
  Store -->|"code, language"| Proxy --> Route
  Route -->|"session"| Clerk
  Route -->|"shared secret"| Fn
  Route --> OC
  UI --> CC -->|"Clerk token"| Fn
  Fn --> DB
  Clerk -->|"signed user.deleted"| Hook --> Fn
  Cron --> Fn
  UI --> CDN
  UI --> Clerk
  Proxy --> Pages
```

**Layers**

1. **Presentation:** `src/app`, `src/components`.
2. **Client state:** the Zustand store for the editor; Convex's reactive cache for stored data.
3. **Server edge:** `proxy.ts` and the execute route.
4. **Execution adapter:** `src/lib/execution/`.
5. **Data and rules on data:** `convex/`.

There is no separate service or repository layer. Each Convex function queries the database directly and holds its own rule. This is a small application with a few functions; it is not a "clean" or "hexagonal" architecture, and should not be described as one.

**The two paths to Convex** are the most important thing to remember:

| Path         | Caller                                | Identity proof                     | Functions                                                            |
| ------------ | ------------------------------------- | ---------------------------------- | -------------------------------------------------------------------- |
| Server path  | Execute route, via `ConvexHttpClient` | `EXECUTION_SERVER_SECRET` argument | `rateLimit.checkAndConsume`, `codeExecutions.record`                 |
| Browser path | Convex React client                   | Clerk token checked by Convex      | `listMine`, `getMine`, `deleteMine`, `historyStatus`, `profile.mine` |

The browser path never accepts a user ID as an argument. The server path does, which is why it needs the secret.

## 4. Execution flow

There is no long-running process of our own, no worker and no CLI. There are serverless requests, Convex functions and one scheduled job.

### Startup

```mermaid
flowchart TB
  A["next build / next dev reads next.config.ts"] --> B["Security headers computed from env vars"]
  B --> C["Request arrives: proxy.ts runs clerkMiddleware"]
  C --> D["layout.tsx renders: fonts, color-mode script, ClerkProvider, ConvexClientProvider"]
  D --> E["Browser hydrates; ConvexReactClient created once per tab"]
  E --> F{"Signed in?"}
  F -->|yes| G["Workspace mounts; Monaco loads from jsDelivr"]
  F -->|no| H["Landing page"]
```

- **Configuration loading:** Next.js reads `.env.local` locally and project variables on Vercel. Convex reads only its own deployment variables.
- **Headers are fixed at build time** (`next.config.ts` calls `securityHeaders`). Changing `CSP_ENFORCE`, `NEXT_PUBLIC_CONVEX_URL` or the Clerk key needs a rebuild.
- **`NEXT_PUBLIC_*` values are inlined at build time**, in server bundles too.
- `src/app/(root)/page.tsx` decides on the server between `Landing` and `Workspace`, so a visitor does not wait for Clerk's script.
- `convex/auth.config.ts` throws at deploy time if `CLERK_JWT_ISSUER_DOMAIN` is missing.
- **Database connections and caches:** none are managed by this code.

### Scheduled and event-driven work

- `convex/crons.ts`: `rateLimit.purgeExpired`, daily at 03:00 UTC.
- `convex/http.ts`: Clerk webhook.
- `after()` in the execute route: saves history once the response has been sent.

### Shutdown

Not applicable. The app registers no signal handlers and holds no connections or queues of its own. The closest concern is that work in `after()` must finish within the function's time limit (`maxDuration = 30`).

## 5. Request lifecycle

The only application endpoint is `POST /api/execute` (`src/app/api/execute/route.ts`). The order matters: cheap rejections first, and quota is taken before money is spent.

```mermaid
sequenceDiagram
  participant B as Browser
  participant P as proxy.ts
  participant R as execute route
  participant C as Convex
  participant O as OnlineCompiler.io
  B->>P: POST /api/execute
  P->>R: request with Clerk context
  R->>R: auth() else 401
  R->>R: Origin check else 403
  R->>R: Content-Type else 415
  R->>R: size checks else 413
  R->>R: parse and validate else 400 or 413
  R->>C: checkAndConsume(secret, userId)
  alt limiter fails
    R-->>B: 503
  else over a limit
    R-->>B: 429 with Retry-After
  else allowed
    R->>O: run code, 20 s timeout
    O-->>R: stdout, stderr, status
    R-->>B: run result
    R->>C: after(): record(secret, run)
  end
```

| Step                                                             | Where (`route.ts` unless noted)                 |
| ---------------------------------------------------------------- | ----------------------------------------------- |
| Authentication                                                   | line 51                                         |
| Cross-site check (`Origin` against `x-forwarded-host` or `host`) | lines 21 to 30, 53                              |
| JSON content type                                                | line 55                                         |
| Declared and real body size (200,000)                            | lines 58 to 67                                  |
| Parse and validate                                               | lines 72 to 77, `src/lib/execution/validate.ts` |
| Rate limit                                                       | line 82, `convex/rateLimit.ts`                  |
| Provider call with `AbortController`                             | lines 91 to 108                                 |
| Output shaping (cap at 100,000 characters)                       | lines 110 to 112                                |
| History write                                                    | lines 116 to 128                                |
| Response                                                         | line 131, `Cache-Control: no-store`             |

**Differences from a conventional lifecycle:** there is no controller, service or repository split; `proxy.ts` runs Clerk's middleware but **protects no route**, so the route checks the session itself; authorization here means only "is signed in", and persistence happens after the response.

**A compile error or crash in the user's program is not an HTTP error.** It returns 200 with `run.code !== 0`.

## 6. Frontend architecture and flow

### Routes

| Path                      | File                                 | Rendering (**Verified** by build output)         |
| ------------------------- | ------------------------------------ | ------------------------------------------------ |
| `/`                       | `(root)/page.tsx`                    | Dynamic: chooses landing or editor on the server |
| `/history`                | `(root)/history/page.tsx`            | Static shell, data loaded in the browser         |
| `/profile`                | `(root)/profile/page.tsx`            | Static shell, data loaded in the browser         |
| `/sign-in/[[...sign-in]]` | `(auth)/…/page.tsx`                  | Client component with Clerk's `SignIn`           |
| `/privacy`, `/terms`      | `privacy/page.tsx`, `terms/page.tsx` | Static                                           |
| `/demo`                   | `demo/page.tsx`                      | Static; plays `public/demo.mp4`                  |

There is one layout, `src/app/layout.tsx`.

### Component hierarchy

```mermaid
flowchart TB
  L["RootLayout"] --> PT["PageTransition"]
  L --> Footer
  PT --> Home["Home"]
  Home --> Landing
  Home --> WS["Workspace"]
  WS --> Header --> HPB["HeaderProfileBtn"]
  WS --> HFN["HistoryFullNotice"] --> EAB["ExportAllButton"]
  WS --> EP["EditorPanel"]
  EP --> LS["LanguageSelector"]
  EP --> TS["ThemeSelector"]
  EP --> RB["RunButton"]
  WS --> OP["OutputPanel"]
  PT --> Demo["DemoPage"]
  PT --> SI["SignInPage"] --> Toast["SignupsClosedToast"]
  PT --> HC["HistoryClient"] --> RD["RunDetail"]
  PT --> PC["ProfileClient"]
  PC --> AC["AccountCard"]
  PC --> RS["RunStats"]
```

### How the editor screen works

1. `Workspace` renders nothing until mounted, because saved language, theme and code live in `localStorage`, which the server cannot see.
2. `EditorPanel` renders Monaco only after Clerk has loaded. `src/lib/monacoLoader.ts` pins the CDN path to version 0.58.0.
3. `onMount` calls `setEditor`, which restores the saved draft.
4. An effect on `[language, editor]` puts the saved draft, or the starter code, into the editor.
5. Every non-empty change is written to `localStorage` under `editor-code-<language>`.
6. **Run** calls `runCode()` in the store; `OutputPanel` shows running, failed, succeeded or "nothing has run yet".

### Data fetching and states

- History uses `usePaginatedQuery` (20 per page) for summaries and `useQuery` for one full run. Queries are reactive, so deleting in one tab updates another.
- History and profile each show loading, signed-out, empty, error (through `LoadErrorBoundary`) and success states.
- **Forms:** only the profile name form. It trims input, limits each field to 50 characters in the browser and calls `user.update` on Clerk.

### Design conventions

- Colors are CSS variables in `src/app/globals.css`, exposed to Tailwind with `@theme`. Dark mode is `<html data-mode="dark">`; `.dark-scope` keeps the editor and output dark in both modes.
- Shared classes: `.shell`, `.panel`, `.btn` with variants, `.field`, `.display`. Reduced motion is respected in CSS and by `MotionConfig`.
- Layouts are single column on small screens and two columns from the `lg` breakpoint.
- The color mode is applied by an inline script before first paint (`layout.tsx` lines 54 to 56), so there is no flash.

## 7. Authentication and authorization

Clerk owns sign-up, sign-in, sessions, cookies, passwords, social providers, token renewal and account deletion. **None of that is implemented here.** Which sign-in methods are enabled is a Clerk Dashboard setting (**Unverified**).

```mermaid
sequenceDiagram
  participant U as Browser
  participant K as Clerk
  participant N as Next.js server
  participant C as Convex
  U->>K: sign in
  K-->>U: session cookie
  U->>N: request with cookie
  N->>N: auth() gives userId
  U->>K: ask for a token for "convex"
  K-->>U: signed JWT
  U->>C: query with JWT
  C->>C: verify issuer and audience (auth.config.ts)
  C->>C: identity.subject is the userId
```

| Check                                      | Where                                | Protects                         |
| ------------------------------------------ | ------------------------------------ | -------------------------------- |
| `auth()` in the route                      | `route.ts:51`                        | Running code                     |
| `ctx.auth.getUserIdentity()`               | every browser-facing Convex function | Stored data                      |
| Ownership comparison                       | `codeExecutions.ts:110`, `:145`      | One user's run from another      |
| Shared secret, compared without early exit | `serverAuth.ts`                      | Server-only mutations            |
| Svix signature                             | `http.ts:31` to `41`                 | The webhook                      |
| `authorizedParties` from `APP_ORIGINS`     | `proxy.ts`                           | Sessions created for other sites |

**Frontend gating is not authorization.** `/history` and `/profile` are reachable by anyone; they show "Sign in" because the page checks, and the data is safe because Convex checks.

- **Roles and administrative access:** none. Administration happens in the Clerk, Convex and Vercel dashboards.
- **Logout:** `signOut` from the profile page. Revocation and expiry are Clerk's behaviour. **Inferred (medium):** an already-issued token stays valid until it expires.
- `getMine` returns `null` and `deleteMine` says "Run not found" for both missing and foreign runs, so IDs cannot be probed.

## 8. Database architecture

Convex, a document database. The schema is `convex/schema.ts`.

```mermaid
erDiagram
  CLERK_USER ||--o{ codeExecutions : "userId"
  CLERK_USER ||--o{ rateLimits : "inside key"
  codeExecutions {
    string userId
    string language
    string code
    string output "optional"
    string error "optional"
  }
  rateLimits {
    string key
    number count
    number windowEnd
  }
```

`CLERK_USER` is **not a table here**. The relationship is by string only, enforced by application code. There are no foreign keys, cascades or unique constraints in the database.

| Table            | Why it exists                                                      | Indexes                   |
| ---------------- | ------------------------------------------------------------------ | ------------------------- |
| `codeExecutions` | Run history. A run failed if `error` is present                    | `by_user_id`              |
| `rateLimits`     | Fixed-window counters. Keys: `u:<userId>:m`, `u:<userId>:d`, `g:d` | `by_key`, `by_window_end` |

- Every document also has Convex's `_id` and `_creationTime`. Ordering by the `by_user_id` index is ordering by creation time within a user.
- **Transactions:** each mutation is one serialized transaction. The rate limiter and the history trim rely on this.
- **Uniqueness of `key`** is by convention: `checkAndConsume` is the only writer that inserts, and `.unique()` would throw if duplicates appeared.
- **Soft deletion, seed data, migrations:** none. A schema change that existing rows do not satisfy makes the Convex push fail, so add fields as optional first, backfill, then tighten.
- **Initialization:** pushing the functions (`npx convex dev` or `deploy`) creates tables and indexes.

## 9. Data lifecycle

### A run

| Stage          | What happens                                                                                |
| -------------- | ------------------------------------------------------------------------------------------- |
| Creation       | Draft in `localStorage`; sent on Run                                                        |
| Validation     | Route: allow-list, non-empty, at most 50,000 characters. Convex `record` checks sizes again |
| Transformation | Output and error capped at 100,000 characters; empty success output becomes a message       |
| Persistence    | `record` inserts, then `trimHistory` in the same transaction                                |
| Retrieval      | `listMine` (200-character previews), `getMine` (full)                                       |
| Update         | Runs are never edited                                                                       |
| Deletion       | By the user, by trimming, or by account deletion                                            |
| Export         | `.txt` per run, `.zip` of all, built in the browser (`src/lib/runExport.ts`)                |
| Archival       | None                                                                                        |

**Trimming** (`codeExecutions.ts:16` to `33`): walking newest first, a run is deleted if it is beyond the 50th, or if the running total of characters passes 3,000,000. The newest run is always kept. At most 100 are deleted per save.

**Consistency:** history is written after the response, so a failed write means the user saw output that is not in history. This is accepted and logged.

### A usage counter

Created on a user's first run in a window, incremented per allowed run, reset logically when `windowEnd` passes, removed by the daily purge a day after expiry or when the account is deleted.

### An account

Lives in Clerk. Deletion:

```mermaid
sequenceDiagram
  participant K as Clerk
  participant H as /clerk-webhook
  participant M as users.deleteUserData
  K->>H: user.deleted (signed)
  H->>H: verify signature
  H->>M: userId
  loop 500 runs at a time
    M->>M: delete runs, schedule itself if more
  end
  M->>M: delete minute and day counters
  M->>M: schedule one more pass after 2 minutes
```

The second pass catches a run that was in flight while the account was being deleted. A copy of each run also exists at OnlineCompiler.io (365 days, according to its privacy policy as quoted on the Privacy page) and **is not deleted** by any of this.

## 10. API documentation

No versioning. The app has two HTTP endpoints and six public Convex functions.

### `POST /api/execute` (Next.js)

- **Auth:** Clerk session. **Authorization:** any signed-in user.
- **Body:** `{ "language": "<id from languages.ts>", "files": [{ "content": "<code>" }] }`. Only `files[0]` is used. Extra fields, including a `userId`, are ignored.
- **Success (200):** `{ "run": { "code": <exit code>, "output": "...", "stderr": "..." } }`
- **Errors:** `{ "message": "..." }`

| Status | Cause                                                                   |
| ------ | ----------------------------------------------------------------------- |
| 400    | Unreadable or invalid JSON, unsupported language, missing or empty code |
| 401    | Not signed in                                                           |
| 403    | `Origin` belongs to another site                                        |
| 413    | Body over 200,000 or code over 50,000 characters                        |
| 415    | Not `application/json`                                                  |
| 422    | Provider reply over 1,000,000 bytes                                     |
| 429    | Run limit; has `Retry-After`                                            |
| 500    | Unexpected execution error                                              |
| 502    | Provider failed                                                         |
| 503    | Limiter unavailable, or provider not configured                         |
| 504    | Provider timed out                                                      |

- **Side effects:** consumes one run, calls the provider, saves history.

### `POST https://<deployment>.convex.site/clerk-webhook` (Convex)

- **Auth:** Svix signature over the raw body.
- **Handles:** `user.deleted` only; other events return 200 and do nothing.
- **Responses:** 200 processed; 400 missing headers or bad signature; 500 not configured or deletion could not start.

### Convex functions

| Function                       | Type     | Auth   | Arguments                                         | Returns                                    | Notes                                    |
| ------------------------------ | -------- | ------ | ------------------------------------------------- | ------------------------------------------ | ---------------------------------------- |
| `rateLimit.checkAndConsume`    | mutation | secret | `secret, userId`                                  | allowed or denial with scope, limit, wait  | Denial consumes nothing                  |
| `codeExecutions.record`        | mutation | secret | `secret, userId, language, code, output?, error?` | nothing                                    | Rejects oversized records; trims         |
| `codeExecutions.listMine`      | query    | Clerk  | `paginationOpts`                                  | page of summaries                          | Newest first; at most 30 per page        |
| `codeExecutions.getMine`       | query    | Clerk  | `id`                                              | full run or `null`                         |                                          |
| `codeExecutions.historyStatus` | query    | Clerk  | none                                              | `count`, `full`                            | `full` means the next run may delete one |
| `codeExecutions.deleteMine`    | mutation | Clerk  | `id`                                              | nothing                                    | Error "Run not found"                    |
| `profile.mine`                 | query    | Clerk  | none                                              | totals, per-language counts, today's usage | Reads at most 50 runs                    |

Internal only (not callable from outside): `rateLimit.purgeExpired`, `users.deleteUserData`.

There is no filtering or sorting option. Browser-facing Convex functions have **no rate limit of their own**.

## 11. Business logic

### Run limits (`convex/rateLimit.ts`)

- Three windows checked together: per user per minute (default 5), per user per day (10), all users per day (20).
- Windows are fixed and aligned to UTC, so the day resets at 00:00 UTC (05:30 in India) and a user can use a full minute allowance on each side of a minute boundary.
- If any window is full, nothing is consumed and the reply names the window that resets last.
- Quota is consumed **before** the provider call and is **not returned** if the provider fails.
- `remainingToday` is returned but no screen uses it.

The defaults are deliberately low to protect a free provider plan. The global limit of 20 is shared by everyone.

### Provider result mapping (`providers/onlinecompiler.ts:45` to `53`)

The exit code is the provider's `code`; if absent, 1 when a `status` is present and 0 otherwise. Status `TO` means time limit: exit code 124 if none was given.

### History limits

See section 9. The constants are in `src/lib/historyLimit.ts`. The warning appears when 50 runs are saved, or when one more largest-possible run could exceed the size cap.

### Closed sign-ups

`SIGNUPS_OPEN` (`src/lib/signups.ts`) is `false`. It passes `withSignUp={false}` to Clerk's form, hides Clerk's own sign-up link, and shows a **Sign up** button under the form that slides the notice in at the top right. It also changes the wording there and on the landing page. Clerk's styles win over Tailwind classes, so the form is styled with style objects in `appearance.elements`. **It blocks nothing.** New accounts are refused only when Clerk's access mode is **Invite-only** (a Dashboard setting, **Unverified** here). To reopen: set the mode to Open and the flag to `true`.

### Where logic belongs

Rules about stored data belong in `convex/`. Rules about a request belong in the route or `src/lib/execution/`. Never enforce a rule only in the browser.

## 12. State management

| State                                                                                   | Where                                          | Lifetime       |
| --------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------- |
| Language, theme, font size, editor instance, output, error, running flag                | Zustand (`src/store/useCodeEditorStore.ts`)    | Tab            |
| `editor-language`, `editor-theme`, `editor-font-size`, `editor-code-<id>`, `color-mode` | `localStorage`                                 | Browser        |
| Runs and stats                                                                          | Convex React cache, reactive                   | Tab            |
| Color mode                                                                              | `<html data-mode>` plus `useSyncExternalStore` | Page           |
| Session                                                                                 | Clerk cookies                                  | Clerk settings |
| Selected run, form fields, "copied" flags                                               | Component `useState`                           | Component      |

- The store's initial values are read from `localStorage` when the module first loads in the browser.
- `openSaved` (used by "Open in editor") writes the draft, switches language and clears the editor reference, because the old Monaco instance is gone once you leave `/`. It **replaces** that language's saved draft.
- `profile.mine` is cached and does not re-run when the day changes, so `RunStats` compares `resetsAt` with the time the page opened.

## 13. External services and integrations

| Service                   | Purpose                                            | What is exchanged                                    | Authentication                           | Failure behaviour                                      |
| ------------------------- | -------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------ |
| **Clerk**                 | Accounts, sessions, profile, webhook               | Identity, tokens, `user.deleted`                     | Publishable and secret keys; Svix secret | Sign-in and every protected action stop working        |
| **Convex**                | Database, functions, cron, webhook host            | Runs, counters                                       | Clerk JWT, or shared secret              | Runs refused with 503; history and profile show errors |
| **OnlineCompiler.io**     | Runs code                                          | Code, language, file name. No name, email or user ID | API key in `Authorization`, no `Bearer`  | 502, 503, 504 or 422; no retry                         |
| **jsDelivr**              | Serves Monaco                                      | Static files; the user's IP address                  | None                                     | Editor never finishes loading                          |
| **Google Fonts**          | Fonts, downloaded **at build time** by `next/font` | None from users                                      | None                                     | Build fails if unreachable                             |
| **Cloudflare challenges** | Clerk's bot check                                  | Handled by Clerk                                     | None                                     | Sign-up may fail                                       |
| **Vercel**                | Hosting and deployment                             | All requests                                         | Project settings                         | Site down                                              |
| **GitHub Actions**        | CI, secret scan, CodeQL                            | Source code                                          | Repository                               | Checks do not run                                      |

The provider endpoint is `https://api.onlinecompiler.io/api/v2/piston/execute` (`onlinecompiler.ts:5`), with `version: "*"`. **Assumption (medium):** language versions can therefore change without notice. The language names were checked against the vendor's list on 2026-12-21 (comment in `languages.ts`).

**Retries:** this code retries nothing. **Assumption (medium):** Clerk's webhook delivery (Svix) retries on a 500.

## 14. Environment variables and configuration

Two separate stores. **Next.js** reads `.env.local` or Vercel project variables. **Convex** reads only variables set on the deployment (`npx convex env set`, or the dashboard).

### Next.js side

| Variable                                                       | Purpose                                  | Required    | Default                   | Used by                                    | Production impact                                      |
| -------------------------------------------------------------- | ---------------------------------------- | ----------- | ------------------------- | ------------------------------------------ | ------------------------------------------------------ |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`                            | Identifies the Clerk instance            | Yes         | none                      | Clerk SDK, `next.config.ts` (policy)       | Public. Wrong value breaks sign-in                     |
| `CLERK_SECRET_KEY`                                             | Server calls to Clerk                    | Yes         | none                      | Clerk SDK, `safeLog` redaction             | Secret                                                 |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `..._SIGN_UP_URL`             | Where Clerk sends people                 | Recommended | `.env.sample`: `/sign-in` | Clerk SDK                                  | Without them Clerk uses its own pages (**Assumption**) |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`, `..._AFTER_SIGN_UP_URL` | Redirect after sign-in                   | Optional    | `.env.sample`: `/`        | Clerk SDK                                  |                                                        |
| `NEXT_PUBLIC_CONVEX_URL`                                       | Convex deployment address                | Yes         | none                      | Client provider, `convexServer.ts`, policy | Supplied by `convex deploy` on Vercel                  |
| `ONLINECOMPILER_API_KEY`                                       | Provider key                             | Yes         | none                      | `onlinecompiler.ts`                        | Secret. Missing gives 503                              |
| `EXECUTION_SERVER_SECRET`                                      | Proves server calls to Convex            | Yes         | none                      | `convexServer.ts`                          | Secret. Must match Convex                              |
| `APP_ORIGINS`                                                  | Allowed session origins, comma separated | Production  | empty (check skipped)     | `proxy.ts`                                 | Wrong value rejects signed-in users                    |
| `CSP_ENFORCE`                                                  | `true` blocks; otherwise report only     | No          | report only               | `next.config.ts`                           | Read at build                                          |
| `NEXT_PUBLIC_PRIVACY_EMAIL`                                    | Contact on the Privacy page              | Recommended | GitHub issues link        | `PrivacyContact.tsx`                       | Public                                                 |
| `CONVEX_DEPLOYMENT`                                            | Selects the deployment for the CLI       | Local       | written by `convex dev`   | Convex CLI                                 | Not needed on Vercel                                   |
| `NEXT_PUBLIC_CONVEX_SITE_URL`                                  | HTTP-actions address                     | No          | written by the CLI        | Not read by this code                      |                                                        |
| `CONVEX_DEPLOY_KEY`                                            | Lets a build publish to production       | Vercel only | none                      | Convex CLI                                 | Secret; Production scope only                          |

### Convex side

| Variable                    | Purpose              | Required                   | Default | Used by                      |
| --------------------------- | -------------------- | -------------------------- | ------- | ---------------------------- |
| `CLERK_JWT_ISSUER_DOMAIN`   | Trusted token issuer | Yes (deploy fails without) | none    | `auth.config.ts`             |
| `CLERK_WEBHOOK_SECRET`      | Verifies the webhook | Yes                        | none    | `http.ts`                    |
| `EXECUTION_SERVER_SECRET`   | Checks server calls  | Yes (all refused without)  | none    | `serverAuth.ts`              |
| `RATE_LIMIT_PER_MINUTE`     | Per user per minute  | No                         | 5       | `rateLimit.ts`               |
| `RATE_LIMIT_PER_DAY`        | Per user per day     | No                         | 10      | `rateLimit.ts`, `profile.ts` |
| `RATE_LIMIT_GLOBAL_PER_DAY` | All users per day    | No                         | 20      | `rateLimit.ts`               |

A rate limit value that is not a positive whole number falls back to the default. No other variable is validated in advance; a missing one fails when first used.

`NODE_ENV` is set by the tools. In development the content policy also allows `unsafe-eval` and `ws:`.

### Settings in code

| Setting            | Value                         | File                                                     |
| ------------------ | ----------------------------- | -------------------------------------------------------- |
| Code limit         | 50,000 characters             | `execution/config.ts` **and** `convex/codeExecutions.ts` |
| Body limit         | 200,000                       | `execution/config.ts`                                    |
| Provider timeout   | 20 s                          | `execution/config.ts`                                    |
| Route time limit   | 30 s                          | `route.ts:11`                                            |
| Output cap         | 100,000 characters            | `execution/config.ts` and `codeExecutions.ts`            |
| Provider reply cap | 1,000,000 bytes               | `execution/config.ts`                                    |
| History            | 50 runs, 3,000,000 characters | `historyLimit.ts`                                        |

## 15. Error handling and failure management

| Kind                              | How it is handled                                                                                    |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Validation                        | Status and a readable `message`                                                                      |
| Provider                          | `ProviderError` with `kind` (`config`, `timeout`, `upstream`, `too_large`); detail goes to logs only |
| Limiter down                      | **Fail closed** with 503: no run without a counted quota                                             |
| History write fails               | Logged; the user still gets the result                                                               |
| Convex query fails in the browser | `LoadErrorBoundary` with "Try again" on history and profile                                          |
| Export, delete, rename fail       | A message next to the button                                                                         |
| Clipboard blocked                 | Ignored silently                                                                                     |
| Run request fails or is not JSON  | "Error running code"                                                                                 |

**Timeouts:** provider 20 s, route 30 s. **Retries:** none. **Global handler:** none; there is no `error.tsx`, so an uncaught render error shows Next.js's default error screen. `HistoryFullNotice` on the editor screen is **not** inside an error boundary (see section 24).

## 16. Security architecture

This is a description of what is implemented, **not a statement that the application is secure**. No penetration test has been done, and nothing has been tested on a deployed instance.

### Implemented (verified in code, most covered by tests)

- Session checks on the run route and every browser-facing Convex function; ownership checks on single runs.
- Server-only writes behind a shared secret that fails closed.
- Input allow-list and size limits; provider reply size limit; output cap.
- Rate limits before spending provider credit.
- Webhook signature verification over the raw body.
- Cross-site check by `Origin` and content type (CSRF defence for the run route).
- Headers: `nosniff`, `X-Frame-Options: DENY`, referrer policy, permissions policy, HSTS; `X-Powered-By` removed.
- Output is rendered as text by React, never as HTML.
- Log redaction of three secrets in the run route.
- CI: secret scan of the whole history, dependency audit, CodeQL, actions pinned to commits.

### Partial

- **Content security policy:** report-only unless `CSP_ENFORCE=true`, and it allows `'unsafe-inline'` scripts, so it limits but does not stop injected inline script.
- **Privacy controls:** users can read, download and delete runs and delete the account; the provider's copy remains.
- **Rate limiting:** only running code is limited by this app.
- **Editor supply chain:** Monaco loads from a public CDN with no integrity hash; only the version is pinned.

### Missing

- Application-level audit log, alerting, backup procedure, incident plan.
- Age verification (the Terms state 18 or older; nothing checks it).
- Integrity checking of the CDN files.

### Not applicable

File uploads, SQL (Convex has no SQL), multi-tenant organisations, AI or agent permissions, custom CORS (the app sets no CORS headers, so browsers apply the same-origin default).

### Unverified

Clerk settings (MFA, bot protection, allowed sign-in methods), GitHub repository settings (branch rules, 2FA), dashboard access control, the behaviour of the policy with a real Clerk instance.

### Assumptions

The providers secure their own services and encrypt data at rest; OnlineCompiler.io isolates code adequately; whoever holds the Convex or Vercel dashboard is trusted.

## 17. Performance and scalability

- **Measured:** nothing on a deployed instance. [RESULTS.md](RESULTS.md) has empty tables for this.
- History is paginated and returns previews; full text is fetched one run at a time.
- History is capped, so `profile.mine` and `historyStatus` can read all saved runs (up to 50).
- Saving history runs after the response.
- Connection to the CDN is opened early (`preconnect`); no streaming of program output.

**Theoretical risks (not measured):**

- Each run makes a database call before the provider call, so server and database regions should be close.
- Every run updates the single `g:d` document; heavy concurrent traffic would contend on it.
- `historyStatus` reads up to 50 whole documents and re-runs after each save.
- "Download all" makes one query per run, sequentially, and builds the zip in memory.
- The provider's response time dominates. **Inferred (high)**, from the design.

## 18. Dependency graph

```mermaid
flowchart LR
  pages["src/app pages"] --> comps["src/components"]
  pages --> store["store"]
  pages --> hooks["hooks"]
  pages --> lib["src/lib"]
  pages --> api["convex/_generated api"]
  comps --> lib
  comps --> api
  comps --> hooks["hooks"]
  store --> lib
  store --> consts["(root)/_constants"]
  route["execute route"] --> exec["lib/execution"]
  exec --> langs["lib/languages"]
  exec --> api
  convexfn["convex functions"] --> limit["lib/historyLimit"]
  nextcfg["next.config.ts"] --> headers["lib/security/headers"]
```

- **Isolated:** `lib/security/headers.ts` (no imports), `lib/languages.ts` (plain data, imported by both server and browser; keep React out of it).
- **Coupling to watch:** `convex/` imports `src/lib/historyLimit`; the store imports `THEMES` from a route folder.
- **Cycles:** `madge` reports four, all between `convex/_generated/api.d.ts` and function files. They are type-only and come from Convex's generated code.
- **Runtime packages:** `@clerk/nextjs`, `convex`, `@monaco-editor/react`, `monaco-editor` (also the audited version of the CDN copy), `next`, `react`, `react-dom`, `zustand`, `framer-motion` (sign-in stickers and reduced-motion config), `lucide-react`, `fflate` (zip), `svix` (webhook).

## 19. Important design decisions

| Decision                                                | Reason                                                           | Basis                           |
| ------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------- |
| Code runs on a third party                              | Running untrusted code safely is hard; the app never executes it | Stated (README)                 |
| One language registry                                   | Editor, API, history and provider stay in step                   | Stated (`languages.ts` comment) |
| History written only by the server                      | The browser cannot forge a run                                   | Stated (`codeExecutions.ts`)    |
| Shared secret instead of a user token for server writes | The server calls Convex over HTTP with a plain client            | Stated (`serverAuth.ts`)        |
| Limits in Convex                                        | A transaction makes check-and-consume atomic across instances    | Stated and **Inferred (high)**  |
| Session checked in the route, not middleware            | Each protected action checks for itself                          | Stated (route comment)          |
| `/` decided on the server                               | Landing page appears without waiting for Clerk                   | Stated (`page.tsx`)             |
| Name and email not copied to Convex                     | Less personal data to protect                                    | Stated (`users.ts`)             |
| Provider behind a `Provider` type                       | Another provider can be added without touching the route's flow  | **Inferred (medium)**           |
| Native `<select>` for language and theme                | Accessibility without extra code                                 | Stated (`LanguageSelector.tsx`) |

## 20. Coding patterns and conventions

- **Names:** components `PascalCase.tsx`; libraries `camelCase.ts`; route-private folders `_components`, `_constants`.
- **Imports:** `@/` means `src/`. Convex's generated API is imported by relative path.
- **Comments** explain why, in plain sentences.
- **Validation** is done where the trust boundary is, and repeated in Convex for server-written data.
- **Identity** always comes from the session or token, never from a client argument.
- **Errors to users** are short and readable; details are logged with `safeLog` in the Next.js route.
- **Responses:** success returns data; failure returns `{ message }`.
- **Database access** only through Convex functions, using an index.
- **UI:** reuse `.panel`, `.btn`, `.field`, `PageShell`; label icon buttons; handle loading, empty, error and signed-out states.
- **Injection:** there is no dependency injection framework; tests replace modules with `vi.mock`.
- **Commits:** plain imperative sentences.

## 21. How to extend the project

**A new language**

1. Add an entry to `src/lib/languages.ts` and a logo to `public/`.
2. Check the provider's name and file name for it.
3. Update the exact list in `tests/execute/providers.test.ts`.
4. Update the wording that lists languages: `layout.tsx` metadata, the README, and `ALL_STICKERS` on the sign-in page (optional).

The comment at the top of `languages.ts` says nothing else needs touching; steps 3 and 4 show that is not quite true.

**A new Convex function:** put it in the file for its subject; check identity first; use `identity.subject`; query through an index; cap what it returns; test signed-out and other-user cases.

**A new Next.js API route:** copy the order in the execute route (session, origin, content type, size, validation, limit, work). Middleware will not protect it for you.

**A new table or field:** edit `schema.ts`; add new fields as optional; **add it to `users.deleteUserData`** if it holds anything about a user; update the Privacy page.

**A new execution provider:** implement the `Provider` type in `providers/`, throw `ProviderError`, use `readJson`, add its key to `safeLog`'s list and to `.env.sample`.

**A new external origin:** add it to the right directive in `headers.ts`, or the policy will block it once enforced.

**A new setting:** read it, document it in `.env.sample`, the README and section 14.

**A shared component or utility:** move it to `src/components` or `src/lib` when a second place needs it.

**Tests:** see section 29.

## 22. Files worth knowing

| Area                    | Files                                                                             |
| ----------------------- | --------------------------------------------------------------------------------- |
| Running code            | `src/app/api/execute/route.ts`, `src/lib/execution/`                              |
| Data and rules          | `convex/schema.ts`, `codeExecutions.ts`, `rateLimit.ts`, `users.ts`               |
| Identity                | `src/proxy.ts`, `convex/auth.config.ts`, `convex/serverAuth.ts`, `convex/http.ts` |
| Single sources of truth | `src/lib/languages.ts`, `historyLimit.ts`, `execution/config.ts`                  |
| Editor                  | `src/store/useCodeEditorStore.ts`, `EditorPanel.tsx`, `monacoLoader.ts`           |
| Security and build      | `next.config.ts`, `src/lib/security/headers.ts`, `vercel.json`                    |
| Look                    | `src/app/globals.css`                                                             |
| Quality                 | `.github/workflows/`, `scripts/`, `vitest.config.mts`, `.gitleaks.toml`           |

## 23. Common pitfalls and gotchas

- **Convex does not read `.env.local`.** Set its variables on the deployment.
- **The secret must match on both sides.** A mismatch shows as 503 "temporarily unavailable" on every run.
- **The JWT audience is `convex`.** Without Clerk's Convex integration, history looks signed out.
- **Rebuild after changing** `CSP_ENFORCE` or any `NEXT_PUBLIC_*` value.
- **20 runs a day for everyone** by default. Testing can use up the whole site's budget.
- **Monaco's version appears in two places** (`package.json`, `monacoLoader.ts`); a test fails if they differ.
- **Clerk's colors are repeated** in the sign-in page; change them with `globals.css`.
- **An empty editor is not saved.** Clearing all code and reloading brings the old draft back.
- **"Open in editor" overwrites** that language's draft.
- **Running tests with `NODE_ENV=production` fails** (27 failures, **Verified** on 26 December 2026). `vercel.json` sets `NODE_ENV=test` for that reason.
- **Every push to `main` deploys** once Vercel is connected, including the Convex functions.
- **A Vercel rollback does not roll back Convex.**
- **`npm run build` needs internet access** for Google Fonts.
- **`AGENTS.md` generation is switched off** in `next.config.ts` (`agentRules: false`).

## 24. Technical debt and known limitations

| Issue                                                                                          | Where                                      | Why it matters                                                                                                                                       | Suggested change                                                  |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Saved language is not validated on load (**Verified** by reading; not reproduced in a browser) | `useCodeEditorStore.ts:16`                 | A stored ID that is no longer supported would make `EditorPanel` read an undefined entry and crash the editor. Matters if a language is ever removed | Use `isSupportedLanguage`, as `openSaved` does                    |
| Editor screen has no error boundary                                                            | `Workspace.tsx`                            | A failing `historyStatus` query would take down the whole screen                                                                                     | Wrap the notice in `LoadErrorBoundary` or render nothing on error |
| Code and output limits are defined twice                                                       | `execution/config.ts`, `codeExecutions.ts` | They can drift; only the output pair has a test                                                                                                      | Define once                                                       |
| README says Node 20.9 or newer works; `package.json` now asks for 22                           | `README.md`, `package.json`                | npm warns on 20; the two statements disagree                                                                                                         | Say 22 in both                                                    |
| Webhook errors are logged without redaction                                                    | `http.ts:39`, `:47`                        | Inconsistent with the route                                                                                                                          | Log a short message only                                          |
| No end-to-end tests                                                                            | `tests/`                                   | Real sign-in, editor and deployment are unproven                                                                                                     | A small browser test of sign-in and run                           |
| `editor` is typed with the Monaco namespace type                                               | `types/index.ts:22`                        | Type checking does not help on editor calls                                                                                                          | Use the editor instance type                                      |
| Unused return value `remainingToday`                                                           | `rateLimit.ts:84`                          | Harmless                                                                                                                                             | Show it, or remove it                                             |
| DOMPurify advisories inside Monaco                                                             | dependency                                 | Accepted until 2027-03-31; CI fails after that                                                                                                       | Upgrade Monaco when fixed                                         |
| `proxy.ts` comment typo                                                                        | `proxy.ts` matcher                         | Cosmetic                                                                                                                                             | Fix when editing                                                  |

Product limits (by design): no standard input, one file per run, 50 runs of history, output cut at 100,000 characters, fixed UTC windows.

## 25. Glossary

| Term                | Meaning                                                                              |
| ------------------- | ------------------------------------------------------------------------------------ |
| Run                 | One execution and its saved record (`codeExecutions`)                                |
| Provider            | The external service that runs code                                                  |
| Piston              | The request format of the provider's endpoint                                        |
| Server secret       | `EXECUTION_SERVER_SECRET`                                                            |
| Window              | A minute or a UTC day in which runs are counted                                      |
| Global limit        | The daily budget shared by all users                                                 |
| Draft               | Unrun code kept in `localStorage` per language                                       |
| Query, mutation     | Convex read and write functions; `internal*` ones are not public                     |
| Deployment (Convex) | One backend with its own data and variables; development and production are separate |
| Report-only         | A content security policy that logs instead of blocking                              |
| `userId`            | Clerk's user ID, the token's `subject`                                               |
| Paper & Ink         | The visual design                                                                    |

## 26. Local development setup

**Needs:** Node.js 22, npm, Git, and accounts at Clerk, Convex and OnlineCompiler.io.

```bash
git clone https://github.com/KedarGhadyalji/Multi-Language-Code-Runner.git
cd Multi-Language-Code-Runner
npm install
cp .env.sample .env.local     # PowerShell: Copy-Item .env.sample .env.local
```

1. In Clerk, create an application and activate the **Convex integration**.
2. Run `npx convex dev` once; it writes the Convex addresses to `.env.local`. It may stop until the next step is done.
3. Set `CLERK_JWT_ISSUER_DOMAIN` and `EXECUTION_SERVER_SECRET` with `npx convex env set NAME value`.
4. Fill `.env.local` (section 14). Make a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
5. For the webhook, add an endpoint in Clerk for `user.deleted` at `https://<dev-deployment>.convex.site/clerk-webhook` and set `CLERK_WEBHOOK_SECRET`.
6. Keep `npx convex dev` running in one terminal and `npm run dev` in another. Open <http://localhost:3000>.

Database migrations and seed data: none. **Unverified here:** every step that needs an account.

## 27. Build and deployment architecture

```mermaid
flowchart LR
  Dev["git push to main"] --> GH["GitHub"]
  GH --> CI["CI and CodeQL"]
  GH --> V["Vercel build"]
  V --> T["typecheck, lint, test"]
  T --> Bld["next build with the production Convex URL"]
  Bld --> CD["Convex functions pushed"]
  CD --> Live["Site on vercel.app"]
```

`vercel.json` sets the build command: `npx convex deploy --cmd 'NODE_ENV=test npm run verify && npm run build'`. If the command fails, the functions are not pushed. Only `main` is deployed. CI and Vercel run **independently**: a CI failure in the audit, secret scan or CodeQL does not stop a deployment.

**Intended target:** a personal demo on a `.vercel.app` address with Clerk **development** keys, because Clerk production needs a domain you own. Development instances are limited to 100 users and are not meant for production, according to Clerk's documentation.

**First-time steps** are in the README under "Deploying a demo to Vercel". Order matters: create the Convex production deployment and set its variables **before** the first Vercel build.

**Environments:** local (development Convex, `.env.local`) and production (production Convex, Vercel variables). No staging or preview.

**Rollback:** Vercel can restore an earlier site build; Convex is separate, so revert the commit and push to restore functions. Data is not versioned.

**Unverified:** this pipeline has not been run. Containers, reverse proxies and load balancers: none of our own.

## 28. Infrastructure and production environment

| Component                                       | Hosted by         |
| ----------------------------------------------- | ----------------- |
| Pages, static files, `/api/execute`, middleware | Vercel            |
| Database, functions, cron, webhook              | Convex            |
| Identity                                        | Clerk             |
| Code execution                                  | OnlineCompiler.io |
| Editor files                                    | jsDelivr          |

All communication is HTTPS, or secure WebSocket for Convex's live queries. There is **no** infrastructure-as-code beyond `vercel.json` and `convex.json`, no orchestration, no health or readiness endpoint, no file storage and no cache server. The Vercel function region defaults to `iad1` (**from Vercel's documentation**); match it to the Convex region.

## 29. Testing and quality assurance

**Verified on 27 December 2026:** 128 tests in 14 files pass.

| Folder            | Environment                                   | Covers                                                    |
| ----------------- | --------------------------------------------- | --------------------------------------------------------- |
| `tests/convex/`   | `edge-runtime` with `convex-test` (in memory) | History, limits, profile, deletion, webhook               |
| `tests/execute/`  | `node`                                        | Route, provider adapter, language registry                |
| `tests/security/` | `node`                                        | Headers, matching versions, audit rules, pinned actions   |
| `tests/ui/`       | `jsdom` with Testing Library                  | History, profile, legal wording, demo and closed sign-ups |

- `tests/convex/setup.ts` provides `newTest()` and a test secret, and leaves out `auth.config.ts`.
- External services are always mocked; no test uses a network service or a real account.
- A test file picks its environment with `// @vitest-environment …`.
- **Static analysis:** TypeScript strict, ESLint (Next.js rules), CodeQL. No formatter is configured.

**CI** (`ci.yml`): install with `npm ci`, dependency audit, type-check, lint, test, build; a separate job scans the Git history with gitleaks. Both workflows also run weekly.

**Not tested:** the editor and run button in a browser, `useCodeEditorStore.runCode`, sign-in, real Clerk, Convex or provider behaviour, deployment.

**Adding a test:** put it in the folder for its layer, mock the outside world, and test the refusal cases, not only success.

## 30. Development commands

| Command                         | Purpose                                          | When                                 | Verified                             |
| ------------------------------- | ------------------------------------------------ | ------------------------------------ | ------------------------------------ |
| `npm install`                   | Install                                          | After cloning or a dependency change | Not re-run for this document         |
| `npx convex dev`                | Push functions to development, watch             | While developing                     | No (needs account)                   |
| `npm run dev`                   | Development server                               | While developing                     | No (needs keys)                      |
| `npm run build`                 | Production build                                 | Before release                       | Yes, with the font download replaced |
| `npm start`                     | Serve the build                                  | Local production check               | Yes, earlier, with test values       |
| `npm run typecheck`             | Types                                            | Before committing                    | Yes                                  |
| `npm run lint`                  | Lint                                             | Before committing                    | Yes                                  |
| `npm test`                      | Tests                                            | Before committing                    | Yes                                  |
| `npm run verify`                | The three above                                  | Before committing                    | Yes                                  |
| `npm run audit:check`           | Dependency advisories                            | Before release                       | Yes                                  |
| `npx convex env set NAME value` | Set a backend variable (`--prod` for production) | Setup                                | No                                   |
| `npx convex deploy`             | Publish backend to production                    | Normally done by Vercel              | No                                   |

No scripts exist for formatting, migrations or seeding. Code generation in `convex/_generated` is done by the Convex CLI.

## 31. Background processing and events

There are no queues or separate workers. Convex's scheduler does the background work.

| Job                      | Trigger                                              | Idempotent                    | On failure                                      |
| ------------------------ | ---------------------------------------------------- | ----------------------------- | ----------------------------------------------- |
| `rateLimit.purgeExpired` | Daily 03:00 UTC; reschedules itself per 500 rows     | Yes                           | Runs again next day                             |
| `users.deleteUserData`   | Webhook; reschedules itself; one delayed second pass | Yes                           | Visible in Convex logs; no dead-letter handling |
| `after()` history write  | Each successful provider call                        | No (a repeat would add a row) | Logged, run is lost from history                |

If the webhook is never delivered (endpoint missing or wrong secret), the user's runs **stay in the database**. Check Clerk's delivery log, then remove them from the Convex dashboard.

## 32. Observability and monitoring

- **Logs:** `console.error` only. Next.js logs are in Vercel; Convex function logs are in the Convex dashboard; webhook deliveries are in Clerk. The browser console shows load errors and content-policy reports.
- **Log lines to search for:** `Rate limiter unavailable`, `Execution provider failure [kind]`, `Unexpected execution error`, `Failed to record execution history`, `Missing CLERK_WEBHOOK_SECRET`, `Error verifying webhook`, `Error deleting user data`.
- **Not implemented:** log levels, metrics, tracing, health endpoint, alerting, audit trail, error reporting service. A failure is noticed only if someone looks.

## 33. Debugging and troubleshooting

| Symptom                                                | Likely cause                                                         | Where to look and what to do                                                       |
| ------------------------------------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Convex push fails mentioning `CLERK_JWT_ISSUER_DOMAIN` | Variable not set on that deployment                                  | Set it, push again                                                                 |
| Every run: "temporarily unavailable" (503)             | Secret mismatch, wrong Convex URL, Convex down                       | Log "Rate limiter unavailable"; compare the secret on both sides                   |
| Run: "execution service is unavailable"                | Missing or rejected provider key, provider error                     | Log "Execution provider failure" and its kind                                      |
| 429 sooner than expected                               | Shared global limit, or limits not raised                            | `rateLimits` table; `RATE_LIMIT_*`                                                 |
| 401 although signed in                                 | Missing Clerk keys, or `APP_ORIGINS` not equal to the address in use | Vercel variables; redeploy after changes                                           |
| History says "Sign in" although signed in              | Convex integration off, or wrong issuer domain                       | Clerk dashboard; `npx convex env list --names-only`                                |
| Output shown but missing from history                  | History write failed                                                 | Log "Failed to record execution history"                                           |
| Editor stays on "Loading the editor..."                | CDN blocked, or policy blocking                                      | Browser console and network tab                                                    |
| Sign-in form broken after enforcing the policy         | A source is missing from `headers.ts`                                | Console message names the directive; unset `CSP_ENFORCE`, redeploy, add the source |
| Deleted user's runs remain                             | Webhook not delivered                                                | Section 31                                                                         |
| `npm run build` fails on fonts                         | No access to Google Fonts                                            | Check the network                                                                  |
| Tests fail with "React.act is not a function"          | `NODE_ENV=production`                                                | Run with `NODE_ENV=test`                                                           |
| Vercel build fails                                     | A check failed, or missing `CONVEX_DEPLOY_KEY` or a variable         | Build log; run `npm run verify` locally                                            |
| `npm ci` fails in CI                                   | Lockfile out of step with `package.json`                             | Run `npm install`, commit both                                                     |
| CI audit fails                                         | New advisory, or an accepted one expired                             | `scripts/audit-rules.mjs`; review before accepting                                 |
| Slow runs                                              | Provider time, or distant regions                                    | Network tab timing; region settings                                                |

## 34. Unresolved questions

**Not settled by the repository**

- Is Rule 8(3) of India's Digital Personal Data Protection Rules a duty to keep personal data and logs for a year even after deletion? The app deletes immediately. Needs a lawyer; the main duties start on 13 May 2027.
- Is an 18-or-older statement enough?
- Which OnlineCompiler.io plan and quota apply, and do they justify the default limits?
- Is there a way to get back deleted or damaged Convex data? No procedure is written.

**Not inspected (no access)**

- Clerk, Convex, Vercel and GitHub settings.
- Any deployed behaviour.
- The logo images in `public/` were not reviewed. `convex/_generated/`, `node_modules/`, build output and `package-lock.json` were not read line by line.

## 35. Extension points and risks

| Extension point           | Safe way                                                                         |
| ------------------------- | -------------------------------------------------------------------------------- |
| `LANGUAGES`               | Add entries; never reuse or rename an ID, because saved runs and drafts store it |
| `Provider` type           | New file in `providers/`; keep the route's order                                 |
| `securityHeaders` options | Add sources narrowly                                                             |
| `PageShell`, `LegalPage`  | New pages with the same frame                                                    |
| Convex modules            | New subject, new file                                                            |

**Keep isolated:** provider details, `languages.ts` (no React), server-only secrets (never `NEXT_PUBLIC_`).

**Potential breaking changes:** the `{ run: … }` response shape is read by the store; rate limit key formats are read by `profile.mine` and `users.deleteUserData`; table and field names are stored data.

**Hard to reverse:** the choice of Clerk (user IDs are stored in every row) and of Convex (its functions are the whole data layer). Moving either means migrating data and rewriting `convex/`.

## 36. Keeping this document current

Documentation changes in the same commit as the code it describes.

The demo video was filmed on a copy of the app with a stand-in account, data and code runner. Film it again when a screen it shows changes noticeably.

| If you change                 | Update                             |
| ----------------------------- | ---------------------------------- |
| Route, request or response    | 5, 10, 15                          |
| Convex function               | 7, 10, 11                          |
| Schema                        | 8, 9, and the Privacy page         |
| Environment variable or limit | 14, `.env.sample`, README          |
| Service or external origin    | 13, 16, `headers.ts`, Privacy page |
| Deployment or CI              | 27, 29, 30                         |
| Language                      | 21 if the steps change             |
| A fixed issue                 | 24                                 |

Diagrams are Mermaid text: edit them with the code and preview them on GitHub. Refresh the "What this describes" line, and prefer function names over line numbers when a reference keeps drifting.
