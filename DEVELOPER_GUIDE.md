# Developer guide

This guide is for people working on Cydran itself: the packages in this repository, how to build and test them, and
the tooling around them. To use Cydran in an application, start with the [quick start](QUICK_START.md) and the
[guide](USER_GUIDE.md).

## The packages

The repository is a monorepo managed with Lerna and Nx. Its packages are in `packages/`:

| Package | Directory | What it is |
|---|---|---|
| `@cydran/cydran` | `packages/cydran` | The framework, published on npm |
| `@cydran/testsupport` | `packages/testsupport` | Helpers for testing Cydran components with Jest, published on npm |
| `@cydran/integration` | `packages/integration` | Cydran's integration tests (private) |
| `@cydran/sandbox` | `packages/sandbox` | A Vite app that exercises Cydran, with the end-to-end tests (private) |
| `@cydran/schema` | `packages/schema` | JSON schema definitions for Cydran documents (private) |

The packages depend on each other through `file:` links, so testsupport, integration, and the sandbox use the
cydran package built in this repository.

## Building from source

You need Node 22 (22.22.2 or later), 24 (24.15 or later), or 26, the versions Lerna 10 supports. CI builds with Node 22
and 24 on Linux, and Node 26 on Linux, macOS, and Windows.

From the repository root:

```shell
npm install        # installs the root's tools, then every package
npm run rebuild    # cleans, then validates, tests, and builds every package
npm run test       # runs the tests of every package
```

`npm install` installs the root's tools (Lerna and Nx), then runs the root's `install` script, which runs `npm install`
in each package in turn. `npm run install` runs only that script, so it reinstalls the packages without the root's tools.
`npm run rebuild` is the full check to run before a pull request. `npm run build` does the same without cleaning first,
and `npm run validate` runs only the validation.

## Package tasks

Each library package (cydran, testsupport, integration) has these scripts, run with `npm run <task>` in its directory:

| Task | What it does |
|---|---|
| `validate` | Lists source files without a unit test, and checks dependencies, `package.json`, source headers, formatting, and lint |
| `test` | Runs the package's Jest tests, with coverage |
| `build` | Compiles and bundles the package into `dist/` |
| `clean` | Removes `dist/`, `target/`, `coverage/`, and packed `*.tgz` files |
| `format` | Reformats the package's source (asks first) |
| `fix` | Adds missing source headers and updates their year (asks first) |
| `docs` | Generates the API documentation into `docs/` (not committed) |

The sandbox has `validate`, `format`, `fix`, and `clean` too, plus its own scripts (see below); schema has only `test`.

