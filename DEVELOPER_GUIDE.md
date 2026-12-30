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

The packages depend on each other through `file:` links, so testsupport, integration and the sandbox use the
cydran package built in this repository.

## Building from source

You need Node 22 (22.22.2 or later), 24 (24.15 or later) or 26, the versions Lerna 10 supports. CI builds with Node 22
and 24 on Linux, and Node 26 on Linux, macOS and Windows.

From the repository root:

```shell
npm install        # installs the root's tools, then every package
npm run rebuild    # cleans, then validates, tests and builds every package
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
| `validate` | Lists source files without a unit test, and checks dependencies, `package.json`, source headers, formatting and lint |
| `test` | Runs the package's Jest tests, with coverage |
| `build` | Compiles and bundles the package into `dist/` |
| `clean` | Removes `dist/`, `target/`, `coverage/` and packed `*.tgz` files |
| `format` | Reformats the package's source (asks first) |
| `fix` | Adds missing source headers and updates their year (asks first) |
| `docs` | Generates the API documentation into `docs/` (not committed) |

The sandbox has `validate`, `format`, `fix` and `clean` too, plus its own scripts (see below); schema has only `test`.

The tasks come from [`@cydran/build`](https://github.com/cydran/cydran-build), a separate package that each of these
packages takes from npm at an exact version. `npx @cydran/build help` in a package lists the tasks, their options and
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
browsers, single specs, configuration and troubleshooting.

## How the tasks run (Lerna and Nx)

The root scripts run each task in every package through Lerna, which hands the ordering to Nx (`nx.json`). For each
package, Nx runs `validate`, then `test`, then `build`, after building the packages it depends on. Nx caches these tasks
in `.nx/cache`, one cache per clone or worktree, and skips a task whose inputs haven't changed. `npm run rebuild` (or
`npm run clean`) clears the cache.

Lerna can hang after printing `lerna success`. Its work is done by then, so stop it (Ctrl+C).

## Working on @cydran/build

The build tool lives in its own repository, [cydran/cydran-build](https://github.com/cydran/cydran-build), with its own
issues and releases. A change to it reaches Cydran only through a release on npm and a version bump in the four
packages that use it (cydran, testsupport, integration and sandbox).

To try an unreleased change to the tool in a Cydran package, either link it (`npm link` in cydran-build, then
`npm link @cydran/build` in the package), or pack it and install the tarball without saving it (`npm pack` in
cydran-build, then `npm install --no-save <tarball>` in the package). Afterwards, restore the package with `npm ci`.
Never commit a `file:` dependency on the tool.

## The yearly rollover

Every source file in cydran, testsupport, integration and the sandbox starts with a header that includes the copyright
years (`2018-<year>`). On January 1, `npm run validate` starts failing in those packages, because the year is out of
date. Run `npm run fix` in each of them, and in the same commit update the year in every `LICENSE` file (the root's and
each package's). A cached Nx result can hide the failure until an input changes; `npm run rebuild` shows it.

## Coding standards

In order to maintain consistent semantics within the Cydran codebase, field, argument and method naming standards have
been established.

### Fields, arguments and variables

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
