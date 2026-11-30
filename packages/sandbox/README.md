# Sandbox
An SPA for testing and exploring the Cydran framework. It is built and served with [Vite](https://vite.dev/), consumes
`@cydran/cydran` as an ES module, and is written in TypeScript checked in strict mode.

## Running the sandbox

Install and build from the monorepo root first (see Prerequisites below), then from `packages/sandbox`:

```shell
npm run start      # dev server on http://localhost:8085, opens a browser
npm run build      # type-check, then a production build into dist/
npm run preview    # serve dist/ on http://localhost:8085
```

Component templates are `.html` files imported as strings with Vite's `?raw` suffix
(`import TEMPLATE from "./Home.html?raw";`). Files under `public/` are served and published unchanged, so
`public/static/blog-posts.json` is at `/static/blog-posts.json`.

### Type errors

The whole of `src/` is type-checked, not only the modules a page has loaded. A type error is reported:

- **in the `npm run start` terminal**, with file, line and a code frame, and in the badge and drawer at the bottom
  left of the page (vite-plugin-checker);
- **in a full-page error overlay** that covers the sandbox until the error is fixed. It shows again after a reload
  or in a new tab, and the page reloads once the last error is fixed. Esc or a click outside closes it for that
  page load (the `typeErrorOverlay` plugin in `vite.config.ts`);
- **at the start of an e2e run**, which fails before any test with the errors listed (see below);
- **by `npm run build`**, which fails before bundling.

The sandbox has no unit tests; it is covered by the e2e suite.

## End-to-end (e2e) tests (Playwright)

The sandbox doubles as an e2e test harness. The **Specimens** pages (`/#/specimens`) each
demonstrate one framework feature, and the Playwright specs in `e2e/` drive them and assert the
resulting DOM behavior and state, as well as test other areas of the framework.

### Prerequisites

1. Install workspace dependencies from the **monorepo root**:

   ```shell
   npm run install
   ```

2. Build the framework the sandbox imports (from the monorepo root). The dev server serves the
   sandbox's own source on the fly, but loads `@cydran/cydran`'s built `dist/cydran.mjs` (and
   `@cydran/build` must be built before it — `npm run build` handles the ordering):

   ```shell
   npm run build
   ```

3. Install the Playwright browsers (one-time, from `packages/sandbox`). Installs Chromium, Firefox,
   and WebKit:

   ```shell
   npm run test.e2e.install
   ```

### Running the tests

From `packages/sandbox`:

```shell
npm run test.e2e       # run the suite (chromium + firefox; webkit only in CI or with INCLUDE_WEBKIT=1)
npm run test.e2e.ui    # open the Playwright UI runner (watch / inspect / time-travel)
```

By default the suite runs **chromium** and **firefox**. **WebKit is excluded locally** — the WebKit
build Playwright ships is "frozen" on some platforms (e.g. mac14-arm64) and cannot load the dev
server there, so every test would time out and the run would stall. WebKit runs automatically in CI
(`process.env.CI`), and can be opted in locally:

```shell
INCLUDE_WEBKIT=1 npm run test.e2e    # add webkit on top of chromium + firefox
```

You do **not** need to start the dev server yourself. Playwright starts the Vite dev server on
`http://localhost:8085` automatically (the `webServer` block in `playwright.config.ts`) and tears it
down when the run finishes. Locally an already-running server on that port is reused; in CI a fresh
one is always started.

Before any test runs, the run type-checks the sandbox (`globalSetup`, `e2e/support/typecheck.ts`). A
type error fails the run at once with each error's file, line and message, whether Playwright started
the server or reused yours.

Common variations (invoke the Playwright CLI directly):

```shell
npx playwright test --project=chromium                        # a single browser
npx playwright test e2e/if-behavior.spec.ts                   # a single spec file
npx playwright test --project=chromium e2e/if-behavior.spec.ts
npx playwright test -g "c-if"                                 # filter by test title
npx playwright test --debug                                   # step-through debugger
npx playwright test --reporter=html                           # write an HTML report (the default local reporter is list)
npx playwright show-report                                    # open the HTML report from that run
```

### Configuration notes (`playwright.config.ts`)

- `testDir` is `e2e/`; specs are named `*.spec.ts`.
- Projects: `chromium` and `firefox` always; `webkit` only when `CI` or `INCLUDE_WEBKIT` is set
  (guarded because the frozen local WebKit build can't load the app on some platforms).
- `globalSetup` is `e2e/support/typecheck.ts`, the type-check gate described above.
- `baseURL` is `http://localhost:8085` (mirrors `vite.config.ts` `server`).
- `retries: 2` — the app renders client-side, so a control's event listener can occasionally lose a
  race with a synthetic input event while the shared dev server is under parallel load.
  Retries absorb these occurances.  That being said, a genuine failure still fails every attempt.
  Playwright reports a retried-then-passed test as **flaky**, so any instability stays visible and
  future review and improvements can happen in future releases of Cydran.

### Writing a new e2e test

Tests follow a specimen-driven pattern:

1. Add a specimen component under `src/component/specimens/` (a `Component` subclass + `.html`
   template) and register it in `src/component/specimens/index.ts`
   (`context.registerPrototype("<id>", <Specimen>)`).
2. Add a nav entry (or repurpose a `notyetimplemented` one) in `src/component/SpecimensHome.ts` so
   the specimen is reachable from the Specimens page.
3. Give the test stable hooks: `data-testid` attributes on the elements you assert, and `{{ }}`
   interpolation "mirrors" so model state is observable from the DOM.
4. Write the spec in `e2e/`, navigating **Specimens** link → the specimen's nav title, then assert
   via `getByTestId(...)`.

### Troubleshooting

- **A run fails immediately because port 8085 is taken by something that isn't the sandbox.**
  Because `reuseExistingServer` is enabled locally, Playwright reuses whatever answers on that port.
  Free the port and re-run:

  ```shell
  lsof -ti tcp:8085 | xargs kill -9
  ```

  If that was a sandbox dev server, its type-check watchers keep running after `kill -9`; stop them too:

  ```shell
  pgrep -f "[t]sc --noEmit --watch" | xargs kill
  ```

- **Every test fails behind an error overlay.** A type error was introduced while the run was in
  progress, after the start-up type-check passed. Fix it and re-run.