The tasks come from [`@cydran/build`](https://github.com/cydran/cydran-build), a separate package that each of these
packages takes from npm at an exact version. `npx @cydran/build help` in a package lists the tasks, their options, and
the configuration sections. `format` and `fix` ask before writing; without a terminal they change nothing, so scripts
pass `--yes`: `npm run fix -- --yes`.

## Running tests

`npm run test` in a package runs all of that package's tests. There is no way to run a single test file through it:
the task passes nothing from the command line to Jest.

Don't run `npx jest` directly. The Jest configuration, including the TypeScript transform, is built by
`@cydran/build`, so a plain `npx jest` finds none and every suite fails to compile ("Jest encountered an unexpected
token").

## The sandbox and end-to-end tests

The sandbox (`packages/sandbox`) is a Vite app with a page per framework feature, driven by the Playwright end-to-end
tests in `e2e/`. It loads cydran's built `dist/cydran.mjs`, so run `npm run build` at the root first. Then, in
`packages/sandbox`:

```shell
npm run start               # dev server on http://localhost:8085
npm run test.e2e.install    # once: installs the Playwright browsers
npm run test.e2e            # runs the end-to-end tests
```

The [sandbox README](packages/sandbox/README.md#end-to-end-e2e-tests-playwright) covers the end-to-end tests in full:
browsers, single specs, configuration, and troubleshooting.

## How the tasks run (Lerna and Nx)

The root scripts run each task in every package through Lerna, which hands the ordering to Nx (`nx.json`). For each
package, Nx runs `validate`, then `test`, then `build`, after building the packages it depends on. Nx caches these tasks
in `.nx/cache`, one cache per clone or worktree, and skips a task whose inputs haven't changed. `npm run rebuild` (or
`npm run clean`) clears the cache.

Lerna can hang after printing `lerna success`. Its work is done by then, so stop it (Ctrl+C).

## Working on @cydran/build

The build tool lives in its own repository, [cydran/cydran-build](https://github.com/cydran/cydran-build), with its own
issues and releases. A change to it reaches Cydran only through a release on npm and a version bump in the four
packages that use it (cydran, testsupport, integration, and sandbox).

To try an unreleased change to the tool in a Cydran package, either link it (`npm link` in cydran-build, then
`npm link @cydran/build` in the package), or pack it and install the tarball without saving it (`npm pack` in
cydran-build, then `npm install --no-save <tarball>` in the package). Afterwards, restore the package with `npm ci`.
Never commit a `file:` dependency on the tool.

## The yearly rollover

Every source file in cydran, testsupport, integration, and the sandbox starts with a header that includes the copyright
years (`2018-<year>`). On January 1, `npm run validate` starts failing in those packages, because the year is out of
date. Run `npm run fix` in each of them, and in the same commit update the year in every `LICENSE` file (the root's and
each package's). A cached Nx result can hide the failure until an input changes; `npm run rebuild` shows it.

## Coding standards

In order to maintain consistent semantics within the Cydran codebase, field, argument, and method naming standards have
been established.

### Fields, arguments, and variables

- **targetThis:** Object to be used as the *this* context when invoking a callback via `apply()` or `call()`.
- **targetObject:** Object being operated on, used outside of the context of being the *this* in a functional
  `apply()` or `call()`.
- **callback:** Function reference to call when an event occurs.
- **specimen:** The object instance that is tested in a unit test.
- **name and id:** A unique string identifier.
- **key:** A string value that is valid for indexing into an object to identify a field.
- **fn:** An acceptable abbreviation for function, as the word function can in some contexts be too long. When
  disambiguation is needed, it can be combined with a qualifier indicating the purpose of the function, such as
  *reducerFn*, *transformerFn*, etc.

### Methods

- **Accessors and mutators:** Accessor methods should be named **getXXXXX()**, where **XXXXX** is the Pascal case
  version of the name of the data point that it returns. Mutator methods should be named **setXXXXX()**, where
  **XXXXX** is the Pascal case version of the name of the data point being set.

## Style guide

These rules cover every English text in the repository: the documentation, `CHANGELOG.md`, the issue forms and pull
request template, code comments, TSDoc, test names, and error and log messages. Commit messages, pull requests, and
issues follow them too.

### Spelling

Use American English: *behavior*, *color*, *initialize*, *organization*, *analyze*, *center*, *canceled*, *modeling*,
*catalog*, *gray*, *judgment*, and *license* (as both noun and verb).

### Dates and times

All dates and times are in UTC, and say so.

- Write a date as ISO 8601 (`2026-12-30`) where it is data or a fixed format uses it: the changelog's release headings,
  tables, file and branch names, and timestamps.
- In a sentence, write the month as a word: *December 30, 2026*. Avoid all-numeric dates such as `12/30/2026`.
- In a sentence, write a time with the 12-hour clock: *3:58 AM UTC*. A time inside an ISO timestamp is 24-hour
  (`2026-12-30T03:58Z`).

### Numbers, currency, and units

- Use a period for the decimal point, and a comma between thousands from four digits up: *1,054 tests*, *2.5 seconds*,
  *10,000 items*. Years, version numbers, issue and pull request numbers, ports, code, and copied output have no comma.
- Write a percentage without a space: *25%*.
- Write an amount in US dollars with the sign first: *$1,250.00*. Write another currency with its ISO 4217 code before
  the amount: *EUR 20*.
- Keep the units a measurement uses (`ms`, `MiB`). Use US customary units for anything physical.

### Punctuation

- Put a comma before the final "and" or "or" in a list of three or more items (the Oxford comma): *validate, test, and
  build*.
- Use double quotation marks, with single ones inside them. A period or comma goes inside the closing quotation mark,
  except when the quoted text is literal (code, a command, an error message, or a label in a user interface): then it
  goes outside, so the quoted text stays exact.

### Writing about the API

- Don't start a sentence with a function or method name. Write "The `create()` function creates the stage", not
  "`create()` creates the stage". This includes a list item that is a sentence and a bold lead-in. Table cells,
  headings, test names, and code are exempt, but a full sentence in a comment inside an example follows the rule.
- Call a standalone function a *function* (`create()`, `argumentsBuilder()`, and the `m()`, `v()`, `s()`, and `p()`
  accessors), a member of an object a *method* (`stage.setComponent()`, `$c().sync()`), and `new X(...)` the `X`
  *constructor*. A chain such as `$c().onInterval(ms).invoke("name")` is a *method chain*.
- Open a sentence about an argument with "The `foo` argument", one about a field with "The `foo` field", and one about
  a property of an options object with "The `prefix` option". Error and log messages are exempt: they may start with
  the name of the value they report on (`id shall not be null`).
- The accessors return values: `m()` returns the component; it isn't the component.

### Exceptions

Text that has to match something else stays as it is: identifiers, API, property, and file names, strings that code or
tests compare, third-party names, existing GitHub names (such as the "Obsolete/Cancelled" milestone), quotations, and
copied output.
