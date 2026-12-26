# Multi-Language Code Runner

[![CI](https://github.com/KedarGhadyalji/Multi-Language-Code-Runner/actions/workflows/ci.yml/badge.svg)](https://github.com/KedarGhadyalji/Multi-Language-Code-Runner/actions/workflows/ci.yml)

Write code in your browser, run it in one of ten languages, and look back at your recent runs. Sign-in is required, and all runs are rate limited per user and across the whole app.

Built with Next.js, Clerk, Convex and the Monaco editor. The code itself is executed by a third-party service (JDoodle or OnlineCompiler.io), never on this app's own servers.

<!-- Demo GIF: record a short screen capture, save it as docs/demo.gif, then replace this comment with:
![Demo](docs/demo.gif)
-->

## Features

- **Ten languages:** JavaScript, TypeScript, Python, Java, Go, Rust, C++, C#, Ruby and Swift. The list lives in one file, [`src/lib/languages.ts`](src/lib/languages.ts), and the editor, the API and both providers all read from it.
- **Monaco editor** with seven themes (Ink, the default, Paper, VS Dark, VS Light, GitHub Dark, Monokai and Solarized Dark), adjustable font size and a reset-to-default button. Your code, language, theme and font size are remembered in the browser.
- **Run history** at `/history`: your latest 50 runs are saved with their output or error. You can open a past run back in the editor, download it as `.txt` (or all of them as a `.zip`) or delete it. A warning appears once the history is full.
- **Your profile** at `/profile`: your account, editable name, success rate, most-used languages and how many of today's runs you have used.
- **Sign-in required** (Clerk). Anonymous users cannot run code.
- **Rate limits** per user (per minute and per day) and a shared daily budget for the whole app, enforced in Convex.
- **Custom sign-in page** with draggable language stickers.
- **Landing page, Privacy and Terms** at `/`, `/privacy` and `/terms`. Signed-out visitors see a landing page with a sample program; the Privacy and Terms pages are plain-language drafts that should be reviewed before a public launch.
- **Design:** a "Paper & Ink" look with a light/dark switch (light by default, saved in the browser). Warm newsprint paper, near-black ink and a vermilion accent; printed-plate panels with hard offset shadows; paper grain and halftone dots; headlines in Fraunces, body text in Archivo and code in IBM Plex Mono (all loaded through `next/font`). The editor and output stay dark in both modes. Keyboard focus is always visible and motion respects the reduced-motion setting.

## How it works

```mermaid
flowchart LR
    B["Browser: editor and history page"]
    N["Next.js route: POST /api/execute"]
    C[("Convex")]
    P["Execution provider: JDoodle or OnlineCompiler.io"]
    K["Clerk"]

    B -->|"code and language"| N
    N -->|"1. who is signed in?"| K
    N -->|"2. check and use one run"| C
    N -->|"3. run the code"| P
    N -->|"4. save the result"| C
    N -->|"output"| B
    B -->|"history queries, signed in"| C
    K -->|"user deleted"| C
```

1. The browser sends the code and language to `POST /api/execute`.
2. The route checks the Clerk session itself, then validates the request (language allow-list, code size, body size).
3. It asks Convex to check and use one run against the per-minute, per-day and shared daily limits. A refused request is never sent to the provider and does not use up quota.
4. It sends the code to the configured provider with a 20 second timeout.
5. It saves the result to Convex. History is written only by the server, using a shared secret, so it cannot be forged from the browser.
6. The History page reads and deletes the signed-in user's own runs through Convex. Every query checks that the row belongs to the caller.
7. A Clerk webhook deletes a user's run history when their Clerk account is deleted. Names and emails stay in Clerk and are not copied into Convex.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Clerk, Convex, Monaco editor, Zustand, Tailwind CSS 4 and Framer Motion. Tests use Vitest, Testing Library and convex-test.

## Getting started

You need accounts for [Clerk](https://clerk.com), [Convex](https://convex.dev) and one execution provider (JDoodle or OnlineCompiler.io).

**Node.js:** 22 is recommended (CI uses it). The app itself needs 20.9 or newer, and the test suite needs 20.19 or newer (or 22.13 or newer).

### 1. Install

```bash
git clone https://github.com/KedarGhadyalji/Multi-Language-Code-Runner.git
cd Multi-Language-Code-Runner
npm install
```

### 2. Configure environment variables

```bash
cp .env.sample .env.local
```

Fill in `.env.local`. These are read by Next.js:

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | From your Clerk application. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Both `/sign-in`. |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Both `/`. |
| `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` | Written by `npx convex dev` the first time you run it. |
| `EXECUTION_PROVIDER` | `jdoodle` (the default if unset) or `onlinecompiler`. |
| `JDOODLE_CLIENT_ID`, `JDOODLE_CLIENT_SECRET` | Only if the provider is `jdoodle`. |
| `ONLINECOMPILER_API_KEY` | Only if the provider is `onlinecompiler`. |
| `EXECUTION_SERVER_SECRET` | A long random string. It must be identical here and in Convex (next table). |

Convex functions do not read `.env.local`. Set these on your Convex deployment instead, with `npx convex env set NAME value` or in the Convex dashboard:

| Variable | What it is |
| --- | --- |
| `CLERK_JWT_ISSUER_DOMAIN` | Required. Your Clerk Frontend API URL, for example `https://your-instance.clerk.accounts.dev`. |
| `CLERK_WEBHOOK_SECRET` | Required. The signing secret (`whsec_...`) of the Clerk webhook described below. |
| `EXECUTION_SERVER_SECRET` | Required. The same value as in `.env.local`. |
| `RATE_LIMIT_PER_MINUTE` | Optional. Runs per user per minute. Default 5. |
| `RATE_LIMIT_PER_DAY` | Optional. Runs per user per UTC day. Default 10. |
| `RATE_LIMIT_GLOBAL_PER_DAY` | Optional. Runs for all users together per UTC day. Default 20. |

The rate limit defaults are deliberately low, sized for a free plan of 22 runs a day. Raise them if your provider plan allows more.

Never commit `.env.local`, and never paste real keys into issues or pull requests. `.env.sample` holds names only.

### 3. Connect Clerk to Convex and set up the webhook

- In Clerk, enable the Convex integration for your application (see the [Convex and Clerk guide](https://docs.convex.dev/auth/clerk)). Convex expects tokens for the application ID `convex`.
- Create a webhook endpoint in Clerk that points to `https://<your-deployment>.convex.site/clerk-webhook` and subscribes to `user.deleted`. Put its signing secret in `CLERK_WEBHOOK_SECRET` on Convex.

### 4. Run it

In one terminal:

```bash
npx convex dev
```

In another:

```bash
npm run dev
```

Open <http://localhost:3000>, sign in, and run some code.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Production build. |
| `npm start` | Serve the production build. |
| `npm run typecheck` | TypeScript check with no output files. |
| `npm run lint` | ESLint. |
| `npm test` | Run all tests once. |

## Tests and CI

`npm test` runs 122 tests in 12 files: the security headers, the repository checks, the execute route, both provider adapters, the language registry, the Convex functions (history, rate limiting, profile stats, account deletion, the Clerk webhook) and the History and Profile page components. No test calls a real provider, a Clerk account or a Convex deployment.

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the type-check, lint, tests and a production build on every push to `main` and on every pull request. It needs no secrets and does not deploy anything. [RESULTS.md](RESULTS.md) lists what has been verified and what has not.

## Project structure

```text
src/
├── app/
│   ├── (auth)/sign-in/        Clerk sign-in page with draggable stickers
│   ├── (root)/                Landing page, editor page, header, output panel
│   │   ├── history/           Run history page
│   │   └── profile/           Profile page
│   ├── privacy/, terms/       Plain-language legal pages (drafts)
│   ├── api/execute/route.ts   The only place code is sent to a provider
│   └── layout.tsx
├── components/                Brand, Footer, LegalPage, PageShell, providers, page transitions
├── lib/
│   ├── languages.ts           Single source of truth for supported languages
│   └── execution/             Limits, request validation, provider adapters
└── store/                     Editor state (Zustand)
convex/
├── schema.ts                  codeExecutions, rateLimits
├── codeExecutions.ts          record (server only), listMine, getMine, deleteMine
├── rateLimit.ts               Per-minute, per-day and shared daily limits
├── profile.ts                 Numbers for the profile page
├── users.ts                   Delete a removed account's history
├── http.ts                    Clerk webhook (/clerk-webhook)
└── crons.ts                   Daily clean-up of expired limit counters
tests/                         convex/, execute/, security/ and ui/
```

## Security

- Every page sends protective headers. The content security policy starts in report-only mode; set `CSP_ENFORCE=true` and rebuild once the browser console shows no reports.
- Set `APP_ORIGINS` to your site address in production.
- `/api/execute` accepts only JSON from this site, shortens very long output and keeps secrets and code out of its logs.
- On GitHub, every push and pull request is checked for leaked keys, vulnerable dependencies (`npm run audit:check`) and risky code (CodeQL). All of them also run weekly.
- Report a security problem privately, as described in [SECURITY.md](SECURITY.md).

## Known limitations

- **No input and one file per run.** There is no stdin, and each run is a single file.
- **History is limited.** Each user keeps their latest 50 runs (3 million characters at most); older ones are deleted when new runs are saved.
- **Long output is shortened.** Output is cut at 100,000 characters, and a reply over 1 MB from the execution service is refused.
- **Limits use fixed windows, in UTC.** The daily counters reset at 00:00 UTC, and a user can spend their per-minute allowance at the end of one minute and again at the start of the next.
- **Capacity depends on your provider plan.** The shared daily budget exists to protect that plan.
- **Speed is mostly the provider's.** Most of the wait after pressing Run is the execution service itself. To judge how fast the app feels, use `npm run build` then `npm start`: `npm run dev` compiles pages on demand and is much slower. When you deploy, set the Vercel function region to the one closest to your Convex deployment, because each run makes a database call.
- **Sandboxing is the provider's.** This app never executes user code itself, so what the code can do is decided by JDoodle or OnlineCompiler.io.

## Contributing

Direct commits to `main` are restricted. To contribute, fork the repository, create a branch, and open a pull request. CI must pass, and changes are reviewed before they are merged.

## License

MIT. See [LICENSE](LICENSE).
