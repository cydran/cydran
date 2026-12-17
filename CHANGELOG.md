# Changelog

All notable changes to Cydran are documented in this file.

## [0.7.0](https://github.com/cydran/cydran/compare/v0.6.0...v0.7.0) (unreleased)

In development on `release/0.7.0`. So far 34 pull requests, closing 34 issues (one of them, [#870](https://github.com/cydran/cydran/issues/870), an audit with no code change).

### Breaking changes

- **Cydran's loggers get keys under one convention, and follow the app's properties** ([#711](https://github.com/cydran/cydran/issues/711), PR [#902](https://github.com/cydran/cydran/pull/902)). Most loggers Cydran creates for itself got their loggers from the global context, so the properties passed to `create()` never reached them, and every behavior's key was `behavior-undefined`. Framework loggers are now resolved in the context of the component or context they log for, so an app's `cydran.logging.*` levels and appenders apply to them, and one object can be configured at runtime through its context-qualified key, e.g. `cydran.logging.admin.component-0-0-5.level`. Keys follow `cydran.logging.<context segments>.<concept>-<id>.<property>` with dashed lowercase names. These keys changed: `behavior-undefined` → `behavior-<id>`; `watcher` → `watcher-<id>`; `filter`, `limitOffsetFilter`, `pagedFilter` → `filter-<id>`, `limit-offset-filter-<id>`, `paged-filter-<id>`; `Predicate`, `SimplePredicate`, `Sort`, `Delegating` → `<kind>-phase-<id>`; `predicatePhase`, `comparisonEvaluator` → `indexed-evaluator-<id>`, `comparison-evaluator-<id>`; a context's name → `context`; `cydranStageInternals`, `cydranDigester`, `cydranSegmentDigester` → `stage`, `digester`, `segment-digester`. An app that set a level for an old key must use the new one. Labels now name the object and its instance. The `withLogger` declaration names its parameters `key` and `label`. The public `getLogger()` and the digesters still read the global context's properties.

- **The logging property `allowSupressDefaultAppender` is now `allow-suppress-default-appender`** ([#903](https://github.com/cydran/cydran/issues/903), PR [#904](https://github.com/cydran/cydran/pull/904)). The setting that lets a logger leave out the default console appender misspelled "suppress" and used camel case. It is now `allow-suppress-default-appender` at every level, e.g. `cydran.logging.allow-suppress-default-appender`; the old name is no longer read, so an app that sets it gets the console appender back until it uses the new one. `PropertyKeys.CYDRAN_LOG_ALLOW_SUPRESS_DEFAULT_APPENDER` is renamed `CYDRAN_LOG_ALLOW_SUPPRESS_DEFAULT_APPENDER`, with no alias. `PropertyKeys.CYDRAN_LOG_PREAMBLE_ORDER` is corrected from `cydran.logging.pramble.order` to `cydran.logging.preamble.order`; nothing reads that property yet.

- **Messages can be sent over the component hierarchy; `To` is now `ToContexts`** ([#788](https://github.com/cydran/cydran/issues/788), PR [#912](https://github.com/cydran/cydran/pull/912)). A component could direct messages only over the context hierarchy, plus one component scope, `To.IMMEDIATE_CHILD_COMPONENTS`, which reached region and series children but nothing a `c-each` rendered. `To` is renamed `ToContexts`, without `IMMEDIATE_CHILD_COMPONENTS`, and a new `ToComponents` has `PARENT`, `PARENTS`, `IMMEDIATE_CHILDREN`, `DESCENDANTS`, `ROOT` and `GLOBALLY`. On a send, `withPropagation(...)` is renamed `toContexts(...)`, and `toComponents(...)` sends over the components: `this.$c().send("added", item).onChannel("cart").toComponents(ToComponents.PARENT)`. A component's children are the components in its regions, its series and its `c-each`, including the `first`, `last` and `empty` components whether or not they are shown; the topmost component is the one set on the stage. Only the targets' `onMessage` handlers receive the message, not their behaviors. A behavior sends from its component, and a `startFrom` path with a component scope throws an `IllegalArgumentError`. Context routing is unchanged. To update, rename `To` to `ToContexts` and `withPropagation` to `toContexts`, and replace `withPropagation(To.IMMEDIATE_CHILD_COMPONENTS)` with `toComponents(ToComponents.IMMEDIATE_CHILDREN)`; there are no aliases.

### Fixes

- **A select's `c-model` stays in line with its `c-each` options** ([#856](https://github.com/cydran/cydran/issues/856), PR [#906](https://github.com/cydran/cydran/pull/906)). On a `<select>` whose options come from `c-each`, the browser could select the first option while the model held another value: with `c-model` written before `c-each`, and in either order when the options arrived after mount, were reordered or replaced, or changed in the same digest as the value. `c-each` now tells its host element when it has rendered its items, and `c-model` on a select then applies the model's value again, without writing to it. The model decides what is selected: a value that matches no option leaves nothing selected. A placeholder meant to show while the model is empty needs `value=""` (`<option value="" disabled>Select One...</option>`); one without a `value` no longer shows in that case. The public API is unchanged.

- **A repeated expression is evaluated once per digest pass** ([#579](https://github.com/cydran/cydran/issues/579), PR [#908](https://github.com/cydran/cydran/pull/908)). Each use of an expression in a component got its own mediator, so `{{m().name}}` written three times was evaluated three times in every pass, and `c-each` with a `c-value` setting added a mediator for every item it created. A component now keeps one mediator per expression and reducer, ignoring surrounding whitespace, so repeats of the same kind (the same interpolation, or `c-if` and `c-hidden` on one expression) share it. The same expression with different reducers, such as `{{m().x}}` and `c-hidden="m().x"`, keeps one mediator each, and each component keeps its own, so `c-each` items never share. Every use is still updated. The public API is unchanged.

- **A watch or filter set up in `onMount` works** ([#909](https://github.com/cydran/cydran/issues/909), PR [#910](https://github.com/cydran/cydran/pull/910)). A watch registered with `$c().onExpressionValueChange(...)` or a filter created with `$c().createFilter(...)` in a component's `onMount` or `onRemount` was never updated: its mediator was created after the component's mediators were mounted, so it stayed unmounted until the component was remounted. It worked only when the template already used the same expression. A mediator created while the component is mounted is now mounted at once, taking the current value as its baseline, so the watch fires on the next change, not when it is registered. The public API is unchanged.

- **Filters use less memory and time, and follow every change** ([#560](https://github.com/cydran/cydran/issues/560), PR [#911](https://github.com/cydran/cydran/pull/911)). Each phase of a filter (predicate, sort, `withPhase`, `withLimit`) kept a deep copy of its input and deep-compared it on every refresh, and predicate and sort expressions were compiled again for every item and comparison. Phases now keep nothing and run once per refresh, the expressions are compiled once, and `paged()` no longer adds an extra filter. With 10,000 items rendered through a paged filter, a sync after an edit takes about 30 ms instead of 120 ms, and the heap the component keeps drops from 3.4 to 1.5 MiB. Four wrong results are fixed: a parameter change in any phase but the first was ignored; after the list was replaced with copies of its items, a filter could keep returning the old objects; a filter built in a component's constructor stayed empty until the list changed; and `setPageSize` could leave the page past the end. `m()` and `v()` now work in a component's constructor, so `$c().evaluate("m()...")` there reads the component instead of `{}`. The public API is unchanged.

- **The `Harness` `find()`, `findAll()` and `setCheckedState()` methods are declared with their real types** ([#942](https://github.com/cydran/cydran/issues/942), PR [#944](https://github.com/cydran/cydran/pull/944)). In `@cydran/testsupport`, `find()` and `findAll()` were declared to return an element and an element array, though they return promises, so a test that left out `await` compiled and then failed. `setCheckedState()` was declared with only the options argument, though it takes the checked state first, so `setCheckedState(false, { name: "Terms" })` didn't compile. They are now declared as `find<E>(): Promise<E>`, `findAll(): Promise<HTMLElement[]>` and `setCheckedState(checked, options?)`. The runtime behavior is unchanged.

### Testing and sandbox

- **Per-package fast Jest setup removed** ([#873](https://github.com/cydran/cydran/issues/873), PR [#885](https://github.com/cydran/cydran/pull/885)). cydran, testsupport and integration no longer have `conf/jest.unit.ts`, `conf/jest.setup.js` and `babel.config.js`, or the devDependencies `@babel/core`, `@babel/preset-env`, `@babel/preset-typescript` and `ts-node`. They served `npx jest -c conf/jest.unit.ts`, a fast run through Babel that didn't type-check, so it could pass tests that `npm run test` fails. `npm run test` (ts-jest, type-checked) is now the only way to run the tests, and it used none of the removed files or dependencies. Published output is unchanged. Decided by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **The forced-GC test of `InitializersImpl` always runs** ([#896](https://github.com/cydran/cydran/issues/896), PR [#898](https://github.com/cydran/cydran/pull/898)). The test that guards against storing initializers weakly again read a global `gc` and was skipped when it was missing. The global only existed when another test file had imported `expose-gc` earlier in the same Jest worker, so depending on the order the test was silently skipped. The spec now imports `gc` itself and always runs the test. Test counts are unchanged.

### Build and CI

- **Unused dependencies removed from `@cydran/build`** ([#876](https://github.com/cydran/cydran/issues/876), PR [#882](https://github.com/cydran/cydran/pull/882)). The tool's `babel.config.js` and its two Babel presets, `@types/rimraf` and `ts-node` (with its `tsconfig.json` section) are removed. Each was proven unused: nothing loads the Babel config because every Jest configuration sets a ts-jest transform, nothing imports `rimraf`, and nothing runs `ts-node`, which Jest would only need for a `jest.config.ts`. The tool's npm scripts are unchanged. The packages that link the tool see only their lockfiles' `../build` entries change. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)), which filed the remaining work before `@cydran/build` moves to its own repository as [#872](https://github.com/cydran/cydran/issues/872) to [#880](https://github.com/cydran/cydran/issues/880).

- **No more circular task dependency between `build` and `validate`** ([#881](https://github.com/cydran/cydran/issues/881), PR [#883](https://github.com/cydran/cydran/pull/883)). Every build printed "The task graph has a circular dependency", because `nx.json` made `validate` depend on the project's own `build` while `build` depends on `validate` and `test`. `validate` now depends only on its dependencies' builds, so each project runs `validate`, `test` and `build` in that order, as the graph now guarantees. A full build runs the same tasks as before, and a root `npm run validate` builds only the projects others depend on.

- **Obsolete scripts and config files removed from the library packages and the root** ([#875](https://github.com/cydran/cydran/issues/875), PR [#886](https://github.com/cydran/cydran/pull/886)). cydran, testsupport and integration lose `tsconfig.test.json`, `.babelrc`, `.jshintrc` and `cydran-metadata.json`, which no tool reads, the `build.all` and `docsification` scripts (both called things that don't exist), `pkg.check` in cydran (run `npm pack --dry-run` instead) and the `docpress` key, along with `.npmignore` lines for tools the repository no longer has (webpack, Babel, nyc, FuseBox and others). The root loses the `package` script, which no package defines, the `notes` key and six stale `.gitignore` entries. The packed files of `@cydran/cydran` and `@cydran/testsupport` are unchanged. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **Unused devDependencies removed from the library packages and the root** ([#874](https://github.com/cydran/cydran/issues/874), PR [#887](https://github.com/cydran/cydran/pull/887)). cydran, testsupport and integration no longer declare `@babel/cli`, `@babel/plugin-transform-modules-umd`, `docpress`, `@types/lodash` or `source-map-support`. cydran also drops `babel-preset-env`, `cjs-to-es6`, `@testing-library/dom` and `@testing-library/jest-dom`; testsupport drops `babel-preset-es2015`, `requirejs` and `ts-mockito`; integration drops `babel-preset-es2015`, `@testing-library/jest-dom` and `requirejs`. The root drops `expose-gc`. These were leftovers of the Babel, docpress, RequireJS and older test setups, and nothing used them. `npm run install` now installs about 2,600 fewer packages across the three libraries. Dependencies that are still used stay: cydran's `requirejs` (its examples) and `ts-mockito`, integration's `@testing-library/dom` and `ts-mockito`, each library's `expose-gc`, and testsupport's runtime dependencies. Published output is unchanged. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **`start` and `eject` tasks removed from `@cydran/build`, and unknown task names fail** ([#877](https://github.com/cydran/cydran/issues/877), PR [#888](https://github.com/cydran/cydran/pull/888)). `start` copied a static directory into `dist/` and served it with Express; the sandbox builds and serves with Vite, and only its unused `start.new` script called it. `eject` only printed "Not yet implemented". Both are removed with the `start` configuration section, the `staticDirectory` and `staticFileExtensions` defaults and the `express` and `fs-extra` dependencies. The sandbox loses its `start.new`, `build.new` and `eject` scripts and its old `static/` directory. An unknown task name, such as `start` now or a misspelling, fails with exit code 1 and a list of the tasks, instead of silently running `help`; with no task name, `help` still runs. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **`help` in `@cydran/build` lists the tasks, options and configuration** ([#878](https://github.com/cydran/cydran/issues/878), PR [#889](https://github.com/cydran/cydran/pull/889)). `npx @cydran/build help` printed only "Help Task run" and created empty `dist/` and `target/` directories. It now lists every task with a one-line description and its options, the `cydran-build` configuration sections, and the path of the tool's `default-config.json`, and creates nothing. `help <task>` describes one task. Arguments after the task name that don't start with `--` are no longer read as options: `help` takes at most one, the other tasks none, and a command with more fails with exit code 1 before anything runs (`build takes no arguments: foo`, where it used to report `foo is not an option of build`). A unit test checks that every task, option and configuration section has a description. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **The `test` task of `@cydran/build` is configurable** ([#880](https://github.com/cydran/cydran/issues/880), PR [#890](https://github.com/cydran/cydran/pull/890)). The `test` task ran Jest with a fixed configuration. The `test` section now sets `coverage`, `setupFiles` (a package's own setup files, run after the tool's), `verbose`, `environment` (`jsdom` or `node`), `roots` and `moduleDirectories`. `roots` and `moduleDirectories` default to the directories of the `common` section. The defaults give the same configuration as before, and no package sets the section, so test results and coverage are unchanged. A wrong value fails the task with the property named before any test runs. ts-jest is now given the package's `tsconfig.json` through `tsconfig`, the option it reads; `tsConfigPath` was ignored. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **A `docs` task in `@cydran/build`** ([#879](https://github.com/cydran/cydran/issues/879), PR [#892](https://github.com/cydran/cydran/pull/892)). cydran, testsupport and integration generated their API documentation with their own `docs` scripts (`rimraf`, then `typedoc` with a package `typedoc.json`). They now run `npx @cydran/build docs`, which generates the same pages into `docs/` and replaces its contents on each run, as before. A new `docs` section sets the output directory, entry point, title, readme and excluded files, with defaults matching the old `typedoc.json` files. An output directory that is or contains the source, test, output or work directory, or is inside the source or test directory, fails the task before anything is written. `typedoc` moves to the tool's dependencies, and the packages lose `typedoc.json` and their `typedoc` and `rimraf` devDependencies. Published output is unchanged. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **`@cydran/build` tasks no longer create empty `dist` and `target` directories** ([#884](https://github.com/cydran/cydran/issues/884), PR [#893](https://github.com/cydran/cydran/pull/893)). Every task except `help` created the package's output and work directories before it ran, so `validate`, `fix`, `format`, `test`, `docs` and an inactive `build` left them behind empty, and a root `npm run validate` on a clean tree left them in integration and sandbox. Tasks now create only the directories they write to. A successful `build` still leaves an empty `target/`. Build output and test results are unchanged.

- **`typescript` removed from the library packages** ([#891](https://github.com/cydran/cydran/issues/891), PR [#894](https://github.com/cydran/cydran/pull/894)). cydran, testsupport and integration no longer declare `typescript` as a devDependency. Everything `@cydran/build` runs for them already used the tool's own `typescript`. integration's consumer type test, the only other user, now runs the tool's `tsc`, the compiler that produced the declarations it checks, so there is no second version to keep in step. Test results, built files and generated docs are unchanged. Found while adding the `docs` task ([#879](https://github.com/cydran/cydran/issues/879)).

- **The release workflow accepts only plain versions** ([#869](https://github.com/cydran/cydran/issues/869), PR [#895](https://github.com/cydran/cydran/pull/895)). `release_version` and `next_version` must be plain `x.y.z` numbers without leading zeros, `next_version` must be higher, and `release_version` must match the snapshot version on `master`; otherwise the run fails before anything is committed, tagged or published. This prevents a repeat of the `0.7.0-snapshot-snapshot` version below. The inputs are no longer pasted into the step's script, the input descriptions say what to enter, and the run title loses its stray quote.

- **`EsLintTask` follows the one-exit rule** ([#866](https://github.com/cydran/cydran/issues/866), PR [#897](https://github.com/cydran/cydran/pull/897)). The maintainer coding rules from the [#817](https://github.com/cydran/cydran/issues/817) review (one return per method, argument guards at the top, errors constructed where they are thrown, the normal path in the `else` of a `process.exit` check) now hold across `@cydran/build`. The only exception left in the older code was `EsLintTask`, which exited when `tsconfig.json` was missing and then carried on after the check; its normal path is now in the `else` branch. Behavior and output are unchanged.

- **`@cydran/build` works when installed as a package** ([#872](https://github.com/cydran/cydran/issues/872), PR [#899](https://github.com/cydran/cydran/pull/899)). Packed and installed outside the monorepo, as it will be published, the tool didn't work: `npm pack` shipped the placeholder CLI, and `test` couldn't find `ts-jest` or load the tool's TypeScript Jest setup file. `npm pack` now builds the tool first, `prepare` writes the placeholder only when there is no built CLI (so a fresh clone still gets it, and `npm install` in `packages/build` no longer resets a built one), `ts-jest` is found wherever npm installs it, and the setup file is plain CommonJS. A `files` list limits the tarball to the CLI, the setup file and `resources/`. Installed from the tarball, `validate`, `test`, `build` and `clean` pass. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)); the last prerequisite that blocks moving `@cydran/build` to its own repository ([#815](https://github.com/cydran/cydran/issues/815)).

- **An `init` task in `@cydran/build`** ([#900](https://github.com/cydran/cydran/issues/900), PR [#907](https://github.com/cydran/cydran/pull/907)). `npx @cydran/build init` sets up the current directory as a package built with the tool. In a directory without a `package.json` it asks for the npm project's fields and creates it. It adds the tool as a devDependency at the exact running version, the seven scripts, and the configuration sections the user picks (`build`, `format`, `source-headers`, `unit-tests`, `banner`) with only the values that differ from the defaults, plus `main`, `module`, `typings`, `exports` and `files` for `build`. It creates `tsconfig.json`, `src/index.ts` with a test, `README.md`, `.gitignore`, and stubs for `LICENSE`, the source file header and the banner, which it names as a follow-up. In an existing package it asks before replacing anything, and `--yes` keeps what is there. It asks before writing, like `fix` and `format`, and offers to run `npm install`. For this, options can now carry a value (`--name=my-lib`), the tool starts in a directory without a `package.json` (other tasks then fail, pointing to `init`), and `@inquirer/prompts` is a new dependency of the tool. Until the tool is published ([#815](https://github.com/cydran/cydran/issues/815)), `npm install` in a new package can't find it.

- **`@cydran/build` comes from npm, and `packages/build` is removed** ([#815](https://github.com/cydran/cydran/issues/815), PR [#913](https://github.com/cydran/cydran/pull/913)). The build tool now lives in its own repository, [cydran/cydran-build](https://github.com/cydran/cydran-build), with its own versions and releases, and is published to npm as `@cydran/build`. cydran, testsupport, integration and sandbox take it as an exact devDependency, 0.4.0, instead of linking `../build`, so a fresh clone no longer needs the tool built first. The tool is the removed copy plus two fixes made in its repository: it loads its own TypeScript next to a package's TypeScript 7, and its ESLint packages are pinned to the versions it was tested with. Published files don't change: the built `dist/` files are byte-identical. Tool issues now go to cydran/cydran-build. Prepared by [#872](https://github.com/cydran/cydran/issues/872)-[#880](https://github.com/cydran/cydran/issues/880), [#891](https://github.com/cydran/cydran/issues/891) and [#900](https://github.com/cydran/cydran/issues/900), following the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

### Other

- [`3408d1b`](https://github.com/cydran/cydran/commit/3408d1b6509de4ec85f493392230fb91db1414f6) and [`3aafce8`](https://github.com/cydran/cydran/commit/3aafce87e8bedc8b8df3dadda93b34759275169f): the 0.6.0 release cut was dispatched with `next_version` set to `0.7.0-snapshot`, and the workflow appended `-snapshot` again, so every package went to `0.7.0-snapshot-snapshot`. The version was corrected by hand. [#869](https://github.com/cydran/cydran/issues/869) makes the workflow reject such inputs.
- [`5a64378`](https://github.com/cydran/cydran/commit/5a64378456a2475de6a53e82d7896f9e8baacf1f): the identical `CHANGELOG.md` files of cydran, testsupport and integration were merged into this root changelog. Their history, 0.0.32 to 0.1.37 with version headings only, is under "Earlier releases" at the end.
- **`LoggerImpl` gets its property access injected** ([#752](https://github.com/cydran/cydran/issues/752), PR [#901](https://github.com/cydran/cydran/pull/901)). Loggers no longer call `getProperties()` on their context to read and watch their level, appenders and default-appender setting. They get that access through an internal argument resolver that takes the property key on each call, which the public `withPropertyFallbackSubscriber` can't, because a logger's keys depend on the key passed to `getLogger` and on the context name. The public API, the property keys and logging behavior are unchanged. `LoggerImpl` now has unit tests.
- **First draft of a Cydran guide** (PR [#801](https://github.com/cydran/cydran/pull/801)). Adds a guide at the repository root (`CYDRAN_GUIDE.md`, now `USER_GUIDE.md`): an overview of the framework, getting started, components and `$c()`, templates and the `c-*` attributes, data binding, messaging, dependency injection, lifecycle hooks, logging, filters and the state machine. Its author describes it as a first pass that hasn't been fully checked yet. No code changes.
- **A quick start** ([#914](https://github.com/cydran/cydran/issues/914), PR [#915](https://github.com/cydran/cydran/pull/915)). Adds `QUICK_START.md` at the repository root. It takes a new user from an empty directory to one component that shows a field, handles a click and binds an input, either in a page with a module script (JavaScript, Cydran from a CDN or a local copy) or in a Vite project (TypeScript), and points to `USER_GUIDE.md` for the rest. Both load Cydran as an ES module. Every sample was run against the 0.7.0 build. No code changes.
- **Complete READMEs** ([#285](https://github.com/cydran/cydran/issues/285), PR [#916](https://github.com/cydran/cydran/pull/916)). The root README and the READMEs of the cydran, testsupport and integration packages replace placeholders that pointed to an outdated wiki. The root README says what Cydran is, shows a short first component, points to `QUICK_START.md` and the guide, and covers installation and requirements; the package list and build commands are left to a developer guide ([#917](https://github.com/cydran/cydran/issues/917)). The cydran README mirrors it for npm. The testsupport README shows a `Harness` test with the Jest settings it needs. Every sample was run against the 0.7.0 build. No code changes.
- **A developer guide** ([#917](https://github.com/cydran/cydran/issues/917), PR [#920](https://github.com/cydran/cydran/pull/920)). Adds `DEVELOPER_GUIDE.md` at the repository root, for people working on Cydran itself: the packages, building from source, the package tasks from `@cydran/build`, running tests, the sandbox and its end-to-end tests, how Lerna and Nx run the tasks, working on the build tool, the yearly rollover and the coding standards. The naming standards move into it from the three `DEVELOPER.md` files, which are removed. The root README links to it. Every command in it was run as written in a fresh clone. No code changes.
- **A contributing guide** ([#284](https://github.com/cydran/cydran/issues/284), PR [#921](https://github.com/cydran/cydran/pull/921)). Adds `CONTRIBUTING.md` at the repository root: open an issue first, branch from the release branch and target it with the pull request, the change and changelog commits, commit messages, running `npm run rebuild` before opening a pull request, review, the code of conduct, and the MIT license with the contributor license agreement. Building and testing are left to the developer guide. The root and cydran READMEs link to it. No code changes.
- **Issue forms and a pull request template** ([#918](https://github.com/cydran/cydran/issues/918), PR [#923](https://github.com/cydran/cydran/pull/923)). GitHub's stock issue templates are replaced by three issue forms written for Cydran: a bug report that asks for the Cydran version, whether it's loaded as the ES module or the UMD build, where it runs, a minimal component and template, and any error; a feature request; and a task form for documentation, tests and cleanup. Each sets its issue type, and no field is required. Blank issues stay, with links to the Cydran guide and the contributing guide. A new pull request template has sections for the issue, the changes and the verification, and a checklist. They take effect once 0.7.0 is on `master`. No code changes.
- **Private reporting for conduct problems and vulnerabilities** ([#919](https://github.com/cydran/cydran/issues/919), PR [#924](https://github.com/cydran/cydran/pull/924)). The code of conduct now says to report problems to contact@cydran.io, which both maintainers read, and what happens with a report. A new `SECURITY.md` asks for vulnerabilities to be reported privately through the repository's Security tab, where private vulnerability reporting is now on, and says that only the latest release receives fixes. `CONTRIBUTING.md` links both. No code changes.
- **The guide is rewritten as `USER_GUIDE.md`** ([#905](https://github.com/cydran/cydran/issues/905), PR [#925](https://github.com/cydran/cydran/pull/925)). `CYDRAN_GUIDE.md` used APIs that no longer exist and was written around a sample project. It is now `USER_GUIDE.md`, a standalone guide for 0.7.0 with every example in JavaScript and TypeScript. Besides the topics it had, now corrected, it covers loading Cydran, every behavior, lists, regions and series, change detection, contexts, properties, logging, filters, custom behaviors, styling, errors, testing and upgrading. The READMEs, the quick start, the developer guide and the issue template config link to it. Five integration test files confirm behavior the guide describes that no test covered. The examples were type-checked and run in Chromium against the 0.7.0 build. No framework code changes.

### Issues closed (34)

[#284](https://github.com/cydran/cydran/issues/284), [#285](https://github.com/cydran/cydran/issues/285), [#560](https://github.com/cydran/cydran/issues/560), [#579](https://github.com/cydran/cydran/issues/579), [#711](https://github.com/cydran/cydran/issues/711), [#752](https://github.com/cydran/cydran/issues/752), [#788](https://github.com/cydran/cydran/issues/788), [#815](https://github.com/cydran/cydran/issues/815), [#856](https://github.com/cydran/cydran/issues/856), [#866](https://github.com/cydran/cydran/issues/866), [#869](https://github.com/cydran/cydran/issues/869), [#870](https://github.com/cydran/cydran/issues/870), [#872](https://github.com/cydran/cydran/issues/872), [#873](https://github.com/cydran/cydran/issues/873), [#874](https://github.com/cydran/cydran/issues/874), [#875](https://github.com/cydran/cydran/issues/875), [#876](https://github.com/cydran/cydran/issues/876), [#877](https://github.com/cydran/cydran/issues/877), [#878](https://github.com/cydran/cydran/issues/878), [#879](https://github.com/cydran/cydran/issues/879), [#880](https://github.com/cydran/cydran/issues/880), [#881](https://github.com/cydran/cydran/issues/881), [#884](https://github.com/cydran/cydran/issues/884), [#891](https://github.com/cydran/cydran/issues/891), [#896](https://github.com/cydran/cydran/issues/896), [#900](https://github.com/cydran/cydran/issues/900), [#903](https://github.com/cydran/cydran/issues/903), [#905](https://github.com/cydran/cydran/issues/905), [#909](https://github.com/cydran/cydran/issues/909), [#914](https://github.com/cydran/cydran/issues/914), [#917](https://github.com/cydran/cydran/issues/917), [#918](https://github.com/cydran/cydran/issues/918), [#919](https://github.com/cydran/cydran/issues/919), [#942](https://github.com/cydran/cydran/issues/942)

## [0.6.0](https://github.com/cydran/cydran/compare/v0.5.1...v0.6.0) (2026-12-02 UTC)

15 pull requests plus three direct commits, closing 15 issues. This release adds the `<c-each>` element, `Context.promote`, the Cydran standard types and separate ES module and UMD bundles. It moves the library build, source headers, formatting and the unit test check into `@cydran/build`, and moves the sandbox to Vite.

### Breaking changes

- **`expose(id)` is removed from `Context` and `Register`** ([#522](https://github.com/cydran/cydran/issues/522), PR [#851](https://github.com/cydran/cydran/pull/851)). It was a stub that always threw, so no working code depended on it, but code that names it no longer compiles. Use `Context.promote` instead (see Other).
- **`Mediator<T>.set` takes `T`** ([#750](https://github.com/cydran/cydran/issues/750), PR [#852](https://github.com/cydran/cydran/pull/852)). It took `unknown`, though its implementation was already typed `T`. Code that sets a value of another type no longer compiles. Nothing changes at runtime.
- **Deep imports and the `commonJsStrictGlobal` global are gone** ([#647](https://github.com/cydran/cydran/issues/647), PR [#859](https://github.com/cydran/cydran/pull/859)). Each package's new `exports` map exposes only the package itself, `./dist/*` and `./package.json`, so imports such as `@cydran/cydran/src/...` fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Nothing in the monorepo used them. The old bundle footer's stray `commonJsStrictGlobal` global is no longer set.
- **`$c().regions().get(name)` is declared to return `N | null`** ([#864](https://github.com/cydran/cydran/issues/864), PR [#867](https://github.com/cydran/cydran/pull/867)). It returns `null` when the region holds no component, but was declared to return `N`, so code compiled with `strictNullChecks` was never made to check. Code that uses the result without a `null` check no longer compiles; add a check or a non-null assertion (`!`). Nothing changes at runtime. Covered by the strict consumer-types integration test, with one fixture that must compile and one that must fail.

### Fixes

- **`$c().regions().set(name, null)` type-checks under `strictNullChecks`** ([#861](https://github.com/cydran/cydran/issues/861), PR [#863](https://github.com/cydran/cydran/pull/863)). Setting `null` is how a region is cleared, but the declaration took only a `Nestable`, so strict consumers got TS2345 and had to cast. `RegionContinuation.set` now takes `Nestable | null` and its documentation says `null` clears the region. Every call that compiled before still compiles, and nothing changes at runtime. The sandbox's two casts are removed. Covered by the strict consumer-types integration test and a new integration spec for clearing a region.
- **`stage.setComponent(null)` type-checks under `strictNullChecks`** ([#865](https://github.com/cydran/cydran/issues/865), PR [#868](https://github.com/cydran/cydran/pull/868)). Setting `null` removes the stage's component and leaves the stage empty, but the declaration took only a `Nestable`, so strict consumers got TS2345 and had to cast. `Stage.setComponent` now takes `Nestable | null` and its documentation says `null` removes the current component. Every call that compiled before still compiles, and nothing changes at runtime. The six casts in the integration tests are removed. Covered by the strict consumer-types integration test and a new integration spec for clearing the stage.
- [`bfc0b7d`](https://github.com/cydran/cydran/commit/bfc0b7dc81ce5bfd324301c8a32eb643e1ee5f95): the internal `endsWith` string check now uses `String.prototype.endsWith`. It compared the position of the first occurrence of the suffix, so it answered wrongly when the suffix also appeared earlier in the string (a CodeQL finding).

### Testing and sandbox

- **Sandbox moved from webpack to Vite, ESM only** ([#860](https://github.com/cydran/cydran/issues/860), PR [#862](https://github.com/cydran/cydran/pull/862)). The sandbox is built and served with Vite 8, set up from the vanilla-ts template, uses `@cydran/cydran` only as `dist/cydran.mjs`, and is checked with TypeScript 7 in strict mode. `npm run start` runs the Vite dev server on port 8085, `npm run build` type-checks and then builds, and `npm run preview` serves the build. The app mounts on `<div id="app">` instead of `<body>`, templates are imported with `?raw`, and `src/static` moves to `public/static`. Type errors anywhere in `src/` are reported in the dev terminal, in a badge and drawer on the page, in Vite's full-page error overlay, at the start of an e2e run (before any test runs) and by the build. webpack, Babel and the sandbox's placeholder Jest test are removed. The `validate` dependency check in `@cydran/build` now uses the configured source and test directories and skips a missing one, so a package without tests validates. The Playwright suite passes with the same counts as under webpack.

### Build and CI

- **Standard source file header and bundle banners** ([#817](https://github.com/cydran/cydran/issues/817), PR [#846](https://github.com/cydran/cydran/pull/846)). `@cydran/build` gains task options, a source header check in `validate`, a `fix` task that inserts missing headers and updates outdated years (with `--yes` for scripts), and a `banner` task that adds a version and copyright block to every bundle and shifts its source map. cydran, testsupport, integration and sandbox use the header in `conf/source-file-header.txt`, and 608 source files gained it.
- **Unit test check fixed, with orphaned tests reported** ([#844](https://github.com/cydran/cydran/issues/844), PR [#848](https://github.com/cydran/cydran/pull/848)). The unit test check in `validate` reported every source file as missing a test. It now maps each source file to its test, also lists tests with no matching source file, and is configured per package through a new `unit-tests` section with optional `failOnMissing` and `failOnOrphaned` flags. cydran and testsupport opt in without failing the build; integration and sandbox no longer get a report.
- **Source formatting** ([#813](https://github.com/cydran/cydran/issues/813), PR [#849](https://github.com/cydran/cydran/pull/849)). `@cydran/build` now formats TypeScript source with an internal formatter and layout rules for class, interface and enum bodies, configured through a new `format` section. `validate` fails on unformatted files, and a new `format` task rewrites them (with `--yes` for scripts). cydran, testsupport, integration and sandbox opt in, and their source is reformatted in a separate commit. A package's `cydran-build` section now overlays the default section property by property, so packages state only the settings that differ. A root `.gitattributes` and `.editorconfig` keep line endings LF.
- **Misplaced unit tests relocated** ([#847](https://github.com/cydran/cydran/issues/847), PR [#850](https://github.com/cydran/cydran/pull/850)). Twelve cydran unit tests move to the path their source file expects, the Utils tests split by aspect are merged into `Utils.spec.ts`, and an empty placeholder test is removed. A new `unit-tests.orphanExclude` setting leaves the `test/sanity` environment checks out of the orphan report. cydran now reports 247 of 327 source files missing a test, down from 259, and neither cydran nor testsupport reports orphaned tests.
- **Library build pipeline moved into `@cydran/build`** ([#857](https://github.com/cydran/cydran/issues/857), PR [#858](https://github.com/cydran/cydran/pull/858)). cydran, testsupport and integration build with `npx @cydran/build build` and clean with `npx @cydran/build clean`, replacing their `clean.*`, `transpile` and `aggregate*` scripts, `esbuild.js`, `conf/footer.js` and the dts-bundle-generator and esbuild tsconfigs. The new `build` task cleans, compiles, bundles the declarations and the JavaScript (esbuild-wasm), applies the banner and removes its intermediate output, configured through a new `build` section. The source, output and work directories come from the `common` settings, and `clean` removes the paths in a new `clean.paths` setting. dts-bundle-generator and esbuild-wasm are now dependencies of `@cydran/build` only, and the packages drop `cross-env`, `dts-bundle-generator`, `esbuild` and `fs-extra`. The published files are unchanged except for path labels in the non-minified bundles (`dist/src/` becomes `target/js/`).
- **Separate ESM and UMD bundles** ([#647](https://github.com/cydran/cydran/issues/647), PR [#859](https://github.com/cydran/cydran/pull/859)). cydran, testsupport and integration each publish an ES module (`<name>.mjs`, named exports, dependencies kept as imports) and a real UMD module (`<name>.js`), both minified as well (`.min.mjs`, `.min.js`), built from one compile with one shared, unchanged `.d.ts`. The UMD module registers an anonymous AMD module when `define.amd` is present, fills CommonJS `exports` otherwise, and else sets the global `<name>` after the module has run, so `noConflict()` keeps working. Each dependency is loaded the way the bundle was loaded, from `define`, `require` or a global set in the new `build.globals` setting, and a missing one fails naming it. The AMD dependency list holds only the dependencies the bundle uses. Each package's `package.json` gains an `exports` map (`import` → `.mjs`, `require` and `default` → `.js`, `types` → `.d.ts`) and `module`. `build.minify` is removed, so testsupport now publishes minified bundles too, and `banner.targets` defaults to every file the build writes. `@cydran/build` gets its first test, a Jest spec for the UMD wrapper. Covered by new integration specs for the script, `noConflict`, AMD and CommonJS paths, the ES module in Node, testsupport in Jest's ES module mode, the `exports` map and consumer types under `node16` and `bundler`.
- [`8a987cc`](https://github.com/cydran/cydran/commit/8a987cc2d0bf1faa0eb0a76dfb02a9fa3d169fba) and [`185b250`](https://github.com/cydran/cydran/commit/185b250a055399d4dc1a28f4c09413c02f6c396d): the npm deploy workflow's commit of updated package locks was disabled and then restored, leaving only its step renamed from "Push changes" to "Configure Git".

### Other

- **`<c-each>` element** ([#713](https://github.com/cydran/cydran/issues/713), PR [#855](https://github.com/cydran/cydran/pull/855)). A `<c-each items="...">` element renders a list in place, between its static siblings, as the list counterpart of `<c-series>`. Its settings are the `c-each` attribute's without the `c-each-` prefix (`mode`, `idkey`, `expression`). The `c-each` attribute is kept, because the HTML parser drops or moves an unknown element inside `<select>` and tables. Both forms share one implementation. **Behavior change in strict mode:** the check for settings that depend on another setting was inverted, so with `cydran.strict.enabled` both forms now also reject `expression` mode without an id expression and an `alt` slot without `c-test` (`ValidationError`). Covered by unit and integration tests and a new "Each Element" sandbox specimen with a Playwright spec.
- **Cydran standard types** ([#750](https://github.com/cydran/cydran/issues/750), PR [#852](https://github.com/cydran/cydran/pull/852)). Eight new exported types name values that are deliberately unrestricted: `MessagePayload`, `InstanceArgument`, `ConstructorArgument`, `LogArgument`, `PropertyValue`, `ModelValue`, `ScopeItem` and `ListItem`. Each is `unknown`, so it accepts any value and must be narrowed before use, but its name says what the value is for. Cydran's own signatures use them, for example `getObject`, `send`/`tell`, `Logger`, `MutableProperties.set`, `Scope.add`, `Filter.items` and the `mediate` reducer, and they appear in `cydran.d.ts`. Applications may use them in their own code but don't have to. Covered by compile-time unit tests and an integration test against the published package.
- **Standard types enforced by lint, and reducer inputs typed `ModelValue`** ([#853](https://github.com/cydran/cydran/issues/853), PR [#854](https://github.com/cydran/cydran/pull/854)). cydran's lint now rejects a bare `unknown` for logged values (`moreArgs`), instance arguments (`instanceArguments`) and constructor arguments (`argumentValues`), naming the standard type to use instead. Every reducer input is now a `ModelValue`, including `$c().onExpressionValueChange(...).reducedBy(fn)` and `AbstractBehavior.setReducerFn`, so these match the `mediate` reducer. Existing reducers keep compiling. Covered by new `WatchContinuationImpl` unit tests and an integration test that uses `reducedBy` against the published package.
- **`Context.promote(id, overrideId?)`** ([#522](https://github.com/cydran/cydran/issues/522), PR [#851](https://github.com/cydran/cydran/pull/851)). A child context can publish one of its own registrations to its parent, optionally under a different id. The objects that registration depends on stay internal to the child. The promoted object resolves in the child, so its dependencies come from the child, a singleton is one instance in both contexts, and a component gets the child context. A later re-registration in the child is picked up, and removing or releasing the child removes what it promoted. Promoting an id the child doesn't own, or onto an id the parent already has, throws `RegistrationError`; promoting from a root context throws `UnsupportedOperationError`. Covered by unit and integration tests and a new "DI: promote" sandbox specimen with a Playwright spec.
- **Licensing is consistently MIT** ([#842](https://github.com/cydran/cydran/issues/842), PR [#843](https://github.com/cydran/cydran/pull/843)). Every package and the repository root declare MIT under The Cydran Team, with copyright years 2018-2026. The sandbox's unfilled Apache-2.0 template and `ISC` declaration are replaced. A root `LICENSE`, identical to `packages/cydran/LICENSE` including its third-party attribution notices, is added.

### Issues closed (15)

[#522](https://github.com/cydran/cydran/issues/522), [#647](https://github.com/cydran/cydran/issues/647), [#713](https://github.com/cydran/cydran/issues/713), [#750](https://github.com/cydran/cydran/issues/750), [#813](https://github.com/cydran/cydran/issues/813), [#817](https://github.com/cydran/cydran/issues/817), [#842](https://github.com/cydran/cydran/issues/842), [#844](https://github.com/cydran/cydran/issues/844), [#847](https://github.com/cydran/cydran/issues/847), [#853](https://github.com/cydran/cydran/issues/853), [#857](https://github.com/cydran/cydran/issues/857), [#860](https://github.com/cydran/cydran/issues/860), [#861](https://github.com/cydran/cydran/issues/861), [#864](https://github.com/cydran/cydran/issues/864), [#865](https://github.com/cydran/cydran/issues/865)

## [0.5.1](https://github.com/cydran/cydran/compare/v0.5.0...v0.5.1) (2026-10-22 UTC)

24 pull requests plus one direct commit, closing 18 issues. This release focuses on callback lifetime (weak-reference) bugs, a new public registration API, `c-each` item values, component readiness guarding, and a browser-driven end-to-end test suite.

### Breaking changes

- **Callbacks are registered by method name** ([#816](https://github.com/cydran/cydran/issues/816), PR [#836](https://github.com/cydran/cydran/pull/836)). The public callback-registration APIs take the name of a method on a target object instead of a function. Inline closures are no longer accepted.
  - Reactive watch: `Mediator.watch(thisObject, name)`. From a component, `$c().onExpressionValueChange(expression).invoke(name)`, with an optional `.reducedBy(reducerFn)` before `.invoke`. It takes no target; the method is resolved on the component ([#840](https://github.com/cydran/cydran/issues/840), PR [#841](https://github.com/cydran/cydran/pull/841)).
  - Messaging: `$c().onMessage(...).forChannel(...).invoke(name)`.
  - Intervals: `$c().onInterval(...).invoke(name)`.
  - Property observers: `add/removeObserver`, `add/removePropertyObserver`, and `add/removeFallbackObserver` take `(thisObject, name)`. The injected `PropertySubscriber` and `PropertyFallBackSubscriber` types are now `(thisObject, name) => void` and no longer generic.
  - A name that isn't a method on the target throws the new `UnknownMethodError`. A missing target or name throws `NullValueError`, and a non-string name throws `InvalidTypeError`.
  - Lifecycle `addInitializer` / `addPreInitializer` / `addDisposer` are unchanged and still take a callback.
  - Migration: `(this, this.foo)` → `(this, "foo")`; `.invoke(this.foo)` → `.invoke("foo")`; `onExpressionValueChange(expr, this.foo)` → `onExpressionValueChange(expr).invoke("foo")`.
- **`$c()` is no longer a `Watchable`** ([#840](https://github.com/cydran/cydran/issues/840), PR [#841](https://github.com/cydran/cydran/pull/841)). `$c().getWatchScope()` is removed and the `Watchable` type is no longer exported. Both were internal to filters. `$c().evaluate(...)` is unchanged.
- **`$c()` methods that need a ready component throw `ComponentReadinessError`** when called too early ([#800](https://github.com/cydran/cydran/issues/800), PR [#806](https://github.com/cydran/cydran/pull/806)). This applies to `regions()`, `forSeries()`, `forElement()`, `forForm()`, `forForms()`, and `properties()`. Call them from `onMount`, not the constructor.

### Fixes

- **Reactive bindings and handlers stopped working after garbage collection** ([#832](https://github.com/cydran/cydran/issues/832), PR [#834](https://github.com/cydran/cydran/pull/834)). Several behaviors (`c-model`, `c-checked`, `c-focus`, multi-select) and filters registered inline closures that were held only by weak references. Once collected, the handler silently stopped firing. The closures are now retained, with forced-GC regression tests.
  - **[#825](https://github.com/cydran/cydran/issues/825)** (`c-model` intermittently dropped an early input) and **[#826](https://github.com/cydran/cydran/issues/826)** (`c-focus` focus trap intermittently failed to re-focus) were this same bug. Both fail every time under forced GC on the code before PR [#834](https://github.com/cydran/cydran/pull/834) and pass after it. PRs [#837](https://github.com/cydran/cydran/pull/837) and [#838](https://github.com/cydran/cydran/pull/838) add regression tests for them. No further framework change was needed.
- **Lifecycle callbacks are held strongly** ([#814](https://github.com/cydran/cydran/issues/814), PR [#835](https://github.com/cydran/cydran/pull/835)). Pre-initializers, initializers, and disposers are kept in a plain list until they run, then cleared, instead of in a weak-reference set.
- **`c-each` item `v()` went stale after same-key replacement** ([#812](https://github.com/cydran/cydran/issues/812), PR [#839](https://github.com/cydran/cydran/pull/839)). When the array got a new object with the same key (for example `items.map(i => ({ ...i }))`), the item kept rendering the old object, and `c-model` / `c-checked` on `v()` wrote to a detached copy. Reused item components now point at the current object. PR [#839](https://github.com/cydran/cydran/pull/839) also adds broad `v()` coverage across binding contexts and both id modes.
- **`c-model` on radio inputs** used the wrong behavior ([#830](https://github.com/cydran/cydran/issues/830), PR [#833](https://github.com/cydran/cydran/pull/833)). The `model:input` behavior factory now correctly selects `RadioModelBehavior`.
- **Garbage collection tests** were broken, and fixing them uncovered a bug that was also fixed ([#796](https://github.com/cydran/cydran/issues/796), PR [#803](https://github.com/cydran/cydran/pull/803)).
- **Sandbox routing** was broken ([#807](https://github.com/cydran/cydran/issues/807), PR [#809](https://github.com/cydran/cydran/pull/809), "Fixed over-eager garbage collection issues").
- **Forms integration test** was skipped because it failed ([#795](https://github.com/cydran/cydran/issues/795), PR [#798](https://github.com/cydran/cydran/pull/798)).

### Testing and sandbox

- **Browser-driven end-to-end suite** ([#818](https://github.com/cydran/cydran/issues/818)). The sandbox was reorganized into specimens (PR [#819](https://github.com/cydran/cydran/pull/819)). Playwright support was added (PR [#820](https://github.com/cydran/cydran/pull/820)) with Firefox and WebKit projects (PR [#821](https://github.com/cydran/cydran/pull/821)), and specimen stubs were added along with a `FactoryImpl` typo fix (PR [#822](https://github.com/cydran/cydran/pull/822)). Behavior e2e tests (PR [#827](https://github.com/cydran/cydran/pull/827)) and integration tests for series, `c-each`, errors, select, and radio (PRs [#828](https://github.com/cydran/cydran/pull/828), [#831](https://github.com/cydran/cydran/pull/831)) round it out.
- New specimens and specs guard the fixes above: forced-GC tests (PR [#834](https://github.com/cydran/cydran/pull/834)), Race Diagnostic (PR [#837](https://github.com/cydran/cydran/pull/837)), c-focus retention (PR [#838](https://github.com/cydran/cydran/pull/838)), and Each Item Values (PR [#839](https://github.com/cydran/cydran/pull/839)). PR [#841](https://github.com/cydran/cydran/pull/841) adds unit tests and a `continuation-watch` integration test for the fluent `onExpressionValueChange`.
- Integration test cleanup before release ([#810](https://github.com/cydran/cydran/issues/810), PR [#811](https://github.com/cydran/cydran/pull/811)).

### Build and CI

- GitHub Actions workflow creates a GitHub release when a release tag is created ([#729](https://github.com/cydran/cydran/issues/729), PR [#805](https://github.com/cydran/cydran/pull/805)).
- Workflow permissions tightened ([#797](https://github.com/cydran/cydran/issues/797), PR [#808](https://github.com/cydran/cydran/pull/808)).
- Builds no longer delete the coverage folder ([#793](https://github.com/cydran/cydran/issues/793), PR [#804](https://github.com/cydran/cydran/pull/804)).
- CI updated to Node 26 ([#823](https://github.com/cydran/cydran/issues/823), PR [#824](https://github.com/cydran/cydran/pull/824)).

### Other

- [`f38b3a53`](https://github.com/cydran/cydran/commit/f38b3a53df003af2842d2bf74638e85abd7f066a): removed a file that was added by mistake.

### Issues closed (18)

[#729](https://github.com/cydran/cydran/issues/729), [#793](https://github.com/cydran/cydran/issues/793), [#795](https://github.com/cydran/cydran/issues/795), [#796](https://github.com/cydran/cydran/issues/796), [#797](https://github.com/cydran/cydran/issues/797), [#800](https://github.com/cydran/cydran/issues/800), [#807](https://github.com/cydran/cydran/issues/807), [#810](https://github.com/cydran/cydran/issues/810), [#812](https://github.com/cydran/cydran/issues/812), [#814](https://github.com/cydran/cydran/issues/814), [#816](https://github.com/cydran/cydran/issues/816), [#818](https://github.com/cydran/cydran/issues/818), [#823](https://github.com/cydran/cydran/issues/823), [#825](https://github.com/cydran/cydran/issues/825), [#826](https://github.com/cydran/cydran/issues/826), [#830](https://github.com/cydran/cydran/issues/830), [#832](https://github.com/cydran/cydran/issues/832), [#840](https://github.com/cydran/cydran/issues/840)

## Earlier releases

Releases from 0.0.32 to 0.1.37 were recorded per package with standard-version, which wrote only the version, its compare link and its date. cydran, testsupport and integration had identical copies; they are merged here.

## [0.1.37](https://github.com/cydran/cydran/compare/v0.1.36...v0.1.37) (2020-08-06 UTC)

## [0.1.36](https://github.com/cydran/cydran/compare/v0.1.35...v0.1.36) (2020-08-06 UTC)

## [0.1.35](https://github.com/cydran/cydran/compare/v0.1.34...v0.1.35) (2020-07-30 UTC)

## [0.1.34](https://github.com/cydran/cydran/compare/v0.1.33...v0.1.34) (2020-07-27 UTC)

## [0.1.33](https://github.com/cydran/cydran/compare/v0.1.32...v0.1.33) (2020-07-16 UTC)

## [0.1.32](https://github.com/cydran/cydran/compare/v0.1.31...v0.1.32) (2020-07-15 UTC)

## [0.1.31](https://github.com/cydran/cydran/compare/v0.1.30...v0.1.31) (2020-07-13 UTC)

## [0.1.30](https://github.com/cydran/cydran/compare/v0.1.29...v0.1.30) (2020-07-09 UTC)

## [0.1.29](https://github.com/cydran/cydran/compare/v0.1.28...v0.1.29) (2020-07-08 UTC)

## [0.1.28](https://github.com/cydran/cydran/compare/v0.1.27...v0.1.28) (2020-07-05 UTC)

## [0.1.27](https://github.com/cydran/cydran/compare/v0.1.26...v0.1.27) (2020-07-04 UTC)

## [0.1.26](https://github.com/cydran/cydran/compare/v0.1.25...v0.1.26) (2020-07-04 UTC)

## [0.1.25](https://github.com/cydran/cydran/compare/v0.1.24...v0.1.25) (2020-06-30 UTC)

## [0.1.24](https://github.com/cydran/cydran/compare/v0.1.23...v0.1.24) (2020-06-29 UTC)

## [0.1.23](https://github.com/cydran/cydran/compare/v0.1.22...v0.1.23) (2020-06-28 UTC)

## [0.1.22](https://github.com/cydran/cydran/compare/v0.1.21...v0.1.22) (2020-06-25 UTC)

## [0.1.21](https://github.com/cydran/cydran/compare/v0.1.20...v0.1.21) (2020-06-13 UTC)

## [0.1.20](https://github.com/cydran/cydran/compare/v0.1.19...v0.1.20) (2020-06-07 UTC)

## [0.1.19](https://github.com/cydran/cydran/compare/v0.1.18...v0.1.19) (2020-06-05 UTC)

## [0.1.18](https://github.com/cydran/cydran/compare/v0.1.17...v0.1.18) (2020-06-04 UTC)

## [0.1.17](https://github.com/cydran/cydran/compare/v0.1.16...v0.1.17) (2020-05-24 UTC)

## [0.1.16](https://github.com/cydran/cydran/compare/v0.1.15...v0.1.16) (2020-05-20 UTC)

## [0.1.15](https://github.com/cydran/cydran/compare/v0.1.14...v0.1.15) (2020-05-18 UTC)

## [0.1.14](https://github.com/cydran/cydran/compare/v0.1.13...v0.1.14) (2020-05-14 UTC)

## [0.1.13](https://github.com/cydran/cydran/compare/v0.1.12...v0.1.13) (2020-05-13 UTC)

## [0.1.12](https://github.com/cydran/cydran/compare/v0.1.11...v0.1.12) (2020-05-13 UTC)

## [0.1.11](https://github.com/cydran/cydran/compare/v0.1.10...v0.1.11) (2020-05-06 UTC)

## [0.1.10](https://github.com/cydran/cydran/compare/v0.1.9...v0.1.10) (2020-05-02 UTC)

## [0.1.9](https://github.com/cydran/cydran/compare/v0.1.8...v0.1.9) (2020-04-23 UTC)

## [0.1.8](https://github.com/cydran/cydran/compare/v0.1.7...v0.1.8) (2020-04-21 UTC)

## [0.1.7](https://github.com/cydran/cydran/compare/v0.1.6...v0.1.7) (2020-04-21 UTC)

## [0.1.6](https://github.com/cydran/cydran/compare/v0.1.5...v0.1.6) (2020-04-10 UTC)

## [0.1.5](https://github.com/cydran/cydran/compare/v0.1.4...v0.1.5) (2020-04-09 UTC)

## [0.1.4](https://github.com/cydran/cydran/compare/v0.1.3...v0.1.4) (2020-04-02 UTC)

## [0.1.3](https://github.com/cydran/cydran/compare/v0.1.2...v0.1.3) (2020-04-02 UTC)

## [0.1.2](https://github.com/cydran/cydran/compare/v0.1.1...v0.1.2) (2020-02-25 UTC)

## [0.1.1](https://github.com/cydran/cydran/compare/v0.0.58...v0.1.1) (2020-02-25 UTC)

## [0.0.58](https://github.com/cydran/cydran/compare/v0.0.57...v0.0.58) (2020-02-24 UTC)

## [0.0.57](https://github.com/cydran/cydran/compare/v0.0.56...v0.0.57) (2020-02-23 UTC)

## [0.0.56](https://github.com/cydran/cydran/compare/v0.0.55...v0.0.56) (2020-02-22 UTC)

## [0.0.55](https://github.com/cydran/cydran/compare/v0.0.54...v0.0.55) (2020-02-18 UTC)

## [0.0.54](https://github.com/cydran/cydran/compare/v0.0.53...v0.0.54) (2020-02-06 UTC)

## [0.0.53](https://github.com/cydran/cydran/compare/v0.0.52...v0.0.53) (2020-01-31 UTC)

## [0.0.52](https://github.com/cydran/cydran/compare/v0.0.51...v0.0.52) (2020-01-31 UTC)

## [0.0.51](https://github.com/cydran/cydran/compare/v0.0.50...v0.0.51) (2020-01-30 UTC)

## [0.0.50](https://github.com/cydran/cydran/compare/v0.0.49...v0.0.50) (2020-01-28 UTC)

## [0.0.49](https://github.com/cydran/cydran/compare/v0.0.48...v0.0.49) (2020-01-23 UTC)

## [0.0.48](https://github.com/cydran/cydran/compare/v0.0.47...v0.0.48) (2020-01-15 UTC)

## [0.0.47](https://github.com/cydran/cydran/compare/v0.0.46...v0.0.47) (2020-01-15 UTC)

## [0.0.46](https://github.com/cydran/cydran/compare/v0.0.45...v0.0.46) (2020-01-13 UTC)

## [0.0.45](https://github.com/cydran/cydran/compare/v0.0.44...v0.0.45) (2020-01-11 UTC)

## [0.0.44](https://github.com/cydran/cydran/compare/v0.0.43...v0.0.44) (2020-01-08 UTC)

## [0.0.43](https://github.com/cydran/cydran/compare/v0.0.42...v0.0.43) (2020-01-01 UTC)

## [0.0.42](https://github.com/cydran/cydran/compare/v0.0.41...v0.0.42) (2019-12-16 UTC)

## [0.0.41](https://github.com/cydran/cydran/compare/v0.0.40...v0.0.41) (2019-12-16 UTC)

## [0.0.40](https://github.com/cydran/cydran/compare/v0.0.39...v0.0.40) (2019-12-13 UTC)

## [0.0.39](https://github.com/cydran/cydran/compare/v0.0.38...v0.0.39) (2019-12-13 UTC)

## [0.0.38](https://github.com/cydran/cydran/compare/v0.0.37...v0.0.38) (2019-12-11 UTC)

## [0.0.37](https://github.com/cydran/cydran/compare/v0.0.36...v0.0.37) (2019-12-07 UTC)

## [0.0.36](https://github.com/cydran/cydran/compare/v0.0.35...v0.0.36) (2019-12-06 UTC)

## [0.0.35](https://github.com/cydran/cydran/compare/v0.0.34...v0.0.35) (2019-12-04 UTC)

## [0.0.34](https://github.com/cydran/cydran/compare/v0.0.33...v0.0.34) (2019-12-02 UTC)

## [0.0.33](https://github.com/cydran/cydran/compare/v0.0.32...v0.0.33) (2019-11-27 UTC)

## [0.0.32](https://github.com/cydran/cydran/compare/v0.0.31...v0.0.32) (2019-11-23 UTC)
