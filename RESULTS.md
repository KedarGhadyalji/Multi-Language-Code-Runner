# Results

This file records what has been checked on Multi-Language Code Runner and how. It contains only things that were actually run or that can be read directly from the code. The tables in section 3 are empty on purpose: they are for numbers that must be measured on the deployed app, and nothing in them has been estimated.

## 1. Automated checks

Last run on 2026-12-23 by the maintainer, on Windows with Node 22.18.0 and Next.js 16.5.3.

| Check            | Command             | Result                                                                       |
| ---------------- | ------------------- | ---------------------------------------------------------------------------- |
| Type-check       | `npm run typecheck` | No errors                                                                    |
| Lint             | `npm run lint`      | No warnings or errors                                                        |
| Tests            | `npm test`          | 91 passed in 8 files                                                         |
| Production build | `npm run build`     | Succeeds. Routes: `/`, `/history`, `/sign-in/[[...sign-in]]`, `/api/execute` |
| Dependency audit | `npm audit`         | 2 findings, see below                                                        |

The same four checks run in GitHub Actions on every push to `main` and every pull request. Status of the latest run: see the badge in the README.

### Test inventory

| Area                                                      | File                                  | Tests  |
| --------------------------------------------------------- | ------------------------------------- | ------ |
| Execute route (auth, validation, limits, provider errors) | `tests/execute/route.test.ts`         | 28     |
| Provider adapters (JDoodle, OnlineCompiler.io)            | `tests/execute/providers.test.ts`     | 8      |
| Language registry                                         | `tests/execute/languages.test.ts`     | 6      |
| Run history (save, list, open, delete, ownership)         | `tests/convex/codeExecutions.test.ts` | 16     |
| Rate limiting                                             | `tests/convex/rateLimit.test.ts`      | 10     |
| Clerk webhook                                             | `tests/convex/http.test.ts`           | 6      |
| User sync and deletion                                    | `tests/convex/users.test.ts`          | 4      |
| History page components                                   | `tests/ui/history.test.tsx`           | 13     |
| **Total**                                                 |                                       | **91** |

None of these tests call a real provider, a Clerk account or a Convex deployment. The Convex tests run against `convex-test`, an in-memory stand-in.

### Dependency audit

`npm audit` reports 2 findings: DOMPurify, reached through `monaco-editor`. The newest `monaco-editor` release pins that exact version, so it cannot be fixed from this project. The app loads Monaco from the jsDelivr CDN through the default setting of `@monaco-editor/react`, and no file in `src` imports the npm `monaco-editor` package, so the vulnerable copy is installed but not served to users. This is a reading of the code, not something proven by a test.

## 2. What the code does

These are properties of the current code, each covered by tests unless noted.

- Only signed-in users can run code. The check is in the route itself (`auth()`), not in middleware.
- Request limits: body 200,000 bytes, code 50,000 characters, language must be on the allow-list, provider call times out after 20 seconds.
- Run limits are checked in Convex before the provider is called, as one atomic step across three counters: per user per minute, per user per day, and all users per day. A refused request does not use up quota. If the limiter is unavailable, the request is refused.
- History is written only by the server, with a shared secret. The browser cannot write to it.
- Listing, opening and deleting a run all check that the run belongs to the caller. Listing returns short previews and never more than 30 rows at a time.
- The Clerk webhook verifies its signature. A deleted Clerk user's data is deleted in batches.
- Supported languages are defined once, in `src/lib/languages.ts`.

## 3. Measurements still to take

Fill these in from the deployed app. Write down the date, the browser, your location and the provider you used, because all of these change the numbers.

### Time for a simple program to return output

Method: in Chrome DevTools, open the Network tab, run a "hello world" in each language, and read the Time of the `execute` request. Do 10 runs per language and record the median. Stay within your rate limits.

| Language   | Median (ms) | Slowest of 10 (ms) | Provider | Date |
| ---------- | ----------- | ------------------ | -------- | ---- |
| JavaScript |             |                    |          |      |
| TypeScript |             |                    |          |      |
| Python     |             |                    |          |      |
| Java       |             |                    |          |      |
| Go         |             |                    |          |      |
| Rust       |             |                    |          |      |
| C++        |             |                    |          |      |
| C#         |             |                    |          |      |
| Ruby       |             |                    |          |      |
| Swift      |             |                    |          |      |

### Page load

Method: Lighthouse in Chrome DevTools, on the deployed site, in a private window, mobile and desktop.

| Page       | Device  | Performance | Accessibility | Best Practices | SEO |
| ---------- | ------- | ----------- | ------------- | -------------- | --- |
| `/`        | Desktop |             |               |                |     |
| `/`        | Mobile  |             |               |                |     |
| `/history` | Desktop |             |               |                |     |

### Screenshots

Save images under `docs/` and link them here.

- [ ] Editor with output
- [ ] Run history list
- [ ] Run detail with the Open in editor button
- [ ] Daily limit message

## 4. Not verified

- The editor, history page and Open in editor have not been tested by an automated browser test. Component tests cover the History page, but there is no end-to-end test.
- Behaviour of each language with a real provider key has been checked by hand only for the languages the maintainer has tried.
- How each provider behaves when its quota runs out or its key is wrong is covered by tests with simulated responses, not by real calls.
- The GitHub Actions workflow depends on action versions (`checkout` and `setup-node`, both v5) that were chosen without being able to look up the latest releases.
