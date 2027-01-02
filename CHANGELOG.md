# Changelog

All notable changes to Cydran are documented in this file.

## [0.8.0](https://github.com/cydran/cydran/compare/v0.7.0...v0.8.0) (unreleased)

In development on `release/0.8.0`. So far 1 pull request, closing 1 issue.

### Build and CI

- **A changelog section that quotes "In development on" no longer stops the release cut** ([#1049](https://github.com/cydran/cydran/issues/1049), PR [#1053](https://github.com/cydran/cydran/pull/1053)). The changelog script refused a section that contained the phrase anywhere, though it is meant to catch only the intro used while a release is in progress. It now checks only the section's first line, with the same error. The 0.7.0 section had to reword its [#974](https://github.com/cydran/cydran/issues/974) entry to get past the old check.

### Issues closed (1)

[#1049](https://github.com/cydran/cydran/issues/1049)

## [0.7.0](https://github.com/cydran/cydran/compare/v0.6.0...v0.7.0) (2027-01-01 UTC)

60 pull requests plus three direct commits, closing 60 issues (one of them, [#870](https://github.com/cydran/cydran/issues/870), an audit with no code change). This release fixes a run of component lifecycle, digest, and typing bugs found by auditing the user guide, lets components send messages over the component tree, and puts Cydran's loggers under one key convention. It moves `@cydran/build` into its own repository on npm and adds a user guide, a quick start, developer and contributing guides, and a style guide.

### Breaking changes

- **Cydran's loggers get keys under one convention, and follow the app's properties** ([#711](https://github.com/cydran/cydran/issues/711), PR [#902](https://github.com/cydran/cydran/pull/902)). Most loggers Cydran creates for itself got their loggers from the global context, so the properties passed to `create()` never reached them, and every behavior's key was `behavior-undefined`. Framework loggers are now resolved in the context of the component or context they log for, so an app's `cydran.logging.*` levels and appenders apply to them, and one object can be configured at runtime through its context-qualified key, e.g. `cydran.logging.admin.component-0-0-5.level`. Keys follow `cydran.logging.<context segments>.<concept>-<id>.<property>` with dashed lowercase names. These keys changed: `behavior-undefined` → `behavior-<id>`; `watcher` → `watcher-<id>`; `filter`, `limitOffsetFilter`, `pagedFilter` → `filter-<id>`, `limit-offset-filter-<id>`, `paged-filter-<id>`; `Predicate`, `SimplePredicate`, `Sort`, `Delegating` → `<kind>-phase-<id>`; `predicatePhase`, `comparisonEvaluator` → `indexed-evaluator-<id>`, `comparison-evaluator-<id>`; a context's name → `context`; `cydranStageInternals`, `cydranDigester`, `cydranSegmentDigester` → `stage`, `digester`, `segment-digester`. An app that set a level for an old key must use the new one. Labels now name the object and its instance. The `withLogger` declaration names its parameters `key` and `label`. The public `getLogger()` and the digesters still read the global context's properties.

- **The logging property `allowSupressDefaultAppender` is now `allow-suppress-default-appender`** ([#903](https://github.com/cydran/cydran/issues/903), PR [#904](https://github.com/cydran/cydran/pull/904)). The setting that lets a logger leave out the default console appender misspelled "suppress" and used camel case. It is now `allow-suppress-default-appender` at every level, e.g. `cydran.logging.allow-suppress-default-appender`; the old name is no longer read, so an app that sets it gets the console appender back until it uses the new one. `PropertyKeys.CYDRAN_LOG_ALLOW_SUPRESS_DEFAULT_APPENDER` is renamed `CYDRAN_LOG_ALLOW_SUPPRESS_DEFAULT_APPENDER`, with no alias. `PropertyKeys.CYDRAN_LOG_PREAMBLE_ORDER` is corrected from `cydran.logging.pramble.order` to `cydran.logging.preamble.order`; nothing reads that property yet.

- **Messages can be sent over the component hierarchy; `To` is now `ToContexts`** ([#788](https://github.com/cydran/cydran/issues/788), PR [#912](https://github.com/cydran/cydran/pull/912)). A component could direct messages only over the context hierarchy, plus one component scope, `To.IMMEDIATE_CHILD_COMPONENTS`, which reached region and series children but nothing a `c-each` rendered. `To` is renamed `ToContexts`, without `IMMEDIATE_CHILD_COMPONENTS`, and a new `ToComponents` has `PARENT`, `PARENTS`, `IMMEDIATE_CHILDREN`, `DESCENDANTS`, `ROOT`, and `GLOBALLY`. On a send, `withPropagation(...)` is renamed `toContexts(...)`, and `toComponents(...)` sends over the components: `this.$c().send("added", item).onChannel("cart").toComponents(ToComponents.PARENT)`. A component's children are the components in its regions, its series, and its `c-each`, including the `first`, `last`, and `empty` components whether or not they are shown; the topmost component is the one set on the stage. Only the targets' `onMessage` handlers receive the message, not their behaviors. A behavior sends from its component, and a `startFrom` path with a component scope throws an `IllegalArgumentError`. Context routing is unchanged. To update, rename `To` to `ToContexts` and `withPropagation` to `toContexts`, and replace `withPropagation(To.IMMEDIATE_CHILD_COMPONENTS)` with `toComponents(ToComponents.IMMEDIATE_CHILDREN)`; there are no aliases.

- **A digest that never settles throws a `DigestLoopError`** ([#926](https://github.com/cydran/cydran/issues/926), PR [#954](https://github.com/cydran/cydran/pull/954)). A digest repeats while watchers keep changing the model, up to `cydran.digest.maxEvaluations` passes. When the last pass still found changes, it stopped without an error and could leave the page partly updated. Now the last pass's changes are shown and a `DigestLoopError` is thrown that names the component and the limit. For a `c-on*` handler Cydran catches and logs it; a call to `$c().sync()` and the sender of a message receive it; an interval or `c-model` input leaves it uncaught. The usual cause is a watch that changes the value it watches. A digest that settles within the limit is unaffected, and the public API is unchanged.

- **Cydran's own messages go on a `"cydran"` channel** ([#940](https://github.com/cydran/cydran/issues/940), PR [#959](https://github.com/cydran/cydran/pull/959)). The component events (`Events.BEFORE_CHILD_ADDED` through `COMPONENT_NESTING_CHANGED`) went out on the default channel, the one a message gets when it is sent or subscribed without a channel, so an app message without a channel looked the same as a Cydran event. They now go on a channel named `"cydran"`, named by the new `CYDRAN_CHANNEL` export, and so does `CYDRAN_PREAPP_DISPOSAL`, which used a channel whose name wasn't exported. A subscription to an event without a channel no longer receives it; add `forChannel(CYDRAN_CHANNEL)`, as in `$c().onMessage(Events.AFTER_CHILD_ADDED).forChannel(CYDRAN_CHANNEL).invoke("onChildAdded")`. Messages sent or subscribed without a channel stay on the default channel. Apps can still send on `"cydran"`, though the user guide says the channel belongs to Cydran.
- **`c-model` no longer dispatches a `modelChanged` event** ([#960](https://github.com/cydran/cydran/issues/960), PR [#961](https://github.com/cydran/cydran/pull/961)). `c-model` on an input or a textarea dispatched a bubbling `modelChanged` DOM event on its element each time the model value reached it, at mount and on every change. Nothing in Cydran listened for it and it was never documented, so it is removed; code that listened for it with `addEventListener()` can watch the model with `$c().onExpressionValueChange(...)` instead. It turned up in an audit of the messages Cydran sends itself. The others are on the `"cydran"` channel, are DOM events with `cydran:` names, use a behavior's own `"dom"` channel, or are relays that keep the sender's channel.
- **Exports with no use outside the framework are removed** ([#943](https://github.com/cydran/cydran/issues/943), PR [#968](https://github.com/cydran/cydran/pull/968)). `@cydran/cydran` no longer exports `JSType`, `ArgumentType`, `ArgumentOption`, `PropFlagVals`, `padLeft`, `padRight`, `enumKeys`, or `setStrictTypeChecksEnabled`. Replace the padding helpers with `padStart()` and `padEnd()`, `enumKeys` with `Object.keys()`, and `JSType` with the names `typeof` returns. The `setStrictTypeChecksEnabled` function had no effect, and nothing used the other three. The type declarations still export everything else, and `index.ts` now lists the continuations and custom behavior types they already exported, such as `ActionContinuation` and `Mediator`. The doc comments of `sync()` and of the region `has()` method are corrected.
- **A few error messages are worded differently** ([#972](https://github.com/cydran/cydran/issues/972), PR [#973](https://github.com/cydran/cydran/pull/973)). `UnknownMethodError`, `UnknownRegionError`, `SelectorError`, and `MalformedOnEventError` put the name they report in double quotes instead of single ones, and `TemplateError`'s message for a template of the wrong type gets a comma before "or". Code that compares an error's message should check `error.name` instead.

### Fixes

- **A select's `c-model` stays in line with its `c-each` options** ([#856](https://github.com/cydran/cydran/issues/856), PR [#906](https://github.com/cydran/cydran/pull/906)). On a `<select>` whose options come from `c-each`, the browser could select the first option while the model held another value: with `c-model` written before `c-each`, and in either order when the options arrived after mount, were reordered or replaced, or changed in the same digest as the value. `c-each` now tells its host element when it has rendered its items, and `c-model` on a select then applies the model's value again, without writing to it. The model decides what is selected: a value that matches no option leaves nothing selected. A placeholder meant to show while the model is empty needs `value=""` (`<option value="" disabled>Select One...</option>`); one without a `value` no longer shows in that case. The public API is unchanged.

- **A repeated expression is evaluated once per digest pass** ([#579](https://github.com/cydran/cydran/issues/579), PR [#908](https://github.com/cydran/cydran/pull/908)). Each use of an expression in a component got its own mediator, so `{{m().name}}` written three times was evaluated three times in every pass, and `c-each` with a `c-value` setting added a mediator for every item it created. A component now keeps one mediator per expression and reducer, ignoring surrounding whitespace, so repeats of the same kind (the same interpolation, or `c-if` and `c-hidden` on one expression) share it. The same expression with different reducers, such as `{{m().x}}` and `c-hidden="m().x"`, keeps one mediator each, and each component keeps its own, so `c-each` items never share. Every use is still updated. The public API is unchanged.

- **A watch or filter set up in `onMount` works** ([#909](https://github.com/cydran/cydran/issues/909), PR [#910](https://github.com/cydran/cydran/pull/910)). A watch registered with `$c().onExpressionValueChange(...)` or a filter created with `$c().createFilter(...)` in a component's `onMount` or `onRemount` was never updated: its mediator was created after the component's mediators were mounted, so it stayed unmounted until the component was remounted. It worked only when the template already used the same expression. A mediator created while the component is mounted is now mounted at once, taking the current value as its baseline, so the watch fires on the next change, not when it is registered. The public API is unchanged.

- **Filters use less memory and time, and follow every change** ([#560](https://github.com/cydran/cydran/issues/560), PR [#911](https://github.com/cydran/cydran/pull/911)). Each phase of a filter (predicate, sort, `withPhase`, `withLimit`) kept a deep copy of its input and deep-compared it on every refresh, and predicate and sort expressions were compiled again for every item and comparison. Phases now keep nothing and run once per refresh, the expressions are compiled once, and `paged()` no longer adds an extra filter. With 10,000 items rendered through a paged filter, a sync after an edit takes about 30 ms instead of 120 ms, and the heap the component keeps drops from 3.4 to 1.5 MiB. Four wrong results are fixed: a parameter change in any phase but the first was ignored; after the list was replaced with copies of its items, a filter could keep returning the old objects; a filter built in a component's constructor stayed empty until the list changed; and `setPageSize` could leave the page past the end. The `m()` and `v()` functions now work in a component's constructor, so `$c().evaluate("m()...")` there reads the component instead of `{}`. The public API is unchanged.

- **The `Harness` `find()`, `findAll()`, and `setCheckedState()` methods are declared with their real types** ([#942](https://github.com/cydran/cydran/issues/942), PR [#944](https://github.com/cydran/cydran/pull/944)). In `@cydran/testsupport`, `find()` and `findAll()` were declared to return an element and an element array, though they return promises, so a test that left out `await` compiled and then failed. The `setCheckedState()` method was declared with only the options argument, though it takes the checked state first, so `setCheckedState(false, { name: "Terms" })` didn't compile. They are now declared as `find<E>(): Promise<E>`, `findAll(): Promise<HTMLElement[]>`, and `setCheckedState(checked, options?)`. The runtime behavior is unchanged.
- **A behavior parameter check is declared as returning `string | null`** ([#941](https://github.com/cydran/cydran/issues/941), PR [#946](https://github.com/cydran/cydran/pull/946)). A check given to `setValidations()` returns an error message when a value is wrong and `null` when it is fine, but the exported type `FieldValidations` declared its result as `string`, so under strict null checks a check returning `null` needed `null as unknown as string`. Checks are now declared to return `string | null`. A check declared as returning `string` still compiles, and the runtime behavior is unchanged.
- **A logging call never throws because of its values** ([#939](https://github.com/cydran/cydran/issues/939), PR [#947](https://github.com/cydran/cydran/pull/947)). A logger turned each further value into text with `JSON.stringify()` for objects and `toString()` for anything else, so `undefined` among the values threw a `TypeError` in the calling code, as did an object JSON can't convert, such as one with a cycle or holding a `BigInt`. Now `undefined` is written as `undefined`, and an object JSON can't convert as its string form, or `[object Object]`. Values that already logged keep their text, and appenders still receive the original values.
- **A registered factory is declared as receiving its argument values** ([#934](https://github.com/cydran/cydran/issues/934), PR [#948](https://github.com/cydran/cydran/pull/948)). The `registerPrototypeWithFactory()` and `registerSingletonWithFactory()` methods declared their factory as taking no arguments, but it is called with the values from its arguments builder, as one array, so under strict TypeScript a factory that read them didn't compile. The factory is now declared as `(argumentValues: ConstructorArgument[]) => T`. A factory without parameters still compiles, and the runtime behavior is unchanged.
- **A logged `Error` reaches the appenders as their error argument** ([#938](https://github.com/cydran/cydran/issues/938), PR [#949](https://github.com/cydran/cydran/pull/949)). An appender's error argument was always `null`, and an `Error` passed to a logger arrived among the further values. Now, when the last value is an `Error`, every appender gets it as the error argument and not among the further values, as the `Logger` documentation already said. An `Error` anywhere else stays among the further values. An appender that looked for the error in its further values now finds it in the error argument. The console appender prints it after the further values.
- **A context path from the root context can have one name, or none** ([#936](https://github.com/cydran/cydran/issues/936), PR [#950](https://github.com/cydran/cydran/pull/950)). A path such as `/admin`, given as the `startFrom` argument of `send()`, threw a `PathError`, because a path from the root context needed two or more names. It now starts at the root context's `admin` child, and `/` on its own starts at the root context. A path ending in `.`, such as `admin/.`, now means the context reached instead of failing as an unknown path. Every path that worked before resolves as it did.
- **An object path through a missing context throws a `PathError`** ([#935](https://github.com/cydran/cydran/issues/935), PR [#951](https://github.com/cydran/cydran/pull/951)). A path such as `nosuch/x` or `/nosuch/x`, given to `getObject()` or as a region's `path`, threw a `TypeError` from inside Cydran when the context it named didn't exist. It now throws `PathError: Unknown path: ` followed by the path, as a context path to a missing context already does. An unknown id at the end of a path still gives `null`, and every path that resolved before resolves as it did.

- **The arguments builder's `with()` and `withProvider()` accept an object path** ([#937](https://github.com/cydran/cydran/issues/937), PR [#952](https://github.com/cydran/cydran/pull/952)). They accepted only an id, so a path such as `admin/users/repository` failed with `ValidationError: id must be valid`, though `getObject()` takes paths. They now accept an id, a relative path, or a path from the root context, counted from the context the object is created in. A path through a missing context throws a `PathError` when the object is created. Ids resolve as before.

- **A change made in `onMount()` shows at once** ([#929](https://github.com/cydran/cydran/issues/929), PR [#955](https://github.com/cydran/cydran/pull/955)). The bindings read the model just before `onMount()` runs, and no digest followed it, so a value the hook changed stayed unshown until something else triggered a digest; the guide told readers to end `onMount()` with `$c().sync()`. Cydran now digests the component after its `onMount()`, as it already did after `onRemount()`, when the component's class or a base class defines `onMount()`. A watch whose value `onMount()` changes is now called at mount instead of at the next digest. Filling a list that is already on the page with items whose component defines `onMount()` costs more: each item's digest also reads the component holding the list and the items added before it (for 500 items, 253,000 reads instead of 2,500, and 25% more time in a jsdom benchmark). A `sync()` left at the end of `onMount()` does no harm. The public API is unchanged.

- **A component that is off the page can take children** ([#932](https://github.com/cydran/cydran/issues/932), PR [#957](https://github.com/cydran/cydran/pull/957)). Setting a component into a region or series of a component that had been removed from the page threw a `TypeError`, and once the holder was placed again the page showed the child's raw template. The child is now set up in the holding component's context, and it is mounted, with its `onMount()`, when the holder is placed again. Children that were mounted before the holder left behave as before. The public API is unchanged.
- **A service can receive messages through `withReceiver()`** ([#927](https://github.com/cydran/cydran/issues/927), PR [#958](https://github.com/cydran/cydran/pull/958)). The `Receiver` that `argumentsBuilder().withReceiver()` injected looked method names up on the context, so subscribing a method threw an `UnknownMethodError`, and it was never added to the context as a listener. It now subscribes the methods of the object it is injected into and receives the messages sent to the context that object is created in. Subscriptions made in the constructor are held until the object exists, so an unknown name makes `getObject()` throw. The context holds the receiver weakly, so the object has to keep it. The user guide has an example under "Services and other non-Cydran objects". The public API is unchanged.
- **Moving a component takes it out of its old region or series** ([#933](https://github.com/cydran/cydran/issues/933), PR [#962](https://github.com/cydran/cydran/pull/962)). Placing a component that one region or series held in another moved its element, but the old container kept holding it: its `get()` still returned the component, and clearing or setting it later unmounted the moved component or put another component's element in its new place. The old container now lets the component go first, so an old region is empty and an old series one shorter. A move runs `onUnmount()` and `onRemount()` once each, now also between two containers of the same component, and the moved component gets `PARENT_REMOVED` and then `PARENT_ADDED` instead of a single `PARENT_CHANGED`. A component in a locked region can't be moved: that throws a `LockedRegionError` and changes nothing. `c-each` items are not affected. The public API is unchanged.
- **The components inside a component leave the page with it** ([#930](https://github.com/cydran/cydran/issues/930), PR [#963](https://github.com/cydran/cydran/pull/963)). When a component was removed from a region or series, or from the stage, only it was unmounted: the components in its regions and series, at any depth, got no `onUnmount()`, still reported themselves mounted, and got no `onRemount()` or digest when it came back, so a change they made while away stayed unshown. They are now unmounted with it and remounted when it is placed again, each with its digest. A component's `onUnmount()` runs before its descendants', and its `onRemount()` after theirs, as `c-each` items already did. Their intervals now stop while they are away. Releasing the stage, which Cydran also does when the page unloads, now runs every mounted component's `onUnmount()`. Hiding with `c-if` still unmounts nothing. The public API is unchanged.
- **Components that leave the page can be garbage-collected** ([#956](https://github.com/cydran/cydran/issues/956), PR [#964](https://github.com/cydran/cydran/pull/964)). Every scope kept its child scopes in a plain array, so every component an app ever created stayed in memory with its behaviors, mediators, and loggers, and each new component took longer to create than the last: replacing a 100-item `c-each` list went from 110 ms to 1,261 ms by the 15th time, and test harnesses slowed down the same way. A scope now holds its children through weak references, so a removed component the app no longer refers to can be collected, while one the app keeps still works when placed again. The replacement now stays at about 160 ms. A stage's `$release()` also takes its root context out of the global context, so a service registered there no longer sends messages to a released stage. The public API is unchanged.
- **Scope items added after start reach the components already on the page** ([#965](https://github.com/cydran/cydran/issues/965), PR [#966](https://github.com/cydran/cydran/pull/966)). An item added to or removed from a context's scope after `start()` never reached the existing components, even after a `sync()`, because the change went only one level down and a component's scope sits two or three levels below its context's. It now reaches every component below, in child contexts and `c-each` items too, at the component's next digest; changing the scope still doesn't start one. An object created with `argumentsBuilder().withScopeItem(name)` in a child context also gets items from parent contexts' scopes now; before, it got `null` for them. The public API is unchanged.
- **Components in a `c-each` list stop running while off the page, and items are no longer created twice** ([#931](https://github.com/cydran/cydran/issues/931), PR [#967](https://github.com/cydran/cydran/pull/967)). A removed item and the components below it still reported `isConnected()` as `true`; they now report `false`. A list's `empty`, `first`, and `last` components were mounted with the list whether or not they were shown, so a hidden one's intervals and watches kept running. They are now mounted only while shown: `onMount()` the first time, `onUnmount()` when hidden, and `onRemount()` when shown again. With focus inside `empty`, adding the first item left `empty` on the page next to it; it is now removed. A list whose item component defines `onMount()` created extra item components that were never shown or removed; it now creates one per item. What [#930](https://github.com/cydran/cydran/issues/930) fixed for the other routes (region, series, and stage removal) is now covered by tests. The public API is unchanged.

### Testing and sandbox

- **Per-package fast Jest setup removed** ([#873](https://github.com/cydran/cydran/issues/873), PR [#885](https://github.com/cydran/cydran/pull/885)). cydran, testsupport, and integration no longer have `conf/jest.unit.ts`, `conf/jest.setup.js`, and `babel.config.js`, or the devDependencies `@babel/core`, `@babel/preset-env`, `@babel/preset-typescript`, and `ts-node`. They served `npx jest -c conf/jest.unit.ts`, a fast run through Babel that didn't type-check, so it could pass tests that `npm run test` fails. `npm run test` (ts-jest, type-checked) is now the only way to run the tests, and it used none of the removed files or dependencies. Published output is unchanged. Decided by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **The forced-GC test of `InitializersImpl` always runs** ([#896](https://github.com/cydran/cydran/issues/896), PR [#898](https://github.com/cydran/cydran/pull/898)). The test that guards against storing initializers weakly again read a global `gc` and was skipped when it was missing. The global only existed when another test file had imported `expose-gc` earlier in the same Jest worker, so depending on the order the test was silently skipped. The spec now imports `gc` itself and always runs the test. Test counts are unchanged.

### Build and CI

- **Unused dependencies removed from `@cydran/build`** ([#876](https://github.com/cydran/cydran/issues/876), PR [#882](https://github.com/cydran/cydran/pull/882)). The tool's `babel.config.js` and its two Babel presets, `@types/rimraf`, and `ts-node` (with its `tsconfig.json` section) are removed. Each was proven unused: nothing loads the Babel config because every Jest configuration sets a ts-jest transform, nothing imports `rimraf`, and nothing runs `ts-node`, which Jest would only need for a `jest.config.ts`. The tool's npm scripts are unchanged. The packages that link the tool see only their lockfiles' `../build` entries change. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)), which filed the remaining work before `@cydran/build` moves to its own repository as [#872](https://github.com/cydran/cydran/issues/872) to [#880](https://github.com/cydran/cydran/issues/880).

- **No more circular task dependency between `build` and `validate`** ([#881](https://github.com/cydran/cydran/issues/881), PR [#883](https://github.com/cydran/cydran/pull/883)). Every build printed "The task graph has a circular dependency", because `nx.json` made `validate` depend on the project's own `build` while `build` depends on `validate` and `test`. `validate` now depends only on its dependencies' builds, so each project runs `validate`, `test`, and `build` in that order, as the graph now guarantees. A full build runs the same tasks as before, and a root `npm run validate` builds only the projects others depend on.

- **Obsolete scripts and config files removed from the library packages and the root** ([#875](https://github.com/cydran/cydran/issues/875), PR [#886](https://github.com/cydran/cydran/pull/886)). cydran, testsupport, and integration lose `tsconfig.test.json`, `.babelrc`, `.jshintrc`, and `cydran-metadata.json`, which no tool reads, the `build.all` and `docsification` scripts (both called things that don't exist), `pkg.check` in cydran (run `npm pack --dry-run` instead), and the `docpress` key, along with `.npmignore` lines for tools the repository no longer has (webpack, Babel, nyc, FuseBox, and others). The root loses the `package` script, which no package defines, the `notes` key, and six stale `.gitignore` entries. The packed files of `@cydran/cydran` and `@cydran/testsupport` are unchanged. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **Unused devDependencies removed from the library packages and the root** ([#874](https://github.com/cydran/cydran/issues/874), PR [#887](https://github.com/cydran/cydran/pull/887)). cydran, testsupport, and integration no longer declare `@babel/cli`, `@babel/plugin-transform-modules-umd`, `docpress`, `@types/lodash`, or `source-map-support`. cydran also drops `babel-preset-env`, `cjs-to-es6`, `@testing-library/dom`, and `@testing-library/jest-dom`; testsupport drops `babel-preset-es2015`, `requirejs`, and `ts-mockito`; integration drops `babel-preset-es2015`, `@testing-library/jest-dom`, and `requirejs`. The root drops `expose-gc`. These were leftovers of the Babel, docpress, RequireJS, and older test setups, and nothing used them. `npm run install` now installs about 2,600 fewer packages across the three libraries. Dependencies that are still used stay: cydran's `requirejs` (its examples) and `ts-mockito`, integration's `@testing-library/dom` and `ts-mockito`, each library's `expose-gc`, and testsupport's runtime dependencies. Published output is unchanged. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **`start` and `eject` tasks removed from `@cydran/build`, and unknown task names fail** ([#877](https://github.com/cydran/cydran/issues/877), PR [#888](https://github.com/cydran/cydran/pull/888)). `start` copied a static directory into `dist/` and served it with Express; the sandbox builds and serves with Vite, and only its unused `start.new` script called it. `eject` only printed "Not yet implemented". Both are removed with the `start` configuration section, the `staticDirectory` and `staticFileExtensions` defaults, and the `express` and `fs-extra` dependencies. The sandbox loses its `start.new`, `build.new`, and `eject` scripts and its old `static/` directory. An unknown task name, such as `start` now or a misspelling, fails with exit code 1 and a list of the tasks, instead of silently running `help`; with no task name, `help` still runs. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **`help` in `@cydran/build` lists the tasks, options, and configuration** ([#878](https://github.com/cydran/cydran/issues/878), PR [#889](https://github.com/cydran/cydran/pull/889)). `npx @cydran/build help` printed only "Help Task run" and created empty `dist/` and `target/` directories. It now lists every task with a one-line description and its options, the `cydran-build` configuration sections, and the path of the tool's `default-config.json`, and creates nothing. `help <task>` describes one task. Arguments after the task name that don't start with `--` are no longer read as options: `help` takes at most one, the other tasks none, and a command with more fails with exit code 1 before anything runs (`build takes no arguments: foo`, where it used to report `foo is not an option of build`). A unit test checks that every task, option, and configuration section has a description. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **The `test` task of `@cydran/build` is configurable** ([#880](https://github.com/cydran/cydran/issues/880), PR [#890](https://github.com/cydran/cydran/pull/890)). The `test` task ran Jest with a fixed configuration. The `test` section now sets `coverage`, `setupFiles` (a package's own setup files, run after the tool's), `verbose`, `environment` (`jsdom` or `node`), `roots`, and `moduleDirectories`. `roots` and `moduleDirectories` default to the directories of the `common` section. The defaults give the same configuration as before, and no package sets the section, so test results and coverage are unchanged. A wrong value fails the task with the property named before any test runs. ts-jest is now given the package's `tsconfig.json` through `tsconfig`, the option it reads; `tsConfigPath` was ignored. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **A `docs` task in `@cydran/build`** ([#879](https://github.com/cydran/cydran/issues/879), PR [#892](https://github.com/cydran/cydran/pull/892)). cydran, testsupport, and integration generated their API documentation with their own `docs` scripts (`rimraf`, then `typedoc` with a package `typedoc.json`). They now run `npx @cydran/build docs`, which generates the same pages into `docs/` and replaces its contents on each run, as before. A new `docs` section sets the output directory, entry point, title, readme, and excluded files, with defaults matching the old `typedoc.json` files. An output directory that is or contains the source, test, output, or work directory, or is inside the source or test directory, fails the task before anything is written. `typedoc` moves to the tool's dependencies, and the packages lose `typedoc.json` and their `typedoc` and `rimraf` devDependencies. Published output is unchanged. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **`@cydran/build` tasks no longer create empty `dist` and `target` directories** ([#884](https://github.com/cydran/cydran/issues/884), PR [#893](https://github.com/cydran/cydran/pull/893)). Every task except `help` created the package's output and work directories before it ran, so `validate`, `fix`, `format`, `test`, `docs`, and an inactive `build` left them behind empty, and a root `npm run validate` on a clean tree left them in integration and sandbox. Tasks now create only the directories they write to. A successful `build` still leaves an empty `target/`. Build output and test results are unchanged.

- **`typescript` removed from the library packages** ([#891](https://github.com/cydran/cydran/issues/891), PR [#894](https://github.com/cydran/cydran/pull/894)). cydran, testsupport, and integration no longer declare `typescript` as a devDependency. Everything `@cydran/build` runs for them already used the tool's own `typescript`. integration's consumer type test, the only other user, now runs the tool's `tsc`, the compiler that produced the declarations it checks, so there is no second version to keep in step. Test results, built files, and generated docs are unchanged. Found while adding the `docs` task ([#879](https://github.com/cydran/cydran/issues/879)).

- **The release workflow accepts only plain versions** ([#869](https://github.com/cydran/cydran/issues/869), PR [#895](https://github.com/cydran/cydran/pull/895)). `release_version` and `next_version` must be plain `x.y.z` numbers without leading zeros, `next_version` must be higher, and `release_version` must match the snapshot version on `master`; otherwise the run fails before anything is committed, tagged, or published. This prevents a repeat of the `0.7.0-snapshot-snapshot` version below. The inputs are no longer pasted into the step's script, the input descriptions say what to enter, and the run title loses its stray quote.

- **`EsLintTask` follows the one-exit rule** ([#866](https://github.com/cydran/cydran/issues/866), PR [#897](https://github.com/cydran/cydran/pull/897)). The maintainer coding rules from the [#817](https://github.com/cydran/cydran/issues/817) review (one return per method, argument guards at the top, errors constructed where they are thrown, the normal path in the `else` of a `process.exit` check) now hold across `@cydran/build`. The only exception left in the older code was `EsLintTask`, which exited when `tsconfig.json` was missing and then carried on after the check; its normal path is now in the `else` branch. Behavior and output are unchanged.

- **`@cydran/build` works when installed as a package** ([#872](https://github.com/cydran/cydran/issues/872), PR [#899](https://github.com/cydran/cydran/pull/899)). Packed and installed outside the monorepo, as it will be published, the tool didn't work: `npm pack` shipped the placeholder CLI, and `test` couldn't find `ts-jest` or load the tool's TypeScript Jest setup file. `npm pack` now builds the tool first, `prepare` writes the placeholder only when there is no built CLI (so a fresh clone still gets it, and `npm install` in `packages/build` no longer resets a built one), `ts-jest` is found wherever npm installs it, and the setup file is plain CommonJS. A `files` list limits the tarball to the CLI, the setup file, and `resources/`. Installed from the tarball, `validate`, `test`, `build`, and `clean` pass. Found by the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)); the last prerequisite that blocks moving `@cydran/build` to its own repository ([#815](https://github.com/cydran/cydran/issues/815)).

- **An `init` task in `@cydran/build`** ([#900](https://github.com/cydran/cydran/issues/900), PR [#907](https://github.com/cydran/cydran/pull/907)). `npx @cydran/build init` sets up the current directory as a package built with the tool. In a directory without a `package.json` it asks for the npm project's fields and creates it. It adds the tool as a devDependency at the exact running version, the seven scripts, and the configuration sections the user picks (`build`, `format`, `source-headers`, `unit-tests`, `banner`) with only the values that differ from the defaults, plus `main`, `module`, `typings`, `exports`, and `files` for `build`. It creates `tsconfig.json`, `src/index.ts` with a test, `README.md`, `.gitignore`, and stubs for `LICENSE`, the source file header, and the banner, which it names as a follow-up. In an existing package it asks before replacing anything, and `--yes` keeps what is there. It asks before writing, like `fix` and `format`, and offers to run `npm install`. For this, options can now carry a value (`--name=my-lib`), the tool starts in a directory without a `package.json` (other tasks then fail, pointing to `init`), and `@inquirer/prompts` is a new dependency of the tool. The tool is published to npm by [#815](https://github.com/cydran/cydran/issues/815), in this release.

- **`@cydran/build` comes from npm, and `packages/build` is removed** ([#815](https://github.com/cydran/cydran/issues/815), PR [#913](https://github.com/cydran/cydran/pull/913)). The build tool now lives in its own repository, [cydran/cydran-build](https://github.com/cydran/cydran-build), with its own versions and releases, and is published to npm as `@cydran/build`. cydran, testsupport, integration, and sandbox take it as an exact devDependency, 0.4.0, instead of linking `../build`, so a fresh clone no longer needs the tool built first. The tool is the removed copy plus two fixes made in its repository: it loads its own TypeScript next to a package's TypeScript 7, and its ESLint packages are pinned to the versions it was tested with. Published files don't change: the built `dist/` files are byte-identical. Tool issues now go to cydran/cydran-build. Prepared by [#872](https://github.com/cydran/cydran/issues/872)-[#880](https://github.com/cydran/cydran/issues/880), [#891](https://github.com/cydran/cydran/issues/891), and [#900](https://github.com/cydran/cydran/issues/900), following the build tooling audit ([#870](https://github.com/cydran/cydran/issues/870)).

- **Lerna 10.1.3** ([#945](https://github.com/cydran/cydran/issues/945), PR [#953](https://github.com/cydran/cydran/pull/953)). The root moves from Lerna 8.1.8 to 10.1.3, and with it from Nx 19 to Nx 24. Lerna 10 needs Node 22.22.2, 24.15, or 26. `lerna run` no longer prefixes each output line with the package name; each task's output appears as one block under its header. In CI, `lerna version` now fails with `EBEHIND` when the checkout is behind its remote, so a push to `master` during a release cut stops the Release workflow before anything is committed or tagged. Task order, caching, test counts, and the release flags are unchanged.

- **`npm run rebuild` runs every task again** ([#969](https://github.com/cydran/cydran/issues/969), PR [#970](https://github.com/cydran/cydran/pull/970)). Since the Lerna 10 upgrade ([#945](https://github.com/cydran/cydran/issues/945)), Nx 24 kept its task cache in `~/.nx/<workspace id>/cache`, shared by every checkout, while the root `clean` script still removed `.nx/cache`, where Nx 19 kept it. So `clean` cleared nothing, and a rebuild replayed every validate, test, and build task from the cache instead of running it. `nx.json` now sets `cacheDirectory` to `.nx/cache`, so each clone or worktree has its own cache again and `clean` removes it. The developer guide says where the cache is. CI wasn't affected, and published output doesn't change. Found during the documentation review ([#922](https://github.com/cydran/cydran/issues/922)).

- **GitHub releases get their changelog section as notes** ([#974](https://github.com/cydran/cydran/issues/974), PR [#975](https://github.com/cydran/cydran/pull/975)). The GitHub Release workflow created each release with GitHub's generated notes, which listed only the squash-merged release PR. A new script, `.github/scripts/changelog-section.sh`, prints a version's section without its heading, followed by a "Full changelog" link, and the release is created with that text. The release cut runs the same script on `master` right after its version check, so a section that is missing, empty, not dated `(YYYY-MM-DD UTC)`, still opens with the in-progress intro, or has a bare `@name` outside code spans stops the cut before anything is committed or tagged. The published v0.5.1 and v0.6.0 releases get their sections as notes too.

- **Source headers and LICENSE files updated for 2027** ([#1047](https://github.com/cydran/cydran/issues/1047), PR [#1048](https://github.com/cydran/cydran/pull/1048)). The header check fills in the current year, so from January 1 every header reading 2018-2026 failed `validate`. Running `npm run fix` updated the 700 headers in cydran, testsupport, integration, and sandbox, and the six LICENSE files now read 2018-2027. Integration's header check also covers its `.mts`, `.mjs`, and `.cjs` test files, whose six headers it used to skip. No code changes; the bundle banners already take the year at build time.

### Other

- [`3408d1b`](https://github.com/cydran/cydran/commit/3408d1b6509de4ec85f493392230fb91db1414f6) and [`3aafce8`](https://github.com/cydran/cydran/commit/3aafce87e8bedc8b8df3dadda93b34759275169f): the 0.6.0 release cut was dispatched with `next_version` set to `0.7.0-snapshot`, and the workflow appended `-snapshot` again, so every package went to `0.7.0-snapshot-snapshot`. The version was corrected by hand. [#869](https://github.com/cydran/cydran/issues/869) makes the workflow reject such inputs.
- [`5a64378`](https://github.com/cydran/cydran/commit/5a64378456a2475de6a53e82d7896f9e8baacf1f): the identical `CHANGELOG.md` files of cydran, testsupport, and integration were merged into this root changelog. Their history, 0.0.32 to 0.1.37, had version headings only; those releases now have full sections ([#976](https://github.com/cydran/cydran/issues/976)).
- **`LoggerImpl` gets its property access injected** ([#752](https://github.com/cydran/cydran/issues/752), PR [#901](https://github.com/cydran/cydran/pull/901)). Loggers no longer call `getProperties()` on their context to read and watch their level, appenders, and default-appender setting. They get that access through an internal argument resolver that takes the property key on each call, which the public `withPropertyFallbackSubscriber` can't, because a logger's keys depend on the key passed to `getLogger` and on the context name. The public API, the property keys, and logging behavior are unchanged. `LoggerImpl` now has unit tests.
- **First draft of a Cydran guide** (PR [#801](https://github.com/cydran/cydran/pull/801)). Adds a guide at the repository root (`CYDRAN_GUIDE.md`, now `USER_GUIDE.md`): an overview of the framework, getting started, components and `$c()`, templates and the `c-*` attributes, data binding, messaging, dependency injection, lifecycle hooks, logging, filters, and the state machine. Its author describes it as a first pass that hasn't been fully checked yet. No code changes.
- **A quick start** ([#914](https://github.com/cydran/cydran/issues/914), PR [#915](https://github.com/cydran/cydran/pull/915)). Adds `QUICK_START.md` at the repository root. It takes a new user from an empty directory to one component that shows a field, handles a click, and binds an input, either in a page with a module script (JavaScript, Cydran from a CDN or a local copy) or in a Vite project (TypeScript), and points to `USER_GUIDE.md` for the rest. Both load Cydran as an ES module. Every sample was run against the 0.7.0 build. No code changes.
- **Complete READMEs** ([#285](https://github.com/cydran/cydran/issues/285), PR [#916](https://github.com/cydran/cydran/pull/916)). The root README and the READMEs of the cydran, testsupport, and integration packages replace placeholders that pointed to an outdated wiki. The root README says what Cydran is, shows a short first component, points to `QUICK_START.md` and the guide, and covers installation and requirements; the package list and build commands are left to a developer guide ([#917](https://github.com/cydran/cydran/issues/917)). The cydran README mirrors it for npm. The testsupport README shows a `Harness` test with the Jest settings it needs. Every sample was run against the 0.7.0 build. No code changes.
- **A developer guide** ([#917](https://github.com/cydran/cydran/issues/917), PR [#920](https://github.com/cydran/cydran/pull/920)). Adds `DEVELOPER_GUIDE.md` at the repository root, for people working on Cydran itself: the packages, building from source, the package tasks from `@cydran/build`, running tests, the sandbox and its end-to-end tests, how Lerna and Nx run the tasks, working on the build tool, the yearly rollover, and the coding standards. The naming standards move into it from the three `DEVELOPER.md` files, which are removed. The root README links to it. Every command in it was run as written in a fresh clone. No code changes.
- **A contributing guide** ([#284](https://github.com/cydran/cydran/issues/284), PR [#921](https://github.com/cydran/cydran/pull/921)). Adds `CONTRIBUTING.md` at the repository root: open an issue first, branch from the release branch and target it with the pull request, the change and changelog commits, commit messages, running `npm run rebuild` before opening a pull request, review, the code of conduct, and the MIT license with the contributor license agreement. Building and testing are left to the developer guide. The root and cydran READMEs link to it. No code changes.
- **Issue forms and a pull request template** ([#918](https://github.com/cydran/cydran/issues/918), PR [#923](https://github.com/cydran/cydran/pull/923)). GitHub's stock issue templates are replaced by three issue forms written for Cydran: a bug report that asks for the Cydran version, whether it's loaded as the ES module or the UMD build, where it runs, a minimal component and template, and any error; a feature request; and a task form for documentation, tests, and cleanup. Each sets its issue type, and no field is required. Blank issues stay, with links to the Cydran guide and the contributing guide. A new pull request template has sections for the issue, the changes, and the verification, plus a checklist. They take effect once 0.7.0 is on `master`. No code changes.
- **Private reporting for conduct problems and vulnerabilities** ([#919](https://github.com/cydran/cydran/issues/919), PR [#924](https://github.com/cydran/cydran/pull/924)). The code of conduct now says to report problems to contact@cydran.io, which both maintainers read, and what happens with a report. A new `SECURITY.md` asks for vulnerabilities to be reported privately through the repository's Security tab, where private vulnerability reporting is now on, and says that only the latest release receives fixes. `CONTRIBUTING.md` links both. No code changes.
- **The guide is rewritten as `USER_GUIDE.md`** ([#905](https://github.com/cydran/cydran/issues/905), PR [#925](https://github.com/cydran/cydran/pull/925)). `CYDRAN_GUIDE.md` used APIs that no longer exist and was written around a sample project. It is now `USER_GUIDE.md`, a standalone guide for 0.7.0 with every example in JavaScript and TypeScript. Besides the topics it had, now corrected, it covers loading Cydran, every behavior, lists, regions and series, change detection, contexts, properties, logging, filters, custom behaviors, styling, errors, testing, and upgrading. The READMEs, the quick start, the developer guide, and the issue template config link to it. Five integration test files confirm behavior the guide describes that no test covered. The examples were type-checked and run in Chromium against the 0.7.0 build. No framework code changes.
- **Documentation reviewed for the release** ([#922](https://github.com/cydran/cydran/issues/922), PR [#971](https://github.com/cydran/cydran/pull/971)). The documentation was checked against the code, and every sample was run. The developer guide's setup now uses a plain `npm install`, which installs the root's tools and then every package (the guide said it installed only the root's tools), and it names the Node versions Lerna 10 needs. The user guide no longer says `c-if` sets `CHILD_CONSUMPTION_PROHIBITED`. The READMEs link `SECURITY.md`, the quick start points to the developer guide for the packages, and the contributing guide names all three issue forms. The two examples in `packages/cydran/examples/` used `builder()`, which no longer exists, and now use `create()`. Three unpublished `md_docs/test_plan.md` files are removed. The review also found the cache bug fixed by [#969](https://github.com/cydran/cydran/issues/969). No code changes.
- **A style guide, and the text aligned with it** ([#972](https://github.com/cydran/cydran/issues/972), PR [#973](https://github.com/cydran/cydran/pull/973)). `DEVELOPER_GUIDE.md` has a "Style guide" section: American spelling, UTC dates and times, the formats for numbers, currency, and units, the Oxford comma, quotation marks, and the rules for writing about the API, which now cover the changelog, comments, TSDoc, and test names too. `CONTRIBUTING.md` links to it. The guides, the READMEs, the issue forms, this changelog (released sections included), and the comments and test names in every package now follow it. The reworded error messages are under Breaking changes; no other code changes.
- **Changelog sections for every release from 0.0.22 to 0.5.0** ([#976](https://github.com/cydran/cydran/issues/976), PR [#1046](https://github.com/cydran/cydran/pull/1046)). The changelog had full sections only from 0.5.1 on. Releases 0.0.32 to 0.1.37 had bare headings under "Earlier releases," and 0.0.22 to 0.0.31, 0.2.0, 0.2.1, 0.4.0, and 0.5.0 had no entry. Every release now has a section with its pull requests, issues, and direct commits. The sections follow the release milestones, which now hold exactly the work each tag shipped. Every pull request up to 0.5.0, apart from the release pull requests, first got a ticket and a description in the current format. After the merge, the sections become those tags' GitHub release notes. No code changes.

### Issues closed (60)

[#284](https://github.com/cydran/cydran/issues/284), [#285](https://github.com/cydran/cydran/issues/285), [#560](https://github.com/cydran/cydran/issues/560), [#579](https://github.com/cydran/cydran/issues/579), [#711](https://github.com/cydran/cydran/issues/711), [#752](https://github.com/cydran/cydran/issues/752), [#788](https://github.com/cydran/cydran/issues/788), [#815](https://github.com/cydran/cydran/issues/815), [#856](https://github.com/cydran/cydran/issues/856), [#866](https://github.com/cydran/cydran/issues/866), [#869](https://github.com/cydran/cydran/issues/869), [#870](https://github.com/cydran/cydran/issues/870), [#872](https://github.com/cydran/cydran/issues/872), [#873](https://github.com/cydran/cydran/issues/873), [#874](https://github.com/cydran/cydran/issues/874), [#875](https://github.com/cydran/cydran/issues/875), [#876](https://github.com/cydran/cydran/issues/876), [#877](https://github.com/cydran/cydran/issues/877), [#878](https://github.com/cydran/cydran/issues/878), [#879](https://github.com/cydran/cydran/issues/879), [#880](https://github.com/cydran/cydran/issues/880), [#881](https://github.com/cydran/cydran/issues/881), [#884](https://github.com/cydran/cydran/issues/884), [#891](https://github.com/cydran/cydran/issues/891), [#896](https://github.com/cydran/cydran/issues/896), [#900](https://github.com/cydran/cydran/issues/900), [#903](https://github.com/cydran/cydran/issues/903), [#905](https://github.com/cydran/cydran/issues/905), [#909](https://github.com/cydran/cydran/issues/909), [#914](https://github.com/cydran/cydran/issues/914), [#917](https://github.com/cydran/cydran/issues/917), [#918](https://github.com/cydran/cydran/issues/918), [#919](https://github.com/cydran/cydran/issues/919), [#922](https://github.com/cydran/cydran/issues/922), [#926](https://github.com/cydran/cydran/issues/926), [#927](https://github.com/cydran/cydran/issues/927), [#929](https://github.com/cydran/cydran/issues/929), [#930](https://github.com/cydran/cydran/issues/930), [#931](https://github.com/cydran/cydran/issues/931), [#932](https://github.com/cydran/cydran/issues/932), [#933](https://github.com/cydran/cydran/issues/933), [#934](https://github.com/cydran/cydran/issues/934), [#935](https://github.com/cydran/cydran/issues/935), [#936](https://github.com/cydran/cydran/issues/936), [#937](https://github.com/cydran/cydran/issues/937), [#938](https://github.com/cydran/cydran/issues/938), [#939](https://github.com/cydran/cydran/issues/939), [#940](https://github.com/cydran/cydran/issues/940), [#941](https://github.com/cydran/cydran/issues/941), [#942](https://github.com/cydran/cydran/issues/942), [#943](https://github.com/cydran/cydran/issues/943), [#945](https://github.com/cydran/cydran/issues/945), [#956](https://github.com/cydran/cydran/issues/956), [#960](https://github.com/cydran/cydran/issues/960), [#965](https://github.com/cydran/cydran/issues/965), [#969](https://github.com/cydran/cydran/issues/969), [#972](https://github.com/cydran/cydran/issues/972), [#974](https://github.com/cydran/cydran/issues/974), [#976](https://github.com/cydran/cydran/issues/976), [#1047](https://github.com/cydran/cydran/issues/1047)

## [0.6.0](https://github.com/cydran/cydran/compare/v0.5.1...v0.6.0) (2026-12-02 UTC)

15 pull requests plus three direct commits, closing 15 issues. This release adds the `<c-each>` element, `Context.promote`, the Cydran standard types, and separate ES module and UMD bundles. It moves the library build, source headers, formatting, and the unit test check into `@cydran/build`, and moves the sandbox to Vite.

### Breaking changes

- **The `expose(id)` method is removed from `Context` and `Register`** ([#522](https://github.com/cydran/cydran/issues/522), PR [#851](https://github.com/cydran/cydran/pull/851)). It was a stub that always threw, so no working code depended on it, but code that names it no longer compiles. Use `Context.promote` instead (see Other).
- **The `Mediator<T>.set` method takes `T`** ([#750](https://github.com/cydran/cydran/issues/750), PR [#852](https://github.com/cydran/cydran/pull/852)). It took `unknown`, though its implementation was already typed `T`. Code that sets a value of another type no longer compiles. Nothing changes at runtime.
- **Deep imports and the `commonJsStrictGlobal` global are gone** ([#647](https://github.com/cydran/cydran/issues/647), PR [#859](https://github.com/cydran/cydran/pull/859)). Each package's new `exports` map exposes only the package itself, `./dist/*`, and `./package.json`, so imports such as `@cydran/cydran/src/...` fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Nothing in the monorepo used them. The old bundle footer's stray `commonJsStrictGlobal` global is no longer set.
- **The `$c().regions().get(name)` method is declared to return `N | null`** ([#864](https://github.com/cydran/cydran/issues/864), PR [#867](https://github.com/cydran/cydran/pull/867)). It returns `null` when the region holds no component, but was declared to return `N`, so code compiled with `strictNullChecks` was never made to check. Code that uses the result without a `null` check no longer compiles; add a check or a non-null assertion (`!`). Nothing changes at runtime. Covered by the strict consumer-types integration test, with one fixture that must compile and one that must fail.

### Fixes

- **A call to `$c().regions().set(name, null)` type-checks under `strictNullChecks`** ([#861](https://github.com/cydran/cydran/issues/861), PR [#863](https://github.com/cydran/cydran/pull/863)). Setting `null` is how a region is cleared, but the declaration took only a `Nestable`, so strict consumers got TS2345 and had to cast. The `RegionContinuation.set` method now takes `Nestable | null` and its documentation says `null` clears the region. Every call that compiled before still compiles, and nothing changes at runtime. The sandbox's two casts are removed. Covered by the strict consumer-types integration test and a new integration spec for clearing a region.
- **A call to `stage.setComponent(null)` type-checks under `strictNullChecks`** ([#865](https://github.com/cydran/cydran/issues/865), PR [#868](https://github.com/cydran/cydran/pull/868)). Setting `null` removes the stage's component and leaves the stage empty, but the declaration took only a `Nestable`, so strict consumers got TS2345 and had to cast. The `Stage.setComponent` method now takes `Nestable | null` and its documentation says `null` removes the current component. Every call that compiled before still compiles, and nothing changes at runtime. The six casts in the integration tests are removed. Covered by the strict consumer-types integration test and a new integration spec for clearing the stage.
- [`bfc0b7d`](https://github.com/cydran/cydran/commit/bfc0b7dc81ce5bfd324301c8a32eb643e1ee5f95): the internal `endsWith` string check now uses `String.prototype.endsWith`. It compared the position of the first occurrence of the suffix, so it answered wrongly when the suffix also appeared earlier in the string (a CodeQL finding).

### Testing and sandbox

- **Sandbox moved from webpack to Vite, ESM only** ([#860](https://github.com/cydran/cydran/issues/860), PR [#862](https://github.com/cydran/cydran/pull/862)). The sandbox is built and served with Vite 8, set up from the vanilla-ts template, uses `@cydran/cydran` only as `dist/cydran.mjs`, and is checked with TypeScript 7 in strict mode. `npm run start` runs the Vite dev server on port 8085, `npm run build` type-checks and then builds, and `npm run preview` serves the build. The app mounts on `<div id="app">` instead of `<body>`, templates are imported with `?raw`, and `src/static` moves to `public/static`. Type errors anywhere in `src/` are reported in the dev terminal, in a badge and drawer on the page, in Vite's full-page error overlay, at the start of an e2e run (before any test runs), and by the build. webpack, Babel, and the sandbox's placeholder Jest test are removed. The `validate` dependency check in `@cydran/build` now uses the configured source and test directories and skips a missing one, so a package without tests validates. The Playwright suite passes with the same counts as under webpack.

### Build and CI

- **Standard source file header and bundle banners** ([#817](https://github.com/cydran/cydran/issues/817), PR [#846](https://github.com/cydran/cydran/pull/846)). `@cydran/build` gains task options, a source header check in `validate`, a `fix` task that inserts missing headers and updates outdated years (with `--yes` for scripts), and a `banner` task that adds a version and copyright block to every bundle and shifts its source map. cydran, testsupport, integration, and sandbox use the header in `conf/source-file-header.txt`, and 608 source files gained it.
- **Unit test check fixed, with orphaned tests reported** ([#844](https://github.com/cydran/cydran/issues/844), PR [#848](https://github.com/cydran/cydran/pull/848)). The unit test check in `validate` reported every source file as missing a test. It now maps each source file to its test, also lists tests with no matching source file, and is configured per package through a new `unit-tests` section with optional `failOnMissing` and `failOnOrphaned` flags. cydran and testsupport opt in without failing the build; integration and sandbox no longer get a report.
- **Source formatting** ([#813](https://github.com/cydran/cydran/issues/813), PR [#849](https://github.com/cydran/cydran/pull/849)). `@cydran/build` now formats TypeScript source with an internal formatter and layout rules for class, interface, and enum bodies, configured through a new `format` section. `validate` fails on unformatted files, and a new `format` task rewrites them (with `--yes` for scripts). cydran, testsupport, integration, and sandbox opt in, and their source is reformatted in a separate commit. A package's `cydran-build` section now overlays the default section property by property, so packages state only the settings that differ. A root `.gitattributes` and `.editorconfig` keep line endings LF.
- **Misplaced unit tests relocated** ([#847](https://github.com/cydran/cydran/issues/847), PR [#850](https://github.com/cydran/cydran/pull/850)). Twelve cydran unit tests move to the path their source file expects, the Utils tests split by aspect are merged into `Utils.spec.ts`, and an empty placeholder test is removed. A new `unit-tests.orphanExclude` setting leaves the `test/sanity` environment checks out of the orphan report. cydran now reports 247 of 327 source files missing a test, down from 259, and neither cydran nor testsupport reports orphaned tests.
- **Library build pipeline moved into `@cydran/build`** ([#857](https://github.com/cydran/cydran/issues/857), PR [#858](https://github.com/cydran/cydran/pull/858)). cydran, testsupport, and integration build with `npx @cydran/build build` and clean with `npx @cydran/build clean`, replacing their `clean.*`, `transpile`, and `aggregate*` scripts, `esbuild.js`, `conf/footer.js`, and the dts-bundle-generator and esbuild tsconfigs. The new `build` task cleans, compiles, bundles the declarations and the JavaScript (esbuild-wasm), applies the banner, and removes its intermediate output, configured through a new `build` section. The source, output, and work directories come from the `common` settings, and `clean` removes the paths in a new `clean.paths` setting. dts-bundle-generator and esbuild-wasm are now dependencies of `@cydran/build` only, and the packages drop `cross-env`, `dts-bundle-generator`, `esbuild`, and `fs-extra`. The published files are unchanged except for path labels in the non-minified bundles (`dist/src/` becomes `target/js/`).
- **Separate ESM and UMD bundles** ([#647](https://github.com/cydran/cydran/issues/647), PR [#859](https://github.com/cydran/cydran/pull/859)). cydran, testsupport, and integration each publish an ES module (`<name>.mjs`, named exports, dependencies kept as imports) and a real UMD module (`<name>.js`), both minified as well (`.min.mjs`, `.min.js`), built from one compile with one shared, unchanged `.d.ts`. The UMD module registers an anonymous AMD module when `define.amd` is present, fills CommonJS `exports` otherwise, and else sets the global `<name>` after the module has run, so `noConflict()` keeps working. Each dependency is loaded the way the bundle was loaded, from `define`, `require`, or a global set in the new `build.globals` setting, and a missing one fails naming it. The AMD dependency list holds only the dependencies the bundle uses. Each package's `package.json` gains an `exports` map (`import` → `.mjs`, `require` and `default` → `.js`, `types` → `.d.ts`) and `module`. `build.minify` is removed, so testsupport now publishes minified bundles too, and `banner.targets` defaults to every file the build writes. `@cydran/build` gets its first test, a Jest spec for the UMD wrapper. Covered by new integration specs for the script, `noConflict`, AMD, and CommonJS paths; the ES module in Node; testsupport in Jest's ES module mode; the `exports` map; and consumer types under `node16` and `bundler`.
- [`8a987cc`](https://github.com/cydran/cydran/commit/8a987cc2d0bf1faa0eb0a76dfb02a9fa3d169fba) and [`185b250`](https://github.com/cydran/cydran/commit/185b250a055399d4dc1a28f4c09413c02f6c396d): the npm deploy workflow's commit of updated package locks was disabled and then restored, leaving only its step renamed from "Push changes" to "Configure Git".

### Other

- **`<c-each>` element** ([#713](https://github.com/cydran/cydran/issues/713), PR [#855](https://github.com/cydran/cydran/pull/855)). A `<c-each items="...">` element renders a list in place, between its static siblings, as the list counterpart of `<c-series>`. Its settings are the `c-each` attribute's without the `c-each-` prefix (`mode`, `idkey`, `expression`). The `c-each` attribute is kept, because the HTML parser drops or moves an unknown element inside `<select>` and tables. Both forms share one implementation. **Behavior change in strict mode:** the check for settings that depend on another setting was inverted, so with `cydran.strict.enabled` both forms now also reject `expression` mode without an id expression and an `alt` slot without `c-test` (`ValidationError`). Covered by unit and integration tests and a new "Each Element" sandbox specimen with a Playwright spec.
- **Cydran standard types** ([#750](https://github.com/cydran/cydran/issues/750), PR [#852](https://github.com/cydran/cydran/pull/852)). Eight new exported types name values that are deliberately unrestricted: `MessagePayload`, `InstanceArgument`, `ConstructorArgument`, `LogArgument`, `PropertyValue`, `ModelValue`, `ScopeItem`, and `ListItem`. Each is `unknown`, so it accepts any value and must be narrowed before use, but its name says what the value is for. Cydran's own signatures use them, for example `getObject`, `send`/`tell`, `Logger`, `MutableProperties.set`, `Scope.add`, `Filter.items`, and the `mediate` reducer, and they appear in `cydran.d.ts`. Applications may use them in their own code but don't have to. Covered by compile-time unit tests and an integration test against the published package.
- **Standard types enforced by lint, and reducer inputs typed `ModelValue`** ([#853](https://github.com/cydran/cydran/issues/853), PR [#854](https://github.com/cydran/cydran/pull/854)). cydran's lint now rejects a bare `unknown` for logged values (`moreArgs`), instance arguments (`instanceArguments`), and constructor arguments (`argumentValues`), naming the standard type to use instead. Every reducer input is now a `ModelValue`, including `$c().onExpressionValueChange(...).reducedBy(fn)` and `AbstractBehavior.setReducerFn`, so these match the `mediate` reducer. Existing reducers keep compiling. Covered by new `WatchContinuationImpl` unit tests and an integration test that uses `reducedBy` against the published package.
- **The `Context.promote(id, overrideId?)` method** ([#522](https://github.com/cydran/cydran/issues/522), PR [#851](https://github.com/cydran/cydran/pull/851)). A child context can publish one of its own registrations to its parent, optionally under a different id. The objects that registration depends on stay internal to the child. The promoted object resolves in the child, so its dependencies come from the child, a singleton is one instance in both contexts, and a component gets the child context. A later re-registration in the child is picked up, and removing or releasing the child removes what it promoted. Promoting an id the child doesn't own, or onto an id the parent already has, throws `RegistrationError`; promoting from a root context throws `UnsupportedOperationError`. Covered by unit and integration tests and a new "DI: promote" sandbox specimen with a Playwright spec.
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
- **The continuation `$c()` returns is no longer a `Watchable`** ([#840](https://github.com/cydran/cydran/issues/840), PR [#841](https://github.com/cydran/cydran/pull/841)). The `$c().getWatchScope()` method is removed and the `Watchable` type is no longer exported. Both were internal to filters. The `$c().evaluate(...)` method is unchanged.
- **Methods of `$c()` that need a ready component throw `ComponentReadinessError`** when called too early ([#800](https://github.com/cydran/cydran/issues/800), PR [#806](https://github.com/cydran/cydran/pull/806)). This applies to `regions()`, `forSeries()`, `forElement()`, `forForm()`, `forForms()`, and `properties()`. Call them from `onMount`, not the constructor.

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

## [0.5.0](https://github.com/cydran/cydran/compare/v0.4.0...v0.5.0) (2025-12-04 UTC)

29 pull requests, closing 30 issues. The ESLint rules turned off when ESLint was adopted are back on, `any` gives way to `unknown`, `c-model` binds typed values, and CI builds on Node 22 and 24. It reached `master` through PR [#780](https://github.com/cydran/cydran/pull/780), a squash of `release/0.5.0`.

### Breaking changes

- **The `@typescript-eslint/no-explicit-any` rule is back on, and `any` replaced with `unknown` or specific types** ([#732](https://github.com/cydran/cydran/issues/732), PR [#751](https://github.com/cydran/cydran/pull/751)). This is a type-level breaking change for TypeScript code that relied on `any` in Cydran's signatures, such as message payloads passed to callbacks: those values are now `unknown` and must be narrowed.
- **The `c-model` behavior binds number and date inputs to numbers and `Date` objects** ([#775](https://github.com/cydran/cydran/issues/775), PR [#785](https://github.com/cydran/cydran/pull/785)). This is a breaking change for models that held these inputs' values as strings.

### Fixes

- **A component set as the stage's root wasn't initialized properly** ([#753](https://github.com/cydran/cydran/issues/753), PR [#757](https://github.com/cydran/cydran/pull/757)).
- **Changes made through a subscriber weren't always digested** ([#764](https://github.com/cydran/cydran/issues/764), PR [#769](https://github.com/cydran/cydran/pull/769)).
- **A property observer's callback ran twice for one change** ([#773](https://github.com/cydran/cydran/issues/773), PR [#774](https://github.com/cydran/cydran/pull/774)).
- **A region's `value` attribute caused a population error during the digest** ([#790](https://github.com/cydran/cydran/issues/790), PR [#794](https://github.com/cydran/cydran/pull/794)).

### Testing and sandbox

- **Properties tests audited** ([#648](https://github.com/cydran/cydran/issues/648)). No change was needed: the audit found nothing that called for a code change.
- **A stray radio button removed from the sandbox's read-only example** ([#765](https://github.com/cydran/cydran/issues/765), PR [#784](https://github.com/cydran/cydran/pull/784)).
- **Skipped tests restored or marked as broken** ([#786](https://github.com/cydran/cydran/issues/786), PR [#789](https://github.com/cydran/cydran/pull/789)).

### Build and CI

- **Branch protection rules configured** ([#721](https://github.com/cydran/cydran/issues/721)). Done in the repository's settings, which have changed since.
- **A `validate` task in the build package checks `package.json` for exact dependency versions** ([#730](https://github.com/cydran/cydran/issues/730), PR [#731](https://github.com/cydran/cydran/pull/731)).
- **The `@typescript-eslint/no-unused-vars` rule is back on** ([#733](https://github.com/cydran/cydran/issues/733), PR [#761](https://github.com/cydran/cydran/pull/761)).
- **The `@typescript-eslint/ban-types` rule setting removed** ([#734](https://github.com/cydran/cydran/issues/734), PR [#782](https://github.com/cydran/cydran/pull/782)).
- **The `@typescript-eslint/no-this-alias` rule is back on** ([#735](https://github.com/cydran/cydran/issues/735), PR [#759](https://github.com/cydran/cydran/pull/759)).
- **The `@typescript-eslint/no-unsafe-function-type` rule is back on** ([#736](https://github.com/cydran/cydran/issues/736), PR [#770](https://github.com/cydran/cydran/pull/770)).
- **The `@typescript-eslint/no-wrapper-object-types` rule is back on** ([#737](https://github.com/cydran/cydran/issues/737), PR [#783](https://github.com/cydran/cydran/pull/783)).
- **The `@typescript-eslint/no-empty-object-type` rule is back on** ([#738](https://github.com/cydran/cydran/issues/738), PR [#763](https://github.com/cydran/cydran/pull/763)).
- **The `no-useless-escape` rule is back on** ([#739](https://github.com/cydran/cydran/issues/739), PR [#762](https://github.com/cydran/cydran/pull/762)).
- **The `no-mixed-spaces-and-tabs` rule is back on** ([#740](https://github.com/cydran/cydran/issues/740), PR [#758](https://github.com/cydran/cydran/pull/758)).
- **The `no-case-declarations` rule is back on** ([#741](https://github.com/cydran/cydran/issues/741), PR [#779](https://github.com/cydran/cydran/pull/779)).
- **The `no-prototype-builtins` rule is back on** ([#742](https://github.com/cydran/cydran/issues/742), PR [#772](https://github.com/cydran/cydran/pull/772)).
- **The `prefer-rest-params` rule is back on** ([#743](https://github.com/cydran/cydran/issues/743), PR [#781](https://github.com/cydran/cydran/pull/781)).
- **The `no-fallthrough` rule is back on** ([#744](https://github.com/cydran/cydran/issues/744), PR [#748](https://github.com/cydran/cydran/pull/748)).
- **The `prefer-spread` rule is back on** ([#745](https://github.com/cydran/cydran/issues/745), PR [#778](https://github.com/cydran/cydran/pull/778)).
- **The `prefer-const` rule is back on** ([#746](https://github.com/cydran/cydran/issues/746), PR [#747](https://github.com/cydran/cydran/pull/747)).
- **CI builds on Node 22 and Node 24** ([#791](https://github.com/cydran/cydran/issues/791), PR [#792](https://github.com/cydran/cydran/pull/792)).
- [`add3eb2e`](https://github.com/cydran/cydran/commit/add3eb2e9533a2b5e72173240ba7abc01d02c797) and [`0c0f73c8`](https://github.com/cydran/cydran/commit/0c0f73c8427d469adf8dd1fa39199e45fa31c8cb): the Node 24 and Node 22 build workflows declare their `permissions`, fixing code scanning alerts 15 and 14.

### Other

- **New `To.IMMEDIATE_CHILD_COMPONENTS` sends a message to the components in a component's regions** ([#504](https://github.com/cydran/cydran/issues/504), PR [#787](https://github.com/cydran/cydran/pull/787)).
- **Types for the property subscribers and their callbacks** ([#754](https://github.com/cydran/cydran/issues/754), PRs [#755](https://github.com/cydran/cydran/pull/755) and [#756](https://github.com/cydran/cydran/pull/756)).
- **A `name` option in `ComponentOptions`** ([#767](https://github.com/cydran/cydran/issues/767), PR [#768](https://github.com/cydran/cydran/pull/768)).
- **Clearer error when `forForm()` names a form without a `c-id`** ([#776](https://github.com/cydran/cydran/issues/776), PR [#777](https://github.com/cydran/cydran/pull/777)).

### Issues closed (30)

[#504](https://github.com/cydran/cydran/issues/504), [#648](https://github.com/cydran/cydran/issues/648), [#721](https://github.com/cydran/cydran/issues/721), [#730](https://github.com/cydran/cydran/issues/730), [#732](https://github.com/cydran/cydran/issues/732), [#733](https://github.com/cydran/cydran/issues/733), [#734](https://github.com/cydran/cydran/issues/734), [#735](https://github.com/cydran/cydran/issues/735), [#736](https://github.com/cydran/cydran/issues/736), [#737](https://github.com/cydran/cydran/issues/737), [#738](https://github.com/cydran/cydran/issues/738), [#739](https://github.com/cydran/cydran/issues/739), [#740](https://github.com/cydran/cydran/issues/740), [#741](https://github.com/cydran/cydran/issues/741), [#742](https://github.com/cydran/cydran/issues/742), [#743](https://github.com/cydran/cydran/issues/743), [#744](https://github.com/cydran/cydran/issues/744), [#745](https://github.com/cydran/cydran/issues/745), [#746](https://github.com/cydran/cydran/issues/746), [#753](https://github.com/cydran/cydran/issues/753), [#754](https://github.com/cydran/cydran/issues/754), [#764](https://github.com/cydran/cydran/issues/764), [#765](https://github.com/cydran/cydran/issues/765), [#767](https://github.com/cydran/cydran/issues/767), [#773](https://github.com/cydran/cydran/issues/773), [#775](https://github.com/cydran/cydran/issues/775), [#776](https://github.com/cydran/cydran/issues/776), [#786](https://github.com/cydran/cydran/issues/786), [#790](https://github.com/cydran/cydran/issues/790), [#791](https://github.com/cydran/cydran/issues/791)

## [0.4.0](https://github.com/cydran/cydran/compare/v0.2.1...v0.4.0) (2025-05-01 UTC)

44 pull requests, closing 56 issues. There was no 0.3.0 release. Modules are replaced by a tree of contexts, a component's methods move behind `$c()`, expressions read the scope with `s()`, messaging has one `send` method, and the packages are published to npm as `@cydran/cydran` and `@cydran/testsupport`. The work planned for 0.2.2 joined `release/0.3.0` through PR [#706](https://github.com/cydran/cydran/pull/706), which reached `master` through PR [#723](https://github.com/cydran/cydran/pull/723) (commit [`1141db65`](https://github.com/cydran/cydran/commit/1141db65754dfe91c01e63c2adf4087dbfefd6ac)); the release workflow commits on `master` followed.

### Breaking changes

- **Expressions read the scope through an `s()` function** ([#616](https://github.com/cydran/cydran/issues/616), PR [#617](https://github.com/cydran/cydran/pull/617)). This is a breaking change for templates that read scope items by name: they now read them with `s().name`.
- **Components run work on an interval with `$c().onInterval()`, and Cydran's methods move behind `$c()`** ([#620](https://github.com/cydran/cydran/issues/620), PR [#623](https://github.com/cydran/cydran/pull/623)). This is a breaking change for components that called Cydran's methods directly, such as `getEl()`, `forElement()`, or `setChild()`: they now call them through `$c()`, and `setChild(name, component)` becomes `$c().regions().set(name, component)`.
- **Modules replaced by a tree of contexts** ([#629](https://github.com/cydran/cydran/issues/629), PRs [#631](https://github.com/cydran/cydran/pull/631) and [#642](https://github.com/cydran/cydran/pull/642)). This is a breaking change for applications that used `builder()` or modules: they now use `create()` and contexts.
- **`Disposable` renamed `Releasable`, and `$dispose()` renamed `$release()`** ([#664](https://github.com/cydran/cydran/issues/664), PR [#674](https://github.com/cydran/cydran/pull/674)). This is a breaking change for code that called `$dispose()` on a stage or another object: it now calls `$release()`.
- **A `path` attribute on `c-region` replaces `component` and `context`** ([#672](https://github.com/cydran/cydran/issues/672), PR [#680](https://github.com/cydran/cydran/pull/680)). This is a breaking change for templates that used the `component` or `context` attribute.
- **Legacy `script` regions removed, and `c-region` attributes lose their prefix** ([#677](https://github.com/cydran/cydran/issues/677), PR [#679](https://github.com/cydran/cydran/pull/679)). This is a breaking change for templates that used `script` regions or prefixed region attributes.
- **One `send` method with a `To` value replaces the `sendTo...` methods** ([#694](https://github.com/cydran/cydran/issues/694), PR [#695](https://github.com/cydran/cydran/pull/695)). This is a breaking change for code that called the `sendTo...` methods.

### Fixes

- **`c-each` moves its items instead of re-nesting them all, so focus isn't lost** ([#471](https://github.com/cydran/cydran/issues/471), PR [#618](https://github.com/cydran/cydran/pull/618)).
- **Expressions using `v()` in `c-each` items and regions were evaluated before the value was set** ([#565](https://github.com/cydran/cydran/issues/565)). Fixed along the way by other changes in this release.
- **A possible memory leak in `ObservableImpl`** ([#650](https://github.com/cydran/cydran/issues/650), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **The build failed on Windows** ([#707](https://github.com/cydran/cydran/issues/707), PR [#714](https://github.com/cydran/cydran/pull/714)).

### Testing and sandbox

- **Unit tests reactivated and extended on the context branch** ([#1045](https://github.com/cydran/cydran/issues/1045), PRs [#634](https://github.com/cydran/cydran/pull/634), [#637](https://github.com/cydran/cydran/pull/637), [#638](https://github.com/cydran/cydran/pull/638), [#639](https://github.com/cydran/cydran/pull/639), and [#646](https://github.com/cydran/cydran/pull/646)).

### Build and CI

- **Build tool configuration and scripts verified** ([#675](https://github.com/cydran/cydran/issues/675)). No change was needed: the configuration and scripts were current.
- **The build package's generated `bin` folder untracked** ([#684](https://github.com/cydran/cydran/issues/684), PR [#685](https://github.com/cydran/cydran/pull/685)).
- **CI builds on Linux, macOS, and Windows** ([#705](https://github.com/cydran/cydran/issues/705), PR [#714](https://github.com/cydran/cydran/pull/714)).
- **Release process set up in the new build infrastructure** ([#717](https://github.com/cydran/cydran/issues/717)). Done in commits on `master`: [`3499e25e`](https://github.com/cydran/cydran/commit/3499e25e4b70e1e9639a3e758864366475537b24) to [`f5b53790`](https://github.com/cydran/cydran/commit/f5b53790c408740d507b08671645f21fc0cb50db) added the Release workflow in May 2024, and commits in April 2025 set up its git identity, token, and lockfile commits.
- **Every dependency pinned to an exact version** ([#719](https://github.com/cydran/cydran/issues/719), PR [#720](https://github.com/cydran/cydran/pull/720)).
- **Packages published to npm by a GitHub Actions workflow** ([#724](https://github.com/cydran/cydran/issues/724)). Done in commits [`dbe15498`](https://github.com/cydran/cydran/commit/dbe15498ef1af19c67f04cd2bb897b3bcd9482bf), [`cc24f3d7`](https://github.com/cydran/cydran/commit/cc24f3d763d18406def2f3f1cb28c5a300a92fc8), [`4abd838b`](https://github.com/cydran/cydran/commit/4abd838bccf41a86c92714b7d3008aea213016b3), and [`d96619d9`](https://github.com/cydran/cydran/commit/d96619d9eebf0bce4f4794ca0c22d9752d5f8ffa), which added the Deploy release workflow.
- **READMEs for the public packages** ([#726](https://github.com/cydran/cydran/issues/726)). Done in commits [`10ab03df`](https://github.com/cydran/cydran/commit/10ab03df5220f99ce935539ec0790dc8bfa6ae46) and [`35e565c0`](https://github.com/cydran/cydran/commit/35e565c0eeb12f11cd36554713168b7566267367).
- **CI workflow names normalized** ([#727](https://github.com/cydran/cydran/issues/727)). Done in commit [`e6635a9b`](https://github.com/cydran/cydran/commit/e6635a9bdcc388fef9c7b90c3671aeb61ca1d479).
- **Packages published to npm as `@cydran/cydran` and `@cydran/testsupport`** ([#728](https://github.com/cydran/cydran/issues/728)). Done by the v0.4.0 cut, after commits [`915d4095`](https://github.com/cydran/cydran/commit/915d4095ca644d0308c835416bad85103df8fff4) and [`bedddd06`](https://github.com/cydran/cydran/commit/bedddd06e67c9b675d85f25b7bed707b0c91be66) made the packages public and left unpublished files out.
- **Development dependencies updated (March 2022)** ([#1038](https://github.com/cydran/cydran/issues/1038), PR [#615](https://github.com/cydran/cydran/pull/615)).
- **Development dependencies updated (September 2022)** ([#1039](https://github.com/cydran/cydran/issues/1039), PR [#632](https://github.com/cydran/cydran/pull/632)).
- **Development dependencies updated, including TypeScript 5.0 (March 2023)** ([#1040](https://github.com/cydran/cydran/issues/1040), PR [#633](https://github.com/cydran/cydran/pull/633)).
- **Development dependencies updated, including TypeScript 5.1 (June 2023)** ([#1041](https://github.com/cydran/cydran/issues/1041), PR [#636](https://github.com/cydran/cydran/pull/636)).
- **Development dependencies updated, including TypeScript 5.2 (September 2023)** ([#1042](https://github.com/cydran/cydran/issues/1042), PR [#640](https://github.com/cydran/cydran/pull/640)).
- **Development dependencies updated, and linting moved from TSLint to ESLint (January 2024)** ([#1043](https://github.com/cydran/cydran/issues/1043), PR [#644](https://github.com/cydran/cydran/pull/644)).
- **Development dependencies of the monorepo packages aligned, and TSLint removed (September 2024)** ([#1044](https://github.com/cydran/cydran/issues/1044), PR [#676](https://github.com/cydran/cydran/pull/676)).

### Other

- **A code of conduct** ([#283](https://github.com/cydran/cydran/issues/283), PR [#696](https://github.com/cydran/cydran/pull/696)).
- **Properties notify listeners of changes, and keep a local copy of what they inherit** ([#486](https://github.com/cydran/cydran/issues/486), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **The stage can register a function that chooses a behavior class for an element** ([#585](https://github.com/cydran/cydran/issues/585), PR [#614](https://github.com/cydran/cydran/pull/614)).
- **New `c-inert` behavior** ([#622](https://github.com/cydran/cydran/issues/622), PR [#628](https://github.com/cydran/cydran/pull/628)).
- **A component's actions return its context** ([#624](https://github.com/cydran/cydran/issues/624), PR [#700](https://github.com/cydran/cydran/pull/700)).
- **The `getObject` method takes a module id** ([#626](https://github.com/cydran/cydran/issues/626), PR [#627](https://github.com/cydran/cydran/pull/627)).
- **Retrieving objects from the registry by object id** ([#645](https://github.com/cydran/cydran/issues/645)). No change was needed: PR [#631](https://github.com/cydran/cydran/pull/631) had already added object paths.
- **Strict formats for registry ids, names, keys, and paths** ([#652](https://github.com/cydran/cydran/issues/652), PR [#669](https://github.com/cydran/cydran/pull/669)).
- **Logging is configured by properties and follows them** ([#653](https://github.com/cydran/cydran/issues/653), PRs [#700](https://github.com/cydran/cydran/pull/700), [#701](https://github.com/cydran/cydran/pull/701), [#704](https://github.com/cydran/cydran/pull/704), and [#709](https://github.com/cydran/cydran/pull/709)).
- **All loggers come from the registry** ([#654](https://github.com/cydran/cydran/issues/654), PRs [#700](https://github.com/cydran/cydran/pull/700) and [#709](https://github.com/cydran/cydran/pull/709)).
- **The `Factories` class removed in favor of the registry** ([#655](https://github.com/cydran/cydran/issues/655), PR [#660](https://github.com/cydran/cydran/pull/660)).
- **Logger names checked against the naming convention** ([#656](https://github.com/cydran/cydran/issues/656), PRs [#700](https://github.com/cydran/cydran/pull/700) and [#709](https://github.com/cydran/cydran/pull/709)).
- **Components before and after the stage's main component work again, through the new `c-series` element** ([#657](https://github.com/cydran/cydran/issues/657), PR [#712](https://github.com/cydran/cydran/pull/712)).
- **The `const` directory cleaned up** ([#658](https://github.com/cydran/cydran/issues/658), PR [#660](https://github.com/cydran/cydran/pull/660)).
- **`StageInternalsImpl` cleaned up** ([#662](https://github.com/cydran/cydran/issues/662), PR [#667](https://github.com/cydran/cydran/pull/667)).
- **The `getObject` method and providers pass arbitrary arguments on** ([#663](https://github.com/cydran/cydran/issues/663), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **Every callback registration takes the object the callback runs on** ([#665](https://github.com/cydran/cydran/issues/665), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **The `createPubSubFor()` method removed** ([#666](https://github.com/cydran/cydran/issues/666), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **Providers in the registry and the argument builder pass custom arguments** ([#670](https://github.com/cydran/cydran/issues/670), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **Messages can start from a context path** ([#671](https://github.com/cydran/cydran/issues/671), PR [#697](https://github.com/cydran/cydran/pull/697)).
- **Methods that take ids, names, and keys check their format** ([#673](https://github.com/cydran/cydran/issues/673), PR [#678](https://github.com/cydran/cydran/pull/678)).
- **"Method not implemented" errors removed** ([#683](https://github.com/cydran/cydran/issues/683), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **Uses of `fn.call()` and `fn.apply()` audited** ([#687](https://github.com/cydran/cydran/issues/687), PR [#716](https://github.com/cydran/cydran/pull/716)).
- **Removing a callback accounts for the default `this` object** ([#689](https://github.com/cydran/cydran/issues/689), PR [#688](https://github.com/cydran/cydran/pull/688)).
- **The `padLeft` and `padRight` utilities use the native `padStart` and `padEnd`** ([#690](https://github.com/cydran/cydran/issues/690), PR [#691](https://github.com/cydran/cydran/pull/691)).
- **A `partial` utility function** ([#692](https://github.com/cydran/cydran/issues/692), PR [#693](https://github.com/cydran/cydran/pull/693)).
- **The argument builder injects message and property subscriber functions** ([#698](https://github.com/cydran/cydran/issues/698), PR [#699](https://github.com/cydran/cydran/pull/699)).
- **A `compositeFn` utility function** ([#702](https://github.com/cydran/cydran/issues/702), PR [#703](https://github.com/cydran/cydran/pull/703)).

### Issues closed (56)

[#283](https://github.com/cydran/cydran/issues/283), [#471](https://github.com/cydran/cydran/issues/471), [#486](https://github.com/cydran/cydran/issues/486), [#565](https://github.com/cydran/cydran/issues/565), [#585](https://github.com/cydran/cydran/issues/585), [#616](https://github.com/cydran/cydran/issues/616), [#620](https://github.com/cydran/cydran/issues/620), [#622](https://github.com/cydran/cydran/issues/622), [#624](https://github.com/cydran/cydran/issues/624), [#626](https://github.com/cydran/cydran/issues/626), [#629](https://github.com/cydran/cydran/issues/629), [#645](https://github.com/cydran/cydran/issues/645), [#650](https://github.com/cydran/cydran/issues/650), [#652](https://github.com/cydran/cydran/issues/652), [#653](https://github.com/cydran/cydran/issues/653), [#654](https://github.com/cydran/cydran/issues/654), [#655](https://github.com/cydran/cydran/issues/655), [#656](https://github.com/cydran/cydran/issues/656), [#657](https://github.com/cydran/cydran/issues/657), [#658](https://github.com/cydran/cydran/issues/658), [#662](https://github.com/cydran/cydran/issues/662), [#663](https://github.com/cydran/cydran/issues/663), [#664](https://github.com/cydran/cydran/issues/664), [#665](https://github.com/cydran/cydran/issues/665), [#666](https://github.com/cydran/cydran/issues/666), [#670](https://github.com/cydran/cydran/issues/670), [#671](https://github.com/cydran/cydran/issues/671), [#672](https://github.com/cydran/cydran/issues/672), [#673](https://github.com/cydran/cydran/issues/673), [#675](https://github.com/cydran/cydran/issues/675), [#677](https://github.com/cydran/cydran/issues/677), [#683](https://github.com/cydran/cydran/issues/683), [#684](https://github.com/cydran/cydran/issues/684), [#687](https://github.com/cydran/cydran/issues/687), [#689](https://github.com/cydran/cydran/issues/689), [#690](https://github.com/cydran/cydran/issues/690), [#692](https://github.com/cydran/cydran/issues/692), [#694](https://github.com/cydran/cydran/issues/694), [#698](https://github.com/cydran/cydran/issues/698), [#702](https://github.com/cydran/cydran/issues/702), [#705](https://github.com/cydran/cydran/issues/705), [#707](https://github.com/cydran/cydran/issues/707), [#717](https://github.com/cydran/cydran/issues/717), [#719](https://github.com/cydran/cydran/issues/719), [#724](https://github.com/cydran/cydran/issues/724), [#726](https://github.com/cydran/cydran/issues/726), [#727](https://github.com/cydran/cydran/issues/727), [#728](https://github.com/cydran/cydran/issues/728), [#1038](https://github.com/cydran/cydran/issues/1038), [#1039](https://github.com/cydran/cydran/issues/1039), [#1040](https://github.com/cydran/cydran/issues/1040), [#1041](https://github.com/cydran/cydran/issues/1041), [#1042](https://github.com/cydran/cydran/issues/1042), [#1043](https://github.com/cydran/cydran/issues/1043), [#1044](https://github.com/cydran/cydran/issues/1044), [#1045](https://github.com/cydran/cydran/issues/1045)

## [0.2.1](https://github.com/cydran/cydran/compare/v0.2.0...v0.2.1) (2022-03-18 UTC)

9 pull requests, closing 12 issues. Each Cydran instance gets its own logger factory, behaviors registry, and id generator, the runtime modes become strict and lazy, and filters are built through a component. It reached `master` through PR [#597](https://github.com/cydran/cydran/pull/597), a squash of `release/0.2.1`.

### Breaking changes

- **Production and development modes renamed strict and lazy** ([#606](https://github.com/cydran/cydran/issues/606), PR [#608](https://github.com/cydran/cydran/pull/608)). This is a breaking change for applications that set `cydran.production.enabled`: set `cydran.strict.enabled` to `false` instead of setting it to `true`.
- **Filters are built through a component's `withFilter()` method** ([#610](https://github.com/cydran/cydran/issues/610), PR [#611](https://github.com/cydran/cydran/pull/611)). This is a breaking change for applications that used `Filters.builder(...)`.

### Fixes

- **The `c-if` behavior didn't set the `ROOT_PROHIBITED` flag** ([#593](https://github.com/cydran/cydran/issues/593), PR [#598](https://github.com/cydran/cydran/pull/598)).

### Other

- **Cydran's attributes can be written with a `data-` prefix** ([#572](https://github.com/cydran/cydran/issues/572), PR [#599](https://github.com/cydran/cydran/pull/599)).
- **The log output strategy can be replaced through a property** ([#584](https://github.com/cydran/cydran/issues/584), PR [#590](https://github.com/cydran/cydran/pull/590)).
- **The `forElement()` method's error for an unknown name checked** ([#591](https://github.com/cydran/cydran/issues/591)). No change was needed: the method already threw an error for an unknown name.
- **The `c-test` attribute name reconsidered** ([#592](https://github.com/cydran/cydran/issues/592)). No change was needed: the name stays.
- **New `c-required` behavior for `input`, `select`, and `textarea`** ([#594](https://github.com/cydran/cydran/issues/594), PR [#595](https://github.com/cydran/cydran/pull/595)).
- **Each Cydran instance has its own logger factory** ([#604](https://github.com/cydran/cydran/issues/604), PR [#608](https://github.com/cydran/cydran/pull/608)).
- **Each Cydran instance has its own behaviors registry** ([#605](https://github.com/cydran/cydran/issues/605), PR [#613](https://github.com/cydran/cydran/pull/613)).
- **Each Cydran instance has its own id generator** ([#607](https://github.com/cydran/cydran/issues/607), PR [#609](https://github.com/cydran/cydran/pull/609)).
- **The types the public API uses are exported, with a TypeDoc configuration** ([#1037](https://github.com/cydran/cydran/issues/1037), PR [#596](https://github.com/cydran/cydran/pull/596)).
- **A form behavior on every `form` element, with `forForm()` and `forForms()`; `c-model` and `c-checked` return to their defaults when their form is reset** (PRs [#598](https://github.com/cydran/cydran/pull/598) and [#613](https://github.com/cydran/cydran/pull/613), part of [#552](https://github.com/cydran/cydran/issues/552), still open).

### Issues closed (12)

[#572](https://github.com/cydran/cydran/issues/572), [#584](https://github.com/cydran/cydran/issues/584), [#591](https://github.com/cydran/cydran/issues/591), [#592](https://github.com/cydran/cydran/issues/592), [#593](https://github.com/cydran/cydran/issues/593), [#594](https://github.com/cydran/cydran/issues/594), [#604](https://github.com/cydran/cydran/issues/604), [#605](https://github.com/cydran/cydran/issues/605), [#606](https://github.com/cydran/cydran/issues/606), [#607](https://github.com/cydran/cydran/issues/607), [#610](https://github.com/cydran/cydran/issues/610), [#1037](https://github.com/cydran/cydran/issues/1037)

## [0.2.0](https://github.com/cydran/cydran/compare/v0.1.37...v0.2.0) (2022-02-25 UTC)

54 pull requests, closing 47 issues. The first release in a year and a half. Component and behavior lifecycles run on state machines, element mediators become behaviors, Cydran's attributes change from `c:` to `c-`, the source is split into one file per class and built with esbuild, and registrations get an argument builder. 19 pull requests went straight into `master` from August to October 2020; the rest reached `master` through PR [#588](https://github.com/cydran/cydran/pull/588), a squash of `develop`.

### Breaking changes

- **`cydran.development.enabled` replaced by `cydran.production.enabled`, with development mode the default** ([#493](https://github.com/cydran/cydran/issues/493), PR [#496](https://github.com/cydran/cydran/pull/496)). This is a breaking change for applications that set `cydran.development.enabled`.
- **The `dispose()` method of `Disposable` renamed `$dispose()`** ([#497](https://github.com/cydran/cydran/issues/497), PR [#498](https://github.com/cydran/cydran/pull/498)). This is a breaking change for code that calls or implements `dispose()`.
- **Cydran's attributes use `c-` instead of `c:`** ([#523](https://github.com/cydran/cydran/issues/523), PR [#546](https://github.com/cydran/cydran/pull/546)). This is a breaking change for every template that uses Cydran attributes.

### Fixes

- **An implicit template read `v()` before it was set and threw a `TypeError`** ([#445](https://github.com/cydran/cydran/issues/445), PR [#535](https://github.com/cydran/cydran/pull/535)).
- **An implicit component used as a `c:each` `empty` template couldn't read `m()` or `v()`** ([#461](https://github.com/cydran/cydran/issues/461), PR [#566](https://github.com/cydran/cydran/pull/566)).
- **The `c:checked` element mediator didn't follow user interaction** ([#465](https://github.com/cydran/cydran/issues/465), PR [#495](https://github.com/cydran/cydran/pull/495)).
- **A `c:each` without templates wasn't reported** ([#481](https://github.com/cydran/cydran/issues/481), PR [#491](https://github.com/cydran/cydran/pull/491)).
- **A `c:checked` checkbox needed an inverted expression to show the right state** ([#494](https://github.com/cydran/cydran/issues/494), PR [#495](https://github.com/cydran/cydran/pull/495)).
- **The force focus behavior broke after the state machine refactor** ([#544](https://github.com/cydran/cydran/issues/544), PR [#547](https://github.com/cydran/cydran/pull/547)).

### Testing and sandbox

- **Digestion tests that count evaluations, to catch extra digests** ([#369](https://github.com/cydran/cydran/issues/369), PR [#535](https://github.com/cydran/cydran/pull/535)).
- **A test for a runaway digest loop** ([#448](https://github.com/cydran/cydran/issues/448), PR [#535](https://github.com/cydran/cydran/pull/535)).
- **The test harness's `register*` methods take argument resolvers** ([#564](https://github.com/cydran/cydran/issues/564), PR [#571](https://github.com/cydran/cydran/pull/571)).

### Build and CI

- **A warning in the console when Cydran runs in development mode** ([#492](https://github.com/cydran/cydran/issues/492), PR [#496](https://github.com/cydran/cydran/pull/496)).
- **Build and release scripts streamlined, and `standard-version` removed** ([#1026](https://github.com/cydran/cydran/issues/1026), PR [#501](https://github.com/cydran/cydran/pull/501)).
- **Development dependencies updated (September 2020)** ([#1027](https://github.com/cydran/cydran/issues/1027), PR [#503](https://github.com/cydran/cydran/pull/503)).
- **The source split into one file per class, built with esbuild** ([#1031](https://github.com/cydran/cydran/issues/1031), PRs [#515](https://github.com/cydran/cydran/pull/515) and [#524](https://github.com/cydran/cydran/pull/524)).
- **Development dependencies updated (July 2021)** ([#1032](https://github.com/cydran/cydran/issues/1032), PR [#528](https://github.com/cydran/cydran/pull/528)).
- **Development dependencies updated (January 2022)** ([#1033](https://github.com/cydran/cydran/issues/1033), PR [#540](https://github.com/cydran/cydran/pull/540)).

### Other

- **Each logger can have its own level** ([#214](https://github.com/cydran/cydran/issues/214), PR [#576](https://github.com/cydran/cydran/pull/576)).
- **The log level can be changed at runtime** ([#409](https://github.com/cydran/cydran/issues/409), PR [#556](https://github.com/cydran/cydran/pull/556)).
- **A disposal lifecycle, run on the browser's `beforeunload` event** ([#479](https://github.com/cydran/cydran/issues/479), PR [#499](https://github.com/cydran/cydran/pull/499)).
- **Properties can be protected from change** ([#487](https://github.com/cydran/cydran/issues/487), PR [#535](https://github.com/cydran/cydran/pull/535)).
- **New `hasRegistration()` method tells whether an id is registered** ([#488](https://github.com/cydran/cydran/issues/488), PR [#490](https://github.com/cydran/cydran/pull/490)).
- **An argument builder for registrations** ([#521](https://github.com/cydran/cydran/issues/521), PR [#526](https://github.com/cydran/cydran/pull/526)).
- **Behavior attributes can be written without a value, using a default** ([#533](https://github.com/cydran/cydran/issues/533), PR [#547](https://github.com/cydran/cydran/pull/547)).
- **The stage builder takes a window, for tests** ([#536](https://github.com/cydran/cydran/issues/536), PR [#535](https://github.com/cydran/cydran/pull/535)).
- **New `extractClassName()` utility replaces reading `constructor.name`** ([#537](https://github.com/cydran/cydran/issues/537), PR [#542](https://github.com/cydran/cydran/pull/542)).
- **Invoked expressions, such as `c:onclick`, are no longer in the digest** ([#538](https://github.com/cydran/cydran/issues/538), PR [#543](https://github.com/cydran/cydran/pull/543)).
- **A `name` component option, returned by `getName()`** ([#539](https://github.com/cydran/cydran/issues/539), PR [#541](https://github.com/cydran/cydran/pull/541)).
- **The window is overridden through the `cydran.override.window` property, not a builder argument** ([#548](https://github.com/cydran/cydran/issues/548), PR [#557](https://github.com/cydran/cydran/pull/557)).
- **Behaviors can disallow expressions** ([#550](https://github.com/cydran/cydran/issues/550), PR [#574](https://github.com/cydran/cydran/pull/574)).
- **Default values for a behavior's parameter attributes written without a value** ([#551](https://github.com/cydran/cydran/issues/551), PR [#578](https://github.com/cydran/cydran/pull/578)).
- **Default Cydran styles, controlled by `cydran.styles.enabled`** ([#553](https://github.com/cydran/cydran/issues/553), PR [#557](https://github.com/cydran/cydran/pull/557)).
- **The stage builder's `withProperties()` method is back, so capabilities can add properties** ([#554](https://github.com/cydran/cydran/issues/554), PR [#555](https://github.com/cydran/cydran/pull/555)).
- **Log output can carry a label naming the Cydran instance** ([#559](https://github.com/cydran/cydran/issues/559), PR [#562](https://github.com/cydran/cydran/pull/562)).
- **The argument builder gives out ids from Cydran's generator** ([#561](https://github.com/cydran/cydran/issues/561), PRs [#563](https://github.com/cydran/cydran/pull/563) and [#568](https://github.com/cydran/cydran/pull/568)).
- **Support for file inputs explored** ([#570](https://github.com/cydran/cydran/issues/570)). No change was needed.
- **Public and internal behavior flags separated** ([#573](https://github.com/cydran/cydran/issues/573), PR [#587](https://github.com/cydran/cydran/pull/587)).
- **The behaviors registry API reviewed** ([#580](https://github.com/cydran/cydran/issues/580)). No change was needed: nothing was exposed that shouldn't be.
- **Logging calls that pass errors simplified** ([#1024](https://github.com/cydran/cydran/issues/1024), PR [#485](https://github.com/cydran/cydran/pull/485)).
- **A state machine abstraction** ([#1025](https://github.com/cydran/cydran/issues/1025), PRs [#500](https://github.com/cydran/cydran/pull/500), [#502](https://github.com/cydran/cydran/pull/502), [#505](https://github.com/cydran/cydran/pull/505), and [#506](https://github.com/cydran/cydran/pull/506)).
- **Template strings and constants for strings** ([#1028](https://github.com/cydran/cydran/issues/1028), PR [#507](https://github.com/cydran/cydran/pull/507)).
- **The general overview moved to the wiki** ([#1029](https://github.com/cydran/cydran/issues/1029), PRs [#508](https://github.com/cydran/cydran/pull/508), [#509](https://github.com/cydran/cydran/pull/509), [#510](https://github.com/cydran/cydran/pull/510), and [#511](https://github.com/cydran/cydran/pull/511)).
- **Component and behavior lifecycles run on state machines, and element mediators become behaviors** ([#1030](https://github.com/cydran/cydran/issues/1030), PRs [#512](https://github.com/cydran/cydran/pull/512), [#513](https://github.com/cydran/cydran/pull/513), [#514](https://github.com/cydran/cydran/pull/514), [#527](https://github.com/cydran/cydran/pull/527), [#529](https://github.com/cydran/cydran/pull/529), [#530](https://github.com/cydran/cydran/pull/530), [#531](https://github.com/cydran/cydran/pull/531), and [#535](https://github.com/cydran/cydran/pull/535)).
- **Type names and string constants cleaned up (January 2022)** ([#1034](https://github.com/cydran/cydran/issues/1034), PR [#558](https://github.com/cydran/cydran/pull/558)).
- **The argument builder injects a named logger** ([#1035](https://github.com/cydran/cydran/issues/1035), PR [#569](https://github.com/cydran/cydran/pull/569)).
- **Disposal of registered objects guarded** ([#1036](https://github.com/cydran/cydran/issues/1036), PR [#575](https://github.com/cydran/cydran/pull/575)).
- **The `c-validated` behavior wrote its output twice** (PR [#586](https://github.com/cydran/cydran/pull/586), part of [#552](https://github.com/cydran/cydran/issues/552)).
- **Behaviors on the same element can notify each other** (PR [#583](https://github.com/cydran/cydran/pull/583), part of [#552](https://github.com/cydran/cydran/issues/552)).
- **Behavior attribute validation moved into its own classes** (PR [#567](https://github.com/cydran/cydran/pull/567), part of [#449](https://github.com/cydran/cydran/issues/449)).

### Issues closed (47)

[#214](https://github.com/cydran/cydran/issues/214), [#369](https://github.com/cydran/cydran/issues/369), [#409](https://github.com/cydran/cydran/issues/409), [#445](https://github.com/cydran/cydran/issues/445), [#448](https://github.com/cydran/cydran/issues/448), [#461](https://github.com/cydran/cydran/issues/461), [#465](https://github.com/cydran/cydran/issues/465), [#479](https://github.com/cydran/cydran/issues/479), [#481](https://github.com/cydran/cydran/issues/481), [#487](https://github.com/cydran/cydran/issues/487), [#488](https://github.com/cydran/cydran/issues/488), [#492](https://github.com/cydran/cydran/issues/492), [#493](https://github.com/cydran/cydran/issues/493), [#494](https://github.com/cydran/cydran/issues/494), [#497](https://github.com/cydran/cydran/issues/497), [#521](https://github.com/cydran/cydran/issues/521), [#523](https://github.com/cydran/cydran/issues/523), [#533](https://github.com/cydran/cydran/issues/533), [#536](https://github.com/cydran/cydran/issues/536), [#537](https://github.com/cydran/cydran/issues/537), [#538](https://github.com/cydran/cydran/issues/538), [#539](https://github.com/cydran/cydran/issues/539), [#544](https://github.com/cydran/cydran/issues/544), [#548](https://github.com/cydran/cydran/issues/548), [#550](https://github.com/cydran/cydran/issues/550), [#551](https://github.com/cydran/cydran/issues/551), [#553](https://github.com/cydran/cydran/issues/553), [#554](https://github.com/cydran/cydran/issues/554), [#559](https://github.com/cydran/cydran/issues/559), [#561](https://github.com/cydran/cydran/issues/561), [#564](https://github.com/cydran/cydran/issues/564), [#570](https://github.com/cydran/cydran/issues/570), [#573](https://github.com/cydran/cydran/issues/573), [#580](https://github.com/cydran/cydran/issues/580), [#1024](https://github.com/cydran/cydran/issues/1024), [#1025](https://github.com/cydran/cydran/issues/1025), [#1026](https://github.com/cydran/cydran/issues/1026), [#1027](https://github.com/cydran/cydran/issues/1027), [#1028](https://github.com/cydran/cydran/issues/1028), [#1029](https://github.com/cydran/cydran/issues/1029), [#1030](https://github.com/cydran/cydran/issues/1030), [#1031](https://github.com/cydran/cydran/issues/1031), [#1032](https://github.com/cydran/cydran/issues/1032), [#1033](https://github.com/cydran/cydran/issues/1033), [#1034](https://github.com/cydran/cydran/issues/1034), [#1035](https://github.com/cydran/cydran/issues/1035), [#1036](https://github.com/cydran/cydran/issues/1036)

## [0.1.37](https://github.com/cydran/cydran/compare/v0.1.36...v0.1.37) (2020-08-06 UTC)

1 pull request, closing 1 issue.

### Other

- **`c:value` on `c:each` template elements** ([#483](https://github.com/cydran/cydran/issues/483), PR [#484](https://github.com/cydran/cydran/pull/484)).

### Issues closed (1)

[#483](https://github.com/cydran/cydran/issues/483)

## [0.1.36](https://github.com/cydran/cydran/compare/v0.1.35...v0.1.36) (2020-08-06 UTC)

2 pull requests, closing 1 issue.

### Build and CI

- **Dependencies and the general overview updated (August 2020)** ([#1023](https://github.com/cydran/cydran/issues/1023), PR [#482](https://github.com/cydran/cydran/pull/482)).

### Other

- **The order of operations corrected so `v()` and `m()` are proxied** (PR [#480](https://github.com/cydran/cydran/pull/480), part of [#461](https://github.com/cydran/cydran/issues/461)).

### Issues closed (1)

[#1023](https://github.com/cydran/cydran/issues/1023)

## [0.1.35](https://github.com/cydran/cydran/compare/v0.1.34...v0.1.35) (2020-07-30 UTC)

2 pull requests, closing 2 issues.

### Fixes

- **An invalid element mediator attribute didn't throw an exception** ([#477](https://github.com/cydran/cydran/issues/477), PR [#478](https://github.com/cydran/cydran/pull/478)).

### Other

- **Reserved alias `$stage` for the stage** ([#473](https://github.com/cydran/cydran/issues/473), PR [#476](https://github.com/cydran/cydran/pull/476)).

### Issues closed (2)

[#473](https://github.com/cydran/cydran/issues/473), [#477](https://github.com/cydran/cydran/issues/477)

## [0.1.34](https://github.com/cydran/cydran/compare/v0.1.33...v0.1.34) (2020-07-27 UTC)

1 pull request, closing 1 issue.

### Build and CI

- **Smaller distribution file** ([#474](https://github.com/cydran/cydran/issues/474), PR [#475](https://github.com/cydran/cydran/pull/475)).

### Issues closed (1)

[#474](https://github.com/cydran/cydran/issues/474)

## [0.1.33](https://github.com/cydran/cydran/compare/v0.1.32...v0.1.33) (2020-07-16 UTC)

7 pull requests, closing 7 issues. Immutable expressions on attributes, and fields in a `c:each` keep focus.

### Fixes

- **A root selector matching more than one element threw a null pointer instead of a clear error** ([#458](https://github.com/cydran/cydran/issues/458), PR [#460](https://github.com/cydran/cydran/pull/460)).
- **Fields in a `c:each` lost focus on every digest** ([#470](https://github.com/cydran/cydran/issues/470), PR [#472](https://github.com/cydran/cydran/pull/472)).

### Build and CI

- **Dependencies updated for security fixes (July 2020)** ([#1022](https://github.com/cydran/cydran/issues/1022), PR [#467](https://github.com/cydran/cydran/pull/467)).

### Other

- **Immutable `[[ ... ]]` expressions on attributes** ([#459](https://github.com/cydran/cydran/issues/459), PR [#466](https://github.com/cydran/cydran/pull/466)).
- **The `CYDRAN_KEY` constant moved to the constants module** ([#468](https://github.com/cydran/cydran/issues/468), PR [#469](https://github.com/cydran/cydran/pull/469)).
- **Clearer error for an invalid `c:each` mode** ([#1020](https://github.com/cydran/cydran/issues/1020), PR [#463](https://github.com/cydran/cydran/pull/463)).
- **General overview describes the `c:each` template types** ([#1021](https://github.com/cydran/cydran/issues/1021), PR [#464](https://github.com/cydran/cydran/pull/464)).

### Issues closed (7)

[#458](https://github.com/cydran/cydran/issues/458), [#459](https://github.com/cydran/cydran/issues/459), [#468](https://github.com/cydran/cydran/issues/468), [#470](https://github.com/cydran/cydran/issues/470), [#1020](https://github.com/cydran/cydran/issues/1020), [#1021](https://github.com/cydran/cydran/issues/1021), [#1022](https://github.com/cydran/cydran/issues/1022)

## [0.1.32](https://github.com/cydran/cydran/compare/v0.1.31...v0.1.32) (2020-07-15 UTC)

2 pull requests, closing 2 issues.

### Fixes

- **A `c:model` on a `select` didn't set the selected options** ([#429](https://github.com/cydran/cydran/issues/429), PR [#457](https://github.com/cydran/cydran/pull/457)).
- **The `v()` and `m()` functions weren't available in `[[ ]]` expressions** ([#441](https://github.com/cydran/cydran/issues/441), PR [#455](https://github.com/cydran/cydran/pull/455)).

### Issues closed (2)

[#429](https://github.com/cydran/cydran/issues/429), [#441](https://github.com/cydran/cydran/issues/441)

## [0.1.31](https://github.com/cydran/cydran/compare/v0.1.30...v0.1.31) (2020-07-13 UTC)

3 pull requests, closing 3 issues.

### Breaking changes

- **`pfx:name` renamed `pfx:id`** ([#444](https://github.com/cydran/cydran/issues/444), PR [#453](https://github.com/cydran/cydran/pull/453)). This is a breaking change for templates that use `c:name` on elements.

### Fixes

- **Watching a `PagedFilter` locked the browser** ([#446](https://github.com/cydran/cydran/issues/446), PR [#452](https://github.com/cydran/cydran/pull/452)).

### Other

- **General overview updated for 0.1.26 to 0.1.28** ([#1019](https://github.com/cydran/cydran/issues/1019), PR [#454](https://github.com/cydran/cydran/pull/454)).

### Issues closed (3)

[#444](https://github.com/cydran/cydran/issues/444), [#446](https://github.com/cydran/cydran/issues/446), [#1019](https://github.com/cydran/cydran/issues/1019)

## [0.1.30](https://github.com/cydran/cydran/compare/v0.1.29...v0.1.30) (2020-07-09 UTC)

1 pull request, closing 1 issue.

### Other

- **Properties, with attribute checks only in development mode** ([#447](https://github.com/cydran/cydran/issues/447), PR [#451](https://github.com/cydran/cydran/pull/451)).

### Issues closed (1)

[#447](https://github.com/cydran/cydran/issues/447)

## [0.1.29](https://github.com/cydran/cydran/compare/v0.1.28...v0.1.29) (2020-07-08 UTC)

1 pull request, closing 1 issue.

### Other

- **Required attributes validated** ([#442](https://github.com/cydran/cydran/issues/442), PR [#450](https://github.com/cydran/cydran/pull/450)).

### Issues closed (1)

[#442](https://github.com/cydran/cydran/issues/442)

## [0.1.28](https://github.com/cydran/cydran/compare/v0.1.27...v0.1.28) (2020-07-05 UTC)

1 pull request, closing 2 issues.

### Breaking changes

- **Attributes are read in one place, and `c:each` template attributes take the prefix** ([#431](https://github.com/cydran/cydran/issues/431), PR [#443](https://github.com/cydran/cydran/pull/443)). This is a breaking change for `c:each` templates with unprefixed attributes.

### Other

- **Object envy with the `MvvmImpl` class removed** ([#439](https://github.com/cydran/cydran/issues/439), PR [#443](https://github.com/cydran/cydran/pull/443)).

### Issues closed (2)

[#431](https://github.com/cydran/cydran/issues/431), [#439](https://github.com/cydran/cydran/issues/439)

## [0.1.27](https://github.com/cydran/cydran/compare/v0.1.26...v0.1.27) (2020-07-04 UTC)

1 pull request, closing 1 issue.

### Other

- **One-time text bindings with `[[ ... ]]`** ([#414](https://github.com/cydran/cydran/issues/414), PR [#440](https://github.com/cydran/cydran/pull/440)).

### Issues closed (1)

[#414](https://github.com/cydran/cydran/issues/414)

## [0.1.26](https://github.com/cydran/cydran/compare/v0.1.25...v0.1.26) (2020-07-04 UTC)

6 pull requests, closing 6 issues. `c:repeat` becomes `c:each`, template processing becomes a DOM walker, and `value()` and `model()` are removed.

### Breaking changes

- **The index in a filter predicate is named `$index`, like `$apply` and `$event`** ([#432](https://github.com/cydran/cydran/issues/432), PR [#433](https://github.com/cydran/cydran/pull/433)). This is a breaking change for predicates that use `index`.
- **The `value()` and `model()` expression names removed; `v()` and `m()` stay** ([#434](https://github.com/cydran/cydran/issues/434), PR [#436](https://github.com/cydran/cydran/pull/436)). This is a breaking change for templates that use `value()` or `model()`.
- **`c:repeat` renamed `c:each`** ([#435](https://github.com/cydran/cydran/issues/435), PR [#437](https://github.com/cydran/cydran/pull/437)). This is a breaking change for templates that use `c:repeat`.

### Fixes

- **A top-level `script` element in a component template wasn't guarded against** ([#427](https://github.com/cydran/cydran/issues/427), PR [#428](https://github.com/cydran/cydran/pull/428)).

### Other

- **One way to read Cydran attributes from an element, used throughout** ([#420](https://github.com/cydran/cydran/issues/420), PR [#430](https://github.com/cydran/cydran/pull/430)).
- **Template processing in `MvvmImpl` refactored into a DOM walker** ([#426](https://github.com/cydran/cydran/issues/426), PR [#438](https://github.com/cydran/cydran/pull/438)).

### Issues closed (6)

[#420](https://github.com/cydran/cydran/issues/420), [#426](https://github.com/cydran/cydran/issues/426), [#427](https://github.com/cydran/cydran/issues/427), [#432](https://github.com/cydran/cydran/issues/432), [#434](https://github.com/cydran/cydran/issues/434), [#435](https://github.com/cydran/cydran/issues/435)

## [0.1.25](https://github.com/cydran/cydran/compare/v0.1.24...v0.1.25) (2020-06-30 UTC)

2 pull requests, closing 2 issues.

### Other

- **A `c:each` template that only references a component no longer needs a `c:region`** ([#419](https://github.com/cydran/cydran/issues/419), PR [#425](https://github.com/cydran/cydran/pull/425)).
- **General overview updated for 0.1.25** ([#1018](https://github.com/cydran/cydran/issues/1018), PR [#424](https://github.com/cydran/cydran/pull/424)).

### Issues closed (2)

[#419](https://github.com/cydran/cydran/issues/419), [#1018](https://github.com/cydran/cydran/issues/1018)

## [0.1.24](https://github.com/cydran/cydran/compare/v0.1.23...v0.1.24) (2020-06-29 UTC)

2 pull requests, closing 2 issues.

### Other

- **A `locked` attribute on regions** ([#412](https://github.com/cydran/cydran/issues/412), PR [#421](https://github.com/cydran/cydran/pull/421)).
- **Proof of concept: `<script type="cydran/region">` in place of a `c:region` element** ([#422](https://github.com/cydran/cydran/issues/422), PR [#423](https://github.com/cydran/cydran/pull/423)).

### Issues closed (2)

[#412](https://github.com/cydran/cydran/issues/412), [#422](https://github.com/cydran/cydran/issues/422)

## [0.1.23](https://github.com/cydran/cydran/compare/v0.1.22...v0.1.23) (2020-06-28 UTC)

1 pull request, closing 1 issue.

### Breaking changes

- **The stage inserts regions instead of the removed `c:component`, and `c:visible` becomes `c:hidden`** ([#416](https://github.com/cydran/cydran/issues/416), PR [#418](https://github.com/cydran/cydran/pull/418)). This is a breaking change for templates that use `c:visible`.

### Issues closed (1)

[#416](https://github.com/cydran/cydran/issues/416)

## [0.1.22](https://github.com/cydran/cydran/compare/v0.1.21...v0.1.22) (2020-06-25 UTC)

6 pull requests, closing 6 issues. `c:component` merges into `c:region`.

### Breaking changes

- **`c:component` merged into `c:region` and removed** ([#391](https://github.com/cydran/cydran/issues/391), PR [#413](https://github.com/cydran/cydran/pull/413)). This is a breaking change for templates that use `c:component` and for components that use externals.

### Build and CI

- **`package-lock.json` committed, and dependencies updated (June 2020)** ([#1015](https://github.com/cydran/cydran/issues/1015), PR [#410](https://github.com/cydran/cydran/pull/410)).
- **Development dependencies updated (late June 2020)** ([#1017](https://github.com/cydran/cydran/issues/1017), PR [#415](https://github.com/cydran/cydran/pull/415)).

### Other

- **Trace logging in filters, for debugging predicates** ([#382](https://github.com/cydran/cydran/issues/382), PR [#405](https://github.com/cydran/cydran/pull/405)).
- **Type validation for use in the public API** ([#402](https://github.com/cydran/cydran/issues/402), PR [#407](https://github.com/cydran/cydran/pull/407)).
- **General overview updated for regions replacing `c:component`** ([#1016](https://github.com/cydran/cydran/issues/1016), PR [#411](https://github.com/cydran/cydran/pull/411)).

### Issues closed (6)

[#382](https://github.com/cydran/cydran/issues/382), [#391](https://github.com/cydran/cydran/issues/391), [#402](https://github.com/cydran/cydran/issues/402), [#1015](https://github.com/cydran/cydran/issues/1015), [#1016](https://github.com/cydran/cydran/issues/1016), [#1017](https://github.com/cydran/cydran/issues/1017)

## [0.1.21](https://github.com/cydran/cydran/compare/v0.1.20...v0.1.21) (2020-06-13 UTC)

4 pull requests, closing 4 issues. A hooks API, `$event` in `c:on*` handlers, and unit tests in their own directory.

### Breaking changes

- **The event in `c:on*` handlers is named `$event`** ([#389](https://github.com/cydran/cydran/issues/389), PR [#404](https://github.com/cydran/cydran/pull/404)). This is a breaking change for handlers that use `event`.

### Testing and sandbox

- **Unit tests moved from `src` to a `test` directory** ([#1014](https://github.com/cydran/cydran/issues/1014), PR [#403](https://github.com/cydran/cydran/pull/403)).

### Build and CI

- **Test and build configuration left out of the npm package, and dependencies updated (June 2020)** ([#1013](https://github.com/cydran/cydran/issues/1013), PR [#401](https://github.com/cydran/cydran/pull/401)).

### Other

- **Hooks API for observing Cydran's internal events** ([#378](https://github.com/cydran/cydran/issues/378), PR [#400](https://github.com/cydran/cydran/pull/400)).

### Issues closed (4)

[#378](https://github.com/cydran/cydran/issues/378), [#389](https://github.com/cydran/cydran/issues/389), [#1013](https://github.com/cydran/cydran/issues/1013), [#1014](https://github.com/cydran/cydran/issues/1014)

## [0.1.20](https://github.com/cydran/cydran/compare/v0.1.19...v0.1.20) (2020-06-07 UTC)

5 pull requests, closing 3 issues.

### Fixes

- **A component's elements entered the page before its first digest** ([#388](https://github.com/cydran/cydran/issues/388), PRs [#395](https://github.com/cydran/cydran/pull/395) and [#396](https://github.com/cydran/cydran/pull/396)).

### Other

- **Paged filters have `isAtBeginning()`, `isAtEnd()`, `isMoreBefore()`, and `isMoreAfter()`** ([#393](https://github.com/cydran/cydran/issues/393), PR [#394](https://github.com/cydran/cydran/pull/394)).
- **Elements are created outside the page's document** ([#397](https://github.com/cydran/cydran/issues/397), PRs [#398](https://github.com/cydran/cydran/pull/398) and [#399](https://github.com/cydran/cydran/pull/399)).

### Issues closed (3)

[#388](https://github.com/cydran/cydran/issues/388), [#393](https://github.com/cydran/cydran/issues/393), [#397](https://github.com/cydran/cydran/issues/397)

## [0.1.19](https://github.com/cydran/cydran/compare/v0.1.18...v0.1.19) (2020-06-05 UTC)

2 pull requests, closing 2 issues.

### Build and CI

- **Development dependencies updated (June 2020)** ([#1012](https://github.com/cydran/cydran/issues/1012), PR [#387](https://github.com/cydran/cydran/pull/387)).

### Other

- **Array-level filter phases, for slicing** ([#390](https://github.com/cydran/cydran/issues/390), PR [#392](https://github.com/cydran/cydran/pull/392)).

### Issues closed (2)

[#390](https://github.com/cydran/cydran/issues/390), [#1012](https://github.com/cydran/cydran/issues/1012)

## [0.1.18](https://github.com/cydran/cydran/compare/v0.1.17...v0.1.18) (2020-06-04 UTC)

2 pull requests, closing 2 issues.

### Other

- **Composable filter predicates** ([#380](https://github.com/cydran/cydran/issues/380), PR [#385](https://github.com/cydran/cydran/pull/385)).
- **New `PagedFilter` and `LimitOffsetFilter`** ([#383](https://github.com/cydran/cydran/issues/383), PR [#386](https://github.com/cydran/cydran/pull/386)).

### Issues closed (2)

[#380](https://github.com/cydran/cydran/issues/380), [#383](https://github.com/cydran/cydran/issues/383)

## [0.1.17](https://github.com/cydran/cydran/compare/v0.1.16...v0.1.17) (2020-05-24 UTC)

2 pull requests, closing 2 issues.

### Build and CI

- **Development dependencies updated (May 2020)** ([#1011](https://github.com/cydran/cydran/issues/1011), PR [#384](https://github.com/cydran/cydran/pull/384)).

### Other

- **New `extend()` method builds a filter on another filter** ([#379](https://github.com/cydran/cydran/issues/379), PR [#381](https://github.com/cydran/cydran/pull/381)).

### Issues closed (2)

[#379](https://github.com/cydran/cydran/issues/379), [#1011](https://github.com/cydran/cydran/issues/1011)

## [0.1.16](https://github.com/cydran/cydran/compare/v0.1.15...v0.1.16) (2020-05-20 UTC)

2 pull requests, closing 3 issues.

### Fixes

- **Clearer exception for an unknown component** ([#373](https://github.com/cydran/cydran/issues/373), PR [#375](https://github.com/cydran/cydran/pull/375)).
- **A filter's items weren't an empty array before the first data arrived** ([#374](https://github.com/cydran/cydran/issues/374), PR [#375](https://github.com/cydran/cydran/pull/375)).

### Other

- **Memoization on filter phases** ([#376](https://github.com/cydran/cydran/issues/376), PR [#377](https://github.com/cydran/cydran/pull/377)).

### Issues closed (3)

[#373](https://github.com/cydran/cydran/issues/373), [#374](https://github.com/cydran/cydran/issues/374), [#376](https://github.com/cydran/cydran/issues/376)

## [0.1.15](https://github.com/cydran/cydran/compare/v0.1.14...v0.1.15) (2020-05-18 UTC)

2 pull requests, closing 2 issues.

### Other

- **Filter predicates for `c:repeat`** ([#331](https://github.com/cydran/cydran/issues/331), PRs [#370](https://github.com/cydran/cydran/pull/370) and [#371](https://github.com/cydran/cydran/pull/371)).
- **Filter predicates can use the item's index** ([#372](https://github.com/cydran/cydran/issues/372), PR [#371](https://github.com/cydran/cydran/pull/371)).

### Issues closed (2)

[#331](https://github.com/cydran/cydran/issues/331), [#372](https://github.com/cydran/cydran/issues/372)

## [0.1.14](https://github.com/cydran/cydran/compare/v0.1.13...v0.1.14) (2020-05-14 UTC)

2 pull requests, closing 2 issues.

### Fixes

- **Dependencies were passed to singleton and prototype factories as an array** ([#367](https://github.com/cydran/cydran/issues/367), PR [#368](https://github.com/cydran/cydran/pull/368)).

### Other

- **Duplicate code removed from the repeat element mediator** ([#1010](https://github.com/cydran/cydran/issues/1010), PR [#366](https://github.com/cydran/cydran/pull/366)).

### Issues closed (2)

[#367](https://github.com/cydran/cydran/issues/367), [#1010](https://github.com/cydran/cydran/issues/1010)

## [0.1.13](https://github.com/cydran/cydran/compare/v0.1.12...v0.1.13) (2020-05-13 UTC)

1 pull request, closing 4 issues. Modules become module contexts, and `cut.release` publishes.

### Build and CI

- **The `cut.release` script pushes the tag and publishes** ([#363](https://github.com/cydran/cydran/issues/363), PR [#365](https://github.com/cydran/cydran/pull/365)).

### Other

- **Interface contracts use `Type<T>` instead of `any` for classes** ([#340](https://github.com/cydran/cydran/issues/340), PR [#365](https://github.com/cydran/cydran/pull/365)).
- **`Modules` and `ModulesImpl` renamed `ModulesContext` and `ModulesContextImpl`** ([#362](https://github.com/cydran/cydran/issues/362), PR [#365](https://github.com/cydran/cydran/pull/365)).
- **New `createPubSubFor()` method gives any object a PubSub** ([#364](https://github.com/cydran/cydran/issues/364), PR [#365](https://github.com/cydran/cydran/pull/365)).

### Issues closed (4)

[#340](https://github.com/cydran/cydran/issues/340), [#362](https://github.com/cydran/cydran/issues/362), [#363](https://github.com/cydran/cydran/issues/363), [#364](https://github.com/cydran/cydran/issues/364)

## [0.1.12](https://github.com/cydran/cydran/compare/v0.1.11...v0.1.12) (2020-05-13 UTC)

1 pull request, closing 1 issue.

### Other

- **The static `Modules` class is no longer shared by every Cydran instance on a page** ([#326](https://github.com/cydran/cydran/issues/326), PR [#361](https://github.com/cydran/cydran/pull/361)).

### Issues closed (1)

[#326](https://github.com/cydran/cydran/issues/326)

## [0.1.11](https://github.com/cydran/cydran/compare/v0.1.10...v0.1.11) (2020-05-06 UTC)

3 pull requests, closing 3 issues.

### Fixes

- **Removing an element from a bound array threw a `TypeError`** ([#357](https://github.com/cydran/cydran/issues/357), PR [#360](https://github.com/cydran/cydran/pull/360)).

### Testing and sandbox

- **Integration tests run against the built module in `dist`** ([#358](https://github.com/cydran/cydran/issues/358), PR [#359](https://github.com/cydran/cydran/pull/359)).

### Other

- **General overview updated for 0.1.10** ([#1009](https://github.com/cydran/cydran/issues/1009), PR [#356](https://github.com/cydran/cydran/pull/356)).

### Issues closed (3)

[#357](https://github.com/cydran/cydran/issues/357), [#358](https://github.com/cydran/cydran/issues/358), [#1009](https://github.com/cydran/cydran/issues/1009)

## [0.1.10](https://github.com/cydran/cydran/compare/v0.1.9...v0.1.10) (2020-05-02 UTC)

3 pull requests, closing 3 issues.

### Breaking changes

- **A component digests only when it has a parent, and `reset()` and `init()` are removed from `Component`** ([#354](https://github.com/cydran/cydran/issues/354), PR [#355](https://github.com/cydran/cydran/pull/355)). This is a breaking change for components that override `init()` or call `reset()`.

### Fixes

- **A call to `reset()` on a component didn't always run a digest** ([#352](https://github.com/cydran/cydran/issues/352), PR [#353](https://github.com/cydran/cydran/pull/353)).

### Other

- **The repeat id expression can use `item()`, `v()`, and `value()`** ([#350](https://github.com/cydran/cydran/issues/350), PR [#351](https://github.com/cydran/cydran/pull/351)).

### Issues closed (3)

[#350](https://github.com/cydran/cydran/issues/350), [#352](https://github.com/cydran/cydran/issues/352), [#354](https://github.com/cydran/cydran/issues/354)

## [0.1.9](https://github.com/cydran/cydran/compare/v0.1.8...v0.1.9) (2020-04-23 UTC)

4 pull requests, closing 4 issues. The stage builder's `withSimpleComponent()` becomes `withImplicit()`.

### Breaking changes

- **The stage builder's `withSimpleComponent()` method renamed `withImplicit()`** ([#347](https://github.com/cydran/cydran/issues/347), PR [#348](https://github.com/cydran/cydran/pull/348)). This is a breaking change for code calling `withSimpleComponent()`.

### Build and CI

- **Dependencies updated, and the license attribution corrected (April 2020)** ([#1008](https://github.com/cydran/cydran/issues/1008), PR [#345](https://github.com/cydran/cydran/pull/345)).

### Other

- **The string and number reducers handle `null`** ([#343](https://github.com/cydran/cydran/issues/343), PR [#344](https://github.com/cydran/cydran/pull/344)).
- **Aliases for items: `value()` and `v()`, and `getValue()` on components** ([#346](https://github.com/cydran/cydran/issues/346), PR [#349](https://github.com/cydran/cydran/pull/349)).

### Issues closed (4)

[#343](https://github.com/cydran/cydran/issues/343), [#346](https://github.com/cydran/cydran/issues/346), [#347](https://github.com/cydran/cydran/issues/347), [#1008](https://github.com/cydran/cydran/issues/1008)

## [0.1.8](https://github.com/cydran/cydran/compare/v0.1.7...v0.1.8) (2020-04-21 UTC)

1 pull request, closing 2 issues.

### Other

- **Lightweight components made from a template alone** ([#338](https://github.com/cydran/cydran/issues/338), PR [#341](https://github.com/cydran/cydran/pull/341)).
- **Factory functions in the service locator** ([#339](https://github.com/cydran/cydran/issues/339), PR [#341](https://github.com/cydran/cydran/pull/341)).

### Issues closed (2)

[#338](https://github.com/cydran/cydran/issues/338), [#339](https://github.com/cydran/cydran/issues/339)

## [0.1.7](https://github.com/cydran/cydran/compare/v0.1.6...v0.1.7) (2020-04-21 UTC)

5 pull requests, closing 5 issues. Region `value` expressions, named elements with `forElement()`, and reducer functions.

### Build and CI

- **Final npm package configuration cleaned up** ([#327](https://github.com/cydran/cydran/issues/327), PRs [#328](https://github.com/cydran/cydran/pull/328) and [#329](https://github.com/cydran/cydran/pull/329)).

### Other

- **A region's `value` expression, which the component in it reads with `i()`** ([#321](https://github.com/cydran/cydran/issues/321), PR [#336](https://github.com/cydran/cydran/pull/336)).
- **Elements named with `c:name` can be reached with `forElement()`** ([#330](https://github.com/cydran/cydran/issues/330), PR [#336](https://github.com/cydran/cydran/pull/336)).
- **Reducer functions on model mediators, element mediators, and component watches** ([#334](https://github.com/cydran/cydran/issues/334), PR [#336](https://github.com/cydran/cydran/pull/336)).
- **General overview expanded: scope, digest, messaging, and named elements** ([#1007](https://github.com/cydran/cydran/issues/1007), PRs [#335](https://github.com/cydran/cydran/pull/335) and [#337](https://github.com/cydran/cydran/pull/337)).

### Issues closed (5)

[#321](https://github.com/cydran/cydran/issues/321), [#327](https://github.com/cydran/cydran/issues/327), [#330](https://github.com/cydran/cydran/issues/330), [#334](https://github.com/cydran/cydran/issues/334), [#1007](https://github.com/cydran/cydran/issues/1007)

## [0.1.6](https://github.com/cydran/cydran/compare/v0.1.5...v0.1.6) (2020-04-10 UTC)

3 pull requests, closing 2 issues.

### Other

- **Repeat strategies for different ways of handling item ids** ([#322](https://github.com/cydran/cydran/issues/322), PRs [#323](https://github.com/cydran/cydran/pull/323) and [#325](https://github.com/cydran/cydran/pull/325)).
- **General overview updated and cleaned up (April 2020)** ([#1006](https://github.com/cydran/cydran/issues/1006), PR [#324](https://github.com/cydran/cydran/pull/324)).

### Issues closed (2)

[#322](https://github.com/cydran/cydran/issues/322), [#1006](https://github.com/cydran/cydran/issues/1006)

## [0.1.5](https://github.com/cydran/cydran/compare/v0.1.4...v0.1.5) (2020-04-09 UTC)

6 pull requests, closing 6 issues. Repeat items get ids automatically, and components can retrieve the component in a region.

### Build and CI

- **jsdom updated to 16.2.2** ([#1005](https://github.com/cydran/cydran/issues/1005), PR [#318](https://github.com/cydran/cydran/pull/318)).

### Other

- **A repeat template can use `c:component` as its top-level element** ([#302](https://github.com/cydran/cydran/issues/302), PR [#320](https://github.com/cydran/cydran/pull/320)).
- **An exception in an element mediator expression is logged as a warning, since data may not have arrived yet** ([#306](https://github.com/cydran/cydran/issues/306), PR [#307](https://github.com/cydran/cydran/pull/307)).
- **New `getChild()` method retrieves the component in a region** ([#310](https://github.com/cydran/cydran/issues/310), PR [#315](https://github.com/cydran/cydran/pull/315)).
- **Repeat items get an id when they have none** ([#313](https://github.com/cydran/cydran/issues/313), PR [#314](https://github.com/cydran/cydran/pull/314)).
- **The log message for a generated repeat id names the item's index** ([#316](https://github.com/cydran/cydran/issues/316), PR [#317](https://github.com/cydran/cydran/pull/317)).

### Issues closed (6)

[#302](https://github.com/cydran/cydran/issues/302), [#306](https://github.com/cydran/cydran/issues/306), [#310](https://github.com/cydran/cydran/issues/310), [#313](https://github.com/cydran/cydran/issues/313), [#316](https://github.com/cydran/cydran/issues/316), [#1005](https://github.com/cydran/cydran/issues/1005)

## [0.1.4](https://github.com/cydran/cydran/compare/v0.1.3...v0.1.4) (2020-04-02 UTC)

2 pull requests, closing 2 issues.

### Fixes

- **Text bindings escaped HTML entities too aggressively** ([#303](https://github.com/cydran/cydran/issues/303), PR [#305](https://github.com/cydran/cydran/pull/305)).

### Other

- **The `$apply()` method can be called without arguments** ([#301](https://github.com/cydran/cydran/issues/301), PR [#304](https://github.com/cydran/cydran/pull/304)).

### Issues closed (2)

[#301](https://github.com/cydran/cydran/issues/301), [#303](https://github.com/cydran/cydran/issues/303)

## [0.1.3](https://github.com/cydran/cydran/compare/v0.1.2...v0.1.3) (2020-04-02 UTC)

6 pull requests, closing 4 issues. Element mediator attributes accept `{{ }}`, and initializers get the stage.

### Fixes

- **A repeat item's `i()` data wasn't available on its first digest** ([#293](https://github.com/cydran/cydran/issues/293), PR [#300](https://github.com/cydran/cydran/pull/300)).
- **A digest didn't reach a repeat's `first`, `last`, or `empty` templates** ([#295](https://github.com/cydran/cydran/issues/295), PR [#296](https://github.com/cydran/cydran/pull/296)).

### Testing and sandbox

- **More unit tests and coverage for the logger and modules** (PR [#297](https://github.com/cydran/cydran/pull/297), part of [#290](https://github.com/cydran/cydran/issues/290)).
- **Unit tests added and expanded across the core classes** (PR [#291](https://github.com/cydran/cydran/pull/291), part of [#290](https://github.com/cydran/cydran/issues/290)).

### Other

- **Element mediator attributes accept an expression wrapped in `{{ }}`** ([#292](https://github.com/cydran/cydran/issues/292), PR [#298](https://github.com/cydran/cydran/pull/298)).
- **Initializer functions get the stage** ([#294](https://github.com/cydran/cydran/issues/294), PR [#299](https://github.com/cydran/cydran/pull/299)).

### Issues closed (4)

[#292](https://github.com/cydran/cydran/issues/292), [#293](https://github.com/cydran/cydran/issues/293), [#294](https://github.com/cydran/cydran/issues/294), [#295](https://github.com/cydran/cydran/issues/295)

## [0.1.2](https://github.com/cydran/cydran/compare/v0.1.1...v0.1.2) (2020-02-25 UTC)

1 pull request, closing 1 issue.

### Fixes

- **Trace logging threw an error when a region's child was set to `null`** ([#287](https://github.com/cydran/cydran/issues/287), PR [#288](https://github.com/cydran/cydran/pull/288)).

### Issues closed (1)

[#287](https://github.com/cydran/cydran/issues/287)

## [0.1.1](https://github.com/cydran/cydran/compare/v0.0.58...v0.1.1) (2020-02-25 UTC)

No pull requests or issues. The version moved to 0.1.0 in preparation for the beta ([`65053759`](https://github.com/cydran/cydran/commit/65053759ea807f33069d505426cf0d1f4c557ea4)), and the release was cut as 0.1.1 ([`d50fb179`](https://github.com/cydran/cydran/commit/d50fb17911833ad17332360cd38db5aca221b3c1)). 0.1.0 was never published.

## [0.0.58](https://github.com/cydran/cydran/compare/v0.0.57...v0.0.58) (2020-02-24 UTC)

2 pull requests, closing 5 issues. The last pass before the 0.1.0 beta: type conversions, complexity, and logging audited.

### Build and CI

- **TypeScript updated to 3.8.2** ([#1004](https://github.com/cydran/cydran/issues/1004), PR [#286](https://github.com/cydran/cydran/pull/286)).

### Other

- **Type conversions audited and made explicit** ([#49](https://github.com/cydran/cydran/issues/49), PR [#281](https://github.com/cydran/cydran/pull/281)).
- **Cyclomatic complexity reduced before the beta release** ([#64](https://github.com/cydran/cydran/issues/64), PR [#281](https://github.com/cydran/cydran/pull/281)).
- **Logging audited for correctness** ([#172](https://github.com/cydran/cydran/issues/172), PR [#281](https://github.com/cydran/cydran/pull/281)).
- **DOM readiness utility replaced, with attribution** ([#280](https://github.com/cydran/cydran/issues/280), PR [#281](https://github.com/cydran/cydran/pull/281)).

### Issues closed (5)

[#49](https://github.com/cydran/cydran/issues/49), [#64](https://github.com/cydran/cydran/issues/64), [#172](https://github.com/cydran/cydran/issues/172), [#280](https://github.com/cydran/cydran/issues/280), [#1004](https://github.com/cydran/cydran/issues/1004)

## [0.0.57](https://github.com/cydran/cydran/compare/v0.0.56...v0.0.57) (2020-02-23 UTC)

1 pull request, closing 1 issue.

### Fixes

- **Global messaging didn't work in all cases** ([#278](https://github.com/cydran/cydran/issues/278), PR [#279](https://github.com/cydran/cydran/pull/279)).

### Issues closed (1)

[#278](https://github.com/cydran/cydran/issues/278)

## [0.0.56](https://github.com/cydran/cydran/compare/v0.0.55...v0.0.56) (2020-02-22 UTC)

1 pull request, closing 1 issue.

### Fixes

- **The digest cycle was slow** ([#276](https://github.com/cydran/cydran/issues/276), PR [#277](https://github.com/cydran/cydran/pull/277)).

### Issues closed (1)

[#276](https://github.com/cydran/cydran/issues/276)

## [0.0.55](https://github.com/cydran/cydran/compare/v0.0.54...v0.0.55) (2020-02-18 UTC)

4 pull requests, closing 4 issues.

### Fixes

- **Bindings on an embedded component's external reference could break** ([#271](https://github.com/cydran/cydran/issues/271), PR [#273](https://github.com/cydran/cydran/pull/273)).
- **External values weren't available while watchers ran** ([#274](https://github.com/cydran/cydran/issues/274), PR [#275](https://github.com/cydran/cydran/pull/275)).

### Build and CI

- **Development dependencies updated, and array types made consistent (February 2020)** ([#1003](https://github.com/cydran/cydran/issues/1003), PR [#269](https://github.com/cydran/cydran/pull/269)).

### Other

- **Performance pass before the release** ([#155](https://github.com/cydran/cydran/issues/155), PR [#272](https://github.com/cydran/cydran/pull/272)).

### Issues closed (4)

[#155](https://github.com/cydran/cydran/issues/155), [#271](https://github.com/cydran/cydran/issues/271), [#274](https://github.com/cydran/cydran/issues/274), [#1003](https://github.com/cydran/cydran/issues/1003)

## [0.0.54](https://github.com/cydran/cydran/compare/v0.0.53...v0.0.54) (2020-02-06 UTC)

5 pull requests, closing 4 issues.

### Other

- **Components created by a repeat follow the parent component's configuration** ([#251](https://github.com/cydran/cydran/issues/251), PR [#265](https://github.com/cydran/cydran/pull/265)).
- **Error for a template whose top-level element is `c:component`** ([#254](https://github.com/cydran/cydran/issues/254), PR [#264](https://github.com/cydran/cydran/pull/264)).
- **Edge cases of `enableGlobal()` in components verified** ([#262](https://github.com/cydran/cydran/issues/262), PR [#268](https://github.com/cydran/cydran/pull/268)).
- **Named scope overrides in the `invoke` method of `ModelMediatorImpl`** ([#266](https://github.com/cydran/cydran/issues/266), PR [#267](https://github.com/cydran/cydran/pull/267)).
- **The general overview says what the PubSub object is for** (PR [#263](https://github.com/cydran/cydran/pull/263), part of [#1001](https://github.com/cydran/cydran/issues/1001)).

### Issues closed (4)

[#251](https://github.com/cydran/cydran/issues/251), [#254](https://github.com/cydran/cydran/issues/254), [#262](https://github.com/cydran/cydran/issues/262), [#266](https://github.com/cydran/cydran/issues/266)

## [0.0.53](https://github.com/cydran/cydran/compare/v0.0.52...v0.0.53) (2020-01-31 UTC)

1 pull request, closing no issues.

### Other

- **The dependencies of a registration are optional, and a bogus console error is removed** (PR [#261](https://github.com/cydran/cydran/pull/261), part of [#259](https://github.com/cydran/cydran/issues/259)).

## [0.0.52](https://github.com/cydran/cydran/compare/v0.0.51...v0.0.52) (2020-01-31 UTC)

1 pull request, closing 1 issue.

### Other

- **Constructor injection for objects created by the registry** ([#259](https://github.com/cydran/cydran/issues/259), PR [#260](https://github.com/cydran/cydran/pull/260)).

### Issues closed (1)

[#259](https://github.com/cydran/cydran/issues/259)

## [0.0.51](https://github.com/cydran/cydran/compare/v0.0.50...v0.0.51) (2020-01-30 UTC)

1 pull request, closing 1 issue.

### Breaking changes

- **Element mediators read their parameters from attributes on their own element instead of `c:param` tags** ([#257](https://github.com/cydran/cydran/issues/257), PR [#258](https://github.com/cydran/cydran/pull/258)). This is a breaking change for templates using `c:param`.

### Issues closed (1)

[#257](https://github.com/cydran/cydran/issues/257)

## [0.0.50](https://github.com/cydran/cydran/compare/v0.0.49...v0.0.50) (2020-01-28 UTC)

1 pull request, closing 1 issue.

### Fixes

- **A component's data field wasn't initialized to an empty object** ([#255](https://github.com/cydran/cydran/issues/255), PR [#256](https://github.com/cydran/cydran/pull/256)).

### Issues closed (1)

[#255](https://github.com/cydran/cydran/issues/255)

## [0.0.49](https://github.com/cydran/cydran/compare/v0.0.48...v0.0.49) (2020-01-23 UTC)

4 pull requests, closing 3 issues.

### Build and CI

- **Development dependencies updated (January 22, 2020)** ([#1002](https://github.com/cydran/cydran/issues/1002), PR [#250](https://github.com/cydran/cydran/pull/250)).

### Other

- **Repeat alternatives: different templates for different items** ([#252](https://github.com/cydran/cydran/issues/252), PR [#253](https://github.com/cydran/cydran/pull/253)).
- **A general overview of Cydran** ([#1001](https://github.com/cydran/cydran/issues/1001), PRs [#248](https://github.com/cydran/cydran/pull/248) and [#249](https://github.com/cydran/cydran/pull/249)).

### Issues closed (3)

[#252](https://github.com/cydran/cydran/issues/252), [#1001](https://github.com/cydran/cydran/issues/1001), [#1002](https://github.com/cydran/cydran/issues/1002)

## [0.0.48](https://github.com/cydran/cydran/compare/v0.0.47...v0.0.48) (2020-01-15 UTC)

1 pull request, closing 2 issues.

### Other

- **The static `Modules` methods flattened into the stage API** ([#236](https://github.com/cydran/cydran/issues/236), PR [#247](https://github.com/cydran/cydran/pull/247)).
- **New stage builder capability API for reusable sets of registrations** ([#246](https://github.com/cydran/cydran/issues/246), PR [#247](https://github.com/cydran/cydran/pull/247)).

### Issues closed (2)

[#236](https://github.com/cydran/cydran/issues/236), [#246](https://github.com/cydran/cydran/issues/246)

## [0.0.47](https://github.com/cydran/cydran/compare/v0.0.46...v0.0.47) (2020-01-15 UTC)

1 pull request, closing 1 issue.

### Other

- **Repeat element mediator simplified** ([#244](https://github.com/cydran/cydran/issues/244), PR [#245](https://github.com/cydran/cydran/pull/245)).

### Issues closed (1)

[#244](https://github.com/cydran/cydran/issues/244)

## [0.0.46](https://github.com/cydran/cydran/compare/v0.0.45...v0.0.46) (2020-01-13 UTC)

4 pull requests, closing 4 issues. A new `c:if` element mediator, and text bindings without a `span`.

### Breaking changes

- **Text bindings no longer need a `span`, and the `content` element mediator is removed** ([#239](https://github.com/cydran/cydran/issues/239), PR [#240](https://github.com/cydran/cydran/pull/240)). This is a breaking change for templates using `c:content`.

### Fixes

- **A repeat didn't clear its children or show its empty template when no change was detected** ([#238](https://github.com/cydran/cydran/issues/238), PR [#242](https://github.com/cydran/cydran/pull/242)).

### Other

- **The service locator id check accepts the characters ids use** ([#232](https://github.com/cydran/cydran/issues/232), PR [#243](https://github.com/cydran/cydran/pull/243)).
- **New `c:if` element mediator** ([#233](https://github.com/cydran/cydran/issues/233), PR [#241](https://github.com/cydran/cydran/pull/241)).

### Issues closed (4)

[#232](https://github.com/cydran/cydran/issues/232), [#233](https://github.com/cydran/cydran/issues/233), [#238](https://github.com/cydran/cydran/issues/238), [#239](https://github.com/cydran/cydran/issues/239)

## [0.0.45](https://github.com/cydran/cydran/compare/v0.0.44...v0.0.45) (2020-01-11 UTC)

1 pull request, closing 1 issue.

### Other

- **New `StageBuilder` adds components before and after the main one** ([#217](https://github.com/cydran/cydran/issues/217), PR [#234](https://github.com/cydran/cydran/pull/234)).

### Issues closed (1)

[#217](https://github.com/cydran/cydran/issues/217)

## [0.0.44](https://github.com/cydran/cydran/compare/v0.0.43...v0.0.44) (2020-01-08 UTC)

8 pull requests, closing 8 issues. The stage is registered in the default module, the build works on Windows, and Cydran no longer fails in Internet Explorer.

### Fixes

- **Cydran failed in Internet Explorer, which has no `getAttributeNames()`** ([#224](https://github.com/cydran/cydran/issues/224), PR [#229](https://github.com/cydran/cydran/pull/229)).
- **The force focus element mediator didn't set initial focus** ([#227](https://github.com/cydran/cydran/issues/227), PR [#230](https://github.com/cydran/cydran/pull/230)).

### Build and CI

- **Version number in the minified file** ([#228](https://github.com/cydran/cydran/issues/228), PR [#231](https://github.com/cydran/cydran/pull/231)).
- **The build works on Windows and Unix** ([#999](https://github.com/cydran/cydran/issues/999), PR [#220](https://github.com/cydran/cydran/pull/220)).
- **Development dependencies updated and unused build tools removed (January 2020)** ([#1000](https://github.com/cydran/cydran/issues/1000), PR [#226](https://github.com/cydran/cydran/pull/226)).

### Other

- **The stage is registered as a constant in the default module** ([#216](https://github.com/cydran/cydran/issues/216), PR [#221](https://github.com/cydran/cydran/pull/221)).
- **New `setChildFromRegistry()` method on the stage** ([#218](https://github.com/cydran/cydran/issues/218), PR [#222](https://github.com/cydran/cydran/pull/222)).
- **Service locator ids are checked for exotic characters** ([#219](https://github.com/cydran/cydran/issues/219), PR [#225](https://github.com/cydran/cydran/pull/225)).

### Issues closed (8)

[#216](https://github.com/cydran/cydran/issues/216), [#218](https://github.com/cydran/cydran/issues/218), [#219](https://github.com/cydran/cydran/issues/219), [#224](https://github.com/cydran/cydran/issues/224), [#227](https://github.com/cydran/cydran/issues/227), [#228](https://github.com/cydran/cydran/issues/228), [#999](https://github.com/cydran/cydran/issues/999), [#1000](https://github.com/cydran/cydran/issues/1000)

## [0.0.43](https://github.com/cydran/cydran/compare/v0.0.42...v0.0.43) (2020-01-01 UTC)

21 pull requests, closing 5 issues. Guard code on the public API, unit test coverage, and an `@` import alias.

### Testing and sandbox

- **Unit test coverage measured** ([#194](https://github.com/cydran/cydran/issues/194), PRs [#195](https://github.com/cydran/cydran/pull/195), [#196](https://github.com/cydran/cydran/pull/196), [#197](https://github.com/cydran/cydran/pull/197), and [#207](https://github.com/cydran/cydran/pull/207)).

### Build and CI

- **Development dependencies updated (December 2019)** ([#997](https://github.com/cydran/cydran/issues/997), PR [#192](https://github.com/cydran/cydran/pull/192)).
- **Modules imported through an `@` path alias** ([#998](https://github.com/cydran/cydran/issues/998), PRs [#198](https://github.com/cydran/cydran/pull/198), [#199](https://github.com/cydran/cydran/pull/199), and [#204](https://github.com/cydran/cydran/pull/204)).

### Other

- **Guard code for invalid input on the externally facing API** ([#65](https://github.com/cydran/cydran/issues/65), PRs [#190](https://github.com/cydran/cydran/pull/190), [#191](https://github.com/cydran/cydran/pull/191), [#193](https://github.com/cydran/cydran/pull/193), [#200](https://github.com/cydran/cydran/pull/200), [#201](https://github.com/cydran/cydran/pull/201), [#202](https://github.com/cydran/cydran/pull/202), [#203](https://github.com/cydran/cydran/pull/203), [#206](https://github.com/cydran/cydran/pull/206), [#208](https://github.com/cydran/cydran/pull/208), [#210](https://github.com/cydran/cydran/pull/210), [#211](https://github.com/cydran/cydran/pull/211), [#213](https://github.com/cydran/cydran/pull/213), and [#215](https://github.com/cydran/cydran/pull/215)).
- **The payload of the `broadcast*` and `message` methods is optional** ([#209](https://github.com/cydran/cydran/issues/209), PR [#215](https://github.com/cydran/cydran/pull/215)).

### Issues closed (5)

[#65](https://github.com/cydran/cydran/issues/65), [#194](https://github.com/cydran/cydran/issues/194), [#209](https://github.com/cydran/cydran/issues/209), [#997](https://github.com/cydran/cydran/issues/997), [#998](https://github.com/cydran/cydran/issues/998)

## [0.0.42](https://github.com/cydran/cydran/compare/v0.0.41...v0.0.42) (2019-12-16 UTC)

2 pull requests, closing 3 issues.

### Breaking changes

- **A component configuration object with a builder** ([#185](https://github.com/cydran/cydran/issues/185), PR [#189](https://github.com/cydran/cydran/pull/189)). This is a breaking change for components that pass those arguments.

### Other

- **Public API method names audited before the beta release** ([#70](https://github.com/cydran/cydran/issues/70)). No pull request is recorded.
- **A component's metadata is available during `init()`** ([#187](https://github.com/cydran/cydran/issues/187), PR [#188](https://github.com/cydran/cydran/pull/188)).

### Issues closed (3)

[#70](https://github.com/cydran/cydran/issues/70), [#185](https://github.com/cydran/cydran/issues/185), [#187](https://github.com/cydran/cydran/issues/187)

## [0.0.41](https://github.com/cydran/cydran/compare/v0.0.40...v0.0.41) (2019-12-16 UTC)

2 pull requests, closing 3 issues.

### Breaking changes

- **Embedded components get values from the parent's model through externals, and a component's constructor no longer takes a name** ([#123](https://github.com/cydran/cydran/issues/123), PR [#186](https://github.com/cydran/cydran/pull/186)). This is a breaking change for components that pass a name to `super()`.

### Other

- **Log messages can be computed by a lambda, only when their level is enabled** ([#171](https://github.com/cydran/cydran/issues/171), PR [#184](https://github.com/cydran/cydran/pull/184)).
- **Child propagation messages logged at a lower level** ([#183](https://github.com/cydran/cydran/issues/183), PR [#186](https://github.com/cydran/cydran/pull/186)).

### Issues closed (3)

[#123](https://github.com/cydran/cydran/issues/123), [#171](https://github.com/cydran/cydran/issues/171), [#183](https://github.com/cydran/cydran/issues/183)

## [0.0.40](https://github.com/cydran/cydran/compare/v0.0.39...v0.0.40) (2019-12-13 UTC)

No pull requests, closing 1 issue.

### Build and CI

- **Unrelated files left out of the npm package** ([#175](https://github.com/cydran/cydran/issues/175)). Done in commit [`9599a1f1`](https://github.com/cydran/cydran/commit/9599a1f1abcf4efd1b8b8bbc9e5343e2abbaeb16).

### Issues closed (1)

[#175](https://github.com/cydran/cydran/issues/175)

## [0.0.39](https://github.com/cydran/cydran/compare/v0.0.38...v0.0.39) (2019-12-13 UTC)

2 pull requests, closing 2 issues.

### Other

- **APIs take typed lambda expressions instead of `Function`** ([#139](https://github.com/cydran/cydran/issues/139), PR [#182](https://github.com/cydran/cydran/pull/182)).
- **Subscriptions use `on()` instead of `listenTo()`** ([#173](https://github.com/cydran/cydran/issues/173), PR [#181](https://github.com/cydran/cydran/pull/181)).

### Issues closed (2)

[#139](https://github.com/cydran/cydran/issues/139), [#173](https://github.com/cydran/cydran/issues/173)

## [0.0.38](https://github.com/cydran/cydran/compare/v0.0.37...v0.0.38) (2019-12-11 UTC)

4 pull requests, closing 4 issues. `Decorator` is renamed `ElementMediator`.

### Breaking changes

- **`Decorator` renamed `ElementMediator`** ([#179](https://github.com/cydran/cydran/issues/179), PR [#180](https://github.com/cydran/cydran/pull/180)). This is a breaking change for code that extends `Decorator` or calls `registerDecorator()`.

### Other

- **A decorator's internal state kept out of the declaration file** ([#166](https://github.com/cydran/cydran/issues/166), PR [#176](https://github.com/cydran/cydran/pull/176)).
- **"Breaking digest loop" logged at trace instead of debug** ([#169](https://github.com/cydran/cydran/issues/169), PR [#170](https://github.com/cydran/cydran/pull/170)).
- **The public API names `Guard` as an interface, not a class** ([#177](https://github.com/cydran/cydran/issues/177), PR [#178](https://github.com/cydran/cydran/pull/178)).

### Issues closed (4)

[#166](https://github.com/cydran/cydran/issues/166), [#169](https://github.com/cydran/cydran/issues/169), [#177](https://github.com/cydran/cydran/issues/177), [#179](https://github.com/cydran/cydran/issues/179)

## [0.0.37](https://github.com/cydran/cydran/compare/v0.0.36...v0.0.37) (2019-12-07 UTC)

1 pull request, closing 1 issue.

### Fixes

- **Repeat items whose template starts with `tr` or `td` broke** ([#167](https://github.com/cydran/cydran/issues/167), PR [#168](https://github.com/cydran/cydran/pull/168)).

### Issues closed (1)

[#167](https://github.com/cydran/cydran/issues/167)

## [0.0.36](https://github.com/cydran/cydran/compare/v0.0.35...v0.0.36) (2019-12-06 UTC)

2 pull requests, closing 2 issues.

### Other

- **Lifecycle events cover children and disposal, and are broadcast** ([#44](https://github.com/cydran/cydran/issues/44), PR [#164](https://github.com/cydran/cydran/pull/164)).
- **Internal methods that return nothing moved behind an internal messaging channel** ([#122](https://github.com/cydran/cydran/issues/122), PR [#165](https://github.com/cydran/cydran/pull/165)).

### Issues closed (2)

[#44](https://github.com/cydran/cydran/issues/44), [#122](https://github.com/cydran/cydran/issues/122)

## [0.0.35](https://github.com/cydran/cydran/compare/v0.0.34...v0.0.35) (2019-12-04 UTC)

1 pull request, closing 1 issue.

### Fixes

- **Parent change events weren't firing correctly** ([#162](https://github.com/cydran/cydran/issues/162), PR [#163](https://github.com/cydran/cydran/pull/163)).

### Issues closed (1)

[#162](https://github.com/cydran/cydran/issues/162)

## [0.0.34](https://github.com/cydran/cydran/compare/v0.0.33...v0.0.34) (2019-12-02 UTC)

5 pull requests, closing 4 issues. Internal classes leave `cydran.d.ts`, and a looping digest throws a `DigestLoopError`.

### Fixes

- **A change didn't digest the repeated components below it** ([#145](https://github.com/cydran/cydran/issues/145), PRs [#156](https://github.com/cydran/cydran/pull/156) and [#158](https://github.com/cydran/cydran/pull/158)).

### Other

- **Internal classes kept out of `cydran.d.ts`** ([#149](https://github.com/cydran/cydran/issues/149), PR [#161](https://github.com/cydran/cydran/pull/161)).
- **The logger prints a message's stack trace** ([#159](https://github.com/cydran/cydran/issues/159), PR [#160](https://github.com/cydran/cydran/pull/160)).
- **New `DigestLoopError` when a digest loops** ([#996](https://github.com/cydran/cydran/issues/996), PR [#157](https://github.com/cydran/cydran/pull/157)).

### Issues closed (4)

[#145](https://github.com/cydran/cydran/issues/145), [#149](https://github.com/cydran/cydran/issues/149), [#159](https://github.com/cydran/cydran/issues/159), [#996](https://github.com/cydran/cydran/issues/996)

## [0.0.33](https://github.com/cydran/cydran/compare/v0.0.32...v0.0.33) (2019-11-27 UTC)

1 pull request, closing 1 issue.

### Other

- **Lifecycle events tell components when they are placed or moved** ([#45](https://github.com/cydran/cydran/issues/45), PR [#154](https://github.com/cydran/cydran/pull/154)).

### Issues closed (1)

[#45](https://github.com/cydran/cydran/issues/45)

## [0.0.32](https://github.com/cydran/cydran/compare/v0.0.31...v0.0.32) (2019-11-23 UTC)

3 pull requests, closing 2 issues.

### Build and CI

- **The release build no longer writes gzipped copies** ([#150](https://github.com/cydran/cydran/issues/150), PR [#151](https://github.com/cydran/cydran/pull/151)).
- **Webpack build revamped** ([#995](https://github.com/cydran/cydran/issues/995), PR [#152](https://github.com/cydran/cydran/pull/152)).

### Other

- **First lifecycle constants, `Events`, with parent-change events** (PR [#153](https://github.com/cydran/cydran/pull/153), part of [#45](https://github.com/cydran/cydran/issues/45)).

### Issues closed (2)

[#150](https://github.com/cydran/cydran/issues/150), [#995](https://github.com/cydran/cydran/issues/995)

## [0.0.31](https://github.com/cydran/cydran/compare/v0.0.30...v0.0.31) (2019-11-20 UTC)

2 pull requests, closing 3 issues.

### Other

- **Several Cydran instances can be used side by side** ([#110](https://github.com/cydran/cydran/issues/110), PR [#147](https://github.com/cydran/cydran/pull/147)).
- **Radio buttons inside a repeat verified** ([#133](https://github.com/cydran/cydran/issues/133)). No pull request is recorded.
- **Filters and helpers for bindings, limited to one module** ([#141](https://github.com/cydran/cydran/issues/141), PR [#148](https://github.com/cydran/cydran/pull/148)).

### Issues closed (3)

[#110](https://github.com/cydran/cydran/issues/110), [#133](https://github.com/cydran/cydran/issues/133), [#141](https://github.com/cydran/cydran/issues/141)

## [0.0.30](https://github.com/cydran/cydran/compare/v0.0.29...v0.0.30) (2019-11-17 UTC)

4 pull requests, closing 3 issues.

### Other

- **The template walk no longer recurses per element** ([#129](https://github.com/cydran/cydran/issues/129), PRs [#142](https://github.com/cydran/cydran/pull/142) and [#143](https://github.com/cydran/cydran/pull/143)).
- **Corrected generics on the decorator API** ([#138](https://github.com/cydran/cydran/issues/138), PR [#140](https://github.com/cydran/cydran/pull/140)).
- **A dedicated `InputModel` decorator, with radio button support** ([#144](https://github.com/cydran/cydran/issues/144), PR [#146](https://github.com/cydran/cydran/pull/146)).

### Issues closed (3)

[#129](https://github.com/cydran/cydran/issues/129), [#138](https://github.com/cydran/cydran/issues/138), [#144](https://github.com/cydran/cydran/issues/144)

## [0.0.29](https://github.com/cydran/cydran/compare/v0.0.28...v0.0.29) (2019-11-14 UTC)

3 pull requests, closing 4 issues. Select boxes get a dedicated decorator, and a sanitized inner HTML decorator returns.

### Other

- **Multi-item select boxes are handled by the model binding** ([#28](https://github.com/cydran/cydran/issues/28), PR [#136](https://github.com/cydran/cydran/pull/136)).
- **A `module` attribute on `c:component` tags** ([#106](https://github.com/cydran/cydran/issues/106), PR [#134](https://github.com/cydran/cydran/pull/134)).
- **A sanitized inner HTML model decorator is back** ([#117](https://github.com/cydran/cydran/issues/117), PR [#134](https://github.com/cydran/cydran/pull/134)).
- **A dedicated decorator for the `select` element's model** ([#135](https://github.com/cydran/cydran/issues/135), PRs [#136](https://github.com/cydran/cydran/pull/136) and [#137](https://github.com/cydran/cydran/pull/137)).

### Issues closed (4)

[#28](https://github.com/cydran/cydran/issues/28), [#106](https://github.com/cydran/cydran/issues/106), [#117](https://github.com/cydran/cydran/issues/117), [#135](https://github.com/cydran/cydran/issues/135)

## [0.0.28](https://github.com/cydran/cydran/compare/v0.0.27...v0.0.28) (2019-11-13 UTC)

1 pull request, closing 1 issue.

### Other

- **Anonymous components from `template` tags for static-only bindings** ([#118](https://github.com/cydran/cydran/issues/118), PR [#132](https://github.com/cydran/cydran/pull/132)).

### Issues closed (1)

[#118](https://github.com/cydran/cydran/issues/118)

## [0.0.27](https://github.com/cydran/cydran/compare/v0.0.26...v0.0.27) (2019-11-13 UTC)

5 pull requests, closing 6 issues. Repeats pass digests to the component holding the list and show an empty component for an empty list.

### Fixes

- **Attributes on a component's top-level element weren't processed** ([#114](https://github.com/cydran/cydran/issues/114), PR [#126](https://github.com/cydran/cydran/pull/126)).
- **The repeat decorator re-nested its children even when nothing had changed** ([#127](https://github.com/cydran/cydran/issues/127), PR [#128](https://github.com/cydran/cydran/pull/128)).

### Build and CI

- **Development dependencies updated (November 2019)** ([#994](https://github.com/cydran/cydran/issues/994), PR [#121](https://github.com/cydran/cydran/pull/121)).

### Other

- **Single-item select boxes are handled by the model binding** ([#27](https://github.com/cydran/cydran/issues/27)). No pull request is recorded.
- **Digests are passed between repeated components and the component holding the list** ([#116](https://github.com/cydran/cydran/issues/116), PRs [#120](https://github.com/cydran/cydran/pull/120) and [#124](https://github.com/cydran/cydran/pull/124)).
- **An empty component for a repeat with an empty list** ([#119](https://github.com/cydran/cydran/issues/119), PR [#120](https://github.com/cydran/cydran/pull/120)).

### Issues closed (6)

[#27](https://github.com/cydran/cydran/issues/27), [#114](https://github.com/cydran/cydran/issues/114), [#116](https://github.com/cydran/cydran/issues/116), [#119](https://github.com/cydran/cydran/issues/119), [#127](https://github.com/cydran/cydran/issues/127), [#994](https://github.com/cydran/cydran/issues/994)

## [0.0.26](https://github.com/cydran/cydran/compare/v0.0.25...v0.0.26) (2019-11-09 UTC)

5 pull requests, closing 5 issues. It renames the each decorator `c:repeat`, adds mediator reduction functions, and adds a copyright header to the release files.

### Build and CI

- **Copyright header on the release files** ([#93](https://github.com/cydran/cydran/issues/93), PR [#113](https://github.com/cydran/cydran/pull/113)).

### Other

- **`ComponentEachElementDecorator` cleaned up and renamed `c:repeat`** ([#33](https://github.com/cydran/cydran/issues/33), PR [#115](https://github.com/cydran/cydran/pull/115)).
- **Clear error when setting a component on a region that doesn't exist** ([#105](https://github.com/cydran/cydran/issues/105), PR [#107](https://github.com/cydran/cydran/pull/107)).
- **The `getRegion()` method removed from `Component`'s public interface** ([#108](https://github.com/cydran/cydran/issues/108), PR [#109](https://github.com/cydran/cydran/pull/109)).
- **Mediator reduction functions, so a watcher hears only about the part it cares about** ([#111](https://github.com/cydran/cydran/issues/111), PR [#112](https://github.com/cydran/cydran/pull/112)).

### Issues closed (5)

[#33](https://github.com/cydran/cydran/issues/33), [#93](https://github.com/cydran/cydran/issues/93), [#105](https://github.com/cydran/cydran/issues/105), [#108](https://github.com/cydran/cydran/issues/108), [#111](https://github.com/cydran/cydran/issues/111)

## [0.0.25](https://github.com/cydran/cydran/compare/v0.0.23...v0.0.25) (2019-11-07 UTC)

22 pull requests, closing 19 issues. It also covers 0.0.24, which was published to npm without a tag. It introduces the terse `c:` tags and attributes, binds radio buttons, checkboxes, and password fields, removes lodash at run time, and tries FuseBox before returning to webpack.

### Breaking changes

- **Terse tags and attributes replace the `data-c-` prefix** ([#96](https://github.com/cydran/cydran/issues/96), PRs [#102](https://github.com/cydran/cydran/pull/102) and [#104](https://github.com/cydran/cydran/pull/104)). This is a breaking change for templates written with the old prefix.

### Testing and sandbox

- **The `window` object can be replaced with a mock for tests** ([#78](https://github.com/cydran/cydran/issues/78), PR [#79](https://github.com/cydran/cydran/pull/79)).
- **Tests for `isEqual` and `cloneDeep`** ([#85](https://github.com/cydran/cydran/issues/85), PRs [#88](https://github.com/cydran/cydran/pull/88) and [#89](https://github.com/cydran/cydran/pull/89)).
- **Unit tests and helpers for the logging `Level` enum** ([#988](https://github.com/cydran/cydran/issues/988), PR [#71](https://github.com/cydran/cydran/pull/71)).

### Build and CI

- **Linting is part of the build again** ([#74](https://github.com/cydran/cydran/issues/74), PRs [#75](https://github.com/cydran/cydran/pull/75) and [#76](https://github.com/cydran/cydran/pull/76)).
- **Build moved from webpack to FuseBox** ([#91](https://github.com/cydran/cydran/issues/91), PR [#90](https://github.com/cydran/cydran/pull/90)).
- **Private fields and methods left out of the declaration file** ([#92](https://github.com/cydran/cydran/issues/92), PR [#90](https://github.com/cydran/cydran/pull/90)).
- **The release build includes `cydran.js` as well as `cydran.min.js`** ([#95](https://github.com/cydran/cydran/issues/95), PR [#97](https://github.com/cydran/cydran/pull/97)).
- **Development dependencies updated (October 2019)** ([#989](https://github.com/cydran/cydran/issues/989), PR [#77](https://github.com/cydran/cydran/pull/77)).
- **Build returned from FuseBox to webpack** ([#993](https://github.com/cydran/cydran/issues/993), PRs [#98](https://github.com/cydran/cydran/pull/98), [#99](https://github.com/cydran/cydran/pull/99), [#100](https://github.com/cydran/cydran/pull/100), and [#101](https://github.com/cydran/cydran/pull/101)).

### Other

- **Radio buttons can be bound to the model** ([#29](https://github.com/cydran/cydran/issues/29), PR [#83](https://github.com/cydran/cydran/pull/83)).
- **Checkboxes can be bound to the model** ([#30](https://github.com/cydran/cydran/issues/30), PR [#83](https://github.com/cydran/cydran/pull/83)).
- **Password fields are handled by the model binding** ([#31](https://github.com/cydran/cydran/issues/31)). No pull request is recorded.
- **Error for a `data-c-on` event name that isn't lowercase letters only** ([#55](https://github.com/cydran/cydran/issues/55), PR [#73](https://github.com/cydran/cydran/pull/73)).
- **Error classes split into one source file each** ([#72](https://github.com/cydran/cydran/issues/72), PR [#73](https://github.com/cydran/cydran/pull/73)).
- **Cydran no longer depends on lodash at run time** ([#81](https://github.com/cydran/cydran/issues/81), PR [#84](https://github.com/cydran/cydran/pull/84)).
- **`DomUtils` looks up the window and document once** ([#990](https://github.com/cydran/cydran/issues/990), PR [#80](https://github.com/cydran/cydran/pull/80)).
- **The logger takes an `Error`, and failed region assignments are logged** ([#991](https://github.com/cydran/cydran/issues/991), PR [#82](https://github.com/cydran/cydran/pull/82)).
- **New WARN log level, and colored console output** ([#992](https://github.com/cydran/cydran/issues/992), PRs [#86](https://github.com/cydran/cydran/pull/86) and [#87](https://github.com/cydran/cydran/pull/87)).

### Issues closed (19)

[#29](https://github.com/cydran/cydran/issues/29), [#30](https://github.com/cydran/cydran/issues/30), [#31](https://github.com/cydran/cydran/issues/31), [#55](https://github.com/cydran/cydran/issues/55), [#72](https://github.com/cydran/cydran/issues/72), [#74](https://github.com/cydran/cydran/issues/74), [#78](https://github.com/cydran/cydran/issues/78), [#81](https://github.com/cydran/cydran/issues/81), [#85](https://github.com/cydran/cydran/issues/85), [#91](https://github.com/cydran/cydran/issues/91), [#92](https://github.com/cydran/cydran/issues/92), [#95](https://github.com/cydran/cydran/issues/95), [#96](https://github.com/cydran/cydran/issues/96), [#988](https://github.com/cydran/cydran/issues/988), [#989](https://github.com/cydran/cydran/issues/989), [#990](https://github.com/cydran/cydran/issues/990), [#991](https://github.com/cydran/cydran/issues/991), [#992](https://github.com/cydran/cydran/issues/992), [#993](https://github.com/cydran/cydran/issues/993)

## [0.0.23](https://github.com/cydran/cydran/compare/V0.0.22...v0.0.23) (2019-10-07 UTC)

5 pull requests, closing 6 issues. Regions stop wrapping components in a `div`, the stage finds its root element with a CSS selector, and logging uses the matching console methods.

### Breaking changes

- **Regions no longer wrap their component in a `div`, and a template must be a string with one top-level element** ([#61](https://github.com/cydran/cydran/issues/61), PR [#69](https://github.com/cydran/cydran/pull/69)). This is a breaking change for templates passed as functions.

### Testing and sandbox

- **First unit test, for the registry** ([#987](https://github.com/cydran/cydran/issues/987), PR [#59](https://github.com/cydran/cydran/pull/59)).

### Other

- **The decorators' `consume()` method is renamed `bridge()`** ([#22](https://github.com/cydran/cydran/issues/22), PR [#60](https://github.com/cydran/cydran/pull/60)).
- **The stage finds its root element with a CSS selector, not only an id** ([#62](https://github.com/cydran/cydran/issues/62), PR [#63](https://github.com/cydran/cydran/pull/63)).
- **The stage clears its root element before running initializers** ([#66](https://github.com/cydran/cydran/issues/66), PR [#69](https://github.com/cydran/cydran/pull/69)).
- **Logging levels use the matching console methods, and the stage logs its binding** ([#67](https://github.com/cydran/cydran/issues/67), PR [#68](https://github.com/cydran/cydran/pull/68)).

### Issues closed (6)

[#22](https://github.com/cydran/cydran/issues/22), [#61](https://github.com/cydran/cydran/issues/61), [#62](https://github.com/cydran/cydran/issues/62), [#66](https://github.com/cydran/cydran/issues/66), [#67](https://github.com/cydran/cydran/issues/67), [#987](https://github.com/cydran/cydran/issues/987)

## [0.0.22](https://github.com/cydran/cydran/commits/V0.0.22) (2019-10-03 UTC)

23 pull requests, closing 24 issues. The first tagged release. It also covers 0.0.2 to 0.0.21, which were published to npm without tags. It adds decorators for classes, styles, enabled and read-only states, and input lengths, replaces the per-event decorators with a generic `data-c-on` attribute, and adds inline text expressions.

### Breaking changes

- **Inline expressions in text nodes show values inside ordinary text** ([#38](https://github.com/cydran/cydran/issues/38), PR [#39](https://github.com/cydran/cydran/pull/39)). This is a breaking change: `data-c-model` no longer works on `span`, `p`, heading, `li`, `label`, or `div` elements for inner HTML binding, because `InnerHtmlElementDecorator` is removed.

### Fixes

- **Global PubSub listeners were added on every wiring and never removed** ([#984](https://github.com/cydran/cydran/issues/984), PR [#11](https://github.com/cydran/cydran/pull/11)).

### Build and CI

- **Libraries updated to their current versions (February 2019)** ([#977](https://github.com/cydran/cydran/issues/977), PR [#1](https://github.com/cydran/cydran/pull/1)).
- **Development dependencies updated and pinned (May 2019)** ([#978](https://github.com/cydran/cydran/issues/978), PR [#2](https://github.com/cydran/cydran/pull/2)).
- **Development dependencies updated (mid-May 2019)** ([#979](https://github.com/cydran/cydran/issues/979), PR [#3](https://github.com/cydran/cydran/pull/3)).
- **Dependencies updated (September 2019)** ([#981](https://github.com/cydran/cydran/issues/981), PR [#6](https://github.com/cydran/cydran/pull/6)).
- **API documentation generated with TypeDoc into the build output** ([#985](https://github.com/cydran/cydran/issues/985), PR [#19](https://github.com/cydran/cydran/pull/19)).

### Other

- **New `data-c-class` decorator switches an element's CSS classes from the model** ([#13](https://github.com/cydran/cydran/issues/13), PR [#18](https://github.com/cydran/cydran/pull/18)).
- **Decorator constructors take one object of arguments instead of six separate ones** ([#14](https://github.com/cydran/cydran/issues/14), PR [#17](https://github.com/cydran/cydran/pull/17)).
- **More logging when a method invoked from a template fails** ([#15](https://github.com/cydran/cydran/issues/15), PR [#18](https://github.com/cydran/cydran/pull/18)).
- **New `data-c-enabled` decorator enables or disables an element from the model** ([#20](https://github.com/cydran/cydran/issues/20), PR [#21](https://github.com/cydran/cydran/pull/21)).
- **New `data-c-maxlength` decorator sets an input's `maxlength` from the model** ([#23](https://github.com/cydran/cydran/issues/23), PR [#51](https://github.com/cydran/cydran/pull/51)).
- **New `data-c-minlength` decorator sets an input's `minlength` from the model** ([#24](https://github.com/cydran/cydran/issues/24), PR [#51](https://github.com/cydran/cydran/pull/51)).
- **New `data-c-readonly` decorator makes an element read-only from the model** ([#25](https://github.com/cydran/cydran/issues/25), PRs [#46](https://github.com/cydran/cydran/pull/46) and [#47](https://github.com/cydran/cydran/pull/47)).
- **New `data-c-style` decorator sets inline styles from the model** ([#26](https://github.com/cydran/cydran/issues/26), PR [#53](https://github.com/cydran/cydran/pull/53)).
- **`DisableableModelElementDecorator` removed in favor of the `Enabled` decorator** ([#34](https://github.com/cydran/cydran/issues/34), PR [#43](https://github.com/cydran/cydran/pull/43)).
- **Decorator classes renamed without `Element` in their names** ([#37](https://github.com/cydran/cydran/issues/37), PR [#41](https://github.com/cydran/cydran/pull/41)).
- **The stage no longer registers itself on `window`** ([#40](https://github.com/cydran/cydran/issues/40), PR [#42](https://github.com/cydran/cydran/pull/42)).
- **New `DecoratorConflictError` when an id is registered twice** ([#52](https://github.com/cydran/cydran/issues/52), PR [#57](https://github.com/cydran/cydran/pull/57)).
- **Anonymous attribute decorators bind ordinary attributes to the model** ([#56](https://github.com/cydran/cydran/issues/56), PR [#58](https://github.com/cydran/cydran/pull/58)).
- **Decorators for common keyboard, mouse, and form events** ([#980](https://github.com/cydran/cydran/issues/980), PR [#5](https://github.com/cydran/cydran/pull/5)).
- **Decorator sources organized into directories, with a stricter TypeScript configuration** ([#982](https://github.com/cydran/cydran/issues/982), PR [#9](https://github.com/cydran/cydran/pull/9)).
- **Decorators for the remaining HTML5 events** ([#983](https://github.com/cydran/cydran/issues/983), PR [#10](https://github.com/cydran/cydran/pull/10)).
- **A generic `data-c-on` attribute replaces the per-event decorators** ([#986](https://github.com/cydran/cydran/issues/986), PR [#54](https://github.com/cydran/cydran/pull/54)).

### Issues closed (24)

[#13](https://github.com/cydran/cydran/issues/13), [#14](https://github.com/cydran/cydran/issues/14), [#15](https://github.com/cydran/cydran/issues/15), [#20](https://github.com/cydran/cydran/issues/20), [#23](https://github.com/cydran/cydran/issues/23), [#24](https://github.com/cydran/cydran/issues/24), [#25](https://github.com/cydran/cydran/issues/25), [#26](https://github.com/cydran/cydran/issues/26), [#34](https://github.com/cydran/cydran/issues/34), [#37](https://github.com/cydran/cydran/issues/37), [#38](https://github.com/cydran/cydran/issues/38), [#40](https://github.com/cydran/cydran/issues/40), [#52](https://github.com/cydran/cydran/issues/52), [#56](https://github.com/cydran/cydran/issues/56), [#977](https://github.com/cydran/cydran/issues/977), [#978](https://github.com/cydran/cydran/issues/978), [#979](https://github.com/cydran/cydran/issues/979), [#980](https://github.com/cydran/cydran/issues/980), [#981](https://github.com/cydran/cydran/issues/981), [#982](https://github.com/cydran/cydran/issues/982), [#983](https://github.com/cydran/cydran/issues/983), [#984](https://github.com/cydran/cydran/issues/984), [#985](https://github.com/cydran/cydran/issues/985), [#986](https://github.com/cydran/cydran/issues/986)
