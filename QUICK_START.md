# Cydran quick start

This page gets a first Cydran component running in a few minutes: a page that greets you, counts clicks, and follows
what you type. It covers only the basics. It is written for Cydran 0.7.0.

There are two ways to start. Pick one, then continue with [Add a click handler](#add-a-click-handler).

- [Without a build step](#without-a-build-step-javascript): one HTML file, in JavaScript.
- [With npm and Vite](#with-npm-and-vite-typescript): a Vite project, in TypeScript.

Both load Cydran as an ES module.

## Before you start

- A browser from 2021 or later. Cydran needs `WeakRef`.
- Without a build step: a way to serve a directory over HTTP, such as `npx serve` (Node) or `python3 -m http.server`
  (Python). Browsers don't load ES modules into a page opened from a file.
- With npm and Vite: Node and npm.

## Without a build step (JavaScript)

Create a directory with this `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Hello Cydran</title>
  </head>
  <body>
    <div id="app"></div>

    <script type="module">
      import { Component, create } from "https://cdn.jsdelivr.net/npm/@cydran/cydran@0.7.0/dist/cydran.min.mjs";

      class App extends Component {
        constructor() {
          super(`
            <div>
              <h1>Hello, {{ m().name }}!</h1>
            </div>
          `);
          this.name = "World";
        }
      }

      create("#app", {})
        .addInitializer({}, (stage) => stage.setComponent(new App()))
        .start();
    </script>
  </body>
</html>
```

Serve the directory and open the address the server prints:

```shell
npx serve
# or
python3 -m http.server
```

The page shows "Hello, World!".

To use your own copy of Cydran instead of the CDN, install it and copy the module next to `index.html`:

```shell
npm install @cydran/cydran
cp node_modules/@cydran/cydran/dist/cydran.mjs .
```

Then import it from there:

```js
import { Component, create } from "./cydran.mjs";
```

## With npm and Vite (TypeScript)

Create a Vite project from its `vanilla-ts` template (`--no-interactive` skips Vite's optional questions) and add
Cydran:

```shell
npm create vite@latest hello-cydran -- --template vanilla-ts --no-interactive
cd hello-cydran
npm install
npm install @cydran/cydran
```

The template's `index.html` already has `<div id="app"></div>` and loads `src/main.ts`. Replace the whole of
`src/main.ts` with:

```ts
import { Component, create } from "@cydran/cydran";
import type { Stage } from "@cydran/cydran";

class App extends Component {
  public name: string;

  constructor() {
    super(`
      <div>
        <h1>Hello, {{ m().name }}!</h1>
      </div>
    `);
    this.name = "World";
  }
}

create("#app", {})
  .addInitializer({}, (stage: Stage) => stage.setComponent(new App()))
  .start();
```

Start the dev server and open the address it prints:

```shell
npm run dev
```

The page shows "Hello, World!". The package comes with its type definitions, so there is nothing else to install.
TypeScript needs each field declared with its type (`name: string;`); the constructor sets its value.
`npm run build` type-checks the project and builds it into `dist/`.

## What you have so far

- **A component** is a class that extends `Component`. Its constructor passes the component's template to `super()`,
  then sets the component's fields. A template is a string of HTML with exactly one top-level element.
- **The component is the model.** In the template, `m()` returns the component itself, so `{{ m().name }}` shows its
  `name` field. Text in `{{ }}` is updated whenever the value changes.
- **The `create("#app", {})` function** creates the app in the element that matches `#app`. The second argument is the
  app's configuration properties; `{}` uses the defaults.
- **The `addInitializer()` method** registers a function that runs once the app has started and the page is ready. It is
  where the app sets the component to show, with `setComponent`; setting it before `start()` fails. The first argument
  is the object used as `this` for the function; this one doesn't use `this`, so `{}` will do.
- **The `start()` method** starts the app.

## Add a click handler

Add a `count` field and an `increment()` method, and a button whose `c-onclick` calls it. Replace the `App` class with:

JavaScript, in `index.html`:

```js
class App extends Component {
  constructor() {
    super(`
      <div>
        <h1>Hello, {{ m().name }}!</h1>
        <button c-onclick="m().increment()">Clicked {{ m().count }} times</button>
      </div>
    `);
    this.name = "World";
    this.count = 0;
  }

  increment() {
    this.count++;
  }
}
```

TypeScript, in `src/main.ts`:

```ts
class App extends Component {
  public name: string;
  public count: number;

  constructor() {
    super(`
      <div>
        <h1>Hello, {{ m().name }}!</h1>
        <button c-onclick="m().increment()">Clicked {{ m().count }} times</button>
      </div>
    `);
    this.name = "World";
    this.count = 0;
  }

  public increment(): void {
    this.count++;
  }
}
```

`c-onclick` runs its expression when the button is clicked. Any DOM event works the same way: `c-oninput`,
`c-onsubmit`, and so on. After the handler runs, Cydran updates the page; there is nothing to call.

## Follow an input

Add an input whose `c-model` is bound to `name`. Replace the `App` class with:

JavaScript, in `index.html`:

```js
class App extends Component {
  constructor() {
    super(`
      <div>
        <h1>Hello, {{ m().name }}!</h1>
        <button c-onclick="m().increment()">Clicked {{ m().count }} times</button>
        <p>
          <label>Your name: <input c-model="m().name" /></label>
        </p>
      </div>
    `);
    this.name = "World";
    this.count = 0;
  }

  increment() {
    this.count++;
  }
}
```

TypeScript, in `src/main.ts`:

```ts
class App extends Component {
  public name: string;
  public count: number;

  constructor() {
    super(`
      <div>
        <h1>Hello, {{ m().name }}!</h1>
        <button c-onclick="m().increment()">Clicked {{ m().count }} times</button>
        <p>
          <label>Your name: <input c-model="m().name" /></label>
        </p>
      </div>
    `);
    this.name = "World";
    this.count = 0;
  }

  public increment(): void {
    this.count++;
  }
}
```

`c-model` binds the input both ways: it starts with the value of `name`, and typing changes `name`, so the heading
follows what you type.

This is the finished component.

## What to read next

- The [user guide](USER_GUIDE.md) covers every part of Cydran in more depth: components, templates and behaviors,
  lists, regions, messaging, dependency injection, testing, and the rest, with examples in JavaScript and TypeScript.
- [README.md](README.md) describes the project, and the [developer guide](DEVELOPER_GUIDE.md) its packages.
