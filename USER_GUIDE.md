# Cydran user guide

Cydran is an MVVM framework for building component based user interfaces in the browser. A component is a class with an
HTML template, and the component instance is the model the template binds to. Outside the places where you use Cydran,
the page is ordinary HTML, and everything you know about the DOM still applies.

This guide is written for Cydran 0.7.0. It assumes you know JavaScript or TypeScript and HTML. For a first look, the
[quick start](QUICK_START.md) is shorter; this guide covers each part of Cydran in more depth.

Code examples come in two versions, JavaScript and TypeScript, each in a collapsed section: click the one you want to
open it. Plain HTML and shell commands appear once. The examples import from `@cydran/cydran`, as in a project that
installs Cydran from npm and uses a bundler such as Vite. [Loading Cydran](#loading-cydran) shows the other ways to load
it.

## Contents

**Part 1. Getting started:** a first app running, the model behind it, and how to load Cydran.

1. [A first app](#a-first-app)
2. [How Cydran works](#how-cydran-works)
3. [Loading Cydran](#loading-cydran)

**Part 2. Core concepts:** components, their templates and behaviors, and how the page stays in sync.

4. [Components](#components)
5. [Templates and expressions](#templates-and-expressions)
6. [Behaviors](#behaviors)
7. [Change detection](#change-detection)
8. [Callbacks and memory](#callbacks-and-memory)

**Part 3. Building views:** everyday work inside one component.

9. [Forms and named elements](#forms-and-named-elements)
10. [Lists with c-each](#lists-with-c-each)
11. [Filters](#filters)
12. [Styling](#styling)
13. [Intervals](#intervals)

**Part 4. Composing components:** how components nest and when they are mounted.

14. [Regions and series](#regions-and-series)
15. [Lifecycle](#lifecycle)

**Part 5. Structuring an app:** the stage, contexts and what they hold, and messaging.

16. [The stage](#the-stage)
17. [Contexts and dependency injection](#contexts-and-dependency-injection)
18. [Scope](#scope)
19. [Properties](#properties)
20. [Logging](#logging)
21. [Messaging](#messaging)

**Part 6. Extending Cydran:** your own behaviors, and state machines.

22. [Custom behaviors](#custom-behaviors)
23. [State machines](#state-machines)

**Part 7. Working with Cydran:** errors, tests, packaging, practices, and lookup.

24. [Errors](#errors)
25. [Testing components](#testing-components)
26. [Security, requirements, and packaging](#security-requirements-and-packaging)
27. [Best practices](#best-practices)
28. [Upgrading to 0.7.0](#upgrading-to-070)
29. [Reference](#reference)

## A first app

This app shows a button. Clicking it puts a child component into the page; the child has a button that asks its parent
to remove it again. It uses most of what a Cydran app is made of: components, a region, dependency injection, and a
message.

The page needs an element to hold the app:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Hello Cydran</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

In a TypeScript project the script is `/src/main.ts`. The module:

<details>
<summary>JavaScript</summary>

```javascript
import { Component, ToComponents, create } from "@cydran/cydran";

class App extends Component {
  constructor() {
    super(`
      <div>
        <p>{{ m().message }}</p>
        <button c-onclick="m().showChild()" c-enabled="!m().childVisible">Show hello</button>
        <c-region name="hello"></c-region>
      </div>
    `);
    this.message = "Click to show the child component.";
    this.childVisible = false;
    this.$c().onMessage("hideChild").forChannel("app").invoke("hideChild");
  }

  showChild() {
    this.$c().regions().setByObjectId("hello", "helloChild");
    this.childVisible = true;
  }

  hideChild() {
    this.$c().regions().set("hello", null);
    this.childVisible = false;
  }
}

class HelloChild extends Component {
  constructor() {
    super(`
      <div>
        <strong>Hello World</strong>
        <button c-onclick="m().hide()">Hide</button>
      </div>
    `);
  }

  hide() {
    this.$c().send("hideChild").onChannel("app").toComponents(ToComponents.PARENT);
  }
}

function rootCapability(context) {
  context.registerSingleton("app", App);
  context.registerPrototype("helloChild", HelloChild);
}

create("#app", {}, rootCapability)
  .addInitializer({}, (stage) => stage.setComponentByObjectId("app"))
  .start();
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component, ToComponents, create } from "@cydran/cydran";
import type { Context, Stage } from "@cydran/cydran";

class App extends Component {
  public message: string;
  public childVisible: boolean;

  constructor() {
    super(`
      <div>
        <p>{{ m().message }}</p>
        <button c-onclick="m().showChild()" c-enabled="!m().childVisible">Show hello</button>
        <c-region name="hello"></c-region>
      </div>
    `);
    this.message = "Click to show the child component.";
    this.childVisible = false;
    this.$c().onMessage("hideChild").forChannel("app").invoke("hideChild");
  }

  public showChild(): void {
    this.$c().regions().setByObjectId("hello", "helloChild");
    this.childVisible = true;
  }

  public hideChild(): void {
    this.$c().regions().set("hello", null);
    this.childVisible = false;
  }
}

class HelloChild extends Component {
  constructor() {
    super(`
      <div>
        <strong>Hello World</strong>
        <button c-onclick="m().hide()">Hide</button>
      </div>
    `);
  }

  public hide(): void {
    this.$c().send("hideChild").onChannel("app").toComponents(ToComponents.PARENT);
  }
}

function rootCapability(context: Context): void {
  context.registerSingleton("app", App);
  context.registerPrototype("helloChild", HelloChild);
}

create("#app", {}, rootCapability)
  .addInitializer({}, (stage: Stage) => stage.setComponentByObjectId("app"))
  .start();
```

</details>

What happens:

- The `create("#app", {}, rootCapability)` function creates the app, called the [stage](#the-stage), in the element that
  matches `#app`. The second argument holds configuration [properties](#properties) (none here). The third,
  `rootCapability`, is the app's root [capability](#capabilities): a function that Cydran calls with the app's root
  [context](#contexts-and-dependency-injection) so that the app can set it up, here by registering its components.
- The `registerSingleton()` and `registerPrototype()` methods register the two component classes under ids. The stage
  shows the component registered as `app`.
- In a [template](#templates-and-expressions), `m()` is a function that returns the component itself, so
  `{{ m().message }}` shows its `message` field. `c-onclick` and `c-enabled` are [behaviors](#behaviors): one runs an
  expression on a click, the other disables the button while `childVisible` is true. After the handler runs, Cydran
  [detects the change](#change-detection) and updates the page.
- `<c-region name="hello">` marks a place for one child component (see [Regions and series](#regions-and-series)). The
  `setByObjectId()` method puts a `helloChild` there, and `set("hello", null)` removes it.
- The child sends a `hideChild` [message](#messaging) to its parent, which subscribed to it by
  [naming a method](#callbacks-and-memory).

## How Cydran works

Each part of Cydran is a chapter of this guide. In short:

- A **component** is a class with an HTML template. The component instance is the model the template binds to.
- **Expressions** in the template are plain JavaScript. They read the model by calling `m()`, which returns the
  component.
- **Behaviors**, the `c-*` attributes, apply the results of expressions to the DOM and run expressions on events.
- **Change detection** keeps the page in sync: after an event handler or a message changes the model, Cydran evaluates
  the expressions again and updates the DOM where a value changed.
- Components **nest**: a region holds one child component, a series holds several in an order code sets, and a `c-each`
  list, written as the `c-each` attribute or the `<c-each>` element, holds one per item of an array.
- The **stage** is the root of the app. **Contexts** form a tree around the components and supply its objects
  (dependency injection), scope values, and configuration properties. The app sets up each context in a capability, a
  function that receives the context. **Messages** travel along both trees.

## Loading Cydran

The package `@cydran/cydran` contains an ES module and a UMD file, each also minified, and type definitions for both.
Use it from npm with a bundler, or load it straight into a page as a module or a script.

### With npm and a bundler

```shell
npm install @cydran/cydran
```

Then import what you need:

<details>
<summary>JavaScript</summary>

```javascript
import { Component, create } from "@cydran/cydran";
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component, create } from "@cydran/cydran";
import type { Context, Stage } from "@cydran/cydran";
```

</details>

Bundlers and TypeScript pick the right file and the types on their own; [Packaging](#packaging) covers the details.

### In a page, as a module

Without a build step, import the module from a CDN or from a copy served next to the page:

```html
<script type="module">
  import { Component, create } from "https://cdn.jsdelivr.net/npm/@cydran/cydran@0.7.0/dist/cydran.min.mjs";
</script>
```

Browsers load modules only over HTTP, not from a page opened as a file. The [quick start](QUICK_START.md) walks
through this setup.

### In a page, as a script

The UMD file sets the global `cydran` when there is no module loader:

```html
<script src="https://cdn.jsdelivr.net/npm/@cydran/cydran@0.7.0/dist/cydran.min.js"></script>
<script>
  class App extends cydran.Component {
    constructor() {
      super("<p>Hello from a script tag</p>");
    }
  }

  cydran.create("#app", {}).addInitializer({}, (stage) => stage.setComponent(new App())).start();
</script>
```

If the page already has a global named `cydran`, `cydran.noConflict()` puts the old value back and returns Cydran.
With RequireJS or another AMD loader on the page, the file registers an anonymous AMD module instead of the global.

## Components

A component is a class that extends `Component`. Its constructor passes a template to `super()` and then sets the
component's fields. The component instance is the model: the template reaches its fields and methods by calling `m()`,
which returns the component. There is no separate model object. When its fields change, Cydran detects it and updates
the DOM; [Change detection](#change-detection) explains how.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Greeting extends Component {
  constructor() {
    super(`
      <div>
        <h1>{{ m().greeting }}</h1>
        <button c-onclick="m().wave()">Wave</button>
        <p>Waved {{ m().count }} times</p>
      </div>
    `);
    this.greeting = "Hello";
    this.count = 0;
  }

  wave() {
    this.count++;
    this.greeting = this.count > 4 ? "Hello again, and again" : "Hello again";
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Greeting extends Component {
  public greeting: string;
  public count: number;

  constructor() {
    super(`
      <div>
        <h1>{{ m().greeting }}</h1>
        <button c-onclick="m().wave()">Wave</button>
        <p>Waved {{ m().count }} times</p>
      </div>
    `);
    this.greeting = "Hello";
    this.count = 0;
  }

  public wave(): void {
    this.count++;
    this.greeting = this.count > 4 ? "Hello again, and again" : "Hello again";
  }
}
```

</details>

Cydran keeps its own state for a component apart from your fields and methods, so the two never collide. Everything
else Cydran offers a component goes through one method, `$c()`.

### Templates

A template is usually a string of HTML. It must have exactly one top-level element: no text, comment, or second
element beside it, and no `<script>` at the top level. Otherwise the constructor throws a `TemplateError`.

Cydran needs only the string, so it can come from anywhere. Inline template literals need no tooling;
[Where templates come from](#where-templates-come-from) shows the other sources.

### Options

The second argument of `super()` is optional:

| Option | Meaning |
|---|---|
| `name` | A name for the component, returned by `$c().getName()` and used in its log label |
| `metadata` | Values of your own, read with `$c().metadata().get(name)` and `has(name)` |
| `prefix` | The attribute prefix for behaviors, `c` by default (see below) |
| `styles` | CSS placed where the template has `<c-component-styles>` (see [Styling](#styling)) |

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Panel extends Component {
  constructor() {
    super("<section>{{ m().$c().metadata().get('role') }}</section>", {
      name: "Panel",
      metadata: { role: "sidebar" }
    });
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Panel extends Component {
  constructor() {
    super("<section>{{ m().$c().metadata().get('role') }}</section>", {
      name: "Panel",
      metadata: { role: "sidebar" }
    });
  }
}
```

</details>

**The `prefix` option** changes the prefix of every behavior attribute in the component's template. With `prefix: "x"`,
the template uses `x-onclick` and `x-hidden`, and a `c-hidden` attribute is left alone as a plain attribute. This lets a
Cydran template contain markup that another library reads, without their attributes clashing. `{{ }}` works the same
with any prefix.

### `$c()`

The `$c()` method is the component's access to Cydran: placing child components, messaging, watching expressions,
timers, filters, and its context. Each chapter introduces the methods it uses; [Reference](#c-methods) lists them all.

Some of them work only once the component has been mounted; see [Lifecycle](#lifecycle).

## Templates and expressions

Template expressions are plain JavaScript. Cydran compiles each one into a function that runs in strict mode and can see
only a few accessors. Each is a function, not a value: an expression calls it and uses what it returns, as in
`m().name`.

| Accessor | Returns |
|---|---|
| `m()` | The model: the component the template belongs to (inside a `c-each` item it is the component that has the list; see [Lists with c-each](#lists-with-c-each)). |
| `v()` | The value passed into the component: the item in a `c-each` template, or a region's `value` ([Regions and series](#regions-and-series)). An empty object when there is none. |
| `s()` | The [scope](#scope): values and functions made available to templates. |
| `p()` | Parameters, in event handlers only. `p().$event` is the DOM event. |

Expressions that produce a value, such as `{{ m().count }}`, are evaluated again each time Cydran
[checks for changes](#change-detection), so keep them free of side effects and cheap. Expressions in event handlers,
such as `c-onclick="m().save(p().$event)"`, run once per event.

### Interpolation

`{{ expression }}` shows the expression's value and keeps it up to date. `[[ expression ]]` shows it once, when the
component is first mounted, and never updates it. Both work in text and in any attribute value:

```html
<p title="{{ m().tooltip }}">Hello, {{ m().name }}. You joined on [[ m().joined ]].</p>
```

Use `[[ ]]` for values that never change: it can improve performance. Cydran doesn't evaluate a `[[ ]]` expression again
or compare its value during [change detection](#change-detection), unless the component also binds the same expression
with `{{ }}`.

Text is written with `textContent` and attributes with `setAttribute`, so a value containing HTML is shown as text,
not parsed.

### Where templates come from

Cydran needs only a string, so a template can come from anywhere. With a bundler, templates can live in their own
files; with Vite, `?raw` imports a file as a string:

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";
import TEMPLATE from "./Greeting.html?raw";

class Greeting extends Component {
  constructor() {
    super(TEMPLATE);
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import TEMPLATE from "./Greeting.html?raw";

class Greeting extends Component {
  constructor() {
    super(TEMPLATE);
  }
}
```

</details>

In TypeScript, Vite's `?raw` imports are typed by `vite/client` (in `tsconfig.json`, `"types": ["vite/client"]`).
Templates can also live in `<template>` elements in the page, read with a small helper of your own:

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

const template = (id) => document.getElementById(id).innerHTML.trim();

class Greeting extends Component {
  constructor() {
    super(template("greeting"));
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

const template = (id: string): string => (document.getElementById(id) as HTMLTemplateElement).innerHTML.trim();

class Greeting extends Component {
  constructor() {
    super(template("greeting"));
  }
}
```

</details>

Instead of a string, `super()` also takes an `HTMLElement`, or a `Renderer`, an object whose `render()` returns the
element. A renderer is for templates a string can't express; how it builds the element is up to you.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

const renderer = {
  render() {
    const list = document.createElement("ul");
    for (const name of ["one", "two"]) {
      const item = document.createElement("li");
      item.textContent = name;
      list.appendChild(item);
    }
    return list;
  }
};

class Built extends Component {
  constructor() {
    super(renderer);
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import type { Renderer } from "@cydran/cydran";

const renderer: Renderer = {
  render(): HTMLElement {
    const list = document.createElement("ul");
    for (const name of ["one", "two"]) {
      const item = document.createElement("li");
      item.textContent = name;
      list.appendChild(item);
    }
    return list;
  }
};

class Built extends Component {
  constructor() {
    super(renderer);
  }
}
```

</details>

## Behaviors

A behavior is an attribute that connects an element to the model: `c-<name>="expression"`. An app can add its own
([Custom behaviors](#custom-behaviors)). An attribute that starts with the prefix but names no behavior throws an error
when the template is first mounted.

| Behavior | Elements | Effect |
|---|---|---|
| `c-on<event>` | any | Runs the expression on the DOM event: `c-onclick`, `c-oninput`, `c-onsubmit`. `p().$event` is the event. The event name must be letters only. |
| `c-model` | `input`, `select`, `textarea` | Two-way binding of the element's value (see below) |
| `c-checked` | checkbox `input` | Two-way binding of `checked` to a boolean |
| `c-if` | any | Removes the element while the expression is falsy, leaving a comment in its place |
| `c-hidden` | any | Sets `hidden`; the element stays in the document |
| `c-enabled` | form controls | Sets `disabled` to the opposite of the value |
| `c-readonly` | `input`, `textarea` | Sets `readOnly` |
| `c-required` | `input`, `select`, `textarea` | Sets `required` |
| `c-inert` | any | Sets `inert` |
| `c-class` | any | `{ 'name': expression }`; adds or removes each named class, leaving other classes alone |
| `c-style` | any | `{ propertyName: expression }` with camel-case CSS property names, set on `el.style` |
| `c-focus` | any | Focuses the element while the value is truthy, and focuses it again when it loses focus |
| `c-id` | any | Names the element for `$c().forElement(name)`. It does not set the DOM `id`. |
| `c-each` | any | Renders a list ([Lists with c-each](#lists-with-c-each)) |

```html
<div>
  <input c-model="m().name" c-required="true" />
  <label><input type="checkbox" c-checked="m().subscribed" /> Subscribe</label>
  <p c-if="m().name.length > 0" c-class="{ 'long': m().name.length > 20 }">Hello, {{ m().name }}</p>
  <p c-hidden="!m().subscribed" c-style="{ fontWeight: m().subscribed ? 'bold' : 'normal' }">Subscribed</p>
  <button c-onclick="m().save()" c-enabled="m().name.length > 0">Save</button>
</div>
```

Several behaviors can share one element. `c-focus` acts after a timeout, not at once.

### `c-model` value types

The type `c-model` writes into the model depends on the element:

| Element | Model value |
|---|---|
| text-like inputs, `textarea`, `color`, single `select` | string |
| `number`, `range` | number (`NaN` when empty) |
| `date`, `datetime-local`, `month`, `time`, `week` | `Date` (`null` when cleared) |
| radio inputs | the checked radio's `value` |
| `select multiple` | array of the selected values |

It listens to both `input` and `change`. When the model's value matches no option of a `select`, nothing is selected.
For a placeholder, add an option such as `<option value="" disabled>Select one</option>`.

## Change detection

Cydran doesn't wrap your objects or watch their properties. Instead, at certain moments it evaluates the template's
expressions again, compares each value with the previous one, and updates what changed. This pass is called a digest.
Values are compared deeply, so changing an array or object in place (`this.items.push(item)`) is noticed.

A digest runs on its own:

- after a `c-on*` handler runs;
- when `c-model` or `c-checked` writes a value;
- after a [message](#messaging) handler or an [interval](#intervals) method runs.

For any other change, such as one made in a `setTimeout` or when a request sent with the browser's `fetch()` completes,
call `$c().sync()`:

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Users extends Component {
  constructor() {
    super("<p>{{ m().count }} users</p>");
    this.count = 0;
  }

  onMount() {
    // The fetch() function is the browser's own; any asynchronous source works the same way
    fetch("/api/users")
      .then((response) => response.json())
      .then((users) => {
        this.count = users.length;
        this.$c().sync();
      });
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Users extends Component {
  public count: number;

  constructor() {
    super("<p>{{ m().count }} users</p>");
    this.count = 0;
  }

  public onMount(): void {
    // The fetch() function is the browser's own; any asynchronous source works the same way
    fetch("/api/users")
      .then((response: Response) => response.json())
      .then((users: unknown[]) => {
        this.count = users.length;
        this.$c().sync();
      });
  }
}
```

</details>

The `sync()` method runs at once and does nothing while the component is unmounted.

Components linked through a region's `value` are digested together ([Regions](#regions)).

### Watching an expression

The `$c().onExpressionValueChange(expression)` method calls a method of the component with the previous and current
values whenever the expression's value changes. Like every subscription in Cydran, it names a method instead of taking a
function; [Callbacks and memory](#callbacks-and-memory) explains why. Adding `reducedBy(fn)` converts the value first.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Search extends Component {
  constructor() {
    super('<input c-model="m().query" />');
    this.query = "";
    this.$c().onExpressionValueChange("m().query").reducedBy((value) => String(value).trim()).invoke("onQuery");
  }

  onQuery(previous, current) {
    console.log(`query changed from "${previous}" to "${current}"`);
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import type { ModelValue } from "@cydran/cydran";

class Search extends Component {
  public query: string;

  constructor() {
    super('<input c-model="m().query" />');
    this.query = "";
    this.$c()
      .onExpressionValueChange("m().query")
      .reducedBy((value: ModelValue) => String(value).trim())
      .invoke("onQuery");
  }

  public onQuery(previous: string, current: string): void {
    console.log(`query changed from "${previous}" to "${current}"`);
  }
}
```

</details>

The method isn't called when the watch is set up, only on a later change.

### Limits

A digest repeats while watchers keep changing the model, up to `cydran.digest.maxEvaluations` passes (10,000 by default).
If the last pass still finds changes, Cydran updates the page for them and then throws a `DigestLoopError` that names
the component. The usual cause is a watch that changes the value it watches. Where the error goes depends on what
started the digest. For a `c-on*` handler, Cydran catches and logs it. A call to `$c().sync()`, or the sender of a
message, receives it. An interval, or input through `c-model` or `c-checked`, leaves it uncaught in the browser console.
Deep comparison and copying are limited to `cydran.equals.maxEvaluations` and `cydran.clone.maxEvaluations` levels;
beyond them Cydran throws a `RecursionError`.

## Callbacks and memory

Cydran's subscriptions take the **name** of a method, not a function: `onMessage(...).invoke("onSaved")`,
`onInterval(1000).invoke("tick")`, `onExpressionValueChange(...).invoke("onQuery")`. The method is looked up when you
subscribe and called with `this` set to its owner, the component. A name the component has no method for throws an
`UnknownMethodError` at once. APIs outside `$c()`, such as [property observers](#observers), take the object and the
method name.

Cydran holds these subscriptions weakly: it doesn't keep your objects alive. When nothing else refers to a component or
a subscriber object, it and its subscriptions can be garbage-collected. So subscribe with an object you keep, normally
the component itself. Initializers, such as those of [`addInitializer`](#the-stage), are the exception: they take
functions, and Cydran holds them until they have run.

## Forms and named elements

`c-id="name"` gives an element a name the component can use. The `$c().forElement(name)` method returns an object with
`get()` (the element), `focus()`, and `blur()`. Its `focus()` and `blur()` act after a timeout, not at once.

Every `<form>` in a template is handled by Cydran without an attribute. When the form is reset, each control with
`c-model` or `c-checked` goes back to its default value (`defaultValue` or `defaultChecked`) and writes it into the
model. A form named with `c-id` can be submitted or reset from code with `$c().forForm(name)`, which has `submit()`,
`requestSubmit()`, and `reset()`; `$c().forForms()` does the same for every form in the template. Call `forElement()`,
`forForm()`, and `forForms()` from `onMount()` or later ([Lifecycle](#lifecycle)).

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Signup extends Component {
  constructor() {
    super(`
      <form c-id="signup" c-onsubmit="m().save(p().$event)">
        <input c-id="email" c-model="m().email" value="" />
        <button type="submit">Save</button>
        <button type="button" c-onclick="m().clear()">Clear</button>
      </form>
    `);
    this.email = "";
  }

  onMount() {
    this.$c().forElement("email").focus();
  }

  save(event) {
    event.preventDefault();
  }

  clear() {
    this.$c().forForm("signup").reset();
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Signup extends Component {
  public email: string;

  constructor() {
    super(`
      <form c-id="signup" c-onsubmit="m().save(p().$event)">
        <input c-id="email" c-model="m().email" value="" />
        <button type="submit">Save</button>
        <button type="button" c-onclick="m().clear()">Clear</button>
      </form>
    `);
    this.email = "";
  }

  public onMount(): void {
    this.$c().forElement<HTMLInputElement>("email").focus();
  }

  public save(event: Event): void {
    event.preventDefault();
  }

  public clear(): void {
    this.$c().forForm("signup").reset();
  }
}
```

</details>

An unknown name throws an `UnknownElementError`.

## Lists with c-each

`c-each` renders one component per item of an array, and keeps them in step with the array: it adds a component when an
item appears, removes it when the item goes, and reorders the components when the array is reordered. The items must be
objects. Along with [regions and series](#regions-and-series), a list is one of the three kinds of container for child
components. It is written either as the `c-each` attribute or as the `<c-each>` element
([The element form](#the-element-form)).

```html
<ul c-each="m().todos">
  <template c-type="item">
    <li c-class="{ 'done': v().done }">
      <input type="checkbox" c-checked="v().done" />
      {{ v().title }}
      <button c-onclick="m().remove(v())">Remove</button>
    </li>
  </template>
  <template c-type="empty">
    <li>Nothing to do</li>
  </template>
</ul>
```

Inside an item's template, `v()` returns the item and `m()` returns the component that has the list, so
`m().remove(v())` calls that component's method with the item. `c-model` and `c-checked` on `v()` write into the item in
the array.

### Templates

The element's children must be `<template>` elements, each with a `c-type` and at most one top-level element:

| `c-type` | Shown | How many |
|---|---|---|
| `item` | for each item | exactly one |
| `alt` | for an item when its `c-test` expression is truthy, instead of `item` | any number |
| `empty` | when the array is empty | at most one |
| `first` | once, before the items, when the array isn't empty | at most one |
| `last` | once, after the items, when the array isn't empty | at most one |

`alt` templates are tested in order, and the first whose `c-test` is truthy is used; `v()` in `c-test` returns the item.
The choice is made when an item's component is created. Changing a field that `c-test` reads doesn't switch an existing
item to another template.

A template can name a component registered in a [context](#contexts-and-dependency-injection) instead of containing
markup: `<template c-type="item" c-component="todoItem"></template>`, with `c-context` naming the context to resolve it
from. The template is then empty.

### Keys

Cydran tells items apart by a key, so that an item's component, with its state, is kept when the array is reordered or
an item is replaced by a copy with the same key. `c-each-mode` chooses where the key comes from:

| `c-each-mode` | Key |
|---|---|
| `generated` (default) | Cydran generates one and stores it on the item, in the field named by `c-each-idkey` (default `id`) |
| `expression` | The value of `c-each-expression`, such as `c-each-expression="v().sku"` |
| `none` | The item's existing `c-each-idkey` field; Cydran generates nothing |

```html
<ul c-each="m().products" c-each-mode="expression" c-each-expression="v().sku">
  <template c-type="item"><li>{{ v().name }}</li></template>
</ul>
```

Because `generated` mode writes a field into each item, an array of strings or numbers fails with a `TypeError`. Wrap
such values in objects.

### The element form

`<c-each items="...">` renders the items in its place, among the element's other children, instead of filling a
parent element. Its settings drop the `c-each-` prefix: `mode`, `idkey`, `expression`.

```html
<ul>
  <li>Header</li>
  <c-each items="m().todos" mode="expression" expression="v().id">
    <template c-type="item"><li>{{ v().title }}</li></template>
  </c-each>
  <li>Footer</li>
</ul>
```

The browser's HTML parser drops or moves unknown elements inside `<select>`, `<datalist>`, `<optgroup>`, and table
elements, so lists there need the attribute form on the parent. A `<c-each>` can't be the template's top-level element.

### Options of a `select`

A `select` with `c-model` whose options come from `c-each` keeps the model's value selected however the options
change, whichever of the two attributes comes first.

## Filters

The `$c().createFilter(expression)` method builds a filtered, sorted, or limited view of a list in the model, which
follows the list as it changes. The filter's `items()` method returns the current result, so a template shows it with
`c-each="m().visible.items()"`.

| Builder method | Adds |
|---|---|
| `withPredicate(expression, ...parameters)` | Keeps the items for which the expression is truthy. `v()` returns the item, `$index` is its index, and `p(0)`, `p(1)` return the parameters' values. |
| `withSimplePredicate(fn)` | Keeps the items for which `fn(index, item)` returns `true` |
| `withSort(expression, ...parameters)` | Sorts with a comparison of two items, `a` and `b`, such as `a.name.localeCompare(b.name)` |
| `withPhase(fn)` | Replaces the items with what `fn(items)` returns |
| `withLimit(n)` | Keeps the first `n` items |
| `with(fn)` | Calls `fn(builder)`, to share steps between filters |

The steps apply in order. Each parameter is an expression; when its value changes, the filter is worked out again. The
builder ends with one of these methods:

- The `build()` method returns a `Filter`.
- The `limited()` method returns a `LimitOffsetFilter`, with `setLimit`, `setOffset`, `setLimitAndOffset`, and their
  getters.
- The `paged()` method returns a `PagedFilter`, with pages of 10 items by default, numbered from 0. It has `setPage`,
  `setPageSize`, `toNext`, `toPrevious`, `toStart`, `toEnd`, `getTotalPages`, `isAtBeginning`, `isAtEnd`, `isMoreBefore`,
  and `isMoreAfter`. The page is kept within bounds when the list or the page size changes.

The `filter.extend()` method starts a new builder whose list is that filter's result.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Todos extends Component {
  constructor() {
    super(`
      <div>
        <select c-model="m().show">
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="done">Done</option>
        </select>
        <ul c-each="m().visible.items()">
          <template c-type="item"><li>{{ v().title }}</li></template>
        </ul>
      </div>
    `);
    this.show = "all";
    this.todos = [
      { title: "Write the guide", done: false },
      { title: "Test the samples", done: true }
    ];
    this.visible = this.$c()
      .createFilter("m().todos")
      .withPredicate("p(0) === 'all' || (p(0) === 'done') === v().done", "m().show")
      .withSort("a.title.localeCompare(b.title)")
      .build();
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import type { Filter } from "@cydran/cydran";

interface Todo {
  title: string;
  done: boolean;
}

class Todos extends Component {
  public show: string;
  public todos: Todo[];
  public visible: Filter;

  constructor() {
    super(`
      <div>
        <select c-model="m().show">
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="done">Done</option>
        </select>
        <ul c-each="m().visible.items()">
          <template c-type="item"><li>{{ v().title }}</li></template>
        </ul>
      </div>
    `);
    this.show = "all";
    this.todos = [
      { title: "Write the guide", done: false },
      { title: "Test the samples", done: true }
    ];
    this.visible = this.$c()
      .createFilter("m().todos")
      .withPredicate("p(0) === 'all' || (p(0) === 'done') === v().done", "m().show")
      .withSort("a.title.localeCompare(b.title)")
      .build();
  }
}
```

</details>

## Styling

Templates are ordinary HTML, so components are styled with the page's stylesheets. A component can also carry its own
CSS in the `styles` option: Cydran puts it in a `<style>` element where the template has `<c-component-styles>`.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Badge extends Component {
  constructor() {
    super('<span class="badge"><c-component-styles></c-component-styles>{{ m().label }}</span>', {
      styles: ".badge { padding: 0 4px; border-radius: 4px; background: gold; }"
    });
    this.label = "new";
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Badge extends Component {
  public label: string;

  constructor() {
    super('<span class="badge"><c-component-styles></c-component-styles>{{ m().label }}</span>', {
      styles: ".badge { padding: 0 4px; border-radius: 4px; background: gold; }"
    });
    this.label = "new";
  }
}
```

</details>

The styles are not scoped to the component: like any `<style>` element, they apply to the whole document. Prefix the
selectors with a class of the component, as here.

The stage adds an empty `<style id="cydran-styles">` to the document's head. Set the [property](#properties)
`cydran.styles.enabled` to `false` to leave it out.

## Intervals

The `$c().onInterval(millis).invoke("methodName")` method chain calls a method of the component repeatedly while it is
[mounted](#lifecycle), and [updates the view](#change-detection) after each call. The interval pauses while the
component is unmounted and resumes when it is placed again.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Timer extends Component {
  constructor() {
    super("<p>{{ m().seconds }} s</p>");
    this.seconds = 0;
    this.$c().onInterval(1000).invoke("tick");
  }

  tick() {
    this.seconds++;
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Timer extends Component {
  public seconds: number;

  constructor() {
    super("<p>{{ m().seconds }} s</p>");
    this.seconds = 0;
    this.$c().onInterval(1000).invoke("tick");
  }

  public tick(): void {
    this.seconds++;
  }
}
```

</details>

## Regions and series

Components form a tree. A component's template holds its child components in three kinds of container: regions, which
hold one at a time; series, which hold any number in an order code sets; and [`c-each`](#lists-with-c-each) lists,
written as the `c-each` attribute or the `<c-each>` element, which hold one component per item of an array, plus their
`first`, `last`, and `empty` components. This chapter covers regions and series.

### Regions

`<c-region>` marks a place in a template that holds one component at a time.

| Attribute | Meaning |
|---|---|
| `name` | The name used to reach the region from code. A region without one can't be reached. |
| `value` | An expression whose value the region's component gets by calling `v()` (or `$c().getValue()`) |
| `path` | The id of, or a [path](#paths) to, a component [registered](#contexts-and-dependency-injection) in a context, placed in the region when it is mounted |
| `lock` | Once the region holds a component, replacing it, removing it, or moving it elsewhere throws a `LockedRegionError` |

A region with a `path` and no `name` is locked.

The `$c().regions()` method returns an object whose methods place components:

- The `set(name, component)` method puts a component in the region, replacing the one there, and `set(name, null)`
  empties it. An undeclared name throws an `UnknownRegionError`.
- The `setByObjectId(name, id, defaultId?)` method resolves the component from the component's
  [context](#contexts-and-dependency-injection) first.
- The `get(name)` method returns the component, or `null` when the region is empty or not declared.
- The `has(name)` method tells whether the template declares the region.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Detail extends Component {
  constructor() {
    super("<p>{{ v().title }}</p>");
  }
}

class Page extends Component {
  constructor() {
    super('<div><c-region name="detail" value="m().selected"></c-region></div>');
    this.selected = { title: "First" };
  }

  onMount() {
    this.$c().regions().set("detail", new Detail());
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Detail extends Component {
  constructor() {
    super("<p>{{ v().title }}</p>");
  }
}

class Page extends Component {
  public selected: { title: string };

  constructor() {
    super('<div><c-region name="detail" value="m().selected"></c-region></div>');
    this.selected = { title: "First" };
  }

  public onMount(): void {
    this.$c().regions().set("detail", new Detail());
  }
}
```

</details>

A component is in one region or series at a time. Putting it in another region or a series moves it, and the region it
left is empty afterwards. A component in a locked region can't be moved: that throws a `LockedRegionError`, and nothing
changes.

A region with a `value` links the two components: a digest of one includes the expressions of the other.

### Series

`<c-series name="...">` holds any number of components, in order. The `$c().forSeries(name)` method returns an object
whose methods change it:

| Method | Effect |
|---|---|
| `insertFirst(component)`, `insertLast(component)` | Add at the start or end |
| `insertBefore(index, component)`, `insertAfter(index, component)` | Add next to the component at an existing index |
| `getAt(index)` | The component at an index |
| `replace(old, component)`, `replaceAt(index, component)` | Replace a component |
| `remove(component)`, `removeAt(index)`, `clear()` | Remove components |
| `contains(component)`, `hasComponents()`, `isEmpty()` | Inspect the series |

An index outside the series throws a `BoundsError`, and adding a component the series already holds throws a
`DuplicateComponentError`. Adding a component that another series or a region holds moves it: it leaves the other one
first.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Note extends Component {
  constructor(text) {
    super(`<p>${text}</p>`);
  }
}

class Notes extends Component {
  constructor() {
    super('<div><c-series name="notes"></c-series><button c-onclick="m().add()">Add</button></div>');
  }

  add() {
    this.$c().forSeries("notes").insertLast(new Note("A note"));
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Note extends Component {
  constructor(text: string) {
    super(`<p>${text}</p>`);
  }
}

class Notes extends Component {
  constructor() {
    super('<div><c-series name="notes"></c-series><button c-onclick="m().add()">Add</button></div>');
  }

  public add(): void {
    this.$c().forSeries("notes").insertLast(new Note("A note"));
  }
}
```

</details>

Use a series when code decides which components to show; use `c-each` when they follow an array in the model.

## Lifecycle

A component's lifecycle follows its place in the component tree, not its construction or its element:

```mermaid
stateDiagram-v2
  [*] --> Constructed
  Constructed --> Mounted: placed for the first time / onMount()
  Mounted --> Unmounted: removed / onUnmount()
  Unmounted --> Mounted: placed again / onRemount()
```

- The `onMount()` method runs when the component is first placed on the [stage](#the-stage) (the app's root), in a
  region, in a series, or in a `c-each` list (attribute or element). Its template's bindings are set up just before it.
- The `onUnmount()` method runs when it is removed.
- The `onRemount()` method runs each time it is placed again. Moving a component from one region or series to another,
  even within the same component, runs `onUnmount()` and then `onRemount()`.

The components inside a component, in its regions, series, and `c-each` lists at any depth, leave the page with it. When
it is removed, it gets `onUnmount()` first and then each component inside it, from the top down, so a component's
`onUnmount()` still finds its children mounted. When it is placed again, the components inside it get `onRemount()`
first, from the bottom up, and the component itself last, so its `onRemount()` finds them mounted again. Releasing the
stage with `$release()`, which Cydran also does when the page unloads, removes the whole app in the same way, so every
mounted component's `onUnmount()` runs. Hiding an element with `c-if` doesn't remove the components inside it.
A `c-each` list's `empty`, `first`, and `last` components are on the page only while the list shows them. Each one gets
`onMount()` the first time the list shows it, `onUnmount()` when the list stops showing it, and `onRemount()` when the
list shows it again.

There is no `onInit()` and no hook for being discarded. Set fields up in the constructor; do work that needs the
component's regions, elements, or properties in `onMount()`. While a component is unmounted its intervals and watches
stop and its view isn't updated, but its message handlers still run. When it is placed again, a watch whose value
changed fires once and the view shows the current model.

The `$c()` methods `regions()`, `forSeries()`, `forElement()`, `forForm()`, `forForms()`, and `properties()` work only
once the component has been mounted for the first time; before that they throw a `ComponentReadinessError`. Call them
from `onMount()` or later. The other `$c()` methods also work in the constructor.

A digest runs after `onMount()` and after `onRemount()`, so a change either one makes to what the template shows
appears as soon as it returns. The digest after `onMount()` runs only for a component that defines the method, and
then even when it changes nothing. When items are added to a list already on the page, each new item's digest also
checks the component holding the list and the items added before it, so adding hundreds of items whose component
defines `onMount()` at once takes noticeably longer than adding items without it.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Clock extends Component {
  constructor() {
    super("<p>{{ m().state }}</p>");
    this.state = "constructed";
  }

  onMount() {
    this.state = "mounted";
  }

  onUnmount() {
    this.state = "unmounted";
  }

  onRemount() {
    this.state = "mounted again";
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";

class Clock extends Component {
  public state: string;

  constructor() {
    super("<p>{{ m().state }}</p>");
    this.state = "constructed";
  }

  public onMount(): void {
    this.state = "mounted";
  }

  public onUnmount(): void {
    this.state = "unmounted";
  }

  public onRemount(): void {
    this.state = "mounted again";
  }
}
```

</details>

## The stage

The stage is the root of a Cydran app. It takes over one element of the page, holds the app's root
[context](#contexts-and-dependency-injection), and has a single [region](#regions-and-series) for the app's top
component. The `setComponent()` method places a component in that region, and `setComponentByObjectId()` places one
resolved by id. Every other component of the app sits below that one, apart from those in the stage's two series,
`before()` and `after()`, which are shown before and after it.

The `create(rootSelector, properties, callback?, thisObject?)` function creates the stage:

- The `rootSelector` argument must match exactly one element, or `create()` throws a `SelectorError`. The stage replaces
  that element's content.
- The `properties` argument is a plain object of configuration [properties](#properties); `{}` keeps the defaults.
- The `callback` argument is the root [capability](#capabilities): it receives the root context and is where the app
  sets it up. The `thisObject` argument is the `this` it is called with.

The stage then needs a component and a start:

<details>
<summary>JavaScript</summary>

```javascript
import { Component, create } from "@cydran/cydran";

class App extends Component {
  constructor() {
    super("<main>Hello</main>");
  }
}

create("#app", {})
  .addInitializer({}, (stage) => stage.setComponent(new App()))
  .start();
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component, create } from "@cydran/cydran";
import type { Stage } from "@cydran/cydran";

class App extends Component {
  constructor() {
    super("<main>Hello</main>");
  }
}

create("#app", {})
  .addInitializer({}, (stage: Stage) => stage.setComponent(new App()))
  .start();
```

</details>

- The `start()` method starts the app. Its initializers run once the document is ready, which is after the current
  script has finished. Setting the component before then throws a `TypeError`, so set it in an initializer. The first
  argument of `addInitializer` is the `this` for the function.
- The `setComponent(component)` method shows a component, and `setComponent(null)` removes it.
- The `setComponentByObjectId(id, defaultId?)` method resolves the component from the root context instead. Either way
  the component belongs to the root context
  ([which context a component belongs to](#contexts-and-dependency-injection)).
- The `before()` and `after()` methods return [series](#regions-and-series) shown before and after the stage's
  component, such as a header and footer.
- The `getContext()` method returns the root context, `isStarted()` tells whether `start()` ran, and `$release()` shuts
  the app down, running every mounted component's `onUnmount()` ([lifecycle](#lifecycle)).

<details>
<summary>JavaScript</summary>

```javascript
import { Component, create } from "@cydran/cydran";

class Banner extends Component {
  constructor(text) {
    super(`<header>${text}</header>`);
  }
}

class Main extends Component {
  constructor() {
    super("<main>main</main>");
  }
}

create("#app", {})
  .addInitializer({}, (stage) => {
    stage.before().insertLast(new Banner("top"));
    stage.setComponent(new Main());
    stage.after().insertLast(new Banner("bottom"));
  })
  .start();
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component, create } from "@cydran/cydran";
import type { Stage } from "@cydran/cydran";

class Banner extends Component {
  constructor(text: string) {
    super(`<header>${text}</header>`);
  }
}

class Main extends Component {
  constructor() {
    super("<main>main</main>");
  }
}

create("#app", {})
  .addInitializer({}, (stage: Stage) => {
    stage.before().insertLast(new Banner("top"));
    stage.setComponent(new Main());
    stage.after().insertLast(new Banner("bottom"));
  })
  .start();
```

</details>

## Contexts and dependency injection

A context is a registry of objects, and contexts form a tree. The stage creates the root context; an app can add child
contexts below it, for example one per feature. Looking up an id starts in a context and goes up the tree until the id
is found, so a child context sees its parents' objects and can replace them with its own.

Each context also holds a [scope](#scope) and [properties](#properties), which are inherited down the tree the same
way.

Above the root context is Cydran's global context, which holds the built-in behaviors and the default properties.

A component belongs to a context. One resolved from a context, for example with `setComponentByObjectId`, belongs to
that context. One created with `new` takes the context of whatever holds it: on the stage, the root context; in a
region, series, or `c-each` list (attribute or element), the context of the component that holds it.

### Capabilities

A capability is a function that receives a context and sets it up: it registers objects, adds scope items, and registers
behaviors. The function passed to `create()` is the root capability, which Cydran calls with the root context. The
`addChild(name, capability)` method calls one with the new child context, and `context.configure(capability)` calls one
with an existing context, so an app can split its setup into functions, for example one per feature.

### Registering objects

| Method | Registers |
|---|---|
| `registerConstant(id, value)` | A value |
| `registerSingleton(id, Class, resolvers?, localResolution?)` | One instance, created on first use |
| `registerPrototype(id, Class, resolvers?, localResolution?)` | A new instance for each lookup |
| `registerSingletonWithFactory(id, fn, resolvers?, localResolution?)` | One instance, made by a function |
| `registerPrototypeWithFactory(id, fn, resolvers?, localResolution?)` | A new instance from a function for each lookup |
| `registerImplicit(id, template, options?)` | A component made from a template alone |
| `hasRegistration(id)` | Whether the context itself (not a parent) has the id |

The `getObject(id, ...args)` method looks an object up, on a context or through `$c().getObject()`. Registering
components is how they get their context: a component resolved from a context belongs to it.

The `registerImplicit()` method is for components that need no class:

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Layout extends Component {
  constructor() {
    super('<div><c-region path="footer"></c-region></div>');
  }
}

function rootCapability(context) {
  context.registerImplicit("footer", "<footer>Made with Cydran</footer>");
  context.registerPrototype("layout", Layout);
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import type { Context } from "@cydran/cydran";

class Layout extends Component {
  constructor() {
    super('<div><c-region path="footer"></c-region></div>');
  }
}

function rootCapability(context: Context): void {
  context.registerImplicit("footer", "<footer>Made with Cydran</footer>");
  context.registerPrototype("layout", Layout);
}
```

</details>

### Constructor arguments

When Cydran creates an object you registered, it needs to know what to pass to the object's constructor. An arguments
builder tells it. Start one with the `argumentsBuilder()` function, add one method call per constructor argument, in the
order the constructor takes them, and end with `build()`. Then pass the result to `registerSingleton()` or
`registerPrototype()` after the class.

Cydran works the values out each time it creates the object, which is once for a singleton and on every lookup for a
prototype. It looks up other registered objects, reads properties, and creates loggers as the builder says. A class
registered without a builder is created with no arguments.

A factory function registered with `registerSingletonWithFactory()` or `registerPrototypeWithFactory()` gets the same
values, but as one array rather than as separate parameters:
`registerPrototypeWithFactory("label", (args) => String(args[0]), argumentsBuilder().withArgument(0).build())`.

The builder's methods, one for each argument:

| Method | The argument |
|---|---|
| `with(path, ...args)` | The object at `path`, an id or an [object path](#paths) |
| `withProvider(path)` | A function that looks up `path` each time it is called |
| `withLogger(key, label?)` | A [logger](#logging) |
| `withTransmitter()` | A `Transmitter` ([Messaging](#services-and-other-non-cydran-objects)) |
| `withReceiver()` | A `Receiver` that subscribes the object's methods to messages ([Messaging](#services-and-other-non-cydran-objects)) |
| `withContext()` | The context the object is created in |
| `withProperty(key)` | A [property](#properties)'s value |
| `withPropertyProvider(key)` | A function returning the property's current value |
| `withPropertySubscriber(key)` | A function `(object, "method")` that subscribes a method to the property |
| `withPropertyFallbackSubscriber(key, prefix?)` | The same, for a [fallback](#properties) value |
| `withScopeItem(name)` | A [scope](#scope) item |
| `withConstant(value)` | The value itself |
| `withFunction(fn)` | The value `fn()` returns |
| `withArgument(index)` | The argument at that position of the `getObject(id, ...args)` call |
| `withInstanceId()`, `withInstanceIdProvider()` | A generated id, or a function that generates one |

<details>
<summary>JavaScript</summary>

```javascript
import { argumentsBuilder } from "@cydran/cydran";

class Api {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }
}

class TodoRepository {
  constructor(api, logger) {
    this.api = api;
    this.logger = logger;
  }
}

function rootCapability(context) {
  context.registerConstant("baseUrl", "/api");
  context.registerSingleton("api", Api, argumentsBuilder().with("baseUrl").build());
  context.registerSingleton("todos", TodoRepository, argumentsBuilder().with("api").withLogger("todos").build());
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { argumentsBuilder } from "@cydran/cydran";
import type { Context, Logger } from "@cydran/cydran";

class Api {
  public baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }
}

class TodoRepository {
  private api: Api;
  private logger: Logger;

  constructor(api: Api, logger: Logger) {
    this.api = api;
    this.logger = logger;
  }
}

function rootCapability(context: Context): void {
  context.registerConstant("baseUrl", "/api");
  context.registerSingleton("api", Api, argumentsBuilder().with("baseUrl").build());
  context.registerSingleton("todos", TodoRepository, argumentsBuilder().with("api").withLogger("todos").build());
}
```

</details>

### Child contexts

The `context.addChild(name, initializer?)` method adds a child context and calls the initializer, a
[capability](#capabilities), with it. A child context can have children of its own, to any depth, so the contexts can
follow the app's structure: `root.addChild("admin").addChild("users")` creates `admin` and, inside it, `users`, whose
full name is `admin.users`. An id that a context doesn't have is looked up in its parent, then in that context's parent,
and so on up to the root context and Cydran's global context ([Resolving across contexts](#resolving-across-contexts)).

The `getChild(name)`, `hasChild(name)`, and `removeChild(name)` methods manage children, and `getParent()`, `getRoot()`,
`getName()`, and `getFullName()` describe a context's place in the tree.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Dashboard extends Component {
  constructor() {
    super("<section>Admin dashboard</section>");
  }
}

function adminCapability(admin) {
  admin.registerPrototype("dashboard", Dashboard);
  admin.getProperties().set("app.title", "Admin");
}

function rootCapability(context) {
  context.addChild("admin", adminCapability);
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import type { Context } from "@cydran/cydran";

class Dashboard extends Component {
  constructor() {
    super("<section>Admin dashboard</section>");
  }
}

function adminCapability(admin: Context): void {
  admin.registerPrototype("dashboard", Dashboard);
  admin.getProperties().set("app.title", "Admin");
}

function rootCapability(context: Context): void {
  context.addChild("admin", adminCapability);
}
```

</details>

### Resolving across contexts

When an object is found in a parent context, its constructor arguments are looked up from that parent by default.
Registering it with `localResolution` set to `true` makes them come from the context where the lookup started instead,
so a child context can give a shared class its own dependencies.

The `child.promote(id, newId?)` method makes one of the child's own registrations available in its parent, under the
same or a new id, while the objects it depends on stay in the child. The object is still created in the child: a
singleton is the same instance from both contexts. Promoting an id the child doesn't own, or onto an id the parent
already has, throws a `RegistrationError`; promoting from the root context throws an `UnsupportedOperationError`.

### Paths

A path names an object or a context by its place in the context tree, the way a file path names a file by the
directories that lead to it. It is read from left to right, one part at a time, each part moving from one context to
another. These are its parts:

| Part | Meaning |
|---|---|
| `/` at the start | Start at the root context |
| Anything else at the start | Start at the context the path is used in |
| A name, such as `admin` | Move to the child context with that name, as given to `addChild()`: a letter followed by letters and digits |
| `..` | Move to the parent context |
| `.` | Stay in the same context |
| `/` between parts | Separates the parts |

An object path ends with an object's id. The `getObject()` method of a context and of `$c()` takes one wherever it takes
an id, and so do a region's `path` attribute and the builder's `with()` and `withProvider()` methods. The builder counts
a path from the context the object is created in, the one `withContext()` gives. The parts before the id lead to a
context, and the id is then looked up there and in its parents, as usual. From the context `admin.users`, in an app with
the contexts `admin`, `admin.users`, and `billing`:

| Path | Looks the id up starting at |
|---|---|
| `repository`, `./repository` | `admin.users` |
| `../menu` | `admin` |
| `../../billing/invoices` | `billing` |
| `/billing/invoices` | `billing`, counted from the root context |
| `/theme` | The root context |

An id that isn't found gives `null`. A path through a context that doesn't exist, such as `nosuch/x`, throws a
`PathError`.

A context path leads to a context. The `send()` method of a context, and of a
[transmitter](#services-and-other-non-cydran-objects), takes one as its last argument, `startFrom`, and sends the
message as if from that context. From `admin.users`,
`context.send(ToContexts.CONTEXT, "app", "refresh", null, "../../billing")` sends to `billing`. A context path is `.`,
`..`, a child's name, a relative path such as `admin/users` or `../billing`, `/` for the root context, or a path from the
root context, such as `/admin` or `/admin/users`. A path to a context that doesn't exist throws a `PathError`. A
component's `send()` always starts from the component.

In this example the `userPanel` component is registered in `admin.users` and the `summary` component in `billing`, and
the app's component places both with region paths. The panel uses an object path to reach the `invoices` service in
`billing`, and a context path to send `billing` a message, which the summary receives because it belongs to that
context:

<details>
<summary>JavaScript</summary>

```javascript
import { Component, ToContexts } from "@cydran/cydran";

class Invoices {
  constructor() {
    this.open = 3;
  }
}

class UserPanel extends Component {
  constructor() {
    super(`<div>
      <button c-onclick="m().showInvoices()">Show open invoices</button>
      <button c-onclick="m().refreshBilling()">Refresh billing</button>
      <p>Open invoices: {{ m().open }}</p>
    </div>`);
    this.open = "?";
  }

  showInvoices() {
    const invoices = this.$c().getObject("../../billing/invoices");
    this.open = invoices.open;
  }

  refreshBilling() {
    this.$c().getContext().send(ToContexts.CONTEXT, "billing", "refresh", null, "../../billing");
  }
}

class Summary extends Component {
  constructor() {
    super("<p>Billing refreshed {{ m().refreshes }} times</p>");
    this.refreshes = 0;
    this.$c().onMessage("refresh").forChannel("billing").invoke("onRefresh");
  }

  onRefresh() {
    this.refreshes++;
  }
}

class App extends Component {
  constructor() {
    super(`<main>
      <c-region path="admin/users/userPanel"></c-region>
      <c-region path="billing/summary"></c-region>
    </main>`);
  }
}

function rootCapability(context) {
  context.registerPrototype("app", App);
  context.addChild("billing", (billing) => {
    billing.registerSingleton("invoices", Invoices);
    billing.registerPrototype("summary", Summary);
  });
  context.addChild("admin").addChild("users", (users) => users.registerPrototype("userPanel", UserPanel));
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component, ToContexts } from "@cydran/cydran";
import type { Context } from "@cydran/cydran";

class Invoices {
  public open: number = 3;
}

class UserPanel extends Component {
  public open: number | string = "?";

  constructor() {
    super(`<div>
      <button c-onclick="m().showInvoices()">Show open invoices</button>
      <button c-onclick="m().refreshBilling()">Refresh billing</button>
      <p>Open invoices: {{ m().open }}</p>
    </div>`);
  }

  public showInvoices(): void {
    const invoices: Invoices = this.$c().getObject<Invoices>("../../billing/invoices");
    this.open = invoices.open;
  }

  public refreshBilling(): void {
    this.$c().getContext().send(ToContexts.CONTEXT, "billing", "refresh", null, "../../billing");
  }
}

class Summary extends Component {
  public refreshes: number = 0;

  constructor() {
    super("<p>Billing refreshed {{ m().refreshes }} times</p>");
    this.$c().onMessage("refresh").forChannel("billing").invoke("onRefresh");
  }

  public onRefresh(): void {
    this.refreshes++;
  }
}

class App extends Component {
  constructor() {
    super(`<main>
      <c-region path="admin/users/userPanel"></c-region>
      <c-region path="billing/summary"></c-region>
    </main>`);
  }
}

function rootCapability(context: Context): void {
  context.registerPrototype("app", App);
  context.addChild("billing", (billing: Context) => {
    billing.registerSingleton("invoices", Invoices);
    billing.registerPrototype("summary", Summary);
  });
  context.addChild("admin").addChild("users", (users: Context) => users.registerPrototype("userPanel", UserPanel));
}
```

</details>

## Scope

The scope holds values and functions that templates reach by calling `s()`. Each context has one, and so does each
component; a lookup goes from the component up through its context's parents, so any level can add or replace a name.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Price extends Component {
  constructor() {
    super("<p>{{ s().currency(m().amount) }} at {{ s().shopName }}</p>");
    this.amount = 12.5;
  }
}

function rootCapability(context) {
  context
    .getScope()
    .add("currency", (value) => `$${value.toFixed(2)}`)
    .add("shopName", "The Shop");
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import type { Context } from "@cydran/cydran";

class Price extends Component {
  public amount: number;

  constructor() {
    super("<p>{{ s().currency(m().amount) }} at {{ s().shopName }}</p>");
    this.amount = 12.5;
  }
}

function rootCapability(context: Context): void {
  context
    .getScope()
    .add("currency", (value: number) => `$${value.toFixed(2)}`)
    .add("shopName", "The Shop");
}
```

</details>

Items can be added, replaced, and removed at any time, including after `start()`. The change reaches every component
below that scope, in child contexts too. Changing the scope doesn't start a digest, so a component shows the change at
its next [digest](#change-detection), such as after a `c-on*` handler or a call to `$c().sync()`. An item that is an
object can also be changed in place, with no new `add()` call.

The `$c().scope()` method returns the component's own scope, for names only its template needs. Scope is for what
templates show; configuration belongs in properties.

## Properties

Properties are string-keyed configuration values. The object passed to `create()` is loaded into the root context, over
Cydran's defaults, which live in the [global context](#contexts-and-dependency-injection), and can add keys of your own.
Each child context inherits its parent's values and can set its own.

<details>
<summary>JavaScript</summary>

```javascript
import { PropertyKeys, create } from "@cydran/cydran";

const stage = create("#app", {
  [PropertyKeys.CYDRAN_LOG_LEVEL]: "warn",
  "app.title": "The Shop"
});
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { PropertyKeys, create } from "@cydran/cydran";

const stage = create("#app", {
  [PropertyKeys.CYDRAN_LOG_LEVEL]: "warn",
  "app.title": "The Shop"
});
```

</details>

A component reads them with `$c().properties().get(key)`; a context with `getProperties().get(key)`. Other reads are
`getAsString`, `isDefined`, `isTruthy`, `isFalsy`, `keys()`, and `snapshot()`. A context's properties can be changed
with `set`, `load`, `remove`, `clear`, and `modify(key, fn)`.

### Cydran's properties

| Key | Default | Meaning |
|---|---|---|
| `cydran.logging.level` | `debug` | The [log level](#logging) |
| `cydran.logging.appenders` | `consoleAppender` | Ids of the appenders loggers write to, comma-separated |
| `cydran.logging.allow-suppress-default-appender` | `false` | Whether the console appender may be left out of the list |
| `cydran.strict.enabled` | `true` | Strict mode: extra checks of templates and settings, at some cost in speed |
| `cydran.startup.synchronous` | not set | When `true`, `start()` doesn't wait for the document to be ready |
| `cydran.styles.enabled` | `true` | Whether the stage adds its `<style id="cydran-styles">` element to the head |
| `cydran.digest.maxEvaluations` | `10000` | Most passes of one [digest](#change-detection) |
| `cydran.equals.maxEvaluations`, `cydran.clone.maxEvaluations` | `50` | Depth limit of deep comparison and copying |

`PropertyKeys` has a member for each `cydran.*` key ([Reference](#reference)).

### Fallback values

The `getWithFallback(key, prefix?)` method looks for the most specific value of a setting. It keeps the prefix and the
last segment of the key, and drops the segments in between from the deepest inward until a value is set. With the prefix
`app`, `app.cart.badge.color` is looked up as `app.cart.badge.color`, then `app.cart.color`, then `app.color`. Cydran's
logging settings work this way.

### Observers

Properties can change while the app runs, and observers are told. These methods take an object and the name of its
method:

- With `addPropertyObserver(key, object, "method")`, the method gets the new value of that key.
- With `addObserver(object, "method")`, the method gets the key and value of any change.
- With `addFallbackObserver(object, "method", key, prefix?)`, the method gets the key and value when the effective
  fallback value of `key` changes.

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";

class Title extends Component {
  constructor() {
    super("<h1>{{ m().title }}</h1>");
    this.title = "";
  }

  onMount() {
    const properties = this.$c().properties();
    this.title = properties.get("app.title");
    properties.addPropertyObserver("app.title", this, "onTitle");
  }

  onTitle(value) {
    this.title = value;
    this.$c().sync();
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import type { PropertyValue } from "@cydran/cydran";

class Title extends Component {
  public title: string;

  constructor() {
    super("<h1>{{ m().title }}</h1>");
    this.title = "";
  }

  public onMount(): void {
    const properties = this.$c().properties();
    this.title = properties.get<string>("app.title");
    properties.addPropertyObserver("app.title", this, "onTitle");
  }

  public onTitle(value: PropertyValue): void {
    this.title = String(value);
    this.$c().sync();
  }
}
```

</details>

## Logging

A logger has the methods `trace`, `debug`, `info`, `warn`, `error`, and `fatal`, each taking a message and any further
values. The `if...` variants, such as `ifDebug(() => expensive())`, take a function that is called only when the level
lets the message through. The levels, from lowest, are `trace`, `debug`, `info`, `warn`, `error`, `fatal`, and
`disabled` turns logging off.

Get a logger:

- in a component, from `$c().getLogger()`;
- in a registered object, by injecting one with `argumentsBuilder().withLogger(key, label?)`;
- anywhere, with `getLogger(key, label?)`.

The first two read their settings from the context they belong to, so the properties passed to `create()` apply. A
logger from `getLogger()` reads only Cydran's default properties (those of the global context).

### Levels per logger

`cydran.logging.level` sets the level for all loggers. A key of the form `cydran.logging.<logger key>.level` sets it for
one logger, found by [fallback](#fallback-values). Loggers in a child context include the context's names, as in
`cydran.logging.admin.<logger key>.level`, and `cydran.logging.admin.level` covers everything in the `admin` context.
Cydran's own loggers have keys such as `component-<id>` and `behavior-<id>`; for a component, the id is the one
`$c().getId()` returns.

<details>
<summary>JavaScript</summary>

```javascript
import { argumentsBuilder, create } from "@cydran/cydran";

class Checkout {
  constructor(logger) {
    this.logger = logger;
  }

  pay(total) {
    this.logger.debug("paying", total);
  }
}

create(
  "#app",
  {
    "cydran.logging.level": "warn",
    "cydran.logging.checkout.level": "debug"
  },
  (context) => {
    context.registerSingleton("checkout", Checkout, argumentsBuilder().withLogger("checkout", "Checkout").build());
  }
);
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { argumentsBuilder, create } from "@cydran/cydran";
import type { Context, Logger } from "@cydran/cydran";

class Checkout {
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  public pay(total: number): void {
    this.logger.debug("paying", total);
  }
}

create(
  "#app",
  {
    "cydran.logging.level": "warn",
    "cydran.logging.checkout.level": "debug"
  },
  (context: Context) => {
    context.registerSingleton("checkout", Checkout, argumentsBuilder().withLogger("checkout", "Checkout").build());
  }
);
```

</details>

### Appenders

Messages go to the appenders listed in `cydran.logging.appenders`. The default, `consoleAppender`, writes to the browser
console. To send messages elsewhere, register an object that implements `Appender` (`getId`, `getAlias`, and one method
per level taking the label, message, error, and further values) and add its id to the list. The console appender stays in
the list unless `cydran.logging.allow-suppress-default-appender` is `true`.

In this example the app keeps its last 50 log messages in memory, for example to attach them to a bug report. The
appender is registered as a constant in the root context, so the loggers of every context find it, and its id is added
to `cydran.logging.appenders`. The console appender stays in the list, so messages still reach the console too. When the
last value passed to a logger is an `Error`, the appender gets it as the error argument, not among the further values;
otherwise the error argument is `null`.

<details>
<summary>JavaScript</summary>

```javascript
import { create } from "@cydran/cydran";

class RecentLog {
  constructor() {
    this.entries = [];
  }

  getId() {
    return "recentLog";
  }

  getAlias() {
    return "recent";
  }

  trace(label, message, error, moreArgs) {
    this.add("TRACE", label, message, error, moreArgs);
  }

  debug(label, message, error, moreArgs) {
    this.add("DEBUG", label, message, error, moreArgs);
  }

  info(label, message, error, moreArgs) {
    this.add("INFO", label, message, error, moreArgs);
  }

  warn(label, message, error, moreArgs) {
    this.add("WARN", label, message, error, moreArgs);
  }

  error(label, message, error, moreArgs) {
    this.add("ERROR", label, message, error, moreArgs);
  }

  fatal(label, message, error, moreArgs) {
    this.add("FATAL", label, message, error, moreArgs);
  }

  add(level, label, message, error, moreArgs) {
    this.entries.push({ level, label, message, error, values: moreArgs || [] });

    if (this.entries.length > 50) {
      this.entries.shift();
    }
  }
}

const recentLog = new RecentLog();

create("#app", { "cydran.logging.level": "info", "cydran.logging.appenders": "recentLog" }, (context) => {
  context.registerConstant("recentLog", recentLog);
});
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { create } from "@cydran/cydran";
import type { Appender, Context, LogArgument } from "@cydran/cydran";

interface LogEntry {
  level: string;
  label: string;
  message: string;
  error?: Error;
  values: LogArgument[];
}

class RecentLog implements Appender {
  public entries: LogEntry[] = [];

  public getId(): string {
    return "recentLog";
  }

  public getAlias(): string {
    return "recent";
  }

  public trace(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
    this.add("TRACE", label, message, error, moreArgs);
  }

  public debug(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
    this.add("DEBUG", label, message, error, moreArgs);
  }

  public info(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
    this.add("INFO", label, message, error, moreArgs);
  }

  public warn(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
    this.add("WARN", label, message, error, moreArgs);
  }

  public error(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
    this.add("ERROR", label, message, error, moreArgs);
  }

  public fatal(label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
    this.add("FATAL", label, message, error, moreArgs);
  }

  private add(level: string, label: string, message: string, error?: Error, moreArgs?: LogArgument[]): void {
    this.entries.push({ level, label, message, error, values: moreArgs ?? [] });

    if (this.entries.length > 50) {
      this.entries.shift();
    }
  }
}

const recentLog: RecentLog = new RecentLog();

create("#app", { "cydran.logging.level": "info", "cydran.logging.appenders": "recentLog" }, (context: Context) => {
  context.registerConstant("recentLog", recentLog);
});
```

</details>

## Messaging

Components and services talk to each other through messages, without holding references to each other. A message has
a name, an optional payload, and a channel. The channel is a namespace that keeps message names from different parts of
an app apart; the name says what happened and what payload to expect.

A component sends with `$c().send(name, payload?)`, then names the channel with `onChannel(channel)`, then says where
the message goes:

- The `toComponents(ToComponents.X)` method sends it through the component tree, relative to the sender.
- The `toContexts(ToContexts.X)` method sends it through the context tree
  ([Contexts](#contexts-and-dependency-injection)).
- The `toSelf()` method delivers it to the sender only.

A component receives with `$c().onMessage(name).forChannel(channel).invoke("methodName")`. The method gets the payload.
After it runs, Cydran [updates](#change-detection) the receiving component's view. Without `onChannel`/`forChannel`,
both sides use a default channel. Cydran's own messages, the [component events](#component-events), go on a channel of
their own.

<details>
<summary>JavaScript</summary>

```javascript
import { Component, ToComponents } from "@cydran/cydran";

class Cart extends Component {
  constructor() {
    super("<p>{{ m().count }} items</p>");
    this.count = 0;
    this.$c().onMessage("added").forChannel("cart").invoke("onAdded");
  }

  onAdded(payload) {
    this.count += payload.quantity;
  }
}

class ProductButton extends Component {
  constructor() {
    super('<button c-onclick="m().add()">Add to cart</button>');
  }

  add() {
    this.$c().send("added", { quantity: 1 }).onChannel("cart").toComponents(ToComponents.GLOBALLY);
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component, ToComponents } from "@cydran/cydran";

interface Added {
  quantity: number;
}

class Cart extends Component {
  public count: number;

  constructor() {
    super("<p>{{ m().count }} items</p>");
    this.count = 0;
    this.$c().onMessage("added").forChannel("cart").invoke("onAdded");
  }

  public onAdded(payload: Added): void {
    this.count += payload.quantity;
  }
}

class ProductButton extends Component {
  constructor() {
    super('<button c-onclick="m().add()">Add to cart</button>');
  }

  public add(): void {
    this.$c().send("added", { quantity: 1 }).onChannel("cart").toComponents(ToComponents.GLOBALLY);
  }
}
```

</details>

### Messages, channels, and payloads

Every message has three parts:

| Part | What it is | In the example above |
|---|---|---|
| Channel | A namespace, usually one for each feature or area of the app | `"cart"` |
| Name | What happened or what is asked for; it also sets the payload's shape | `"added"` |
| Payload | The data that goes with the message, any value | `{ quantity: 1 }` |

A handler runs only when both the channel and the name match what it subscribed to. Both are plain strings compared
exactly, so `"added"` and `"Added"` are different messages, and an `"added"` message on the `"cart"` channel doesn't
reach a handler for `"added"` on another channel or on the default one. With a channel for each area, two parts of an
app can both use a name such as `"updated"` without hearing each other's messages.

The name is the contract between senders and receivers. Every sender of `"added"` on `"cart"` should send the same
payload shape, so every handler can rely on it. Cydran doesn't check the shape: in TypeScript the payload is a
`MessagePayload`, which accepts any value, so declare an interface for it and use it as the handler's parameter type, as
`Added` does above.

How delivery works:

- A message sent without a payload, or with `null`, arrives as an empty object, so a handler never gets `undefined` or
  `null`.
- A handler gets the payload as its only argument, not the channel or the name. To handle two messages differently,
  subscribe a different method to each.
- Every handler subscribed to the message runs, and all of them get the same payload object, not a copy. A handler that
  changes the payload changes it for the sender and for the other receivers too, so treat a payload as read-only.
- Delivery is synchronous: the handlers have run by the time the `send(...)` chain returns, whichever scope it uses.
- A message that nothing subscribed to is dropped without an error.

### Component scopes

| `ToComponents` | Receivers |
|---|---|
| `PARENT` | The component that contains the sender |
| `PARENTS` | Every component above the sender |
| `IMMEDIATE_CHILDREN` | The components directly in the sender's regions, series, and `c-each` lists (attribute or element) |
| `DESCENDANTS` | Every component below the sender |
| `ROOT` | The topmost component above the sender, or the sender itself when nothing contains it |
| `GLOBALLY` | The topmost component and every component below it, the sender included |

A component's children are the components in its regions, its series, and its `c-each` lists in either form, including
list components that aren't shown at the moment (such as an `empty` template while there are items). The topmost
component is the one set on the stage; components added with the stage's `before()` and `after()` are separate trees.

### Context scopes

| `ToContexts` | Receivers |
|---|---|
| `CONTEXT` | The sender's context |
| `PARENT`, `PARENTS` | The context above it, or all of them |
| `IMMEDIATE_CHILDREN`, `DESCENDANTS` | The contexts directly below it, or all of them |
| `ROOT` | The root context |
| `GLOBALLY` | Every context |

A context passes a message on to its listeners, including the components that
[belong to it](#contexts-and-dependency-injection).

### Services and other non-Cydran objects

A complete app is more than its components. Data access, business rules, API clients, and state shared between screens
belong in plain classes that know nothing about the page, and Cydran supports them without making them extend any Cydran
class. They are [registered](#registering-objects) in a context like components, so other objects can ask for them by
id, and an [arguments builder](#constructor-arguments) gives them what they need through their constructors: other
registered objects, a [logger](#logging), or [property](#properties) values.

They also take part in messaging through dependency injection. The `argumentsBuilder().withTransmitter()` method injects
a `Transmitter`, whose `send(propagation, channel, name, payload?, startFrom?)` sends to contexts, starting from the
context at the [path](#paths) `startFrom` when it is given:

<details>
<summary>JavaScript</summary>

```javascript
import { ToContexts, argumentsBuilder } from "@cydran/cydran";

class CartService {
  constructor(transmitter) {
    this.transmitter = transmitter;
  }

  add(quantity) {
    this.transmitter.send(ToContexts.GLOBALLY, "cart", "added", { quantity });
  }
}

function rootCapability(context) {
  context.registerSingleton("cartService", CartService, argumentsBuilder().withTransmitter().build());
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { ToContexts, argumentsBuilder } from "@cydran/cydran";
import type { Context, Transmitter } from "@cydran/cydran";

class CartService {
  private transmitter: Transmitter;

  constructor(transmitter: Transmitter) {
    this.transmitter = transmitter;
  }

  public add(quantity: number): void {
    this.transmitter.send(ToContexts.GLOBALLY, "cart", "added", { quantity });
  }
}

function rootCapability(context: Context): void {
  context.registerSingleton("cartService", CartService, argumentsBuilder().withTransmitter().build());
}
```

</details>

The `argumentsBuilder().withReceiver()` method gives a service the receiving side, a `Receiver`. Its
`on(name).forChannel(channel).invoke("methodName")` subscribes a method of the service, as `$c().onMessage(...)` does for
a component, and the service gets the messages sent to the context it is created in:

<details>
<summary>JavaScript</summary>

```javascript
import { argumentsBuilder } from "@cydran/cydran";

class CartTotals {
  constructor(receiver) {
    this.receiver = receiver;
    this.total = 0;
    this.receiver.on("added").forChannel("cart").invoke("onAdded");
  }

  onAdded(payload) {
    this.total += payload.quantity;
  }
}

function rootCapability(context) {
  context.registerSingleton("cartTotals", CartTotals, argumentsBuilder().withReceiver().build());
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { argumentsBuilder } from "@cydran/cydran";
import type { Context, Receiver } from "@cydran/cydran";

interface Added {
  quantity: number;
}

class CartTotals {
  private receiver: Receiver;

  private total: number;

  constructor(receiver: Receiver) {
    this.receiver = receiver;
    this.total = 0;
    this.receiver.on("added").forChannel("cart").invoke("onAdded");
  }

  public onAdded(payload: Added): void {
    this.total += payload.quantity;
  }

  public getTotal(): number {
    return this.total;
  }
}

function rootCapability(context: Context): void {
  context.registerSingleton("cartTotals", CartTotals, argumentsBuilder().withReceiver().build());
}
```

</details>

A subscription made in the constructor is held until the service has been created, because only then does the receiver
know which object to call. The method name is checked at that point, so a name the service doesn't have makes the
`getObject()` call that creates it throw an `UnknownMethodError`. Later subscriptions are checked when they are made.

Keep the receiver in a field, as the example does. Cydran holds the receiver weakly, like every other
[callback registration](#callbacks-and-memory), so a receiver that nothing keeps can be garbage-collected
and its subscriptions with it.

### Component events

Cydran sends these messages to a component when components are placed or removed around it. They go on the channel
`"cydran"`, which the `CYDRAN_CHANNEL` constant names, so subscribe with `forChannel(CYDRAN_CHANNEL)`:

<details>
<summary>JavaScript</summary>

```javascript
import { CYDRAN_CHANNEL, Component, Events } from "@cydran/cydran";

class Shell extends Component {
  constructor() {
    super('<div><c-region name="body"></c-region></div>');
    this.$c().onMessage(Events.AFTER_CHILD_ADDED).forChannel(CYDRAN_CHANNEL).invoke("onChildAdded");
  }

  onChildAdded(payload) {
    console.log(`a component was added to the region ${payload.name}`);
  }
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { CYDRAN_CHANNEL, Component, Events } from "@cydran/cydran";

class Shell extends Component {
  constructor() {
    super('<div><c-region name="body"></c-region></div>');
    this.$c().onMessage(Events.AFTER_CHILD_ADDED).forChannel(CYDRAN_CHANNEL).invoke("onChildAdded");
  }

  public onChildAdded(payload: { name: string }): void {
    console.log(`a component was added to the region ${payload.name}`);
  }
}
```

</details>

The events are `BEFORE_`/`AFTER_` with `CHILD_ADDED`, `CHILD_CHANGED`, and `CHILD_REMOVED` (for the component's
regions; the payload's `name` is the region's name) and with `PARENT_ADDED`, `PARENT_CHANGED`, and `PARENT_REMOVED` (for
the component itself), plus `COMPONENT_NESTING_CHANGED`.

A subscription without a channel doesn't receive them. The channel belongs to Cydran: an app that sends its own messages
on it makes them look like Cydran's, so give app messages their own channels.

## Custom behaviors

A behavior is a class registered in a context under the id `cydran:behavior:<name>:<element>`, where `<element>` is a
lower-case tag name or `*` for any element. Cydran looks for the tag-specific id first. Registering one makes
`c-<name>` available to the templates of components in that context and below it:

<details>
<summary>JavaScript</summary>

```javascript
import { AbstractValueBehavior, Component } from "@cydran/cydran";

class ShoutBehavior extends AbstractValueBehavior {
  constructor() {
    super();
    this.setReducerFn((input) => String(input ?? ""));
    this.setDefaults({ suffix: "" });
    this.setValidations({ suffix: [] });
  }

  onChange(previous, current) {
    this.getEl().textContent = current.toUpperCase() + this.getParams().suffix;
  }
}

class Greeting extends Component {
  constructor() {
    super('<p c-shout="m().word" c-shout-suffix="!"></p>');
    this.word = "hello";
  }
}

function rootCapability(context) {
  context.registerPrototype("cydran:behavior:shout:*", ShoutBehavior);
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { AbstractValueBehavior, Component } from "@cydran/cydran";
import type { Context, ModelValue } from "@cydran/cydran";

interface ShoutParams {
  suffix: string;
}

class ShoutBehavior extends AbstractValueBehavior<string, HTMLElement, ShoutParams> {
  constructor() {
    super();
    this.setReducerFn((input: ModelValue) => String(input ?? ""));
    this.setDefaults({ suffix: "" });
    this.setValidations({ suffix: [] });
  }

  protected onChange(previous: string, current: string): void {
    this.getEl().textContent = current.toUpperCase() + this.getParams().suffix;
  }
}

class Greeting extends Component {
  public word: string;

  constructor() {
    super('<p c-shout="m().word" c-shout-suffix="!"></p>');
    this.word = "hello";
  }
}

function rootCapability(context: Context): void {
  context.registerPrototype("cydran:behavior:shout:*", ShoutBehavior);
}
```

</details>

This shows "HELLO!", and follows `word` as it changes.

- **`AbstractValueBehavior`** is for behaviors that follow an expression: `onChange(previous, current)` is called when
  the element is first set up and whenever the value changes. A [reducer](#reducing-the-expressions-value) converts
  the expression's value first.
- **`AbstractBehavior`** is the base for everything else. Override `onMount()`, `onUnmount()`, and `onRemount()`, read
  the element with `getEl()`, the expression's value with `getMediator().get()`, and run the expression as an event
  handler with `invoke()`.
- **Parameters** are further attributes on the same element, `c-<name>-<parameter>`, read with `getParams()`, with
  [defaults](#parameters-and-defaults) and [checks](#validating-parameters).
- **Flags**, set with `setFlag`, change how Cydran treats the element: `BehaviorFlags.ROOT_PROHIBITED` forbids the
  behavior on a template's top-level element, and `BehaviorFlags.CHILD_CONSUMPTION_PROHIBITED` makes Cydran leave the
  element's children to the behavior, as `c-each` does.

A behavior registered in a child context applies only to the components that
[belong to that context](#contexts-and-dependency-injection). Registering a built-in id, such as
`cydran:behavior:hidden:*`, replaces the built-in behavior there. `c-on*`, `c-each` as an element, regions, series, and
`{{ }}` are built into Cydran and can't be replaced.

### Reducing the expression's value

A behavior's expression can produce any value: a number where the behavior wants text, `undefined` before data has
arrived, a string where it wants a flag. A reducer is a function that turns that raw value into the one type the
behavior works with, the `M` in `AbstractValueBehavior<M, E, P>`. The `setReducerFn(reducerFn)` method sets it. Cydran
calls the reducer every time it reads the expression, so `getMediator().get()` returns the reduced value and
`onChange(previous, current)` receives reduced values.

- Cydran compares reduced values, so the `onChange()` method runs only when the reduced value changes. With a reducer
  that turns its input into a number, a model change from `"5"` to `5` doesn't call it.
- Without a reducer, the value is passed on unchanged.
- Set the reducer in the constructor. Cydran applies it from the first time the expression is read, and a reducer set
  after that is ignored.
- On the first call, when the element is set up, the `previous` argument is `null`.
- Like a [read expression](#templates-and-expressions), a reducer runs on every check for changes, so keep it fast and
  free of side effects. A function declared once outside the class, rather than an arrow function created in each
  constructor, also lets the behaviors that use one expression in a component share a single evaluation of it.

### Parameters and defaults

Parameters are further attributes on the same element, written `c-<name>-<parameter>`, that configure the behavior, such
as the `c-truncate-length="12"` below. The `getParams()` method returns them as one object, read once when Cydran sets
up the element. A parameter's value is the attribute's text, not an expression: `c-truncate-length="m().max"` gives the
string `"m().max"`.

Four methods describe the parameters. Call them in the constructor:

| Method | What it does |
|---|---|
| `setValidations({ name: [checks] })` | Declares the parameters, each with a list of [checks](#validating-parameters), which may be empty. An attribute not named here is ignored, even when the element has it |
| `setDefaults({ name: value })` | Gives the values used when the element doesn't have the attribute |
| `setConverters({ name: (value) => result })` | Turns the attribute's text into another type, such as a number. Defaults go through the converter too |
| `setValuelessDefaults({ name: value })` | Gives the value used when the attribute is present but empty, as in `c-truncate-ellipsis` |

This behavior shortens text to a number of characters, optionally followed by an ellipsis:

<details>
<summary>JavaScript</summary>

```javascript
import { AbstractValueBehavior, Component } from "@cydran/cydran";

function toText(input) {
  return input === null || input === undefined ? "" : String(input);
}

function positiveWholeNumber(value) {
  return Number.isInteger(value) && value > 0 ? null : "must be a positive whole number";
}

class TruncateBehavior extends AbstractValueBehavior {
  constructor() {
    super();
    this.setReducerFn(toText);
    this.setValidations({ length: [positiveWholeNumber], ellipsis: [] });
    this.setDefaults({ length: 20, ellipsis: "" });
    this.setConverters({ length: (value) => Number(value) });
    this.setValuelessDefaults({ ellipsis: "..." });
  }

  onChange(previous, current) {
    const params = this.getParams();
    const shortened = current.length > params.length ? current.slice(0, params.length) + params.ellipsis : current;
    this.getEl().textContent = shortened;
  }
}

class Article extends Component {
  constructor() {
    super(`<article>
      <h2 c-truncate="m().title" c-truncate-length="12" c-truncate-ellipsis></h2>
      <p c-truncate="m().summary"></p>
    </article>`);
    this.title = "Messages, channels and payloads";
    this.summary = "How components and services talk to each other";
  }
}

function rootCapability(context) {
  context.registerPrototype("cydran:behavior:truncate:*", TruncateBehavior);
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { AbstractValueBehavior, Component } from "@cydran/cydran";
import type { Context, ModelValue } from "@cydran/cydran";

interface TruncateParams {
  length: number;
  ellipsis: string;
}

function toText(input: ModelValue): string {
  return input === null || input === undefined ? "" : String(input);
}

function positiveWholeNumber(value: unknown): string | null {
  return Number.isInteger(value) && (value as number) > 0 ? null : "must be a positive whole number";
}

class TruncateBehavior extends AbstractValueBehavior<string, HTMLElement, TruncateParams> {
  constructor() {
    super();
    this.setReducerFn(toText);
    this.setValidations({ length: [positiveWholeNumber], ellipsis: [] });
    this.setDefaults({ length: 20, ellipsis: "" });
    this.setConverters({ length: (value: string) => Number(value) });
    this.setValuelessDefaults({ ellipsis: "..." });
  }

  protected onChange(previous: string, current: string): void {
    const params: TruncateParams = this.getParams();
    const shortened: string =
      current.length > params.length ? current.slice(0, params.length) + params.ellipsis : current;
    this.getEl().textContent = shortened;
  }
}

class Article extends Component {
  public title: string;
  public summary: string;

  constructor() {
    super(`<article>
      <h2 c-truncate="m().title" c-truncate-length="12" c-truncate-ellipsis></h2>
      <p c-truncate="m().summary"></p>
    </article>`);
    this.title = "Messages, channels and payloads";
    this.summary = "How components and services talk to each other";
  }
}

function rootCapability(context: Context): void {
  context.registerPrototype("cydran:behavior:truncate:*", TruncateBehavior);
}
```

</details>

The heading shows "Messages, ch..." (its length and ellipsis from the attributes), and the paragraph "How components and
s" (the default length of 20, and no ellipsis because the attribute is missing).

### Validating parameters

The arrays given to the `setValidations()` method hold checks. A check is a function called with three arguments: the
parameter's value after defaults and converters, the object with all the parameters, and the element. It returns an
error message when the value is wrong, and `null` when it is fine.

Checks are plain functions, so one can serve several parameters and several behaviors, and a function can build a check
from its own arguments. This behavior shows a score as a fraction or a percentage. It uses a shared `isNumber` check, an
`above()` check that compares two parameters through its second argument, and a `oneOf()` check built from a list of
allowed values:

<details>
<summary>JavaScript</summary>

```javascript
import { AbstractValueBehavior, Component } from "@cydran/cydran";

function toNumber(input) {
  const value = Number(input);

  return Number.isFinite(value) ? value : 0;
}

function isNumber(value) {
  return Number.isFinite(value) ? null : "must be a number";
}

function above(otherName) {
  return (value, params) => (value > params[otherName] ? null : `must be greater than ${otherName}`);
}

function oneOf(...options) {
  return (value) => (options.includes(value) ? null : `must be one of ${options.join(", ")}`);
}

class ScoreBehavior extends AbstractValueBehavior {
  constructor() {
    super();
    this.setReducerFn(toNumber);
    this.setValidations({
      min: [isNumber],
      max: [isNumber, above("min")],
      style: [oneOf("fraction", "percent")]
    });
    this.setDefaults({ min: 0, max: 10, style: "fraction" });
    this.setConverters({ min: (value) => Number(value), max: (value) => Number(value) });
  }

  onChange(previous, current) {
    const { min, max, style } = this.getParams();
    const score = Math.min(Math.max(current, min), max);
    const percent = Math.round(((score - min) / (max - min)) * 100);
    this.getEl().textContent = style === "percent" ? `${percent}%` : `${score} / ${max}`;
  }
}

class Review extends Component {
  constructor() {
    super(`<ul>
      <li c-score="m().rating"></li>
      <li c-score="m().rating" c-score-max="5" c-score-style="percent"></li>
    </ul>`);
    this.rating = 4;
  }
}

function rootCapability(context) {
  context.registerPrototype("cydran:behavior:score:*", ScoreBehavior);
}
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { AbstractValueBehavior, Component } from "@cydran/cydran";
import type { Context, ModelValue } from "@cydran/cydran";

interface ScoreParams {
  min: number;
  max: number;
  style: string;
}

function toNumber(input: ModelValue): number {
  const value: number = Number(input);

  return Number.isFinite(value) ? value : 0;
}

function isNumber(value: unknown): string | null {
  return Number.isFinite(value) ? null : "must be a number";
}

function above(otherName: "min" | "max"): (value: unknown, params: unknown) => string | null {
  return (value: unknown, params: unknown) =>
    (value as number) > (params as ScoreParams)[otherName] ? null : `must be greater than ${otherName}`;
}

function oneOf(...options: string[]): (value: unknown) => string | null {
  return (value: unknown) => (options.includes(value as string) ? null : `must be one of ${options.join(", ")}`);
}

class ScoreBehavior extends AbstractValueBehavior<number, HTMLElement, ScoreParams> {
  constructor() {
    super();
    this.setReducerFn(toNumber);
    this.setValidations({
      min: [isNumber],
      max: [isNumber, above("min")],
      style: [oneOf("fraction", "percent")]
    });
    this.setDefaults({ min: 0, max: 10, style: "fraction" });
    this.setConverters({ min: (value: string) => Number(value), max: (value: string) => Number(value) });
  }

  protected onChange(previous: number, current: number): void {
    const { min, max, style }: ScoreParams = this.getParams();
    const score: number = Math.min(Math.max(current, min), max);
    const percent: number = Math.round(((score - min) / (max - min)) * 100);
    this.getEl().textContent = style === "percent" ? `${percent}%` : `${score} / ${max}`;
  }
}

class Review extends Component {
  public rating: number;

  constructor() {
    super(`<ul>
      <li c-score="m().rating"></li>
      <li c-score="m().rating" c-score-max="5" c-score-style="percent"></li>
    </ul>`);
    this.rating = 4;
  }
}

function rootCapability(context: Context): void {
  context.registerPrototype("cydran:behavior:score:*", ScoreBehavior);
}
```

</details>

The list shows "4 / 10" (the defaults) and "80%" (4 out of 5).

In [strict mode](#properties) (`cydran.strict.enabled`, on by default), Cydran runs every check when it sets up the
element. If any returns a message, it throws a `ValidationError` naming the attribute and listing every message,
separated by commas. For `c-score-max="0"`, for `c-score-style="stars"`, and for `c-score-max="abc"` together with
`c-score-style="stars"`, the messages end:

```text
... c-score-max must be greater than min
... c-score-style must be one of fraction, percent
... c-score-max must be a number, c-score-max must be greater than min, c-score-style must be one of fraction, percent
```

Each message starts with `Invalid use of a c-score attribute on element` and the element as written, such as
`<li c-score="m().rating" c-score-max="0">:`. The error comes from the call that places the component, such as the
stage's `setComponent()` method, not from the component's constructor.

- Every check of every parameter runs, also after one has failed, as the third message shows.
- A check also runs for a parameter the element doesn't have. It then gets the default, or `undefined` when there is
  none, so a check for an optional parameter without a default must accept `undefined`.
- With strict mode off, no check runs and the behavior gets the values as they are, so a behavior shouldn't depend on
  its checks to stay safe.
- The checks Cydran uses for its own behaviors aren't exported; write your own as functions.

## State machines

The `stateMachineBuilder(startState)` function builds a small state machine, independent of components:

- The `withState(state, callbacks)` method declares a state; its callbacks run when the machine enters it.
- The `withTransition(state, input, targetState, callbacks, predicate?)` method declares what an input does in a state.
  The callbacks run before the target state's, and the optional predicate must return `true` for the transition to
  happen.
- The `build()` method returns the machine. The `machine.create(model)` method returns an instance in the start state,
  and `machine.submit(input, instance, parameter?)` sends it an input. An input with no transition in the current state
  does nothing.

Callbacks and predicates receive the parameter passed to `submit` first, and the model second. An instance's
`getState()`, `isState(state)`, and `getModel()` methods read it.

<details>
<summary>JavaScript</summary>

```javascript
import { stateMachineBuilder } from "@cydran/cydran";

const door = stateMachineBuilder("CLOSED")
  .withState("CLOSED", [(parameter, model) => (model.open = false)])
  .withState("OPEN", [(parameter, model) => (model.open = true)])
  .withTransition("CLOSED", "open", "OPEN", [(parameter, model) => (model.openedBy = parameter)], (parameter, model) => !model.locked)
  .withTransition("OPEN", "close", "CLOSED", [])
  .build();

const instance = door.create({ open: false, locked: false, openedBy: "" });
door.submit("open", instance, "Alice");
console.log(instance.getState(), instance.getModel().openedBy); // OPEN Alice
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { stateMachineBuilder } from "@cydran/cydran";

interface Door {
  open: boolean;
  locked: boolean;
  openedBy: string;
}

const door = stateMachineBuilder<Door>("CLOSED")
  .withState("CLOSED", [(parameter: unknown, model?: Door) => (model!.open = false)])
  .withState("OPEN", [(parameter: unknown, model?: Door) => (model!.open = true)])
  .withTransition(
    "CLOSED",
    "open",
    "OPEN",
    [(parameter: unknown, model?: Door) => (model!.openedBy = String(parameter))],
    (parameter: unknown, model: Door) => !model.locked
  )
  .withTransition("OPEN", "close", "CLOSED", [])
  .build();

const instance = door.create({ open: false, locked: false, openedBy: "" });
door.submit("open", instance, "Alice");
console.log(instance.getState(), instance.getModel().openedBy); // OPEN Alice
```

</details>

In TypeScript, a callback's model parameter is typed as optional, hence `model?: Door` and `model!`.

## Errors

Cydran's errors have a `name` that says what went wrong, such as `"UnknownRegionError"`. The error classes aren't
exported, so check `error.name` rather than using `instanceof`. The ones an app is most likely to meet:

| Error | Thrown when |
|---|---|
| `TemplateError` | A template doesn't have exactly one top-level element, has a top-level `<script>`, or a `c-each` has invalid templates |
| `SelectorError` | `create()`'s selector doesn't match exactly one element |
| `ComponentReadinessError` | `regions()`, `forSeries()`, `forElement()`, `forForm()`, `forForms()`, or `properties()` is called before the component's first mount ([Lifecycle](#lifecycle)) |
| `UnknownMethodError` | A subscription names a method the object doesn't have |
| `UnknownRegionError` | `regions().set()` names a region the template doesn't declare |
| `LockedRegionError` | A locked region's component is replaced, removed, or moved elsewhere |
| `UnknownElementError` | `forElement()`, `forForm()`, or `forSeries()` names nothing in the template |
| `BoundsError` | A series index is out of range |
| `DuplicateComponentError` | A component is added to a series that already holds it |
| `MalformedOnEventError` | A `c-on<event>` attribute's event name isn't letters only |
| `EvaluationError` | A template expression throws; the error includes the expression |
| `UnknownComponentError` | A region's `path` names no registered object |
| `PathError` | A [path](#paths) is malformed, or names a context that doesn't exist |
| `NamingConflictError` | `addChild()` uses a name the context already has |
| `RegistrationError`, `UnsupportedOperationError` | `promote()` can't be done ([Resolving across contexts](#resolving-across-contexts)) |
| `RecursionError` | A value is too deep to compare or copy ([Limits](#limits)) |
| `DigestLoopError` | A digest still finds changes after `cydran.digest.maxEvaluations` passes ([Limits](#limits)) |
| `ValidationError` | In strict mode, a behavior's settings are invalid, such as `c-each-mode="expression"` without `c-each-expression` |

When `setByObjectId` fails to create a component, Cydran logs the error instead of throwing it, and the region stays
empty. Check the log when a region doesn't fill.

## Testing components

`@cydran/testsupport` runs components in Jest with jsdom. Install it as a development dependency:

```shell
npm install --save-dev @cydran/testsupport
```

Its [README](packages/testsupport/README.md) has the Jest settings it needs. A test creates a `Harness` with a function
that makes the component, starts it, and works with the page the way a user would:

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, test } from "@jest/globals";

class Counter extends Component {
  constructor() {
    super('<button data-testid="counter" c-onclick="m().increment()">Clicked {{ m().count }} times</button>');
    this.count = 0;
  }

  increment() {
    this.count++;
  }
}

describe("Counter", () => {
  test("counts clicks", () => {
    const harness = new Harness(() => new Counter()).start();

    harness.forTestId("counter").get().click();

    harness.forTestId("counter").expect().trimmedTextContent().toEqual("Clicked 1 times");
  });
});
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, test } from "@jest/globals";

class Counter extends Component {
  public count: number;

  constructor() {
    super('<button data-testid="counter" c-onclick="m().increment()">Clicked {{ m().count }} times</button>');
    this.count = 0;
  }

  public increment(): void {
    this.count++;
  }
}

describe("Counter", () => {
  test("counts clicks", () => {
    const harness = new Harness<Counter>(() => new Counter()).start();

    harness.forTestId("counter").get().click();

    harness.forTestId("counter").expect().trimmedTextContent().toEqual("Clicked 1 times");
  });
});
```

</details>

### Starting and stopping

The `Harness` constructor takes two optional arguments. The `rootSupplier` argument is a function that makes the
component; the harness calls it when it starts, and without it the harness shows an empty component. The `properties`
argument holds [properties](#properties) for the root context, applied over the harness's own: it starts
synchronously, logs only warnings and errors (`cydran.logging.level` is `WARN`), and runs in its own jsdom window and
document.

- The `start()` method starts the stage and returns the harness. Everything happens before it returns, so the test can
  check the page on the next line.
- The `getComponent()` method returns the component. Before `start()` it returns `undefined`.
- The `getContext()`, `getStage()`, `getWindow()`, and `getDocument()` methods return the root context, the stage, and
  the harness's window and document.
- The `stop()` method stops the stage. The page keeps the content it had.
- The `reset()` method stops the stage and replaces the window, the document, and the stage with new ones. Register the
  test's objects again, then call `start()`, which makes a new component.

A harness created in `beforeEach()` and stopped in `afterEach()` gives every test a fresh page.

### Providing objects

A component that gets objects from its context can be given test versions of them. The `registerConstant()`,
`registerPrototype()`, and `registerSingleton()` methods take the same arguments as a context's
[methods](#registering-objects) and register in the root context, which a component the harness makes can reach. Call
them before `start()`. To test a component that is itself registered, let the function given to the constructor ask
the context for it:

<details>
<summary>JavaScript</summary>

```javascript
import { Component, argumentsBuilder } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { afterEach, beforeEach, describe, test } from "@jest/globals";

class Greeting extends Component {
  constructor(users) {
    super("<p>{{ m().message }}</p>");
    this.message = "Loading...";
    users.current().then((user) => {
      this.message = `Hello, ${user.name}`;
      this.$c().sync();
    });
  }
}

describe("Greeting", () => {
  let harness;

  beforeEach(() => {
    harness = new Harness(() => harness.getContext().getObject("greeting"));
    harness.registerConstant("users", { current: () => Promise.resolve({ name: "Ada" }) });
    harness.registerPrototype("greeting", Greeting, argumentsBuilder().with("users").build());
    harness.start();
  });

  afterEach(() => {
    harness.stop();
  });

  test("greets the current user", async () => {
    await harness.forText("Hello, Ada").find();
  });
});
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component, argumentsBuilder } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { afterEach, beforeEach, describe, test } from "@jest/globals";

interface User {
  name: string;
}

interface Users {
  current(): Promise<User>;
}

class Greeting extends Component {
  public message: string;

  constructor(users: Users) {
    super("<p>{{ m().message }}</p>");
    this.message = "Loading...";
    users.current().then((user: User) => {
      this.message = `Hello, ${user.name}`;
      this.$c().sync();
    });
  }
}

describe("Greeting", () => {
  let harness: Harness<Greeting>;

  beforeEach(() => {
    harness = new Harness<Greeting>(() => harness.getContext().getObject<Greeting>("greeting"));
    const users: Users = { current: () => Promise.resolve({ name: "Ada" }) };
    harness.registerConstant("users", users);
    harness.registerPrototype("greeting", Greeting, argumentsBuilder().with("users").build());
    harness.start();
  });

  afterEach(() => {
    harness.stop();
  });

  test("greets the current user", async () => {
    await harness.forText("Hello, Ada").find();
  });
});
```

</details>

The `registerConstantGlobally()`, `registerPrototypeGlobally()`, and `registerSingletonGlobally()` methods register in
Cydran's global context instead. That context is shared by every harness in the same test file, so an object
registered there in one test is still there in the next.

### Finding elements

Each `for...` method names a [Testing Library](https://testing-library.com/docs/queries/about) query, and the methods
of what it returns run that query on the harness's page:

| Harness method | Finds elements by |
|---|---|
| `forRole(role)` | ARIA role, such as `"button"` or `"checkbox"` |
| `forLabelText(text)` | The text of their label |
| `forPlaceholderText(text)` | Placeholder |
| `forText(text)` | Text content |
| `forDisplayValue(value)` | The current value of an input, select, or text area |
| `forAltText(text)` | `alt` text |
| `forTitle(text)` | `title` attribute |
| `forTestId(id)` | `data-testid` attribute |

| Method | Returns |
|---|---|
| `get()` | The one matching element; throws when there is none or more than one |
| `query()` | The one matching element, or `null` when there is none |
| `find()` | A promise of the one matching element, waiting until it appears |
| `getAll()`, `queryAll()`, `findAll()` | All the matching elements, in the same three ways |

Each method takes an optional `options` argument, passed on to Testing Library, so
`forRole("button").get({ name: "Save" })` finds the button labeled "Save". A failed `get()` throws a
`TestingLibraryElementError` that describes the page.

### Acting on elements

The same objects change form controls the way a user would, firing the event Cydran listens for, so `c-model` and
`c-checked` update the component:

| Method | Does |
|---|---|
| `appendText(text)` | Adds text to the input's value, then fires `input` |
| `replaceText(text)` | Replaces the input's value, then fires `input` |
| `selectIndex(index)` | Selects one option of a select by position, then fires `change` |
| `selectIndexes(indexes)` | Selects these options of a multiple select and no others, then fires `change` |
| `setCheckedState(checked)` | Checks or unchecks a checkbox, then fires `input` |

Each also takes the `options` argument last. Anything else works on the element itself, such as `get().click()`. An
event a test creates must come from the harness's window, as in
`new (harness.getWindow() as any).Event("input", { bubbles: true })`; one made with the test's own `Event` is rejected.
Cydran updates the page before each action returns.

### Checking results

The `expect()` method of a `for...` result gives `textContent()`, `trimmedTextContent()` (without the spaces around the
text), and `selectedValues()` (the values of a select's selected options, as an array). Each returns Jest's `expect()`
for that value, so any Jest matcher follows. The harness's `expectBody()` method does the same for the HTML of the
whole page. A test can also read the component's fields through the `getComponent()` method:

<details>
<summary>JavaScript</summary>

```javascript
import { Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, expect, test } from "@jest/globals";

class Signup extends Component {
  constructor() {
    super(`<form>
      <label>Name <input c-model="m().name"></label>
      <label for="plan">Plan</label>
      <select id="plan" c-model="m().plan">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </select>
      <label><input type="checkbox" c-checked="m().terms"> I accept the terms</label>
      <button type="button" c-enabled="m().terms" c-onclick="m().submit()">Sign up</button>
      <p data-testid="status">{{ m().status }}</p>
    </form>`);
    this.name = "";
    this.plan = "free";
    this.terms = false;
    this.status = "";
  }

  submit() {
    this.status = `${this.name} joined the ${this.plan} plan`;
  }
}

describe("Signup", () => {
  test("signs up once the terms are accepted", () => {
    const harness = new Harness(() => new Signup()).start();
    const button = harness.forRole("button").get({ name: "Sign up" });

    harness.forLabelText("Name").replaceText("Ada");
    harness.forLabelText("Plan").selectIndex(1);
    expect(button).toHaveProperty("disabled", true);

    harness.forLabelText("I accept the terms").setCheckedState(true);
    button.click();

    harness.forLabelText("Plan").expect().selectedValues().toEqual(["pro"]);
    harness.forTestId("status").expect().trimmedTextContent().toEqual("Ada joined the pro plan");
    expect(harness.getComponent().terms).toBe(true);
    harness.expectBody().toContain("Ada joined");
  });
});
```

</details>
<details>
<summary>TypeScript</summary>

```typescript
import { Component } from "@cydran/cydran";
import { Harness } from "@cydran/testsupport";
import { describe, expect, test } from "@jest/globals";

class Signup extends Component {
  public name: string;
  public plan: string;
  public terms: boolean;
  public status: string;

  constructor() {
    super(`<form>
      <label>Name <input c-model="m().name"></label>
      <label for="plan">Plan</label>
      <select id="plan" c-model="m().plan">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </select>
      <label><input type="checkbox" c-checked="m().terms"> I accept the terms</label>
      <button type="button" c-enabled="m().terms" c-onclick="m().submit()">Sign up</button>
      <p data-testid="status">{{ m().status }}</p>
    </form>`);
    this.name = "";
    this.plan = "free";
    this.terms = false;
    this.status = "";
  }

  public submit(): void {
    this.status = `${this.name} joined the ${this.plan} plan`;
  }
}

describe("Signup", () => {
  test("signs up once the terms are accepted", () => {
    const harness = new Harness<Signup>(() => new Signup()).start();
    const button = harness.forRole("button").get<HTMLButtonElement>({ name: "Sign up" });

    harness.forLabelText("Name").replaceText("Ada");
    harness.forLabelText("Plan").selectIndex(1);
    expect(button).toHaveProperty("disabled", true);

    harness.forLabelText("I accept the terms").setCheckedState(true);
    button.click();

    harness.forLabelText("Plan").expect().selectedValues().toEqual(["pro"]);
    harness.forTestId("status").expect().trimmedTextContent().toEqual("Ada joined the pro plan");
    expect(harness.getComponent().terms).toBe(true);
    harness.expectBody().toContain("Ada joined");
  });
});
```

</details>

## Security, requirements, and packaging

**Expressions are code.** Template expressions are compiled with the `Function` constructor, much like `eval`. Write
them yourself; never build a template or expression from user input.

**Values are text.** `{{ }}` writes values with `textContent` and attributes with `setAttribute`, so a value that
contains HTML is shown as text.

**Requirements.** Cydran needs a DOM and `WeakRef`, which browsers have had since 2021.

### Packaging

The package `@cydran/cydran` contains these files:

| File | Format |
|---|---|
| `dist/cydran.mjs`, `dist/cydran.min.mjs` | ES module with named exports |
| `dist/cydran.js`, `dist/cydran.min.js` | UMD: AMD module, CommonJS module, or the global `cydran` |
| `dist/cydran.d.ts` | Type definitions |

The package's `exports` map sends `import` to the ES module and `require` to the UMD file. TypeScript finds the types
on its own. Only the package itself, `dist/*`, and `package.json` can be imported; a path such as
`@cydran/cydran/src/...` fails.

TypeScript compiled to CommonJS gets the UMD file, because its imports become `require` calls. If a dependency
`require`s Cydran while your code imports it, the app loads both files, and each has its own copy of Cydran's state.

## Best practices

- **Keep logic in the component.** A method such as `m().summary()` is easier to test and read than a long template
  expression.
- **Keep expressions cheap.** Value expressions run on every digest; do heavy work in methods called from events.
- **Register services as singletons**, and components that appear more than once as prototypes. Components get the
  context they're resolved from, or that of the component holding them; register a feature's components in its
  context.
- **Send messages instead of calling other components.** A component that sends a message doesn't need to know who
  handles it.
- **Use filters for derived lists** instead of copying and filtering arrays by hand; they follow the list and their
  parameters.
- **Name a channel per feature**, so message names in different features can't collide.
- **Set up in the constructor, act in `onMount()`.** Fields and subscriptions belong in the constructor; work that
  needs regions, elements, or properties waits for the mount.
- **Call `sync()` after changes Cydran can't see**, such as ones made when a request completes.

## Upgrading to 0.7.0

From 0.6.x:

- `To` is now `ToContexts`, and `withPropagation(To.X)` is `toContexts(ToContexts.X)`. For components, use
  `toComponents(ToComponents.X)`; `To.IMMEDIATE_CHILD_COMPONENTS` became `ToComponents.IMMEDIATE_CHILDREN`, which also
  reaches `c-each` items.
- Logger keys changed: they are dashed lower case, per object (`component-<id>`, `behavior-<id>`, `mediator-<id>`), and
  include the context's names. Update `cydran.logging.*.level` keys that named the old ones.
  `cydran.logging.allowSupressDefaultAppender` is now `cydran.logging.allow-suppress-default-appender`, and
  `PropertyKeys.CYDRAN_LOG_ALLOW_SUPRESS_DEFAULT_APPENDER` is `CYDRAN_LOG_ALLOW_SUPPRESS_DEFAULT_APPENDER`.
- A `select`'s `c-model` now follows its `c-each` options, whatever the attribute order.
- A digest that still finds changes after `cydran.digest.maxEvaluations` passes now throws a `DigestLoopError`, where it
  used to stop without an error. If an app now gets this error, look for a watch that keeps changing the model
  ([Limits](#limits)).
- A digest now runs after `onMount()`, so a change it makes shows at once. An `onMount()` no longer needs to end with
  `$c().sync()`, and one that still does works as before. A watch whose value `onMount()` changes is now called at
  mount instead of at the next digest.
- Cydran's messages (`Events`) now go on their own channel, `"cydran"`, named by the new `CYDRAN_CHANNEL` export. A
  subscription without a channel no longer receives them; add the channel, as in
  `$c().onMessage(Events.AFTER_CHILD_ADDED).forChannel(CYDRAN_CHANNEL).invoke("onChildAdded")`.
- `c-model` on an input or a textarea no longer dispatches a `modelChanged` DOM event on its element. The event was
  never documented; code that listened for it with `addEventListener()` can watch the model with
  `$c().onExpressionValueChange(...)` instead.
- Eight exports are gone; Cydran itself works as before. Replace `padLeft` and `padRight` with the string methods
  `padStart()` and `padEnd()`, `enumKeys` with `Object.keys()` (leaving out numeric keys), and `JSType` with the type
  names `typeof` returns, such as `"string"`. The `setStrictTypeChecksEnabled()` function had no effect, and nothing
  used the `ArgumentType` enum or the `ArgumentOption` and `PropFlagVals` types; drop any import of them.
- A few error messages are worded differently. Code that compares an error's message should check `error.name`
  instead ([Errors](#errors)).

From earlier versions:

- 0.6.0: `expose()` became `promote()`; `regions().get()` is typed as possibly `null`; the package gained an ES module
  and an `exports` map, so files outside `dist/` can no longer be imported.
- 0.5.1: subscriptions take method names instead of functions, and `$c().onExpressionValueChange(expression)` is
  fluent and ends in `.invoke(name)`.
- Before 0.4, apps started with `cydran.builder(...)`. It no longer exists; use `create()`.

The [changelog](CHANGELOG.md) lists every change.

## Reference

### Exports

| Kind | Exports |
|---|---|
| Starting an app | `create`, `noConflict` |
| Components | `Component` |
| Behaviors | `AbstractBehavior`, `AbstractValueBehavior`, `BehaviorFlags` |
| Dependency injection | `argumentsBuilder` |
| Messaging | `ToContexts`, `ToComponents`, `Events`, `CYDRAN_CHANNEL` |
| Configuration and logging | `PropertyKeys`, `getLogger` |
| State machines | `stateMachineBuilder` |
| Utilities | `isDefined`, `requireNotNull`, `requireValid`, `merge`, `overlay`, `uuidV4` |

The type definitions also export the interfaces used in this guide, such as `Context`, `Stage`, `Logger`, `Filter`,
and `Transmitter`, and the value types `MessagePayload`, `ModelValue`, `PropertyValue`, `ScopeItem`, `ListItem`,
`InstanceArgument`, `ConstructorArgument`, and `LogArgument`. Each of those is `unknown` under another name, which says
what the value is for.

### `$c()` methods

The `$c()` method returns a component's access to Cydran. These are its methods:

| Method | Purpose |
|---|---|
| `regions()` | Place and read child components in the template's regions ([Regions and series](#regions-and-series)) |
| `forSeries(name)` | Place child components in a series |
| `forElement(name)` | Reach an element named with `c-id` ([Forms and named elements](#forms-and-named-elements)) |
| `forForm(name)`, `forForms()` | Submit or reset a named form, or all of them |
| `send(name, payload?)` | Send a message ([Messaging](#messaging)) |
| `onMessage(name)` | Subscribe a method to a message |
| `onExpressionValueChange(expression)` | Call a method when an expression's value changes ([Change detection](#change-detection)) |
| `onInterval(millis?)` | Call a method repeatedly while mounted ([Intervals](#intervals)) |
| `createFilter(expression)` | Build a filtered, sorted, or paged view of a list ([Filters](#filters)) |
| `sync()` | Update the page after a change Cydran can't see |
| `evaluate(expression)` | Evaluate an expression as the template would |
| `getValue()` | The value its region passes in, which `v()` returns in the template |
| `getObject(id, ...args)` | Resolve an object from the component's context ([Contexts](#contexts-and-dependency-injection)) |
| `getContext()` | The component's context |
| `properties()` | The context's configuration properties ([Properties](#properties)) |
| `scope()` | The component's scope ([Scope](#scope)) |
| `getLogger()` | The component's logger ([Logging](#logging)) |
| `metadata()` | The `metadata` option, through `get(name)` and `has(name)` |
| `getName()`, `getId()`, `getPrefix()` | The component's name, generated id, and attribute prefix |
| `getEl()` | The component's top-level element |
| `getParent()` | The component that contains it |
| `isMounted()`, `isConnected()` | Whether it is mounted, and whether it and every component above it are placed, up to the stage |
| `tell(name, payload?)` | Used by Cydran internally; not for apps |

### Enums

#### `ToContexts`

Where a message sent to contexts goes, relative to the sender's context ([Messaging](#messaging)).

| Value | Receivers |
|---|---|
| `GLOBALLY` | Every context |
| `CONTEXT` | The sender's context |
| `DESCENDANTS` | Every context below the sender's |
| `IMMEDIATE_CHILDREN` | The contexts directly below the sender's |
| `PARENT` | The context directly above the sender's |
| `PARENTS` | Every context above the sender's |
| `ROOT` | The root context |

#### `ToComponents`

Where a message sent to components goes, relative to the sending component ([Component scopes](#component-scopes)).

| Value | Receivers |
|---|---|
| `GLOBALLY` | The topmost component and every component below it, the sender included |
| `DESCENDANTS` | Every component below the sender |
| `IMMEDIATE_CHILDREN` | The components directly in the sender's regions, series, and `c-each` lists |
| `PARENT` | The component that contains the sender |
| `PARENTS` | Every component above the sender |
| `ROOT` | The topmost component above the sender, or the sender itself when nothing contains it |

#### `Events`

The names of the messages Cydran sends on the `CYDRAN_CHANNEL` channel ([Component events](#component-events)). The
`CHILD` events concern the component's regions, carry the region's name as `name` in the payload, and are sent only
when a region changes, not a series or a `c-each` list. The `PARENT` events concern the component itself.

| Value | Sent when |
|---|---|
| `BEFORE_CHILD_ADDED` | A component is about to be placed in one of the component's empty regions |
| `AFTER_CHILD_ADDED` | A component has been placed in one of the component's empty regions |
| `BEFORE_CHILD_REMOVED` | One of the component's regions is about to be cleared |
| `AFTER_CHILD_REMOVED` | One of the component's regions has been cleared |
| `BEFORE_CHILD_CHANGED` | Any set of one of the component's regions is about to happen, including an add, a removal, or a replacement |
| `AFTER_CHILD_CHANGED` | Any set of one of the component's regions has happened |
| `BEFORE_PARENT_ADDED` | The component is about to be placed in a container while it has none |
| `AFTER_PARENT_ADDED` | The component has been placed in a container while it had none |
| `BEFORE_PARENT_REMOVED` | The component is about to be taken out of its container |
| `AFTER_PARENT_REMOVED` | The component has been taken out of its container |
| `BEFORE_PARENT_CHANGED` | The component's container is about to be set, including an add or a removal |
| `AFTER_PARENT_CHANGED` | The component's container has been set |
| `COMPONENT_NESTING_CHANGED` | After one of the component's regions has been set; sent to the component's behaviors and to the components in its regions and series |
| `CYDRAN_PREAPP_DISPOSAL` | The stage is being released; sent to every context |

#### `BehaviorFlags`

Settings a [custom behavior](#custom-behaviors) passes to the `setFlag()` method.

| Value | Effect |
|---|---|
| `ROOT_PROHIBITED` | The behavior may not be used on a template's top-level element |
| `CHILD_CONSUMPTION_PROHIBITED` | Cydran doesn't look for behaviors in the element's children, leaving them to this behavior, as `c-each` does |

#### `PropertyKeys`

The keys of Cydran's own [properties](#properties), so code can name them without typing the string.

| Value | Key | Purpose |
|---|---|---|
| `CYDRAN_LOG_LEVEL` | `cydran.logging.level` | The lowest [log level](#logging) written |
| `CYDRAN_LOG_APPENDERS` | `cydran.logging.appenders` | Ids of the [appenders](#appenders) loggers write to, comma-separated |
| `CYDRAN_LOG_ALLOW_SUPPRESS_DEFAULT_APPENDER` | `cydran.logging.allow-suppress-default-appender` | Whether the console appender may be left out of the appender list |
| `CYDRAN_LOG_COLOR_PREFIX` | `cydran.logging.color` | Start of the console color keys, such as `cydran.logging.color.info`; not read in 0.7.0 |
| `CYDRAN_LOG_LABEL` | `cydran.logging.label` | Not read in 0.7.0 |
| `CYDRAN_LOG_LABEL_VISIBLE` | `cydran.logging.label.visible` | Not read in 0.7.0 |
| `CYDRAN_LOG_PREAMBLE_ORDER` | `cydran.logging.preamble.order` | The order of time, level, and name before each console message; not read in 0.7.0 |
| `CYDRAN_LOG_STRATEGY` | `cydran.logging.strategy` | Not read in 0.7.0 |
| `CYDRAN_STRICT_ENABLED` | `cydran.strict.enabled` | Strict mode: extra checks of templates and settings |
| `CYDRAN_STRICT_STARTPHRASE` | `cydran.strict.startphrase` | Text of the start-up message logged at `info` in strict mode |
| `CYDRAN_STRICT_MESSAGE` | `cydran.strict.message` | Second line of that message |
| `CYDRAN_LAZY_STARTPHRASE` | `cydran.lazy.startphrase` | Text of the start-up message logged at `info` when strict mode is off |
| `CYDRAN_STARTUP_SYNCHRONOUS` | `cydran.startup.synchronous` | When `true`, `start()` doesn't wait for the document to be ready |
| `CYDRAN_STYLES_ENABLED` | `cydran.styles.enabled` | Whether the stage adds its `<style id="cydran-styles">` element to the head |
| `CYDRAN_OVERRIDE_WINDOW` | `cydran.override.window` | A window object for Cydran to use instead of the global `window`, as `@cydran/testsupport` does with jsdom |
| `CYDRAN_DIGEST_MAX_EVALUATIONS` | `cydran.digest.maxEvaluations` | Most passes of one [digest](#change-detection) |
| `CYDRAN_EQUALS_MAX_EVALUATIONS` | `cydran.equals.maxEvaluations` | Depth limit of the deep comparison that detects changes |
| `CYDRAN_CLONE_MAX_EVALUATIONS` | `cydran.clone.maxEvaluations` | Depth limit of the deep copy kept for comparison |
